import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as R from "../road-state.js";
import { toRoad } from "../api/_lib/road.js";
import { decodeJourney, encodeJourney } from "../resume-link.js";
import { askDay, askFile, plannedAt, sendFile } from "../road-calendar.js";
import { inspectText } from "../privacy.js";

const answers = JSON.parse(readFileSync(new URL("./road-answers.json", import.meta.url), "utf8"));
const open = (name) => { const { text, answer } = answers[name], s = R.newState(); s.text = text; R.openBranch(s, text, toRoad(answer, text)); return s; };
const at = (name, { choice = "o1", buyer = "b0", link = "know" } = {}) => { const s = open(name); R.branch(s).choice = choice; R.setPick(s, { buyer }); R.setLink(s, link); return s; };

test("the message opens with what the person did, says it is an offer, and ends with one question", () => {
  const s = at("04_restaurant"), lines = R.message(s).split("\n"), o = R.offer(s);
  assert.equal(lines[1], o.deed.replace(/\.$/, "") + ".");
  assert.equal(lines[2], "אני רוצה להציע את זה גם לאחרים.");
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
  for (const link of ["know", "through", "asked"]) { R.setLink(s, link); assert.doesNotMatch(R.message(s), /עוד לא עשיתי/, link); }
});
test("a first message is short: what was done, one line on why they are asked, and one question", () => {
  const words = (t) => t.split(/\s+/).length;
  for (const link of ["know", "through"]) {
    const s = at("26_example", { link }), o = R.offer(s), own = words(o.deed) + (link === "know" ? words(R.audience(s).question) : words(R.audience(s).who));
    assert.ok(words(R.message(s)) - own <= (link === "know" ? 9 : 21), link + " " + words(R.message(s))); assert.match(R.message(s), /\?$/, link);
  }
  assert.ok(words(R.message(at("26_example"))) <= 32);
});
test("an offer with a price shows what stands behind it, and ends by asking whether it fits", () => {
  const first = at("25_idea_only", { link: "asked" }); assert.match(R.message(first), /את זה עוד לא עשיתי קודם/); assert.doesNotMatch(R.message(first), /מה כבר עשיתי/);
  const done = at("04_restaurant", { link: "asked" }); assert.ok(R.message(done).includes("מה כבר עשיתי: " + R.offer(done).deed.replace(/\.$/, "") + ".")); assert.doesNotMatch(R.message(done), /עוד לא עשיתי|יחד עם אחרים/);
  R.branch(done).result.options[0].basis = "shared"; assert.match(R.message(done), /קודם יחד עם אחרים/);
  const together = at("10_shared", { link: "asked" }); assert.doesNotMatch(R.message(together), /יחד עם אחרים/, "the sentence itself already says with whom");
  for (const s of [first, done, together]) assert.match(R.message(s), /מתאים לך\?$/);
});
test("someone they already worked for is not told what they know, and never that this is a first time", async () => {
  for (const name of ["25_idea_only", "04_restaurant"]) {
    const s = at(name, { link: "asked" }); R.setScope(s, { until: "יום חמישי", price: "600", again: true });
    assert.doesNotMatch(R.message(s), /עוד לא עשיתי|מה כבר עשיתי|יחד עם אחרים/, name); assert.deepEqual(R.missing(s), []);
    const back = R.fromLink(await decodeJourney(await encodeJourney(R.toLink(s)))); assert.equal(R.scope(back).again, true, name); assert.equal(R.message(back), R.message(s), name); assert.ok(!R.edited(back), name);
  }
  const old = R.fromLink(await decodeJourney(await encodeJourney({ title: "סיכום", deliverable: "רשימה אחת", buyer: "בעלי מאפיות", pain: "הזמנות מתפזרות", demand: "paid", confirmed: true })));
  assert.equal(R.link(old), "asked"); assert.equal(R.scope(old).again, false, "in the earlier version it meant that somebody paid, not this person");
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
test("the sentence such a person says enters a request for an introduction only when it is added, once, right before the request", () => {
  let seen = 0;
  for (const name of Object.keys(answers)) for (const o of answers[name].answer.options) {
    const s = open(name), id = "o" + (answers[name].answer.options.indexOf(o) + 1);
    if (!R.branch(s).result?.options.some((x) => x.id === id)) continue;
    R.branch(s).choice = id;
    R.offer(s).buyers.forEach((b, i) => {
      R.setPick(s, { buyer: "b" + i });
      for (const how of ["know", "asked", "past", "group"]) { R.setLink(s, how); assert.equal(R.sign(s), "", name + " " + how); assert.equal(R.addSign(s), false); }
      R.setLink(s, "through");
      const short = R.message(s);
      assert.ok(!short.includes(b.moment), name + " the request stays short until the writer adds the sentence");
      assert.equal(R.sign(s), "אולי שמעת מישהו אומר: " + b.moment + (/[.?]$/.test(b.moment) ? "" : "."), name);
      assert.equal(R.addSign(s), true);
      const rows = R.message(s).split("\n");
      assert.deepEqual([rows.at(-2), rows.at(-1)], [R.sign(s), "יש לך מישהו כזה להכיר לי?"], name);
      assert.equal(R.addSign(s), false, name + " once"); assert.equal(R.canSign(s), false);
      R.resetMessage(s); assert.equal(R.message(s), short); assert.equal(R.canSign(s), true);
      seen++;
    });
  }
  assert.ok(seen > 80, "recorded audiences: " + seen);
  // People written by hand have no such sentence, so there is nothing to add.
  const s = at("04_restaurant"); R.setPick(s, { buyer: "own", who: "בעלי קונדיטוריות" }); R.setLink(s, "through");
  assert.equal(R.sign(s), ""); assert.equal(R.canSign(s), false);
});
test("every recorded offer and audience makes a whole message, with no gap and no long dash", () => {
  for (const name of Object.keys(answers)) for (const o of answers[name].answer.options) {
    const s = open(name), id = "o" + (answers[name].answer.options.indexOf(o) + 1);
    if (!R.branch(s).result?.options.some((x) => x.id === id)) continue;
    R.branch(s).choice = id;
    R.offer(s).buyers.forEach((_, i) => { for (const how of ["know", "asked", "through", "past", "group"]) {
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
test("a full name leaves the message in every form it was written, and other words stay", async () => {
  const through = async (name, line) => { const s = at("04_restaurant"); R.setPerson(s, name); R.editMessage(s, R.message(s) + "\n" + line); return (await decodeJourney(await encodeJourney(R.toLink(s)))).outreach.split("\n").pop(); };
  assert.equal(await through("דנה כהן", "תודה לדנה כהן, דנה ודנה כהן."), "תודה ל…, … ו….");
  assert.equal(await through("בת-אל לוי", "בת-אל, מתי נוח?"), "…, מתי נוח?");
  assert.equal(await through("Dana Levi", "Thanks Dana Levi"), "Thanks …");
  assert.equal(await through("טל", "בטל את זה אם לא מתאים, טל"), "בטל את זה אם לא מתאים, …");
  const s = at("04_restaurant"), plain = R.message(s); R.setPerson(s, "דנה כהן");
  assert.equal((await decodeJourney(await encodeJourney(R.toLink(s)))).outreach, plain, "a drafted message only loses its greeting name");
});
test("the way back holds what was priced, what the person is after, and who approves", async () => {
  const again = async (s) => R.fromLink(await decodeJourney(await encodeJourney(R.toLink(s))));
  const s = at("04_restaurant", { link: "asked" }); R.setScope(s, { ready: "טבלה לשבוע אחד בלבד", until: "יום חמישי", price: "600" });
  const back = await again(s);
  assert.equal(R.scope(back).ready, "טבלה לשבוע אחד בלבד"); assert.equal(R.offer(back).gives, R.offer(s).gives); assert.equal(R.agreed(back), R.agreed(s)); assert.equal(R.isJob(back), false);
  const job = at("17_job_seeker"); assert.equal(R.isJob(job), true); assert.equal(R.isJob(await again(job)), true);
  const p = at("04_restaurant"); R.audience(p).decides = "בעל הרשת"; assert.equal(R.audience(await again(p)).decides, "בעל הרשת");
});
test("an untouched message comes back untouched, so it still follows the details", async () => {
  for (const link of ["know", "through", "past", "asked", "group"]) {
    const s = at("04_restaurant", { link }); if (link === "asked") R.setScope(s, { until: "יום חמישי", price: "600" });
    const back = R.fromLink(await decodeJourney(await encodeJourney(R.toLink(s))));
    assert.equal(R.link(back), link); assert.equal(R.message(back), R.message(s), link); assert.ok(!R.edited(back), link);
  }
});
test("every part of an offer says where it came from, and a guess about people is never called a fact", () => {
  const s = at("26_example");
  assert.deepEqual(["deed", "skill", "problem", "gives", "who"].map((k) => R.origin(s, k)), ["yours", "read", "yours", "offered", "guess"]);
  R.editOffer(s, { skill: "לסדר הזמנות", gives: "טבלה אחת" }); assert.equal(R.origin(s, "skill"), "yours"); assert.equal(R.origin(s, "gives"), "yours"); assert.equal(R.origin(s, "who"), "guess");
  assert.equal(R.origin(at("08_projects_vary"), "problem"), "read", "a problem the story did not tell is our reading");
});
test("a field that was emptied goes back to what was there, except the sentence about the past", () => {
  const s = at("26_example"), was = R.offer(s);
  R.editOffer(s, { skill: " ", gives: "", deed: "" }); R.tidy(s);
  assert.equal(R.offer(s).skill, was.skill); assert.equal(R.offer(s).gives, was.gives); assert.equal(R.offer(s).deed, "");
});
test("correcting what the offer was built on says so, and correcting its wording does not", () => {
  const s = at("26_example"), { skill } = R.offer(s); assert.ok(!R.outdated(s));
  R.editOffer(s, { gives: "טבלה אחת", name: "טבלה", deed: "עשיתי טבלה" }); assert.ok(!R.outdated(s));
  R.editOffer(s, { skill: skill + " " }); assert.ok(!R.outdated(s), "the same words again are not a correction");
  R.editOffer(s, { skill: "לגרום לצוות של המטבח להתמיד במילוי הטבלה כל ערב." }); assert.ok(R.outdated(s));
  assert.equal(R.corrected(s), answers["27_corrected"].text, "one line under the story, and nothing else of what was typed");
});
test("a corrected story opens beside the one before it, and a second correction replaces the first", () => {
  const s = at("26_example"), first = s.at, { text, answer } = answers["27_corrected"]; R.editMessage(s, "הנוסח שלי");
  R.editOffer(s, { skill: "לגרום לצוות של המטבח להתמיד במילוי הטבלה כל ערב" });
  R.openCorrected(s, R.corrected(s), toRoad(answer, text)); R.branch(s).choice = "o1";
  assert.equal(s.text, text); assert.equal(R.before(s), first); assert.equal(R.audience(s), null, "new people, so nobody is chosen yet");
  R.editOffer(s, { skill: "ללמד צוות לרשום כל ערב" }); const again = R.corrected(s);
  assert.equal(again.match(/תיקון שלי/g).length, 1); assert.match(again, /ללמד צוות לרשום כל ערב\.$/);
  R.openBranch(s, R.before(s)); assert.equal(R.message(s), "הנוסח שלי", "going back finds everything where it was"); assert.equal(R.before(s), "");
});
test("what changed is asked once, only when the story does not say it, and never about an idea", () => {
  const s = at("30_board"); assert.ok(R.gap(s)); assert.equal(R.change(s), null);
  const text = R.filled(s, "  היום כולם פותחים את הבוקר מהלוח.\nישבתי עם כל אחד עד שהתרגל. "); assert.equal(text, answers["31_board_answered"].text); assert.equal(R.filled(s, "אין שינוי").split("\n").length, 2);
  assert.ok(!R.gap(at("31_board_answered")), "it was answered"); assert.equal(R.change(at("31_board_answered")).led, "writer");
  for (const name of ["25_idea_only", "28_page_example", "32_board_led", "33_board_other", "34_board_undone"]) assert.ok(!R.gap(at(name)), name);
  const old = at("30_board"); delete R.branch(old).result.change; assert.ok(!R.gap(old), "an answer from before the question existed is left as it is");
});
test("the same board gives another first offer when the writer led the move, and the board when somebody else did", () => {
  const first = (name) => R.offer(at(name)).name; assert.match(first("32_board_led"), /מעבר/); assert.match(first("31_board_answered"), /מעבר/); assert.doesNotMatch(first("30_board"), /מעבר/); assert.doesNotMatch(first("33_board_other"), /מעבר/); assert.doesNotMatch(first("34_board_undone"), /מעבר/);
  assert.deepEqual(["32_board_led", "33_board_other", "34_board_undone"].map((n) => R.change(at(n)).led), ["writer", "other", "undone"]);
  assert.ok(R.employee(at("35_employee_led"))); assert.ok(!R.employee(at("28_page_example")));
});
test("an idea that was already done once stops being called an idea", () => {
  const s = at("25_idea_only"); assert.ok(R.isIdea(s)); R.editOffer(s, { deed: "עניתי במקום בעלת צימר לכל מי ששאל" }); assert.ok(!R.isIdea(s));
  assert.match(R.message(s), /^היי,\nעניתי במקום/); assert.doesNotMatch(R.message(s), /רעיון|עוד לא עשיתי/);
});
test("the message beside the choices is the message itself, and says what is still missing", () => {
  const s = open("26_example"); assert.equal(R.sketch(R.newState()), null);
  R.branch(s).choice = "o1"; assert.match(R.sketch(s).text, /^היי,\nעשיתי לבעל מסעדה טבלה/); assert.match(R.sketch(s).next, /שאלה אחת/);
  R.setPick(s, { buyer: "b0" }); assert.ok(R.sketch(s).text.endsWith(R.audience(s).question)); assert.equal(R.sketch(s).next, "");
  R.setLink(s, "through"); assert.equal(R.sketch(s).text, R.message(s));
});
test("whoever knows nobody asks a group: one question, nothing personal, and no offer for sale", () => {
  const s = at("26_example", { link: "group" }), text = R.message(s); R.setPerson(s, "דנה");
  assert.equal(R.message(s), text, "a group has no name"); assert.match(text, /^היי,\nשאלה לבעלי מסעדות/);
  assert.equal(text.split("?").length, 2, "one question only"); assert.doesNotMatch(text, /מחיר|להציע/);
  const idea = R.message(at("25_idea_only", { link: "group" })); assert.match(idea, /רעיון/); assert.doesNotMatch(idea, /עשיתי|בניתי/);
  // Filled in alone, the question is the general one and says "this": what "this" is comes before it.
  for (const deed of ["צילמתי לחבר סרטון הדרכה", ""]) {
    const own = R.newState(); R.openOwn(own, ""); R.editOffer(own, { name: "סרטוני הדרכה", gives: "סרטון של דקה לכל מוצר", deed }); R.setPick(own, { buyer: "own", who: "בעלי חנויות" }); R.setLink(own, "group");
    const lines = R.message(own).split("\n"); assert.match(lines[1], deed ? /^צילמתי/ : /^יש לי רעיון: סרטון/); assert.match(lines[2], /^שאלה לבעלי חנויות: .*\?$/);
  }
});
test("the way back also holds what was understood, what is still a guess, and the group", async () => {
  const s = at("26_example", { link: "group" }), o = R.offer(s), back = R.fromLink(await decodeJourney(await encodeJourney(R.toLink(s))));
  assert.equal(R.link(back), "group"); assert.equal(R.offer(back).skill, o.skill); assert.equal(R.offer(back).problem, o.problem); assert.equal(R.audience(back).assumes, R.audience(s).assumes);
  assert.equal(R.origin(back, "problem"), "yours"); assert.equal(R.origin(back, "skill"), "read");
});
test("the invented story on the first screen is what the engine really gave for it", () => {
  const o = R.offer(at("28_page_example")), page = readFileSync(new URL("../index.html", import.meta.url), "utf8"), box = page.slice(page.indexOf('id="example"')).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const plain = (x) => x.replace(/[.\s]+$/, "");
  for (const part of [answers["28_page_example"].text, o.skill, o.name, o.buyers[0].who, ...R.message(at("28_page_example")).split("\n")]) assert.ok(box.includes(plain(part)), part);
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
  const ask = askFile({ from: when, person: "דנה ", offer: "טבלת הזמנות", question: "כמה נזרק?", back: "https://example.test/#c=1", now }), flat = ask.replace(/\r\n /g, "");
  assert.match(flat, /SUMMARY:מה התשובה של דנה על «טבלת הזמנות»\?/); assert.match(flat, /DESCRIPTION:השאלה ששלחתם: כמה נזרק\?/);
  assert.match(askFile({ from: when, offer: "טבלת הזמנות", back: "https://example.test/#c=1", now }).replace(/\r\n /g, ""), /SUMMARY:מה ענו לי על «טבלת הזמנות»\?/);
  assert.match(ask, /DTSTART:20261231T100000/); for (const l of ask.split("\r\n")) assert.ok(new TextEncoder().encode(l).length <= 75);
});

test("the reminder comes two days later, and never on a Saturday", () => {
  const on = (...d) => { const { at, moved } = askDay(new Date(...d)); return [at.getMonth() + 1, at.getDate(), at.getDay(), at.getHours(), moved]; };
  assert.deepEqual(on(2026, 11, 30, 23, 59), [1, 1, 5, 10, false]); assert.deepEqual(on(2026, 11, 31, 17), [1, 3, 0, 10, true]); assert.deepEqual(on(2027, 0, 1, 9), [1, 3, 0, 10, false]);
});
test("numbers that identify someone are taken out, whatever stands around them, and ordinary numbers stay", () => {
  for (const x of ["052-1234567", "(052) 123 4567", "+972 52 123 4567", "972521234567", "+972-(0)52-123-4567", "052.123.4567", "03-1234567", "תז 123456789", "מספר:123456789."]) assert.equal(inspectText("התקשרו: " + x + " בערב").findings.length, 1, x);
  assert.deepEqual(inspectText("0521234567 0531234567,123456789"), { cleaned: "[טלפון הוסר] [טלפון הוסר],[מספר מזהה הוסר]", findings: [{ kind: "phone", count: 2 }, { kind: "id", count: 1 }] });
  for (const x of ["חסכתי לו 120 שעות ב-2026", "15,000 ש״ח ב-12/11/2026", "מ-08:00 עד 16:30", "1,250,000 שורות", "05.10.2026", "גרסה 2024-2025-2026", "הזמנה 12345678901234"]) assert.equal(inspectText(x).findings.length, 0, x);
});
test("nothing the page loads uses a pattern that an older iPhone cannot read", () => {
  for (const f of ["road.js", "road-state.js", "road-calendar.js", "resume-link.js", "privacy.js"]) assert.doesNotMatch(readFileSync(new URL("../" + f, import.meta.url), "utf8"), /\(\?<[=!]/, f);
});

test("the button that sends names whoever it goes to", () => {
  assert.equal(R.sendTo(" דנה "), "לשלוח לדנה בוואטסאפ"); assert.equal(R.sendTo("Dana"), "לשלוח ל-Dana בוואטסאפ"); assert.equal(R.sendTo("  "), "לשלוח בוואטסאפ");
});
test("the privacy page names the button that sends, the way to send nothing, and what a return link holds", () => {
  const page = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");
  const privacy = page("privacy.html"), screen = page("index.html") + page("road.js") + page("road-state.js");
  for (const label of ["לקבל הצעה והודעה", "או לכתוב הצעה לבד, בלי Claude", R.sendTo(""), "לבדוק מחדש לפי התיקון", "לחפש שוב עם התשובה"]) {
    assert.ok(privacy.includes("«" + label + "»"), label);
    assert.ok(screen.includes(label), label);
  }
  assert.match(privacy, /הטקסט נשלח רק בלחיצה עליו/);
  assert.match(privacy, /הסיפור יישלח שוב, יחד עם התיקון/); assert.match(screen, /הסיפור יישלח שוב אל Claude, עם התיקון/);
  assert.match(privacy, /מכיל את מה שכתבתם, בלי שם הנמען/);
  assert.match(privacy, /הדף הראשי לא מודד מה אתם עושים בו/);
});

test("whoever was already asked is one step from a price, and one press takes it back", async () => {
  const s = open("39_asked"); R.branch(s).choice = "o1";
  assert.ok(R.settled(s)); assert.equal(R.pick(s).buyer, "b0"); assert.equal(R.link(s), "asked"); assert.deepEqual(R.missing(s), ["until", "price"]);
  assert.match(R.message(s), /בהמשך למה שדיברנו[^]*מה כבר עשיתי/); assert.equal(R.scope(s).again, false, "someone new does not know what was done");
  R.setScope(s, { until: "יום חמישי", price: "600" });
  const back = R.fromLink(await decodeJourney(await encodeJourney(R.toLink(s)))); assert.equal(R.link(back), "asked"); assert.equal(R.message(back), R.message(s));
  R.setSettled(s, false); assert.ok(!R.settled(s)); assert.equal(R.pick(s).buyer, ""); assert.equal(R.link(s), "");
  R.setPick(s, { buyer: "b0" }); assert.equal(R.link(s), "", "and nothing is marked again behind their back");
  R.setSettled(s, true); assert.ok(R.settled(s)); assert.equal(R.link(s), "asked");
  R.setPick(s, { buyer: "b1" }); assert.ok(!R.settled(s)); assert.equal(R.link(s), "", "other people did not ask");
});
test("whoever has one person to write to, or no way to anybody, is not asked for whom or how", () => {
  const one = open("38_person"); R.branch(one).choice = "o1"; assert.ok(R.settled(one)); assert.equal(R.link(one), "know"); assert.match(R.message(one), /\?$/); assert.doesNotMatch(R.message(one), /מחיר/);
  const none = open("36_no_way"); R.branch(none).choice = "o1"; assert.ok(R.settled(none)); assert.equal(R.link(none), "past", "one was already helped, so that is where it starts"); assert.match(R.audience(none).who, /כוורנים/); assert.equal(R.gap(none) && !R.settled(none), false);
  R.setLink(none, "know"); assert.ok(!R.settled(none), "one was found, and what they chose is never replaced"); assert.equal(R.link(none), "know"); assert.match(R.audience(none).who, /כוורנים/);
  const two = open("37_no_way_two"); assert.equal(R.branch(two).choice, "o1", "of several, the one it was said about is marked"); assert.ok(R.settled(two)); R.branch(two).choice = "o2"; assert.equal(R.stand(two), null); assert.equal(R.pick(two).buyer, ""); assert.equal(R.link(two), "");
});
test("whoever has no way to those people, and already did it for one person, starts from that person and not from strangers", async () => {
  const at = (change) => { const s = open("36_no_way"); R.branch(s).choice = "o1"; change?.(s); return s; };
  const s = at(); assert.ok(R.settled(s)); assert.equal(R.standWay(s), "past"); assert.equal(R.link(s), "past");
  assert.match(R.message(s), /מה זה שינה אצלך מאז, אם בכלל\?[^]*להכיר לי\?$/); assert.doesNotMatch(R.message(s), /שאלה לכוורנים/, "nothing goes to a group that was not chosen");
  const words = (t) => t.split(/\s+/).filter(Boolean).length, near = words(R.message(s));
  const back = R.fromLink(await decodeJourney(await encodeJourney(R.toLink(s)))); assert.equal(R.link(back), "past"); assert.equal(R.message(back), R.message(s));
  R.setLink(s, "group"); assert.ok(!R.settled(s), "the search is one press away, and then the choice is theirs"); assert.equal(R.link(s), "group"); assert.match(R.message(s), /^היי,\nשאלה לכוורנים/); assert.ok(near < words(R.message(s)), "and the nearer step is also the shorter message");
  R.setSettled(s, true); assert.equal(R.link(s), "past", "one press takes it back");
  // Where it stays as it was: a workplace, what did not hold, and nobody helped yet.
  assert.equal(R.link(at((x) => { R.branch(x).result.employee = true; })), "group", "a workplace is not asked for a way to those who compete with it");
  assert.equal(R.link(at((x) => { R.branch(x).result.led = "undone"; })), "group", "what did not hold is no reason to write");
  assert.equal(R.link(at((x) => R.editOffer(x, { deed: " " }))), "group", "nobody was helped yet");
  assert.equal(R.link(open("37_no_way_two")), "group", "an idea that was done for nobody still starts from the search");
  for (const name of ["38_person", "39_asked"]) { const o = open(name); R.branch(o).choice = "o1"; assert.notEqual(R.link(o), "past", name + ": whoever has somebody to write to is not sent elsewhere"); }
});
test("a story that settles nothing opens as before, and a correction keeps what the person took off", () => {
  for (const name of ["04_restaurant", "25_idea_only", "30_board"]) { const s = open(name); R.branch(s).choice = "o1"; assert.equal(R.stand(s), null, name); assert.equal(R.pick(s).buyer, ""); assert.equal(R.link(s), ""); }
  assert.equal(R.branch(open("08_projects_vary")).choice, "", "several, nothing said: none is marked");
  const s = open("39_asked"), { text, answer } = answers["39_asked"]; R.branch(s).choice = "o1"; R.setSettled(s, false); R.branch(s).gapDraft = "חצי משפט";
  R.openCorrected(s, text + "\nתיקון שלי. זה קובץ אחד", toRoad(answer, text)); R.branch(s).choice = "o1"; assert.ok(!R.settled(s)); assert.equal(R.branch(s).gapDraft, "חצי משפט");
});
test("whoever has nobody to ask gets searches that they run themselves, and never a group that the page claims to know", () => {
  const got = (who) => R.searches(who).map((x) => x.kind + ":" + x.text).join(" | ");
  assert.equal(got("כוורנים קטנים עם עד מאה כוורות"), "groups:כוורנים | circles:כוורנים", "their size makes a search find less");
  assert.equal(got("בעלי חנויות ציוד מחנאות"), "map:חנויות ציוד מחנאות | groups:בעלי חנויות ציוד מחנאות | circles:בעלי חנויות ציוד מחנאות", "a place of business is on the map");
  assert.equal(got("בעלי מוסכים"), "map:מוסכים | groups:בעלי מוסכים | circles:בעלי מוסכים"); assert.equal(got("מנהלי משמרות במפעלים"), "groups:מנהלי משמרות במפעלים | circles:מנהלי משמרות במפעלים"); assert.equal(got("  "), "");
  for (const { text, answer } of Object.values(answers)) for (const o of toRoad(answer, text).options || []) for (const b of o.buyers) {
    const all = R.searches(b.who); assert.ok(all.length >= 2, b.who); assert.ok(all.every((x) => /^https:\/\/www\.google\.com\/(?:search\?q=|maps\/search\/\?api=1&query=)/.test(x.url)), b.who); assert.ok(all.every((x) => b.who.includes(x.text.split(" ")[0])), b.who);
  }
});
test("an idea of when reads as people say it", () => {
  const s = open("39_asked"); R.branch(s).choice = "o1"; const agreed = (until) => { R.setScope(s, { until, price: "600" }); return R.agreed(s); };
  assert.match(agreed("עד יום חמישי"), /, עד יום חמישי, במחיר/); assert.match(agreed("יום חמישי"), /, עד יום חמישי, במחיר/); assert.match(agreed("תוך שבועיים"), /, תוך שבועיים, במחיר/); assert.match(agreed("בעוד שבוע"), /, בעוד שבוע, במחיר/);
});

test("what was written by hand under something else is one line under the story, and a second one replaces the first", () => {
  const { text } = answers["41_three_things"], s = open("41_three_things"), said = "בעלת הסטודיו יודעת מה הכי מפריע לה השבוע, ויש לה דבר אחד מוכן שפותר את זה";
  R.branch(s).choice = "own"; assert.equal(R.ownLine(s), "", "nothing to send before they say what the client has");
  R.editOffer(s, { gives: said + " " }); assert.equal(R.ownLine(s), answers["42_three_things_own"].text);
  R.editOffer(s, { name: "דבר אחד לשבוע", deed: "ישבתי עם שלוש בעלות סטודיו" });
  assert.equal(R.ownLine(s), text + "\nתיקון שלי. מה אני מציע: דבר אחד לשבוע. " + said + ". מה כבר עשיתי: ישבתי עם שלוש בעלות סטודיו.");
  // Read again with the line, the story comes back with people, and the way back to the reading before it is kept.
  const again = answers["42_three_things_own"]; R.openCorrected(s, again.text, toRoad(again.answer, again.text));
  assert.ok(R.branch(s).result.options[0].buyers.length >= 2); assert.ok(R.branch(s).result.options[0].quote.includes("מה הכי מפריע")); assert.equal(R.before(s), text);
  R.branch(s).choice = "own"; R.editOffer(s, { gives: "משהו אחר לגמרי" }); assert.equal(R.ownLine(s), text + "\nתיקון שלי. מה אני מציע: משהו אחר לגמרי.");
  R.branch(s).choice = "o1"; assert.equal(R.ownLine(s), "", "only what stands under something else is sent");
});
