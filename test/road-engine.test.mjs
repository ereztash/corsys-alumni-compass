import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ROAD_SCHEMA, ROAD_SYSTEM, toRoad } from "../api/_lib/road.js";
import { makeHandler } from "../api/value.js";

const answers = JSON.parse(readFileSync(new URL("./road-answers.json", import.meta.url), "utf8"));
const story = "חברה ביקשה ממני סדר בהזמנות של המאפייה. עשיתי לה רשימה אחת לכל היום. היא השתמשה בה שבוע.";
const buyer = { who: "בעלי מאפיות", moment: "שוב שכחתי הזמנה", question: "מתי בפעם האחרונה נשכחה אצלך הזמנה, ומה קרה?" };
const option = (x = {}) => ({ name: "רשימת הזמנות יומית", gives: "רשימה אחת עם כל ההזמנות של היום", basis: "did", quote: "עשיתי לה רשימה אחת לכל היום", deed: "עשיתי למאפייה רשימה אחת לכל ההזמנות של היום", buyers: [buyer], ...x });
const reply = (options, x = {}) => ({ route: "options", aim: "clients", ask: "", noticed: "", options, ...x });

test("what was done needs the person's own words behind it", () => {
  assert.equal(toRoad(reply([option()]), story).options[0].basis, "did");
  for (const quote of ["בניתי לה מערכת הזמנות", "", "לא עשיתי לה רשימה"]) {
    const r = toRoad(reply([option({ quote })]), story);
    assert.ok(r.route !== "options" || r.options.every((o) => o.basis !== "did"), quote || "empty quote");
  }
});
test("a story about someone else proves nothing about the writer", () => {
  const other = "אח שלי בנה אתר לחנות של חבר. החנות מכרה דרך האתר.";
  const r = toRoad(reply([option({ quote: "אח שלי בנה אתר לחנות של חבר", deed: "בניתי אתר לחנות של חבר" })]), other);
  assert.equal(r.route, "ask");
});
test("a number that the person did not write never reaches the page", () => {
  const r = toRoad(reply([option({ deed: "עשיתי למאפייה רשימה שחסכה 40 אחוז מהזמן" })]), story);
  assert.ok(!JSON.stringify(r).includes("40"));
});
test("a correction inside a sentence counts: the half that holds is taken, the half that was withdrawn is not", () => {
  const { text, answer } = answers["11_correction"], r = toRoad(answer, text);
  assert.equal(r.route, "options"); assert.notEqual(r.options[0].basis, "new"); assert.ok(text.includes(r.options[0].quote));
  assert.doesNotMatch(r.options[0].deed, /(?:^|\s)בניתי/);
});
test("a quote that holds someone else's half and the writer's half keeps only the writer's", () => {
  const { text, answer } = answers["11_correction"], o = answer.options[0], half = "אני רק כתבתי את כל הטקסטים וצילמתי את הזרים";
  const start = text.lastIndexOf(" בנה ", text.indexOf(half)), wide = text.slice(text.lastIndexOf(" ", start - 5) + 1, text.indexOf(half) + half.length);
  assert.ok(wide.length > half.length + 4 && text.includes(wide));
  const kept = toRoad(reply([{ ...o, quote: wide }]), text).options;
  assert.equal(kept.length, 1); assert.equal(kept[0].quote, half);
  const denied = "אתר לחנות של חבר. הוא אמר שזה שלי, ולא אני כתבתי את כל הטקסטים.";
  for (const quote of ["הוא אמר שזה שלי, ולא אני כתבתי את כל הטקסטים", "אני כתבתי את כל הטקסטים"])
    assert.equal(toRoad(reply([option({ quote })]), denied).route, "ask", quote);
});
test("a story that starts in English is heard as the writer's own, unless someone else built it", () => {
  const { text, answer } = answers["16_mixed_english"];
  assert.equal(toRoad(answer, text).route, "options");
  assert.equal(toRoad(answer, text.replace(/^Built/, "Built by my brother,")).route, "ask");
});
test("work done together is never told as done alone", () => {
  const { text, answer } = answers["10_shared"], shared = toRoad(answer, text).options.find((o) => o.basis === "shared");
  assert.ok(shared); assert.match(shared.deed, /יחד|ביחד|עם /);
});
test("an idea stays an idea", () => {
  const { text, answer } = answers["25_idea_only"], o = toRoad(answer, text).options[0];
  assert.equal(o.basis, "new"); assert.equal(o.deed, "");
});
test("nothing usable turns into one question, and a broken answer into an error", () => {
  const r = toRoad(answers["09_course_only"].answer, answers["09_course_only"].text);
  assert.equal(r.route, "ask"); assert.match(r.ask, /\?/);
  assert.equal(toRoad(null, story).route, "error"); assert.equal(toRoad({ route: "options" }, story).route === "options", false);
});
test("the page's server code sends the new prompt, keeps the counts out of the answer, and needs consent", async () => {
  let sent; const lines = [], log = console.log; console.log = (...x) => lines.push(x.join(" "));
  try {
    const client = { messages: { create: async (p) => { sent = p; return { stop_reason: "end_turn", usage: { input_tokens: 10, output_tokens: 10 }, content: [{ type: "text", text: JSON.stringify(reply([option()])) }] }; } } };
    const call = (body) => makeHandler({ client, env: {}, requireConsent: true })(new Request("http://localhost/api/value", { method: "POST", headers: { origin: "http://localhost", host: "localhost", "content-type": "application/json", "x-forwarded-for": "a" }, body: JSON.stringify(body) }));
    const ok = await call({ text: story, consent: true, kind: "road" }), body = await ok.json();
    assert.equal(ok.status, 200); assert.equal(body.route, "options"); assert.ok(!("counts" in body));
    assert.ok(JSON.stringify(sent.system).includes(JSON.stringify(ROAD_SYSTEM).slice(1, 80)));
    assert.equal((await call({ text: story, kind: "road" })).status, 400);
    assert.equal((await call({ text: story, consent: true, kind: "other" })).status, 400);
    assert.ok(!lines.join("\n").includes("מאפייה"), "no text in the log");
  } finally { console.log = log; }
});
test("the prompt has no real person in it and no long dash", () => { assert.doesNotMatch(ROAD_SYSTEM, /—/); assert.equal(ROAD_SCHEMA.additionalProperties, false); });
