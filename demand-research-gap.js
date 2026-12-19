// The research-gap adapter of demand experiment 01 (draft, behind a flag that is off by default: ?researchGap=1).
// It sits beside decide() in demand-evidence.js and never changes it. decide() stays pure; this module only reads
// a decision that decide() already made, and may hand decide() a temporary snapshot in the same contract.
//
// What it does, in order:
//  1. readGap(): reads a decision that ended with zero.reason "task_differs" or "no_signals_for_task", and nothing else.
//     no_snapshot, a refusal by the user, a contradiction, a block or evidence that lapsed are other situations, and an
//     empty list is never read as a gap. On unsafe input no task leaves this function.
//  2. It prefers what exists (use_existing), then a question (clarify) or one bounded attempt (bounded_research), else stop.
//  3. planJob() names the attempt: job_id, direction version, base checksum, task key, market, budget, deadline, question,
//     source type and the rules that disqualify a source. The same attempt always gets the same job_id.
//  4. runJob() reads the journal first. With no authorised research adapter it records "unavailable" and never says that
//     research started. With one, it makes one attempt, accepts structured evidence only by the rules of acceptEvidence(),
//     and returns a temporary snapshot for decide(), bound to the direction version it was made for.
//  5. No usable evidence is recorded as "no_usable_evidence". It is never read as "no demand".
//
// What it never does: change the user's choice, the private recommendation or an automatic draft; write to any queue;
// call a model or the network by itself; count a research result as revenue.
import {SCHEMA,USES,SOURCE_TYPES,isDay,safeLink,readSnapshot,decide} from "./demand-evidence.js";

export const GAP_FLAG="researchGap";
export const GAP_REASONS=["task_differs","no_signals_for_task"];
export const ACTIONS=["none","use_existing","clarify","bounded_research","stop"];
/** The one route a bounded attempt may take: an official public index, and from it the source document itself. */
export const ROUTE=["official_index","source_document"];
/** What a candidate source has to pass before it becomes evidence. Each one is a reason in the journal when it fails. */
export const DISQUALIFIERS=["source_not_opened","source_link_unsafe","body_unknown","source_type_differs","buyer_unknown","buyer_differs",
 "source_text_missing","quote_not_in_source","task_mismatch","task_partial","task_uncertain","undated","dated_in_future","independence_unknown","repeat_source","already_checked","use_not_allowed","no_alternative_explanation","fact_missing","private_detail","over_budget"];
// A research result may be shown at most as a hypothesis while it rests on one independent source.
const ONE_SOURCE_CAP="SHOW_AS_HYPOTHESIS";
const ALLOWED_USES=["DISCOVERY_ONLY","SHOW_AS_HYPOTHESIS","SHOW_WITH_EVIDENCE"];

const str=v=>typeof v==="string"?v.trim():"";
const hex64=v=>typeof v==="string"&&/^[0-9a-f]{64}$/.test(v);
const key=v=>typeof v==="string"&&/^[\w.:-]{1,60}$/.test(v);
const PRIVATE=/@|https?:|www\.|\d[\d\s-]{6,}\d/i;
const stricter=(a,b)=>USES.indexOf(a)<=USES.indexOf(b)?a:b;
const flat=v=>str(v).replace(/\s+/g," ");

/**
 * The parts of a task that a source has to show, each one on its own. Given as task.components, or else read from the
 * task text, split at commas, semicolons and plus signs, with what is in brackets left out.
 */
export function componentsOf(task){
 if(Array.isArray(task?.components))return task.components.map(flat);
 return flat(str(task?.text).replace(/\([^)]*\)/g," ")).split(/\s*[,;+،]\s*/).map(flat).filter(c=>c.length>=3).slice(0,8);
}
const badComponents=t=>{
 if(t.components!=null&&(!Array.isArray(t.components)||!t.components.length||t.components.length>8||t.components.some(c=>typeof c!=="string"||flat(c).length<3||flat(c).length>120)))return true;
 const c=componentsOf(t);
 return !c.length||c.some(x=>PRIVATE.test(x));
};

/** The flag is on only when the address says researchGap=1. Anything else, including no address, keeps it off. */
export const flagOn=search=>{try{return new URLSearchParams(typeof search==="string"?search:"").get(GAP_FLAG)==="1";}catch{return false;}};

/** sha256 in hex, in the browser and in node alike. */
async function sha256(text){
 const bytes=new TextEncoder().encode(text),d=await globalThis.crypto.subtle.digest("SHA-256",bytes);
 return [...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
/** One fixed spelling of a value, so that the same attempt is always hashed the same way. */
const canonical=v=>Array.isArray(v)?"["+v.map(canonical).join(",")+"]":v&&typeof v==="object"?"{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonical(v[k])).join(",")+"}":JSON.stringify(v??null);

// ---- 1. is this a gap? ----------------------------------------------------------------------------------------------
/**
 * Checks the input before anything leaves. Returns the first problem, or "".
 * @param {object} input
 *   task: {key, version, approved:true, text, components?}: the task version the graduate approved, in their words.
 *     components: the parts a source has to show, 1 to 8 short strings. Left out, they are read from text (componentsOf).
 *   buyer_roles: the kinds of body that would buy the task, 1 to 4 short keys, such as "law_office" or "tender_submitter".
 *     A source from any other kind of body is a different task, whatever words it shares with this one.
 *   direction_version: the version of the direction the decision was made for.
 *   base_checksum: sha256 of the snapshot the decision was made on.
 *   needed_evidence: the source type that would settle the question (one of SOURCE_TYPES).
 *   valid_until: YYYY-MM-DD; after it the gap is not read at all.
 *   public_wording: an abstract wording of the task that may be shown in public: no link, address, number or name.
 *   checked_sources: [{source_url, route?}] already checked for this task.
 *   question: {text, audience:"graduate"|"public_source"}: the one question whose answer would change the decision.
 *   market: a short market code, such as "IL".
 *   day: the day of the decision, YYYY-MM-DD.
 */
export function unsafeInput(input){
 const i=input&&typeof input==="object"?input:null;
 if(!i)return "input";
 const t=i.task;
 if(!t||t.approved!==true)return "task_not_approved";
 if(!key(t.key)||!key(t.version)||!str(t.text)||str(t.text).length>400)return "task";
 if(badComponents(t))return "task_components";
 if(!Array.isArray(i.buyer_roles)||!i.buyer_roles.length||i.buyer_roles.length>4||!i.buyer_roles.every(key))return "buyer_roles";
 if(!key(i.direction_version))return "direction_version";
 if(!hex64(i.base_checksum))return "base_checksum";
 if(!SOURCE_TYPES.includes(i.needed_evidence))return "needed_evidence";
 if(!isDay(i.valid_until))return "valid_until";
 if(!isDay(i.day))return "day";
 const w=str(i.public_wording);
 if(!w||w.length>160||PRIVATE.test(w))return "public_wording";
 if(!Array.isArray(i.checked_sources)||i.checked_sources.some(s=>!s||typeof s.source_url!=="string"))return "checked_sources";
 if(i.question!=null){
  const q=i.question;
  if(typeof q!=="object"||!["graduate","public_source"].includes(q.audience)||!str(q.text)||str(q.text).length>300||PRIVATE.test(q.text))return "question";
 }
 if(!/^[A-Z]{2}$/.test(str(i.market)))return "market";
 return "";
}

/** A gap is named by decide() itself, in zero.reason, and the trace has to agree. Empty lists alone never make a gap. */
function gapReason(decision){
 if(!decision||typeof decision!=="object"||!decision.trace)return {why:"decision"};
 const z=decision.zero?.reason;
 if(!GAP_REASONS.includes(z))return {not:z??(decision.blocked?.length?"blocked":decision.directions?.length?"has_directions":decision.question?"has_question":"no_zero")};
 const t=decision.trace,rows=Array.isArray(t.opportunities)?t.opportunities:[];
 const agrees=t.zero?.reason===z&&!decision.directions?.length&&!decision.blocked?.length&&!decision.question&&rows.length>0
  &&(z==="task_differs"?rows.every(r=>Array.isArray(r.reasons)&&r.reasons.includes("task_differs")):rows.some(r=>Array.isArray(r.reasons)&&r.reasons.includes("no_signals_for_task")));
 return agrees?{gap:z}:{why:"trace_mismatch"};
}

/** The journal entries about this very task, direction and base. */
const sameTask=(r,i)=>r&&r.task_key===i.task.key&&r.task_version===i.task.version&&r.direction_version===i.direction_version&&r.base_checksum===i.base_checksum;

/**
 * @param {ReturnType<typeof decide>} decision what decide() returned
 * @param {object} input see unsafeInput()
 * @param {{flag?:boolean,log?:object[]}} options flag: the experiment flag, off unless true. log: the journal so far.
 * @returns {{action:string,reason:string,gap:string|null,task:object|null,question:object|null,existing:object|null}}
 */
export function readGap(decision,input,{flag=false,log=[]}={}){
 const none=(reason,gap=null)=>({action:"none",reason,gap,task:null,question:null,existing:null});
 if(flag!==true)return none("flag_off");
 const g=gapReason(decision);
 if(g.not!==undefined)return none("not_a_gap:"+g.not);
 if(g.why)return none("unsafe_input:"+g.why);
 const bad=unsafeInput(input);
 if(bad)return none("unsafe_input:"+bad,g.gap);
 if(decision.trace.source_sha256!==input.base_checksum)return none("unsafe_input:base_checksum_differs",g.gap);
 if(input.day>=input.valid_until)return none("not_a_gap:validity_expired",g.gap);
 const task={key:input.task.key,version:input.task.version,public_wording:str(input.public_wording)};
 const out=(action,reason,extra={})=>({action,reason,gap:g.gap,task,question:null,existing:null,...extra});
 const mine=(Array.isArray(log)?log:[]).filter(r=>sameTask(r,input));
 // what is already there comes first: an accepted result that is still in force
 const kept=mine.find(r=>r.status==="accepted"&&isDay(r.review_by)&&input.day<r.review_by);
 if(kept)return out("use_existing","accepted_in_journal",{existing:{job_id:kept.job_id,review_by:kept.review_by}});
 const q=input.question;
 if(!q)return out("stop","no_decisive_question");
 if(q.audience==="graduate")return out("clarify","question_for_graduate",{question:{text:str(q.text),audience:"graduate"}});
 // one bounded attempt for each task, direction and base. A second one needs a new direction or a new base.
 const tried=mine.find(r=>["no_usable_evidence","accepted","discarded_late","discarded_stale_direction"].includes(r.status));
 if(tried)return out("stop","attempt_already_made:"+tried.status);
 if(input.checked_sources.some(s=>s.route==="official_index"&&s.task_key===input.task.key))return out("stop","route_already_checked");
 return out("bounded_research","question_for_public_source",{question:{text:str(q.text),audience:"public_source"}});
}

// ---- 2. the job -----------------------------------------------------------------------------------------------------
/**
 * @param {ReturnType<typeof readGap>} gap a bounded_research gap
 * @param {object} input the same input readGap() read
 * @param {{max_sources?:number,max_minutes?:number,deadline:string,alternate?:""|"role"|"wording"}} plan
 *   alternate: one other search the attempt may make inside the same route, when it could change the decision.
 */
export async function planJob(gap,input,plan={}){
 if(gap?.action!=="bounded_research")throw new TypeError("planJob needs a bounded_research gap");
 const max_sources=Number.isInteger(plan.max_sources)&&plan.max_sources>=1&&plan.max_sources<=5?plan.max_sources:3;
 const max_minutes=Number.isInteger(plan.max_minutes)&&plan.max_minutes>=1&&plan.max_minutes<=60?plan.max_minutes:20;
 if(!isDay(plan.deadline)||plan.deadline<input.day)throw new TypeError("planJob needs a deadline on or after the day, YYYY-MM-DD");
 const deadline=plan.deadline<input.valid_until?plan.deadline:input.valid_until;
 const what={direction_version:input.direction_version,base_checksum:input.base_checksum,task_key:input.task.key,task_version:input.task.version,
  market:str(input.market),question:gap.question.text,source_type:input.needed_evidence};
 const job_id="gap-"+(await sha256(canonical(what))).slice(0,24);
 return {job_id,...what,task_text:str(input.task.text),components:componentsOf(input.task),buyer_roles:[...input.buyer_roles],public_wording:gap.task.public_wording,valid_until:input.valid_until,
  budget:{max_sources,max_minutes},deadline,route:[...ROUTE],alternate:["role","wording"].includes(plan.alternate)?plan.alternate:"",
  disqualifiers:[...DISQUALIFIERS],checked_sources:input.checked_sources.map(s=>s.source_url)};
}

/** Which components of the job a candidate covers, each by a quote found word for word in its source text. */
export function coverage(x,job){
 const n=Array.isArray(job.components)?job.components.length:0,text=flat(x?.source_text);
 if(!n)return {problem:"task_uncertain"};
 if(!text||text.length>4000)return {problem:"source_text_missing"};
 if(!Array.isArray(x.covers))return {problem:"task_uncertain"};
 const covered=new Set();let unquoted=false,shape=false,priv=false;
 for(const c of x.covers){
  const i=c?.component,q=flat(c?.quote);
  if(!Number.isInteger(i)||i<0||i>=n||q.length<4||q.length>200){shape=true;continue;}
  if(PRIVATE.test(q)){priv=true;continue;}
  if(!text.includes(q)){unquoted=true;continue;}
  covered.add(i);
 }
 const cov={covered:[...covered].sort((a,b)=>a-b),missing:[...Array(n).keys()].filter(i=>!covered.has(i))};
 return {cov,unquoted,shape,priv};
}

// ---- 3. may this source be used? ------------------------------------------------------------------------------------
/**
 * A candidate is what the research route found, already written down field by field:
 * {opened, source_url, source_type, body, buyer_role, source_text, covers, task, observed_fact, published_at,
 *  independence_group, use_allowed, alternative_explanation}
 * body: the organisation or office that published it. A private person is never a body here.
 * buyer_role: what kind of body it is, one key. It has to be one of job.buyer_roles.
 * source_text: the words of the source document as they were when it was opened, up to 4000 characters. It is read
 *   here and kept nowhere.
 * covers: [{component, quote}]: for each component of the task the source shows, its index in job.components and a
 *   quote that appears word for word in source_text. Every component has to be covered. A source that covers some of
 *   them is recorded as task_partial, with what it covered and what it missed, and is not evidence.
 * Sharing words with the task is not a match: the match is made component by component, and each one has its quote.
 * @returns {{accepted:boolean,reasons:string[],coverage:{covered:number[],missing:number[]}|null}}
 */
export function acceptEvidence(c,job,{day,seen=[]}={}){
 const reasons=[],x=c&&typeof c==="object"?c:{};
 if(x.opened!==true)reasons.push("source_not_opened");
 const link=safeLink(x.source_url);
 if(!link)reasons.push("source_link_unsafe");
 if(!str(x.body))reasons.push("body_unknown");
 if(x.source_type!==job.source_type)reasons.push("source_type_differs");
 if(!key(x.buyer_role))reasons.push("buyer_unknown");
 else if(!(job.buyer_roles??[]).includes(x.buyer_role))reasons.push("buyer_differs");
 const fit=coverage(x,job);
 let cov=null;
 if(fit.problem)reasons.push(fit.problem);
 else{
  cov=fit.cov;
  if(fit.unquoted)reasons.push("quote_not_in_source");
  if(fit.shape&&!cov.covered.length)reasons.push("task_uncertain");
  if(fit.priv)reasons.push("private_detail");
  if(!cov.covered.length)reasons.push("task_mismatch");
  else if(cov.missing.length)reasons.push("task_partial");
 }
 if(!str(x.task))reasons.push("task_uncertain");
 if(!isDay(x.published_at))reasons.push("undated");else if(x.published_at>day)reasons.push("dated_in_future");
 if(!key(x.independence_group))reasons.push("independence_unknown");
 else if(seen.includes(x.independence_group))reasons.push("repeat_source");
 if(link&&job.checked_sources.includes(link))reasons.push("already_checked");
 if(!ALLOWED_USES.includes(x.use_allowed))reasons.push("use_not_allowed");
 if(!str(x.alternative_explanation))reasons.push("no_alternative_explanation");
 if(!str(x.observed_fact))reasons.push("fact_missing");
 if([x.observed_fact,x.body,x.alternative_explanation].some(v=>typeof v==="string"&&PRIVATE.test(v)))reasons.push("private_detail");
 const uniq=[...new Set(reasons)];
 return {accepted:!uniq.length,reasons:uniq,coverage:cov};
}

// ---- 4. a temporary snapshot for decide() ---------------------------------------------------------------------------
/** The accepted evidence as a snapshot in the compass-demand-v1 contract, beside what the base already holds. */
export function toSnapshot(base,job,accepted,{day}){
 const oid="GAP-"+job.job_id.slice(4,20);
 const groups=new Set(accepted.map(a=>a.independence_group));
 const signals=accepted.map((a,n)=>{
  let use=a.use_allowed;
  if(groups.size<2)use=stricter(use,ONE_SOURCE_CAP);
  return {signal_id:oid+"-S"+(n+1),opportunity_id:oid,evidence_id:oid+"-E"+(n+1),organization:str(a.body),task:str(a.task),observed_fact:str(a.observed_fact),
   source_url:safeLink(a.source_url),source_type:a.source_type,published_at:a.published_at,checked_at:day,review_by:job.valid_until,
   independence_group:a.independence_group,alternative_explanation:str(a.alternative_explanation),verification_question:job.question,recommended_use:use,missing_fields:[]};
 });
 const most=signals.reduce((m,s)=>USES.indexOf(s.recommended_use)>USES.indexOf(m)?s.recommended_use:m,"DISCOVERY_ONLY");
 const opportunity={opportunity_id:oid,title:job.public_wording,atomic_task:job.task_text,recommended_use:most,last_verified:day,next_review:job.valid_until,
  evidence_ids:signals.map(s=>s.evidence_id),experience_tags:[],disqualifying_conditions:[]};
 return {schema_version:SCHEMA,as_of:base?.as_of??day,synthetic:base?.synthetic===true,source_sha256:job.base_checksum,
  opportunities:[...(base?.opportunities??[]),opportunity],signals:[...(base?.signals??[]),...signals]};
}

/**
 * decide() on the temporary snapshot, only for the direction version it was made for.
 * The profile and the answers are copied, so nothing the user chose can change here. Returns null when the direction moved on.
 */
export function decideWithGap(temp,profile,answers,currentDirectionVersion){
 if(!temp||temp.direction_version!==currentDirectionVersion)return null;
 const snap=readSnapshot(temp.snapshot);
 return snap?decide(snap,structuredClone(profile??{}),structuredClone(answers??{})):null;
}

// ---- 5. one attempt, and the journal --------------------------------------------------------------------------------
/** The parts of a decision a screen could draw. Used to say whether the evidence changed the decision. */
const drawn=d=>JSON.stringify(d?{directions:d.directions.map(x=>[x.id,x.use,x.level]),blocked:d.blocked.map(b=>[b.id,b.reason]),question:d.question?.text??null,zero:d.zero?.reason??null}:null);

/**
 * @param {Awaited<ReturnType<typeof planJob>>} job
 * @param {object} ctx
 *   journal: {list():object[], append(record):void}: the existing research journal. Read first, always appended to.
 *   adapter: null, or {name, authorised:true, attempt(job)=>Promise<{route:string[],alternate_used?:string,candidates:object[],cost?:{usd?:number,calls?:number},handoff?:"automatic"|"manual"}>}
 *   base: the snapshot (as readSnapshot returns it) the gap was read on. profile, answers: what decide() got.
 *   currentDirectionVersion: ()=>string, read again when the answer arrives. now: ()=>Date.
 * @returns {Promise<{status:string,record:object,temp:object|null}>}
 */
export async function runJob(job,{journal,adapter=null,base,profile={},answers,currentDirectionVersion,now=()=>new Date()}){
 if(!journal||typeof journal.list!=="function"||typeof journal.append!=="function")throw new TypeError("runJob needs a journal");
 // The day of the decision rules what counts as dated and in force. The clock only says whether the answer came late.
 const day=answers?.day;
 if(!isDay(day))throw new TypeError("runJob needs answers.day, YYYY-MM-DD");
 const usable=!!adapter&&adapter.authorised===true&&typeof adapter.attempt==="function";
 const old=journal.list().filter(r=>r.job_id===job.job_id);
 // An attempt that was made is never made again for the same job. "unavailable" was no attempt: it is written once,
 // and a research adapter that becomes available later may still make the one attempt.
 const made=old.find(r=>r.started===true);
 if(made)return {status:"duplicate",record:made,temp:null};
 if(!usable&&old.length)return {status:"unavailable",record:old[0],temp:null};
 const head={job_id:job.job_id,kind:"research",task_key:job.task_key,task_version:job.task_version,direction_version:job.direction_version,
  base_checksum:job.base_checksum,market:job.market,question:job.question,source_type:job.source_type,budget:job.budget,deadline:job.deadline,
  revenue:false,commercial_outcome:null};
 const write=r=>{const rec={...head,...r};journal.append(rec);return rec;};
 if(!usable)
  return {status:"unavailable",record:write({status:"unavailable",started:false,adapter:adapter?.name??null,changed_decision:null,skipped:[],elapsed_ms:0,cost:null,hypothesis:null}),temp:null};
 const t0=now().getTime();
 let res;
 try{res=await adapter.attempt(structuredClone(job));}
 catch(e){return {status:"failed",record:write({status:"failed",started:true,adapter:adapter.name??null,error:String(e?.message??e).slice(0,200),changed_decision:null,skipped:[],elapsed_ms:now().getTime()-t0,cost:null,hypothesis:null}),temp:null};}
 const elapsed_ms=now().getTime()-t0,cost=res?.cost??null,handoff=res?.handoff==="manual"?"manual":"automatic";
 const common={started:true,adapter:adapter.name??null,handoff,route:Array.isArray(res?.route)?res.route:[],alternate_used:str(res?.alternate_used),elapsed_ms,cost};
 // A late answer, or one for a direction that has changed since, is written down and used for nothing.
 const today=now().toISOString().slice(0,10);
 if(today>job.deadline)return {status:"discarded_late",record:write({status:"discarded_late",...common,changed_decision:null,skipped:[],hypothesis:null}),temp:null};
 if(currentDirectionVersion()!==job.direction_version)return {status:"discarded_stale_direction",record:write({status:"discarded_stale_direction",...common,changed_decision:null,skipped:[],hypothesis:null}),temp:null};
 const routeOk=common.route.length===ROUTE.length&&common.route.every((r,n)=>r===ROUTE[n]);
 const list=Array.isArray(res?.candidates)?res.candidates:[],accepted=[],skipped=[],seen=[];
 list.forEach((c,n)=>{
  const at=safeLink(c?.source_url)||"(no link)";
  if(!routeOk){skipped.push({source:at,reasons:["route_differs"]});return;}
  if(n>=job.budget.max_sources){skipped.push({source:at,reasons:["over_budget"]});return;}
  const v=acceptEvidence(c,job,{day,seen});
  if(c&&key(c.independence_group))seen.push(c.independence_group);
  if(v.accepted)accepted.push(c);
  else skipped.push(v.coverage&&v.reasons.includes("task_partial")?{source:at,reasons:v.reasons,coverage:v.coverage}:{source:at,reasons:v.reasons});
 });
 if(!accepted.length)
  return {status:"no_usable_evidence",record:write({status:"no_usable_evidence",...common,changed_decision:false,accepted:[],skipped,
   hypothesis:"no usable evidence in one bounded attempt. This says nothing about demand."}),temp:null};
 const snapshot=toSnapshot(base,job,accepted,{day});
 const temp={temporary:true,job_id:job.job_id,direction_version:job.direction_version,snapshot};
 const before=decide(base,structuredClone(profile),structuredClone(answers)),after=decideWithGap(temp,profile,answers,currentDirectionVersion());
 const review_by=job.valid_until;
 const record=write({status:"accepted",...common,review_by,changed_decision:drawn(before)!==drawn(after),
  accepted:accepted.map(a=>({source:safeLink(a.source_url),body:str(a.body),published_at:a.published_at,independence_group:a.independence_group})),skipped,
  hypothesis:"the task exists at the source body. Whether it is bought from outside stays open."});
 return {status:"accepted",record,temp};
}

/**
 * Only a real opportunity, confirmed by a person, is tracked in Commercial_Outcomes_v1. A research record is never one:
 * this module writes nothing there, and says so.
 */
export const commercialTracking=record=>record?.kind==="opportunity"&&record.confirmed_by_person===true
 ?{track:true,sheet:"Commercial_Outcomes_v1"}:{track:false,reason:"research_output_is_not_revenue"};
