import Anthropic from "@anthropic-ai/sdk";
import { inspectText } from "../privacy.js";
import { EFFORT, MODEL, SCHEMA, SYSTEM, costUsd, parseAnswer, prepareText, toItems, userMessage, requestReserveUsd } from "./_lib/engine.js";
import { DIRECTION_SCHEMA, DIRECTION_SYSTEM, toDirection } from "./_lib/direction.js";
import { ROAD_SCHEMA, ROAD_SYSTEM, toRoad } from "./_lib/road.js";
import { DAILY_BUDGET_USD, addSpend, allowVisitor, hashVisitor, spentToday, reserveSpend } from "./_lib/limits.js";

/*
 * POST /api/value  { text }                     ->  { route, items, reason }
 * POST /api/value  { text, kind: "direction" }  ->  { route: "draft", draft } or { route: "clarify", reason }
 * POST /api/value  { text, kind: "road" }       ->  { route: "options", noticed, options } or { route: "ask", ask }
 *
 * Reads a description of work experience with Claude and returns up to three directions,
 * each resting on a sentence the visitor wrote. With kind "direction" the visitor already has a
 * service in mind, and gets back wording for it. The text is sent to the model and is
 * not stored or logged anywhere by this route. Both kinds share the same budget and visitor limit.
 *
 * When there is no key, the budget is spent, or the model fails, the route answers with an
 * error code and the page falls back to its own rules in the browser.
 */

const MAX_BODY_BYTES = 64_000;
const TIMEOUT_MS = 50_000;
// The questions a page may ask besides discovery. "road" is the main page; "direction" serves classic.html.
const KINDS = {
  direction: { system: DIRECTION_SYSTEM, schema: DIRECTION_SCHEMA, shape: toDirection },
  road: { system: ROAD_SYSTEM, schema: ROAD_SCHEMA, shape: toRoad },
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

/** True only for requests our own page sent, so another site cannot spend the budget. */
export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** The address is used only to build a one-way daily hash. It is never stored. */
function visitorAddress(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0].trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

async function readInput(request, requireConsent = false) {
  const declared = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null;
  let raw;
  try {
    raw = await request.text();
  } catch {
    return null;
  }
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) return null;
  try {
    const body = JSON.parse(raw);
    if (requireConsent && body?.consent !== true) return null;
    if (body?.kind !== undefined && !Object.hasOwn(KINDS, String(body.kind))) return null;
    const text = prepareText(body?.text);
    return text ? { text, kind: body.kind || "discovery" } : null;
  } catch {
    return null;
  }
}

/** Built from a factory so tests can pass a fake client; Vercel calls the exported POST. */
export function makeHandler(deps = {}) {
  return (request) => handle(request, deps);
}

// Fail closed. Activation requires explicit operator configuration in Preview only.
// Preview opens with COMPASS_MODEL_PILOT; production only with its own flag, COMPASS_MODEL_PUBLIC (owner, 22.12).
export function pilotEnabled(env=process.env){return (env.VERCEL_ENV==="preview"&&env.COMPASS_MODEL_PILOT==="1")||(env.VERCEL_ENV==="production"&&env.COMPASS_MODEL_PUBLIC==="1");}
export function makePilotHandler(deps={}){return request=>pilotEnabled(deps.env||process.env)?handle(request,{...deps,requireConsent:true}):json({error:"local_only"},503);}
export const POST=makePilotHandler();

async function handle(request, deps) {
  if (!sameOrigin(request)) return json({ error: "origin" }, 403);
  const input = await readInput(request, deps.requireConsent);
  if (!input) return json({ error: "bad_input" }, 400);
  const { text, kind } = input, asked = Object.hasOwn(KINDS, kind) ? KINDS[kind] : null;
  if (inspectText(text).findings.length) return json({error:"remove_identifiers"},400);

  const env = deps.env || process.env;
  if (!env.ANTHROPIC_API_KEY && !deps.client) return json({ error: "not_connected" }, 503);

  const now = new Date();
  if (spentToday(now) >= DAILY_BUDGET_USD) return json({ error: "budget" }, 503);
  const release=reserveSpend(requestReserveUsd(text),now);
  if(!release)return json({error:"budget"},503);
  if (!allowVisitor(hashVisitor(visitorAddress(request), now), now)){release();return json({error:"rate_limited"},429);}

  const started = Date.now();
  let outcome = "error";
  let usd = 0;
  let counts = null;
  try {
    const client = deps.client || new Anthropic({ maxRetries: 0, timeout: TIMEOUT_MS });
    const message = await client.messages.create({
      model: MODEL,
      max_tokens: 6000,
      system: asked ? asked.system : SYSTEM,
      output_config: { effort: EFFORT, format: { type: "json_schema", schema: asked ? asked.schema : SCHEMA } },
      messages: [{ role: "user", content: userMessage(text) }],
    });
    usd = costUsd(MODEL, message.usage);
    if (message.stop_reason === "refusal" || message.stop_reason === "max_tokens" || message.stop_reason === "schema_enforcement_failed") {
      outcome = message.stop_reason;
      return json({ error: "model" }, 502);
    }
    if (asked) {
      const { counts: seen = null, ...result } = asked.shape(parseAnswer(message), text);
      counts = seen;
      outcome = result.route;
      return result.route === "error" ? json({ error: "model" }, 502) : json(result);
    }
    const result = toItems(parseAnswer(message), text);
    counts = result.counts;
    outcome = result.route;
    if (result.route === "error") return json({ error: "model" }, 502);
    return json({ route: result.route, items: result.items, reason: result.reason });
  } catch (err) {
    // Numbers and the error class only. Never the visitor's text.
    outcome = Number.isInteger(err?.status) ? `api_${err.status}` : "error";
    console.error("[value] model request failed");
    return json({ error: "model" }, 502);
  } finally {
    addSpend(usd, now);
    release();
    console.log(
      `[value] done ${outcome} kind=${kind} ms=${Date.now() - started} usd=${usd.toFixed(4)} chars=${text.length} kept=${counts?.kept ?? 0} dropped=${counts?.dropped ?? 0} quotes_dropped=${counts?.quotes_dropped ?? 0}`,
    );
  }
}

export function GET() {
  return json({ error: "method" }, 405);
}
