// Dated outside evidence about who has a task like the one the graduate described (experiment "demand discovery 01").
// Input: a snapshot built by scripts/demand-import.mjs from the signed export compass-demand-v1.json.
// This module decides and draws nothing. The same snapshot, day, profile and answers always give the same decision and trace.
// Three claims stay apart: what the graduate can do (their own words), that a task exists in an organisation (a dated
// public source), and that the organisation would buy the work from outside. The export has no field for the third, so it
// is never inferred here: a job post, a price list or a CRM say that the task exists, and no more.
// A missing value is never read as a negative: it gives UNKNOWN, and UNKNOWN leads to a question, not to a claim.
import {matchFamily} from "./ai-demand.js";

export const SCHEMA="compass-demand-v1";
/** What the export allows for a record, strictest first. Any other value keeps the record inactive. */
export const USES=["DO_NOT_RECOMMEND","NEEDS_REVIEW","DISCOVERY_ONLY","SHOW_AS_HYPOTHESIS","SHOW_WITH_EVIDENCE"];
export const SOURCE_TYPES=["job","index","public_award","website","primary_rfp"];
export const PASS="PASS",FAIL="FAIL",UNKNOWN="UNKNOWN",REMEDIABLE="REMEDIABLE";

const str=v=>typeof v==="string"?v.trim():"";
const norm=v=>str(v).replace(/\s+/g," ");
const orgKey=v=>norm(v).toLowerCase();
export const isDay=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+"T00:00:00Z"));
const stricter=(a,b)=>USES.indexOf(a)<=USES.indexOf(b)?a:b;

// Hosts that hold private working files. An address there is never shown, whatever the export says.
const INTERNAL=/(^|\.)(docs\.google\.com|drive\.google\.com|sheets\.google\.com|mail\.google\.com|calendar\.google\.com|sharepoint\.com|onedrive\.live\.com|1drv\.ms|notion\.so|slack\.com|atlassian\.net|dropbox\.com|airtable\.com|monday\.com|localhost|local|internal|lan)$|^\d{1,3}(\.\d{1,3}){3}$|^\[/i;
/** Only a plain https address of a public host is ever turned into a link. Returns "" for anything else. */
export function safeLink(u){
 if(typeof u!=="string"||/[\s<>"'`\\]/.test(u))return "";
 try{const x=new URL(u);return x.protocol==="https:"&&!x.username&&!x.password&&x.hostname.includes(".")&&!INTERNAL.test(x.hostname)?x.href:"";}catch{return "";}
}

// ---- the snapshot ---------------------------------------------------------------------------------------------------
/**
 * Reads a snapshot again at load time and keeps only the fields this module uses. The import command already did this;
 * the page does not trust the file it was given. Returns null when the shape is not the agreed one.
 */
export function readSnapshot(raw){
 if(!raw||typeof raw!=="object"||raw.schema_version!==SCHEMA||!isDay(raw.as_of)||!Array.isArray(raw.opportunities)||!Array.isArray(raw.signals))return null;
 const ids=a=>Array.isArray(a)?a.filter(x=>typeof x==="string"&&/^[\w.:-]{1,60}$/.test(x)):[];
 const text=(v,max=600)=>typeof v==="string"&&v.trim()&&v.length<=max?v.trim():null;
 const day=v=>isDay(v)?v:null,id=v=>typeof v==="string"&&/^[\w.:-]{1,60}$/.test(v)?v:null;
 const opportunities=raw.opportunities.filter(o=>o&&id(o.opportunity_id)).map(o=>({opportunity_id:o.opportunity_id,title:text(o.title,200),atomic_task:text(o.atomic_task),
  recommended_use:str(o.recommended_use),last_verified:day(o.last_verified),next_review:day(o.next_review),evidence_ids:ids(o.evidence_ids),
  experience_tags:ids(o.experience_tags),disqualifying_conditions:ids(o.disqualifying_conditions)}));
 const signals=raw.signals.filter(s=>s&&id(s.signal_id)).map(s=>({signal_id:s.signal_id,opportunity_id:id(s.opportunity_id),evidence_id:id(s.evidence_id),
  organization:text(s.organization,120),task:text(s.task),observed_fact:text(s.observed_fact),source_url:safeLink(s.source_url)||null,source_type:str(s.source_type),
  published_at:day(s.published_at),checked_at:day(s.checked_at),review_by:day(s.review_by),independence_group:id(s.independence_group),
  alternative_explanation:text(s.alternative_explanation),verification_question:text(s.verification_question,300),recommended_use:str(s.recommended_use),missing_fields:ids(s.missing_fields),review:s.review===true}));
 // synthetic: the snapshot was built from the marked test fixture. The mark travels with it, so a test result is never read as a real one.
 return {schema_version:SCHEMA,as_of:raw.as_of,synthetic:raw.synthetic===true,source_sha256:/^[0-9a-f]{64}$/.test(raw.source_sha256||"")?raw.source_sha256:null,opportunities,signals};
}

// ---- is a signal active today? --------------------------------------------------------------------------------------
/**
 * NEEDS_REVIEW, a date that passed, an unchecked source, an unknown source type or an unknown value keep a signal inactive.
 * A DO_NOT_RECOMMEND record that lapsed is not shown as a claim, and it still holds back the positive ones beside it
 * until someone checks it again: an inactive record never makes the page more permissive.
 * @returns {{state:"active"|"inactive"|"block"|"lapsed_block",use:string|null,reasons:string[]}}
 */
export function signalState(signal,opportunity,day){
 const reasons=[],use=signal?.recommended_use,over=opportunity?.recommended_use;
 if(!opportunity)reasons.push("opportunity_missing");
 else{
  if(!opportunity.evidence_ids.includes(signal.evidence_id))reasons.push("evidence_not_listed");
  if(!USES.includes(over))reasons.push("opportunity_use_unknown");else if(over==="NEEDS_REVIEW")reasons.push("opportunity_needs_review");
  if(!isDay(opportunity.last_verified))reasons.push("opportunity_unverified");else if(opportunity.last_verified>day)reasons.push("verified_in_future");
  if(!isDay(opportunity.next_review))reasons.push("next_review_missing");else if(day>=opportunity.next_review)reasons.push("opportunity_expired");
 }
 if(!USES.includes(use))reasons.push("use_unknown");else if(use==="NEEDS_REVIEW")reasons.push("needs_review");
 // The import command found something in this record that a person has to settle. Until then it shows nothing.
 if(signal.review)reasons.push("import_review");
 if(!isDay(signal.checked_at))reasons.push("unchecked");else if(signal.checked_at>day)reasons.push("checked_in_future");
 if(!isDay(signal.review_by))reasons.push("review_by_missing");else if(day>=signal.review_by)reasons.push("expired");
 if(!SOURCE_TYPES.includes(signal.source_type))reasons.push("source_type_unknown");
 const block=use==="DO_NOT_RECOMMEND"||over==="DO_NOT_RECOMMEND";
 if(block)return {state:reasons.length?"lapsed_block":"block",use:"DO_NOT_RECOMMEND",reasons};
 if(reasons.length)return {state:"inactive",use:null,reasons};
 let effective=stricter(use,over);
 const named=!!str(signal.organization)&&!signal.missing_fields.includes("organization");
 if(effective!=="DISCOVERY_ONLY"){
  if(!safeLink(signal.source_url))reasons.push("source_missing");
  if(!str(signal.observed_fact))reasons.push("fact_missing");
  if(reasons.length)return {state:"inactive",use:null,reasons};
  // An organisation that cannot be shown by name leaves a question to ask, and nothing to point at.
  if(!named){effective="DISCOVERY_ONLY";reasons.push("organization_withheld");}
 }
 if(effective==="DISCOVERY_ONLY"&&!str(signal.verification_question))return {state:"inactive",use:null,reasons:[...reasons,"question_missing"]};
 return {state:"active",use:effective,reasons};
}

// ---- does the task in the evidence fit what the graduate described? ------------------------------------------------
// Words are compared after a light normalisation of Hebrew: final letters, one or two prefix letters, a plural or verb
// ending, and inner vav and yod. Two different specific words in common are a fit. One is a question to the graduate.
// The sector is never compared: belonging to an industry says who the customer is, not which work this is.
const FINAL={"ם":"מ","ן":"נ","ץ":"צ","ף":"פ","ך":"כ"},PREFIX="והבלמשכ",SUFFIX=["יות","ימ","ות","תי","נו","יה","ה","ת","י"];
function forms(word,prefix=true){
 const base=word.replace(/[םןץףך]/g,c=>FINAL[c]).replace(/יי/g,"י").replace(/וו/g,"ו"),out=new Set([base]);
 if(!/[א-ת]/.test(base))return out;
 const heads=[base];
 if(prefix)for(let w=base,i=0;i<2&&w.length>3&&PREFIX.includes(w[0]);i++){w=w.slice(1);heads.push(w);}
 for(const h of heads){out.add(h);for(const s of SUFFIX)if(h.endsWith(s)&&h.length-s.length>=3)out.add(h.slice(0,-s.length));}
 for(const f of [...out]){const bare=f[0]+f.slice(1).replace(/[וי]/g,"");if(bare.length>=3)out.add(bare);}
 return out;
}
const words=text=>String(text||"").normalize("NFKC").toLowerCase().replace(/[֑-ׇ]/g,"").replace(/["'׳״`]/g,"").split(/[^0-9a-zא-ת]+/).filter(w=>w.length>=2&&!/^\d+$/.test(w));
// Words that appear in almost any description of work. Sharing one of them says nothing about the task.
const GENERIC=new Set(("של על עם את זה זו זאת גם או כל לא אם כי מה מי הם הן הוא היא אני אנחנו אתם יש היה היו הייתי להיות כדי עבור תחת בין אצל לפי ללא כולל כמו רק עוד כבר מאז אחרי לפני בלי אחד אחת שני שתי שלוש פעם יותר פחות מאוד הרבה קצת אותו אותה אותם שלי שלנו שלהם אלה אלו איך למה מתי איפה שאינם שאינו מלאה מלא כך אז עד אל מן בו בה בהם לו לה להם ממני אפשר צריך רוצה אי "+
 "עבודה עבדתי עובד עובדים עסק עסקים חברה חברות ארגון ארגונים לקוח לקוחות מערכת מערכות מידע תהליך תהליכים ניהול מנהל מנהלת בדיקה בניתי בנייה לבנות הכנה הכנתי להכין טיפול שירות חדש חדשה חדשים חדשות קיים קיימים שאלה שאלות מסמך מסמכים מסמכי נתונים נתון כלי כלים אוטומציה אוטומטי ai בינה מלאכותית שנה שנים חודש שבוע יום זמן שעות דבר דברים אנשים אדם צוות ניתוח יצירת יצירה ריכוז השלמת השלמה בירור פרטי פרטיות פרטיים מובנה מחדש צמצום עמידה תיקון העברה העברת מעבר טבלה טבלת טבלאות גיליון רשימה רשימת").split(" ").flatMap(w=>[...forms(w,false)]));
const specific=text=>{const seen=[];for(const w of words(text)){const f=forms(w);if([...f].some(x=>GENERIC.has(x)))continue;if(!seen.some(s=>[...f].some(x=>s.forms.has(x))))seen.push({word:w,forms:f});}return seen;};
/**
 * @param {string} mine what the graduate described: the action, the deliverable and what they are asked for
 * @param {string} theirs the task as the export words it
 * @returns {{status:"PASS"|"UNKNOWN"|"FAIL",shared:string[],family:string}} shared holds words of the export only
 */
export function taskFit(mine,theirs){
 const a=specific(mine),b=specific(theirs);
 const shared=b.filter(t=>a.some(u=>[...u.forms].some(x=>t.forms.has(x)))).map(t=>t.word);
 const fa=matchFamily(mine),fb=matchFamily(theirs),same=!!fa&&fa===fb,apart=!!fa&&!!fb&&fa!==fb;
 // A family and a word that belongs to it are one sign, counted once: one shared word stays a question in any family.
 const status=shared.length>=2?PASS:(shared.length===1&&!apart)||(same&&!shared.length)?UNKNOWN:FAIL;
 return {status,shared,family:same?fa:""};
}

// ---- what the export says about the graduate ------------------------------------------------------------------------
// Tags of the export, in words. A tag that is not listed here stays UNKNOWN: it is named in the trace and never guessed.
const EXPERIENCE={procurement:/רכש|מכרז|הצעות מחיר|ספקים/,operations:/תפעול|לוגיסטי|מחסן|משמרות|סידור עבודה/,project_management:/פרויקט/,
 legal_admin:/משפט|חוזים|חוזה|עורך דין|עורכת דין|עו"ד/,b2g_sales:/מכרז|מגזר ציבורי|ממשל|רשויות|עירי/,clinic_ops:/מרפא|קליניק/,
 healthcare_admin:/מזכיר.{0,6}רפוא|קופת חולים|בית חולים|רפואי/,customer_service_ops:/שירות לקוחות|מוקד/,bookkeeping:/הנהלת חשבונות|מנהל.{0,2} חשבונות|חשבוני|גבי+ה|רואה חשבון/};
/** check: what has to hold before approaching. hit: words of the graduate that say it does not hold. */
export const DISQUALIFIERS={
 cannot_read_hebrew_legal_tables:{check:"אתם קוראים טבלאות משפטיות בעברית"},
 promises_zero_human_review:{check:"אתם לא מבטיחים עבודה בלי בדיקה של אדם",hit:/בלי (שום )?בדיקה (של אדם|אנושית)|ללא בדיקה אנושית|בלי מגע יד אדם|אוטומטית? לגמרי/},
 targets_ila_real_estate_tenders:{check:"לא מדובר במכרזי רמ\"י או נדל\"ן",hit:/רמ["״]י|רשות מקרקעי ישראל|מכרזי נדל["״]ן|מכרזי קרקע/},
 no_privacy_amendment13_compliance:{check:"העבודה עומדת בתיקון 13 לחוק הגנת הפרטיות"},
 stores_phi_in_unsecured_llm:{check:"מידע רפואי לא נשמר בכלי AI לא מאובטח",hit:/(העליתי|העלינו|הכנסתי|שמרתי)[^.]{0,40}(מידע רפואי|תיקים רפואיים|תיק רפואי)[^.]{0,40}(ChatGPT|צ'אט|GPT|בינה)/i},
 no_financial_data_controls:{check:"יש לכם בקרות על נתונים כספיים"},
};
function experience(o,text){
 const known=o.experience_tags.filter(t=>EXPERIENCE[t]);
 return {status:known.some(t=>EXPERIENCE[t].test(text))?PASS:UNKNOWN,unknown:o.experience_tags.filter(t=>!EXPERIENCE[t])};
}
function disqualifiers(o,text){
 const tags=o.disqualifying_conditions,hits=tags.filter(t=>DISQUALIFIERS[t]?.hit?.test(text));
 return {status:hits.length?FAIL:tags.length?UNKNOWN:PASS,hits,checks:tags.filter(t=>DISQUALIFIERS[t]).map(t=>DISQUALIFIERS[t].check),unknown:tags.filter(t=>!DISQUALIFIERS[t])};
}
const ABILITY={tested:PASS,untested:REMEDIABLE,learned:REMEDIABLE},ACCESS={direct:PASS,intro:PASS,none:REMEDIABLE};
/** The tags this module can put in words. The import command lists every other tag, so that someone words it. */
export const KNOWN_TAGS={experience:Object.keys(EXPERIENCE),disqualifiers:Object.keys(DISQUALIFIERS)};

// ---- the decision ---------------------------------------------------------------------------------------------------
// The more a use allows to show, the earlier it comes: evidence before a hypothesis, a hypothesis before a question.
const RANK=u=>USES.indexOf(u);
const fact=x=>({signal_id:x.s.signal_id,evidence_id:x.s.evidence_id,use:x.use,source_type:x.s.source_type,published_at:x.s.published_at,checked_at:x.s.checked_at,
 // A question-only record carries its question and its date. The fact, the address and the name stay out.
 ...(x.use==="DISCOVERY_ONLY"?{}:{observed_fact:x.s.observed_fact,source_url:safeLink(x.s.source_url),alternative_explanation:x.s.alternative_explanation}),
 verification_question:x.s.verification_question});
const groupsOf=list=>new Set(list.map(x=>x.s.independence_group??"?"));
/**
 * @param {ReturnType<typeof readSnapshot>} snapshot
 * @param {{direction?:string,experience?:string,access?:string,ability?:string,own?:""|"asked"|"paid"}} profile
 *   direction: the direction they state now, in their words: the offer sentence, or the action and what they are asked for while
 *   no sentence is written. A sentence the graduate rewrote replaces the story it came from. experience: everything they wrote.
 *   own: their own direct evidence, that someone asked for this or paid for it.
 * @param {{day:string,confirmed?:Record<string,boolean>,rejected?:string[]}} answers day: the day of the decision, YYYY-MM-DD.
 *   The snapshot never carries a day of its own: a file cannot switch off the expiry of what it holds.
 */
export function decide(snapshot,profile={},{day:today,confirmed={},rejected=[]}={}){
 if(!isDay(today))throw new TypeError("decide needs a day, YYYY-MM-DD");
 const mine=str(profile.direction),all=[mine,str(profile.experience)].join(" "),own=["asked","paid"].includes(profile.own)?profile.own:"";
 const trace={schema:SCHEMA,as_of:snapshot?.as_of??null,day:today,synthetic:snapshot?.synthetic===true,source_sha256:snapshot?.source_sha256??null,signals:[],opportunities:[],directions:[],blocked:[],lead:null,question:null,zero:null};
 const out={directions:[],blocked:[],lead:null,question:null,zero:null,trace};
 const done=reason=>{
  if(own)out.directions.unshift({id:"own",kind:"own",level:own==="paid"?"offer":"outreach",use:null,label:"",named:false,facts:[],sources:0,question:"",checks:[],
   conditions:{task:PASS,experience:PASS,ability:ABILITY[str(profile.ability)]??UNKNOWN,access:PASS,evidence:PASS,purchase:own==="paid"?PASS:UNKNOWN,disqualifiers:PASS}});
  const outside=out.directions.filter(d=>d.kind==="external");
  out.lead=out.directions[0]?.id??null;
  if(outside[0]?.question)out.question={kind:"verify",text:outside[0].question,opportunity_id:outside[0].opportunity_id,signal_id:outside[0].facts.find(f=>f.verification_question)?.signal_id??null};
  if(!outside.length&&!out.question&&!out.blocked.length)out.zero={reason};
  trace.directions=out.directions.map(d=>({id:d.id,kind:d.kind,use:d.use,level:d.level,evidence_ids:d.facts.map(f=>f.evidence_id),sources:d.sources,conditions:d.conditions}));
  trace.blocked=out.blocked.map(b=>({id:b.id,reason:b.reason,evidence_ids:b.facts.map(f=>f.evidence_id)}));
  trace.lead=out.lead;trace.question=out.question&&{kind:out.question.kind,opportunity_id:out.question.opportunity_id,signal_id:out.question.signal_id??null};trace.zero=out.zero;
  return out;
 };
 if(!snapshot||!snapshot.signals.length)return done("no_snapshot");
 const byId=new Map(snapshot.opportunities.map(o=>[o.opportunity_id,o]));
 const states=snapshot.signals.map(s=>{const o=byId.get(s.opportunity_id),st=signalState(s,o,today);return {s,o,...st,reasons:[...st.reasons]};});
 let fitted=false,held=false,bare=false,denied=false,refused=false,ask=null;
 const match=new Map();
 for(const o of snapshot.opportunities){
  const theirs=[o.title,o.atomic_task].filter(Boolean).join(" "),fit=taskFit(mine,theirs),row={opportunity_id:o.opportunity_id,fit:fit.status,shared:fit.shared.length,family:fit.family,included:false,reasons:[]};
  trace.opportunities.push(row);
  if(fit.status===FAIL){row.reasons.push("task_differs");continue;}
  const here=states.filter(x=>x.o===o);
  // A signal that names a task of its own has to fit as well: evidence about one task is not evidence about another.
  for(const x of here)if(x.state==="active"&&x.s.task&&norm(x.s.task)!==norm(o.atomic_task)&&taskFit(mine,x.s.task).status===FAIL){x.state="inactive";x.use=null;x.reasons.push("signal_task_differs");}
  const live=here.filter(x=>x.state==="active"),blocks=here.filter(x=>x.state==="block"),lapsed=here.filter(x=>x.state==="lapsed_block");
  // What the file holds about this very task. A task that is listed with no record about it has no outside evidence:
  // saying that evidence exists and waits for review would be a claim that nothing in the file supports.
  const about=here.filter(x=>!x.reasons.includes("signal_task_differs"));
  if(fit.status===UNKNOWN){
   if(confirmed[o.opportunity_id]===false){row.reasons.push("task_denied_by_user");denied=true;continue;}
   if(confirmed[o.opportunity_id]!==true){
    if(live.length||blocks.length){row.reasons.push("task_needs_confirmation");ask??={kind:"confirm_task",text:o.title||o.atomic_task||"",opportunity_id:o.opportunity_id};}
    else row.reasons.push(about.length?"evidence_inactive":"no_signals_for_task");
    continue;
   }
   row.reasons.push("task_confirmed_by_user");
  }
  if(!about.length){row.reasons.push("no_signals_for_task");bare=true;continue;}
  fitted=true;
  if(!live.length&&!blocks.length){row.reasons.push(lapsed.length?"block_pending_review":"evidence_inactive");held=true;continue;}
  const exp=experience(o,all),dq=disqualifiers(o,all);
  const base={task:PASS,experience:exp.status,ability:ABILITY[str(profile.ability)]??UNKNOWN,access:ACCESS[str(profile.access)]??UNKNOWN,purchase:UNKNOWN,disqualifiers:dq.status};
  for(const t of [...exp.unknown,...dq.unknown])row.reasons.push("tag_unknown:"+t);
  // Their own words say a condition of this task does not hold: the task is held back as a whole, and no organisation is named.
  if(dq.status===FAIL){
   row.reasons.push(...dq.hits.map(t=>"disqualified:"+t));
   out.blocked.push({id:"dq:"+o.opportunity_id,kind:"external",opportunity_id:o.opportunity_id,title:o.title||"",reason:"disqualified",hits:dq.hits.map(t=>DISQUALIFIERS[t].check),
    use:null,label:"",named:false,level:"discovery",facts:[],sources:0,question:"",checks:[],conditions:{...base,evidence:UNKNOWN}});
   continue;
  }
  // one direction for each organisation; question-only records of the task share one direction
  const byOrg=new Map();
  for(const x of live){const k=x.use==="DISCOVERY_ONLY"?"?":orgKey(x.s.organization);byOrg.set(k,[...(byOrg.get(k)||[]),x]);}
  for(const b of blocks){const k=orgKey(b.s.organization)||"?";if(!byOrg.has(k))byOrg.set(k,[]);}
  for(const [k,list] of byOrg){
   list.sort((x,y)=>RANK(y.use)-RANK(x.use));
   const against=blocks.filter(b=>!str(b.s.organization)||orgKey(b.s.organization)===k),waiting=lapsed.filter(b=>!str(b.s.organization)||orgKey(b.s.organization)===k);
   const first=list[0]||against[0],id="ext:"+o.opportunity_id+":"+first.s.signal_id,use=list[0]?.use??"DO_NOT_RECOMMEND";
   const named=k!=="?"&&use!=="DISCOVERY_ONLY"&&(list.length?true:!against[0].s.missing_fields.includes("organization")&&!!safeLink(against[0].s.source_url));
   // "outreach" is an approach to check a need. It takes evidence that may be shown as evidence, every condition of the task
   // put in words, and an ability that was tried. Anything less stays at discovery: a question, and no approach yet.
   const item={id,kind:"external",opportunity_id:o.opportunity_id,title:o.title||"",use,label:named?norm(first.s.organization):"",named,
    level:use==="SHOW_WITH_EVIDENCE"&&!dq.unknown.length&&base.ability!==REMEDIABLE?"outreach":"discovery",facts:list.map(fact),sources:groupsOf(list).size,
    question:list.find(x=>str(x.s.verification_question))?.s.verification_question||"",checks:dq.checks,conditions:{...base,evidence:use==="SHOW_WITH_EVIDENCE"?PASS:UNKNOWN}};
   match.set(id,fit.shared.length);
   if(against.length){
    // A valid record against an organisation holds it back. With a record in favour beside it the two disagree, and that goes to clarification.
    const facts=against.map(b=>({...fact({...b,use:"DO_NOT_RECOMMEND"}),...(named?{}:{observed_fact:null,source_url:"",alternative_explanation:null})}));
    out.blocked.push({...item,use:"DO_NOT_RECOMMEND",level:"discovery",reason:list.length?"contradiction":"do_not_recommend",facts:[...facts,...item.facts]});
    row.reasons.push((list.length?"contradiction:":"do_not_recommend:")+first.s.signal_id);
   }else if(waiting.length){row.reasons.push("block_pending_review");held=true;}
   else if(rejected.includes(id)){row.reasons.push("user_rejected:"+id);refused=true;}
   else{out.directions.push(item);row.included=true;}
  }
 }
 for(const x of states)trace.signals.push({signal_id:x.s.signal_id,evidence_id:x.s.evidence_id,opportunity_id:x.s.opportunity_id,state:x.state,use:x.use,reasons:x.reasons});
 const order=new Map(snapshot.opportunities.map((o,i)=>[o.opportunity_id,i]));
 // A fixed order, so the same input always leads with the same direction. It is an order and never a score, and it is not shown.
 out.directions.sort((a,b)=>RANK(b.use)-RANK(a.use)||match.get(b.id)-match.get(a.id)||b.sources-a.sources||order.get(a.opportunity_id)-order.get(b.opportunity_id)||(a.id<b.id?-1:a.id>b.id?1:0));
 if(!out.directions.length&&ask)out.question=ask;
 return done(refused?"user_rejected":denied?"user_declined":held||fitted?"evidence_inactive":bare?"no_signals_for_task":"task_differs");
}

/** The direction that the chosen buyer belongs to: the name has to be the same, letter for letter. Evidence about one organisation never supports another. */
export const attached=(decision,buyer)=>decision.directions.find(d=>d.kind==="external"&&d.named&&norm(buyer)===d.label)||null;
/** A question-only direction belongs to the task and to no organisation: it stays as long as the task fits. */
export const questionOnly=decision=>decision.directions.find(d=>d.kind==="external"&&d.use==="DISCOVERY_ONLY")||null;
/** A valid record against the chosen buyer, by the same letter-for-letter rule. */
export const heldBack=(decision,buyer)=>decision.blocked.find(b=>b.named&&norm(buyer)===b.label)||null;
