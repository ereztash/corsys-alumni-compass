import Anthropic from "@anthropic-ai/sdk";
import { inspectText } from "../privacy.js";
import { DAILY_BUDGET_USD, PER_VISITOR_READS, addSpend, allowVisitor, hashVisitor, reserveSpend, spentToday } from "./_lib/limits.js";
import { QUESTIONS, READ_MAX_TOKENS, READ_SCHEMA, READ_SYSTEM, costUsd, parseAnswer, prepareAnswer, readMessage, shapeReading } from "./_lib/reader.js";
import { pilotEnabled, sameOrigin, visitorAddress } from "./value.js";

/*
 * POST /api/read  { question, text, consent: true }  ->  { status, pieces }
 *
 * Reads one short answer that the local rules could not read, and only after the visitor chose to send it.
 * Returns whether the answer answers the question, with the visitor's own words for each part.
 * It never returns a next step: routeReading in answer-reading.js decides that, in the browser.
 *
 * Same gate as api/value.js: Preview only, explicit flag, consent, privacy check, shared daily budget.
 * The text is not stored or logged. On any error the page keeps its local path.
 */

/** The model that passed docs/release-readiness/reading-preregistration.md. Another model needs the same test first. */
export const READ_MODEL = "claude-haiku-5-5";
const MAX_BODY_BYTES = 16_000;
const TIMEOUT_MS = 20_000;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function readBody(request) {
  const declared = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return null;
    const body = JSON.parse(raw);
    if (body?.consent !== true || !Object.hasOwn(QUESTIONS, body.question)) return null;
    const text = prepareAnswer(body.text);
    return text ? { question: body.question, text } : null;
  } catch {
    return null;
  }
}

/** Upper bound for one request: every byte counted as a token, plus the full output. */
function reserveUsd(question, text) {
  const bytes = new TextEncoder().encode(READ_SYSTEM + JSON.stringify(READ_SCHEMA) + readMessage(question, text)).length + 4096;
  return costUsd(READ_MODEL, { input_tokens: bytes, output_tokens: READ_MAX_TOKENS });
}

/** Built from a factory so tests can pass a fake client; Vercel calls the exported POST. */
export function makeReadHandler(deps = {}) {
  return (request) => (pilotEnabled(deps.env || process.env) ? handle(request, deps) : json({ error: "local_only" }, 503));
}
export const POST = makeReadHandler();

async function handle(request, deps) {
  if (!sameOrigin(request)) return json({ error: "origin" }, 403);
  const input = await readBody(request);
  if (!input) return json({ error: "bad_input" }, 400);
  const { question, text } = input;
  if (inspectText(text).findings.length) return json({ error: "remove_identifiers" }, 400);

  const env = deps.env || process.env;
  if (!env.ANTHROPIC_API_KEY && !deps.client) return json({ error: "not_connected" }, 503);

  const now = new Date();
  if (spentToday(now) >= DAILY_BUDGET_USD) return json({ error: "budget" }, 503);
  const release = reserveSpend(reserveUsd(question, text), now);
  if (!release) return json({ error: "budget" }, 503);
  if (!allowVisitor("read|" + hashVisitor(visitorAddress(request), now), now, PER_VISITOR_READS)) {
    release();
    return json({ error: "rate_limited" }, 429);
  }

  const started = Date.now();
  let outcome = "error";
  let usd = 0;
  try {
    const client = deps.client || new Anthropic({ maxRetries: 0, timeout: TIMEOUT_MS });
    const message = await client.messages.create({
      model: READ_MODEL,
      max_tokens: READ_MAX_TOKENS,
      system: READ_SYSTEM,
      output_config: { effort: "low", format: { type: "json_schema", schema: READ_SCHEMA } },
      messages: [{ role: "user", content: readMessage(question, text) }],
    });
    usd = costUsd(READ_MODEL, message.usage);
    if (message.stop_reason === "refusal" || message.stop_reason === "max_tokens") {
      outcome = message.stop_reason;
      return json({ error: "model" }, 502);
    }
    const reading = shapeReading(parseAnswer(message), question, text);
    if (!reading) {
      outcome = "unsupported";
      return json({ error: "model" }, 502);
    }
    outcome = reading.status;
    return json(reading);
  } catch (err) {
    // Numbers and the error class only. Never the visitor's text.
    outcome = Number.isInteger(err?.status) ? `api_${err.status}` : "error";
    console.error("[read] model request failed");
    return json({ error: "model" }, 502);
  } finally {
    addSpend(usd, now);
    release();
    console.log(`[read] done ${outcome} question=${question} ms=${Date.now() - started} usd=${usd.toFixed(5)} chars=${text.length}`);
  }
}

export function GET() {
  return json({ error: "method" }, 405);
}
