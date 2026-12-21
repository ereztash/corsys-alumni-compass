// The fast road (flag fast=1, off by default): one sentence, at most three directions, a draft for one person, one next check.
// What these tests protect:
//  - with the flag off nothing changes: the results screen and the journey are the ones the other tests walk;
//  - with the flag on: at most three directions and "none of these"; the person screen fills the draft with the direction's topic;
//    the evidence screen gives exactly one next check, set by the first rung without evidence;
//  - the measured version sends only closed codes, and never the typed text.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fastOn,ROUTES,RUNGS,MARKS,DONE,COPY,routeFor,topicFor,TOPIC_MAX,draftFor,prefillMarks,nextCheck} from "../fast-road.js";
import {FAMILIES,FLAGS,flagsFrom,kindOf,validatePayload} from "../measure-codes.js";
import {LABELS} from "../measure.js";
import {chrome,openBrowser} from "./_browser.mjs";
import {actions,REPORTED} from "./_journey.mjs";

test("the flag is read from the address and is off by default",()=>{
 assert.equal(fastOn(""),false);
 assert.equal(fastOn("?fast=0"),false);
 assert.equal(fastOn("?ux=1"),false);
 assert.equal(fastOn("?fast=1"),true);
 assert.equal(fastOn("?measure=1&fast=1"),true);
});

test("five ways to know a person; only the three that lead to a message have a draft",()=>{
 assert.deepEqual(ROUTES.map(r=>r.id),["need","bridge","peer","none","stop"]);
 assert.equal(new Set(ROUTES.map(r=>r.label)).size,5);
 for(const r of ROUTES){assert.ok(r.step.trim()&&r.reason.trim(),r.id);}
 assert.deepEqual(ROUTES.filter(r=>r.draft).map(r=>r.id),["need","bridge","peer"]);
 assert.equal(routeFor("nothing"),null);
 assert.equal(draftFor("none","קליטה"),"");
 assert.equal(draftFor("stop","קליטה"),"");
 assert.equal(draftFor("need",""),"","no topic, no draft");
 for(const id of ["need","bridge","peer"]){
  const d=draftFor(id,"קליטת עובדים חדשים");
  assert.ok(d.includes("קליטת עובדים חדשים"),id);
  assert.ok(!/₪|תשלום|בחינם|מחיר/.test(d),id+": a first message says nothing about money");
 }
});

test("the topic comes from the state the direction improves, then what the client gets, then its name",()=>{
 assert.equal(topicFor({pain:"קושי לבחור ספק.",deliverable:"דף בירור",title:"בחירה"}),"קושי לבחור ספק");
 assert.equal(topicFor({pain:"",deliverable:"דף בירור צרכים",title:"בחירה"}),"דף בירור צרכים");
 assert.equal(topicFor({title:"בחירה"}),"בחירה");
 assert.equal(topicFor({}),"");
 const long="עודפים או חוסרים שנוצרים כשכמות העבודה או החומר אינה מותאמת לביקוש של הלקוחות בכל שבוע ושבוע מחדש, ואז מישהו מהצוות צריך לתקן את ההזמנה ביד ולהסביר ללקוחות למה";
 const t=topicFor({pain:long});
 assert.ok(long.length>TOPIC_MAX&&t.length<=TOPIC_MAX&&long.startsWith(t)&&!t.endsWith(" "),"cut on a word, never mid-word");
});

test("one next check: the first rung without evidence, and an offer once every rung has evidence",()=>{
 assert.deepEqual(RUNGS.map(r=>r.id),["experience","buyer","access","need","ask"]);
 for(const r of RUNGS)assert.ok(r.label.trim()&&r.todo.trim()&&r.proof.trim(),r.id);
 assert.deepEqual(MARKS.map(m=>m[0]),["has","sign","unknown"]);
 assert.equal(nextCheck({}).rung,"experience");
 assert.equal(nextCheck({experience:"sign"}).rung,"experience","a first sign is not yet evidence");
 assert.equal(nextCheck({experience:"has",buyer:"has"}).rung,"access");
 assert.equal(nextCheck({experience:"has",buyer:"has",access:"has",need:"unknown",ask:"has"}).rung,"need","order, not count");
 const all=Object.fromEntries(RUNGS.map(r=>[r.id,"has"]));
 assert.deepEqual(nextCheck(all),{rung:"done",...DONE});
});

test("the person chosen on the previous screen marks only what it shows",()=>{
 assert.deepEqual(prefillMarks("need"),{access:"has",need:"sign"});
 assert.deepEqual(prefillMarks("peer"),{access:"has"});
 assert.deepEqual(prefillMarks("bridge"),{access:"sign"});
 assert.deepEqual(prefillMarks("none"),{});
 assert.deepEqual(prefillMarks("stop"),{});
 assert.deepEqual(prefillMarks(undefined),{});
});

test("measured codes: every button mark of the road is in the closed list, reported where the person reports",()=>{
 const src=readFileSync(new URL("../fast-road.js",import.meta.url),"utf8");
 assert.deepEqual(FAMILIES.fast,["pick","none","own"]);
 for(const v of FAMILIES.fast)assert.ok(src.includes(`"fast:${v}"`),v);
 assert.deepEqual(FAMILIES.relation,ROUTES.map(r=>r.id));
 assert.deepEqual(FAMILIES.evidence,RUNGS.flatMap(r=>MARKS.map(([m])=>r.id+"_"+m)));
 assert.equal(kindOf("relation","need"),"reported");
 assert.equal(kindOf("evidence","need_has"),"reported");
 assert.equal(kindOf("fast","pick"),"observed");
 assert.ok(FLAGS.includes("fast"));
 assert.deepEqual(flagsFrom("?fast=1"),["fast"]);
 assert.deepEqual(flagsFrom("?fast=0"),[]);
 assert.ok(validatePayload({j:"a1b2c3d4e5f6",s:"synthetic",f:["fast"],q:0,e:[["fast","pick",5],["relation","need",10],["evidence","ask_sign",15]]}),"a fast batch passes");
 assert.equal(validatePayload({j:"a1b2c3d4e5f6",s:"synthetic",f:["fast"],q:0,e:[["relation","קליטה",5]]}),null,"free text is refused");
 // The two copy buttons reuse labels the observer already maps, so a copy on the road counts as a copy.
 assert.deepEqual(LABELS.get(COPY.copyDraft),["copy","draft"]);
 assert.deepEqual(LABELS.get(COPY.copyNext),["copy","next"]);
});

// In a real browser.
const opts={skip:!chrome&&!process.env.COMPASS_REQUIRE_BROWSER,timeout:180000};
const read=b=>b.evaluate(`(()=>({
 heading:[...document.querySelectorAll("#panel h2")].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim()).join(" | "),
 directions:document.querySelectorAll(".fast-direction").length,
 none:[...document.querySelectorAll("button")].some(x=>x.textContent.trim()===${JSON.stringify(COPY.none)}),
 gap:document.querySelector("#panel [data-gap]")?.dataset.gap||"",
 draft:document.querySelector(".fast-draft")?.textContent||"",
 topic:document.getElementById("fast-topic")?.value??null,
 next:document.querySelector(".fast-next")?.dataset.rung||"",
 nextText:document.querySelector(".fast-next")?.textContent||"",
 fast:document.querySelectorAll("[data-fast]").length,
 overflow:document.documentElement.scrollWidth>innerWidth,
}))()`);

async function toDirections(b,query){
 await b.open(query,{width:390});
 const a=actions(b);
 await a.press("#route-discover");
 await a.click("לנסות עם דוגמה");
 return a;
}

test("with the flag off: the usual results screen, nothing from the road",opts,async()=>{
 const b=await openBrowser();
 try{
  await toDirections(b,"");
  const s=await read(b);
  assert.equal(s.directions,0);
  assert.equal(s.none,false);
  assert.equal(s.fast,0);
  assert.ok([...(await b.evaluate(`[...document.querySelectorAll("button")].map(x=>x.textContent.trim())`))].includes("זה מתאים לי, לבדוק הצעה"),"the usual choice is there");
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

test("with the flag on: three directions or fewer, then the person, the draft and one next check",opts,async()=>{
 const b=await openBrowser();
 try{
  const a=await toDirections(b,"fast=1");
  let s=await read(b);
  assert.equal(s.heading,COPY.directionsTitle);
  assert.ok(s.directions>=1&&s.directions<=3,"directions: "+s.directions);
  assert.equal(s.none,true);
  assert.equal(s.overflow,false);
  await a.click(COPY.pick);
  s=await read(b);
  assert.equal(s.heading,COPY.personTitle);
  assert.equal(s.gap,"ready","counted as the screen where the draft is");
  assert.equal(s.draft,"","no draft before a person is chosen");
  await a.click(routeFor("need").label);
  s=await read(b);
  assert.ok(s.topic&&s.topic.length>2,"the topic is filled from the direction");
  assert.ok(s.draft.includes(s.topic),"the draft carries the topic");
  await a.fill("fast-topic","הדרכת נציגים חדשים");
  s=await read(b);
  assert.equal(s.draft,draftFor("need","הדרכת נציגים חדשים"),"typing the topic changes the draft");
  await a.click(COPY.copyDraft);
  await a.click(COPY.toEvidence);
  s=await read(b);
  assert.equal(s.heading,COPY.evidenceTitle);
  assert.equal(s.gap,"demand");
  assert.equal(s.next,"experience","nothing marked yet below access, so the first rung");
  await a.click(MARKS[0][1]);
  s=await read(b);
  assert.equal(s.next,"buyer","experience has evidence, the next rung is checked");
  assert.ok(s.nextText.includes(RUNGS[1].todo)&&s.nextText.includes(RUNGS[1].proof));
  await a.click(COPY.backToDraft);
  s=await read(b);
  assert.equal(s.heading,COPY.personTitle);
  assert.equal(s.topic,"הדרכת נציגים חדשים","the typed topic is kept");
  await a.click(COPY.changeDirection);
  s=await read(b);
  assert.equal(s.heading,COPY.directionsTitle);
  assert.equal(s.overflow,false);
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

test("with the flag on: \"none of these\" takes the person's own sentence as the direction",opts,async()=>{
 const b=await openBrowser();
 try{
  const a=await toDirections(b,"fast=1");
  await a.click(COPY.none);
  assert.equal(await b.evaluate(`document.activeElement?.id`),"fast-own-text","focus moves to the field");
  assert.equal(await b.evaluate(`[...document.querySelectorAll("button")].find(x=>x.textContent.trim()===${JSON.stringify(COPY.ownGo)}).disabled`),true,"nothing to continue with yet");
  await a.fill("fast-own-text","בונים לעסקים קטנים תפריט שבועי לפי מלאי");
  await a.click(COPY.ownGo);
  await a.click(routeFor("peer").label);
  const s=await read(b);
  assert.equal(s.heading,COPY.personTitle);
  assert.equal(s.topic,"בונים לעסקים קטנים תפריט שבועי לפי מלאי");
  assert.equal(s.draft,draftFor("peer",s.topic));
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

test("with the flag on, a personal sentence goes through the same road",opts,async()=>{
 const b=await openBrowser();
 try{
  await b.open("fast=1",{width:390});
  const a=actions(b);
  await a.press("#route-discover");
  await a.fill("input",REPORTED);
  await a.click("לגלות כיוונים מהניסיון שלי");
  const s=await read(b);
  assert.ok([COPY.directionsTitle,COPY.none].includes(s.heading),s.heading);
  assert.ok(s.directions<=3);
  assert.equal(s.none||s.heading===COPY.none,true);
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

// The measured version: a wrapper keeps a copy of every body the page posts to /api/event (the test CSP refuses the request).
const KEEP_SENT=`(()=>{const f=window.fetch.bind(window);window.__sent=[];window.fetch=(u,o)=>{try{if(String(u).includes("/api/event")&&o&&o.body)window.__sent.push(JSON.parse(o.body));}catch{}return f(u,o);};})()`;
test("measured: the road sends its closed codes and the fast flag, and no typed text",opts,async()=>{
 const b=await openBrowser();
 try{
  await b.send("Page.addScriptToEvaluateOnNewDocument",{source:KEEP_SENT});
  await b.open("fast=1&measure=test",{width:390});
  assert.equal(await b.evaluate(`(()=>{const x=document.getElementById("measure-consent");x.click();return x.checked})()`),true);
  const a=actions(b);
  await a.press("#route-discover");
  await a.click("לנסות עם דוגמה");
  await a.click(COPY.pick);
  await a.click(routeFor("need").label);
  await a.fill("fast-topic","נושא שהוקלד בבדיקה");
  await a.click(COPY.copyDraft);
  await a.click(COPY.toEvidence);
  await a.click(MARKS[1][1]);
  await new Promise(r=>setTimeout(r,1800));
  const sent=await b.evaluate(`window.__sent`);
  const events=sent.flatMap(x=>x.e.map(([f,v])=>f+":"+v));
  assert.ok(sent.every(x=>x.f.includes("fast")),"every batch carries the fast flag");
  for(const e of ["screen:results","fast:pick","screen:ready","relation:need","copy:draft","screen:demand","evidence:experience_sign"])assert.ok(events.includes(e),e+" in "+events.join(","));
  assert.ok(!JSON.stringify(sent).includes("נושא שהוקלד"),"the typed topic is never sent");
  for(const x of sent)assert.ok(validatePayload(x),"every batch passes the server's check");
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});
