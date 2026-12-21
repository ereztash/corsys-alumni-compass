// The pain entry (flag pain=1, off by default): the landing asks what is stuck before anything else.
// What these tests protect:
//  - with the flag off nothing changes: the landing keeps its two routes and the first question is the usual one;
//  - with the flag on: six answers in the customers' words take the place of the two routes; each of the first five
//    puts one line above the unchanged first question, and that line always leads back to what the person already did;
//    "something else" goes to the same question with no line; "I already have a direction" opens the existing route;
//  - above every bridge, one line answers the doubt "is this worth anything?" with a real case, not with reassurance;
//  - at the end of the directions, the closing question asks what the person would expect if it worked perfectly;
//    its answer stays in the page and is never sent;
//  - the measured version sends only closed codes for the answer.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {painOn,PAINS,COPY,painFor,bridgeFor,renderPainClosing} from "../pain-entry.js";
import {FAMILIES,FLAGS,flagsFrom,kindOf,validatePayload} from "../measure-codes.js";
import {chrome,openBrowser} from "./_browser.mjs";
import {actions} from "./_journey.mjs";

test("the flag is read from the address and is off by default",()=>{
 assert.equal(painOn(""),false);
 assert.equal(painOn("?pain=0"),false);
 assert.equal(painOn("?fast=1"),false);
 assert.equal(painOn("?pain=1"),true);
 assert.equal(painOn("?fast=1&pain=1"),true);
});

test("six answers; every bridge leads back to what the person already did, and promises nothing",()=>{
 assert.deepEqual(PAINS.map(x=>x.id),["clients","offer","niche","price","special","other"]);
 assert.equal(new Set(PAINS.map(x=>x.label)).size,6);
 for(const x of PAINS.slice(0,5)){
  assert.ok(x.bridge.trim(),x.id);
  assert.ok(x.bridge.includes("עשיתם"),x.id+": the first question stays what you already did");
  assert.ok(!/מובטח|נבטיח|תקבלו לקוחות|₪/.test(x.bridge),x.id+": no promise of clients or money");
 }
 assert.equal(bridgeFor("other"),"","something else goes straight to the question");
 assert.equal(bridgeFor("nothing"),"");
 assert.equal(painFor("nothing"),null);
});

test("the worth line points to a real case, and the closing question asks what the person would expect",()=>{
 assert.ok(COPY.worth.includes("שווה משהו")&&COPY.worth.includes("כבר היה צריך"),"the doubt, answered by what someone already needed");
 assert.ok(!/מובטח|נבטיח|תקבלו|₪/.test(COPY.worth+COPY.closing+COPY.closingLead));
 assert.ok(COPY.closing.includes("עובד מושלם")&&COPY.closing.includes("מצפה מכם"));
 assert.ok(COPY.closingLead.includes("לא נשלח"),"the page says the answer is not sent");
 const src=readFileSync(new URL("../pain-entry.js",import.meta.url),"utf8");
 const fn=src.slice(src.indexOf("export function renderPainClosing"));
 assert.ok(!/fetch|localStorage|sessionStorage|dataset|emit/.test(fn),"the closing answer is not saved, measured or sent");
 assert.equal(typeof renderPainClosing,"function");
});

test("measured codes: every answer is in the closed list, of kind reported",()=>{
 assert.deepEqual(FAMILIES.pain,PAINS.map(x=>x.id));
 assert.equal(kindOf("pain","clients"),"reported");
 assert.ok(FLAGS.includes("pain"));
 assert.deepEqual(flagsFrom("?pain=1"),["pain"]);
 assert.deepEqual(flagsFrom("?pain=0"),[]);
 assert.ok(validatePayload({j:"a1b2c3d4e5f6",s:"synthetic",f:["pain"],q:0,e:[["start","discover",5],["pain","clients",5]]}),"a pain batch passes");
 assert.equal(validatePayload({j:"a1b2c3d4e5f6",s:"synthetic",f:["pain"],q:0,e:[["pain","אין לקוחות",5]]}),null,"free text is refused");
 const src=readFileSync(new URL("../measure.js",import.meta.url),"utf8");
 assert.ok(src.includes('b.dataset.pain) return emit("pain", b.dataset.pain)'),"the observer reads the answer from its data mark");
});

// In a real browser.
const opts={skip:!chrome&&!process.env.COMPASS_REQUIRE_BROWSER,timeout:180000};
const read=b=>b.evaluate(`(()=>{const vis=e=>!!e&&e.getClientRects().length>0;return{
 routes:vis(document.querySelector("#route-discover")),
 gate:vis(document.querySelector(".pain-entry")),
 options:[...document.querySelectorAll(".pain-option")].filter(vis).length,
 input:vis(document.getElementById("input")),
 bridge:document.querySelector("#panel .pain-bridge")?.textContent||"",
 worth:document.querySelector("#panel .pain-bridge .pain-worth")?.textContent||"",
 closing:vis(document.querySelector("#panel .pain-closing")),
 closingCount:document.querySelectorAll("#panel .pain-closing").length,
 closingBeforePick:(()=>{const c=document.querySelector("#panel .pain-closing"),b=[...document.querySelectorAll("#panel button")].find(x=>x.textContent.trim()==="זה מתאים לי, לבדוק הצעה");return!!c&&!!b&&!!(c.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)&&c.nextElementSibling===b.closest(".row")})(),
 chosen:document.querySelector("#panel .pain-bridge")?.dataset.painChosen||"",
 heading:[...document.querySelectorAll("#panel h2,#panel label.entry-label")].filter(vis).map(e=>e.textContent.trim()).join(" | "),
 overflow:document.documentElement.scrollWidth>innerWidth,
}})()`);

test("with the flag off: the two routes and the usual first question, nothing from the gate",opts,async()=>{
 const b=await openBrowser();
 try{
  await b.open("",{width:390});
  let s=await read(b);
  assert.equal(s.routes,true);
  assert.equal(s.gate,false);
  await actions(b).press("#route-discover");
  s=await read(b);
  assert.equal(s.input,true);
  assert.equal(s.bridge,"");
  await actions(b).click("לנסות עם דוגמה");
  s=await read(b);
  assert.equal(s.closingCount,0,"no closing question without the flag");
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

test("with the flag on: the pain question first, then the same first question with one line",opts,async()=>{
 const b=await openBrowser();
 try{
  await b.open("pain=1",{width:390});
  const a=actions(b);
  let s=await read(b);
  assert.equal(s.routes,false,"the two routes are hidden");
  assert.equal(s.gate,true);
  assert.equal(s.options,6);
  assert.equal(s.overflow,false);
  await a.click(painFor("clients").label);
  s=await read(b);
  assert.equal(s.input,true,"the first question is the usual one");
  assert.equal(s.chosen,"clients");
  assert.ok(s.bridge.includes(painFor("clients").label)&&s.bridge.includes(bridgeFor("clients")));
  assert.equal(s.worth,COPY.worth,"the worth line sits above the bridge");
  assert.equal(s.overflow,false);
  await a.click("לבחירת מסלול");
  s=await read(b);
  assert.equal(s.gate,true,"back to the pain question");
  assert.equal(s.bridge,"");
  await a.click(painFor("other").label);
  s=await read(b);
  assert.equal(s.input,true);
  assert.equal(s.bridge,"","something else: no line");
  await a.click("לבחירת מסלול");
  await a.click(COPY.existing);
  s=await read(b);
  assert.equal(s.gate,false);
  assert.equal(s.input,false,"the existing route, not the first question");
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

test("with the flag on, the road after the line is the usual one (example)",opts,async()=>{
 const b=await openBrowser();
 try{
  await b.open("pain=1",{width:390});
  const a=actions(b);
  await a.click(painFor("offer").label);
  await a.click("לנסות עם דוגמה");
  const buttons=await b.evaluate(`[...document.querySelectorAll("button")].map(x=>x.textContent.trim())`);
  assert.ok(buttons.includes("זה מתאים לי, לבדוק הצעה"),"the usual results screen");
  const s=await read(b);
  assert.equal(s.closing,true,"the closing question is on the directions screen");
  assert.equal(s.closingCount,1,"once");
  assert.equal(s.closingBeforePick,true,"right above the button that picks the direction, not under the follow-up tools");
  assert.equal(s.overflow,false);
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

const KEEP_SENT=`(()=>{const f=window.fetch.bind(window);window.__sent=[];window.fetch=(u,o)=>{try{if(String(u).includes("/api/event")&&o&&o.body)window.__sent.push(JSON.parse(o.body));}catch{}return f(u,o);};})()`;
test("measured: the answer and the route are sent as closed codes, with the pain flag",opts,async()=>{
 const b=await openBrowser();
 try{
  await b.send("Page.addScriptToEvaluateOnNewDocument",{source:KEEP_SENT});
  await b.open("pain=1&measure=test",{width:390});
  assert.equal(await b.evaluate(`(()=>{const x=document.getElementById("measure-consent");x.click();return x.checked})()`),true);
  const a=actions(b);
  await a.click(painFor("niche").label);
  await a.click("לנסות עם דוגמה");
  await new Promise(r=>setTimeout(r,1800));
  const sent=await b.evaluate(`window.__sent`);
  const events=sent.flatMap(x=>x.e.map(([f,v])=>f+":"+v));
  assert.ok(sent.length>0,"something was sent");
  assert.ok(sent.every(x=>x.f.includes("pain")),"every batch carries the pain flag");
  for(const e of ["pain:niche","start:discover"])assert.ok(events.includes(e),e+" in "+events.join(","));
  for(const x of sent)assert.ok(validatePayload(x),"every batch passes the server's check");
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});
