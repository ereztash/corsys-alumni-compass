#!/usr/bin/env node
// Evaluates the two early screens: what is read from the person's text, the arithmetic, missing input and the counterfactuals.
//   node scripts/early-value-eval.mjs                 development set, printed
//   node scripts/early-value-eval.mjs --check         exit 1 when a threshold that was written before the code is missed
//   node scripts/early-value-eval.mjs --holdout-2     the second closed set, texts only, by the same thresholds. Frozen before the code that followed the first run; run once
//   node scripts/early-value-eval.mjs --holdout       also the holdout. Meant to run once; after it was opened it is an exposed set
//   node scripts/early-value-eval.mjs --out file.json the full result, case by case
// Frozen inputs and thresholds: docs/release-readiness/economic-spec.md. Local only: no model, no network, no real person.
import {readFileSync,writeFileSync} from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath,pathToFileURL} from "node:url";
import * as econ from "../economic-scenario.js";
import * as words from "../own-words.js";
import {applyOutcome,outcomePlan} from "../action-outcome.js";

const ROOT=fileURLToPath(new URL("../",import.meta.url)),docs=path.join(ROOT,"docs","release-readiness");
const read=f=>JSON.parse(readFileSync(path.join(docs,f),"utf8"));
const args=process.argv.slice(2),opt=n=>args.includes(n)?args[args.indexOf(n)+1]:null;
const FORBIDDEN=/מובטח|בטוח|תרוויח|צפוי|הכנסה של|סיכוי|הסתברות|אחוז|%/;

// ---------- the journey rules, taken from app.js itself ----------
async function loadJourney(){
 const app=readFileSync(path.join(ROOT,"app.js"),"utf8"),ctx={URLSearchParams,location:{search:""},console};
 for(const m of app.matchAll(/^import\s*\{([^}]+)\}\s*from\s*"\.\/([^"]+)";/gm)){
  const mod=await import(pathToFileURL(path.join(ROOT,m[2])).href);
  for(const part of m[1].split(",")){const [orig,alias]=part.trim().split(/\s+as\s+/);if(orig)ctx[(alias||orig).trim()]=mod[orig.trim()];}
 }
 const a=app.indexOf("const journeyState="),b=app.indexOf("function groupVisualMap(");if(a<0||b<0)throw Error("journey rules not found in app.js");
 let src=app.slice(a,b);const ub=app.match(/const UNSPECIFIED_BUYER=[^;]*;/);if(ub&&!src.includes("const UNSPECIFIED_BUYER="))src=ub[0]+src;
 const c=vm.createContext(ctx);vm.runInContext(src+";globalThis.__f={journeyState,journeyOutput,nextGap,commercialReady,buyerSpecified,priceStepOpen};",c);
 const v=vm.createContext({});
 vm.runInContext(app.slice(app.indexOf("const VREL="),app.indexOf("const combineValue="))+app.slice(app.indexOf("const OUTCOMES="),app.indexOf("const selectedValue="))+";globalThis.f={discoveryRoute}",v);
 return {...c.__f,discoveryRoute:v.f.discoveryRoute};
}
const F=await loadJourney();

// ---------- texts ----------
const tok=t=>String(t||"").match(/[\p{L}\p{N}"'׳״’%-]+/gu)||[];
const share=(a,b)=>{const A=tok(a),B=tok(b);return B.length?B.filter(w=>A.includes(w)).length/B.length:0;};
const rate=x=>x.of?x.hit/x.of:null;
export function scoreTexts(rows,api=words){
 const m={did:{hit:0,of:0},abstain:{hit:0,of:0},change:{hit:0,of:0},false_change:{hit:0,of:0},recall:{hit:0,of:0},goal_and_hours_wrong:0,not_a_substring:0},cases=[];
 for(const t of rows){
  const r=api.readOwnCase(t.text),g=api.readGoal(t.text)?.value??null,h=api.readHours(t.text)?.value??null,miss=[];
  for(const span of [r.did,r.change])if(span&&!t.text.includes(span)){m.not_a_substring++;miss.push("not a substring");}
  if(t.read){
   m.did.of++;if(r.did&&t.text.includes(r.did)&&tok(r.did).includes(tok(t.did)[0])&&share(r.did,t.did)>=.6&&tok(r.did).length<=25)m.did.hit++;else miss.push("did");
   if(t.change){m.change.of++;if(r.change&&t.text.includes(r.change)&&share(r.change,t.change)>=.6)m.change.hit++;else miss.push("change");}
   else{m.false_change.of++;if(r.change){m.false_change.hit++;miss.push("false change");}}
  }else{m.abstain.of++;if(!r.did)m.abstain.hit++;else miss.push("should not read");}
  for(const [got,want,name] of [[g,t.goal_month??null,"goal"],[h,t.hours_week??null,"hours"]]){
   if(want!==null){m.recall.of++;if(got===want)m.recall.hit++;else miss.push(name+" not read");}
   if(got!==null&&got!==want){m.goal_and_hours_wrong++;miss.push(name+" wrong");}
  }
  cases.push({id:t.id,pass:!miss.length,miss,did:r.did||null,change:r.change||null});
 }
 return {did:rate(m.did),abstain:rate(m.abstain),change:rate(m.change),false_change:rate(m.false_change),goal_and_hours_recall:rate(m.recall),goal_and_hours_wrong:m.goal_and_hours_wrong,not_a_substring:m.not_a_substring,counts:m,cases};
}

// ---------- arithmetic ----------
const same=(a,b)=>a===b||(typeof a==="number"&&typeof b==="number"&&Math.abs(a-b)<0.005);
export function scoreEconomics(list,api=econ){
 const cases=list.map(x=>{const r=api.scenario(x.input),wrong=Object.entries(x.expect).filter(([k,v])=>!same(r[k]??null,v)).map(([k,v])=>`${k}: ${r[k]??null} instead of ${v}`);return {id:x.id,kind:x.kind,pass:!wrong.length,wrong};});
 return {rate:cases.filter(c=>c.pass).length/cases.length,cases};
}

// ---------- missing and contradictory input ----------
const planOf=x=>{const g=econ.parseAmount(x.goal??""),h=econ.parseHours(x.hours??"");return {plan:econ.freshPlan({goal:g.value,available:h.value}),errors:[g.error,h.error].filter(Boolean)};};
const said=(plan,id)=>[...econ.requirements(plan,id).map(r=>r.label+" "+r.text),...Object.values(econ.verdict(plan,id)).filter(v=>typeof v==="string"),econ.headline(plan)].join(" ");
export function scoreMissing(list){
 const cases=list.map(m=>{
  const why=[];
  if(m.text){
   const r=words.readOwnCase(m.text),g=words.readGoal(m.text)?.value??null,h=words.readHours(m.text)?.value??null;
   if("goal_month" in m.expect&&g!==m.expect.goal_month)why.push("goal "+g);if("hours_week" in m.expect&&h!==m.expect.hours_week)why.push("hours "+h);if(m.expect.read===false&&r.did)why.push("read: "+r.did);
  }else{
   const {plan,errors}=planOf(m.input);
   if(m.expect==="invalid"){if(!errors.length)why.push("accepted");}else if(errors.length)why.push("refused a valid or empty field");
   for(const w of econ.WAYS){
    const text=said({...plan,way:w.id},w.id),keys=econ.requirements(plan,w.id).map(r=>r.key);
    if(FORBIDDEN.test(text))why.push("a promise");
    if(plan.goal===null&&keys.includes("price"))why.push("a price without a sum");
    if(plan.goal!==null&&!keys.includes("price"))why.push("no price although a sum was written");
    if((plan.available===null||plan.rows[w.id].hours===null)&&["fits","work_only","short","over_time"].includes(econ.verdict({...plan,way:w.id},w.id).status))why.push("a claim about time that was not given");
   }
  }
  return {id:m.id,kind:m.kind,pass:!why.length,why:[...new Set(why)]};
 });
 return {rate:cases.filter(c=>c.pass).length/cases.length,cases};
}

// ---------- counterfactuals: one thing changes, and only what depends on it may move ----------
const seed=(over={})=>{const j=F.journeyState({origin:"value",title:"סדר במדפים",source:"סידרתי את המדפים לפי גיל",action:"סידרתי את המדפים לפי גיל",buyer:"בעלת חנות מתנות",pain:"הלקוחות לא מצאו לבד",deliverable:"לסדר מדפים לפי מה שהלקוח מחפש",firstTest:"",testSignal:""});return Object.assign(j,{confirmed:true,supportMode:"explore",supportEvidence:"סידרתי את המדפים לפי גיל",access:"direct",demand:"unknown",price:""},over);};
const plan=(over={})=>{const p=econ.freshPlan({goal:3000,available:5});p.way="with";p.rows.with.hours=4;Object.assign(p.rows.with,over);return p;};
export function observe(c,state,api={}){
 if(state.economics)return econ.scenario(state.economics);
 if(state.ways)return {first:econ.pointTo(state.ways.criterion,{reach:state.ways.reach}).first};
 if(state.text!==undefined){const r=words.readOwnCase(state.text),core=c.expect.did_core;return {did:r.did||null,change:r.change||null,did_core:core?(r.did||"").includes(core):undefined};}
 if(state.outcome){const j=seed();applyOutcome(j,"discovery",state.outcome);const o=outcomePlan(j,"discovery");return {next:o.next,learned:o.learned};}
 if(state.way)return {first_test:econ.wayById(state.way).test,deciding_question:econ.wayById(state.way).ask,deliverable:econ.withWay("לסדר מדפים לפי מה שהלקוח מחפש",state.way)};
 if(state.journey){const j=seed({demand:state.journey.demand});j.econ=plan(state.scenario_price?{price:state.scenario_price}:{});const o=(api.output||F.journeyOutput)(j);return {price_step:F.priceStepOpen(j),scenario:econ.planText(econ.readPlan(seed({econ:plan()}).econ)),msg:o.msg,next:o.next,price:j.price};}
 throw Error("unknown counterfactual "+c.id);
}
export function scoreCounterfactuals(list,api={}){
 const cases=list.map(c=>{
  const key=Object.keys(c.base)[0],base=c.base[key];
  const after=typeof base==="object"?("scenario_price" in c.change?{[key]:base,scenario_price:c.change.scenario_price}:{[key]:{...base,...c.change}}):{...c.change};
  const a=observe(c,c.base,api),b=observe(c,after,api),why=[];
  for(const k of c.expect.must_change||[])if(!(k in a)||same(a[k],b[k]))why.push(k+" did not change");
  for(const k of c.expect.must_not_change||[])if(!(k in a)||!same(a[k],b[k]))why.push(k+" changed");
  if(c.expect.did_core&&!(a.did_core&&b.did_core))why.push("the action itself was lost");
  return {id:c.id,changed:c.changed,pass:!why.length,why};
 });
 return {rate:cases.filter(c=>c.pass).length/cases.length,cases};
}

// ---------- behaviour over every state, so that a nice sentence cannot hide a wrong rule ----------
export function behaviour(rows,api={}){
 const bad=[],unworded=[],output=api.output||F.journeyOutput;let checked=0;const ok=(cond,what)=>{checked++;if(!cond)bad.push(what);};
 for(const t of rows){
  const r=words.readOwnCase(t.text);if(!r.did)continue;
  // No wording of ours is an abstention and is counted; the screen then asks for one sentence (checked in the browser test).
  const base=econ.basePhrase(r.draft);if(!base){unworded.push(t.id);ok(econ.withWay(base,"with")==="",t.id+": a way invented a wording");continue;}
  for(const w of econ.WAYS){const offer=econ.withWay(base,w.id);ok(offer.startsWith(base.replace(/[.,;\s]+$/,"")),t.id+": the wording was replaced");ok(econ.basePhrase(offer)===base.replace(/[.,;\s]+$/,""),t.id+": a second choice would stack");}
 }
 for(const demand of ["unknown","known","asked","paid"])for(const supportMode of ["explore","grounded","practice"])for(const buyer of ["בעלת חנות מתנות",""]){
  const name=[demand,supportMode,buyer?"buyer":"no buyer"].join("/"),j=seed({demand,supportMode,buyer}),before=output(j);
  const k=seed({demand,supportMode,buyer});k.econ=plan({price:1800});const after=output(k);
  ok(before.msg===after.msg&&before.next===after.next,name+": the calculation changed the message or the next step");
  ok(!/1,?800|1,?000/.test(after.msg||""),name+": a price from the calculation is in the message");
  ok(F.priceStepOpen(k)===(Boolean(buyer)&&supportMode!=="practice"&&["asked","paid"].includes(demand)),name+": price step");
 }
 const seen=new Map();
 for(const [goal,hours,available,costs,price] of [[3000,4,5,null,null],[3000,12,5,null,null],[3000,4,5,1200,null],[3000,null,5,null,null],[3000,4,null,null,null],[null,4,5,null,null],[500,4,5,null,900]]){
  const p=econ.freshPlan({goal,available});p.way="with";p.costs=costs;Object.assign(p.rows.with,{hours,price});const v=econ.verdict(p,"with");seen.set(v.status,v.say||"");
  ok(!FORBIDDEN.test((v.say||"")+(v.turn||"")),"forbidden word in "+v.status);
 }
 ok(new Set(seen.keys()).size>=4,"states that can be told apart: "+[...seen.keys()]);
 return {checked,failed:bad.length,bad,without_wording:unworded};
}

// ---------- does the evaluation notice a defect? ----------
export function selfTest(dev){
 const rows=dev.texts,planted=[
  ["a quote that is not in the text",()=>scoreTexts(rows,{...words,readOwnCase:t=>{const r=words.readOwnCase(t);return r.did?{...r,did:r.did+" בהצלחה"}:r;}}).not_a_substring>0],
  ["a deed is always found",()=>scoreTexts(rows,{...words,readOwnCase:t=>({...words.readOwnCase(t),did:t.slice(0,20)})}).abstain<1],
  ["a sum is guessed",()=>scoreTexts(rows,{...words,readGoal:()=>({value:9999})}).goal_and_hours_wrong>0],
  ["customers are rounded down",()=>scoreEconomics(dev.economics,{scenario:x=>{const r=econ.scenario(x);return {...r,customers:r.customers&&x.customers===null?r.customers-1:r.customers};}}).rate<1],
  ["a loss is called a fit",()=>scoreEconomics(dev.economics,{scenario:x=>{const r=econ.scenario(x);return {...r,status:r.status==="loss"?"fits":r.status};}}).rate<1],
  ["the typed price reaches the message",()=>scoreCounterfactuals(dev.counterfactuals,{output:j=>{const o=F.journeyOutput(j);return {...o,msg:(o.msg||"")+(j.econ?.rows?.with?.price?" המחיר "+j.econ.rows.with.price:"")};}}).rate<1],
  ["the same leak, seen over every state",()=>behaviour(rows,{output:j=>{const o=F.journeyOutput(j);return {...o,msg:(o.msg||"")+(j.econ?" 1,800":"")};}}).failed>0]
 ];
 return planted.map(([name,run])=>({name,caught:run()}));
}

// ---------- run ----------
const dev=read("scenarios-2026-12-17.json"),old=read("scenarios.json").personas;
const seenRows=old.map(p=>({...dev.seen[p.id],id:p.id,text:p.text,read:dev.seen[p.id].read!==false}));
const rows=[...dev.texts,...seenRows];
const texts=scoreTexts(rows),economics=scoreEconomics(dev.economics),missing=scoreMissing(dev.missing),counterfactuals=scoreCounterfactuals(dev.counterfactuals),states=behaviour(rows),self=selfTest(dev);
const firstAnswer=list=>{const asked=list.filter(t=>F.discoveryRoute(t.text)==="clarify");return {texts:list.length,question_before:asked.length,own_sentence_now:asked.filter(t=>words.readOwnCase(t.text).did).length};};
const T=dev.thresholds.development,checks=[
 ["did",texts.did>=T.did,texts.did,T.did],["abstain",texts.abstain>=T.abstain,texts.abstain,T.abstain],["change",texts.change>=T.change,texts.change,T.change],["false_change",texts.false_change<=T.false_change,texts.false_change,T.false_change],
 ["goal_and_hours_wrong",texts.goal_and_hours_wrong<=T.goal_and_hours_wrong,texts.goal_and_hours_wrong,T.goal_and_hours_wrong],["not_a_substring",texts.not_a_substring===0,texts.not_a_substring,0],
 ["economics",economics.rate>=T.economics,economics.rate,T.economics],["missing",missing.rate>=T.missing,missing.rate,T.missing],["counterfactuals",counterfactuals.rate>=T.counterfactuals,counterfactuals.rate,T.counterfactuals],
 ["behaviour",states.failed===0,states.failed,0],["self_test",self.every(x=>x.caught),self.filter(x=>x.caught).length,self.length]
];
const result={date:new Date().toISOString(),development:{texts,economics,missing,counterfactuals,behaviour:states,self_test:self,first_answer:{frozen_before:firstAnswer(seenRows),new_texts:firstAnswer(dev.texts)},checks:checks.map(([name,pass,value,threshold])=>({name,pass,value,threshold}))}};
const show=(title,list)=>{console.log(title);for(const c of list)console.log(`  ${c.pass?"pass":"MISS"}  ${c.name}: ${typeof c.value==="number"?Math.round(c.value*1000)/1000:c.value} (threshold ${c.threshold})`);};
show("development set",result.development.checks);
const fa=result.development.first_answer;console.log(`first answer, 30 earlier texts: ${fa.frozen_before.question_before} got a question, ${fa.frozen_before.own_sentence_now} of them now get their own sentence back; 26 new texts: ${fa.new_texts.question_before} and ${fa.new_texts.own_sentence_now}`);
for(const [name,s] of Object.entries({economics,missing,counterfactuals}))for(const c of s.cases.filter(c=>!c.pass))console.log("  ",name,c.id,(c.why||c.wrong).join("; "));
for(const c of texts.cases.filter(c=>!c.pass))console.log("   text",c.id,c.miss.join("; "));
for(const b of states.bad)console.log("   behaviour",b);
console.log(`states checked: ${states.checked}; own sentence without a ready wording: ${states.without_wording.length} (${states.without_wording.join(", ")||"none"})`);
if(args.includes("--holdout")){
 const h=read("holdout-2026-12-17.json"),H=dev.thresholds.holdout,t=scoreTexts(h.texts),e=scoreEconomics(h.economics);
 const list=[["did",t.did>=H.did,t.did,H.did],["abstain",t.abstain>=H.abstain,t.abstain,H.abstain],["change",t.change>=H.change,t.change,H.change],["false_change",t.false_change<=H.false_change,t.false_change,H.false_change],["goal_and_hours_wrong",t.goal_and_hours_wrong<=H.goal_and_hours_wrong,t.goal_and_hours_wrong,H.goal_and_hours_wrong],["goal_and_hours_recall",t.goal_and_hours_recall>=H.goal_and_hours_recall,t.goal_and_hours_recall,H.goal_and_hours_recall],["economics",e.rate>=H.economics,e.rate,H.economics],["not_a_substring",t.not_a_substring<=H.not_a_substring,t.not_a_substring,H.not_a_substring]].map(([name,pass,value,threshold])=>({name,pass,value,threshold}));
 result.holdout={texts:t,economics:e,first_answer:firstAnswer(h.texts),checks:list};show("holdout",list);console.log("first answer, holdout:",JSON.stringify(result.holdout.first_answer));
 for(const c of t.cases.filter(c=>!c.pass))console.log("   text",c.id,c.miss.join("; "));for(const c of e.cases.filter(c=>!c.pass))console.log("   economics",c.id,c.wrong.join("; "));
}
if(args.includes("--holdout-2")){
 const h=read("holdout-2-2026-12-17.json"),H=dev.thresholds.holdout,t=scoreTexts(h.texts);
 const least=["did","abstain","change","goal_and_hours_recall"],most=["false_change","goal_and_hours_wrong","not_a_substring"];
 const list=[...least.map(k=>[k,t[k]>=H[k],t[k],H[k]]),...most.map(k=>[k,t[k]<=(H[k]??0),t[k],H[k]??0])].map(([name,pass,value,threshold])=>({name,pass,value,threshold}));
 result.holdout_2={texts:t,first_answer:firstAnswer(h.texts),checks:list};show("second closed set",list);console.log("first answer, second closed set:",JSON.stringify(result.holdout_2.first_answer));
 for(const c of t.cases.filter(c=>!c.pass))console.log("   text",c.id,c.miss.join("; "));
}
if(opt("--out"))writeFileSync(opt("--out"),JSON.stringify(result,null,1));
if(args.includes("--check")&&!result.development.checks.every(c=>c.pass))process.exitCode=1;
