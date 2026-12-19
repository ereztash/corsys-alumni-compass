// Reading a short answer: Claude reads, the code routes. No network here; the client is always a fake.
// What Claude actually reads well or badly was measured in docs/release-readiness/reading-run.json.
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GET, POST, READ_MODEL, makeReadHandler } from "../api/read.js";
import { PER_VISITOR_DAILY, PER_VISITOR_READS, addSpend, allowVisitor, hashVisitor, resetLimits, spentToday } from "../api/_lib/limits.js";
import { QUESTIONS, READ_SCHEMA, shapeReading } from "../api/_lib/reader.js";
import { readingSignal, routeReading } from "../answer-reading.js";
import { localRules } from "../scripts/local-rules.mjs";

const enabled = { VERCEL_ENV: "preview", COMPASS_MODEL_PILOT: "1" };
const HOST = "preview.example";
const text = "A short checklist for new hires. A template for the weekly report, or a one hour call.";
const several = { status: "several", pieces: [{ field: "deliverable", quote: "A short checklist for new hires" }, { field: "deliverable", quote: "A template for the weekly report" }, { field: "deliverable", quote: "a one hour call" }] };
const post = (body, { origin = `https://${HOST}`, ip = "203.0.113.7" } = {}) => new Request(`https://${HOST}/api/read`, { method: "POST", headers: { origin, host: HOST, "content-type": "application/json", "x-forwarded-for": ip }, body: typeof body === "string" ? body : JSON.stringify(body) });
const fake = (answer, over = {}) => {
  const calls = [];
  return { calls, messages: { create: async (args) => { calls.push(args); if (answer instanceof Error) throw answer; return { stop_reason: "end_turn", usage: { input_tokens: 1000, output_tokens: 200 }, content: [{ type: "text", text: JSON.stringify(answer) }], ...over }; } } };
};
const ask = (client, body = { question: "deliverable", text, consent: true }, opt) => makeReadHandler({ env: enabled, client })(post(body, opt));
beforeEach(resetLimits);

test("read: closed outside Preview, without the flag, and for GET", async () => {
  const client = fake(several);
  for (const env of [{}, { VERCEL_ENV: "preview" }, { VERCEL_ENV: "production", COMPASS_MODEL_PILOT: "1" }]) {
    const r = await makeReadHandler({ env, client })(post({ question: "deliverable", text, consent: true }));
    assert.deepEqual([r.status, (await r.json()).error], [503, "local_only"]);
  }
  assert.equal((await POST(post({ question: "deliverable", text, consent: true }))).status, 503);
  assert.equal(GET().status, 405);
  assert.equal(client.calls.length, 0);
});

test("read: nothing reaches the model without consent, from another site, with identifiers, or with bad input", async () => {
  const client = fake(several);
  const cases = [
    [{ question: "deliverable", text }, 400, "bad_input"],
    [{ question: "deliverable", text, consent: "true" }, 400, "bad_input"],
    [{ question: "price", text, consent: true }, 400, "bad_input"],
    [{ question: "constructor", text, consent: true }, 400, "bad_input"],
    [{ question: "deliverable", text: "א", consent: true }, 400, "bad_input"],
    [{ question: "deliverable", text: "א".repeat(1201), consent: true }, 400, "bad_input"],
    ["{", 400, "bad_input"],
    [{ question: "deliverable", text: text + " test@example.com", consent: true }, 400, "remove_identifiers"],
  ];
  for (const [body, status, error] of cases) {
    const r = await ask(client, body);
    assert.deepEqual([r.status, (await r.json()).error], [status, error], JSON.stringify(body).slice(0, 80));
  }
  assert.equal((await ask(client, undefined, { origin: "https://other.example" })).status, 403);
  assert.equal(client.calls.length, 0);
});

test("read: the model that passed the test, the fixed schema, and only status and the visitor's words come back", async () => {
  const client = fake(several);
  const r = await ask(client);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), several);
  const [call] = client.calls;
  assert.equal(call.model, "claude-haiku-5-5");
  assert.equal(call.model, READ_MODEL);
  assert.deepEqual(call.output_config.format, { type: "json_schema", schema: READ_SCHEMA });
  assert.ok(call.messages[0].content.includes(QUESTIONS.deliverable));
  assert.ok(!call.system.includes(text), "the answer stays out of the instructions");
  assert.ok(spentToday() > 0);
});

test("read: words the visitor did not write, a cut answer, a refusal and a failure all keep the local path", async () => {
  const invented = { status: "one", pieces: [{ field: "deliverable", quote: "A full onboarding program" }] };
  const bad = [fake(invented), fake({ status: "great", pieces: [] }), fake(several, { stop_reason: "max_tokens" }), fake(several, { stop_reason: "refusal" }), fake(several, { content: [] }), fake(Object.assign(new Error("x"), { status: 529 }))];
  for (const client of bad) {
    const r = await ask(client);
    assert.deepEqual([r.status, await r.json()], [502, { error: "model" }]);
    assert.equal(client.calls.length, 1);
  }
});

test("read: the log holds numbers only", async () => {
  const lines = [], { log, error } = console;
  console.log = console.error = (...a) => lines.push(a.join(" "));
  try { await ask(fake(several)); await ask(fake(new Error(text))); } finally { console.log = log; console.error = error; }
  assert.ok(lines.length >= 2);
  for (const l of lines) for (const word of ["checklist", "template", "203.0.113.7"]) assert.ok(!l.includes(word), l);
});

test("read: one daily budget for both routes, a separate count per visitor", async () => {
  const visitor = hashVisitor("203.0.113.7");
  for (let i = 0; i < PER_VISITOR_READS; i++) assert.equal((await ask(fake(several))).status, 200);
  assert.equal((await ask(fake(several))).status, 429);
  assert.equal((await ask(fake(several), undefined, { ip: "203.0.113.8" })).status, 200);
  for (let i = 0; i < PER_VISITOR_DAILY; i++) assert.equal(allowVisitor(visitor), true, "reading short answers used up the full readings");
  addSpend(1000);
  const client = fake(several);
  assert.deepEqual([(await ask(client, undefined, { ip: "203.0.113.9" })).status, client.calls.length], [503, 0]);
});

test("a reading is kept only when every part is the visitor's words and fits the question", () => {
  const he = "דף הסבר קצר לצוות הקבלה. תבנית למייל חוזר";
  const q = (field, quote) => ({ field, quote });
  assert.deepEqual(shapeReading({ status: "one", pieces: [q("deliverable", "דף הסבר קצר לצוות הקבלה")] }, "deliverable", he)?.status, "one");
  assert.equal(shapeReading({ status: "none", pieces: [q("deliverable", "דף הסבר")] }, "deliverable", he).pieces.length, 0);
  const rejected = [
    [null, "deliverable"], [{ status: "one", pieces: [] }, "deliverable"], [{ status: "one" }, "deliverable"],
    [{ status: "one", pieces: [q("deliverable", "דף הסבר ארוך")] }, "deliverable"],
    [{ status: "one", pieces: [q("buyer", "צוות הקבלה")] }, "deliverable"],
    [{ status: "one", pieces: [q("price", "דף הסבר קצר")] }, "deliverable"],
    [{ status: "several", pieces: [q("deliverable", "דף הסבר קצר לצוות הקבלה")] }, "deliverable"],
    [{ status: "other", pieces: [q("deliverable", "דף הסבר קצר לצוות הקבלה")] }, "deliverable"],
    [{ status: "one", pieces: [q("buyer", "צוות הקבלה"), q("buyer", "דף הסבר קצר")] }, "direction"],
    [{ status: "one", pieces: [q("deliverable", "דף הסבר קצר לצוות הקבלה")] }, "price"],
  ];
  for (const [raw, question] of rejected) assert.equal(shapeReading(raw, question, he), null, JSON.stringify(raw));
});

test("code chooses the next step; no reading means the local path", () => {
  assert.deepEqual(routeReading(null, "deliverable"), { step: "local" });
  assert.deepEqual(routeReading({ status: "new", pieces: [] }, "deliverable"), { step: "local" });
  assert.deepEqual(routeReading({ status: "none", pieces: [] }, "buyer"), { step: "ask" });
  assert.deepEqual(routeReading(several, "deliverable"), { step: "choose", options: several.pieces.map((p) => p.quote) });
  assert.deepEqual(routeReading({ status: "other", pieces: [{ field: "action", quote: "בניתי טופס" }] }, "after"), { step: "move", field: "action", quote: "בניתי טופס" });
  assert.deepEqual(routeReading({ status: "one", pieces: [{ field: "deliverable", quote: "דף" }] }, "deliverable"), { step: "use", values: { deliverable: "דף" } });
  assert.deepEqual(routeReading({ status: "one", pieces: [{ field: "buyer", quote: "א" }, { field: "before", quote: "ב" }] }, "direction"), { step: "use", values: { buyer: "א", before: "ב" } });
});

// The condition locked before the run: at most 10% needless offers on Hebrew answers that the rule of today reads right.
test("the offer appears where the rule fails and stays quiet where it reads right", async () => {
  const { reading } = JSON.parse(readFileSync(new URL("../docs/release-readiness/reading-labels.json", import.meta.url), "utf8"));
  const rules = await localRules();
  const he = (x) => /[א-ת]/.test(x.text);
  const test = reading.filter((x) => x.split === "test");
  const right = test.filter((x) => x.language === "he" && rules.reading(x)?.status === x.status);
  const needless = right.filter((x) => readingSignal(x.question, x.text, { parts: x.question === "direction" }));
  assert.equal(right.length, 48);
  assert.ok(needless.length / right.length <= 0.1, needless.map((x) => x.id).join(" "));
  const wanted = test.filter((x) => rules.reading(x)?.status !== x.status);
  const missed = wanted.filter((x) => !readingSignal(x.question, x.text));
  assert.ok(missed.length / wanted.length <= 0.1, missed.map((x) => x.id).join(" "));
 for (const x of reading.filter((y) => !he(y))) assert.ok(readingSignal(x.question, x.text), x.id);
  assert.equal(readingSignal("deliverable", text), "language");
  assert.equal(readingSignal("deliverable", "תבנית להצעת מחיר לשיפוצים קטנים"), "");
  assert.equal(readingSignal("deliverable", ""), "");
  assert.equal(readingSignal("direction", "אני עוזר לחנויות קטנות", { parts: true }), "");
  assert.equal(readingSignal("direction", "אני עוזר לחנויות קטנות"), "parts");
});
