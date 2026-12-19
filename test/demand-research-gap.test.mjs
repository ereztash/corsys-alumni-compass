// Acceptance tests of the research-gap adapter (demand-research-gap.js). Everything runs on the marked synthetic fixture
// and on mock adapters: a pass says that the rules hold, and says nothing about real demand or about a real research route.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,mkdtempSync,rmSync,existsSync,writeFileSync,readdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {readSnapshot,decide} from "../demand-evidence.js";
import {build,sha256} from "../scripts/demand-import.mjs";
import {GAP_REASONS,flagOn,unsafeInput,readGap,planJob,acceptEvidence,componentsOf,toSnapshot,decideWithGap,runJob,commercialTracking} from "../demand-research-gap.js";
import {main as localMain} from "../scripts/research-gap-local.mjs";

const FIXTURE=fileURLToPath(new URL("./fixtures/demand/compass-demand-v1.synthetic.json",import.meta.url));
const BYTES=readFileSync(FIXTURE),SHA=sha256(BYTES);
const fixture=()=>JSON.parse(BYTES.toString("utf8"));
const snap=(change=()=>{})=>{const raw=fixture();change(raw);return readSnapshot(build(raw,{sha:SHA}).snapshot);};
const DAY="2026-12-02",ANSWERS=Object.freeze({day:DAY,confirmed:{},rejected:[]});

// Synthetic graduates. ARCHIVE fits no task of the fixture (task_differs). COLLECT fits a task whose records are removed below (no_signals_for_task).
const ARCHIVE_TASK="בדיקת איכות מדגמית של קבצים סרוקים ומפתוח עם סימון חריגים";
const ARCHIVE={direction:ARCHIVE_TASK,experience:"עבדתי בארכיון וסרקתי תיקים"};
const COLLECT_TASK="לבנות גיליון שמעדכן סטטוס גבייה פעם אחת ומעביר אותו לשתי המערכות";
const COLLECT={direction:COLLECT_TASK,experience:"אני מנהלת חשבונות בחברת שירות"};
const noCollectSignals=raw=>{raw.signals=raw.signals.filter(s=>s.opportunity_id!=="SYN-OPP-03");};

const ARCHIVE_PARTS=["בדיקת איכות מדגמית של קבצים סרוקים","מפתוח","סימון חריגים"];
const input=(over={})=>({task:{key:"archive-qa",version:"v1",approved:true,text:ARCHIVE_TASK,components:ARCHIVE_PARTS},buyer_roles:["archive_body"],direction_version:"dir-1",base_checksum:SHA,
 needed_evidence:"primary_rfp",valid_until:"2027-01-31",public_wording:"בדיקת איכות מדגמית ומפתוח של מסמכים סרוקים",checked_sources:[],
 question:{text:"האם בקרת האיכות נרכשת בנפרד מהסריקה, או כלולה אצל ספק הסריקה?",audience:"public_source"},market:"IL",day:DAY,...over});
const collectInput=(over={})=>input({task:{key:"collect-sync",version:"v1",approved:true,text:COLLECT_TASK,components:["עדכון סטטוס גבייה","העברה לשתי המערכות"]},public_wording:"עדכון סטטוס גבייה בין שתי מערכות",
 needed_evidence:"job",...over});

// A candidate as the research route writes it down after opening the source. Synthetic body, reserved address.
// source_text is what the source said when it was opened; each covered component quotes it word for word.
const ARCHIVE_TEXT="חוברת המכרז מחייבת בדיקת איכות מדגמית של קבצי Image, מפתוח מול קובץ בקרה וסימון חריגים בכל אצווה (נתוני בדיקה)";
const ARCHIVE_COVERS=[{component:0,quote:"בדיקת איכות מדגמית"},{component:1,quote:"מפתוח מול קובץ בקרה"},{component:2,quote:"סימון חריגים"}];
const CAND=(over={})=>({opened:true,source_url:"https://synthetic-source.invalid/rfp/scan-01",source_type:"primary_rfp",body:"מינהל דוגמה (נתוני בדיקה)",
 buyer_role:"archive_body",source_text:ARCHIVE_TEXT,covers:ARCHIVE_COVERS,
 task:"בדיקת איכות מדגמית של קבצי Image ומפתוח עם סימון חריגים מול קובץ בקרה",observed_fact:"חוברת המכרז מחייבת בדיקת איכות מדגמית ובקרה חוזרת (נתוני בדיקה)",
 published_at:"2026-11-29",independence_group:"syn-rfp-1",use_allowed:"SHOW_WITH_EVIDENCE",alternative_explanation:"ייתכן שהבקרה כלולה בחבילת הספק ולא נרכשת בנפרד (נתוני בדיקה)",...over});
const COLLECT_CAND=(over={})=>CAND({source_url:"https://synthetic-source.invalid/job/collect-01",source_type:"job",task:"עדכון סטטוס גבייה בגיליון והעברתו לשתי המערכות",
 observed_fact:"מודעת דרושים לתפקיד שכולל עדכון סטטוס גבייה בשתי מערכות (נתוני בדיקה)",independence_group:"syn-job-1",
 source_text:"דרוש/ה לעדכון סטטוס גבייה בגיליון והעברתו לשתי המערכות (נתוני בדיקה)",covers:[{component:0,quote:"עדכון סטטוס גבייה"},{component:1,quote:"לשתי המערכות"}],...over});

const memJournal=(start=[])=>{const rows=[...start];return {rows,list:()=>rows.map(r=>structuredClone(r)),append:r=>rows.push(structuredClone(r))};};
const mockAdapter=(candidates,over={})=>{const a={name:"mock",authorised:true,calls:0,attempt:async()=>{a.calls++;return {route:["official_index","source_document"],candidates:structuredClone(candidates),cost:{usd:0,calls:1},...over};}};return a;};
const NOW=()=>new Date("2026-12-02T10:00:00Z");
const deepFreeze=o=>{if(o&&typeof o==="object"){Object.freeze(o);for(const v of Object.values(o))deepFreeze(v);}return o;};

/** decide → readGap → planJob → runJob, the whole path on one case. */
async function flow({base,profile,inp,adapter,journal=memJournal(),version=()=>inp.direction_version,now=NOW,flag=true}){
 const decision=decide(base,profile,ANSWERS);
 const gap=readGap(decision,inp,{flag,log:journal.list()});
 if(gap.action!=="bounded_research")return {decision,gap,journal};
 const job=await planJob(gap,inp,{deadline:"2026-12-09"});
 const res=await runJob(job,{journal,adapter,base,profile,answers:ANSWERS,currentDirectionVersion:version,now});
 return {decision,gap,job,res,journal};
}

// ---- the two gap reasons, each with a mock adapter -------------------------------------------------------------------
test("task_differs: a gap is read, one bounded attempt is made, and the accepted evidence changes the decision as a hypothesis",async()=>{
 const base=snap(),f=await flow({base,profile:ARCHIVE,inp:input(),adapter:mockAdapter([CAND()])});
 assert.equal(f.decision.zero.reason,"task_differs");
 assert.equal(f.gap.action,"bounded_research");
 assert.equal(f.res.status,"accepted");
 assert.equal(f.res.record.changed_decision,true);
 const after=decideWithGap(f.res.temp,ARCHIVE,ANSWERS,"dir-1");
 assert.equal(after.directions.length,1);
 // one independent source: shown at most as a hypothesis, at the discovery step
 assert.equal(after.directions[0].use,"SHOW_AS_HYPOTHESIS");
 assert.equal(after.directions[0].level,"discovery");
 assert.equal(after.directions[0].question,input().question.text);
});

test("no_signals_for_task: the same path runs for a listed task with no record about it",async()=>{
 const base=snap(noCollectSignals),f=await flow({base,profile:COLLECT,inp:collectInput(),adapter:mockAdapter([COLLECT_CAND()])});
 assert.equal(f.decision.zero.reason,"no_signals_for_task");
 assert.equal(f.gap.gap,"no_signals_for_task");
 assert.equal(f.res.status,"accepted");
 assert.equal(f.res.record.changed_decision,true);
});

test("the temporary snapshot keeps the contract: readSnapshot reads it whole, and decide() itself was not changed",async()=>{
 const base=snap(),f=await flow({base,profile:ARCHIVE,inp:input(),adapter:mockAdapter([CAND()])});
 const read=readSnapshot(f.res.temp.snapshot);
 assert.ok(read);
 assert.equal(read.signals.length,base.signals.length+1);
 assert.equal(read.source_sha256,SHA);
 assert.equal(read.synthetic,true);
 // the base decision is the same before and after the whole run
 assert.deepEqual(decide(base,ARCHIVE,ANSWERS),f.decision);
});

// ---- the flag ---------------------------------------------------------------------------------------------------------
test("flag off: nothing leaves readGap, and only researchGap=1 turns it on",()=>{
 const d=decide(snap(),ARCHIVE,ANSWERS);
 assert.deepEqual(readGap(d,input()),{action:"none",reason:"flag_off",gap:null,task:null,question:null,existing:null});
 assert.equal(readGap(d,input(),{flag:"1"}).action,"none");
 for(const s of ["","?evidence=1","?researchGap=0","?researchGap=true","?researchgap=1",null,undefined])assert.equal(flagOn(s),false,String(s));
 assert.equal(flagOn("?pilot=1&researchGap=1"),true);
});

test("flag off: no page, script or view of the app loads the adapter",()=>{
 const root=fileURLToPath(new URL("..",import.meta.url));
 const files=[...readdirSync(root).filter(f=>/\.(js|html)$/.test(f)&&f!=="demand-research-gap.js"),...readdirSync(join(root,"api")).filter(f=>f.endsWith(".js")).map(f=>"api/"+f)];
 for(const f of files)assert.ok(!readFileSync(join(root,f),"utf8").includes("demand-research-gap"),f);
});

// ---- what is not a gap ------------------------------------------------------------------------------------------------
test("no_snapshot, a refusal, a declined task, a contradiction, a held block and lapsed evidence are not the gap trigger",()=>{
 const g=(d,i=input())=>readGap(d,i,{flag:true});
 assert.equal(g(decide(null,ARCHIVE,ANSWERS)).reason,"not_a_gap:no_snapshot");
 assert.equal(g(decide(readSnapshot({schema_version:"compass-demand-v1",as_of:DAY,opportunities:[],signals:[]}),ARCHIVE,ANSWERS)).reason,"not_a_gap:no_snapshot");
 const TENDER={direction:"לבנות טבלת בדיקה של תנאי סף וחוסרים בתיק ההגשה",experience:"רכזת מכרזים"};
 const lead=decide(snap(),TENDER,ANSWERS).lead;
 assert.equal(g(decide(snap(),TENDER,{...ANSWERS,rejected:[lead]})).action,"none");
 assert.match(g(decide(snap(),TENDER,{...ANSWERS,rejected:[lead]})).reason,/^not_a_gap:/);
 // a question to confirm the task is not a gap (the ambiguous wording shares one word with the tender task)
 const ambiguous=decide(snap(),{direction:"בדיקת איכות מדגמית של קבצים סרוקים ומפתוח מול קובץ בקרה"},ANSWERS);
 assert.equal(g(ambiguous).reason,"not_a_gap:has_question");
 const declined=decide(snap(),{direction:"בדיקת איכות מדגמית של קבצים סרוקים ומפתוח מול קובץ בקרה"},{...ANSWERS,confirmed:{"SYN-OPP-01":false}});
 assert.equal(g(declined).reason,"not_a_gap:user_declined");
 // every record of the tender task lapsed
 const lapsed=decide(snap(raw=>{for(const s of raw.signals)s.review_by="2026-12-01";}),TENDER,ANSWERS);
 assert.equal(g(lapsed).reason,"not_a_gap:evidence_inactive");
 // a valid record against the organisation, beside one in favour: contradiction, held, not a gap
 const contra=decide(snap(raw=>{raw.signals.push({...raw.signals[0],signal_id:"SYN-S99",evidence_id:"SYN-E99",recommended_use:"DO_NOT_RECOMMEND"});raw.opportunities[0].evidence_ids.push("SYN-E99");}),TENDER,ANSWERS);
 assert.ok(contra.blocked.length);
 assert.equal(g(contra).action,"none");
 // the input itself lapsed
 assert.equal(g(decide(snap(),ARCHIVE,ANSWERS),input({valid_until:DAY})).reason,"not_a_gap:validity_expired");
});

test("empty lists alone never make a gap: zero has to name it, and the trace has to agree",()=>{
 const d=decide(snap(),ARCHIVE,ANSWERS);
 const g=x=>readGap(x,input(),{flag:true});
 assert.equal(g({...d,zero:null}).reason,"not_a_gap:no_zero");
 assert.equal(g({directions:[],blocked:[],question:null,zero:{reason:"task_differs"}}).reason,"unsafe_input:decision");
 assert.equal(g({...d,trace:{...d.trace,zero:{reason:"no_signals_for_task"}}}).reason,"unsafe_input:trace_mismatch");
 assert.equal(g({...d,trace:{...d.trace,opportunities:[]}}).reason,"unsafe_input:trace_mismatch");
 assert.equal(g({...d,trace:{...d.trace,opportunities:d.trace.opportunities.map((o,n)=>n?o:{...o,reasons:["evidence_inactive"]})}}).reason,"unsafe_input:trace_mismatch");
 for(const r of GAP_REASONS)assert.ok(["task_differs","no_signals_for_task"].includes(r));
});

// ---- unsafe or ambiguous input: no task leaves ------------------------------------------------------------------------
test("unsafe input: no task leaves, and the reason names the field",()=>{
 const d=decide(snap(),ARCHIVE,ANSWERS);
 const cases={task_not_approved:input({task:{...input().task,approved:false}}),task:input({task:{...input().task,key:"a b"}}),direction_version:input({direction_version:""}),
  base_checksum:input({base_checksum:"abc"}),needed_evidence:input({needed_evidence:"rumour"}),valid_until:input({valid_until:"31.1.2027"}),
  public_wording:input({public_wording:"פנו אלינו ב-https://example.org"}),checked_sources:input({checked_sources:[{}]}),
  task_components:input({task:{...input().task,components:[]}}),buyer_roles:input({buyer_roles:[]}),
  question:input({question:{text:"התקשרו 050-1234567",audience:"public_source"}}),market:input({market:"israel"})};
 for(const [why,i] of Object.entries(cases)){
  assert.equal(unsafeInput(i),why,why);
  const r=readGap(d,i,{flag:true});
  assert.equal(r.action,"none",why);assert.equal(r.task,null,why);assert.equal(r.reason,"unsafe_input:"+why,why);
 }
 assert.equal(readGap(d,input({public_wording:"כתבו ל-someone@example.org"}),{flag:true}).task,null);
 assert.equal(readGap(d,input({base_checksum:"f".repeat(64)}),{flag:true}).reason,"unsafe_input:base_checksum_differs");
 assert.equal(readGap(d,null,{flag:true}).reason,"unsafe_input:input");
});

// ---- the order of preference ------------------------------------------------------------------------------------------
test("preference: use_existing, then clarify or bounded_research, else stop",()=>{
 const d=decide(snap(),ARCHIVE,ANSWERS);
 const kept={job_id:"gap-x",status:"accepted",task_key:"archive-qa",task_version:"v1",direction_version:"dir-1",base_checksum:SHA,review_by:"2027-01-31"};
 assert.equal(readGap(d,input(),{flag:true,log:[kept]}).action,"use_existing");
 assert.equal(readGap(d,input(),{flag:true,log:[{...kept,review_by:DAY}]}).action,"stop");
 assert.equal(readGap(d,input(),{flag:true,log:[{...kept,direction_version:"dir-0"}]}).action,"bounded_research");
 assert.equal(readGap(d,input({question:{text:"האם עשית מפתוח מול קובץ בקרה?",audience:"graduate"}}),{flag:true}).action,"clarify");
 assert.deepEqual(readGap(d,input({question:null}),{flag:true}).reason,"no_decisive_question");
 assert.equal(readGap(d,input({checked_sources:[{source_url:"https://x.example.gov/i",route:"official_index",task_key:"archive-qa"}]}),{flag:true}).reason,"route_already_checked");
 assert.equal(readGap(d,input(),{flag:true,log:[{...kept,status:"no_usable_evidence"}]}).reason,"attempt_already_made:no_usable_evidence");
});

// ---- the job ----------------------------------------------------------------------------------------------------------
test("the job names everything the brief asks for, and the same attempt always gets the same id",async()=>{
 const d=decide(snap(),ARCHIVE,ANSWERS),gap=readGap(d,input(),{flag:true});
 const a=await planJob(gap,input(),{deadline:"2026-12-09"}),b=await planJob(gap,input(),{deadline:"2026-12-09"});
 for(const k of ["job_id","direction_version","base_checksum","task_key","market","budget","deadline","question","source_type","disqualifiers"])assert.ok(a[k]!==undefined&&a[k]!=="",k);
 assert.equal(a.job_id,b.job_id);
 const other=await planJob(readGap(d,input({direction_version:"dir-2"}),{flag:true}),input({direction_version:"dir-2"}),{deadline:"2026-12-09"});
 assert.notEqual(other.job_id,a.job_id);
 // the deadline never passes the validity of the input
 assert.equal((await planJob(gap,input({valid_until:"2026-12-05"}),{deadline:"2026-12-09"})).deadline,"2026-12-05");
 await assert.rejects(planJob({action:"clarify"},input(),{deadline:"2026-12-09"}));
 await assert.rejects(planJob(gap,input(),{deadline:"2026-11-01"}));
});

// ---- duplicates, late answers, a direction that moved -----------------------------------------------------------------
test("duplicate: a second run of the same job reads the journal and makes no second attempt",async()=>{
 const base=snap(),journal=memJournal(),adapter=mockAdapter([CAND()]);
 const f=await flow({base,profile:ARCHIVE,inp:input(),adapter,journal});
 const again=await runJob(f.job,{journal,adapter,base,profile:ARCHIVE,answers:ANSWERS,currentDirectionVersion:()=>"dir-1",now:NOW});
 assert.equal(again.status,"duplicate");
 assert.equal(adapter.calls,1);
 assert.equal(journal.rows.length,1);
 // and readGap on the next visit uses what is there
 assert.equal(readGap(f.decision,input(),{flag:true,log:journal.list()}).action,"use_existing");
});

test("late version: an answer for a direction that changed, or after the deadline, is recorded and used for nothing",async()=>{
 const base=snap();
 let v="dir-1";
 const moving=mockAdapter([CAND()]);moving.attempt=async()=>{v="dir-2";return {route:["official_index","source_document"],candidates:[CAND()]};};
 const stale=await flow({base,profile:ARCHIVE,inp:input(),adapter:moving,version:()=>v});
 assert.equal(stale.res.status,"discarded_stale_direction");
 assert.equal(stale.res.temp,null);
 const late=await flow({base,profile:ARCHIVE,inp:input(),adapter:mockAdapter([CAND()]),now:()=>new Date("2026-12-10T08:00:00Z")});
 assert.equal(late.res.status,"discarded_late");
 assert.equal(late.res.temp,null);
 // a temporary snapshot is refused for any other direction version
 const ok=await flow({base,profile:ARCHIVE,inp:input(),adapter:mockAdapter([CAND()])});
 assert.equal(decideWithGap(ok.res.temp,ARCHIVE,ANSWERS,"dir-2"),null);
});

// ---- unavailable ------------------------------------------------------------------------------------------------------
test("no authorised research adapter: the journal says unavailable, and never that research started",async()=>{
 for(const adapter of [null,{name:"x",attempt:async()=>({})},{name:"x",authorised:false,attempt:async()=>({})}]){
  const f=await flow({base:snap(),profile:ARCHIVE,inp:input(),adapter});
  assert.equal(f.res.status,"unavailable");
  assert.equal(f.res.record.started,false);
  assert.equal(f.res.temp,null);
  assert.ok(!JSON.stringify(f.res.record).match(/started":true|research started/));
 }
});

// ---- evidence that does not fit ---------------------------------------------------------------------------------------
test("unsuitable evidence: each failed rule is a reason, and no usable evidence is never read as no demand",async()=>{
 const job=await planJob(readGap(decide(snap(),ARCHIVE,ANSWERS),input(),{flag:true}),input(),{deadline:"2026-12-09"});
 const why=c=>acceptEvidence(c,job,{day:DAY}).reasons;
 assert.deepEqual(why(CAND()),[]);
 assert.ok(why(CAND({opened:false})).includes("source_not_opened"));
 assert.ok(why(CAND({source_url:"https://docs.google.com/x"})).includes("source_link_unsafe"));
 assert.ok(why(CAND({body:""})).includes("body_unknown"));
 assert.ok(why(CAND({source_type:"job"})).includes("source_type_differs"));
 assert.ok(why(CAND({covers:[]})).includes("task_mismatch"));
 assert.ok(why(CAND({covers:"הכול"})).includes("task_uncertain"));
 assert.ok(why(CAND({covers:[{component:0,quote:"סימון ספרים בספרייה"}]})).includes("quote_not_in_source"));
 assert.ok(why(CAND({source_text:""})).includes("source_text_missing"));
 assert.ok(why(CAND({buyer_role:""})).includes("buyer_unknown"));
 assert.ok(why(CAND({task:""})).includes("task_uncertain"));
 assert.ok(why(CAND({published_at:""})).includes("undated"));
 assert.ok(why(CAND({published_at:"2026-12-20"})).includes("dated_in_future"));
 assert.ok(why(CAND({independence_group:""})).includes("independence_unknown"));
 assert.ok(why(CAND({use_allowed:"NEEDS_REVIEW"})).includes("use_not_allowed"));
 assert.ok(why(CAND({use_allowed:"DO_NOT_RECOMMEND"})).includes("use_not_allowed"));
 assert.ok(why(CAND({alternative_explanation:""})).includes("no_alternative_explanation"));
 assert.ok(why(CAND({observed_fact:"פנו לאיש הקשר ב-02-5551234"})).includes("private_detail"));
 const f=await flow({base:snap(),profile:ARCHIVE,inp:input(),adapter:mockAdapter([CAND({covers:[]}),CAND({opened:false,independence_group:"syn-rfp-2"})])});
 assert.equal(f.res.status,"no_usable_evidence");
 assert.equal(f.res.record.changed_decision,false);
 assert.equal(f.res.record.skipped.length,2);
 assert.ok(!/no_demand|no demand exists|אין ביקוש/.test(JSON.stringify(f.res.record)));
 assert.match(f.res.record.hypothesis,/says nothing about demand/);
});

// ---- the task is matched component by component, and by who would buy it ---------------------------------------------
test("components: shared words are not a match; a body of another kind is a different task, and a partial source is logged, not used",async()=>{
 const job=await planJob(readGap(decide(snap(),ARCHIVE,ANSWERS),input(),{flag:true}),input(),{deadline:"2026-12-09"});
 assert.deepEqual(job.components,ARCHIVE_PARTS);
 assert.deepEqual(job.buyer_roles,["archive_body"]);
 // the same words, quoted in full, from a body that would not buy the task (as a court is not a law office)
 const other=acceptEvidence(CAND({buyer_role:"court"}),job,{day:DAY});
 assert.equal(other.accepted,false);
 assert.deepEqual(other.reasons,["buyer_differs"]);
 // two of three components: not evidence, and the journal says what was covered and what was missing
 const two=ARCHIVE_COVERS.slice(0,2);
 assert.deepEqual(acceptEvidence(CAND({covers:two}),job,{day:DAY}).reasons,["task_partial"]);
 const f=await flow({base:snap(),profile:ARCHIVE,inp:input(),adapter:mockAdapter([CAND({covers:two})])});
 assert.equal(f.res.status,"no_usable_evidence");
 assert.deepEqual(f.res.record.skipped,[{source:"https://synthetic-source.invalid/rfp/scan-01",reasons:["task_partial"],coverage:{covered:[0,1],missing:[2]}}]);
 // a quote that the source text does not hold covers nothing, even when it is the component itself
 assert.deepEqual(acceptEvidence(CAND({covers:[...two,{component:2,quote:"סימון חריגים בתיקי ארכיון"}]}),job,{day:DAY}).reasons,["quote_not_in_source","task_partial"]);
 // the source text is read and kept nowhere
 const ok=await flow({base:snap(),profile:ARCHIVE,inp:input(),adapter:mockAdapter([CAND()])});
 assert.ok(!JSON.stringify(ok.res.record).includes("בכל אצווה")&&!JSON.stringify(ok.res.temp).includes("בכל אצווה"));
});

test("components are read from the task text when they are not given",()=>{
 assert.deepEqual(componentsOf({text:"קליטת תיקים מהמייל, תיוק בדרייב + מילוי טפסים (90 תיקים)"}),["קליטת תיקים מהמייל","תיוק בדרייב","מילוי טפסים"]);
 assert.deepEqual(componentsOf({text:"x",components:[" א  ב "]}),["א ב"]);
});

test("repeat source: a second record of the same independence group, or a link already checked, is not new evidence",async()=>{
 const f=await flow({base:snap(),profile:ARCHIVE,inp:input(),adapter:mockAdapter([CAND(),CAND({source_url:"https://synthetic-source.invalid/rfp/scan-02"})])});
 assert.equal(f.res.record.accepted.length,1);
 assert.deepEqual(f.res.record.skipped,[{source:"https://synthetic-source.invalid/rfp/scan-02",reasons:["repeat_source"]}]);
 const checked=await flow({base:snap(),profile:ARCHIVE,inp:input({checked_sources:[{source_url:"https://synthetic-source.invalid/rfp/scan-01"}]}),adapter:mockAdapter([CAND()])});
 assert.equal(checked.res.status,"no_usable_evidence");
 assert.deepEqual(checked.res.record.skipped[0].reasons,["already_checked"]);
});

test("the route and the budget bound the attempt",async()=>{
 const off=await flow({base:snap(),profile:ARCHIVE,inp:input(),adapter:mockAdapter([CAND()],{route:["web_search"]})});
 assert.equal(off.res.status,"no_usable_evidence");
 assert.deepEqual(off.res.record.skipped[0].reasons,["route_differs"]);
 const many=[1,2,3,4].map(n=>CAND({source_url:"https://synthetic-source.invalid/rfp/"+n,independence_group:"syn-g"+n}));
 const capped=await flow({base:snap(),profile:ARCHIVE,inp:input(),adapter:mockAdapter(many)});
 assert.equal(capped.res.record.accepted.length,3);
 assert.deepEqual(capped.res.record.skipped,[{source:"https://synthetic-source.invalid/rfp/4",reasons:["over_budget"]}]);
 // two independent groups may be shown as evidence
 const two=decideWithGap(capped.res.temp,ARCHIVE,ANSWERS,"dir-1");
 assert.ok(two.directions.some(d=>d.use==="SHOW_WITH_EVIDENCE"));
});

// ---- what the user chose stays theirs ---------------------------------------------------------------------------------
test("the user's choice, the private recommendation and any draft are untouched, and research is not revenue",async()=>{
 const profile=deepFreeze(structuredClone(ARCHIVE)),answers=deepFreeze({day:DAY,confirmed:{},rejected:[]});
 const base=snap(),journal=memJournal();
 const gap=readGap(decide(base,profile,answers),input(),{flag:true});
 const job=await planJob(gap,input(),{deadline:"2026-12-09"});
 const res=await runJob(job,{journal,adapter:mockAdapter([CAND()]),base,profile,answers,currentDirectionVersion:()=>"dir-1",now:NOW});
 assert.equal(res.status,"accepted");
 assert.deepEqual(profile,ARCHIVE);
 for(const k of ["draft","recommendation","choice","selected_buyer"])assert.ok(!(k in res.record)&&!(k in res.temp),k);
 assert.equal(res.record.revenue,false);
 assert.equal(res.record.commercial_outcome,null);
 assert.deepEqual(commercialTracking(res.record),{track:false,reason:"research_output_is_not_revenue"});
 assert.deepEqual(commercialTracking({kind:"opportunity",confirmed_by_person:true}),{track:true,sheet:"Commercial_Outcomes_v1"});
 assert.deepEqual(commercialTracking({kind:"opportunity"}).track,false);
});

// ---- the local stand-in transport -------------------------------------------------------------------------------------
test("local transport: without a candidates file it records unavailable, with one it hands over once, marked manual",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"gap-"));
 try{
  const gapFile=join(dir,"gap.json"),cand=join(dir,"cand.json"),journal=join(dir,"journal.jsonl"),sig=join(dir,"fx.sha256");
  const {base_checksum,day,...given}=input();
  writeFileSync(gapFile,JSON.stringify({input:given,profile:ARCHIVE}));
  writeFileSync(sig,SHA+"\n");
  writeFileSync(cand,JSON.stringify({route:["official_index","source_document"],candidates:[CAND()]}));
  const quiet=console.log;console.log=()=>{};
  try{
   const args=["--flag","--gap",gapFile,"--json",FIXTURE,"--sha256",sig,"--journal",journal,"--deadline","2026-12-09","--day",DAY];
   const off=await localMain(args.filter(a=>a!=="--flag"),{now:NOW});
   assert.equal(off.out.gap.reason,"flag_off");
   const none=await localMain(args,{now:NOW});
   assert.equal(none.out.status,"unavailable");
   assert.equal(none.out.record.started,false);
   // unavailable is written once, and it was no attempt: a second run without an adapter adds nothing
   assert.equal((await localMain(args,{now:NOW})).out.status,"unavailable");
   assert.equal(readFileSync(journal,"utf8").trim().split("\n").length,1);
   const run=await localMain([...args,"--candidates",cand],{now:NOW});
   assert.equal(run.out.status,"accepted");
   assert.equal(run.out.record.handoff,"manual");
   assert.equal(run.out.after.directions.length,1);
   // the attempt was made: the same job is not made again, and the next reading of the gap uses what is there
   const again=await localMain([...args,"--candidates",cand],{now:NOW});
   assert.equal(again.out.gap.action,"use_existing");
   assert.equal(readFileSync(journal,"utf8").trim().split("\n").length,2);
   const inside=await localMain(args.map(a=>a===journal?fileURLToPath(new URL("../gap-journal.jsonl",import.meta.url)):a),{now:NOW});
   assert.equal(inside.code,2);
   assert.ok(!existsSync(fileURLToPath(new URL("../gap-journal.jsonl",import.meta.url))));
  }finally{console.log=quiet;}
 }finally{rmSync(dir,{recursive:true,force:true});}
});
