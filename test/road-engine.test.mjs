import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ROAD_SCHEMA, ROAD_SYSTEM, toRoad } from "../api/_lib/road.js";
import { makeHandler } from "../api/value.js";

const answers = JSON.parse(readFileSync(new URL("./road-answers.json", import.meta.url), "utf8"));
const story = "חברה ביקשה ממני סדר בהזמנות של המאפייה. עשיתי לה רשימה אחת לכל היום. היא השתמשה בה שבוע.";
const buyer = { who: "בעלי מאפיות", moment: "שוב שכחתי הזמנה", question: "מתי בפעם האחרונה נשכחה אצלך הזמנה, ומה קרה?", assumes: "הזמנות נשכחות אצלם לפחות פעם בשבוע", decides: "" };
const option = (x = {}) => ({ name: "רשימת הזמנות יומית", gives: "רשימה אחת עם כל ההזמנות של היום", basis: "did", quote: "עשיתי לה רשימה אחת לכל היום", deed: "עשיתי למאפייה רשימה אחת לכל ההזמנות של היום", skill: "", problem: "", problem_quote: "", buyers: [buyer], ...x });
const reply = (options, x = {}) => ({ route: "options", aim: "clients", ask: "", options, ...x });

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
test("the problem is quoted only when the story tells it, whole and in the writer's words", () => {
  const told = "חברה ביקשה ממני סדר. הזמנות נשכחו לה כל שבוע, כי הכול היה בוואטסאפ. עשיתי לה רשימה אחת לכל היום.";
  const one = (x) => toRoad(reply([option({ problem: "הזמנות הלכו לאיבוד", ...x })]), told).options[0];
  const quoted = one({ problem_quote: "הזמנות נשכחו לה כל שבוע" }); assert.equal(quoted.told, true); assert.equal(quoted.problem, "הזמנות נשכחו לה כל שבוע");
  // A sentence that was never written, the tail of one, a piece that begins inside a word, and the quote about the work itself.
  for (const problem_quote of ["הלקוחות שלה כעסו עליה מאוד", "כי הכול היה בוואטסאפ", "זמנות נשכחו לה כל שבוע", "עשיתי לה רשימה אחת לכל היום", ""]) {
    const o = one({ problem_quote }); assert.equal(o.told, false, problem_quote); assert.equal(o.problem, "הזמנות הלכו לאיבוד", problem_quote);
  }
  assert.equal(one({ problem: "אבדו לה 40 הזמנות", problem_quote: "" }).problem, "", "a number nobody wrote drops the sentence, and the offer stays");
});
test("what someone knew how to do is about the ability: a sentence about the past, a number or an idea has none", () => {
  const skill = "לרכז בקשות מכמה מקומות לרשימה אחת", one = (x, text = story) => toRoad(reply([option(x)]), text).options[0];
  assert.equal(one({ skill }).skill, skill);
  assert.equal(one({ skill: "עשיתי רשימה אחת לכל היום" }).skill, ""); assert.equal(one({ skill: "לקצר את העבודה ב-30 אחוז" }).skill, "");
  assert.equal(one({ skill, basis: "new", quote: "חברה ביקשה ממני סדר", deed: "" }).skill, "", "an idea was not done yet, so nothing was shown");
});
test("the open guess and who approves come through, and a number nobody wrote drops only them", () => {
  const people = (x) => toRoad(reply([option({ buyers: [{ ...buyer, ...x }] })]), story).options[0].buyers[0];
  assert.equal(people({}).assumes, buyer.assumes); assert.equal(people({ decides: "מנהלת הרשת" }).decides, "מנהלת הרשת");
  const loose = people({ assumes: "80 אחוז מהם שוכחים הזמנות" }); assert.equal(loose.assumes, ""); assert.equal(loose.question, buyer.question);
});
test("a Hebrew abbreviation keeps its mark, quotation marks go, and a word that came out broken is not shown", () => {
  const one = (gives) => toRoad(reply([option({ gives })]), story);
  assert.equal(one('סיכום לעו"ד ולרו"ח').options[0].gives, "סיכום לעו״ד ולרו״ח");
  assert.equal(one('רשימה שנקראת "היום" אצלם').options[0].gives, "רשימה שנקראת היום אצלם");
  assert.equal(one("רשימה של ההזמinות של היום").route, "ask");
});
test("a correction under the story is read as the writer's own", () => {
  const { text, answer } = answers["27_corrected"], o = toRoad(answer, text).options[0];
  assert.match(text, /\nתיקון שלי\. מה ידעתי לעשות: /); assert.match(o.skill, /להתמיד/); assert.match(o.deed, /להתמיד/, "the message says it too"); assert.ok(o.buyers.some(b => /הצוות/.test(b.question))); assert.equal(o.told, true);
});
test("what changed is told only in the writer's own words, and without it nobody is said to have led it", () => {
  const moved = story + " היום כולן פותחות את הבוקר מהרשימה.", said = "היום כולן פותחות את הבוקר מהרשימה";
  for (const led of ["writer", "other", "undone"]) { const r = toRoad(reply([option()], { change_quote: said, led }), moved); assert.equal(r.change, said); assert.equal(r.led, led); }
  for (const change_quote of ["העסק עבר לשיטת עבודה חדשה", "", undefined]) { const r = toRoad(reply([option()], { change_quote, led: "writer" }), moved); assert.equal(r.change, "", String(change_quote)); assert.equal(r.led, "none"); }
  assert.equal(toRoad(reply([option()], { change_quote: said, led: "boss" }), moved).led, "none", "an unknown answer is no answer");
});
test("why each kind of people is offered comes through, and anything unknown is called a guess", () => {
  const r = toRoad(reply([option({ buyers: [{ ...buyer, from: "reach" }, { ...buyer, from: "same" }, { ...buyer, from: "sure" }] })], { employee: true }), story);
  assert.deepEqual(r.options[0].buyers.map((b) => b.from), ["reach", "same", "moment"]); assert.equal(r.employee, true);
  assert.equal(toRoad(reply([option()]), story).employee, false);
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
