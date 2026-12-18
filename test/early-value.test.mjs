import assert from "node:assert/strict";
import test from "node:test";
import {PILOT_FLAGS,pilotSearch} from "../pilot-link.js";
import {calendarFile} from "../calendar-file.js";
import {applyWay,basePhrase,freshPlan,planText,readPlan,TITLE,verdict,WAYS} from "../economic-scenario.js";
import {outcomeOptions,captureOutcome,applyOutcome,outcomePlan} from "../action-outcome.js";
import {firstTest,priceReminder,whyChange} from "../early-value-view.js";
import {messageFor} from "../first-message.js";
import {buyerStep,PAYER_STEP,FIND_BUYER} from "../payer-search.js";
import {app,approved} from "./_proposal.mjs";
import {ACTION_PREFIXES} from "../measure.js";
import vm from "node:vm";

const journey=(over={})=>({confirmed:true,deliverable:"לבנות תהליך קליטה",buyer:"מנהלת של רשת חנויות",pain:"כל מנהל קלט אחרת",source:"בניתי תהליך קליטה",supportMode:"explore",access:"direct",demand:"known",ability:{x:1},price:"900",uxDecision:"check",uxSaved:true,uxCompleted:true,outreach:null,uxTrace:{direction:"לבנות תהליך קליטה",other:1},...over});
const filled=(way="with",over={})=>{const p=freshPlan({goal:3000,available:5});p.way=way;p.rows[way].hours=4;return Object.assign(p,over);};

test("the short link opens the new path, and an address that already says something wins",()=>{
 const q=s=>Object.fromEntries(new URLSearchParams(pilotSearch(s)));
 assert.deepEqual(q("?pilot=1"),{pilot:"1",...PILOT_FLAGS});
 assert.equal(q("?pilot=1&econ=a").econ,"a");assert.equal(q("?pilot=1&econ=b").econ,"b");assert.equal(q("?pilot=1&own=0").own,"0");
 for(const s of ["","?ux=1","?pilot=0","?pilot=true","?own=1&econ=c"])assert.equal(pilotSearch(s),"",s);
 assert.equal(pilotSearch("?pilot=1&"+new URLSearchParams(PILOT_FLAGS)),"","nothing to add, nothing to rewrite");
});
test("the short link never switches on Claude, measurement or a demo",()=>{
 for(const k of ["model","measure","demo","gate","history"])assert.equal(Object.hasOwn(PILOT_FLAGS,k),false,k);
 assert.ok(!/model|measure|demo/.test(pilotSearch("?pilot=1")));
});

test("the calendar file has real line breaks, UTC times, escaped text and short lines",()=>{
 const title="בדיקה; ראשונה, עם אדם אחד",description="שורה ראשונה\nשורה שנייה עם טקסט ארוך מאוד בעברית כדי שהקובץ יצטרך לקפל אותה לכמה שורות קצרות";
 const text=calendarFile({start:new Date("2026-12-21T08:30:00Z"),title,description,uid:"a@b",now:new Date("2026-12-17T10:00:00.123Z")});
 assert.ok(!text.includes("\\r"),"no written-out line breaks");assert.ok(text.endsWith("END:VCALENDAR\r\n"));
 assert.ok(!/[^\r]\n/.test(text),"every line ends with CRLF");
 for(const line of text.split("\r\n"))assert.ok(Buffer.byteLength(line)<=75,line);
 const whole=text.replace(/\r\n /g,"");
 assert.match(whole,/DTSTART:20261221T083000Z\r\nDTEND:20261221T084500Z/);assert.match(whole,/DTSTAMP:20261217T100000Z/);
 assert.ok(whole.includes(String.raw`SUMMARY:בדיקה\; ראשונה\, עם אדם אחד`));assert.ok(whole.includes(String.raw`DESCRIPTION:שורה ראשונה\nשורה שנייה`));
});

test("choosing a way changes the offer, and drops only what rested on the old wording",()=>{
 const j=journey({outreach:"היי, אפשר לבנות תהליך קליטה אצלכם?"});const base=basePhrase(j.deliverable);
 assert.equal(applyWay(j,filled("with"),base),true);
 assert.ok(j.deliverable.startsWith("לבנות תהליך קליטה"));assert.notEqual(j.deliverable,"לבנות תהליך קליטה");
 assert.equal(j.outreach,null);assert.equal(j.ability,null);assert.equal(j.price,"");assert.equal(j.uxDecision,"");assert.equal(j.uxSaved,false);assert.equal(j.uxCompleted,false);
 for(const [k,v] of Object.entries({buyer:"מנהלת של רשת חנויות",pain:"כל מנהל קלט אחרת",access:"direct",demand:"known",source:"בניתי תהליך קליטה"}))assert.equal(j[k],v,k);
 assert.deepEqual(j.uxTrace,{direction:j.deliverable,other:1});assert.equal(basePhrase(j.deliverable),base,"a second choice starts from the same direction");
});
test("the same way again changes nothing, and a message in the person's own words stays",()=>{
 const j=journey();const base=basePhrase(j.deliverable);applyWay(j,filled("with"),base);
 Object.assign(j,{uxDecision:"check",uxSaved:true,ability:{x:2},price:"1100",outreach:"היי, מה שלומך?"});
 assert.equal(applyWay(j,filled("with"),base),false);assert.equal(j.uxDecision,"check");assert.equal(j.price,"1100");assert.deepEqual(j.ability,{x:2});
 assert.equal(applyWay(j,filled("ready"),base),true);assert.equal(j.outreach,"היי, מה שלומך?");
});

test("the copy that is taken away says what the numbers are, line by line",()=>{
 const text=planText(filled("with"));assert.ok(text.startsWith(TITLE+"."));
 const numbers=text.split("\n").slice(1).filter(l=>/\d/.test(l)&&/: /.test(l)&&!/^(לפי מה|זה יפסיק|מה מכריע|בדיקה ראשונה|הדרך)/.test(l));
 assert.ok(numbers.length>=6);for(const l of numbers)assert.match(l,/\((כתבתם|חישוב|הנחה, אפשר לשנות)\)$/,l);
 assert.equal(planText(freshPlan()),"","nothing chosen, nothing written");assert.equal(planText(null),"");
 assert.ok(!/שעות/.test(planText(filled("with"),false).split("\n").filter(l=>!/^(מה מכריע|בדיקה ראשונה)/.test(l)).join("\n")),"variant B has no hours");
});
test("the number from the calculation is only a reminder, with its origin, and needs a chosen way",()=>{
 assert.match(priceReminder(readPlan(filled("with"))),/1,000 ₪ ללקוח \(חישוב\)\. זה מה שאתם צריכים\. מה הקונה ישלם עוד לא ידוע\./);
 assert.equal(priceReminder(null),"");assert.equal(priceReminder(freshPlan({goal:3000})),"");
 // What was really paid comes first, also before a way is chosen. A price that does not fit in the hours is not repeated as if it were enough.
 const own=(row={},more={})=>{const p={...freshPlan({goal:2500,available:5,...more}),way:"ready",sales:1};Object.assign(p.rows.ready,{hours:5,...row});return p;};
 assert.equal(priceReminder(own({},{paid:600})),"על עבודה כזאת כבר שילמו לכם 600 ₪ (כתבתם). כדי להגיע לסכום שרציתם בשעות שיש לכם צריך 625 ₪ ללקוח (חישוב). זה מה שאתם צריכים. מה הקונה ישלם עוד לא ידוע.");
 assert.equal(priceReminder(freshPlan({goal:3000,paid:600})),"על עבודה כזאת כבר שילמו לכם 600 ₪ (כתבתם).");
 assert.ok(!/כבר שילמו/.test(priceReminder(own())));assert.ok(!/209/.test(priceReminder(own())));
 assert.equal(priceReminder(own({price:300})),"בחשבון שלכם כתבתם 300 ₪ ללקוח, וזה לא נכנס בשעות שיש לכם. זה מספר שלכם. מה הקונה ישלם עוד לא ידוע.");
 assert.match(priceReminder(own({hours:25},{available:3})),/^בחשבון שלכם יצא 209 ₪ ללקוח \(חישוב\), וזה לא נכנס בשעות שיש לכם\./);
 for(const w of WAYS)assert.ok(firstTest({way:w.id}).includes(w.test));assert.equal(firstTest(null),"");
});

test("the wider list of results is asked for explicitly, and the first list did not move",()=>{
 for(const mode of ["discovery","pilot","intro","locate","practice"]){
  const before=outcomeOptions(mode),wide=outcomeOptions(mode,true);
  assert.ok(before.every(x=>x.group===""),mode);assert.ok(before.every(x=>wide.some(y=>y.id===x.id&&y.label===x.label)),mode);
  if(!["discovery","pilot","locate"].includes(mode))assert.deepEqual(wide,before);
 }
 assert.deepEqual(outcomeOptions("discovery").map(x=>x.id),["pending","declined","need","unclear"]);
 // A search that a person runs alone can end with a sign, and stopping is one of its answers.
 assert.deepEqual(outcomeOptions("locate").map(x=>x.id),["found","none"]);assert.deepEqual(outcomeOptions("locate",true).map(x=>x.id),["found","none","signal","stopped"]);
 const ids=outcomeOptions("discovery",true).map(x=>x.id);for(const id of ["other_need","proof","meeting","price_asked","stopped","not_worth"])assert.ok(ids.includes(id),id);
 for(const id of ["price_asked","proof","proposal","paid","stopped","not_worth"])assert.ok(outcomeOptions("pilot",true).some(x=>x.id===id),id);
 const groups=outcomeOptions("pilot",true).map(x=>x.group);assert.equal(new Set(groups).size,groups.filter((g,i)=>g!==groups[i-1]).length,"each group appears once");
});
test("every reported result has a next step, what it teaches and what to take along, without new claims",()=>{
 for(const mode of ["discovery","pilot","intro","locate","practice"])for(const {id} of outcomeOptions(mode,true)){
  const j=journey(),kept={demand:j.demand,access:j.access,price:j.price,buyer:j.buyer};assert.ok(applyOutcome(j,mode,id),mode+id);
  const o=outcomePlan(j,mode);for(const k of ["next","learned","carry","summary","boundary"])assert.ok(o[k]?.length>12,mode+" "+id+" "+k);
  assert.ok(!/[!—]|מובטח|בוודאות|יש שוק|הוכחתם/.test(o.learned+o.carry+o.next),mode+" "+id);
  assert.deepEqual({demand:j.demand,access:j.access,price:j.price,buyer:j.buyer},kept,mode+" "+id);
 }
 assert.match((j=>{applyOutcome(j,"discovery","pending");return outcomePlan(j,"discovery").learned;})(journey()),/אי אפשר ללמוד/);
 assert.match((j=>{applyOutcome(j,"discovery","meeting");return outcomePlan(j,"discovery").learned;})(journey()),/עוד לא ביקוש/);
 assert.match((j=>{applyOutcome(j,"discovery","price_asked");return outcomePlan(j,"discovery").next;})(journey()),/אינה הסכמה לשלם/);
});
// The journey's own rules, cut from the proposed app.js and from the approved one.
const rules=(source,context)=>{
 const at=source.indexOf("const journeyState="),end=source.indexOf("function groupVisualMap(");assert.ok(at>0&&end>at,"journey rules not found");
 const c=vm.createContext(context);vm.runInContext(source.slice(at,end)+";globalThis.f={journeyState,journeyOutput,nextGap};",c);
 return (over={},state={})=>{const j=Object.assign(c.f.journeyState({origin:"existing",buyer:"מנהלת של רשת חנויות",deliverable:"תהליך קליטה",pain:"כל מנהל קלט אחרת",...state}),{confirmed:true,supportMode:"explore",access:"direct",price:"900",...over});return {o:JSON.parse(JSON.stringify(c.f.journeyOutput(j))),gap:c.f.nextGap(j)};};
};
const modern=on=>rules(app,{messageFor,PAYER_STEP,buyerStep,newPath:()=>on});
test("with the new path off, the proposed rules answer every state exactly like the approved ones",()=>{
 const now=rules(approved,{}),off=modern(false),bare=rules(app,{}),modes=new Set();let states=0;
 for(const supportMode of [null,"explore","grounded","practice"])for(const access of [null,"none","direct","intro"])for(const demand of [null,"unknown","known","asked","paid"])
  for(const buyer of ["","מנהלת של רשת חנויות"])for(const ability of [null,"tested","learned"])for(const confirmed of [true,false]){
   const over={supportMode,access,demand,ability,confirmed,supportEvidence:supportMode==="grounded"?"בניתי תהליך קליטה ומאז פחות עוזבים":"",supportLater:true},want=now(over,{buyer});
   assert.deepEqual(off(over,{buyer}),want,JSON.stringify(over));assert.deepEqual(bare(over,{buyer}),want,"and where the switch itself is missing: "+JSON.stringify(over));states++;modes.add(want.o.mode);
  }
 assert.equal(states,960);assert.deepEqual([...modes].sort(),["discovery","intro","locate","pilot","practice"],"every kind of step was compared");
});
test("someone who already asked, or already paid, is where the first conversation starts, and only on the new path",()=>{
 const on=modern(true),off=modern(false),cold=off({demand:"unknown"}).o;
 for(const demand of ["unknown","known",null]){const {o}=on({demand});assert.equal(o.next,cold.next,String(demand));assert.match(o.msg,/^היי, /);assert.ok(o.msg.includes("«כל מנהל קלט אחרת»"));assert.notEqual(o.msg,cold.msg);}
 const asked=on({demand:"asked"}).o,paid=on({demand:"paid"}).o;assert.match(asked.next,/קודם עם מי שכבר ביקש מכם עזרה/);assert.match(asked.msg,/^היי, ביקשת ממני פעם עזרה/);assert.match(paid.next,/קודם עם מי שכבר שילם לכם/);assert.match(paid.msg,/עבודה דומה/);
 for(const o of [asked,paid]){
  assert.equal(o.mode,"discovery");assert.equal(ACTION_PREFIXES.find(([start])=>o.next.startsWith(start))?.[1],"discovery","the step keeps its measured name");
  assert.match(o.next,/אם אתם פונים לאדם אחר, שנו את הפתיחה/);assert.ok(o.msg.includes("«כל מנהל קלט אחרת»"));assert.doesNotMatch(o.msg+o.next,/₪|מחיר|\d/);
 }
});
test("nobody to talk to: the step is a short search alone, with an audience or without one",()=>{
 const on=modern(true),off=modern(false);
 const far=on({access:"none",demand:null}).o,nobody=on({access:"none",demand:null},{buyer:""}).o;
 assert.deepEqual([far.mode,far.next,nobody.mode,nobody.next],["locate",PAYER_STEP,"locate",FIND_BUYER]);
 for(const {o} of [off({access:"none",demand:null}),off({access:"none",demand:null},{buyer:""})])assert.ok(![PAYER_STEP,FIND_BUYER].includes(o.next));
 for(const [text,otherwise] of [[PAYER_STEP,/לא מצאתם\?/],[FIND_BUYER,/אין למי לפנות\?/]]){assert.match(text,/רבע שעה/);assert.match(text,otherwise);assert.doesNotMatch(text,/[!—₪]|מובטח|יקנו/);}
});
test("with a reported need, the question about experience waits only for someone whose own sentence opened the way, and it does come",()=>{
 const on=modern(true),ready={supportMode:"explore",access:"direct"};
 assert.equal(on({...ready,demand:"unknown",supportLater:true}).gap,"ready","nobody asked yet, so nobody needs proof yet");
 for(const demand of ["asked","paid"]){assert.equal(on({...ready,demand,supportLater:true}).gap,"support",demand);assert.notEqual(on({...ready,demand,supportLater:false}).gap,"support","it is asked once");}
});

test("a payment cannot be reported for a conversation that only asked about a need",()=>{
 assert.equal(captureOutcome(journey(),"discovery","paid"),null);assert.equal(captureOutcome(journey(),"discovery","proposal"),null);assert.ok(captureOutcome(journey(),"pilot","paid"));
});
test("somebody who asked or paid, by the person's own words, comes before any search, and only on the new path",()=>{
 const on=modern(true),off=modern(false),asks="עוד שלושה ביקשו ממני אותו דבר",paid={value:250,quote:"שילם לי 250 שקל"},none={access:"none",demand:null};
 const asked=on({...none,asks,paid},{buyer:""}).o,back=on({...none,paid},{buyer:""}).o;
 assert.ok(asked.next.includes("«"+asks+"»"));assert.match(back.next,/למי שכבר שילם לכם/);
 for(const o of [asked,back]){assert.equal(o.mode,"locate");assert.doesNotMatch(o.next+(o.msg??""),/250|₪/);}
 assert.equal(on({...none,asks,paid}).o.next,PAYER_STEP,"somebody specific was named, so the step is about them");
 assert.deepEqual(off({...none,asks,paid},{buyer:""}).o,off(none,{buyer:""}).o);
});
test("whoever wants another direction is told which number does not fit, from their own calculation",()=>{
 const tight=freshPlan({goal:12000,available:3});tight.way="with";tight.rows.with.hours=6;
 const why=whyChange(tight,true);assert.match(why,/^לפי החשבון שלכם: /);assert.match(why,/\d/);assert.doesNotMatch(why,/[!—]|מובטח|צפוי/);
 assert.equal(whyChange(null),"");assert.equal(whyChange(freshPlan({goal:3000,available:5})),"","no way was chosen, so there is nothing to say");
 const state=(over={},row={},sales=1)=>{const p=Object.assign(freshPlan({goal:10000,available:3}),over);p.way="for";p.sales=sales;Object.assign(p.rows.for,{hours:2,...row});return p;},said=(p,hours=true)=>whyChange(p,hours).replace("לפי החשבון שלכם: ","");
 // The price somebody really paid is what does not reach the sum, although the hours for the assumed price are enough.
 const paid=state({paid:250,paidQuote:"שילם לי 250 שקל"});assert.equal(verdict(paid,"for").status,"fits");
 assert.equal(said(paid),"במחיר שכבר שילמו לכם, 250 ₪ (כתבתם), השעות שלכם מספיקות ל-6 לקוחות, שהם 1,500 ₪ בחודש: 8,500 ₪ פחות מהסכום שכתבתם. זה תשלום אחד. הוא לא אומר מה אחרים ישלמו. ");
 // Nothing was paid and the hours are enough: what is left to look at is what the sum asks of a buyer.
 assert.equal(said(state()),verdict(state(),"for").buyer+" ");assert.match(said(state()),/^כדי להגיע ל-10,000 ₪ בחודש, לקוח אחד צריך לשלם 10,000 ₪/);
 // Whatever the state, each sentence carries its own subject: the line is read where no other line of the calculation is seen.
 const seen=new Set();
 for(const p of [state(),paid,state({},{},null),state({},{hours:40}),state({available:0}),state({},{hours:null}),state({},{price:2000,customers:2}),state({costs:20000}),state({paid:250},{hours:40}),state({goal:null}),state({goal:null},{price:500})])for(const hours of [true,false]){
  const status=verdict(p,"for",hours).status,line=said(p,hours);seen.add(status);
  assert.doesNotMatch(line,/^(?:הן|הם|הוא|היא|כדי שהוא)\s/,status+": "+line);assert.doesNotMatch(line,/undefined|NaN|null|\s{2}/,status);if(["missing","invalid"].includes(status))assert.equal(line,"",status);
 }
 for(const k of ["fits","work_only","over_time","no_time","unknown_time","short","loss","missing"])assert.ok(seen.has(k),"a state that was checked: "+k);
});
