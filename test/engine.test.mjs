import test from "node:test";
import assert from "node:assert/strict";
import { normalize, prepareText, quoteFound, groundedQuote, toItems, parseAnswer, costUsd } from "../api/_lib/engine.js";
import { makeHandler } from "../api/value.js";
import { allowVisitor, addSpend, resetLimits, spentToday, PER_VISITOR_DAILY, DAILY_BUDGET_USD } from "../api/_lib/limits.js";

const TEXT = "עבדתי שש שנים במוקד שירות. אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים, והמנהלת אמרה שהחפיפה התקצרה.";

const direction = (over = {}) => ({
  title: "להכין נציגים חדשים לענות לבד",
  quotes: ["אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים"],
  deliverable: "ערכת קליטה לנציגים חדשים",
  buyer: "מנהלת מוקד שירות",
  pain: "חפיפה ארוכה",
  loss: "זמן של ותיקים",
  metric: "ימים עד שיחה ראשונה לבד",
  context: "מוקד שירות",
  relation: "נשען על המדריך שכתבו",
  ...over,
});

test("normalize unifies quote marks, dashes, spaces and niqqud", () => {
  assert.equal(normalize("  ״שָׁלוֹם״ — עולם  "), '"שלום" - עולם');
});

test("prepareText rejects short or non-string input and caps length", () => {
  assert.equal(prepareText("קצר"), null);
  assert.equal(prepareText(42), null);
  assert.equal(prepareText("א".repeat(7000)).length, 6000);
});

test("quoteFound accepts a real quote and rejects an invented one", () => {
  assert.ok(quoteFound("והפכתי אותן למדריך לנציגים חדשים.", TEXT));
  assert.ok(!quoteFound("ניהלתי צוות של עשרים נציגים", TEXT));
  assert.ok(!quoteFound("מוקד", TEXT), "too short to count as evidence");
});

test("toItems keeps a grounded direction and drops an invented one", () => {
  const answer = {
    route: "direct",
    clarify_reason: "",
    directions: [direction(), direction({ title: "ייעוץ", quotes: ["ניהלתי צוות של עשרים נציגים"] })],
  };
  const r = toItems(answer, TEXT);
  assert.equal(r.route, "direct");
  assert.equal(r.items.length, 1);
  assert.equal(r.items[0].source, "model");
  assert.equal(r.items[0].id, "m1");
  assert.deepEqual(r.counts, { returned: 2, kept: 1, dropped: 1, quotes_dropped: 1 });
});

test("toItems turns a clarify answer into a route with a reason", () => {
  const r = toItems({ route: "clarify", clarify_reason: "כתבתם מה למדתם, ועוד לא מה עשיתם.", directions: [] }, TEXT);
  assert.equal(r.route, "clarify");
  assert.equal(r.items.length, 0);
  assert.match(r.reason, /מה עשיתם/);
});

test("toItems caps at three directions and reports an unreadable answer as error", () => {
  const many = { route: "direct", clarify_reason: "", directions: [direction(), direction(), direction(), direction()] };
  assert.equal(toItems(many, TEXT).items.length, 3);
  assert.equal(toItems(null, TEXT).route, "error");
});

test("parseAnswer reads the first text block", () => {
  assert.deepEqual(parseAnswer({ content: [{ type: "thinking" }, { type: "text", text: '{"a":1}' }] }), { a: 1 });
  assert.equal(parseAnswer({ content: [{ type: "text", text: "not json" }] }), null);
});

test("costUsd prices input and output tokens", () => {
  assert.equal(costUsd("claude-opus-5-5", { input_tokens: 1_000_000, output_tokens: 0 }), 4);
  assert.equal(costUsd("claude-opus-5-5", { input_tokens: 0, output_tokens: 1_000_000 }), 20);
});

const HOST = "compass.test";
const req = (body, headers = {}) =>
  new Request(`https://${HOST}/api/value`, {
    method: "POST",
    headers: { "content-type": "application/json", host: HOST, origin: `https://${HOST}`, "x-forwarded-for": "203.0.113.7", ...headers },
    body: JSON.stringify(body),
  });

const fakeClient = (answer, usage = { input_tokens: 1000, output_tokens: 500 }) => {
  const calls = [];
  return {
    calls,
    messages: {
      create: async (params) => {
        calls.push(params);
        return { stop_reason: "end_turn", usage, content: [{ type: "text", text: JSON.stringify(answer) }] };
      },
    },
  };
};

test("handler refuses another origin and short text before calling the model", async () => {
  resetLimits();
  const client = fakeClient({});
  const handler = makeHandler({ client, env: {} });
  assert.equal((await handler(req({ text: TEXT }, { origin: "https://evil.test" }))).status, 403);
  assert.equal((await handler(req({ text: "קצר" }))).status, 400);
  assert.equal(client.calls.length, 0);
});

test("handler without a key answers not_connected", async () => {
  resetLimits();
  const res = await makeHandler({ env: {} })(req({ text: TEXT }));
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error, "not_connected");
});

test("handler returns grounded items and sends the text only inside the description tag", async () => {
  resetLimits();
  const client = fakeClient({ route: "direct", clarify_reason: "", directions: [direction()] });
  const res = await makeHandler({ client, env: {} })(req({ text: TEXT }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const body = await res.json();
  assert.equal(body.route, "direct");
  assert.equal(body.items.length, 1);
  assert.ok(client.calls[0].messages[0].content.startsWith("<description>\n"));
  assert.equal(client.calls[0].output_config.format.type, "json_schema");
  assert.ok(spentToday() > 0);
});

test("handler maps a refusal to 502", async () => {
  resetLimits();
  const client = {
    messages: { create: async () => ({ stop_reason: "refusal", usage: {}, content: [] }) },
  };
  assert.equal((await makeHandler({ client, env: {} })(req({ text: TEXT }))).status, 502);
});

test("handler stops a visitor after the daily limit and everyone after the budget", async () => {
  resetLimits();
  const client = fakeClient({ route: "direct", clarify_reason: "", directions: [direction()] }, { input_tokens: 0, output_tokens: 0 });
  const handler = makeHandler({ client, env: {} });
  for (let i = 0; i < PER_VISITOR_DAILY; i++) assert.equal((await handler(req({ text: TEXT }))).status, 200);
  assert.equal((await handler(req({ text: TEXT }))).status, 429);
  assert.equal((await handler(req({ text: TEXT }, { "x-forwarded-for": "198.51.100.9" }))).status, 200);
  addSpend(DAILY_BUDGET_USD);
  const res = await handler(req({ text: TEXT }, { "x-forwarded-for": "192.0.2.1" }));
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error, "budget");
});

test("allowVisitor counts per day", () => {
  resetLimits();
  const day1 = new Date("2026-12-06T10:00:00Z");
  const day2 = new Date("2026-12-07T10:00:00Z");
  for (let i = 0; i < PER_VISITOR_DAILY; i++) assert.ok(allowVisitor("v", day1));
  assert.ok(!allowVisitor("v", day1));
  assert.ok(allowVisitor("v", day2));
});


test("a real quote describing someone else's work is not evidence of the writer's action", () => {
  const text = "המנהל שלי בנה מדריך לעובדים חדשים. אני רק ראיתי אותו עובד.";
  assert.ok(quoteFound("בנה מדריך לעובדים חדשים", text));
  assert.equal(groundedQuote("בנה מדריך לעובדים חדשים", text), null);
  assert.equal(toItems({ route: "direct", directions: [direction({ quotes: ["בנה מדריך לעובדים חדשים"] })] }, text).route, "clarify");
});

test("a first-person substring is rejected when embedded in a plan or correction", () => {
  for (const text of [
    "אני רוצה להגיד שאספתי תשובות של עובדים והכנתי מדריך.",
    "אספתי תשובות של עובדים והכנתי מדריך. אבל בעצם זה משהו שהשותף שלי עשה.",
    "לא אספתי תשובות של עובדים והכנתי מדריך."
  ]) assert.equal(groundedQuote("אספתי תשובות של עובדים והכנתי מדריך", text), null);
});

test("real work requested by a manager and preventing a negative outcome remain usable", () => {
  const text = "המנהלת ביקשה ממני עזרה, ואספתי תשובות של עובדים כדי שלא יחזרו על אותן שאלות.";
  assert.equal(groundedQuote("אספתי תשובות של עובדים כדי שלא יחזרו על אותן שאלות", text), "אספתי תשובות של עובדים כדי שלא יחזרו על אותן שאלות");
});

test("clarify cannot be overridden by a contradictory direction", () => {
  const r = toItems({ route: "clarify", clarify_reason: "נדרש מקרה", directions: [direction()] }, TEXT);
  assert.equal(r.route, "clarify");
  assert.equal(r.items.length, 0);
});

test("a direction with one invalid quote or missing required semantic fields is discarded", () => {
  const r = toItems({ route: "direct", directions: [
    direction({ quotes: [...direction().quotes, "ממצא שלא נכתב"] }),
    direction({ pain: "" })
  ] }, TEXT);
  assert.equal(r.route, "clarify");
  assert.equal(r.items.length, 0);
});

test("normalized quote is returned as original source characters", () => {
  const text = "כתבתי ״מדריך קליטה״ לנציגים חדשים.";
  const excerpt = groundedQuote('כתבתי "מדריך קליטה"', text);
  assert.ok(excerpt && text.includes(excerpt));
});
