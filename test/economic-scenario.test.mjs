import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {CRITERIA,ERRORS,FIXED,KINDS,LIMITS,ONE_MONTH,REACH,TITLE,UNKNOWN,WAYS,basePhrase,flips,toFit,freshPlan,headline,hourMustEarn,inputFor,kindsFor,leftOut,parseAmount,parseCount,parseHours,planLines,pointTo,readPlan,requirements,results,scenario,verdict,withWay,spoken,atPaid} from "../economic-scenario.js";

// Frozen before the code was written: docs/release-readiness/economic-spec.md
const frozen=JSON.parse(await readFile(new URL("../docs/release-readiness/scenarios-2026-12-17.json",import.meta.url),"utf8"));
const FORBIDDEN=/מובטח|בטוח|תרוויח|צפוי|הכנסה של|סיכוי|הסתברות|אחוז|%/;
const NUMBERS=["customers","price","revenue","contribution","month_hours","total_hours","hourly","capacity"];

test("every frozen calculation comes out exactly as it was worked out by hand",()=>{
 assert.equal(frozen.economics.length,16);
 for(const c of frozen.economics){const r=scenario(c.input);for(const [k,v] of Object.entries(c.expect))assert.equal(r[k],v,c.id+" "+k);}
});

test("a number that cannot be a number stops the calculation and names the field",()=>{
 const good={goal:6000,price:1500,hours:5,available:6};
 for(const [k,bad] of [["goal",-1],["goal",0],["price",0],["hours",0],["hours",-2],["costs",-5],["available",NaN],["available",Infinity],["customers",2.5],["customers",0],["sales","6"]]){
  const r=scenario({...good,[k]:bad});assert.equal(r.status,"invalid",k+" "+bad);assert.equal(r.field,k);for(const n of NUMBERS)assert.equal(r[n],null,k+" "+n);
 }
 for(const input of [undefined,null,{},{goal:5000},{price:400},{customers:3},{available:6,hours:2}])assert.equal(scenario(input).status,"missing");
});

test("on thousands of made-up inputs nothing is infinite, negative or inconsistent, and the turning points really turn the answer",()=>{
 let seed=20261217;const next=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%n;},maybe=(p,f)=>next(100)<p?f():null;
 const seen=new Set();let turned=0,priced=0,costed=0;
 for(let i=0;i<6000;i++){
  const input={goal:maybe(85,()=>500+next(30000)),price:maybe(50,()=>50+next(6000)),customers:maybe(45,()=>1+next(20)),hours:maybe(75,()=>(1+next(400))/10),costs:maybe(30,()=>next(900)),sales:maybe(35,()=>next(20)),admin:maybe(25,()=>next(8)),acquisition:maybe(25,()=>next(1500)),available:maybe(75,()=>next(40))};
  const r=scenario(input),f=flips(input);seen.add(r.status);
  for(const n of NUMBERS)if(r[n]!==null)assert.ok(Number.isFinite(r[n]),n+" "+JSON.stringify(input));
  if(r.price===null){assert.equal(r.status,"missing");continue;}
  assert.ok(Number.isInteger(r.customers)&&r.customers>=1);assert.ok(r.capacity===null||r.capacity>=0);
  assert.ok(Math.abs(r.revenue-r.price*r.customers)<.01);assert.ok(r.contribution<=r.revenue);
  if(input.goal!==null&&(input.price===null||input.customers===null))assert.ok(r.revenue>=input.goal-.01,"the calculated half must reach the amount");
  if(f.max_hours>0&&r.contribution>0){const at=scenario({...input,hours:f.max_hours,price:r.price,customers:r.customers});assert.equal(at.status,"fits",JSON.stringify(input));const over=scenario({...input,hours:f.max_hours+.11,price:r.price,customers:r.customers});assert.equal(over.status,"over_time",JSON.stringify(input));turned++;}
  if(f.price_to_fit){const at=scenario({...input,price:f.price_to_fit,customers:null});assert.ok(["fits","loss"].includes(at.status),JSON.stringify(input));priced++;}
  if(f.customers_after_costs){const at=scenario({...input,price:r.price,customers:f.customers_after_costs});assert.ok(at.contribution>=input.goal-.01,JSON.stringify(input));if(f.customers_after_costs>1)assert.ok(scenario({...input,price:r.price,customers:f.customers_after_costs-1}).contribution<input.goal);costed++;}
 }
 assert.deepEqual([...seen].sort(),["fits","loss","missing","no_time","over_time","unknown_time"]);assert.ok(turned>500&&priced>100&&costed>300,[turned,priced,costed].join(" "));
});

test("what would make it fit still leaves the amount after the expenses, and that is the number on the screen",()=>{
 let seed=77;const next=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%n;};let priced=0,timed=0,plain=0;
 for(let i=0;i<4000;i++){
  const input={goal:800+next(20000),price:null,customers:1+next(20),hours:1+next(30),costs:next(3)?next(700):null,sales:next(8),admin:null,acquisition:next(3)?null:next(900),available:1+next(30)};
  const r=scenario(input),at=toFit(input);
  if(r.status!=="over_time"){assert.deepEqual(at,{price:null,hours:null});continue;}
  if(at.price){const s=scenario({...input,price:at.price,customers:r.capacity});assert.equal(s.status,"fits");assert.ok(s.contribution>=input.goal-.01,JSON.stringify(input));assert.ok(scenario({...input,price:at.price-1,customers:r.capacity}).contribution<input.goal,"one shekel less is not enough");priced++;}
  if(at.price&&!input.costs&&!input.acquisition){assert.equal(at.price,flips(input).price_to_fit);plain++;}
  if(at.hours){const need=Math.max(r.customers,flips(input).customers_after_costs??0),s=scenario({...input,hours:at.hours,price:r.price,customers:need});assert.equal(s.status,"fits",JSON.stringify(input));assert.ok(s.contribution>=input.goal-.01,JSON.stringify(input));timed++;}
 }
 assert.ok(priced>300&&timed>300&&plain>50,[priced,timed,plain].join(" "));
 // 4 customers fit in the hours. Each has to leave 2,500 and a one-time 200, divided by 4, on top of an expense of 100.
 const plan={...freshPlan({goal:2500,available:5}),way:"ready",sales:1,costs:100,acquisition:200};plan.rows.ready.hours=5;
 assert.match(verdict(plan,"ready").turn,/מחיר של 775 ₪ לכל לקוח/);
});

test("a field accepts one number the way people write it, and never guesses from a range or a word",()=>{
 for(const [raw,value] of [["6000",6000],["6,000",6000],["6,000 ₪",6000],["6 אלף",6000],['12,500 ש"ח',12500],["3000 שקל בחודש",3000],[" 450.50 ",450.5],["",null],["   ",null]])assert.deepEqual(parseAmount(raw),{value,error:""},raw);
 for(const [raw,error] of [["5-7 אלף","number"],["הרבה","number"],["-300","number"],["6,00","number"],["0","zero"],["בערך 5000","number"],["9000000","big"],["1e5","number"]])assert.deepEqual(parseAmount(raw),{value:null,error},raw);
 for(const [raw,value] of [["6",6],["2.5",2.5],["6 שעות",6],["0",0],["",null],["168",168]])assert.deepEqual(parseHours(raw),{value,error:""},raw);
 for(const [raw,error] of [["-3","number"],["200","week"],["6-8","number"],["ערב","number"]])assert.deepEqual(parseHours(raw),{value:null,error},raw);
 assert.deepEqual(parseHours("0","hours"),{value:null,error:"zero"});assert.deepEqual(parseCount("3"),{value:3,error:""});assert.equal(parseCount("2.5").error,"whole");assert.equal(parseCount("0").error,"zero");
 for(const e of ["number","whole","zero","big","week"])assert.ok(ERRORS[e]);
 for(const c of frozen.missing.filter(x=>x.input)){const g=parseAmount(c.input.goal),h=parseHours(c.input.hours);assert.equal(Boolean(g.error||h.error),c.expect==="invalid",c.id);}
});

test("without an amount the ways stay in words, and without hours nothing claims to fit",()=>{
 const none=freshPlan({available:6}),amount=freshPlan({goal:6000});
 for(const w of WAYS){
  assert.deepEqual(requirements(none,w.id),[],"no price without an amount");
  const keys=requirements(amount,w.id).map(x=>x.key);assert.deepEqual(keys,["customers","price"]);
  const v=verdict(amount,w.id);assert.equal(v.status,"unknown_time");assert.doesNotMatch(v.say,/לפי מה שכתבתם זה נכנס/);assert.equal(v.buyer,"");
 }
 assert.equal(headline(none),"");assert.equal(headline(amount),"");assert.equal(hourMustEarn(3000,5),139);assert.equal(hourMustEarn(3000,0),null);
 assert.match(headline(freshPlan({goal:3000,available:5})),/^3,000 ₪ בחודש, ב-5 שעות בשבוע: כל שעה צריכה להכניס לפחות 139 ₪/);
});

test("every number names where it came from, and typing one changes its name",()=>{
 const plan=freshPlan({goal:6000,available:6});
 assert.deepEqual(kindsFor(plan,"with"),{price:"derived",customers:"assumed"});
 assert.deepEqual(requirements(plan,"with").map(x=>[x.key,x.text,x.kind]),[["customers","3","assumed"],["price","2,000 ₪","derived"],["max_hours","8.6","derived"]]);
 plan.rows.with.customers=4;assert.equal(kindsFor(plan,"with").customers,"told");assert.equal(scenario(inputFor(plan,"with")).price,1500);
 plan.rows.with.customers=null;plan.rows.with.price=900;assert.deepEqual(kindsFor(plan,"with"),{price:"told",customers:"derived"});assert.equal(scenario(inputFor(plan,"with")).customers,7);
 plan.rows.with.hours=3;plan.way="with";
 for(const line of planLines(plan))if(/\d/.test(line)&&/: [\d,.]+( ₪)?/.test(line)&&!/^(זה|לפי|כדי|אחרי|עד)/.test(line))assert.match(line,/\((כתבתם|הנחה, אפשר לשנות|חישוב)\)$/,line);
 assert.deepEqual(Object.values(KINDS),["כתבתם","מקור","הנחה, אפשר לשנות","חישוב"]);
});

test("counterfactuals: one changed number moves what it should and leaves the rest",()=>{
 const cases=frozen.counterfactuals.filter(c=>c.base.economics);assert.equal(cases.length,6);
 for(const c of cases){const a=scenario(c.base.economics),b=scenario({...c.base.economics,...c.change});for(const k of c.expect.must_change||[])assert.notEqual(a[k],b[k],c.id+" "+k);for(const k of c.expect.must_not_change||[])assert.equal(a[k],b[k],c.id+" "+k);}
 const ways=frozen.counterfactuals.filter(c=>c.base.ways);assert.equal(ways.length,4);
 for(const c of ways){const a=c.base.ways,b={...a,...c.change};assert.notEqual(pointTo(a.criterion,a).first,pointTo(b.criterion,b).first,c.id);}
 const one=WAYS.find(w=>w.id==="for"),other=WAYS.find(w=>w.id==="ready");assert.notEqual(one.test,other.test);assert.notEqual(one.deciding,other.deciding);assert.notEqual(withWay("חוברת",one.id),withWay("חוברת",other.id));
});

test("what matters most points to one way with a reason and a condition that turns it, or says what is missing",()=>{
 const expected={fast:"for",noinvest:"with",known:"for",steady:"with"};
 for(const c of CRITERIA){const p=pointTo(c.id,{reach:"many",plan:freshPlan({goal:6000,available:6})});if(expected[c.id])assert.equal(p.first,expected[c.id]);if(p.first){assert.ok(p.reason&&p.turns);assert.equal(p.ask,"");}else assert.ok(p.ask);}
 assert.equal(pointTo("hours",{reach:"many"}).first,"ready");assert.equal(pointTo("hours",{reach:"few"}).first,"with");assert.match(pointTo("hours").ask,/לכמה אנשים/);
 const plan=freshPlan({goal:6000,available:10});assert.match(pointTo("perhour",{plan}).ask,/כמה שעות/);plan.rows.for.hours=30;assert.equal(pointTo("perhour",{plan}).first,"");
 plan.rows.ready.hours=1;assert.equal(pointTo("perhour",{plan}).first,"ready");plan.rows.ready.hours=4;assert.equal(pointTo("perhour",{plan}).first,"for","the numbers decide, not the order of the ways");
 assert.equal(pointTo("other").first,"");assert.equal(REACH.length,2);
});

test("enough hours come with what each customer would have to pay, and no other answer claims it",()=>{
 const plan=(over={},row={})=>{const p=Object.assign(freshPlan({goal:12000,available:3}),over);p.way="with";Object.assign(p.rows.with,{customers:1,hours:10,...row});return p;};
 const one=verdict(plan(),"with");assert.equal(one.status,"work_only");assert.equal(one.buyer,"כדי להגיע ל-12,000 ₪ בחודש, לקוח אחד צריך לשלם 12,000 ₪ על 10 שעות עבודה שלכם, 1,200 ₪ לשעה. אם משלמים פעם אחת, אלה 12 לקוחות חדשים בשנה. זה עוד לא נבדק מול קונה.");
 const three=verdict(plan({goal:3000,available:5},{customers:3,hours:1}),"with");assert.equal(three.buyer,"כדי להגיע ל-3,000 ₪ בחודש, כל אחד מ-3 לקוחות צריך לשלם 1,000 ₪ על שעה אחת של עבודה שלכם. אם משלמים פעם אחת, אלה 36 לקוחות חדשים בשנה. זה עוד לא נבדק מול קונה.");
 assert.ok(planLines(plan()).includes(one.buyer),"it goes into the copy that is taken away");
 for(const [p,status] of [[plan({},{hours:null}),"unknown_time"],[plan({},{hours:40}),"over_time"],[plan({costs:13000}),"loss"],[plan({available:0}),"no_time"],[plan({goal:null}),"missing"]]){const v=verdict(p,"with");assert.equal(v.status,status);assert.equal(v.buyer,"",status);}
 assert.equal(verdict(plan(),"with",false).buyer,"","variant B speaks of no hours");
 // What it asks of a buyer is read before whether the hours are enough: that part nobody has checked. In every other answer the problem comes first.
 for(const p of [plan(),plan({goal:3000,available:5,sales:4},{customers:3,hours:1})]){const v=verdict(p,"with"),said=spoken(v);assert.ok(["fits","work_only"].includes(v.status));assert.equal(said[0],v.buyer);assert.equal(said[1],v.say);assert.ok(!said.slice(1).includes(v.buyer));}
 for(const p of [plan({},{hours:40}),plan({costs:13000}),plan({available:0})])assert.equal(spoken(verdict(p,"with"))[0],verdict(p,"with").say);
 assert.match(verdict(plan({goal:null},{customers:2,price:500,hours:4}),"with").buyer,/^לפי המספרים האלה, כל אחד מ-2 לקוחות בחודש צריך לשלם 500 ₪ על 4 שעות עבודה שלכם, 125 ₪ לשעה/);
assert.doesNotMatch(one.buyer+three.buyer,/יקר|זול|סביר|הוגן|מקובל|ריאלי/);
});

test("it fits only when the sum is left after the costs and finding customers has its own hours",()=>{
 const plan=(over={},row={})=>{const p=Object.assign(freshPlan({goal:3000,available:5}),over);p.way="with";Object.assign(p.rows.with,{hours:4,...row});return p;},read=(over,row)=>verdict(plan(over,row),"with");
 // Nothing was written about finding customers: the answer counts the work alone and says what is left.
 const alone=read();assert.equal(alone.status,"work_only");assert.equal(alone.say,"העבודה עצמה לוקחת 12 מתוך 21.6 שעות בחודש. לחיפוש לקוחות ולניהול נשארות 9.6 שעות.");assert.equal(alone.turn,"אם לקוח אחד ייקח יותר מ-7.2 שעות, גם העבודה עצמה לא תיכנס.");
 assert.match(read({},{hours:7}).say,/נשארת פחות משעה\.$/);assert.match(read({available:3},{customers:1,hours:13}).say,/לא נשאר זמן\.$/);assert.match(read({admin:2}).say,/^העבודה והניהול לוקחים 14 מתוך 21\.6 שעות בחודש\. לחיפוש לקוחות נשארות 7\.6 שעות\.$/);
 const both=read({sales:5});assert.equal(both.status,"fits");assert.equal(both.say,"אם זה מתקיים, השעות מספיקות, כולל חיפוש לקוחות: 17 מתוך 21.6 שעות בחודש.");
 assert.match(read({sales:0}).say,/בלי שעות לחיפוש לקוחות: 12 מתוך/);assert.equal(read({sales:12}).status,"over_time");
 // A price of 1,500 against a wanted 12,000 is not a fit, however few hours it takes.
 const low=read({goal:12000},{customers:3,price:1500});assert.equal(low.status,"short");assert.equal(low.say,"העבודה עצמה נכנסת בשעות שלכם, אבל הסכום שכתבתם לא יוצא: חסרים 7,500 ₪ בחודש.");assert.equal(low.turn,"כדי שהוא ייצא: מחיר של 4,000 ₪ לכל לקוח, או 8 לקוחות באותו מחיר. ל-8 לקוחות צריך 32 שעות בחודש, ויש לכם 21.6.");
 const costs=read({costs:500,sales:2});assert.equal(costs.status,"short");assert.equal(costs.say,"השעות מספיקות, אבל הסכום שכתבתם לא יוצא: אחרי ההוצאות חסרים 1,500 ₪ בחודש.");assert.equal(costs.turn,"כדי שהוא ייצא: מחיר של 1,500 ₪ לכל לקוח, או 6 לקוחות באותו מחיר. ל-6 לקוחות צריך 26 שעות בחודש, ויש לכם 21.6.");
 // What the two repairs promise is what the calculation gives when they are typed in.
 for(const [over,row] of [[{goal:12000},{customers:3,price:4000}],[{goal:12000,available:9},{customers:8,price:1500}],[{costs:500,sales:2},{price:1500,customers:3}]])assert.notEqual(read(over,row).status,"short");
 const label=(over,key)=>[...requirements(plan(over,{hours:null}),"with"),...results(plan(over),"with")].find(x=>x.key===key).label;
 assert.match(label({},"max_hours"),/לפני חיפוש לקוחות$/);assert.match(label({},"hourly"),/לפני חיפוש לקוחות$/);assert.match(label({sales:5},"hourly"),/כולל חיפוש לקוחות$/);assert.equal(label({sales:5},"max_hours"),"לכל היותר שעות ללקוח");
});

test("variant B leaves hours and costs out of every line",()=>{
 const plan=freshPlan({goal:6000,available:2});plan.way="ready";plan.rows.ready.hours=5;plan.sales=3;
 assert.deepEqual(requirements(plan,"ready",false).map(x=>x.key),["customers","price"]);assert.equal(verdict(plan,"ready",false).say,"");
 assert.doesNotMatch(planLines(plan,false).join("\n"),/שעות/);assert.match(planLines(plan).join("\n"),/זה לא נכנס בשעות/);
});

test("no wording promises income, and the fixed lines say what is not known",()=>{
 const lines=[TITLE,UNKNOWN,...FIXED,...Object.values(ERRORS),...WAYS.flatMap(w=>[w.label,w.line,w.deciding,w.ask,w.test,w.suffix]),...CRITERIA.map(c=>c.label)];
 const plan=()=>freshPlan({goal:6000,available:6});const shapes=[p=>{p.rows.for.hours=10;},p=>{p.rows.for.hours=60;},p=>{p.costs=7000;},p=>{p.sales=30;},p=>{p.available=0;},p=>{p.goal=null;},p=>{p.rows.for.price=500;p.rows.for.customers=2;},p=>{p.costs=500;p.acquisition=700;p.rows.for.hours=4;}];
 for(const shape of shapes)for(const w of WAYS){const p=plan();p.way=w.id;shape(p);const v=verdict(p,w.id);lines.push(headline(p),v.say,v.turn,...planLines(p),...results(p,w.id).map(x=>x.label));assert.ok(v.say,"every state has a sentence");}
 for(const c of CRITERIA)for(const reach of ["","few","many"]){const p=pointTo(c.id,{reach,plan:plan()});lines.push(p.reason,p.turns,p.ask);}
 for(const line of lines){assert.doesNotMatch(line,FORBIDDEN,line);assert.doesNotMatch(line,/[!—“”]|NaN|undefined|null|Infinity/,line);}
 assert.match(FIXED.join(" "),/אין לנו מקור למחירי שוק/);assert.match(FIXED.join(" "),/מה עוד לא ידוע/);assert.match(FIXED[0],/מספר לקוחות שלא שיניתם הוא הנחה שלנו/);assert.match(ONE_MONTH,/לפני מסים/);
 // The one line that stays in view beside the numbers carries the three limits that change a decision.
 assert.match(UNKNOWN,/עוד לא ידוע אם מישהו ישלם/);assert.match(UNKNOWN,/אין לנו מקור למחירי שוק/);assert.match(UNKNOWN,/לפני מסים/);
});

test("the way joins what is offered once, and can be taken back",()=>{
 const offer="דף שמכין לריאיון עבודה";
 for(const w of WAYS){const one=withWay(offer,w.id);assert.equal(one,offer+w.suffix);assert.equal(withWay(one,w.id),one);assert.equal(basePhrase(one),offer);for(const other of WAYS)assert.equal(withWay(one,other.id),offer+other.suffix);}
 assert.equal(withWay("", "for"),"");assert.equal(withWay(offer+".","with"),offer+WAYS[1].suffix);assert.equal(withWay(offer,"none"),offer);
});

test("a saved plan comes back, and an edited file cannot bring in anything else",()=>{
 const plan=freshPlan({goal:6000,available:6,goalQuote:"עוד 6,000 בחודש"});plan.way="with";plan.criterion="hours";plan.reach="few";plan.rows.with.hours=5;plan.costs=0;
 assert.deepEqual(readPlan(JSON.parse(JSON.stringify(plan))),plan);
 for(const bad of [null,undefined,"x",7,[],[1]])assert.equal(readPlan(bad),null);
 const dirty=readPlan({goal:"6000",available:500,way:"gold",criterion:"rich",reach:"all",costs:-3,price:99,rows:{for:{customers:2.5,price:-1,hours:0},with:"x",extra:{price:5}},goalQuote:"א".repeat(400),html:"<b>"});
 assert.equal(dirty.goal,null);assert.equal(dirty.available,null);assert.equal(dirty.way,"");assert.equal(dirty.criterion,"");assert.equal(dirty.costs,null);assert.deepEqual(dirty.rows.for,{customers:null,price:null,hours:null});assert.equal(dirty.goalQuote.length,120);
 assert.deepEqual(Object.keys(dirty).sort(),Object.keys(freshPlan()).sort());assert.ok(LIMITS.available===168);
 assert.deepEqual(leftOut(freshPlan()),["הוצאה ללקוח","שעות לחיפוש לקוחות","שעות לניהול","שיווק וכלים"]);assert.deepEqual(leftOut({...freshPlan(),costs:0,sales:2,admin:0,acquisition:0}),[]);
});

test("a sum somebody already paid is shown for what it gives in the hours there are, and never as the next price",()=>{
 const plan=(over={},row={})=>{const p=freshPlan({goal:2500,available:5,paid:600,paidQuote:"שילם לי 600 שקל",...over});p.way="ready";p.sales=1;Object.assign(p.rows.ready,{hours:5,...row});return p;},line=(over,row)=>verdict(plan(over,row),"ready").paid;
 const END=" זה תשלום אחד. הוא לא אומר מה אחרים ישלמו.";
 assert.equal(line(),"במחיר שכבר שילמו לכם, 600 ₪ (כתבתם), השעות שלכם מספיקות ל-4 לקוחות, שהם 2,400 ₪ בחודש: 100 ₪ פחות מהסכום שכתבתם."+END);
 assert.equal(line({goal:1000}),"במחיר שכבר שילמו לכם, 600 ₪ (כתבתם), הסכום שכתבתם דורש 2 לקוחות בחודש, ויש לכם שעות ל-4."+END);
 assert.equal(line({},{hours:null}),"במחיר שכבר שילמו לכם, 600 ₪ (כתבתם), הסכום שכתבתם דורש 5 לקוחות בחודש."+END);
 assert.equal(line({available:1.5},{hours:5}),"במחיר שכבר שילמו לכם, 600 ₪ (כתבתם), השעות שלכם מספיקות ללקוח אחד, שהם 600 ₪ בחודש: 1,900 ₪ פחות מהסכום שכתבתם."+END);
 // Nothing to add: no such sum, the same price is already in the calculation, no room for one customer, or nothing is left of it after the costs.
 for(const [over,row] of [[{paid:null}],[{},{price:600}],[{available:1}]])assert.equal(line(over,row),"",JSON.stringify([over,row]));
 const p=plan();p.costs=600;assert.equal(atPaid(p,"ready"),"");
 // It changes no number of the calculation and it survives the saved copy. It is read last when something does not fit, and first when the hours are enough.
 const bare=plan({paid:null});assert.deepEqual(requirements(plan(),"ready"),requirements(bare,"ready"));assert.deepEqual(results(plan(),"ready"),results(bare,"ready"));
 for(const k of ["status","say","buyer","turn"])assert.equal(verdict(plan(),"ready")[k],verdict(bare,"ready")[k]);
 const back=readPlan(JSON.parse(JSON.stringify(plan())));assert.equal(back.paid,600);assert.equal(back.paidQuote,"שילם לי 600 שקל");assert.equal(verdict(plan(),"ready").status,"over_time");assert.equal(spoken(verdict(plan(),"ready")).at(-1),line());
 const roomy=plan({available:20}),calm=verdict(roomy,"ready");assert.equal(calm.status,"fits");assert.deepEqual(spoken(calm),[line({available:20}),calm.buyer,calm.say,calm.turn]);assert.ok(calm.paid&&calm.buyer&&calm.say&&calm.turn);
 assert.equal(readPlan({...JSON.parse(JSON.stringify(plan())),paid:"abc"}).paid,null);
});

test("a typed price that does not fit the hours comes with what does fit",()=>{
 const plan=(row={})=>{const p=freshPlan({goal:2500,available:5});p.way="ready";p.sales=1;Object.assign(p.rows.ready,{hours:5,price:600,...row});return p;};
 const v=verdict(plan(),"ready");assert.equal(v.status,"over_time");assert.equal(v.buyer,"מה שכן נכנס בשעות שלכם: 4 לקוחות ב-600 ₪ כל אחד, שהם 2,400 ₪ בחודש, 100 ₪ פחות מהסכום שכתבתם.");
 assert.equal(verdict(plan({price:null}),"ready").buyer,"","a price that only the sum dictates says nothing about what fits");
 assert.equal(verdict(plan({hours:40}),"ready").buyer,"","no room for one");
});
