import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {CRITERIA,ERRORS,FIXED,KINDS,LIMITS,REACH,TITLE,WAYS,basePhrase,flips,freshPlan,headline,hourMustEarn,inputFor,kindsFor,leftOut,parseAmount,parseCount,parseHours,planLines,pointTo,readPlan,requirements,results,scenario,verdict,withWay} from "../economic-scenario.js";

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
  const v=verdict(amount,w.id);assert.equal(v.status,"unknown_time");assert.doesNotMatch(v.say,/זה נכנס:/);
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

test("variant B leaves hours and costs out of every line",()=>{
 const plan=freshPlan({goal:6000,available:2});plan.way="ready";plan.rows.ready.hours=5;plan.sales=3;
 assert.deepEqual(requirements(plan,"ready",false).map(x=>x.key),["customers","price"]);assert.equal(verdict(plan,"ready",false).say,"");
 assert.doesNotMatch(planLines(plan,false).join("\n"),/שעות/);assert.match(planLines(plan).join("\n"),/זה לא נכנס בשעות/);
});

test("no wording promises income, and the fixed lines say what is not known",()=>{
 const lines=[TITLE,...FIXED,...Object.values(ERRORS),...WAYS.flatMap(w=>[w.label,w.line,w.deciding,w.ask,w.test,w.suffix]),...CRITERIA.map(c=>c.label)];
 const plan=()=>freshPlan({goal:6000,available:6});const shapes=[p=>{p.rows.for.hours=10;},p=>{p.rows.for.hours=60;},p=>{p.costs=7000;},p=>{p.sales=30;},p=>{p.available=0;},p=>{p.goal=null;},p=>{p.rows.for.price=500;p.rows.for.customers=2;},p=>{p.costs=500;p.acquisition=700;p.rows.for.hours=4;}];
 for(const shape of shapes)for(const w of WAYS){const p=plan();p.way=w.id;shape(p);const v=verdict(p,w.id);lines.push(headline(p),v.say,v.turn,...planLines(p),...results(p,w.id).map(x=>x.label));assert.ok(v.say,"every state has a sentence");}
 for(const c of CRITERIA)for(const reach of ["","few","many"]){const p=pointTo(c.id,{reach,plan:plan()});lines.push(p.reason,p.turns,p.ask);}
 for(const line of lines){assert.doesNotMatch(line,FORBIDDEN,line);assert.doesNotMatch(line,/[!—“”]|NaN|undefined|null|Infinity/,line);}
 assert.match(FIXED.join(" "),/אין לנו מקור למחירי שוק/);assert.match(FIXED.join(" "),/מה עוד לא ידוע/);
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
