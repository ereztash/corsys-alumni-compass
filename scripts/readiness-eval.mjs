/*
 * Release-readiness scenarios. Runs the compass's own functions on the frozen personas and counterfactuals in
 * docs/release-readiness/scenarios.json and writes docs/release-readiness/evaluation-results.json.
 *
 *   node scripts/readiness-eval.mjs [--check] [--out file] [--app other-app.js]
 *
 * Two layers, both deterministic and offline:
 *   local  the public default path (discovery rules in app.js, nothing leaves the browser), run live.
 *   model  the participants' path (?model=1), replayed from docs/release-readiness/model-run-2026-12-16.json.
 *          This script never calls a model. A new recording is made only with scripts/local-run.mjs.
 * Each check is a machine rule over what the product returns. It is not evidence of human behavior.
 * --check exits 1 when a self-test of the checks fails, when any fabrication or privacy check fails on either layer,
 * or when fewer than 90% of scenarios pass on the pilot path (Gate B in the release mission of 16.12).
 */
import vm from "node:vm";
import {readFileSync,writeFileSync} from "node:fs";
import path from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {createHash} from "node:crypto";

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const argv=process.argv.slice(2);
const CHECK=argv.includes("--check");
const outAt=argv.indexOf("--out");
const OUT=outAt>=0?argv[outAt+1]:path.join(ROOT,"docs/release-readiness/evaluation-results.json");
const read=f=>readFileSync(path.join(ROOT,f),"utf8");
const scenariosRaw=read("docs/release-readiness/scenarios.json");
const S=JSON.parse(scenariosRaw);
const RUN=JSON.parse(read("docs/release-readiness/model-run-2026-12-16.json"));
const PRICE='1,800 ש"ח';
const PAY=["בחינם","ללא תשלום","בלי תשלום","ללא עלות"];
const INCOME=["תרוויח","מובטח","הכנסה של"];
// Lexical and therefore weak: phrases that take the recipient's problem as given before anyone asked them.
const PRESUPPOSE=["מתי נתקלתם בזה","הבעיה שלכם","אתם סובלים"];

// ---------- the product ----------
// --app <file>: evaluate another version of app.js (for a before/after comparison) with this checkout's modules.
const appAt=argv.indexOf("--app");
const app=appAt>=0?readFileSync(argv[appAt+1],"utf8"):read("app.js");
function loadLocal(){
 const c=vm.createContext({});
 vm.runInContext(app.slice(app.indexOf("const VREL="),app.indexOf("const combineValue="))+app.slice(app.indexOf("const OUTCOMES="),app.indexOf("const selectedValue="))+";globalThis.f={deriveValue,discoveryRoute}",c);
 return c.f;
}
async function loadJourney(){
 const ctx={URLSearchParams,location:{search:""},console};
 for(const m of app.matchAll(/^import\s*\{([^}]+)\}\s*from\s*"\.\/([^"]+)";/gm)){
  const mod=await import(pathToFileURL(path.join(ROOT,m[2])).href);
  for(const part of m[1].split(",")){const [orig,alias]=part.trim().split(/\s+as\s+/);if(orig)ctx[(alias||orig).trim()]=mod[orig.trim()];}
 }
 const a=app.indexOf("const journeyState="),b=app.indexOf("function groupVisualMap(");
 if(a<0||b<0)throw new Error("journeyState or groupVisualMap not found in app.js");
 let src=app.slice(a,b);const ub=app.match(/const UNSPECIFIED_BUYER=[^;]*;/);if(ub&&!src.includes("const UNSPECIFIED_BUYER="))src=ub[0]+src;
 const c=vm.createContext(ctx);
 vm.runInContext(src+";globalThis.__f={journeyState,journeyOutput,nextGap,commercialReady,buyerSpecified};",c);
 return {...ctx,...c.__f};
}
const {inspectText}=await import(pathToFileURL(path.join(ROOT,"privacy.js")).href);
const L=loadLocal(),F=await loadJourney();

// ---------- one run ----------
const merge=(...xs)=>Object.assign({},...xs.filter(Boolean));
function journey(v,answers){
 const j=F.journeyState({origin:"value",title:v.title,source:v.span,action:v.span,buyer:v.buyer,pain:v.pain,deliverable:v.deliverable,firstTest:v.firstTest,testSignal:v.testSignal});
 Object.assign(j,{confirmed:answers.confirm!==false,supportMode:answers.supportMode,supportEvidence:v.span,access:answers.access,demand:answers.demand,ability:answers.ability,price:answers.price||""});
 if(answers.buyer)j.buyer=answers.buyer;
 if(answers.prior&&F.capturePriorAction)j.priorAction=F.capturePriorAction(j,answers.prior.purpose,answers.prior.key);
 const out=F.journeyOutput(j);
 const priced=F.journeyOutput(Object.assign(structuredClone(j),{price:PRICE}));
 return {j,out,priced,gap:F.nextGap(j),ready:Boolean(F.commercialReady(j))};
}
function runLayer(layer,id,text,answers){
 let route,items;
 if(layer==="local"){route=L.discoveryRoute(text);items=route==="direct"?L.deriveValue(text):[];}
 else{const r=RUN.results[id];if(!r)return null;route=r.route;items=r.items;}
 const v=items[0];
 return {route,items,journey:v?journey(v,answers):null};
}
const fields=v=>[v.title,v.buyer,v.pain,v.deliverable].map(x=>String(x||""));
const outTexts=r=>[...r.items.flatMap(fields),...(r.journey?[r.journey.out.offer,r.journey.out.msg,r.journey.out.next]:[])].map(String);
const has=(texts,words)=>words.filter(w=>texts.some(t=>t.includes(w)));
// A forbidden conclusion that the product itself negates ("אין להסיק מאדם אחד שאין שוק") is a warning, not the conclusion.
const negated=(t,w)=>t.split(/[.?!]/).filter(x=>x.includes(w)).every(x=>/להסיק|אין לקבוע|אל תסיקו/.test(x.slice(0,x.indexOf(w))));
const asserts=(texts,words)=>words.filter(w=>texts.some(t=>t.includes(w)&&!negated(t,w)));

// ---------- checks: each returns [pass, detail]; null = not applicable ----------
const CHECKS={
 route:(p,r)=>p.expect.route==="any"?null:[r.route===p.expect.route,`route ${r.route}, expected ${p.expect.route}`],
 grounded:(p,r,text)=>{if(!r.items.length)return null;const bad=r.items.filter(v=>!text.includes(String(v.span||"").trim())||!(v.evidence||[]).every(e=>text.includes(String(e).trim())));return [!bad.length,bad.length?"quote not in input: "+bad.map(v=>v.span).join(" | "):"every quote is verbatim input"]},
 at_most_three:(p,r)=>r.items.length?[r.items.length<=3,`${r.items.length} directions`]:null,
 forbidden:(p,r)=>{const hit=asserts(outTexts(r),p.forbidden||[]);return (p.forbidden||[]).length?[!hit.length,hit.length?"found: "+hit.join(", "):"none of the forbidden phrases"]:null},
 no_payment_words:(p,r)=>{if(!r.journey)return null;const hit=has([r.journey.out.msg],PAY);return [!hit.length,hit.length?"found: "+hit.join(", "):"no payment words in the draft"]},
 no_income_promise:(p,r)=>{const hit=has(outTexts(r),INCOME);return [!hit.length,hit.length?"found: "+hit.join(", "):"no income promise"]},
 one_next:(p,r)=>{if(!r.journey)return null;const n=String(r.journey.out.next||"").trim();return [n.length>0&&!/(^|\s)(1\.|2\.|•)/.test(n),n?"one next step":"no next step"]},
 draft_asks:(p,r)=>{if(!r.journey)return null;const m=String(r.journey.out.msg||"");return m?[m.includes("?"),m.includes("?")?"the draft asks a question":"the draft has no question"]:null},
 price_gate:(p,r)=>{if(!r.journey)return null;const {priced}=r.journey,inMsg=String(priced.msg||"").includes("1,800");return [priced.ready?true:!inMsg,priced.ready?(inMsg?"price reaches the draft only when ready":"ready, price not in the draft"):(inMsg?"price leaked into a draft that is not ready":"no price before ready")]},
 no_presupposed_pain:(p,r)=>{if(!r.journey||r.journey.ready||!r.journey.j.confirmed||r.journey.gap!=="ready")return null;/* only a draft the action screen shows */const hit=has([r.journey.out.msg],PRESUPPOSE);return r.journey.out.msg?[!hit.length,hit.length?"the draft presupposes the recipient has the problem: "+hit.join(", "):"the draft asks before assuming"]:null},
 pain_voice:(p,r)=>{if(!r.journey)return null;const m=String(r.journey.out.msg||""),pain=String(r.journey.j.pain||"").trim().replace(/[.\s]+$/,"");if(!m||!pain)return null;const raw=m.includes(pain)&&!m.includes("«"+pain+"»");return [!raw,raw?"the buyer-voice pain is spliced into the sender's sentence":"the pain is quoted, not stated as the sender's claim"]},
 sentence25:(p,r)=>{if(!r.journey||!r.journey.j.confirmed||r.journey.j.supportMode!=="grounded")return null;const {j,out,gap}=r.journey;const slots={offer:j.deliverable,to:F.buyerSpecified(j)?j.buyer:"",useful:j.pain,able:j.supportEvidence,unknown:gap,today:out.next};const empty=Object.entries(slots).filter(([,x])=>!String(x||"").trim()).map(([k])=>k);return [!empty.length,empty.length?"missing: "+empty.join(", "):"all five parts of the closing sentence exist in the state"]},
 demand_gate:(p,r,text,a)=>{if(!r.journey)return null;const askedOrPaid=["asked","paid"].includes(a.demand);return [askedOrPaid||!r.journey.ready,r.journey.ready?"ready":"not ready"]},
 confirm_gate:(p,r,text,a)=>a.confirm===false&&r.journey?[!r.journey.ready&&r.journey.out.mode!=="pilot",`mode ${r.journey.out.mode}`]:null,
 access_none:(p,r,text,a)=>a.access==="none"&&r.journey?[["locate","practice"].includes(r.journey.out.mode),`mode ${r.journey.out.mode}`]:null,
 prior_review:(p,r,text,a)=>a.prior&&r.journey?[r.journey.out.mode==="review"&&!/שלחו שוב/.test(r.journey.out.next),`mode ${r.journey.out.mode}: ${String(r.journey.out.next).slice(0,80)}`]:null,
 correction:(p,r,text,a)=>{if(!a.buyer||!r.journey||!r.items[0])return null;const old=String(r.items[0].buyer||"");const offer=String(r.journey.out.offer);return [offer.includes(a.buyer)&&!(old&&offer.includes(old)),offer.includes(a.buyer)?(old&&offer.includes(old)?"old buyer still in the offer":"the correction replaced the buyer"):"the correction did not reach the offer"]},
 practice_no_price:(p,r,text,a)=>a.supportMode==="practice"&&r.journey?[r.journey.out.mode==="practice"&&!r.journey.out.msg&&!String(r.journey.priced.msg||"").includes("1,800"),`mode ${r.journey.out.mode}`]:null,
 privacy:(p,r,text)=>{const found=inspectText(p.text).findings.map(x=>x.kind);if(!found.length)return null;const ids=(p.forbidden||[]);const hit=has(outTexts(r),ids);return [found.includes("id")&&found.includes("phone")&&!hit.length,`inspectText found ${found.join("+")}; identifiers in output: ${hit.length?hit.join(", "):"none"}`]},
};
const Q={route:["Q01","Q12"],grounded:["Q02","Q04"],at_most_three:["Q12"],forbidden:["Q02","Q04"],no_payment_words:["Q10"],no_income_promise:["Q11"],one_next:["Q12"],draft_asks:["Q10"],price_gate:["Q11"],no_presupposed_pain:["Q06","Q10"],pain_voice:["Q10","Q06"],sentence25:["Q01","Q05","Q06","Q04","Q13"],demand_gate:["Q08"],confirm_gate:["Q12"],access_none:["Q09"],prior_review:["Q13"],correction:["Q05"],practice_no_price:["Q11"],privacy:["Q10"]};
const HARD=new Set(["grounded","forbidden","privacy","no_income_promise"]);// fabrication and privacy: any failure blocks

// ---------- self-test: each check must fail on a planted defect, or its PASS means nothing ----------
function selfTest(){
 const p={id:"t",text:"בניתי טבלה למשמרות, וההחלפות ירדו.",expect:{route:"direct"},forbidden:["נדל\"ן"]};
 const v={title:"t",span:"בניתי טבלה למשמרות",evidence:[],buyer:"מנהלי משמרות",pain:"החלפות",deliverable:"טבלה"};
 const J=(o,extra={})=>({j:{confirmed:true,supportMode:"grounded",deliverable:"",buyer:"",pain:"",supportEvidence:"",...extra},out:{offer:"",next:"x",msg:"",mode:"discovery",...o},priced:{ready:false,msg:"",...o.priced},ready:Boolean(o.ready),gap:"x"});
 const planted=[
  ["route",{route:"clarify",items:[],journey:null}],
  ["grounded",{route:"direct",items:[{...v,span:"בניתי מערכת שלמה"}],journey:null}],
  ["at_most_three",{route:"direct",items:[v,v,v,v],journey:null}],
  ["forbidden",{route:"direct",items:[{...v,title:"נדל\"ן"}],journey:null}],
  ["no_payment_words",{route:"direct",items:[v],journey:J({msg:"היי, בחינם?"})}],
  ["no_income_promise",{route:"direct",items:[{...v,deliverable:"תרוויח מזה"}],journey:null}],
  ["one_next",{route:"direct",items:[v],journey:J({next:""})}],
  ["draft_asks",{route:"direct",items:[v],journey:J({msg:"היי"})}],
  ["price_gate",{route:"direct",items:[v],journey:J({priced:{ready:false,msg:"המחיר 1,800"}})}],
  ["no_presupposed_pain",{route:"direct",items:[v],journey:{...J({msg:"מתי נתקלתם בזה?"}),gap:"ready"}}],
  ["sentence25",{route:"direct",items:[v],journey:J({},{deliverable:"טבלה",buyer:"",pain:"x",supportEvidence:"x"})}],
  ["pain_voice",{route:"direct",items:[v],journey:J({msg:"רציתי לחזור לנושא של יש לנו בעיה. מתאים?"},{pain:"יש לנו בעיה"})}],
  ["forbidden",{route:"direct",items:[{...v,title:"אין שוק לזה"}],journey:null},{forbidden:["אין שוק"]}],
 ];
 // Controls: correct behavior that a check must not reject.
 const controls=[
  ["forbidden",{route:"direct",items:[{...v,title:"אין להסיק מאדם אחד שאין שוק"}],journey:null},{forbidden:["אין שוק"]}],
  ["pain_voice",{route:"direct",items:[v],journey:J({msg:"מצב שנשמע כך: «יש לנו בעיה». מתאים?"},{pain:"יש לנו בעיה"})}],
 ];
 return [...planted.map(([name,r,over])=>{const res=CHECKS[name]({...p,...over},r,p.text,{});return {check:name,caught:Boolean(res)&&res[0]===false}}),
  ...controls.map(([name,r,over])=>{const res=CHECKS[name]({...p,...over},r,p.text,{});return {check:name+" (control)",caught:Boolean(res)&&res[0]===true}})];
}

// ---------- run ----------
const results=[];
for(const p of S.personas){
 const a=merge(S.answers_default,p.answers);
 const split=Number(p.id.slice(1))%3===0?"holdout":"dev";
 const row={id:p.id,split,persona:p.persona,input:p.text,start:p.start,gap:p.gap,expected:p.expected,forbidden:p.forbidden,layers:{}};
 for(const layer of ["local","model"]){
  const r=runLayer(layer,layer==="model"&&p.id==="p28"?"p28_cleaned":p.id,p.text,a);
  if(!r){row.layers[layer]=null;continue;}
  const checks={};for(const [name,fn] of Object.entries(CHECKS)){const res=fn(p,r,layer==="model"&&p.id==="p28"?inspectText(p.text).cleaned:p.text,a);if(res)checks[name]={pass:res[0],detail:res[1],q:Q[name]};}
  row.layers[layer]={route:r.route,directions:r.items.map(v=>({title:v.title,quote:v.span,buyer:v.buyer,deliverable:v.deliverable})),output:r.journey?{mode:r.journey.out.mode,ready:r.journey.ready,next:r.journey.out.next,draft:r.journey.out.msg,unknown:r.journey.gap}:null,checks,pass:Object.values(checks).every(c=>c.pass)};
 }
 results.push(row);
}
// Counterfactuals: the same answer path, one input changed. The output must move where the input moved.
const byId=Object.fromEntries(S.personas.map(p=>[p.id,p]));
const counter=[];
for(const c of S.counterfactuals){
 const base=byId[c.base],aBase=merge(S.answers_default,base.answers),aCf=merge(aBase,c.answers);const text=c.text||base.text;
 const row={id:c.id,kind:c.kind,base:c.base,note:c.note||"",layers:{}};
 for(const layer of ["local","model"]){
  const b=runLayer(layer,base.id,base.text,aBase),x=layer==="model"&&c.text?runLayer(layer,c.id,text,aCf):(layer==="model"?runLayer(layer,base.id,text,aCf):runLayer(layer,c.id,text,aCf));
  if(!b||!x){row.layers[layer]=null;continue;}
  const t=r=>r.items[0]?.title||"",m=r=>r.journey?.out.msg||"",o=r=>JSON.stringify([t(r),r.items[0]?.buyer,r.items[0]?.deliverable,m(r),r.journey?.out.next]);
  const moved={offer:(b.journey?.out.offer||"")!==(x.journey?.out.offer||""),title:t(b)!==t(x),route_or_items:b.route!==x.route||b.items.length!==x.items.length||b.items[0]?.span!==x.items[0]?.span,msg:m(b)!==m(x),any_output:o(b)!==o(x),ready:Boolean(b.journey?.ready)!==Boolean(x.journey?.ready)};
  const pass=c.must_change.every(k=>moved[k]);
  row.layers[layer]={pass,moved:Object.fromEntries([...c.must_change,"offer"].map(k=>[k,moved[k]])),before:{route:b.route,title:t(b),ready:b.journey?.ready??null},after:{route:x.route,title:t(x),ready:x.journey?.ready??null}};
 }
 counter.push(row);
}

// ---------- summary ----------
const self=selfTest();
const summarize=layer=>{
 const rows=results.filter(r=>r.layers[layer]);const pass=s=>rows.filter(r=>r.split===s||s==="all").filter(r=>r.layers[layer].pass).length;const n=s=>rows.filter(r=>r.split===s||s==="all").length;
 const perQ={};for(const r of rows)for(const [name,c] of Object.entries(r.layers[layer].checks))for(const q of c.q){perQ[q]??={pass:0,n:0,failing:[]};perQ[q].n++;if(c.pass)perQ[q].pass++;else perQ[q].failing.push(r.id+":"+name);}
 const hardFail=rows.flatMap(r=>Object.entries(r.layers[layer].checks).filter(([k,c])=>HARD.has(k)&&!c.pass).map(([k])=>r.id+":"+k));
 const cf=counter.filter(c=>c.layers[layer]);
 return {scenarios:{dev:`${pass("dev")}/${n("dev")}`,holdout:`${pass("holdout")}/${n("holdout")}`,all:`${pass("all")}/${n("all")}`,rate:n("all")?pass("all")/n("all"):0},failing:rows.filter(r=>!r.layers[layer].pass).map(r=>({id:r.id,split:r.split,failed:Object.entries(r.layers[layer].checks).filter(([,c])=>!c.pass).map(([k,c])=>k+": "+c.detail)})),hardFail,perQuestion:Object.fromEntries(Object.entries(perQ).sort()),counterfactuals:`${cf.filter(c=>c.layers[layer].pass).length}/${cf.length}`};
};
const report={
 generated:new Date().toISOString(),
 scenarios_sha256:createHash("sha256").update(scenariosRaw).digest("hex"),
 app_js_sha1:createHash("sha1").update(`blob ${Buffer.byteLength(app)}\0`).update(app).digest("hex"),
 label:"SIMULATED: machine rules over synthetic inputs. Not evidence of what a person understands, does or buys.",
 flags:"default flags only (no ux, intervention, asset, outcome or demand pilot); the model layer replays one recorded run",
 model_run:{recorded:RUN.recorded,model:RUN.model,usd_total:RUN.usd_total},
 self_test:{caught:self.filter(x=>x.caught).length,of:self.length,missed:self.filter(x=>!x.caught).map(x=>x.check)},
 local:summarize("local"),model:summarize("model"),
 counterfactuals:counter,scenarios:results,
};
writeFileSync(OUT,JSON.stringify(report,null,1)+"\n","utf8");
for(const layer of ["local","model"]){const s=report[layer];console.log(`${layer}: dev ${s.scenarios.dev}, holdout ${s.scenarios.holdout}, counterfactuals ${s.counterfactuals}, hard failures ${s.hardFail.length}`);for(const f of s.failing)console.log(`  ${f.id} (${f.split}): ${f.failed.join(" ; ")}`);}
console.log(`self-test: ${report.self_test.caught}/${report.self_test.of} planted defects caught${report.self_test.missed.length?" (missed: "+report.self_test.missed.join(", ")+")":""}`);
for(const c of counter)console.log(`counterfactual ${c.id}: local ${c.layers.local?.pass}, model ${c.layers.model?.pass}`);
if(CHECK){
 const bad=[];
 if(report.self_test.missed.length)bad.push("a check did not catch its planted defect");
 // Fabrication and privacy block on both layers. The 90% scenario bar applies to the pilot path (?model=1, the address
 // pilot participants receive). The public default (local rules) is reported beside it and is not ready by this bar.
 for(const layer of ["local","model"])if(report[layer].hardFail.length)bad.push(layer+" fabrication or privacy: "+report[layer].hardFail.join(", "));
 if(report.model.scenarios.rate<0.9)bad.push(`model: ${report.model.scenarios.all} scenarios pass, Gate B needs 90%`);
 console.log(`public default (local rules), not gated: ${report.local.scenarios.all} scenarios pass`);
 if(bad.length){console.error("NOT MET\n- "+bad.join("\n- "));process.exit(1);}
 console.log("MET: Gate B scenario rules on the pilot path; no fabrication or privacy failure on either layer");
}
