import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as R from "../road-state.js";
import { toRoad } from "../api/_lib/road.js";
import { decodeJourney, encodeJourney } from "../resume-link.js";
import { askFile, plannedAt, sendFile } from "../road-calendar.js";

const answers = JSON.parse(readFileSync(new URL("./road-answers.json", import.meta.url), "utf8"));
const open = (name) => { const { text, answer } = answers[name], s = R.newState(); s.text = text; R.openBranch(s, text, toRoad(answer, text)); return s; };
const at = (name, { choice = "o1", buyer = "b0", link = "know" } = {}) => { const s = open(name); R.branch(s).choice = choice; R.setPick(s, { buyer }); R.setLink(s, link); return s; };

test("the message opens with what the person did, says it is an offer, and ends with one question", () => {
  const s = at("04_restaurant"), lines = R.message(s).split("\n"), o = R.offer(s);
  assert.equal(lines[1], o.deed.replace(/\.$/, "") + ".");
  assert.match(lines[2], /^אני רוצה להציע את זה לעוד אנשים, ורציתי לשאול אותך קודם:$/);
  assert.ok(!R.message(s).includes(o.buyers[0].who), "whoever could be the client is spoken to, not described to themselves");
  assert.equal(lines[3], o.buyers[0].question);
  assert.equal(R.message(s).split("?").length, 2, "one question only");
});
test("no message says that something was done when it was not", () => {
  for (const link of ["know", "through", "past"]) {
    const text = R.message(at("25_idea_only", { link }));
    assert.match(text, /עוד לא עשיתי את זה בשביל אף אחד/, link);
    assert.doesNotMatch(text, /שעשיתי אז/, link);
  }
});
test("a sentence that was dropped on the way never becomes a claim that it did not happen", () => {
  const s = at("04_restaurant"); R.editOffer(s, { deed: "" });
  for (const link of ["know", "through", "asked"]) { R.setLink(s, link); assert.doesNotMatch(R.message(s), /עוד לא עשיתי|הפעם הראשונה/, link); }
});
test("an offer with a price says it is a first time, or that it was done with others", () => {
  const first = at("25_idea_only", { link: "asked" }); assert.match(R.message(first), /הפעם הראשונה שאני עושה את זה/);
  const done = at("04_restaurant", { link: "asked" }); assert.doesNotMatch(R.message(done), /הפעם הראשונה|יחד עם אחרים/);
  R.branch(done).result.options[0].basis = "shared"; assert.match(R.message(done), /קודם יחד עם אחרים/);
});
test("after a yes there is one line that repeats what was agreed", () => {
  const s = at("04_restaurant", { link: "asked" }); assert.equal(R.agreed(s), "מתי נוח לך להתחיל?");
  R.setScope(s, { ready: "טבלה אחת.", until: "עד יום חמישי", price: "600" });
  assert.equal(R.agreed(s), 'סיכמנו: טבלה אחת, עד יום חמישי, במחיר 600 ש"ח. מתי נוח לך להתחיל?');
});
test("filling it in alone does not reopen the answer it replaces, and both are kept", () => {
  const s = at("04_restaurant"), text = s.text; R.openOwn(s, text);
  assert.equal(R.offer(s).name, ""); assert.equal(R.reach(s), 1);
  R.openBranch(s, text); assert.equal(R.reach(s), 3);
});
test("someone looking for a job gets no offer for sale, and whoever could introduce them hears to whom", () => {
  const text = R.message(at("17_job_seeker"));
  assert.match(text, /במשרה הבאה/); assert.doesNotMatch(text, /להציע/);
  for (const link of ["through", "past"]) { const s = at("17_job_seeker", { link }); assert.ok(R.message(s).includes(R.audience(s).who), link); }
});
test("every recorded offer and audience makes a whole message, with no gap and no long dash", () => {
  for (const name of Object.keys(answers)) for (const o of answers[name].answer.options) {
    const s = open(name), id = "o" + (answers[name].answer.options.indexOf(o) + 1);
    if (!R.branch(s).result?.options.some((x) => x.id === id)) continue;
    R.branch(s).choice = id;
    R.offer(s).buyers.forEach((_, i) => { for (const how of ["know", "asked", "through", "past"]) {
      R.setPick(s, { buyer: "b" + i }); R.setLink(s, how); const m = R.message(s);
      assert.ok(m.length > 60 && m.length < 700, name + " " + how + " " + m.length); assert.doesNotMatch(m, /undefined|null|—|\.\.|\?\?/, name + how);
    } });
  }
});
test("going back and choosing again brings back what belonged to each choice", () => {
  const s = at("08_projects_vary", { buyer: "b1" });
  R.editMessage(s, "הנוסח שלי"); R.branch(s).choice = "o2";
  assert.equal(R.audience(s), null); assert.equal(R.link(s), ""); assert.equal(R.reach(s), 2);
  R.branch(s).choice = "o1";
  assert.equal(R.message(s), "הנוסח שלי"); assert.equal(R.reach(s), 3);
});
test("the same story is known and needs no second answer, another story starts clean", () => {
  const s = at("04_restaurant"), text = s.text;
  assert.ok(R.known(s, "  " + text + "\n")); assert.ok(!R.known(s, text + " ועוד"));
  R.openBranch(s, "סיפור אחר לגמרי", null); assert.equal(R.offer(s).name, "");
  R.openBranch(s, text); assert.equal(R.reach(s), 3);
});
test("a changed detail never overwrites an edited message, and the page can tell", () => {
  const s = at("04_restaurant"); R.setPerson(s, "דנה");
  R.editMessage(s, R.message(s) + "\nתודה"); assert.ok(!R.stale(s));
  R.setPerson(s, "רון"); assert.match(R.message(s), /^היי רון,/); assert.ok(!R.stale(s));
  R.editOffer(s, { deed: "סידרתי לחבר את ההזמנות" });
  assert.ok(R.stale(s)); assert.match(R.message(s), /תודה$/);
  R.resetMessage(s); assert.match(R.message(s), /סידרתי לחבר/);
});
test("a price goes out only with what it covers and by when", () => {
  const s = at("04_restaurant", { link: "asked" });
  assert.deepEqual(R.missing(s), ["until", "price"]);
  R.setScope(s, { until: "יום חמישי", price: "600" }); assert.deepEqual(R.missing(s), []);
  assert.match(R.message(s), /מחיר: 600 ש"ח/);
});
test("the way back holds the choices and the message, and never the name of the person written to", async () => {
  const s = at("04_restaurant", { buyer: "b1" }); R.setPerson(s, "דנה");
  R.editMessage(s, R.message(s) + "\nדנה, תודה");
  const hash = await encodeJourney(R.toLink(s)), j = await decodeJourney(hash);
  assert.ok(!JSON.stringify(j).includes("דנה"));
  const back = R.fromLink(j);
  assert.equal(R.reach(back), 3); assert.equal(R.offer(back).name, R.offer(s).name); assert.equal(R.audience(back).who, R.audience(s).who);
  assert.match(R.message(back), /תודה$/); assert.equal(back.text, s.text);
});
test("an untouched message comes back untouched, so it still follows the details", async () => {
  for (const link of ["know", "through", "past", "asked"]) {
    const s = at("04_restaurant", { link }); if (link === "asked") R.setScope(s, { until: "יום חמישי", price: "600" });
    const back = R.fromLink(await decodeJourney(await encodeJourney(R.toLink(s))));
    assert.equal(R.link(back), link); assert.equal(R.message(back), R.message(s), link); assert.ok(!R.edited(back), link);
  }
});
test("a link made by the earlier version opens here", async () => {
  const j = await decodeJourney(await encodeJourney({ title: "סיכום הזמנות", deliverable: "רשימה אחת לכל היום", buyer: "בעלי מאפיות", pain: "הזמנות מתפזרות", outreach: "היי, יש לי שאלה", price: "400", access: "direct", demand: "known", serviceForm: "שעתיים", confirmed: true }));
  const s = R.fromLink(j);
  assert.equal(R.offer(s).name, "סיכום הזמנות"); assert.equal(R.audience(s).who, "בעלי מאפיות"); assert.equal(R.message(s), "היי, יש לי שאלה");
});
test("the calendar entry holds the message, a link that opens it, and only a time that is still ahead", () => {
  const now = new Date(2026, 11, 28, 12), when = plannedAt("2026-12-29", "09:30", now);
  assert.equal(plannedAt("2026-12-28", "09:30", now), null); assert.equal(plannedAt("", "09:30", now), null);
  const ics = sendFile({ at: when, person: "דנה", message: "היי דנה,\nשאלה; אחת", wa: "https://wa.me/?text=x", back: "https://example.test/#c=1", now }).replace(/\r\n /g, "");
  assert.match(ics, /SUMMARY:לכתוב לדנה/); assert.match(ics, /DTSTART:20261229T093000/); assert.match(ics, /שאלה\\; אחת/); assert.match(ics, /URL:https:\/\/wa\.me/);
  const ask = askFile({ from: when, back: "https://example.test/#c=1", now });
  assert.match(ask, /DTSTART:20261231T100000/); for (const l of ask.split("\r\n")) assert.ok(new TextEncoder().encode(l).length <= 75);
});

test("the privacy page names the button that sends, the way to send nothing, and what a return link holds", () => {
  const page = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");
  const privacy = page("privacy.html"), screen = page("index.html") + page("road.js");
  for (const label of ["למצוא מה להציע", "להמשיך בלי לשלוח, ולמלא לבד", "לפתוח בוואטסאפ"]) {
    assert.ok(privacy.includes("«" + label + "»"), label);
    assert.ok(screen.includes(label), label);
  }
  assert.match(privacy, /הטקסט נשלח רק בלחיצה עליו/);
  assert.match(privacy, /מכיל את מה שכתבתם, בלי שם הנמען/);
  assert.match(privacy, /הדף הראשי לא מודד מה אתם עושים בו/);
});
