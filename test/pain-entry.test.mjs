// The pain entry (flag pain=1, off by default): the landing asks what is stuck before anything else.
// What these tests protect:
//  - with the flag off nothing changes: the landing keeps its two routes and the first question is the usual one;
//  - with the flag on: six answers in the customers' words take the place of the two routes; each of the first five
//    changes the first question to the case that answers that pain, with one line that echoes the choice;
//    "something else" keeps the usual question with no line; "I already have a direction" opens the existing route;
//  - right above the button that picks a direction, the closing question asks what the person would expect if it
//    worked perfectly (for the price: what they would pay for); its answer stays in the page and is never sent;
//  - the reading budget (test/_friction.mjs): no screen of the pain road makes people read more than the budget
//    in a row without something they get or do, and the usual road, measured the same way, does not pass;
//  - the box does not start empty: buttons write the start of the sentence (for whom, what you did), the person
//    finishes it, and the main button waits for their own words; the price question is split, its second half
//    comes after the person wrote, as a closed choice that ends their sentence; the buttons send nothing;
//  - the measured version sends only closed codes for the answer;
//  - under the name the tool gives, two buttons: yes, or not exactly; only the second opens a box, the words go on
//    with the person to the next screen, and the measured version sends the choice as a closed code, never the words;
//  - the bridge: when the text holds no case, the chosen pain's second question takes the place of the three
//    fixed actions (they move under "more options"); the answer goes through the same engine; it is asked once;
//    the measured version sends one closed code, never the words.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {painOn,PAINS,COPY,FIT,BRIDGE,painFor,askFor,bridgeFor,closingFor,renderPainBridge,renderPainClosing,renderPainFit,starterFor,wordsIn} from "../pain-entry.js";
import {FAMILIES,FLAGS,flagsFrom,kindOf,validatePayload} from "../measure-codes.js";
import {chrome,openBrowser} from "./_browser.mjs";
import {actions} from "./_journey.mjs";
import {READ,over} from "./_friction.mjs";

test("the flag is read from the address and is off by default",()=>{
 assert.equal(painOn(""),false);
 assert.equal(painOn("?pain=0"),false);
 assert.equal(painOn("?fast=1"),false);
 assert.equal(painOn("?pain=1"),true);
 assert.equal(painOn("?fast=1&pain=1"),true);
});

test("six answers; each of the first five asks for a case that answers it, and promises nothing",()=>{
 assert.deepEqual(PAINS.map(x=>x.id),["clients","offer","niche","price","special","other"]);
 assert.equal(new Set(PAINS.map(x=>x.label)).size,6);
 assert.equal(new Set(PAINS.slice(0,5).map(x=>x.ask)).size,5,"a different question for each pain");
 for(const x of PAINS.slice(0,5)){
  assert.ok(x.ask.trim().endsWith("?"),x.id+": a question");
  assert.ok(/מכם|עשיתם|עזרתם|אתכם/.test(x.ask),x.id+": about something the person already did for someone");
  assert.ok(x.ask.split(/\s+/).length<=12,x.id+": short");
  assert.ok(!/מובטח|נבטיח|תקבלו לקוחות|₪/.test(x.ask),x.id+": no promise of clients or money");
 }
 assert.equal(askFor("other"),"","something else keeps the usual question");
 assert.equal(askFor("nothing"),"");
 assert.equal(painFor("nothing"),null);
});

test("the starters write the start of a sentence, and the price question asks one thing at a time",()=>{
 assert.equal(COPY.who.length,3,"three for whom");
 assert.equal(COPY.did.length,3,"three verbs");
 assert.equal(starterFor("לקוח","בניתי"),"בשביל לקוח, בניתי ");
 assert.equal(starterFor("לקוח",""),"בשביל לקוח, ");
 assert.equal(starterFor("",""),"");
 for(const [label,who] of COPY.who)assert.equal(label,"בשביל "+who,"the button says what it writes");
 assert.equal(wordsIn("בשביל לקוח, בניתי "),3);
 assert.ok(COPY.ownWords>=2,"a starter alone is not a case");
 const price=painFor("price");
 assert.ok(!price.ask.includes(","),"the price question asks one thing");
 assert.ok(price.then.ask.endsWith("?")&&price.then.options.length===3,"its second half is a closed choice");
 assert.ok(PAINS.filter(x=>x.then).length===1,"only the question that asked two things is split");
});

test("the closing question asks what the person would expect, or pay for, and is never sent",()=>{
 assert.ok(COPY.closing.includes("עובד מושלם")&&COPY.closing.includes("מצפה מכם"));
 assert.ok(closingFor("price").includes("עובד מושלם")&&closingFor("price").includes("לשלם"),"for the price: what they would pay for");
 assert.equal(closingFor("clients"),COPY.closing);
 assert.ok(!/מובטח|נבטיח|תקבלו|₪/.test(COPY.closing+COPY.closingHint+closingFor("price")));
 assert.ok(COPY.closingHint.includes("לא נשלח"),"the page says the answer is not sent");
 assert.ok(COPY.hint.includes("נשאר בדפדפן"),"the short hint keeps the line that the text stays in the browser");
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

test("the answer under the name: closed codes of kind observed, and the words are never sent",()=>{
 assert.deepEqual(FAMILIES.name_fit,FIT);
 assert.deepEqual(FIT,["yes","inexact","words"]);
 for(const v of FIT)assert.equal(kindOf("name_fit",v),"observed",v+": what the page saw the person do");
 assert.ok(validatePayload({j:"a1b2c3d4e5f6",s:"synthetic",f:["pain"],q:0,e:FIT.map(v=>["name_fit",v,5])}),"a batch with the three codes passes");
 assert.equal(validatePayload({j:"a1b2c3d4e5f6",s:"synthetic",f:["pain"],q:0,e:[["name_fit","מסדר ידע של צוות",5]]}),null,"free text is refused");
 const observer=readFileSync(new URL("../measure.js",import.meta.url),"utf8");
 assert.ok(observer.includes('b.dataset.fit) return emit("name_fit", b.dataset.fit)'),"the observer reads the code from its data mark");
 const src=readFileSync(new URL("../pain-entry.js",import.meta.url),"utf8");
 const fn=src.slice(src.indexOf("export function renderPainFit"),src.indexOf("export function markPainRewards"));
 assert.ok(fn.length>200&&!/fetch|localStorage|sessionStorage|emit\(/.test(fn),"the words are not saved or sent by the page");
 assert.ok(!/dataset\.fit\s*=\s*t\.value|dataset\.\w+\s*=\s*words\(\)/.test(fn),"a data mark never holds the words");
 assert.ok(COPY.fitYes&&COPY.fitNo&&COPY.fitAsk.trim().endsWith("?"));
 assert.ok(COPY.fitHint.includes("בדפדפן"),"the box says where the words stay");
 assert.ok(wordsIn(COPY.fitYes+" "+COPY.fitNo+" "+COPY.fitAsk+" "+COPY.fitHint)<=20,"short enough to stay inside the reading budget");
 assert.equal(typeof renderPainFit,"function");
});

test("the bridge: a second question for each pain, one closed code of kind observed, and the words are never sent",()=>{
 for(const x of PAINS.filter(x=>x.id!=="other")){
  assert.ok(x.bridge&&x.bridge.trim().endsWith("?"),x.id+" asks a question");
  assert.equal(bridgeFor(x.id),x.bridge);
  assert.ok(wordsIn(x.bridge)<=14,x.id+": short enough to read in one go");
  assert.ok(!/בידול|הצעת ערך/.test(x.bridge),x.id+": no term the person did not use");
 }
 assert.equal(bridgeFor("other"),COPY.bridge,"something else gets the general question");
 assert.equal(new Set(PAINS.map(x=>bridgeFor(x.id))).size,PAINS.length,"each answer asks its own question");
 assert.deepEqual(FAMILIES.bridge,BRIDGE);
 assert.deepEqual(BRIDGE,["go"]);
 assert.equal(kindOf("bridge","go"),"observed");
 assert.ok(validatePayload({j:"a1b2c3d4e5f6",s:"synthetic",f:["pain"],q:0,e:[["bridge","go",5]]}),"a bridge batch passes");
 assert.equal(validatePayload({j:"a1b2c3d4e5f6",s:"synthetic",f:["pain"],q:0,e:[["bridge","הכנתי מדריך",5]]}),null,"free text is refused");
 const observer=readFileSync(new URL("../measure.js",import.meta.url),"utf8");
 assert.ok(observer.includes('b.dataset.bridge) return emit("bridge", b.dataset.bridge)'),"the observer reads the code from its data mark");
 const src=readFileSync(new URL("../pain-entry.js",import.meta.url),"utf8");
 const fn=src.slice(src.indexOf("export function renderPainBridge"),src.indexOf("export function markPainRewards"));
 assert.ok(fn.length>200&&!/fetch|localStorage|sessionStorage|emit\(/.test(fn),"the words are not saved or sent by the page");
 assert.ok(!/dataset\.\w+\s*=\s*(?:t\.value|words\(\))/.test(fn),"a data mark never holds the words");
 assert.ok(COPY.bridgeHint.includes("בדפדפן")&&COPY.bridgeHint.includes("בעצמכם"),"the box says where the words stay and asks for the person's own action");
 const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 assert.ok(app.includes('import {renderPainBridge,pickedPain} from "./pain-entry.js";\nif(painOn()){'),"the wiring sits inside the flag");
 assert.ok(app.includes('if(!bridged&&pickedPain()&&kind==="description"&&discoveryRoute(input)==="clarify")'),"asked once, only for a description with no case");
 assert.equal(typeof renderPainBridge,"function");
});

// In a real browser.
const opts={skip:!chrome&&!process.env.COMPASS_REQUIRE_BROWSER,timeout:180000};
const typeIn=(b,t)=>b.evaluate(`(()=>{const e=document.getElementById("input");e.value+=${JSON.stringify(t)};e.dispatchEvent(new Event("input",{bubbles:true}))})()`);
const starters=b=>b.evaluate(`(()=>{const v=e=>!!e&&e.getClientRects().length>0,m=document.querySelector(".entry-actions button.primary");return{
 box:document.getElementById("input")?.value??null,
 chips:[...document.querySelectorAll(".pain-chip")].filter(v).map(x=>x.textContent),
 marked:[...document.querySelectorAll(".pain-chip")].filter(x=>Object.keys(x.dataset).length).length,
 then:v(document.querySelector(".pain-then")),
 main:!!m&&!m.disabled}})()`);
const read=b=>b.evaluate(`(()=>{const vis=e=>!!e&&e.getClientRects().length>0;return{
 routes:vis(document.querySelector("#route-discover")),
 gate:vis(document.querySelector(".pain-entry")),
 options:[...document.querySelectorAll(".pain-option")].filter(vis).length,
 input:vis(document.getElementById("input")),
 echo:document.querySelector("#panel .pain-echo")?.textContent||"",
 hint:document.querySelector("#input-hint")?.textContent||"",
 closing:vis(document.querySelector("#panel .pain-closing")),
 closingCount:document.querySelectorAll("#panel .pain-closing").length,
 closingBeforePick:(()=>{const c=document.querySelector("#panel .pain-closing"),b=[...document.querySelectorAll("#panel button")].find(x=>x.textContent.trim()==="זה מתאים לי, לבדוק הצעה");return!!c&&!!b&&!!(c.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)&&c.nextElementSibling===b.closest(".row")})(),
 chosen:document.querySelector("#panel .pain-echo")?.dataset.painChosen||"",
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
  assert.equal(s.echo,"");
  assert.equal(s.heading,"מה עשיתם בפועל בעבודה או במסגרת אחרת?");
  await actions(b).click("לנסות עם דוגמה");
  s=await read(b);
  assert.equal(s.closingCount,0,"no closing question without the flag");
  assert.equal(await b.evaluate(`document.querySelectorAll(".pain-fit,[data-fit]").length`),0,"no buttons under the name without the flag");
  assert.equal(await b.evaluate(`document.querySelectorAll(".pain-chip,.pain-starters").length`),0,"no starters without the flag");
  await b.open("",{width:390});
  await actions(b).press("#route-discover");
  await typeIn(b,NO_CASE);
  await actions(b).press(".entry-actions button.primary");
  const plain=await bridge(b);
  assert.equal(plain.view,"clarify");
  assert.equal(plain.q,USUAL_Q,"without the flag the usual question stays");
  assert.equal(plain.marks,0,"no bridge without the flag");
  assert.equal(plain.fixedOpen,3,"the three fixed actions stay in the open");
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

test("with the flag on: the pain question first, then the first question asked for that pain",opts,async()=>{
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
  assert.equal(s.input,true,"the same text box");
  assert.equal(s.chosen,"clients");
  assert.equal(s.echo,COPY.echo+": "+painFor("clients").label,"one line echoes the choice");
  assert.equal(s.heading,askFor("clients"),"the question is the one asked for that pain");
  assert.equal(s.hint,COPY.hint,"the short hint");
  assert.equal(s.overflow,false);
  await a.click("לבחירת מסלול");
  s=await read(b);
  assert.equal(s.gate,true,"back to the pain question");
  assert.equal(s.echo,"");
  await a.click(painFor("other").label);
  s=await read(b);
  assert.equal(s.input,true);
  assert.equal(s.echo,"","something else: no line");
  assert.equal(s.heading,"מה עשיתם בפועל בעבודה או במסגרת אחרת?","and the usual question");
  await a.click("לבחירת מסלול");
  await a.click(COPY.existing);
  s=await read(b);
  assert.equal(s.gate,false);
  assert.equal(s.input,false,"the existing route, not the first question");
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

test("with the flag on, the road after the question is the usual one (example)",opts,async()=>{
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

// The writing side of the budget: how many words the person composes for a whole case (for whom, what they did,
// what it gave). Typed in full, the example in the box is that case; with the buttons, the person types the object.
test("with the flag on, the box starts from buttons: the person types a few words of their own, not a whole case",opts,async()=>{
 const b=await openBrowser();
 try{
  await b.open("pain=1",{width:390,height:844});
  const a=actions(b);
  await a.click(painFor("price").label);
  let s=await starters(b);
  assert.deepEqual(s.chips,COPY.who.map(x=>x[0]),"first: for whom");
  assert.equal(s.main,false);
  assert.equal(s.marked,0,"the buttons carry no data mark, so nothing about them is measured");
  await a.click(COPY.who[0][0]);
  s=await starters(b);
  assert.equal(s.box,starterFor(COPY.who[0][1],""));
  assert.deepEqual(s.chips,COPY.did,"then: what you did");
  await a.click(COPY.did[0]);
  s=await starters(b);
  assert.equal(s.box,starterFor(COPY.who[0][1],COPY.did[0]));
  assert.deepEqual(s.chips,[],"the rows step aside");
  assert.equal(s.main,false,"a starter alone does not open the main button");
  await typeIn(b,"מדריך");
  s=await starters(b);
  assert.equal(s.main,false,"one word of their own is not enough");
  assert.equal(s.then,false,"the second half waits for the first");
  const own="מדריך לעובדים חדשים";
  await typeIn(b," לעובדים חדשים");
  s=await starters(b);
  assert.equal(s.main,true);
  assert.equal(s.then,true,"the second half of the price question comes now");
  assert.deepEqual(s.chips,painFor("price").then.options);
  await a.click(painFor("price").then.options[0]);
  s=await starters(b);
  const whole=starterFor(COPY.who[0][1],COPY.did[0])+own+". "+COPY.saved+" "+painFor("price").then.options[0]+".";
  assert.equal(s.box,whole,"the choice ends the person's sentence and keeps what they typed");
  const typed=wordsIn(own),inFull=wordsIn(COPY.example.replace(/^למשל:\s*/,""));
  assert.ok(typed*3<=inFull,`the person types ${typed} words for the case, not ${inFull}`);
  const m=await b.evaluate(READ);
  assert.deepEqual(over(m),[],"the question screen stays within the reading budget with the second half open: "+over(m).join("; "));
  await a.click("לגלות כיוונים מהניסיון שלי");
  assert.ok(await b.evaluate(`document.querySelectorAll(".atlas-direction").length>0`),"the engine makes directions from the sentence");
  assert.ok((await b.evaluate(`document.querySelector(".atlas-source")?.textContent||""`)).includes(own),"the person's own words come back");
  assert.equal((await b.evaluate(`document.documentElement.scrollWidth>innerWidth`)),false);
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

// Under the name. The words typed here are the person's; the test looks for them on the next screen and nowhere in what is sent.
const PICK="זה מתאים לי, לבדוק הצעה";
const fit=b=>b.evaluate(`(()=>{const v=e=>!!e&&e.getClientRects().length>0,f=document.querySelector("#panel .pain-fit");if(!f)return null;const c=[...f.querySelectorAll(".pain-chip")];return{
 under:!!f.closest(".atlas-inference"),
 afterName:!!f.previousElementSibling&&f.previousElementSibling.classList.contains("fact"),
 chips:c.map(x=>x.textContent),codes:c.map(x=>x.dataset.fit),pressed:c.map(x=>x.getAttribute("aria-pressed")),
 box:v(f.querySelector("textarea")),
 pick:[...document.querySelectorAll("#panel button")].find(x=>x.textContent.trim()===${JSON.stringify(PICK)})?.dataset.fit||"",
 count:document.querySelectorAll("#panel .pain-fit").length,names:document.querySelectorAll("#panel .atlas-inference").length,
 overflow:document.documentElement.scrollWidth>innerWidth}})()`);
const typeFit=(b,t)=>b.evaluate(`(()=>{const e=document.querySelector("#panel .pain-fit textarea");e.value=${JSON.stringify(t)};e.dispatchEvent(new Event("input",{bubbles:true}))})()`);
const OWN="מסדר ידע של צוות כך שכל אחד מוצא אותו";

test("with the flag on, under the name: yes, or not exactly and the person's own words, which go on with them",opts,async()=>{
 const b=await openBrowser();
 try{
  await b.open("pain=1",{width:390,height:844});
  const a=actions(b);
  await a.click(painFor("special").label);
  await a.click("לנסות עם דוגמה");
  let s=await fit(b);
  assert.ok(s,"the buttons are on the directions screen");
  assert.equal(s.under,true,"inside the step that names the capability");
  assert.equal(s.afterName,true,"right under the name");
  assert.equal(s.count,s.names,"one under every name");
  assert.deepEqual(s.chips,[COPY.fitYes,COPY.fitNo]);
  assert.deepEqual(s.codes,FIT.slice(0,2));
  assert.deepEqual(s.pressed,["false","false"],"nothing is chosen for the person");
  assert.equal(s.box,false,"no box until the person says not exactly");
  await a.click(COPY.fitYes);
  s=await fit(b);
  assert.deepEqual(s.pressed,["true","false"]);
  assert.equal(s.box,false,"yes opens nothing");
  await a.click(COPY.fitNo);
  s=await fit(b);
  assert.deepEqual(s.pressed,["false","true"]);
  assert.equal(s.box,true,"not exactly opens the box");
  assert.equal(s.pick,"","an empty box is not a wording");
  await typeFit(b,OWN);
  s=await fit(b);
  assert.equal(s.pick,"words","the picking button carries the code, not the words");
  assert.equal(s.overflow,false);
  const m=await b.evaluate(READ);
  assert.deepEqual(over(m),[],"the directions screen stays within the reading budget with the box open: "+over(m).join("; "));
  await a.click(COPY.fitYes);
  assert.equal((await fit(b)).pick,"","back to yes: the words are not carried on");
  await a.click(COPY.fitNo);
  assert.equal((await fit(b)).pick,"words","and they are still in the box when the person returns to it");
  await a.click(PICK);
  assert.ok((await b.evaluate(`document.querySelector("#panel").textContent`)).includes(OWN),"the person's wording comes back on the next screen");
  assert.equal(await b.evaluate(`document.documentElement.scrollWidth>innerWidth`),false);
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

test("with the flag on, a yes under the name carries no wording to the next screen",opts,async()=>{
 const b=await openBrowser();
 try{
  await b.open("pain=1",{width:390,height:844});
  const a=actions(b);
  await a.click(painFor("offer").label);
  await a.click("לנסות עם דוגמה");
  await a.click(COPY.fitNo);
  await typeFit(b,OWN);
  await a.click(COPY.fitYes);
  await a.click(PICK);
  assert.ok(!(await b.evaluate(`document.querySelector("#panel").textContent`)).includes(OWN),"the person took the name as it is");
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

// The reading budget, on a phone. The same three screens are measured on the usual road too: if it passed,
// the measure would be passing anything, so it has to fail there.
const road=async(q,typed=false)=>{
 const b=await openBrowser();
 try{
  await b.open(q,{width:390,height:844});
  const a=actions(b),out={};
  out.landing=await b.evaluate(READ);
  if(q)await a.click(painFor("price").label);else await a.press("#route-discover");
  out.question=await b.evaluate(READ);
  if(typed){
   await a.click(COPY.who[0][0]);await a.click(COPY.did[0]);await typeIn(b,"מדריך לעובדים חדשים");
   await a.click("לגלות כיוונים מהניסיון שלי");
  }else await a.click("לנסות עם דוגמה");
  out.directions=await b.evaluate(READ);
  assert.deepEqual(b.consoleErrors,[]);
  return out;
 }finally{await b.close();}
};
test("with the flag on, no screen makes people read past the budget without something to get or do",opts,async()=>{
 const pain=await road("pain=1");
 // the example road, and the road a person takes: the buttons, a few words, their own directions
 const typed=await road("pain=1",true);
 for(const [r,screens] of [["example",pain],["typed",typed]])for(const [name,m] of Object.entries(screens)){
  const bad=over(m,undefined,{reward:name!=="landing"});
  assert.deepEqual(bad,[],r+", "+name+": "+bad.join("; ")+" | longest: "+m.texts[m.stretches.indexOf(m.stretch)]);
 }
 assert.ok(pain.question.rewards.includes("echo"),"the first question shows the choice");
 assert.ok(pain.directions.rewards.includes("echo")&&pain.directions.rewards.includes("made"),"the directions show the person's words and what was made from them");
 const usual=await road("");
 assert.ok(Object.values(usual).some(m=>over(m).length),"the usual road fails the same budget, so the measure tells them apart");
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
test("measured: the answer under the name is sent as closed codes, and the words are in no batch",opts,async()=>{
 const b=await openBrowser();
 try{
  await b.send("Page.addScriptToEvaluateOnNewDocument",{source:KEEP_SENT});
  await b.open("pain=1&measure=test",{width:390});
  assert.equal(await b.evaluate(`(()=>{const x=document.getElementById("measure-consent");x.click();return x.checked})()`),true);
  const a=actions(b);
  await a.click(painFor("special").label);
  await a.click("לנסות עם דוגמה");
  await a.click(COPY.fitYes);
  await a.click(COPY.fitNo);
  await typeFit(b,OWN);
  await a.click(PICK);
  await new Promise(r=>setTimeout(r,1800));
  const sent=await b.evaluate(`window.__sent`);
  const events=sent.flatMap(x=>x.e.map(([f,v])=>f+":"+v));
  for(const e of ["name_fit:yes","name_fit:inexact","name_fit:words"])assert.ok(events.includes(e),e+" in "+events.join(","));
  for(const x of sent)assert.ok(validatePayload(x),"every batch passes the server's check");
  assert.ok(!JSON.stringify(sent).includes(OWN.split(" ")[0]),"none of the person's words is in what was sent");
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});

// The bridge. A text that tells no case, an answer the engine can read, and an answer it cannot.
const NO_CASE="אני רוצה להבין מי ירצה את מה שאני יודע לעשות";
const CASE="הכנתי מדריך לעובדים חדשים עם כל מה שצריך לדעת, וזה חסך למנהלת שעה ביום";
const NO_CASE_AGAIN="עוד אין לי, יש רק רעיון כללי כזה";
const USUAL_Q="איזו פעולה כבר עשיתם בעצמכם?";
const typeBridge=(b,t)=>b.evaluate(`(()=>{const e=document.getElementById("pain-bridge-text");e.value=${JSON.stringify(t)};e.dispatchEvent(new Event("input",{bubbles:true}))})()`);
const bridge=b=>b.evaluate(`(()=>{const p=document.getElementById("panel"),v=e=>!!e&&e.getClientRects().length>0,box=p.querySelector(".pain-bridge"),go=box?box.querySelector("button"):null;return{
 view:p.dataset.designView||"",
 q:[...p.querySelectorAll("h2")].filter(v).map(e=>e.textContent.trim()).join(" | "),
 echo:[...p.querySelectorAll(".pain-echo")].filter(v).map(e=>e.textContent).join(" | "),
 box:v(box),go:!!go&&!go.disabled,mark:go?go.dataset.bridge||"":"",
 marks:p.querySelectorAll(".pain-bridge,[data-bridge]").length,
 fixedOpen:[...p.querySelectorAll("section.clarify-options button")].filter(v).length,
 fixedUnder:p.querySelectorAll("details.optional-help .clarify-options button").length,
 openLabels:[...p.querySelectorAll("section.clarify-options button")].filter(v).map(e=>e.textContent.trim()),
 underLabels:[...p.querySelectorAll("details.optional-help .clarify-options button")].map(e=>e.textContent.trim()),
 outside:[...p.querySelectorAll("button")].filter(e=>e.checkVisibility()).filter(e=>!e.closest(".pain-bridge")).map(e=>e.textContent.trim()),
 closing:p.querySelectorAll(".pain-closing").length,
 names:[...p.querySelectorAll(".atlas-inference .fact")].filter(v).length,
 fit:[...p.querySelectorAll("[data-fit]")].filter(v).length,
 overflow:document.documentElement.scrollWidth>innerWidth}})()`);
const toBridge=async(b,pain,query="pain=1")=>{
 await b.open(query,{width:390,height:844});
 if(query.includes("measure"))assert.equal(await b.evaluate(`(()=>{const x=document.getElementById("measure-consent");x.click();return x.checked})()`),true);
 const a=actions(b);
 await a.click(painFor(pain).label);
 await typeIn(b,NO_CASE);
 await a.press(".entry-actions button.primary");
 return a;
};
test("with the flag on, a text with no case gets the pain's second question in place of the three fixed actions",opts,async()=>{
 const b=await openBrowser();
 try{
  // the same text without the flag: which three actions are in the open, and how many wait under more options
  await b.open("",{width:390,height:844});
  await actions(b).press("#route-discover");
  await typeIn(b,NO_CASE);
  await actions(b).press(".entry-actions button.primary");
  const usual=await bridge(b);
  assert.equal(usual.openLabels.length,3);
  const a=await toBridge(b,"niche");
  let s=await bridge(b);
  assert.equal(s.view,"clarify");
  assert.equal(s.q,bridgeFor("niche"),"the heading is the question asked for that pain");
  assert.equal(s.echo,COPY.echo+": "+painFor("niche").label,"the line above repeats the choice");
  assert.equal(s.box,true);
  assert.equal(s.mark,"go");
  assert.equal(s.go,false,"the button waits for the person's words");
  assert.equal(s.fixedOpen,0,"the three fixed actions are no longer in the open");
  assert.deepEqual(s.underLabels.slice(0,3),usual.openLabels,"the same three, first under more options");
  assert.equal(s.fixedUnder,usual.fixedUnder+4,"with the rest, and the exit that says none of these fits");
  assert.ok(!s.outside.includes(s.underLabels.at(-1)),"that exit is no longer in the open");
  assert.ok(s.outside.includes(usual.outside.find(x=>x.startsWith("אין לי עדיין"))),"the exit for a person with no case yet stays in the open");
  assert.equal(s.closing,0,"one question on the screen, not two");
  assert.equal(s.overflow,false);
  const m=await b.evaluate(READ);
  assert.deepEqual(over(m),[],"the bridge screen stays within the reading budget: "+over(m).join("; "));
  await typeBridge(b,"שלוש מילים בלבד");
  assert.equal((await bridge(b)).go,false,"three words are not a case");
  await typeBridge(b,CASE);
  assert.equal((await bridge(b)).go,true);
  await a.click(COPY.bridgeGo);
  s=await bridge(b);
  assert.notEqual(s.view,"clarify","the answer went through the engine and a direction was found");
  assert.ok(s.names>0,"the directions screen names what the person does");
  assert.ok(s.fit>0,"with the two buttons under the name");
  assert.equal(s.marks,0,"the bridge is gone");
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});
test("with the flag on, the bridge is asked once: an answer with no case goes on to the usual question",opts,async()=>{
 const b=await openBrowser();
 try{
  const a=await toBridge(b,"other");
  let s=await bridge(b);
  assert.equal(s.q,COPY.bridge,"something else gets the general question");
  assert.equal(s.echo,"","and no line, as on its first question");
  await typeBridge(b,NO_CASE_AGAIN);
  await a.click(COPY.bridgeGo);
  s=await bridge(b);
  assert.equal(s.view,"clarify");
  assert.equal(s.q,USUAL_Q,"the usual question, not the bridge again");
  assert.equal(s.marks,0);
  assert.equal(s.fixedOpen,3,"with the three fixed actions in the open");
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});
test("measured: the bridge is sent as one closed code, and the words are in no batch",opts,async()=>{
 const b=await openBrowser();
 try{
  await b.send("Page.addScriptToEvaluateOnNewDocument",{source:KEEP_SENT});
  const a=await toBridge(b,"price","pain=1&measure=test");
  await typeBridge(b,CASE);
  await a.click(COPY.bridgeGo);
  await new Promise(r=>setTimeout(r,1800));
  const sent=await b.evaluate(`window.__sent`);
  const events=sent.flatMap(x=>x.e.map(([f,v])=>f+":"+v));
  for(const e of ["pain:price","bridge:go"])assert.ok(events.includes(e),e+" in "+events.join(","));
  for(const x of sent)assert.ok(validatePayload(x),"every batch passes the server's check");
  for(const w of ["מדריך","למנהלת","להבין"])assert.ok(!JSON.stringify(sent).includes(w),"none of the person's words is in what was sent: "+w);
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close();}
});
