import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { FAMILIES, FLAGS, LIMITS, COLLECTION, flagsFrom, kindOf, validatePayload } from "../measure-codes.js";
import { makeHandler, measureEnabled, deploymentOf, sameOrigin as eventSameOrigin } from "../api/event.js";
import { sameOrigin as valueSameOrigin } from "../api/value.js";
import { LABELS, EXAMPLE_LABELS, PERSONAL_LABELS, REMAP_USE, REMAP_TEMPLATE_MARK, PRIOR_SAVE, NEXT_HEADING, FOCUS_PRACTICE, FOCUS_REVIEW, ACTION_PREFIXES, resultsBucket } from "../measure.js";
import { buildJourneys, funnel, renderMarkdown, outcomeOf, routeOf, measuredFamilies, versionsOf, NOT_MEASURABLE } from "../scripts/funnel.mjs";
import { makeDeleter, PREFIXES } from "../scripts/measure-delete.mjs";

const read = p => readFileSync(new URL("../" + p, import.meta.url));
const blobSha = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
const lock = JSON.parse(read("docs/design-copy-lock.json").toString("utf8"));
const TAG = '<script type="module" src="/measure.js"></script>';
const good = () => ({ j: "0123456789ab", s: "synthetic", f: ["ux"], q: 0, e: [["arrive", "new", 0], ["screen", "input", 5]] });

test("separation: removing the one measure tag gives the pilot's index.html byte for byte", () => {
 const html = read("index.html").toString("utf8");
 assert.equal(html.split(TAG).length - 1, 1, "exactly one measure tag");
 assert.ok(html.indexOf(TAG) < html.indexOf('src="/app.js"'), "measure.js loads before app.js");
 assert.equal(blobSha(Buffer.from(html.replace(TAG, ""), "utf8")), lock.fieldCall?.parentIndex ?? lock.releaseReadiness?.parentIndex ?? lock.measuredPilot.parentIndex, "index.html is its parent plus one measure tag");
 assert.equal(blobSha(read("app.js")), lock.sourceFiles["app.js"], "app.js unchanged");
 assert.equal(blobSha(read("api/_lib/engine.js")), lock.sourceFiles["api/_lib/engine.js"], "engine unchanged");
});

test("closed list: valid batch passes, anything else is rejected", () => {
 assert.deepEqual(validatePayload(good()), { ...good(), f: ["ux"] });
 assert.equal(LIMITS.maxSeq, 29, "one journey stores at most 30 batches");
 assert.ok(validatePayload({ ...good(), q: LIMITS.maxSeq }));
 assert.ok(validatePayload({ ...good(), e: [["exit", "hidden", 10]] }));
 const bad = [
  { ...good(), extra: 1 },
  { ...good(), j: "user@example" },
  { ...good(), j: "0123456789AB" },
  { ...good(), s: "prod" },
  { ...good(), q: -1 },
  { ...good(), q: 1000 },
  { ...good(), q: LIMITS.maxSeq + 1 },
  { ...good(), f: ["unknown"] },
  { ...good(), f: ["ux", "ux"] },
  { ...good(), e: [] },
  { ...good(), e: [["screen", "חופשי", 0]] },
  { ...good(), e: [["screen", "x".repeat(300), 0]] },
  { ...good(), e: [["name", "dana", 0]] },
  { ...good(), e: [["screen", "input", 3]] },
  { ...good(), e: [["screen", "input", "5"]] },
  { ...good(), e: [["screen", "input", 5, "extra"]] },
  { ...good(), e: Array.from({ length: 51 }, () => ["screen", "input", 0]) },
  null, [], "text",
 ];
 for (const b of bad) assert.equal(validatePayload(b), null, JSON.stringify(b)?.slice(0, 80));
});

test("kinds stay apart: reported values are never counted as observed, nothing is verified", () => {
 assert.equal(kindOf("screen", "ready"), "observed");
 assert.equal(kindOf("copy", "draft"), "observed");
 assert.equal(kindOf("demand", "paid"), "reported");
 assert.equal(kindOf("field", "sent"), "reported");
 assert.equal(kindOf("gate", "support_grounded"), "reported");
 assert.equal(kindOf("gate", "confirmed"), "observed");
 assert.equal(kindOf("exit", "hidden"), "observed");
 for (const [family, values] of Object.entries(FAMILIES)) for (const v of values) assert.notEqual(kindOf(family, v), "verified");
});

test("version flags come only from the closed flag list", () => {
 assert.deepEqual(flagsFrom("?ux=1&model=1&measure=1&name=dana&atlas=static"), ["model", "ux", "atlas_static"]);
 assert.deepEqual(flagsFrom("?ux=0"), []);
 assert.ok(FLAGS.every(f => /^[a-z_]+$/.test(f)));
 assert.deepEqual(flagsFrom("?measure=1&model=1&ux=1&stopper=1"), ["model", "ux", "stopper"]);
});

test("stopper answers: the measured list is exactly the page's seven ids, and they count as reported", async () => {
 const { STOPPERS } = await import("../demand-stopper.js");
 assert.deepEqual(FAMILIES.stopper, STOPPERS.map(s => s.id));
 for (const v of FAMILIES.stopper) assert.equal(kindOf("stopper", v), "reported");
 assert.ok(validatePayload({ j: "0123456789ab", s: "synthetic", f: ["stopper"], q: 0, e: [["stopper", "trust", 10]] }));
 assert.equal(validatePayload({ j: "0123456789ab", s: "synthetic", f: ["stopper"], q: 0, e: [["stopper", "money", 10]] }), null);
});

const req = (body, headers = {}) => new Request("https://compass.test/api/event", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers: { origin: "https://compass.test", host: "compass.test", "content-type": "application/json", ...headers } });
const ON = { COMPASS_MEASURE: "1", VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_SHA: "abcdef1234567", VERCEL_GIT_COMMIT_REF: "experiment/measured-pilot-2026-12-14", VERCEL_DEPLOYMENT_ID: "dpl_TEST123abc" };

test("server is off unless explicitly enabled outside Production", async () => {
 assert.equal(measureEnabled({}), false);
 assert.equal(measureEnabled({ COMPASS_MEASURE: "1", VERCEL_ENV: "production" }), false);
 assert.equal(measureEnabled(ON), true);
 let calls = 0;
 for (const env of [{}, { COMPASS_MEASURE: "1", VERCEL_ENV: "production" }]) {
  const r = await makeHandler({ env, put: async () => { calls++; } })(req(good()));
  assert.equal(r.status, 204);
  assert.equal(r.headers.get("x-measure"), "off");
 }
 assert.equal(calls, 0);
});

test("server stores only code, value, time and version tag; no IP or agent", async () => {
 const stored = [];
 const h = makeHandler({ env: ON, now: () => new Date("2026-12-14T10:11:42.123Z"), put: async (path, body, opts) => { stored.push({ path, body: JSON.parse(body), opts }); } });
 const r = await h(req(good(), { "x-forwarded-for": "203.0.113.9", "user-agent": "Test/1.0" }));
 assert.equal(r.status, 204);
 assert.equal(stored.length, 1);
 const { path, body, opts } = stored[0];
 assert.equal(path, "events/synthetic/abcdef1/2026-12-14/0123456789ab-000.json");
 assert.equal(opts.access, "private");
 assert.deepEqual(Object.keys(body).sort(), ["b", "d", "e", "f", "j", "q", "r", "s", "schema", "v"]);
 assert.equal(body.r, "2026-12-14T10:11Z");
 assert.equal(body.v, "abcdef1");
 assert.equal(body.d, "dpl_TEST123abc");
 assert.equal(body.schema, 2);
 assert.equal(deploymentOf({ VERCEL_DEPLOYMENT_ID: "dpl_x y" }), "unknown");
 assert.equal(deploymentOf({}), "unknown");
 const text = JSON.stringify(body);
 assert.ok(!text.includes("203.0.113.9") && !text.includes("Test/1.0"));
});

test("server rejects cross-origin, oversized and invalid bodies, and survives a store failure", async () => {
 let calls = 0;
 const h = makeHandler({ env: ON, put: async () => { calls++; } });
 assert.equal((await h(req(good(), { origin: "https://evil.test" }))).status, 403);
 assert.equal((await h(req("x".repeat(5000)))).status, 400);
 assert.equal((await h(req({ ...good(), note: "free text" }))).status, 400);
 assert.equal((await h(req("{not json"))).status, 400);
 assert.equal(calls, 0);
 const dup = await makeHandler({ env: ON, put: async () => { throw new Error("This blob already exists"); } })(req(good()));
 assert.equal(dup.status, 204);
 assert.equal(dup.headers.get("x-measure"), "duplicate");
 const down = await makeHandler({ env: ON, put: async () => { throw new Error("service unavailable"); } })(req(good()));
 assert.equal(down.status, 503);
});

test("server stops storing at the collection end date", async () => {
 assert.equal(COLLECTION.endsAt, "2027-01-31T22:00:00Z");
 assert.equal(COLLECTION.deleteBy, "2027-02-07");
 let calls = 0;
 const at = iso => makeHandler({ env: ON, now: () => new Date(iso), put: async () => { calls++; } })(req(good()));
 const before = await at("2027-01-31T21:59:59Z");
 assert.equal(before.headers.get("x-measure"), "stored");
 const after = await at("2027-01-31T22:00:00Z");
 assert.equal(after.status, 204);
 assert.equal(after.headers.get("x-measure"), "ended");
 assert.equal(calls, 1);
});

test("the copied origin rule matches api/value.js", () => {
 const cases = [
  { origin: "https://a.test", host: "a.test" },
  { origin: "https://a.test", host: "b.test" },
  { origin: "https://a.test", "x-forwarded-host": "a.test", host: "internal" },
  { host: "a.test" },
  { origin: "not a url", host: "a.test" },
 ];
 for (const h of cases) {
  const r = new Request("https://a.test/api/event", { method: "POST", headers: h });
  assert.equal(eventSameOrigin(r), valueSameOrigin(r), JSON.stringify(h));
 }
});

test("every label the observer maps still exists verbatim in the app", () => {
 const app = read("app.js").toString("utf8");
 const all = [...LABELS.keys(), ...EXAMPLE_LABELS, ...PERSONAL_LABELS, REMAP_USE, REMAP_TEMPLATE_MARK, PRIOR_SAVE, NEXT_HEADING, FOCUS_PRACTICE, FOCUS_REVIEW, ...ACTION_PREFIXES.map(([p]) => p)];
 for (const label of all) assert.ok(app.includes(label), "missing in app.js: " + label);
 for (const [family, value] of LABELS.values()) assert.ok(FAMILIES[family].includes(value), family + ":" + value);
 for (const id of ["prior-purpose", "prior-response", "j-price", "route-discover", "route-existing"]) assert.ok(app.includes(id) || read("index.html").toString("utf8").includes(id), id);
 for (const name of ['r.name="ux-decision"', 'r.name="early-access"']) assert.ok(app.includes(name) || read("decision-ux.js").toString("utf8").includes(name), name);
});

test("observer never stores anything on the device and reads no typed text", () => {
 const src = read("measure.js").toString("utf8");
 for (const banned of ["localStorage", "sessionStorage", "document.cookie", "indexedDB", "navigator.userAgent"]) assert.ok(!src.includes(banned), banned);
 const valueReads = src.match(/\.value(?![\w-])/g) || [];
 assert.ok(valueReads.length <= 5, "only the price emptiness check, two prior-action select codes and two radio codes read .value");
});

test("results time buckets", () => {
 assert.deepEqual([0, 115, 120, 299, 300, 599, 600, 4000].map(resultsBucket), ["0-2", "0-2", "2-5", "2-5", "5-10", "5-10", "10+", "10+"]);
});

test("funnel: furthest stage, stop point, lost batches, and reported kept apart", () => {
 const rec = (j, q, e, f = []) => ({ schema: 1, j, s: "synthetic", f, q, e, v: "abcdef1", b: "x", r: "2026-12-14T10:00Z" });
 const records = [
  rec("aaaaaaaaaaaa", 0, [["arrive", "new", 0], ["start", "discover", 5], ["screen", "input", 5]]),
  rec("aaaaaaaaaaaa", 1, [["discovery", "example", 10], ["screen", "results", 15], ["route", "local", 15]]),
  rec("bbbbbbbbbbbb", 0, [["arrive", "new", 0], ["start", "discover", 5]]),
  rec("bbbbbbbbbbbb", 2, [["screen", "access", 60], ["access", "direct", 65], ["screen", "demand", 65], ["demand", "paid", 70], ["screen", "ready", 70], ["copy", "draft", 80]]),
  { ...rec("cccccccccccc", 0, [["arrive", "new", 0]]), e: [["name", "dana", 0]] },
 ];
 const js = buildJourneys(records);
 assert.equal(js.length, 2, "invalid record dropped");
 const [a, b] = js;
 assert.equal(a.furthest, "results");
 assert.equal(a.lastScreen, "results");
 assert.deepEqual(a.missing, []);
 assert.equal(b.furthest, "copy");
 assert.deepEqual(b.missing, [1]);
 assert.deepEqual(b.reported.map(x => x[0] + ":" + x[1]), ["access:direct", "demand:paid"]);
 assert.ok(!b.observed.some(x => x[0] === "demand"));
 const [g] = funnel(js);
 assert.equal(g.n, 2);
 assert.equal(g.reached[0], 2);
 assert.equal(g.reached[3], 2);
 assert.equal(g.reached[10], 1);
 assert.equal(g.seen[3], 1, "results seen only by the journey whose batch arrived");
 assert.equal(g.seen[6], 0, "the audience screen was skipped on this path");
 assert.equal(g.reached[6], 1, "but one journey got past it");
 assert.equal(g.lastMeasured.results, 1);
 assert.equal(g.lastMeasured.copy, 1);
 assert.equal(g.lostBatches, 1);
 assert.equal(g.capped, 0);
 const capped = buildJourneys([rec("dddddddddddd", LIMITS.maxSeq, [["arrive", "new", 0]])]);
 assert.equal(capped[0].capped, true, "a journey at the batch cap is flagged, its tail may be missing");
 assert.equal(funnel(capped)[0].capped, 1);
 assert.equal(a.route, "local");
 assert.equal(b.route, "none", "no directions screen: came with an existing direction");
 assert.deepEqual(g.routes.map(r => [r.route, r.n]), [["local", 1], ["none", 1]]);
 const md = renderMarkdown(js, "synthetic", { versions: () => ({ engine: "e1", interface: "i1", measurement: "m1" }) });
 assert.ok(!md.includes("—") && !md.includes("!"));
 assert.ok(!md.includes("נעצרו") && !md.includes("נתקע ב"), "never says where someone stopped or got stuck");
 assert.ok(md.includes("התחנה האחרונה שנמדדה"));
 assert.ok(md.includes("מנוע e1 · ממשק i1 · מדידה m1"));
 assert.ok(md.includes("לא נרשם"), "records without a deployment id say so");
 assert.ok(md.includes("אין השוואה בין הטבלאות"));
 for (const line of NOT_MEASURABLE) assert.ok(md.includes(line));
});

test("time to value: first event at or past a stage, never imputed, lost batches left out", () => {
 const rec = (j, q, e) => ({ schema: 1, j, s: "synthetic", f: [], q, e, v: "abcdef1", b: "x", r: "2026-12-14T10:00Z" });
 const js = buildJourneys([
  rec("aaaaaaaaaaaa", 0, [["arrive", "new", 0], ["start", "discover", 5], ["screen", "input", 10], ["screen", "results", 40], ["route", "local", 40], ["screen", "ready", 120], ["copy", "draft", 130]]),
  rec("bbbbbbbbbbbb", 0, [["arrive", "new", 0], ["start", "discover", 5], ["screen", "input", 10], ["screen", "results", 60], ["route", "local", 60]]),
  rec("cccccccccccc", 0, [["arrive", "new", 0], ["start", "discover", 5]]),
  rec("dddddddddddd", 0, [["arrive", "new", 0]]),
  rec("dddddddddddd", 2, [["screen", "ready", 90]]),
 ]);
 const [a] = js;
 assert.equal(a.at.results, 40);
 assert.equal(a.at.ready, 120);
 assert.equal(a.at.copy, 130);
 const [g] = funnel(js);
 assert.deepEqual(g.time.results, { n: 2, median: 50, min: 40, max: 60, notReached: 1, incomplete: 1 }, "the journey that never got there has no time; the one with a lost batch is left out");
 const local = g.routes.find(r => r.route === "local");
 assert.deepEqual([local.time.ready.n, local.time.ready.notReached, local.time.copy.median], [1, 1, 130]);
 const md = renderMarkdown(js, "synthetic", { versions: () => ({ engine: "e1", interface: "i1", measurement: "m1" }) });
 assert.ok(md.includes("זמן עד ערך") && md.includes("לא זמן שעון") && md.includes("40 עד 60"));
 assert.ok(!md.includes("—") && !md.includes("!"));
});

test("endings come only from signals that were sent; silence is unknown", () => {
 const j = (events, furthest) => ({ events, last: events[events.length - 1] || null, furthest });
 assert.equal(outcomeOf(j([["screen", "ready", 60], ["copy", "draft", 70], ["exit", "hidden", 75]], "copy")), "task");
 assert.equal(outcomeOf(j([["screen", "results", 30], ["route", "local", 30], ["exit", "hidden", 40]], "results")), "left_after_value");
 assert.equal(outcomeOf(j([["arrive", "new", 0], ["screen", "input", 5], ["exit", "hidden", 20]], "input")), "left_before_value");
 assert.equal(outcomeOf(j([["screen", "results", 30], ["route", "model", 30]], "results")), "unknown");
 assert.equal(outcomeOf(j([["arrive", "new", 0], ["screen", "input", 5]], "input")), "unknown", "no exit signal is not abandonment");
 assert.equal(routeOf([["route", "local", 10], ["method_switch", "to_model", 30]]), "mixed");
 assert.equal(routeOf([["route", "model", 10]]), "model");
 assert.equal(routeOf([["screen", "offer", 10]]), "none");
});

test("measured list: what appeared, what is defined but absent", () => {
 const m = measuredFamilies([{ events: [["arrive", "new", 0], ["screen", "input", 5], ["screen", "results", 10]] }]);
 assert.deepEqual(m.counts.screen, { events: 2, journeys: 1 });
 assert.ok(m.absent.includes("copy") && m.absent.includes("exit") && !m.absent.includes("arrive"));
 assert.deepEqual(versionsOf("local00"), { engine: "לא ידוע", interface: "לא ידוע", measurement: "לא ידוע" });
 const calls = [];
 const v = versionsOf("abcdef1", args => { calls.push(args); return "1234567\n"; });
 assert.deepEqual(v, { engine: "1234567", interface: "1234567", measurement: "1234567" });
 assert.ok(calls.every(a => a[0] === "log" && a[3] === "abcdef1" && a[4] === "--"));
});

test("deletion: deletes everything under the prefix, then proves none are left", async () => {
 const fakeStore = (n, stuck = 0) => {
  let urls = Array.from({ length: n }, (_, i) => "https://x.test/events/synthetic/" + i);
  const deleted = [];
  return {
   deleted,
   list: async ({ prefix, cursor }) => {
    const all = urls.filter(u => u.includes(prefix));
    const start = cursor ? Number(cursor) : 0;
    return { blobs: all.slice(start, start + 1000).map(url => ({ url })), hasMore: start + 1000 < all.length, cursor: String(start + 1000) };
   },
   del: async batch => { deleted.push(batch.length); urls = urls.filter(u => !batch.includes(u) || stuck-- > 0); },
  };
 };
 const s1 = fakeStore(250);
 const r1 = await makeDeleter({ ...s1, wait: async () => {} })({ source: "synthetic" });
 assert.deepEqual([r1.found, r1.deleted, r1.remaining], [250, 250, 0]);
 assert.deepEqual(s1.deleted, [100, 100, 50]);
 assert.ok(!JSON.stringify(r1).includes("x.test"), "the receipt holds counts, not ids");
 const s2 = fakeStore(5, 1);
 const r2 = await makeDeleter({ ...s2, wait: async () => {} })({ source: "synthetic" });
 assert.equal(r2.remaining, 1, "a record that was not deleted is reported");
 const s3 = fakeStore(5);
 const r3 = await makeDeleter({ ...s3, wait: async () => {} })({ source: "synthetic", dryRun: true });
 assert.deepEqual([r3.found, r3.remaining, s3.deleted.length], [5, 5, 0]);
 await assert.rejects(makeDeleter(s3)({ source: "events/../" }));
 assert.deepEqual(Object.values(PREFIXES), ["events/real/", "events/synthetic/", "events/"]);
});
