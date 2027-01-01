import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { chrome, openChrome } from "./cdp.mjs";
import { startServer } from "../scripts/road-server.mjs";

const answers = JSON.parse(readFileSync(new URL("./road-answers.json", import.meta.url), "utf8"));
const story = (name) => answers[name].text;
if (process.env.COMPASS_REQUIRE_BROWSER === "1") test("a browser is available", () => assert.ok(chrome));

/* Some systems draw a date field wider than others. The page must hold either way. */
const WIDER = `(()=>{const s=new CSSStyleSheet();s.replaceSync("input::-webkit-datetime-edit{padding-inline-end:70px}");document.adoptedStyleSheets=[s];return true})()`;

test("the road in a real browser", { timeout: 240000, skip: !chrome && "Chrome unavailable" }, async (t) => {
  const site = await startServer(), p = await openChrome();
  const calls = () => site.state.calls;
  const start = async (path = "") => { await p.open(site.url + path); };
  const tell = async (text) => { await p.type("story-text", text); await p.press("לקבל הצעה והודעה"); };
  const arrive = (words) => p.until(`(document.querySelector("#view:not([hidden]) h1")||document.querySelector("#story:not([hidden]) h1"))?.textContent.includes(${JSON.stringify(words)})`, words);
  const toLink = async (buyer = "b0") => { await arrive("מתאים לכם לעבוד"); await p.pick("buyers", buyer); await p.press("הלאה"); await arrive("אפשר לכתוב לו"); };
  const toMessage = async (name = "04_restaurant", how = "know") => { await start(); await tell(story(name)); await arrive("הבנו נכון"); await p.press("כן, הלאה"); await toLink(); await p.pick("link", how); await p.press("לכתוב את ההודעה"); };
  const fix = async (part, text) => { await p.press("לא בדיוק"); await p.type("o-" + part, text); };
  const holds = (sel) => p.until(`!!document.querySelector(${JSON.stringify(sel)})`, sel);
  /** A line of what stands behind the offer: where it came from, in words, and what it says. */
  const part = (name) => p.run(`(()=>{const e=document.querySelector('#view .chain .${name}');return {from:e.dataset.from,tag:e.querySelector('.tag').textContent,text:e.querySelector('.k~p').textContent}})()`);
  const named = () => p.run("document.querySelector('#offer-name').textContent"), chip = () => p.run("document.querySelector('#view .thing .chip').textContent");
  const other = (was) => p.until("(document.querySelector('#offer-name')?.textContent||" + JSON.stringify(was) + ")!==" + JSON.stringify(was), "another offer");
  /** The button that goes on: full or an outline, and the field that is pointed at. */
  const waits = () => p.run("(()=>{const b=[...document.querySelectorAll('main .go')].filter(x=>x.checkVisibility());return {buttons:b.length,full:getComputedStyle(b[0]).backgroundColor!=='rgba(0, 0, 0, 0)',at:[...document.querySelectorAll('.now')].filter(x=>x.checkVisibility()).map(x=>x.id).join()}})()");
  await p.size(390);
  try {
    await t.test("the next screen opens at once with the person's own words, and nothing on it moves when the offer comes", async () => {
      const at = "(()=>{const top=(s)=>Math.round(document.querySelector(s).getBoundingClientRect().top+scrollY);return {title:top('#view h1'),words:top('#view .mine'),button:top('#view .act.main .go'),footer:top('footer'),scroll:scrollY}})()";
      for (const [w, h] of [[390, 844], [360, 664], [1280, 900]]) for (const name of ["04_restaurant", "11_correction", "14_long", "25_idea_only", "28_page_example"]) {
        await p.size(w, h); await start(); site.state.delay = 500; await p.type("story-text", story(name)); await p.press("לקבל הצעה והודעה");
        assert.match(await p.title(), /מחפשים/, "no waiting before the screen changes"); assert.ok(story(name).includes(await p.run("document.querySelector('#view .mine .said').textContent.replace(/[^\\u05d0-\\u05ea\\w]+$/,'').slice(1)")), "what is shown is what was written");
        assert.deepEqual(await p.run("[...document.querySelectorAll('#view button')].filter(b=>b.checkVisibility()&&!b.disabled).map(b=>b.textContent)"), ["לעצור"]);
        const was = await p.run(at); await arrive("הבנו נכון"); site.state.delay = 0; const is = await p.run(at);
        // The question about what changed opens under everything else, so only the foot of the page goes down for it.
        if (await p.run("!!document.querySelector('#gap-text')?.checkVisibility()")) { assert.ok(is.footer > was.footer); is.footer = was.footer; }
        assert.deepEqual(is, was, name + " at " + w); assert.equal(await p.run("document.activeElement.id"), "view-h");
      }
      await p.size(390);
    });
    await t.test("going back while it reads keeps the text, sends nothing twice, and an old answer never covers a new story", async () => {
      await start(); let before = calls(); site.state.delay = 700; await tell(story("04_restaurant")); await arrive("מחפשים"); await p.run("history.back()"); await arrive("ספרו"); assert.match(await p.run("document.querySelector('#story-status').textContent"), /עדיין קורא/);
      await p.press("לקבל הצעה והודעה"); await arrive("מחפשים"); assert.equal(calls(), before + 1, "the same words are not sent again"); await p.press("הסיפור"); await arrive("ספרו");
      await p.until("document.querySelector('#story-status').textContent.includes('ההצעה מוכנה')"); await arrive("ספרו"); assert.ok(!(await p.run("document.querySelector('[data-step=offer]').disabled"))); await p.press("מה להציע"); await arrive("הבנו נכון"); const old = await named();
      await start(); before = calls(); site.state.delay = 900; await tell(story("04_restaurant")); await arrive("מחפשים"); await p.press("הסיפור"); site.state.delay = 100; await tell(story("11_correction")); await arrive("הבנו נכון"); const title = await named(); assert.notEqual(title, old); await delay(1100); assert.equal(await named(), title); assert.equal(calls(), before + 2); site.state.delay = 0;
    });
    await t.test("when it takes longer than usual the screen says so, and the way out stays", async () => {
      await start(); await p.run("(()=>{const real=window.setTimeout;window.setTimeout=(f,ms,...a)=>real(f,ms===25000?100:ms,...a);return true})()"); site.state.delay = 700; await tell(story("04_restaurant")); await p.until("document.querySelector('#view-late')?.textContent.includes('יותר מהרגיל')"); assert.match(await p.title(), /יותר מהרגיל/);
      await arrive("הבנו נכון"); site.state.delay = 0;
    });
    await t.test("in a low window the field and its button are both in sight, and nothing covers what has to be pressed", async () => {
      // What is seen of an element, between the top of the window and the bar that stays at its bottom.
      const seen = (sel) => p.run(`(()=>{scrollTo({top:0,behavior:"instant"});const e=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(),b=[...document.querySelectorAll('.act.main')].find(x=>x.checkVisibility()),stuck=getComputedStyle(b).position==='sticky';return {hidden:Math.round(e.bottom-Math.min(innerHeight,stuck?b.getBoundingClientRect().top:innerHeight)),height:Math.round(e.height),stuck}})()`);
      for (const [w, h] of [[1240, 528], [1093, 500], [1000, 560], [1280, 585], [1240, 620], [1366, 657], [1000, 700], [1000, 720], [1280, 720], [1366, 768], [390, 768], [820, 700], [360, 560], [375, 548], [360, 640], [360, 656], [390, 664], [390, 700]]) { await p.size(w, h); await start(); const r = await seen("#story-text"); assert.ok(r.hidden <= 0 && r.stuck, `${w}x${h}: ${r.hidden} of ${r.height} hidden`); }
      for (const [w, h] of [[844, 340], [667, 320], [320, 256]]) { await p.size(w, h); await start(); const r = await seen("#story-h"); assert.ok(!r.stuck && r.hidden <= 0, `${w}x${h}: the headline is seen and no bar covers it`); }
      // On a phone that lies on its side, the thing to judge and the field to fill still start above the edge.
      for (const [w, h] of [[844, 340], [667, 320]]) {
        await p.size(w, h); await start(); await tell(story("04_restaurant")); await arrive("הבנו נכון"); const name = await seen(".thing h2"); assert.ok(name.hidden <= 0, `${w}x${h}: the offer is hidden by ${name.hidden}`);
        await start(); await tell(story("09_course_only")); await holds("#ask"); const box = await seen("#ask-text"); assert.ok(box.height - box.hidden >= 40, `${w}x${h}: ${box.hidden} of ${box.height} of the field hidden`);
      }
      await p.size(390);
    });
    await t.test("words that were shortened end in one mark, and it never stands alone on a line", async () => {
      for (const w of [360, 390, 1280]) for (const name of ["04_restaurant", "11_correction", "14_long"]) {
        await p.size(w, 844); await start(); site.state.delay = 500; await tell(story(name)); await arrive("מחפשים");
        const { text, drop } = await p.run(`(()=>{const n=document.querySelector(".mine .said").firstChild,s=n.data,at=(i)=>{const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);return r.getBoundingClientRect().bottom};return {text:s,drop:Math.abs(at(s.length-1)-at(s.replace(/[^\\u05d0-\\u05ea\\w]+$/,"").length-1))}})()`);
        assert.ok(!/[.,;:!?]…/.test(text), text); assert.ok(drop < 4, `${name} at ${w}: the mark fell by ${drop}`); site.state.delay = 0; await arrive("הבנו נכון");
      }
      await p.size(390);
    });
    await t.test("an answer that holds nothing is told as a failure, and asking again works", async () => {
      for (const body of ["null", "{}", '{"route":"options","options":[]}', '{"route":"ask","ask":""}']) {
        await start(); await p.run(`(()=>{const real=window.fetch;window.fetch=async()=>{window.fetch=real;return new Response(${JSON.stringify(body)},{status:200})};return true})()`);
        await tell(story("04_restaurant")); await arrive("לא הגיעה"); await p.press("לנסות שוב"); await arrive("הבנו נכון");
      }
    });
    await t.test("one very long word breaks inside its place, also on the button", async () => {
      await toMessage(); await arrive("ההודעה מוכנה"); await p.type("m-person", "א".repeat(40)); await p.size(320, 568);
      assert.ok(await p.run("[...document.querySelectorAll('#view .act .go')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&b.scrollWidth<=b.clientWidth+1})")); await p.size(390);
    });
    await t.test("beside the task on a wide screen the example is parted by a line, and is never louder than the task", async () => {
      for (const w of [1000, 1040, 1280]) { await p.size(w, 800); await start(); const r = await p.run("(()=>{const a=document.querySelector('#story .work').getBoundingClientRect(),e=document.querySelector('#story .side'),b=e.getBoundingClientRect(),c=getComputedStyle(e);return {gap:Math.round(a.left-b.right),line:parseFloat(c.borderInlineStartWidth),bold:[...e.querySelectorAll('p')].some(x=>parseInt(getComputedStyle(x).fontWeight)>500)}})()"); assert.ok(r.gap >= 32 && r.line >= 1 && !r.bold, w + ": " + JSON.stringify(r)); }
      await p.size(390);
    });
    await t.test("the button says to whom, and a group has no name", async () => {
      const sends = () => p.run("document.querySelector('#view .act.main .go').textContent"); await toMessage(); await arrive("ההודעה מוכנה"); assert.equal(await sends(), "לשלוח בוואטסאפ"); await p.type("m-person", "דנה"); assert.equal(await sends(), "לשלוח לדנה בוואטסאפ"); await p.type("m-person", "Dana"); assert.equal(await sends(), "לשלוח ל-Dana בוואטסאפ");
      assert.match(await p.text(), /שום דבר לא נשלח עד שתשלחו/); await toMessage("26_example", "group"); await arrive("השאלה מוכנה"); assert.equal(await sends(), "להעתיק את ההודעה", "a group is not in the list of chats"); assert.match(await p.text(), /או לשלוח בוואטסאפ/);
    });
    await t.test("from a story to a message, with one model call", async () => {
      const before = calls(); await toMessage(); await arrive("ההודעה מוכנה"); await p.type("m-person", "דנה");
      const msg = await p.value("msg"); assert.match(msg, /^היי דנה,\nבניתי/); assert.equal(calls() - before, 1);
      await p.run("window.open=(u)=>{window.__wa=u;return null}"); await p.press("לשלוח לדנה בוואטסאפ");
      assert.equal(decodeURIComponent((await p.run("window.__wa")).split("text=")[1]), msg);
    });
    await t.test("back, forward and the step list keep everything and ask the model nothing", async () => {
      const before = calls(); await p.type("msg", "היי דנה,\nהנוסח שלי"); await p.run("history.back()"); await arrive("אפשר לכתוב לו"); await p.run("history.back()"); await arrive("מתאים לכם לעבוד");
      await p.run("history.back()"); await arrive("הבנו נכון"); await p.run("history.back()"); await arrive("ספרו"); assert.equal(await p.value("story-text"), story("04_restaurant"));
      await p.run("history.go(4)"); await arrive("ההודעה שלכם"); assert.equal(await p.value("msg"), "היי דנה,\nהנוסח שלי");
      await p.press("הסיפור"); await arrive("ספרו"); await p.press("לקבל הצעה והודעה"); await arrive("הבנו נכון");
      await p.press("ההודעה"); await arrive("ההודעה שלכם"); assert.equal(await p.value("msg"), "היי דנה,\nהנוסח שלי"); assert.equal(calls(), before);
    });
    await t.test("another audience opens clean, and the first one comes back with its message", async () => {
      await p.press("למי"); await toLink("b1"); assert.equal(await p.run("document.querySelector('input[name=link]:checked')"), null);
      assert.ok(await p.run("document.querySelector('[data-step=message]').disabled"));
      await p.press("לכתוב את ההודעה"); assert.match(await p.text(), /סמנו תשובה אחת/);
      await p.pick("link", "know"); await p.press("לכתוב את ההודעה"); await arrive("ההודעה מוכנה"); assert.equal((await waits()).full, true, "what went to the first ones did not go to these");
      await p.press("למי"); await toLink("b0"); await p.press("לכתוב את ההודעה"); await arrive("ההודעה שלכם"); assert.match(await p.value("msg"), /הנוסח שלי/);
    });
    await t.test("a changed detail says the edited message did not follow, and offers the new one", async () => {
      await p.press("מה להציע"); await fix("deed", "סידרתי למסעדה את ההזמנות"); await p.press("ההודעה");
      assert.match(await p.text(), /לא התעדכנה/); await p.press("לחזור לנוסח המוצע"); assert.match(await p.value("msg"), /סידרתי למסעדה/);
    });
    await t.test("a refresh without a link asks first, and with a link returns with everything", async () => {
      const asked = p.dialogs.length; await p.run("window.__old=1"); await p.send("Page.reload"); await p.until("!window.__old&&document.readyState==='complete'"); assert.equal(p.dialogs.length, asked + 1);
      assert.equal(await p.run("location.hash"), ""); assert.equal(await p.run("Object.keys(localStorage).length+Object.keys(sessionStorage).length"), 0);
      await toMessage("04_restaurant"); await arrive("ההודעה מוכנה"); await p.type("m-person", "דנה"); await p.press("או להעתיק");
      await p.press("להעתיק קישור לחזרה"); await p.until("location.hash.startsWith('#c=')"); await p.type("msg", "היי דנה,\nאחרי הקישור"); await delay(700);
      const quiet = p.dialogs.length; await p.run("window.__old=1"); await p.send("Page.reload"); await p.until("!window.__old&&document.readyState==='complete'"); await arrive("מה ענו"); assert.equal(p.dialogs.length, quiet);
      await p.press("ההודעה"); await arrive("ההודעה שלכם"); assert.equal(await p.value("msg"), "היי,\nאחרי הקישור");
    });
    await t.test("after a link, moving on and refreshing still returns", async () => {
      await p.press("מה ענו לכם?"); await arrive("מה ענו"); await delay(500); assert.ok(await p.run("location.hash.startsWith('#c=')"));
      await p.run("history.back()"); await arrive("ההודעה שלכם");
    });
    await t.test("a failure and a stop keep the text and say what to do", async () => {
      await start(); await tell("FAIL " + story("04_restaurant")); await arrive("לא הגיעה תשובה"); assert.match(await p.text(), /נשאר כאן[^]*אפשר לנסות שוב/);
      const before = calls(); await p.press("לנסות שוב"); await p.until("document.querySelector('#view h1')?.textContent.includes('לא הגיעה תשובה')"); await delay(150); assert.equal(calls(), before + 1, "one press, one more try");
      await p.run("history.back()"); await arrive("ספרו"); assert.match(await p.value("story-text"), /^FAIL /); assert.ok(await p.run("document.querySelector('[data-step=offer]').disabled"), "there is no offer to go to");
      site.state.delay = 4000; await tell(story("04_restaurant")); await arrive("מחפשים"); assert.match(await p.text(), /10 עד 20/);
      await p.press("לעצור"); await arrive("ספרו"); assert.match(await p.run("document.querySelector('#story-status').textContent"), /עצרנו/); assert.equal(await p.value("story-text"), story("04_restaurant"));
      site.state.delay = 0;
    });
    await t.test("an email or a phone is taken out before anything is sent", async () => {
      const before = calls(); await start(); await tell(story("04_restaurant") + " הטלפון שלו 052-1234567 והמייל dana@example.com"); await p.until("document.querySelector('#story-error').textContent");
      assert.equal(calls(), before); assert.doesNotMatch(await p.value("story-text"), /052|dana@/);
    });
    await t.test("one missing detail is one question, and the answer joins the story", async () => {
      await start(); await tell(story("09_course_only")); await holds("#ask"); assert.match(await p.run("document.querySelector('#view .mine').textContent"), /מה כתבתם[^]*סיימתי קורס/); const before = calls();
      await p.press("לקבל הצעה והודעה"); assert.match(await p.text(), /כתבו משפט אחד בתשובה/); assert.equal(calls(), before);
      await p.type("ask-text", story("04_restaurant")); await p.press("לקבל הצעה והודעה"); await arrive("הבנו נכון"); assert.equal(calls(), before + 1);
    });
    await t.test("whoever has helped nobody is not asked the same thing again: an idea is enough, and then the way out is shown", async () => {
      await start(); await tell(story("09_course_only")); await holds("#ask"); const first = await p.run("document.querySelector('#ask-label').textContent");
      assert.ok(await p.run("document.querySelector('#view .starts').open"), "beginnings are offered");
      await p.press("בעבודה הכנתי…"); assert.equal(await p.value("ask-text"), "בעבודה הכנתי "); await p.type("ask-text", "עוד לא קרה לי אף פעם"); await p.press("לקבל הצעה והודעה");
      await p.until("document.querySelector('#ask-label')?.textContent.includes('הייתם רוצים לעשות')"); assert.doesNotMatch(first, /הייתם רוצים לעשות/);
      await p.type("ask-text", "אין לי עדיין מושג"); await p.press("לקבל הצעה והודעה"); await arrive("עוד לא מצאנו"); assert.match(await p.text(), /להמשיך לבד/);
      await p.press("לכתוב הצעה לבד"); await arrive("מה אתם רוצים"); assert.match(await p.run("document.querySelector('#view .mine').textContent"), /סיימתי קורס/);
    });
    await t.test("a beginning of a sentence is not a story", async () => {
      const before = calls(); await start(); await p.press("איך להתחיל?"); await p.press("לחבר שלי סידרתי…"); await p.press("לקבל הצעה והודעה"); assert.match(await p.text(), /השלימו את המשפט/); assert.equal(calls(), before);
    });
    await t.test("the offer shows how it was reached, what is the person's own and what is a guess", async () => {
      await start(); await tell(story("28_page_example")); await arrive("הבנו נכון");
      assert.deepEqual(await p.run("[...document.querySelectorAll('#view [data-from]')].map(e=>e.className+':'+e.dataset.from)"), ["mine:yours", "thing:offered", "skill:read", "problem:yours", "change:yours"]);
      const words = await p.run("document.querySelector('#view .mine .said').textContent"); assert.match(words, /^״[^״]+״$/); assert.ok(story("28_page_example").includes(words.replace(/״/g, "")), "the bubble holds only what they wrote"); assert.equal(await chip(), "טיוטה של Claude");
      assert.equal(await p.run("document.querySelector('#view .how').open"), false, "how it was reached is there for whoever asks"); const seen = (name) => p.run(`document.querySelector('#view .chain .${name}').checkVisibility()`); assert.equal(await p.run("document.querySelector('#view .how').open"), false, "how it was reached is there for whoever asks"); assert.equal(await seen("skill"), false); await p.press("איך הגענו לזה"); assert.equal(await seen("skill"), true);
      assert.ok(story("28_page_example").includes((await part("change")).text.replace(/״/g, "")), "what changed is in their own words");
      assert.equal((await part("skill")).tag, "ניסוח של Claude"); assert.ok(story("28_page_example").includes((await part("problem")).text.replace(/״/g, "")));
      await fix("name", "טבלה למטבח"); await p.type("o-gives", "טבלה אחת לכל ערב"); await p.press("לשמור"); assert.equal(await named(), "טבלה למטבח"); assert.equal(await chip(), "המילים שלכם"); assert.equal(await p.run("document.querySelector('#view .thing').dataset.from"), "yours");
      assert.equal(await p.run("document.activeElement.textContent"), "לא בדיוק"); assert.doesNotMatch(await p.text(), /לבדוק מחדש/, "a new wording does not question the rest");
    });
    await t.test("while something is being corrected there is one thing to press, and giving up puts back exactly what was there", async () => {
      await start(); await tell(story("26_example")); await arrive("הבנו נכון"); const main = () => p.run("[...document.querySelectorAll('#view .go')].filter(b=>b.checkVisibility()).map(b=>b.textContent)");
      assert.deepEqual(await main(), ["כן, הלאה"]); const was = await part("skill"), first = await named(); assert.equal(await p.run("[...document.querySelectorAll('#view button')].filter(b=>b.checkVisibility()&&/לתקן|לשנות|לא בדיוק/.test(b.textContent)).length"), 1, "one way to correct, not one for every line");
      await fix("skill", "משהו אחר לגמרי"); assert.deepEqual(await main(), ["לשמור"]); assert.match(await p.title(), /מה לתקן\?$/); assert.deepEqual(await p.run("[...document.querySelectorAll('#view .chain :is(input,textarea)')].map(e=>e.id)"), ["o-name", "o-deed", "o-skill", "o-problem", "o-gives"]);
      assert.ok(await p.run("document.querySelector('#o-deed').getBoundingClientRect().top-document.querySelector('#o-deed-hint').getBoundingClientRect().bottom") >= 8, "the focus ring does not cover the line above it");
      await p.type("o-name", "שם אחר"); await p.press("ביטול"); assert.deepEqual(await part("skill"), was); assert.equal(await named(), first); assert.match(await p.title(), /הבנו נכון\?$/); assert.deepEqual(await main(), ["כן, הלאה"]); assert.equal(await p.run("document.activeElement.textContent"), "לא בדיוק");
      await fix("skill", "לגרום לצוות להתמיד"); await p.press("לשמור"); await fix("skill", "טעות"); await p.press("ביטול"); assert.match((await part("skill")).text, /להתמיד/, "an earlier correction is not lost");
    });
    await t.test("what we guess that people would say never looks like something they said", async () => {
      const seen = (sel) => p.run(`[...document.querySelectorAll('#buyers ${sel}')].filter(e=>e.checkVisibility()).map(e=>e.textContent)`), knew = () => p.run("document.querySelector('#view .knew').textContent");
      await p.press("כן, הלאה"); await arrive("מתאים לכם לעבוד"); assert.match(await knew(), /^מה שידעתם לעשות: .*להתמיד\.$/, "what they knew how to do, as they corrected it, leads to the people");
      await start(); await tell(story("28_page_example")); await arrive("הבנו נכון"); await p.press("כן, הלאה"); await arrive("מתאים לכם לעבוד"); assert.match(await knew(), /מתרגל\.$/);
      assert.deepEqual(await seen(".why"), ["כמו במקרה שסיפרתם.", "אולי אותו קושי.", "אולי אותו קושי."], "why each is there, before choosing"); assert.deepEqual(await seen(".then"), [], "the rest waits for a choice");
      await p.pick("buyers", "b1"); const guesses = await seen(".maybe"); assert.equal((await seen(".why")).length, 1); assert.match((await seen(".then"))[1], /^עוד לא יודעים אם .+\. את זה שואלים קודם\.$/, "what has to be true is said as something to ask");
      assert.equal(guesses.length, 1); for (const g of guesses) assert.match(g, /^אולי תשמעו: [^״"]+$/); assert.equal(await p.run("document.querySelectorAll('#buyers .said').length"), 0);
      assert.equal(await p.run("getComputedStyle(document.querySelector('#buyers .maybe')).fontFamily===getComputedStyle(document.body).fontFamily"), true);
    });
    await t.test("an answer that already came can be told before anything was sent from here", async () => {
      await toMessage(); await arrive("ההודעה מוכנה"); await p.press("כבר ענו לי"); await arrive("מה ענו"); await p.run("history.back()"); await arrive("ההודעה מוכנה");
      await p.press("או להעתיק"); assert.equal(await p.run("[...document.querySelectorAll('#view button')].filter(b=>b.checkVisibility()&&/ענו/.test(b.textContent)).length"), 1, "one way in, not two");
    });
    await t.test("correcting what the person knew how to do sends nothing until asked, then brings a new offer, and the first one waits", async () => {
      await start(); await tell(story("26_example")); await arrive("הבנו נכון"); const before = calls(), first = await named();
      await fix("skill", "לגרום לצוות של המטבח להתמיד במילוי הטבלה כל ערב"); await p.press("לשמור"); assert.equal(calls(), before); assert.match(await p.text(), /הסיפור יישלח שוב אל Claude/);
      await p.press("לבדוק מחדש לפי התיקון"); await other(first); assert.equal(calls(), before + 1); assert.match((await part("skill")).text, /להתמיד/); assert.equal((await part("skill")).tag, "המילים שלכם");
      await p.press("לחזור להצעה הקודמת"); assert.equal(await named(), first); assert.equal(await p.value("story-text"), story("26_example"));
      await p.press("לבדוק מחדש לפי התיקון"); await other(first); assert.equal(calls(), before + 1, "the same correction is already known");
    });
    await t.test("a second check that fails, is stopped, or holds a phone number keeps the correction, and going on is possible", async () => {
      await start(); await tell(story("26_example")); await arrive("הבנו נכון"); await fix("skill", "FAIL לסדר מטבח"); await p.press("לשמור"); await p.press("לבדוק מחדש לפי התיקון");
      await p.until("document.querySelector('#view .ask .status').textContent.includes('מה שכתבתם נשמר')"); assert.match((await part("skill")).text, /לסדר מטבח/);
      site.state.delay = 4000; await p.press("לבדוק מחדש לפי התיקון"); await p.until("document.querySelector('#view .way').inert"); await p.press("לעצור"); await p.until("document.querySelector('#view .ask .status').textContent.includes('עצרנו')"); site.state.delay = 0; assert.ok(!(await p.run("document.querySelector('#view .way').inert")));
      const before = calls(); await fix("skill", "לסדר מטבח 052-1234567"); await p.press("לשמור"); await p.press("לבדוק מחדש לפי התיקון"); assert.match(await p.text(), /פרט מזהה/); assert.equal(calls(), before);
      await p.press("כן, הלאה"); await arrive("מתאים לכם לעבוד");
    });
    await t.test("leaving while a second check runs stops it, and nothing jumps later", async () => {
      await start(); await tell(story("26_example")); await arrive("הבנו נכון"); await fix("skill", "לגרום לצוות של המטבח להתמיד במילוי הטבלה כל ערב"); await p.press("לשמור");
      site.state.delay = 900; await p.press("לבדוק מחדש לפי התיקון"); await p.press("כן, הלאה"); await arrive("מתאים לכם לעבוד"); await delay(1300); site.state.delay = 0; await arrive("מתאים לכם לעבוד");
      await p.run("history.back()"); await arrive("הבנו נכון"); assert.match((await part("skill")).text, /להתמיד/);
    });
    await t.test("what changed is asked only when the story does not say, never stands in the way, and the answer brings another offer", async () => {
      const asks = () => p.run("!!document.querySelector('#gap-text')?.checkVisibility()"), send = "לחפש שוב עם התשובה", said = "document.querySelector('#view .gap .status').textContent";
      await start(); await tell(story("30_board")); await arrive("הבנו נכון"); assert.equal(await asks(), true); const before = calls(), first = await named();
      assert.ok(await p.run("document.querySelector('#gap-text').getBoundingClientRect().top>document.querySelector('#view .act.main').getBoundingClientRect().bottom"), "below the button that goes on");
      await p.size(1280, 800); assert.ok(await p.run("(()=>{const t=(s)=>document.querySelector(s).getBoundingClientRect();return Math.abs(t('#view .side').top-t('#view .work').top)<2&&t('#view .gap').right===t('#view .work').right})()"), "beside the work, on a wide screen, nothing moved"); await p.size(390, 844);
      await p.press(send); assert.match(await p.text(), /כתבו משפט אחד, או המשיכו בלי זה/); await p.type("gap-text", "דנה, 052-1234567, דחפה את זה"); await p.press(send); assert.match(await p.text(), /פרט מזהה/); assert.doesNotMatch(await p.value("gap-text"), /052/); assert.equal(calls(), before, "nothing left the page");
      await p.type("gap-text", "FAIL"); await p.press(send); await p.until(said + ".includes('מה שכתבתם נשמר')"); assert.equal(await p.value("gap-text"), "FAIL"); assert.equal(await named(), first);
      await p.press("לא בדיוק"); assert.equal(await asks(), false, "one thing at a time"); await p.press("ביטול"); assert.equal(await asks(), true);
      await p.type("gap-text", "היום כולם פותחים את הבוקר מהלוח. ישבתי עם כל אחד עד שהתרגל"); await p.press(send); await other(first); assert.match(await named(), /מעבר/); assert.equal(await asks(), false, "asked once"); assert.match(await p.text(), /כך זה נראה עם מה שהוספתם/);
      await p.press("לחזור להצעה הקודמת"); assert.equal(await named(), first); await p.press("כן, הלאה"); await arrive("מתאים לכם לעבוד");
      for (const name of ["28_page_example", "25_idea_only"]) { await start(); await tell(story(name)); await arrive("הבנו נכון"); assert.equal(await asks(), false, name); }
    });
    await t.test("whose change it was is said back, so that it can be corrected", async () => {
      const led = () => p.run("document.querySelector('#view .led')?.textContent||''");
      for (const [name, offered, words] of [["32_board_led", /מעבר/, /^$/], ["33_board_other", /לוח/, /מישהו אחר הוביל/], ["34_board_undone", /לוח/, /לא החזיק/]]) {
        await start(); await tell(story(name)); await arrive("הבנו נכון"); assert.match(await named(), offered, name); assert.match(await led(), words, name); assert.equal(await p.run("!!document.querySelector('#gap-text')?.checkVisibility()"), false, name);
      }
      await start(); await tell(story("35_employee_led")); await arrive("הבנו נכון"); await p.press("כן, הלאה"); await arrive("מתאים לכם לעבוד"); assert.match(await p.text(), /כמו מקום העבודה מהסיפור\. בדקו שזה לא מתחרה בו/);
    });
    await t.test("with several options, each shows its own road when it is chosen", async () => {
      await start(); await tell(story("08_projects_vary")); await arrive("ממה להתחיל"); assert.equal(await p.run("document.querySelectorAll('#view .way').length"), 0);
      await p.press("הלאה"); assert.match(await p.text(), /סמנו אחת מהאפשרויות/); await p.pick("options", "o1"); const one = await part("skill"); await p.pick("options", "o2"); assert.notEqual((await part("skill")).text, one.text);
      assert.equal(await p.run("document.querySelectorAll('#view .way').length"), 1); await p.pick("options", "own"); assert.equal(await p.run("document.querySelectorAll('#view .way').length"), 0); assert.ok(await p.run("!!document.querySelector('#o-gives')"));
    });
    await t.test("an idea can be said to have been done already, and then the message says so", async () => {
      await start(); await tell(story("25_idea_only")); await arrive("הבנו נכון"); assert.match(await p.text(), /רעיון שעוד לא ניסיתם/, "an idea is never shown as something that was done"); await p.press("כבר עשיתי את זה"); assert.equal(await p.run("document.activeElement.id"), "o-deed"); await p.type("o-deed", "עניתי במקום בעלת צימר לכל מי ששאל אם פנוי"); await p.press("לשמור"); assert.equal(await p.run("document.querySelector('#view .mine h2').textContent"), "מה עשיתם");
      await p.press("כן, הלאה"); await toLink(); await p.pick("link", "know"); await p.press("לכתוב את ההודעה"); await arrive("ההודעה מוכנה"); assert.match(await p.value("msg"), /עניתי במקום בעלת צימר/); assert.doesNotMatch(await p.value("msg"), /עוד לא עשיתי/);
    });
    await t.test("whoever has nobody to write to asks a group, and the next step after an answer is one person", async () => {
      await toMessage("26_example", "group"); await arrive("השאלה מוכנה"); assert.equal(await p.run("document.querySelector('#m-person')"), null); assert.match(await p.value("msg"), /^היי,\nשאלה לבעלי מסעדות/); assert.match(await p.text(), /מותר לשאול\./);
      await p.press("להעתיק את ההודעה"); await p.press("מה ענו לכם?"); await arrive("מה ענו"); await p.pick("news", "story"); await p.press("מה עכשיו"); await arrive("רוצים הצעה"); await p.press("לכתוב לעוד מישהו"); await arrive("מתאים לכם לעבוד");
    });
    await t.test("the example and the way over the menu move without leaving the page", async () => {
      await start(); await p.press("לראות דוגמה"); assert.equal(await p.run("document.activeElement.id"), "example-h"); await p.press("לכתוב סיפור משלי"); assert.equal(await p.run("document.activeElement.id"), "story-text");
      await p.run("document.querySelector('.skip-link').click()"); assert.equal(await p.run("document.activeElement.id"), "story-h"); assert.equal(await p.run("location.hash"), "");
    });
    await t.test("on a wide screen the message grows beside the choices, and it is the same message", async () => {
      await p.size(1280); await start(); await tell(story("26_example")); await arrive("הבנו נכון"); const side = "document.querySelector('#so-far .paper').innerText"; assert.match(await p.run(side), /כאן תבוא שאלה אחת/);
      await p.press("כן, הלאה"); await arrive("מתאים לכם לעבוד"); await p.pick("buyers", "b1"); assert.match(await p.run(side), /מה נשאר אצלך אתמול/); await toLink("b1"); await p.pick("link", "know"); const grown = await p.run("document.querySelector('#so-far .paper p').textContent"); await p.press("לכתוב את ההודעה"); await arrive("ההודעה מוכנה"); assert.equal(await p.value("msg"), grown);
      await p.size(390); assert.equal(await p.run("!!document.querySelector('#so-far')?.checkVisibility()"), false);
    });
    await t.test("without the model: the same road, written alone, with no request", async () => {
      const before = calls(); await start(); await p.press("או לכתוב הצעה לבד, בלי Claude"); await arrive("מה אתם רוצים"); await p.press("הלאה"); assert.match(await p.text(), /מלאו את השדה/);
      await p.type("o-name", "סרטוני הדרכה"); await p.type("o-gives", "סרטון של דקה לכל מוצר"); await p.press("הלאה"); await arrive("יכול לעזור");
      await p.type("w-own", "בעלי חנויות קטנות"); await p.press("הלאה"); await arrive("אפשר לכתוב לו"); await p.press("לכתוב את ההודעה"); assert.match(await p.text(), /סמנו תשובה אחת/); await p.pick("link", "know"); await p.press("לכתוב את ההודעה"); await arrive("ההודעה מוכנה");
      assert.match(await p.value("msg"), /עוד לא עשיתי את זה/); assert.equal(calls(), before);
    });
    await t.test("someone who was already asked writes an offer, and it leaves only with a scope, a time and a price", async () => {
      await toMessage("04_restaurant", "asked"); await arrive("הצעה אחת"); await p.run("window.open=(u)=>{window.__wa=u;return null}"); await p.press("לשלוח בוואטסאפ"); assert.match(await p.text(), /עד מתי/); assert.equal(await p.run("window.__wa"), undefined);
      await p.type("p-until", "יום חמישי"); await p.press("לשלוח בוואטסאפ"); assert.equal(await p.run("window.__wa"), undefined); await p.type("p-price", "600"); await p.press("לשלוח בוואטסאפ"); assert.match(decodeURIComponent(await p.run("window.__wa")), /600/);
    });
    await t.test("someone they already worked for gets an offer without the introduction, and the reminder says who and what", async () => {
      await toMessage("04_restaurant", "asked"); await arrive("הצעה אחת"); await p.type("m-person", "דנה"); await p.type("p-until", "יום חמישי"); await p.type("p-price", "600"); assert.match(await p.value("msg"), /מה כבר עשיתי: [^]*מתאים לך\?$/);
      await p.run("document.querySelector('#p-again').closest('label').click()"); assert.doesNotMatch(await p.value("msg"), /מה כבר עשיתי|עוד לא עשיתי/); assert.match(await p.value("msg"), /600[^]*מתאים לך\?$/);
      await p.run("HTMLAnchorElement.prototype.click=()=>{};URL.createObjectURL=(b)=>{b.text().then(x=>{window.__ics=x.replace(/\\r\\n /g,'')});return 'blob:x'}"); await p.press("או להעתיק"); await p.press(await p.run("[...document.querySelectorAll('#view button')].find(b=>b.textContent.startsWith('תזכורת ליומן')).textContent")); await p.until("window.__ics", "the calendar file"); assert.match(await p.run("window.__ics"), /SUMMARY:מה התשובה של דנה על «/);
    });
    await t.test("what was typed about the change stays after a failure, a stop, and a look at another screen", async () => {
      const send = "לחפש שוב עם התשובה", said = "document.querySelector('#view .gap .status').textContent", kept = async (words, why) => assert.equal(await p.value("gap-text"), words, why);
      const away = async (words, why) => { await p.press("הסיפור"); await arrive("ספרו"); await p.press("מה להציע"); await arrive("הבנו נכון"); await kept(words, why + ", the list of steps"); await p.press("כן, הלאה"); await arrive("מתאים לכם לעבוד"); await p.run("history.back()"); await arrive("הבנו נכון"); await kept(words, why + ", on and back"); };
      await p.size(390, 844); await start(); await tell(story("30_board")); await arrive("הבנו נכון"); await p.type("gap-text", "עוד לא"); await away("עוד לא", "not sent yet");
      await p.type("gap-text", "FAIL כולם עובדים איתו"); await p.press(send); await p.until(said + ".includes('מה שכתבתם נשמר')"); await away("FAIL כולם עובדים איתו", "after a failure");
      site.state.delay = 4000; await p.type("gap-text", "כולם עובדים איתו, ואני הטמעתי"); await p.press(send); await p.press("לעצור"); await p.until("!document.querySelector('#gap-text').disabled"); await kept("כולם עובדים איתו, ואני הטמעתי", "stopped"); await away("כולם עובדים איתו, ואני הטמעתי", "after a stop");
      await p.press(send); await p.press("הסיפור"); await arrive("ספרו"); await p.press("מה להציע"); await arrive("הבנו נכון"); await kept("כולם עובדים איתו, ואני הטמעתי", "left while it was read"); site.state.delay = 0;
      await p.type("gap-text", "דנה 052-1234567 דחפה"); await p.press(send); await away("דנה [טלפון הוסר] דחפה", "after a detail was taken out");
      await p.press("לא בדיוק"); await p.press("ביטול"); await kept("דנה [טלפון הוסר] דחפה", "after the other lines were opened");
      await start(); await tell(story("30_board")); await arrive("הבנו נכון"); await kept("", "and a new visit starts clean");
    });
    await t.test("what the story settled is said in one line, saves two questions, and one press takes it off", async () => {
      const row = () => p.run("(()=>{const x=document.querySelector('#o-stand');return x&&{on:x.checked,text:x.closest('label').innerText.replace(/\\s+/g,' ').trim(),tall:x.closest('label').offsetHeight}})()");
      await p.size(390, 844); await start(); let before = calls(); await tell(story("39_asked")); await arrive("הבנו נכון"); let r = await row(); assert.equal(r.on, true); assert.match(r.text, /^כבר ביקשו ממני את זה ״בעלת אולם אחר[^״]+״ נכתוב הצעה עם מחיר\.$/); assert.ok(r.tall >= 44);
      await p.press("כן, הלאה"); await arrive("הצעה אחת"); assert.match(await p.value("msg"), /בהמשך למה שדיברנו/); assert.equal(calls(), before + 1, "it comes with the same one answer");
      await p.run("history.back()"); await arrive("הבנו נכון"); await p.run("document.querySelector('#o-stand').click()"); assert.equal((await row()).on, false); assert.equal(await p.run("document.activeElement.id"), "o-stand", "the place is kept");
      await p.press("כן, הלאה"); await arrive("מתאים לכם לעבוד"); assert.equal(await p.run("document.querySelector('#buyers input:checked')"), null);
      await start(); await tell(story("38_person")); await arrive("הבנו נכון"); assert.match((await row()).text, /^יש לי למי לכתוב .*נכתוב הודעה עם שאלה אחת\.$/); await p.press("כן, הלאה"); await arrive("ההודעה מוכנה"); assert.match(await p.value("msg"), /\?$/);
      const tests = () => p.run("(()=>{const x=document.querySelector('#m-tests');if(!x)return null;const r=x.getBoundingClientRect(),go=[...document.querySelectorAll('#view .go')].find(b=>b.checkVisibility()).getBoundingClientRect(),m=document.querySelector('#msg').getBoundingClientRect();return {text:x.textContent,seen:x.checkVisibility(),under:r.top>=m.bottom,above:r.bottom<=go.top,inWindow:go.top>=0&&go.bottom<=innerHeight+0.5}})()");
      assert.deepEqual(await tests(), { text: "השאלה בודקת אם הם מפסידים כסף על תורים שהתבטלו ולא מצליחים למלא אותם.", seen: true, under: true, above: true, inWindow: true }, "whoever came straight here never saw what is still a guess, so it stands beside the message");
      await p.type("msg", "היי, רציתי לספר לך על משהו."); assert.equal((await tests()).seen, false, "a message without the question promises no check");
      await start(); await tell(story("38_person")); await arrive("הבנו נכון"); await p.run("document.querySelector('#o-stand').click()"); await p.press("כן, הלאה"); await toLink(); await p.pick("link", "know"); await p.press("לכתוב את ההודעה"); await arrive("ההודעה מוכנה"); assert.equal(await tests(), null, "whoever passed the screen that says it reads it once");
      await start(); await tell(story("04_restaurant")); await arrive("הבנו נכון"); assert.equal(await row(), null, "a story that settles nothing looks as before");
      for (const w of [360, 1280]) { await p.size(w, 800); await start(); await tell(story("38_person")); await arrive("הבנו נכון"); assert.ok(await p.run("document.documentElement.scrollWidth<=innerWidth"), "no overflow at " + w); } await p.size(390, 844);
    });
    await t.test("people the writer says they want to work with come first under their own label, and the same words reach the next screen and the message", async () => {
      const who = answers["40_want_soft"].answer.options[0].buyers[0].who;
      await p.size(390, 844); await start(); await tell(story("40_want_soft")); await arrive("הבנו נכון"); await p.press("כן, הלאה"); await arrive("מתאים לכם לעבוד");
      assert.deepEqual(await p.run("[...document.querySelectorAll('#buyers .why')].map(e=>e.textContent)"), ["עליהם כתבתם.", "לפי מה שכתבתם, יש לכם דרך אליהם.", "כמו במקרה שסיפרתם."]);
      assert.ok(await p.run("document.documentElement.scrollWidth<=innerWidth"), "the longer name of the people does not widen the page");
      await p.pick("buyers", "b0"); await p.press("הלאה"); await arrive("אפשר לכתוב לו"); assert.ok((await p.text()).includes("למי: " + who), "the people over the next question are the people that were chosen");
      await p.pick("link", "through"); await p.press("לכתוב את ההודעה"); await arrive("ההודעה מוכנה"); assert.ok((await p.run("document.querySelector('#msg').value")).includes("גם ל" + who), "and so are the people in the message");
    });
    await t.test("a request for an introduction stays short, and the sentence such a person says is added on a press and taken out on another", async () => {
      const b = answers["40_want_soft"].answer.options[0].buyers[0], line = "אולי שמעת מישהו אומר: " + b.moment + ".", value = () => p.run("document.querySelector('#msg').value");
      await p.size(390, 844); await start(); await tell(story("40_want_soft")); await arrive("הבנו נכון"); await p.press("כן, הלאה"); await arrive("מתאים לכם לעבוד"); await p.pick("buyers", "b0"); await p.press("הלאה"); await arrive("אפשר לכתוב לו");
      await p.pick("link", "know"); await p.press("לכתוב את ההודעה"); await arrive("ההודעה מוכנה"); assert.equal(await p.run("!!document.querySelector('#m-sign')"), false, "whoever could be the client is not told what people like them say");
      await p.run("history.back()"); await arrive("אפשר לכתוב לו"); await p.pick("link", "through"); await p.press("לכתוב את ההודעה"); await arrive("ההודעה מוכנה");
      const short = await value(); assert.ok(!short.includes(b.moment), "the request goes out short unless the writer adds the sentence");
      assert.ok(await p.run("document.querySelector('#m-sign').checkVisibility()")); assert.equal(await p.run("document.querySelector('#m-sign').textContent"), "להוסיף משפט שיעזור לו להיזכר במישהו", "one line and no more, so that little is read before the button"); await p.press("להוסיף משפט שיעזור לו להיזכר במישהו");
      assert.deepEqual((await value()).split("\n").slice(-2), [line, "יש לך מישהו כזה להכיר לי?"], "the sentence stands right before the request");
      assert.equal(await p.run("document.querySelector('#m-sign').checkVisibility()"), false, "once it is in, the offer to add it is gone"); assert.ok(await p.run("document.documentElement.scrollWidth<=innerWidth"));
      await p.press("לחזור לנוסח המוצע"); assert.equal(await value(), short); assert.ok(await p.run("document.querySelector('#m-sign').checkVisibility()"), "and it can be added again");
    });
    await t.test("what is written under something else can be read again with the story, and comes back with people and a question", async () => {
      const said = "בעלת הסטודיו יודעת מה הכי מפריע לה השבוע, ויש לה דבר אחד מוכן שפותר את זה", first = answers["42_three_things_own"].answer.options[0];
      await p.size(390, 844); await start(); await tell(story("41_three_things")); await arrive("ממה להתחיל"); await p.pick("options", "own");
      assert.match(await p.run("document.querySelector('#o-gives').closest('.field').innerText"), /יכול לעשות ולא יכול היה קודם/, "the blank field also invites what the client can do");
      const before = calls(); await p.press("לשלוח שוב עם מה שכתבתם"); assert.match(await p.text(), /כתבו קודם מה יש ללקוח בסוף/); assert.equal(calls(), before, "nothing is sent before they wrote what the client has");
      await p.type("o-gives", said); assert.ok(await p.run("document.documentElement.scrollWidth<=innerWidth")); await p.press("לשלוח שוב עם מה שכתבתם");
      await p.until("document.querySelector('#view .mark')?.textContent.includes('כך זה נראה עם מה שהוספתם')", "the reading with what was added"); assert.equal(calls(), before + 1, "one press, one call");
      assert.ok((await p.text()).includes(first.name), "the first option is built on their words");
      await p.pick("options", "o1"); await p.press("הלאה"); await arrive("מתאים לכם לעבוד"); assert.equal(await p.run("document.querySelectorAll('#buyers input[type=radio]').length"), first.buyers.length + 1, "and the people come with it");
      await p.run("history.back()"); await arrive("ממה להתחיל"); await p.press("לחזור להצעה הקודמת"); await p.until("document.querySelectorAll('#options input[type=radio]').length===4", "the three options from before");
      assert.equal(await p.run("document.querySelector('#o-gives').value"), said, "and what they wrote is still there");
    });
    await t.test("whoever has no way to those people is shown where to look before the question, and one press goes on when somebody is found", async () => {
      await p.size(390, 844); await start(); await tell(story("37_no_way_two")); await arrive("ממה להתחיל"); assert.equal(await p.run("document.querySelector('#options input:checked').value"), "o1"); assert.match(await p.run("document.querySelector('#o-stand').closest('label').innerText"), /אין לי דרך להגיע אליהם[^]*למי: בעלי חנויות ציוד מחנאות\.[^]*איפה לחפש/);
      const before = calls(); await p.press("הלאה"); await arrive("איפה שואלים"); const links = await p.run("[...document.querySelectorAll('.where a')].map(a=>[a.textContent,decodeURIComponent(a.href),a.rel,a.target,a.offsetHeight])"); assert.equal(links.length, 3);
      assert.deepEqual(links.map((x) => x[0]), ["עסקים כאלה במפה", "קבוצות בפייסבוק", "ארגונים וקבוצות אחרות"]); assert.ok(links.every((x) => /^https:\/\/www\.google\.com\//.test(x[1]) && x[2] === "noopener noreferrer" && x[3] === "_blank" && x[4] >= 40), JSON.stringify(links)); assert.ok(links.every((x) => !/מים|מלאי|נגישות/.test(x[1])), "only the kind of people leaves, and nothing of the story");
      assert.ok(await p.run("(()=>{const t=(s)=>document.querySelector(s).getBoundingClientRect().top;return t('.where')<t('#msg')})()"), "where to look comes before what to send");
      await p.press("מצאתי אחד, לכתוב רק לו"); await arrive("ההודעה מוכנה"); assert.equal(await p.run("!!document.querySelector('.where')"), false); assert.ok(await p.run("!!document.querySelector('#m-person')")); assert.equal(calls(), before);
      await p.run("history.back()"); await start(); await tell(story("36_no_way")); await arrive("הבנו נכון"); assert.match(await p.run("document.querySelector('#o-stand').closest('label').innerText"), /אין לי דרך להגיע אליהם[^]*נתחיל ממי שכבר עזרתם לו/, "one was already helped, and the page says that it starts there");
      await p.press("כן, הלאה"); await arrive("ההודעה מוכנה"); assert.equal(await p.run("!!document.querySelector('.where')"), false, "no search before the person who is already near"); assert.match(await p.text(), /למי: מישהו שכבר עזרתם לו/); assert.match(await p.value("msg"), /מה זה שינה אצלך מאז, אם בכלל\?[^]*להכיר לי\?$/); assert.ok(await p.run("document.documentElement.scrollWidth<=innerWidth"));
      assert.ok(await p.run("(()=>{const b=[...document.querySelectorAll('#view .act .go')].find(e=>e.checkVisibility()),l=[...document.querySelectorAll('#view .act button')].find(e=>e.textContent.startsWith('לא מתאים לכתוב לו'));return !!b&&!!l&&(b.compareDocumentPosition(l)&4)>0&&l.offsetHeight>=40})()"), "the way out comes after the button that sends, and is large enough to press");
      await p.press("לא מתאים לכתוב לו. לראות איפה לחפש"); await arrive("איפה שואלים"); assert.equal(await p.run("document.querySelectorAll('.where a').length"), 2, "beekeepers are not a place on the map"); assert.match(await p.value("msg"), /^היי,\nשאלה לכוורנים/); await p.press("מישהו יכול לחבר"); await arrive("ההודעה מוכנה"); assert.match(await p.value("msg"), /להכיר לי\?$/);
      await toMessage("26_example", "know"); await arrive("ההודעה מוכנה"); await p.press("או להעתיק"); await p.press("מה ענו לכם?"); await arrive("מה ענו"); await p.pick("news", "notsent"); await p.press("מה עכשיו"); await arrive("מה עצר"); await p.press("אין לי למי לשלוח"); await arrive("איפה שואלים"); assert.ok(await p.run("document.querySelectorAll('.where a').length>=2"), "the same help for whoever found out only when it was time to send");
    });
    await t.test("one thing leads each screen: the message on its own, the choice on the way to it", async () => {
      await p.size(390, 844); const top = (sel) => p.run(`Math.round(document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect().top+scrollY)`), shown = (sel) => p.run(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.checkVisibility()).length`);
      const leads = async (where, main) => { const r = await p.run("(()=>{const size=e=>parseFloat(getComputedStyle(e).fontSize),m=document.querySelector('#msg');return {sheet:getComputedStyle(m.closest('.bub')).boxShadow!=='none',larger:[...document.querySelectorAll('#view label,#view .hint,#view input,#view dd')].filter(e=>e.checkVisibility()&&size(e)>=size(m)).map(e=>e.id||e.textContent),main:[...document.querySelectorAll('#view .act button')].filter(b=>b.checkVisibility()&&getComputedStyle(b).backgroundColor!=='rgba(0, 0, 0, 0)').map(b=>b.textContent)}})()"); assert.deepEqual(r, { sheet: true, larger: [], main }, where); };
      await toMessage(); await arrive("ההודעה מוכנה"); assert.ok(await top("#msg") <= 440, "the message starts in the upper half"); assert.ok(await p.run("(()=>{const r=[...document.querySelectorAll('#view .act .go')][0].getBoundingClientRect();return r.bottom+scrollY})()") <= 844, "and can be sent without scrolling"); await leads("message", ["לשלוח בוואטסאפ"]);
      await toMessage("04_restaurant", "asked"); await arrive("הצעה אחת"); assert.ok(await top("#msg") <= 640, "with a price it still starts on the first screen"); assert.equal(await shown("#p-ready"), 0, "what is already filled in waits below"); await leads("offer, before the time and the price", []); await p.type("p-until", "יום חמישי"); await p.type("p-price", "600"); await leads("offer", ["לשלוח בוואטסאפ"]);
      await p.run("document.querySelector('#p-again').closest('label').click()"); assert.equal(await p.run("getComputedStyle(document.querySelector('#p-again').closest('label')).backgroundColor"), "rgba(0, 0, 0, 0)", "a small choice does not become a panel");
      await p.press("לשנות עוד פרטים"); await p.type("p-ready", ""); await p.press("לשנות עוד פרטים"); assert.equal(await shown("#p-ready"), 0); await p.press("לשלוח בוואטסאפ"); assert.equal(await shown("#p-ready"), 1, "a missing part opens by itself"); assert.match(await p.text(), /כתבו מה יהיה מוכן/);
      await p.press("למי"); await arrive("מתאים לכם לעבוד"); assert.equal(await shown("#buyers .maybe"), 1, "once one is chosen the others keep only their name"); await p.size(390);
    });
    await t.test("every screen keeps the same layers", async () => {
      // One button that goes on, always in the window. Teal is only what can be pressed. And little to read before pressing.
      await p.size(390, 844); const look = `(()=>{const seen=e=>e.checkVisibility(),go=[...document.querySelectorAll("main .go")].filter(seen),r=go[0]?.getBoundingClientRect();let words=0;
        const own=e=>[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()),link=document.createElement("a");link.href="/";link.className="plain";link.textContent="x";document.querySelector("main").append(link);const teal=getComputedStyle(link).color;link.remove();
        for(const e of document.querySelectorAll("main *"))if(seen(e)&&own(e)&&!e.closest(".sr,option")&&go[0]&&(go[0].compareDocumentPosition(e)&2))words+=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.data).join(" ").split(/\\s+/).filter(Boolean).length;
        return {next:go.length,inWindow:!!r&&r.top>=0&&r.bottom<=innerHeight+0.5,teal:[...document.querySelectorAll("main *")].filter(e=>seen(e)&&own(e)&&getComputedStyle(e).color===teal&&!e.closest("a,button,summary,label.pen")).map(e=>e.textContent),words}})()`;
      const layers = async (where, most) => { await p.until("(()=>{const r=[...document.querySelectorAll('main .go')].find(b=>b.checkVisibility())?.getBoundingClientRect();return !!r&&r.top>=0&&r.bottom<=innerHeight+0.5})()", "the main button in the window: " + where); const { words, ...rest } = await p.run(look); assert.deepEqual(rest, { next: 1, inWindow: true, teal: [] }, where); assert.ok(words > 5 && words <= most, where + ": " + words + " words before the button, at most " + most); };
      const leads = () => p.run("[...document.querySelectorAll('#view .go')].filter(b=>b.checkVisibility()).map(b=>b.textContent)");
      await start(); await layers("story", 45); await tell(story("26_example")); await arrive("הבנו נכון"); await layers("offer", 45); await p.press("כן, הלאה"); await arrive("מתאים לכם לעבוד"); await layers("who", 55);
      await toLink(); await layers("link", 45); await p.pick("link", "know"); await p.press("לכתוב את ההודעה"); await arrive("ההודעה מוכנה"); await layers("message", 20); assert.deepEqual(await leads(), ["לשלוח בוואטסאפ"]);
      await p.press("או להעתיק"); await p.until("[...document.querySelectorAll('#view .go')].some(b=>b.checkVisibility()&&b.textContent==='מה ענו לכם?')", "the next step"); await layers("sent", 30); assert.deepEqual(await leads(), ["מה ענו לכם?"], "once it went out, the next step is what stands out"); await p.press("מה ענו לכם?"); await arrive("מה ענו"); await layers("news", 50);
      await p.pick("news", "story"); await p.press("מה עכשיו"); await arrive("רוצים הצעה"); await layers("result", 50); assert.deepEqual(await leads(), ["להעתיק את השאלה"]); await p.press("להעתיק את השאלה"); await layers("result, copied", 50); assert.deepEqual(await leads(), ["אמרו כן? לכתוב הצעה עם מחיר"]);
      await p.press("אמרו כן? לכתוב הצעה עם מחיר"); await arrive("הצעה אחת"); await layers("price", 35);
      await start(); await tell(story("08_projects_vary")); await arrive("ממה להתחיל"); await layers("options", 56); await p.pick("options", "o1"); await layers("options, one chosen", 45);
    });
    await t.test("the button that goes on is full only when there is where to go, and until then the empty field stands out", async () => {
      const is = async (full, at, where) => assert.deepEqual(await waits(), { buttons: 1, full, at }, where);
      await p.size(390, 844); await start(); await is(false, "story-text", "nothing written"); await p.type("story-text", "קצר"); await is(false, "story-text", "too short");
      await p.press("לקבל הצעה והודעה"); assert.match(await p.text(), /משפט אחד לפחות/, "pressed too early it says what is missing"); await p.type("story-text", story("04_restaurant")); await is(true, "", "a story");
      site.state.delay = 500; await p.press("לקבל הצעה והודעה"); await is(false, "", "while it is read"); await arrive("הבנו נכון"); site.state.delay = 0; await is(true, "", "an offer"); await p.press("כן, הלאה"); await arrive("מתאים לכם לעבוד");
      await is(false, "", "nobody chosen"); await p.pick("buyers", "own"); await is(false, "w-own", "somebody else, not said who"); await p.type("w-own", "בעלי מאפיות"); await is(true, "", "said who"); await p.pick("buyers", "b0"); await p.press("הלאה"); await arrive("אפשר לכתוב לו");
      await is(false, "", "no answer yet"); await p.pick("link", "asked"); await is(true, "", "an answer"); await p.press("לכתוב את ההודעה"); await arrive("הצעה אחת"); await is(false, "p-until", "a price without a time"); await p.type("p-until", "יום חמישי"); await is(false, "p-price", "a time without a price"); await p.type("p-price", "600"); await is(true, "", "both");
      await p.press("או להעתיק"); await p.press("מה ענו לכם?"); await arrive("מה ענו"); await is(false, "", "no news yet"); await p.pick("news", "dear"); await is(true, "", "news");
      await toMessage(); await arrive("ההודעה מוכנה"); await is(true, "", "a message goes out also without a name");
      await start(); await tell(story("08_projects_vary")); await arrive("ממה להתחיל"); await is(false, "", "several, none chosen"); await p.pick("options", "o1"); await is(true, "", "one of several"); await p.pick("options", "own"); await is(false, "o-gives", "something else, still empty");
      await start(); await tell(story("09_course_only")); await holds("#ask"); await is(false, "ask-text", "a question"); await p.type("ask-text", "סידרתי לחבר טבלה"); await is(true, "", "answered");
    });
    await t.test("yes and not quite are equally easy to press, and stand where the waiting button stood", async () => {
      const boxes = () => p.run("[...document.querySelectorAll('#view .act.main > *')].filter(x=>x.checkVisibility()).map(x=>{const r=x.getBoundingClientRect();return [Math.round(r.top+scrollY),Math.round(r.left),Math.round(r.width),Math.round(r.height)]})");
      for (const w of [320, 390, 820, 1280]) {
        await p.size(w, 844); await start(); site.state.delay = 400; await tell(story("04_restaurant")); const wait = await boxes(); await arrive("הבנו נכון"); site.state.delay = 0; const [yes, no] = await boxes();
        assert.equal(yes[0], no[0], w + ": one row"); assert.equal(yes[2], no[2], w + ": one width"); assert.equal(yes[3], no[3], w + ": one height"); assert.ok(yes[1] > no[1], w + ": yes is read first"); assert.deepEqual(wait[0], yes, w + ": nothing moved under the finger");
      }
      await p.size(390);
    });
    await t.test("every shape is drawn whole, inside the thing it belongs to", async () => {
      const look = "[...document.querySelectorAll('main .shape')].filter(x=>x.checkVisibility()).map(x=>{const r=x.getBoundingClientRect(),o=x.parentElement.getBoundingClientRect(),c=getComputedStyle(x);return {name:x.getAttribute('class').split('is-')[1],ok:r.width>=18&&r.height>=18&&r.left>=o.left-0.5&&r.right<=o.right+0.5&&r.top>=o.top-0.5&&r.bottom<=o.bottom+0.5&&c.position==='static'&&(c.fill!=='none'||c.stroke!=='none')}})";
      const whole = async (names, where) => { const r = await p.run(look); assert.deepEqual(r.map((x) => x.name), names, where); assert.ok(r.every((x) => x.ok), where + ": " + JSON.stringify(r)); };
      for (const w of [320, 390, 1280]) {
        await p.size(w, 844); await start(); await tell(story("04_restaurant")); await arrive("הבנו נכון"); await whole(["down", "yes", "pen"], "offer at " + w); await p.press("כן, הלאה"); await toLink(); await p.pick("link", "know"); await p.press("לכתוב את ההודעה"); await arrive("ההודעה מוכנה"); await whole(["person", "pen", "send"], "message at " + w);
        await toMessage("26_example", "group"); await arrive("השאלה מוכנה"); await whole(["group", "pen"], "group at " + w);
      }
      await p.size(390);
    });
    await t.test("the message is a chat that is ready to go: who it is for at its head, and the headline knows when it went out", async () => {
      await toMessage(); await arrive("ההודעה מוכנה"); const at = await p.run("(()=>{const r=(s)=>document.querySelector(s).getBoundingClientRect(),c=r('#view .chat'),n=r('#m-person'),m=r('#msg');return {inside:n.top>=c.top&&m.bottom<=c.bottom&&n.right<=c.right&&m.left>=c.left,above:n.bottom<=m.top}})()"); assert.deepEqual(at, { inside: true, above: true });
      assert.equal(await p.run("document.querySelector('#m-person').placeholder"), "שם, אם רוצים"); assert.match(await p.run("document.querySelector('#m-person').labels[0].textContent"), /איך קוראים למי שתכתבו לו/); assert.match(await p.run("document.querySelector('#msg').labels[0].textContent"), /שנו מה שלא נשמע כמוכם/);
      await p.run("document.querySelector('label.pen').click()"); assert.equal(await p.run("document.activeElement.id"), "msg", "the pen opens the words");
      await p.press("או להעתיק"); await arrive("ההודעה שלכם"); assert.doesNotMatch(await p.title(), /לשלוח/, "what went out is not asked about again"); await toMessage("26_example", "group"); await p.press("להעתיק את ההודעה"); await arrive("השאלה שלכם");
      await toMessage("04_restaurant", "asked"); await p.type("p-until", "יום חמישי"); await p.type("p-price", "600"); await p.press("או להעתיק"); await arrive("ההצעה שלכם");
    });
    await t.test("every answer that can come back has a next step", async () => {
      await toMessage(); await arrive("ההודעה מוכנה"); await p.press("או להעתיק"); await p.press("מה ענו לכם?"); await arrive("מה ענו");
      await p.press("מה עכשיו"); assert.match(await p.text(), /סמנו תשובה אחת/);
      for (const [answer, title] of [["story", "רוצים הצעה"], ["price", "עם מחיר"], ["praise", "עוד שאלה"], ["notus", "עוד אדם אחד"], ["silence", "בינתיים"], ["notsent", "מה עצר"], ["stop", "גם זו החלטה"]]) {
        await p.pick("news", answer); await p.press("מה עכשיו"); await arrive(title); assert.ok(await p.run("document.querySelectorAll('#view .act button').length") >= 1, answer); await p.run("history.back()"); await arrive("מה ענו");
      }
      await p.pick("news", "story"); await p.press("מה עכשיו"); await arrive("רוצים הצעה"); await p.press("אמרו כן? לכתוב הצעה עם מחיר"); await arrive("הצעה אחת");
    });
    await t.test("after a price the answers are about the price, and a yes ends in one line to send", async () => {
      await toMessage("04_restaurant", "asked"); await arrive("הצעה אחת"); await p.type("p-until", "יום חמישי"); await p.type("p-price", "600"); await p.press("או להעתיק"); await p.press("מה ענו לכם?"); await arrive("מה ענו");
      assert.equal(await p.run("document.querySelector('input[name=news][value=price]')"), null);
      for (const [answer, title] of [["yes", "סיכמתם"], ["change", "שלחו שוב"], ["dear", "הכי דחוף"], ["no", "לא התאים"], ["silence", "חכו יומיים"], ["stop", "גם זו החלטה"]]) {
        await p.pick("news", answer); await p.press("מה עכשיו"); await arrive(title); assert.ok(await p.run("document.querySelectorAll('#view .act button').length") >= 1, answer);
        if (answer === "yes") assert.match(await p.text(), /סיכמנו: .*עד יום חמישי, במחיר 600/); await p.run("history.back()"); await arrive("מה ענו");
      }
    });
    await t.test("on a short phone, a mistake is explained where it is and the second question comes into sight", async () => {
      await p.size(390, 664); const inSight = (sel) => p.until(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()`, sel).then(() => true);
      await toMessage("04_restaurant", "asked"); await arrive("הצעה אחת"); await p.size(390, 540); await p.press("לשלוח בוואטסאפ"); await p.until("document.querySelector('#msg-error').getBoundingClientRect().bottom<=document.querySelector('#view .act.main').getBoundingClientRect().top", "the button at the bottom does not cover the explanation"); assert.ok(await inSight("#msg-error")); assert.ok(await inSight("#p-until")); await p.size(390, 664);
      const red = await p.run("getComputedStyle(document.querySelector('#p-until')).borderTopColor"); assert.notEqual(red, await p.run("getComputedStyle(document.querySelector('#p-price')).borderTopColor"));
      await start(); await tell(story("04_restaurant")); await arrive("הבנו נכון"); await p.press("כן, הלאה"); await toLink(); assert.ok(await inSight("#link .row")); await p.size(390);
    });
    await t.test("a job seeker is never asked for a price", async () => {
      await toMessage("17_job_seeker"); await arrive("ההודעה מוכנה"); await p.press("למי"); await toLink(); assert.equal(await p.run("document.querySelector('input[name=link][value=asked]')"), null);
    });
    await t.test("links of the earlier version still open: its flags go to it", async () => {
      await p.run("window.__old=1"); await p.send("Page.navigate", { url: site.url + "?ux=1" }); await p.until("location.pathname==='/classic.html'&&location.search==='?ux=1'&&document.readyState==='complete'");
    });
    await t.test("the whole road with the keyboard only", async () => {
      await start(); await p.run("document.querySelector('#story-text').focus()"); await p.send("Input.insertText", { text: story("04_restaurant") });
      const tabTo = async (check) => { for (let i = 0; i < 25; i++) { await p.key("Tab", "Tab", 9); if (await p.run(check)) return; } throw Error("not reached by Tab: " + check); };
      await tabTo("document.activeElement.id==='story-go'"); await p.key("Enter", "Enter", 13); await arrive("הבנו נכון"); assert.equal(await p.run("document.activeElement.id"), "view-h");
      await tabTo("document.activeElement.textContent==='כן, הלאה'"); await p.key("Enter", "Enter", 13); await arrive("מתאים לכם לעבוד");
      await tabTo("document.activeElement.name==='buyers'"); await p.key(" ", "Space", 32); await tabTo("document.activeElement.textContent==='הלאה'"); await p.key("Enter", "Enter", 13); await arrive("אפשר לכתוב לו"); await tabTo("document.activeElement.name==='link'"); await p.key(" ", "Space", 32);
      await tabTo("document.activeElement.textContent==='לכתוב את ההודעה'"); await p.key("Enter", "Enter", 13); await arrive("ההודעה מוכנה");
      const ring = await p.run("(()=>{document.querySelector('#m-person').focus();return getComputedStyle(document.activeElement).outlineStyle})()"); assert.equal(ring, "solid");
    });
    await t.test("no screen is wider than the window, no press target is small, and every field has a name", async () => {
      const look = `(()=>{const seen=[...document.querySelectorAll("a,button,input,textarea,summary")].filter(e=>e.checkVisibility()&&!e.matches(".skip-link"));
        return {wide:document.documentElement.scrollWidth-document.documentElement.clientWidth,cut:[...document.querySelectorAll("main *,nav *")].filter(e=>e.checkVisibility()&&(e.getBoundingClientRect().left<-0.5||e.getBoundingClientRect().right>innerWidth+0.5)).map(e=>e.className||e.tagName).slice(0,3),
        small:seen.filter(e=>!e.matches("p a")&&(e.closest("label.row")||e).getBoundingClientRect().height<44).map(e=>e.textContent||e.id),nameless:seen.filter(e=>e.matches("input,textarea")&&!e.labels?.length&&!e.getAttribute("aria-label")).map(e=>e.id),
        labels:[...document.querySelectorAll("#steps button")].filter(b=>b.scrollWidth>b.clientWidth+1).length}})()`;
      for (const width of [320, 360, 375, 390, 430, 768, 1000, 1280, 1440, 1920]) {
        await p.size(width); const check = async (where) => { const r = await p.run(look); assert.deepEqual(r, { wide: 0, cut: [], small: [], nameless: [], labels: 0 }, where + " at " + width); };
        await start(); await check("story"); await tell(story("08_projects_vary")); await arrive("ממה להתחיל"); await p.pick("options", "o1"); await check("offer"); await p.press("לתקן"); await check("offer, while correcting"); assert.ok(await p.run("document.querySelector('#o-skill').scrollHeight<=document.querySelector('#o-skill').clientHeight+2"), "what is corrected is visible in full at " + width); await p.press("לשמור"); await p.press("הלאה"); await arrive("מתאים לכם לעבוד"); await p.pick("buyers", "b0"); await check("who"); await toLink(); await p.pick("link", "asked"); await check("link");
        await p.press("לכתוב את ההודעה"); await arrive("הצעה אחת"); await p.press("לא עכשיו? לקבוע ביומן מתי"); await check("message"); await p.run(WIDER); await check("message, with date fields drawn wide"); assert.ok(await p.run("document.querySelector('#msg').scrollHeight<=document.querySelector('#msg').clientHeight+2"), "the whole message is visible at " + width);
        await p.press("כבר ענו לי"); await arrive("מה ענו"); await check("news"); await p.pick("news", "dear"); await p.press("מה עכשיו"); await arrive("הכי דחוף"); await check("result");
      }
    });
    assert.deepEqual(p.problems, [], "no script error and nothing blocked by the security policy");
  } finally { await p.close(); site.server.close(); }
});
