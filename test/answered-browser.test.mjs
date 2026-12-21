// What a person sees when Claude answers without a direction: something is missing, or they said they are not looking for one.
// /api/value is replaced in the page by a fixed reply, so nothing is sent and no model runs here. Texts are synthetic.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { chrome, openBrowser } from "./_browser.mjs";

const SHOTS = process.env.ANSWERED_SHOTS || "";
const LEAVE = { text: "לשכנה שלי קשה לקרוא את המכתבים מקופת חולים, אז עשיתי לה דף אחד גדול בצבעים. לא מחפשת מזה כלום.", reason: "כתבתם שעשיתם את הדף לשכנה ושאתם לא מחפשים מזה כלום, וזה בסדר גמור להשאיר את זה כך." };
const MISSING = { text: "עשיתי קורס בניית סוכנים ואני רוצה לעזור לעסקים לחסוך זמן.", reason: "כדי להציע כיוון, ספרו על מקרה אחד מהעבודה שלכם, בכל תחום: מה עשיתם, בשביל מי, ומה קרה אחריו." };
const ASKS = /איזו פעולה כבר עשיתם|שאלה אחת כדי לדייק|בחרו פעולה שביצעתם|נבקש דיוק אחד|נדרש דיוק נוסף|עדיין לא זיהינו/;

test("an answer without a direction is followed by a choice, never by a demand to go on", { skip: !chrome && !process.env.COMPASS_REQUIRE_BROWSER, timeout: 240000 }, async () => {
  assert.ok(chrome, "no Chrome found");
  const b = await openBrowser();
  const js = JSON.stringify;
  try {
    await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(()=>{const real=window.fetch.bind(window);window.fetch=(u,o)=>String(u).includes("/api/value")?Promise.resolve(new Response(JSON.stringify({route:"clarify",items:[],reason:window.__reason}),{status:200,headers:{"content-type":"application/json"}})):real(u,o)})()` });
    const click = async (label) => { for (let i = 0; i < 60; i++) { if (await b.evaluate(`(()=>{const x=[...document.querySelectorAll("#panel button")].find(x=>x.textContent.trim()===${js(label)}&&x.offsetParent);if(!x||x.disabled)return false;x.click();return true})()`)) { await delay(250); return; } await delay(100); } throw Error("no button " + label); };
    const panel = () => b.evaluate('document.querySelector("#panel").innerText');
    const title = () => b.evaluate('document.querySelector("#panel h2")?.textContent||""');
    const wide = () => b.evaluate("document.documentElement.scrollWidth>innerWidth+1");
    const shot = async (name) => { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); const { data } = await b.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true }); writeFileSync(`${SHOTS}/${name}.png`, Buffer.from(data, "base64")); };
    const reach = async (query, c, width) => {
      await b.open(query, { width, height: 820 });
      await b.evaluate(`window.__reason=${js(c.reason)};document.querySelector("#route-discover")?.click()`); await delay(250);
      await b.evaluate(`(()=>{const e=document.getElementById("input");e.value=${js(c.text)};e.dispatchEvent(new Event("input",{bubbles:true}))})()`);
      await click(query.includes("ux=1") ? "לנתח עם Claude" : "לבדוק את הערך שכבר יצרתי בעזרת Claude");
      await click("אישור ושליחה ל-Claude");
      for (let i = 0; i < 60 && (await title()) !== "מה תרצו לעשות עכשיו?"; i++) await delay(100);
    };
    for (const query of ["model=1", "ux=1&model=1&transition=1"]) for (const width of [390, 1280]) {
      const at = `${query} ${width}`, short = `${query.includes("ux=1") ? "ux" : "plain"}-${width}`;
      await reach(query, LEAVE, width);
      const seen = await panel();
      assert.equal(await title(), "מה תרצו לעשות עכשיו?", at);
      assert.ok(seen.includes(LEAVE.reason), at); assert.doesNotMatch(seen, ASKS, at); assert.equal(await wide(), false, at);
      await shot(`answered-${short}`);
      await click("לעצור כאן");
      assert.equal(await title(), "אפשר לעצור כאן", at); assert.doesNotMatch(await panel(), ASKS, at); assert.equal(await wide(), false, at);
      await shot(`stopped-${short}`);
      await click("לחזור לעריכת התיאור");
      assert.equal(await b.evaluate('document.getElementById("input")?.value'), LEAVE.text, "the text is still there to edit");
      await reach(query, MISSING, width);
      assert.ok((await panel()).includes(MISSING.reason), at);
      await click("לתאר מקרה אחד");
      assert.ok(await b.evaluate('Boolean(document.getElementById("case-before"))'), "the case questions open: " + at);
    }
    // Without the model nothing changes: the local rules still ask their question.
    await b.open("", { width: 390 });
    await b.evaluate(`document.querySelector("#route-discover")?.click()`); await delay(250);
    await b.evaluate(`(()=>{const e=document.getElementById("input");e.value=${js(MISSING.text)};e.dispatchEvent(new Event("input",{bubbles:true}));})()`);
    const start = await b.evaluate('[...document.querySelectorAll("#panel button")].map(x=>x.textContent.trim())');
    await b.evaluate(`document.querySelector("#panel button.primary").click()`); await delay(400);
    assert.equal(await title(), "איזו פעולה כבר עשיתם בעצמכם?", start.join(" | "));
    assert.doesNotMatch(await panel(), /לעצור כאן/);
    assert.equal(b.consoleErrors.length, 0, b.consoleErrors.join("\n"));
  } finally { await b.close(); }
});
