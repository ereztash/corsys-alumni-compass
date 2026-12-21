// Closed lists for the measured pilot. The page observer and the server import the same lists,
// so a value the page could not have produced is rejected by the server as well.
// Nothing here carries free text: every value is a fixed code.

export const FAMILIES = Object.freeze({
 arrive: ["new"],
 start: ["discover", "existing"],
 screen: ["input", "results", "offer", "support", "buyer", "access", "demand", "ability", "ready", "other"],
 results_t: ["0-2", "2-5", "5-10", "10+"],
 route: ["local", "model"],
 method_switch: ["to_example", "to_personal", "to_model", "to_local"],
 discovery: ["personal", "example"],
 ownership: ["proposed", "same", "reframe", "reject"],
 gate: ["confirmed", "support_grounded", "support_explore", "support_practice"],
 remap: ["source_candidate", "template", "manual"],
 decision: ["check", "revise", "hold", "stop"],
 access: ["direct", "intro", "none", "unknown"],
 demand: ["unknown", "known", "asked", "paid"],
 // With stopper=1: what stopped a buyer from this audience. The same seven ids as STOPPERS in demand-stopper.js.
 stopper: ["price", "trust", "urgency", "risk", "effort", "self", "none"],
 action: ["practice", "locate", "intro", "discovery", "pilot"],
 copy: ["draft", "status", "next"],
 field: ["blocked", "practice_done", "contact_found", "intro_sent", "draft", "sent"],
 price_typed: ["yes"],
 prior_purpose: ["feedback", "need", "offer", "price", "other"],
 prior_response: ["unknown", "pending", "no_reply", "declined", "received", "meeting", "price_said"],
 prior_action: ["cleared"],
 // The page was hidden or closed (tab switch, app switch, close). Sent once until something else happens.
 exit: ["hidden"],
 // With fast=1 (fast-road.js): the three-screen road. Which direction step was used, how the person is known,
 // and how each rung of the evidence ladder was marked. Closed codes only, like everything above.
 fast: ["pick", "none", "own"],
 relation: ["need", "bridge", "peer", "none", "stop"],
 evidence: ["experience", "buyer", "access", "need", "ask"].flatMap(r => ["has", "sign", "unknown"].map(m => r + "_" + m)),
 // With pain=1 (pain-entry.js): what the person said is stuck, chosen on the landing before the first question.
 pain: ["clients", "offer", "niche", "price", "special", "other"],
 // With pain=1: under the name the tool gives, the person says yes or not exactly; "words" is sent when they go on
 // with a wording of their own. The wording itself is never sent.
 name_fit: ["yes", "inexact", "words"],
 // With pain=1: the person answered the bridge question (asked when their first text held no case). The answer is never sent.
 bridge: ["go"],
});

// Three kinds that must never be mixed in one count:
// observed = what the page saw the person do; reported = what the person said about the world;
// verified = an outcome checked outside the tool. The tool never produces "verified".
const REPORTED = new Set(["access", "demand", "field", "prior_purpose", "prior_response", "stopper", "relation", "evidence", "pain"]);
export function kindOf(family, value) {
 if (family === "gate" && value === "support_grounded") return "reported";
 return REPORTED.has(family) ? "reported" : "observed";
}

// URL flags that change what the visitor sees. Stored as part of the version tag only.
export const FLAGS = Object.freeze(["aarrr", "access", "bridge", "gate", "history", "model", "ownership", "remap", "research", "ux", "stopper", "atlas_static", "demo_resume", "fast", "pain"]);
export function flagsFrom(search) {
 const q = new URLSearchParams(search);
 const out = [];
 for (const f of FLAGS) {
  if (f === "atlas_static") { if (q.get("atlas") === "static") out.push(f); }
  else if (f === "demo_resume") { if (q.get("demo") === "resume") out.push(f); }
  else if (q.get(f) === "1") out.push(f);
 }
 return out;
}

// maxSeq caps one journey at 30 stored batches, so one journey cannot use more than 30 of the
// plan's 2,000 monthly write operations (Vercel Hobby, shared by every project in the account).
export const LIMITS = Object.freeze({ bodyBytes: 4096, eventsPerFlush: 50, maxSeq: 29, maxSeconds: 86400, eventsPerJourney: 400 });

// The server stops storing at endsAt (00:00 on 1.2.2027, Israel time). Every stored record is deleted by
// deleteBy with scripts/measure-delete.mjs, which is run by hand and checks that nothing is left.
export const COLLECTION = Object.freeze({ endsAt: "2027-01-31T22:00:00Z", deleteBy: "2027-02-07" });
export const JOURNEY_ID = /^[0-9a-f]{12}$/;
export const SOURCES = Object.freeze(["real", "synthetic"]);

/** Returns the clean payload, or null for anything outside the closed lists. */
export function validatePayload(x) {
 if (!x || typeof x !== "object" || Array.isArray(x)) return null;
 const keys = Object.keys(x).sort().join(",");
 if (keys !== "e,f,j,q,s") return null;
 if (typeof x.j !== "string" || !JOURNEY_ID.test(x.j)) return null;
 if (!SOURCES.includes(x.s)) return null;
 if (!Number.isInteger(x.q) || x.q < 0 || x.q > LIMITS.maxSeq) return null;
 if (!Array.isArray(x.f) || x.f.length > FLAGS.length) return null;
 if (new Set(x.f).size !== x.f.length || x.f.some(f => !FLAGS.includes(f))) return null;
 if (!Array.isArray(x.e) || x.e.length < 1 || x.e.length > LIMITS.eventsPerFlush) return null;
 for (const ev of x.e) {
  if (!Array.isArray(ev) || ev.length !== 3) return null;
  const [family, value, t] = ev;
  if (typeof family !== "string" || !Object.hasOwn(FAMILIES, family)) return null;
  if (typeof value !== "string" || !FAMILIES[family].includes(value)) return null;
  if (!Number.isInteger(t) || t < 0 || t > LIMITS.maxSeconds || t % 5 !== 0) return null;
 }
 return { j: x.j, s: x.s, q: x.q, f: [...x.f].sort(), e: x.e.map(([a, b, c]) => [a, b, c]) };
}
