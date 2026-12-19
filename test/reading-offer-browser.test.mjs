// The offer to let Claude read one answer, where the local rules could not (field test, 16.12).
// /api/read is replaced in the page by a fixed reply, so nothing is sent and no model runs here.
// All texts are synthetic. Whether Claude reads well is measured in docs/release-readiness/reading-run.json, not here.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { READ_MAX_CHARS } from "../api/_lib/reader.js";
import { chrome, openBrowser } from "./_browser.mjs";

const SHOTS = process.env.READING_OFFER_SHOTS || "";
const options = { skip: !chrome && !process.env.COMPASS_REQUIRE_BROWSER, timeout: 240000 };

// The shape that broke in the field: one English paragraph with three offers, asked "what will the customer receive?"
const THREE = ["turn messy spreadsheets into one clear weekly report for shop owners", "set up a simple booking page for a clinic that has none", "run the project and keep the client updated"];
const MULTI = `I can ${THREE[0]}. Or I can ${THREE[1]}. I can also ${THREE[2]}`;
const ENTRY = { deliverable: MULTI, pain: "Owners lose an hour every week merging files by hand", buyer: "owners of small shops" };
const several = (field, quotes) => ({ status: "several", pieces: quotes.map((quote) => ({ field, quote })) });

const SEND = "לשלוח את התשובה ל-Claude";
const DECLINE = "להמשיך בלי לשלוח";

async function withPage(run) {
  assert.ok(chrome, "no Chrome found");
  const b = await openBrowser();
  const js = JSON.stringify;
  const t = {
    b,
    async open(width, query = "model=1") {
      await b.open(query, { width, height: 820 });
      await b.evaluate(`(()=>{window.__sent=[];window.__reply=null;window.fetch=(url,o={})=>{window.__sent.push({url:String(url),method:o.method,body:o.body});const r=window.__reply;
        if(r==="hang")return new Promise((_,no)=>o.signal.addEventListener("abort",()=>{window.__aborted=true;no(new Error("aborted"))}));
        if(r==="down")return Promise.reject(new Error("offline"));
        if(r&&r.http)return Promise.resolve(new Response("{}",{status:r.http}));
        return Promise.resolve(new Response(JSON.stringify(r),{status:200,headers:{"content-type":"application/json"}}))}})()`);
    },
    reply: (value) => b.evaluate(`window.__reply=${js(value)};0`),
    sent: () => b.evaluate("window.__sent"),
    async click(label) {
      for (let i = 0; i < 60; i++) {
        if (await b.evaluate(`(()=>{const x=[...document.querySelectorAll("#panel button,#intro button")].find(x=>x.textContent.trim()===${js(label)}&&x.offsetParent);if(!x||x.disabled)return false;x.click();return true})()`)) { await delay(250); return; }
        await delay(100);
      }
      throw Error("no enabled button: " + label);
    },
    async pointer(label) {
      const at = await b.evaluate(`(()=>{const x=[...document.querySelectorAll("#panel button")].find(x=>x.textContent.trim()===${js(label)});x.scrollIntoView({block:"center",behavior:"instant"});const r=x.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
      await b.mouse("mouseMoved", at.x, at.y); await b.mouse("mousePressed", at.x, at.y); await b.mouse("mouseReleased", at.x, at.y);
      await delay(300);
    },
    async fill(id, value) {
      for (let i = 0; i < 60; i++) {
        if (await b.evaluate(`(()=>{const e=document.getElementById(${js(id)});if(!e)return false;e.value=${js(value)};e.dispatchEvent(new Event("input",{bubbles:true}));return true})()`)) return;
        await delay(100);
      }
      throw Error("no field " + id);
    },
    value: (id) => b.evaluate(`document.getElementById(${js(id)})?.value`),
    offer: () => b.evaluate(`document.querySelector(".reading-offer")?.textContent||""`),
    buttons: () => b.evaluate(`[...document.querySelectorAll(".reading-offer button")].map(x=>x.textContent)`),
    nextStep: () => b.evaluate(`(()=>{const h=[...document.querySelectorAll("#panel h3")].find(x=>x.textContent.trim()==="הצעד הבא שלכם");return h?.nextElementSibling?.textContent||""})()`),
    title: () => b.evaluate(`document.querySelector("#panel h2")?.textContent||""`),
    async direction(entry) {
      await b.evaluate('document.querySelector("#route-existing").click()');
      await delay(300);
      await t.fill("j-deliverable", entry.deliverable);
      await t.fill("j-pain", entry.pain);
      await t.fill("j-buyer", entry.buyer);
      await t.click("זה כיוון שאני רוצה לבדוק");
    },
    async smallPart(entry = ENTRY) { await t.direction(entry); await t.click("אני רוצה קודם לנסות להכין דוגמה"); },
    async theCase(c) {
      await b.evaluate('document.querySelector("#route-discover").click()');
      await t.click("קשה להיזכר? תארו מקרה אחד");
      await t.fill("case-before", c.before); await t.fill("case-action", c.action); await t.fill("case-after", c.after);
      await t.click("לראות את מבנה הניסיון שלי");
    },
    async sound(where) {
      const seen = await b.evaluate(`(()=>{const box=document.querySelector(".reading-offer");const r=box?.getBoundingClientRect();
        const wrong=box?[...box.querySelectorAll("button,.quote")].filter(e=>e.offsetParent&&/[A-Za-z]{3}/.test(e.textContent)&&!/[א-ת]/.test(e.textContent)&&getComputedStyle(e).direction!=="ltr").map(e=>e.textContent.slice(0,40)):[];
        const low=box?[...box.querySelectorAll("button,summary")].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43.5).map(e=>e.tagName+" "+Math.round(e.getBoundingClientRect().height)+" "+e.textContent.slice(0,30)):[];
        const rgb=c=>(c.match(/[\\d.]+/g)||[]).map(Number);const lum=([r,g,b])=>{const l=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*l(r)+.7152*l(g)+.0722*l(b)};
        const ground=e=>{for(;e;e=e.parentElement){const c=rgb(getComputedStyle(e).backgroundColor);if(c.length===3||c[3]===1)return c}return [255,255,255]};
        const faint=box?[...box.querySelectorAll("p,button,summary,strong")].filter(e=>e.offsetParent&&e.textContent.trim()).map(e=>{const [a,b]=[lum(rgb(getComputedStyle(e).color)),lum(ground(e))];return [Math.round((Math.max(a,b)+.05)/(Math.min(a,b)+.05)*10)/10,e.textContent.slice(0,30)]}).filter(([ratio])=>ratio<4.5):[];
        return {faint,wide:document.documentElement.scrollWidth>innerWidth+1,out:!!r&&(r.left<-1||r.right>innerWidth+1),wrong,low}})()`);
      assert.equal(seen.wide, false, "horizontal overflow: " + where);
      assert.equal(seen.out, false, "the offer runs out of the screen: " + where);
      assert.deepEqual(seen.wrong, [], "English laid out right-to-left: " + where);
      assert.deepEqual(seen.faint, [], "contrast under 4.5: " + where);
      assert.deepEqual(seen.low, [], "a target lower than 44px: " + where);
      assert.deepEqual(b.consoleErrors, [], "console error: " + where);
    },
    async shot(name) {
      if (!SHOTS) return;
      mkdirSync(SHOTS, { recursive: true });
      const clip = await b.evaluate(`(()=>{const box=document.querySelector(".reading-offer")||document.querySelector(".next-focus");const from=(box.closest(".next-focus")||box.previousElementSibling||box).getBoundingClientRect();const to=box.getBoundingClientRect();return {x:0,y:Math.max(0,from.top+scrollY-90),width:innerWidth,height:to.bottom-from.top+130,scale:1}})()`);
      const { data } = await b.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip });
      writeFileSync(`${SHOTS}/${name}.png`, Buffer.from(data, "base64"));
    },
  };
  try { await run(t); } finally { await b.close(); }
}

test("three offers in English: nothing is sent before the click, and the part that comes back is the visitor's choice and words", options, () => withPage(async (t) => {
  for (const width of [320, 390, 1280]) {
    await t.open(width);
    await t.smallPart();
    const before = await t.nextStep();
    assert.match(before, /בחרו אחד מהם/, "the local rule still answers first");
    assert.match(await t.offer(), /לא הצלחנו לקרוא את זה מקומית\. לשלוח ל-Claude\?/);
    assert.deepEqual(await t.sent(), [], "something left the browser before the click @" + width);
    await t.sound("offer @" + width);
    await t.shot(`offer-${width}`);

    await t.reply(several("deliverable", THREE));
    await t.pointer(SEND);
    const sent = await t.sent();
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, "/api/read");
    assert.deepEqual(JSON.parse(sent[0].body), { question: "deliverable", text: MULTI, consent: true }, "only this one answer is sent");
    assert.deepEqual(await t.buttons(), [...THREE, "להשאיר כמו שכתבתי"]);
    assert.equal(await t.b.evaluate(`document.activeElement?.className`), "reading-message", "the focus is on the result");
    assert.equal(await t.b.evaluate(`(()=>{const r=document.querySelector(".reading-message").getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()`), true, "the result is off the screen after a click @" + width);
    await t.sound("choices @" + width);
    await t.shot(`choices-${width}`);

    await t.click(THREE[1]);
    const after = await t.nextStep();
    assert.ok(after.includes(THREE[1]), "the chosen part is not the small part: " + after);
    assert.ok(!after.includes(THREE[0]) && !after.includes(THREE[2]), "more than the chosen part came back: " + after);
    assert.equal(await t.offer(), "", "asked again after it was settled");
    await t.sound("chosen @" + width);
    await t.shot(`chosen-${width}`);

    await t.click("לערוך את הכיוון");
    assert.equal(await t.value("j-deliverable"), MULTI, "what the visitor wrote was changed");
    assert.equal((await t.sent()).length, 1);
  }
}));

test("the local path is the same without the offer, after a refusal, and when the reading fails", options, () => withPage(async (t) => {
  await t.open(390, "");
  await t.smallPart();
  const local = await t.nextStep();
  assert.equal(await t.offer(), "", "offered on the public path, where the model is off");

  await t.open(390);
  await t.smallPart();
  await t.click(DECLINE);
  assert.equal(await t.offer(), "");
  assert.equal(await t.nextStep(), local);
  await t.click("חזרה לשלב הקודם");
  await t.click("אני רוצה קודם לנסות להכין דוגמה");
  assert.equal(await t.offer(), "", "offered again after a refusal");
  assert.deepEqual(await t.sent(), []);

  for (const failure of [{ http: 502 }, { http: 429 }, "down"]) {
    await t.open(390);
    await t.smallPart();
    await t.reply(failure);
    await t.click(SEND);
    assert.match(await t.offer(), /הקריאה לא הצליחה\. אפשר להמשיך עם מה שכתבתם\./, JSON.stringify(failure));
    assert.equal(await t.nextStep(), local, JSON.stringify(failure));
    await t.sound("failure");
  }

  await t.open(390);
  await t.smallPart();
  await t.reply("hang");
  await t.click(SEND);
  assert.match(await t.offer(), /Claude קורא את התשובה/);
  await t.click("להמשיך בלי לחכות");
  assert.equal(await t.b.evaluate("window.__aborted"), true, "the request goes on after the visitor left");
  assert.equal(await t.offer(), "");
  assert.equal(await t.nextStep(), local);
}));

test("no offer where the rule read the answer, or where the text holds contact details", options, () => withPage(async (t) => {
  for (const deliverable of ["מדריך קליטה לנציגים חדשים", MULTI + ". Call me at 050-0000000"]) {
    await t.open(390);
    await t.smallPart({ ...ENTRY, deliverable });
    assert.ok(await t.nextStep());
    assert.equal(await t.offer(), "", deliverable.slice(0, 30));
  }
  await t.open(390);
  assert.equal(await t.b.evaluate(`import("./reading-offer.js").then(m=>m.OFFER_MAX_CHARS)`), READ_MAX_CHARS);
}));

test("the buyer: one audience out of two, or back to the question", options, () => withPage(async (t) => {
  const audiences = ["owners of small shops", "clinic managers who hire every month"];
  const entry = { deliverable: "מדריך קליטה לנציגים חדשים", pain: "נציגים חדשים שואלים שוב ושוב את אותן שאלות", buyer: audiences.join(" or ") };
  const reachAccess = async (width) => {
    await t.open(width);
    await t.direction(entry);
    await t.fill("j-supportEvidence", "כתבתי מדריך לצוות ובדקתי אותו עם שני נציגים");
    await t.click("כן, יש לי ניסיון רלוונטי שאוכל לספר עליו");
    for (let i = 0; i < 4 && !(await t.title()).includes("למי אפשר לפנות"); i++) await t.click(await t.b.evaluate(`document.querySelector("#panel .journey-choice button").textContent.trim()`));
    assert.match(await t.title(), /למי אפשר לפנות/);
  };
  for (const width of [320, 1280, 390]) {
    await reachAccess(width);
    await t.reply(several("buyer", audiences));
    await t.click(SEND);
    await t.sound("audiences @" + width);
    await t.shot(`buyer-${width}`);
  }
  await t.click(audiences[1]);
  const page = await t.b.evaluate(`document.querySelector("#panel").textContent`);
  assert.ok(page.includes(audiences[1]) && !page.includes(audiences[0]), "the other audience is still on the screen");

  await reachAccess(1280);
  await t.reply({ status: "none", pieces: [] });
  await t.click(SEND);
  assert.match(await t.offer(), /Claude לא מצא כאן תשובה לשאלה «למי זה עשוי להתאים\?»/);
  await t.click("לענות על השאלה");
  assert.match(await t.title(), /למי אפשר להציע את זה\?/);
}));

test("the case: an answer to another question goes back to its own field, and an offer in English is split into its parts", options, () => withPage(async (t) => {
  const after = "כתבתי מדריך קצר עם תשובות";
  for (const width of [320, 1280, 390]) {
    await t.open(width);
    await t.theCase({ before: "הצוות שאל שאלות חוזרות", action: "אספתי תשובות מהעובדים הוותיקים", after });
    await t.reply({ status: "other", pieces: [{ field: "action", quote: after }] });
    await t.click(SEND);
    await t.sound("another question @" + width);
    await t.shot(`case-${width}`);
  }
  assert.match(await t.offer(), /תשובה לשאלה «מה עשיתם בעצמכם בפועל\?», ולא לשאלה «מה קרה אחר כך\?»/);
  await t.click("לענות על השאלה");
  assert.equal(await t.b.evaluate("document.activeElement?.id"), "case-after");
  assert.equal(await t.value("case-after"), after, "the answer was erased");

  const own = "I help small clinics that lose patients between visits, with a one-page reminder sheet";
  const part = { buyer: "small clinics", before: "lose patients between visits", deliverable: "a one-page reminder sheet" };
  for (const width of [320, 1280, 390]) {
    await t.open(width);
    await t.theCase({ before: "הכלי היה כבד מדי", action: "שקלתי את הכלי ושייפתי אותו", after: "הוא היה קל יותר" });
    assert.equal(await t.offer(), "", "offered on a case the rules read");
    await t.fill("case-own", own);
    await t.click("לגבש הצעה מהניסיון הזה");
    await t.click("להגדיר תוצר לפי המקרה שלי");
    await t.reply({ status: "one", pieces: Object.entries(part).map(([field, quote]) => ({ field, quote })) });
    await t.click(SEND);
    await t.sound("the parts @" + width);
    await t.shot(`own-${width}`);
  }
  await t.click("להמשיך עם הקריאה הזו");
  assert.equal(await t.value("j-buyer"), part.buyer);
  assert.equal(await t.value("j-pain"), part.before);
  assert.equal(await t.value("j-deliverable"), part.deliverable);
  assert.equal(await t.offer(), "");

  // A deliverable that was already chosen is never filled from the own sentence (docs/design-copy-lock.json, caseOwnMeaning).
  await t.open(390);
  await t.theCase({ before: "הצוות שאל שאלות חוזרות", action: "אספתי תשובות וכתבתי מדריך", after: "השאלות פחתו" });
  await t.fill("case-own", own);
  await t.click("לגבש הצעה מהניסיון הזה");
  await t.click("זה מתאים לי, לבדוק הצעה");
  const chosen = await t.value("j-deliverable");
  assert.ok(chosen);
  await t.reply({ status: "one", pieces: Object.entries(part).map(([field, quote]) => ({ field, quote })) });
  await t.click(SEND);
  assert.ok(!(await t.offer()).includes(part.deliverable), "the screen offers a part it will not take");
  await t.click("להמשיך עם הקריאה הזו");
  assert.equal(await t.value("j-deliverable"), chosen, "the chosen form was replaced");
  assert.equal(await t.value("j-buyer"), part.buyer);
}));
