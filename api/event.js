// Receives closed measurement codes from measure.js and stores each batch as one private blob.
// Off unless COMPASS_MEASURE=1 and the deployment is not Production, and stops storing at COLLECTION.endsAt.
// No IP, no user agent, no free text is stored.
import { validatePayload, LIMITS, COLLECTION } from "../measure-codes.js";

/** Same rule as sameOrigin in api/value.js, copied so this function does not load the model client. */
export function sameOrigin(request) {
 const origin = request.headers.get("origin");
 if (!origin) return false;
 const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
 if (!host) return false;
 try { return new URL(origin).host === host; } catch { return false; }
}

function reply(status, note) {
 return new Response(null, { status, headers: { "cache-control": "no-store", "x-measure": note } });
}

export function measureEnabled(env = process.env) {
 return env.COMPASS_MEASURE === "1" && env.VERCEL_ENV !== "production";
}

/** The deployment that served the page, so every report can name the exact build. Anything unexpected becomes "unknown". */
export function deploymentOf(env = process.env) {
 const d = String(env.VERCEL_DEPLOYMENT_ID || "");
 return /^dpl_[A-Za-z0-9]{1,40}$/.test(d) ? d : "unknown";
}

/** Built from a factory so tests can pass a fake store; Vercel calls the exported POST. */
export function makeHandler(deps = {}) {
 return async request => {
  const env = deps.env || process.env;
  if (!measureEnabled(env)) return reply(204, "off");
  const now = (deps.now || (() => new Date()))();
  if (now >= new Date(COLLECTION.endsAt)) return reply(204, "ended");
  if (!sameOrigin(request)) return reply(403, "origin");
  let raw;
  try { raw = await request.text(); } catch { return reply(400, "body"); }
  if (!raw || new TextEncoder().encode(raw).length > LIMITS.bodyBytes) return reply(400, "size");
  let clean;
  try { clean = validatePayload(JSON.parse(raw)); } catch { clean = null; }
  if (!clean) return reply(400, "invalid");
  const version = String(env.VERCEL_GIT_COMMIT_SHA || "local").slice(0, 7);
  const branch = String(env.VERCEL_GIT_COMMIT_REF || "local").slice(0, 80);
  const minute = now.toISOString().slice(0, 16) + "Z";
  const record = { schema: 2, ...clean, v: version, d: deploymentOf(env), b: branch, r: minute };
  const path = `events/${clean.s}/${version}/${minute.slice(0, 10)}/${clean.j}-${String(clean.q).padStart(3, "0")}.json`;
  try {
   const put = deps.put || (await import("@vercel/blob")).put;
   await put(path, JSON.stringify(record), { access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: false });
   return reply(204, "stored");
  } catch (e) {
   if (/exist/i.test(String(e && e.message))) return reply(204, "duplicate");
   return reply(503, "store");
  }
 };
}

export const POST = makeHandler();

export function GET() {
 return reply(405, "method");
}
