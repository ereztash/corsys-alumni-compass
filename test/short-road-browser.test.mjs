// The one short road for the field test: pain=1&fast=1&model=1, from what is stuck to a draft for one person.
// The three flags were built and tested apart; this file walks them together.
// /api/value is replaced in the page by a recorded answer, so nothing is sent and no model runs here. Texts are synthetic.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {setTimeout as delay} from "node:timers/promises";
import {chrome,openBrowser} from "./_browser.mjs";
import {COPY,draftFor,routeFor,topicFor} from "../fast-road.js";
import {COPY as PAIN,painFor} from "../pain-entry.js";

const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),"utf8"));
const answers=read("../docs/prompt-opus-5-6-2026-12-21/round-2/frozen-b2.json").B;
const texts=read("../docs/release-readiness/scenarios.json").personas;
const js=JSON.stringify,ROAD="pain=1&fast=1&model=1";
const opts={skip:!chrome&&!process.env.COMPASS_REQUIRE_BROWSER,timeout:180000};
const LEAVE={text:"לשכנה שלי קשה לקרוא את המכתבים מקופת חולים, אז עשיתי לה דף אחד גדול בצבעים. לא מחפשת מזה כלום.",reason:"כתבתם שאתם לא מחפשים מזה כלום, וזה בסדר גמור להשאיר את זה כך."};

test("a draft quotes the situation of every recorded model direction, whole, and never as the sender's own claim",()=>{
 const items=Object.values(answers).flatMap(x=>x.items||[]);
 assert.ok(items.length>=30,"recorded directions: "+items.length);
 for(const x of items)for(const id of ["need","bridge","peer"]){
  const pain=x.pain.trim().replace(/[.!?]+$/,"");
  assert.ok(draftFor(id,topicFor(x)).includes("«"+pain+"»"),id+": "+pain);
 }
});

async function walker(b){
 await b.send("Page.addScriptToEvaluateOnNewDocument",{source:`(()=>{const real=window.fetch.bind(window);window.__calls=0;window.fetch=(u,o)=>String(u).includes("/api/value")?(window.__calls++,Promise.resolve(new Response(window.__reply,{status:window.__status||200,headers:{"content-type":"application/json"}}))):real(u,o)})()`});
 const click=async label=>{for(let i=0;i<60;i++){if(await b.evaluate(`(()=>{const x=[...document.querySelectorAll("main button")].find(x=>x.textContent.trim()===${js(label)}&&x.getClientRects().length);if(!x||x.disabled)return false;x.click();return true})()`)){await delay(250);return}await delay(100)}throw Error("no button "+label)};
 const title=()=>b.evaluate('document.querySelector("#panel h2")?.textContent||""');
 const reach=async(text,reply,{status=200,width=390}={})=>{
  await b.open(ROAD,{width,height:844});
  await b.evaluate(`window.__reply=${js(js(reply))};window.__status=${status}`);
  await click(painFor("offer").label);
  await b.evaluate(`(()=>{const e=document.getElementById("input");e.value=${js(text)};e.dispatchEvent(new Event("input",{bubbles:true}))})()`);
  const hint=await b.evaluate('document.getElementById("input-hint").textContent');
  await click("לבדוק את הערך שכבר יצרתי בעזרת Claude");
  const before=await b.evaluate("window.__calls");
  await click("אישור ושליחה ל-Claude");
  await delay(250);
  return {hint,before,after:await b.evaluate("window.__calls")};
 };
 const wide=()=>b.evaluate("document.documentElement.scrollWidth>innerWidth+1");
 return {click,title,reach,wide,panel:()=>b.evaluate('document.querySelector("#panel").innerText')};
}

test("the short road: what is stuck, one case, consent, a direction, a person, a draft",opts,async()=>{
 const b=await openBrowser();
 try{
  const w=await walker(b);
  for(const width of [390,1280]){
   const s=await w.reach(texts.find(x=>x.id==="p02").text,answers.p02,{width});
   assert.equal(s.hint,PAIN.hintModel,"with the model on, the hint does not say that the text stays in the browser");
   assert.deepEqual([s.before,s.after],[0,1],"nothing is sent before the approval");
   assert.equal(await w.title(),COPY.directionsTitle);
   assert.ok((await w.panel()).includes("«"+answers.p02.items[0].span+"»"),"the person's own words are visible on the direction");
   assert.ok(!(await w.panel()).includes(PAIN.closing),"no question whose answer goes nowhere");
   await w.click(COPY.pick);
   await w.click(routeFor("need").label);
   assert.equal(await b.evaluate('document.querySelector(".fast-draft").textContent'),draftFor("need",topicFor(answers.p02.items[0])));
   assert.equal(await w.wide(),false);
  }
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

test("on the short road, an answer without a direction offers a stop, and a failed call still leaves a way on",opts,async()=>{
 const b=await openBrowser();
 try{
  const w=await walker(b);
  await w.reach(LEAVE.text,{route:"clarify",items:[],reason:LEAVE.reason});
  assert.equal(await w.title(),"מה תרצו לעשות עכשיו?");
  assert.ok((await w.panel()).includes(LEAVE.reason));
  assert.ok(!(await w.panel()).includes(COPY.ownLabel),"no demand to write again");
  await w.click("לעצור כאן");
  assert.equal(await w.title(),"אפשר לעצור כאן");
  await w.reach(texts.find(x=>x.id==="p02").text,{error:"model"},{status:502});
  assert.ok((await w.panel()).includes("Claude לא זמין כרגע"),"the person is told");
  await b.evaluate(`(()=>{const e=document.getElementById("fast-own-text")||([...document.querySelectorAll("#panel button")].find(x=>x.textContent.trim()===${js(COPY.none)}).click(),document.getElementById("fast-own-text"));e.value="איך מחזיקים עובדים חדשים אחרי החודש הראשון";e.dispatchEvent(new Event("input",{bubbles:true}))})()`);
  await w.click(COPY.ownGo);
  assert.equal(await w.title(),COPY.personTitle);
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});
