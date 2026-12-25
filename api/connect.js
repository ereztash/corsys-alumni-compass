import Anthropic from "@anthropic-ai/sdk";
import { inspectText } from "../privacy.js";
import { EFFORT, MODEL, costUsd, parseAnswer } from "./_lib/engine.js";
import { MAX_OUTPUT_TOKENS, SCHEMA, SYSTEM, cleanDirectory, others, prepareSide, reserveUsd, toConnection, userMessage } from "./_lib/connect-engine.js";
import { DAILY_BUDGET_USD, addSpend, allowVisitor, hashVisitor, reserveSpend, spentToday } from "./_lib/limits.js";
import { pilotEnabled, sameOrigin } from "./value.js";

/*
 * POST /api/connect  { side: "need"|"offer", text, did?, not?, consent: true }
 *   ->  { route: "ok", quote, line, because, check, people, looked } | { route: "thin", question } | { route: "urgent" }
 *
 * Nothing the visitor wrote is stored or logged here. The directory comes from COMPASS_DIRECTORY, a private
 * environment value with no names and no contacts; only people marked consent:true can be shown.
 * Closed unless COMPASS_CONNECT=1 is set next to the flag that already opens the model route.
 * When it is closed or fails, the page still lets the visitor write to Erez.
 */

const MAX_BODY_BYTES = 24_000;
const TIMEOUT_MS = 50_000;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

const address = (request) => request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip")?.trim() || "unknown";

async function readBody(request) {
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return null;
    const body = JSON.parse(raw);
    return body?.consent === true ? prepareSide(body) : null;
  } catch {
    return null;
  }
}

export const connectEnabled = (env = process.env) => env.COMPASS_CONNECT === "1" && pilotEnabled(env);

/** Built from a factory so tests can pass a fake client; Vercel calls the exported POST. */
export function makeHandler(deps = {}) {
  return async (request) => {
    const env = deps.env || process.env;
    if (!connectEnabled(env)) return json({ error: "closed" }, 503);
    if (!sameOrigin(request)) return json({ error: "origin" }, 403);
    const input = await readBody(request);
    if (!input) return json({ error: "bad_input" }, 400);
    if (inspectText([input.text, input.did, input.not].join("\n")).findings.length) return json({ error: "remove_identifiers" }, 400);
    if (!env.ANTHROPIC_API_KEY && !deps.client) return json({ error: "not_connected" }, 503);

    const directory = cleanDirectory(env.COMPASS_DIRECTORY || "[]");
    const now = new Date();
    if (spentToday(now) >= DAILY_BUDGET_USD) return json({ error: "budget" }, 503);
    const release = reserveSpend(reserveUsd(input, directory), now);
    if (!release) return json({ error: "budget" }, 503);
    if (!allowVisitor(hashVisitor(address(request), now), now)) {
      release();
      return json({ error: "rate_limited" }, 429);
    }

    const started = Date.now();
    let outcome = "error";
    let usd = 0;
    let counts = null;
    try {
      const client = deps.client || new Anthropic({ maxRetries: 0, timeout: TIMEOUT_MS });
      const message = await client.messages.create({
        model: MODEL,
        max_tokens: MAX_OUTPUT_TOKENS,
        system: SYSTEM[input.side],
        output_config: { effort: EFFORT, format: { type: "json_schema", schema: SCHEMA } },
        messages: [{ role: "user", content: userMessage(input, directory) }],
      });
      usd = costUsd(MODEL, message.usage);
      if (["refusal", "max_tokens", "schema_enforcement_failed"].includes(message.stop_reason)) {
        outcome = message.stop_reason;
        return json({ error: "model" }, 502);
      }
      const { counts: seen, ...shown } = toConnection(parseAnswer(message), input, directory);
      counts = seen;
      outcome = shown.route;
      if (shown.route === "error") return json({ error: "model" }, 502);
      return json({ ...shown, looked: others(input, directory).length });
    } catch (err) {
      // The error class only. Never the visitor's text.
      outcome = Number.isInteger(err?.status) ? `api_${err.status}` : "error";
      return json({ error: "model" }, 502);
    } finally {
      addSpend(usd, now);
      release();
      console.log(`[connect] ${input.side} ${outcome} ms=${Date.now() - started} usd=${usd.toFixed(4)} listed=${directory.length} returned=${counts?.returned ?? 0} kept=${counts?.kept ?? 0} unquoted=${counts?.unquoted ?? 0}`);
    }
  };
}

export const POST = makeHandler();
export function GET() {
  return json({ error: "method" }, 405);
}
