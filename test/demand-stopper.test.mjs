// The stopper question (flag stopper=1, off by default): after the demand answer, what stopped a buyer from this audience.
// What these tests protect:
//  - with the flag off nothing changes: no question, no extra step, the brief is the same text;
//  - with the flag on the question is asked once per audience, and its answer changes only the next-step text;
//  - the brief line goes before the caution, so the caution stays last.
import test from "node:test";
import assert from "node:assert/strict";
import {STOPPERS,QUESTION,BRIEF_LINE,NOTE,NOTE_MEASURED,stopperOn,stopperFor,stopperPending,chooseStopper,stopperBrief} from "../demand-stopper.js";
import {researchBrief} from "../asset-assistance.js";
import {chrome,openBrowser} from "./_browser.mjs";
import {actions} from "./_journey.mjs";

test("the flag is read from the address and is off by default",()=>{
 assert.equal(stopperOn(""),false);
 assert.equal(stopperOn("?stopper=0"),false);
 assert.equal(stopperOn("?ux=1"),false);
 assert.equal(stopperOn("?stopper=1"),true);
 assert.equal(stopperOn("?ux=1&stopper=1"),true);
});

test("seven answers, each with its own id, a label and a next step",()=>{
 assert.equal(STOPPERS.length,7);
 assert.equal(new Set(STOPPERS.map(s=>s.id)).size,7);
 assert.equal(new Set(STOPPERS.map(s=>s.label)).size,7);
 for(const s of STOPPERS){assert.ok(s.label.trim(),s.id);assert.ok(s.next.trim().length>20,s.id);}
 assert.deepEqual(STOPPERS.map(s=>s.id),["price","trust","urgency","risk","effort","self","none"]);
 assert.equal(stopperFor("nothing"),null);
});

test("asked only after a demand answer, once per audience",()=>{
 const j={demand:null,buyer:"מנהלות משאבי אנוש"};
 assert.equal(stopperPending(j,false),false,"flag off");
 assert.equal(stopperPending(j,true),false,"no demand answer yet");
 j.demand="known";
 assert.equal(stopperPending(j,false),false,"flag off after a demand answer");
 assert.equal(stopperPending(j,true),true,"asked after a demand answer");
 assert.equal(chooseStopper(j,"not-a-reason"),false);
 assert.equal(j.stopper,undefined);
 assert.equal(chooseStopper(j,"trust"),true);
 assert.deepEqual(j.stopper,{id:"trust",buyer:"מנהלות משאבי אנוש"});
 assert.equal(stopperPending(j,true),false,"answered");
 j.buyer="  מנהלות משאבי אנוש ";
 assert.equal(stopperPending(j,true),false,"the same audience with spaces");
 j.buyer="בעלי חנויות";
 assert.equal(stopperPending(j,true),true,"a new audience is asked again");
 j.stopper={id:"gone",buyer:"בעלי חנויות"};
 assert.equal(stopperPending(j,true),true,"an unknown saved answer is asked again");
});

test("the brief line goes before the caution, and nothing changes with the flag off",()=>{
 const brief=["קהל לבדיקה: א","מצב לבדיקה: ב","חפשו תיאור ציבורי אחד","לא להסיק מכך שכיחות"].join("\n\n");
 assert.equal(stopperBrief(brief,false),brief);
 assert.equal(stopperBrief("",true),"");
 const parts=stopperBrief(brief,true).split("\n\n");
 assert.equal(parts.length,5);
 assert.equal(parts[3],BRIEF_LINE);
 assert.equal(parts[4],"לא להסיק מכך שכיחות");
});

test("on the real brief the caution stays last",()=>{
 // The profile of asset-assistance.test.mjs, on the no-access path where the public-case brief is written.
 const j={deliverable:"מדריך",buyer:"מנהלי שירות",pain:"שאלות חוזרות",supportMode:"explore",access:"none",demand:null};
 const brief=researchBrief(j,{evidence:"מקרה",buyer:j.buyer,pain:j.pain});
 assert.ok(brief,"the profile reaches the brief");
 const before=brief.split("\n\n"),after=stopperBrief(brief,true).split("\n\n");
 assert.equal(after.length,before.length+1);
 assert.equal(after.at(-1),before.at(-1));
 assert.equal(after.at(-2),BRIEF_LINE);
});

// The default journey, in a real browser: the flag adds one question on the demand screen and one line on the card.
const opts={skip:!chrome&&!process.env.COMPASS_REQUIRE_BROWSER,timeout:180000};
const TO_DEMAND=["לנסות עם דוגמה","זה מתאים לי, לבדוק הצעה","זה כיוון שאני רוצה לבדוק","כן, יש לי ניסיון רלוונטי שאוכל לספר עליו","אני מכיר/ה אדם מהקהל שיכול לדבר איתי"];
const DEMAND="אני מכיר/ה אנשים שחווים את הבעיה";
const PRICE=STOPPERS.find(s=>s.id==="price");
const DEMAND_SCREEN="מה ידוע לכם על הצורך?",READY_SCREEN="הכיוון שלכם מוכן לבדיקה";

async function toDemand(b,query){
 await b.open(query,{width:390});
 const a=actions(b);
 await a.press("#route-discover");
 for(const label of TO_DEMAND)await a.click(label);
 await a.click(DEMAND);
 return a;
}
const read=b=>b.evaluate(`(()=>({
 question:document.querySelector(".demand-stopper legend")?.textContent||"",
 choices:[...document.querySelectorAll(".demand-stopper [data-stopper]")].map(x=>x.dataset.stopper),
 step:document.querySelector(".stopper-step")?.textContent||"",
 stepPlace:(()=>{const x=document.querySelector(".stopper-step");if(!x)return "";if(x.closest("details:not([open])"))return "folded";return x.closest(".next-focus")?"next-focus":"elsewhere";})(),
 screen:[...document.querySelectorAll("h2")].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim()).join(" | "),
 text:document.body.innerText
}))()`);

test("with the flag on: the question after the demand answer, and the answer on the next-step card",opts,async()=>{
 const b=await openBrowser();
 try{
  const a=await toDemand(b,"stopper=1");
  let s=await read(b);
  assert.equal(s.question,QUESTION);
  assert.deepEqual(s.choices,STOPPERS.map(x=>x.id));
  assert.equal(s.screen,DEMAND_SCREEN,"still on the demand screen");
  await a.click(PRICE.label);
  s=await read(b);
  assert.equal(s.question,"","the question is gone once answered");
  assert.equal(s.screen,READY_SCREEN,"the ready screen");
  assert.match(s.step,new RegExp(PRICE.label));
  assert.ok(s.step.includes(PRICE.next));
  assert.equal(s.stepPlace,"next-focus","the line is in the visible next-step box, not in a folded section");
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

// The measured version: before measure.js boots, a wrapper keeps a copy of every body the page posts to /api/event
// (the test server's CSP refuses the request itself, so nothing leaves the test).
const KEEP_SENT=`(()=>{const f=window.fetch.bind(window);window.__sent=[];window.fetch=(u,o)=>{try{if(String(u).includes("/api/event")&&o&&o.body)window.__sent.push(JSON.parse(o.body));}catch{}return f(u,o);};})()`;
async function measuredToDemand(b,tick){
 await b.send("Page.addScriptToEvaluateOnNewDocument",{source:KEEP_SENT});
 await b.open("stopper=1&measure=test",{width:390});
 if(tick)assert.equal(await b.evaluate(`(()=>{const x=document.getElementById("measure-consent");x.click();return x.checked})()`),true);
 const a=actions(b);
 await a.press("#route-discover");
 for(const label of TO_DEMAND)await a.click(label);
 await a.click(DEMAND);
 return a;
}
const note=b=>b.evaluate(`document.querySelector(".demand-stopper p")?.textContent||""`);
const sentStopper=b=>b.evaluate(`(window.__sent||[]).flatMap(x=>x.e).filter(e=>e[0]==="stopper").map(e=>e[1])`);

test("measured, with consent: the line says the answer is sent, and only its id from the closed list is sent",opts,async()=>{
 const b=await openBrowser();
 try{
  const a=await measuredToDemand(b,true);
  assert.equal(await note(b),NOTE_MEASURED);
  await a.click(PRICE.label);
  await new Promise(r=>setTimeout(r,2200)); // the screen change sends after 1.5 seconds
  assert.deepEqual(await sentStopper(b),["price"]);
  const flags=await b.evaluate(`(window.__sent||[]).map(x=>x.f.join(","))`);
  assert.ok(flags.length&&flags.every(f=>f.split(",").includes("stopper")),"every batch is tagged with the stopper flag");
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

test("measured, without consent: the line keeps its promise and nothing is sent",opts,async()=>{
 const b=await openBrowser();
 try{
  const a=await measuredToDemand(b,false);
  assert.equal(await note(b),NOTE);
  await a.click(PRICE.label);
  await new Promise(r=>setTimeout(r,2200));
  assert.deepEqual(await b.evaluate(`(window.__sent||[]).length`),0);
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

test("with the flag off: the same journey goes straight to the next step, with no question and no extra line",opts,async()=>{
 const b=await openBrowser();
 try{
  await toDemand(b,"");
  const s=await read(b);
  assert.equal(s.question,"");
  assert.deepEqual(s.choices,[]);
  assert.equal(s.step,"");
  assert.equal(s.screen,READY_SCREEN);
  assert.ok(!s.text.includes(QUESTION));
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});
