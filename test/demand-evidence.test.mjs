// Unit tests of the experiment "demand discovery 01": the decision module (demand-evidence.js) and the import command
// (scripts/demand-import.mjs). Everything here runs on the marked synthetic fixture, so a pass says that the rules hold,
// and says nothing about real organisations. The page itself is tested in demand-evidence-browser.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdtempSync,rmSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {spawnSync} from "node:child_process";
import {PASS,FAIL,UNKNOWN,REMEDIABLE,safeLink,readSnapshot,signalState,taskFit,decide,attached,questionOnly,heldBack} from "../demand-evidence.js";
import {build,load,moduleText,sha256,signed,OPPORTUNITY_FIELDS,SIGNAL_FIELDS} from "../scripts/demand-import.mjs";
import committed from "../demand-snapshot.js";

const FIXTURE=fileURLToPath(new URL("./fixtures/demand/compass-demand-v1.synthetic.json",import.meta.url)),SIGNATURE=FIXTURE+".sha256";
const SCRIPT=fileURLToPath(new URL("../scripts/demand-import.mjs",import.meta.url));
const BYTES=readFileSync(FIXTURE),SHA=sha256(BYTES);
const fixture=()=>JSON.parse(BYTES.toString("utf8"));
const sig=(raw,id)=>raw.signals.find(s=>s.signal_id===id),opp=(raw,id)=>raw.opportunities.find(o=>o.opportunity_id===id);
/** What the import command builds from the fixture, after an optional change to a copy of the export. */
const built=(change=()=>{})=>{const raw=fixture();change(raw);return build(raw,{sha:SHA});};
/** The snapshot as the page reads it. */
const snap=change=>readSnapshot(built(change).snapshot);
/** A snapshot file that was changed after the import: the page reads it again and trusts nothing in it. */
const edited=change=>{const s=structuredClone(built().snapshot);change(s);return readSnapshot(s);};

const DAY="2026-12-02";
const TENDER={direction:"לבנות טבלת בדיקה של תנאי סף וחוסרים בתיק ההגשה בניתי טבלת בדיקה של תנאי סף וחוסרים בתיק ההגשה",
 experience:"עבדתי שלוש שנים כרכזת מכרזים בחברת תשתיות. בניתי טבלת בדיקה של תנאי סף וחוסרים בתיק ההגשה, ומאז הפסקנו להיפסל על מסמך חסר."};
const CLINIC={direction:"לשלוח תזכורות לתורים ולמלא ביטולים ביומן של המרפאה",experience:"עבדתי כמזכירה רפואית במרפאה פרטית ושלחתי תזכורות לתורים"};
const COLLECT={direction:"לבנות גיליון שמעדכן סטטוס גבייה פעם אחת ומעביר אותו לשתי המערכות",experience:"אני מנהלת חשבונות בחברת שירות. בניתי גיליון שמעדכן סטטוס גבייה פעם אחת ומעביר אותו לשתי המערכות"};
const HR={direction:"לבנות תהליך קליטה לעובדים חדשים עם רשימת משימות",experience:"אני מנהלת משאבי אנוש"};
const ORG_A="עיריית דוגמה א (נתוני בדיקה)",ORG_B="חברת דוגמה ב (נתוני בדיקה)",ORG_E="חברת דוגמה ה (נתוני בדיקה)",ORG_F="חברת דוגמה ו (נתוני בדיקה)";
const LEAD="ext:SYN-OPP-01:SYN-S01",HYPOTHESIS="ext:SYN-OPP-01:SYN-S03",CLINIC_ID="ext:SYN-OPP-02:SYN-S20";

const run=(profile,change,answers={})=>decide(snap(change),profile,{day:DAY,...answers});
/** Everything a page could draw from a decision. The trace is the separate record of why. */
const core=d=>({directions:d.directions,blocked:d.blocked,lead:d.lead,question:d.question,zero:d.zero});
const drawn=d=>JSON.stringify(core(d));
const ids=list=>list.map(x=>x.id);
const reasonsOf=(d,id)=>d.trace.signals.find(s=>s.signal_id===id).reasons;
const rowOf=(d,id)=>d.trace.opportunities.find(o=>o.opportunity_id===id);

// ---- the fixture ----------------------------------------------------------------------------------------------------
test("the fixture is signed byte for byte, is marked synthetic, and names only marked test organisations on a reserved address",()=>{
 assert.equal(signed(readFileSync(SIGNATURE,"utf8")),SHA);
 const raw=fixture();
 assert.equal(raw.synthetic,true);
 for(const s of raw.signals){
  assert.match(s.organization,/\(נתוני בדיקה\)$/,s.signal_id);
  assert.equal(new URL(s.source_url).hostname,"synthetic-source.invalid",s.signal_id);
 }
});

test("the synthetic mark travels from the fixture through the snapshot into the trace of every decision",()=>{
 assert.equal(snap().synthetic,true);
 assert.equal(run(TENDER).trace.synthetic,true);
 assert.equal(run(TENDER).trace.source_sha256,SHA);
 assert.equal(decide(snap(raw=>{delete raw.synthetic;}),TENDER,{day:DAY}).trace.synthetic,false);
});

// ---- links and the shape of a snapshot ------------------------------------------------------------------------------
test("only a plain https address of a public host becomes a link",()=>{
 assert.equal(safeLink("https://example.org/a?b=1"),"https://example.org/a?b=1");
 for(const bad of ["http://example.org/a","javascript:alert(1)","data:text/html,x","//example.org","https://user:pw@example.org/","https://localhost/a","https://10.0.0.7/a",
  "https://docs.google.com/spreadsheets/d/abc","https://team.sharepoint.com/x","https://example.org/a b","https://example.org/\"onclick=\"x","https://example.org/<b>","",null,42,{}])
  assert.equal(safeLink(bad),"",String(bad));
});

test("the page reads a snapshot again: a wrong shape gives null, and a field outside the agreed list, an unsafe address or an over-long text is left out",()=>{
 assert.equal(readSnapshot(null),null);
 assert.equal(readSnapshot({...built().snapshot,schema_version:"compass-demand-v2"}),null);
 assert.equal(readSnapshot({...built().snapshot,as_of:"18.12.2026"}),null);
 assert.equal(readSnapshot({...built().snapshot,signals:{}}),null);
 const s=edited(x=>{
  x.pinned_day="2020-01-01";x.signals[0].phone="050-0000000";x.signals[0].source_url="javascript:alert(1)";
  x.signals[1].observed_fact="א".repeat(601);x.opportunities[0].owner_note="x";
 });
 assert.equal("pinned_day" in s,false);
 assert.equal("phone" in s.signals[0],false);
 assert.equal(s.signals[0].source_url,null);
 assert.equal(s.signals[1].observed_fact,null);
 assert.equal("owner_note" in s.opportunities[0],false);
});

// ---- is a signal active today? --------------------------------------------------------------------------------------
const O={opportunity_id:"O1",title:"t",atomic_task:"t",recommended_use:"SHOW_WITH_EVIDENCE",last_verified:"2026-12-01",next_review:"2026-12-31",evidence_ids:["E1"],experience_tags:[],disqualifying_conditions:[]};
const S={signal_id:"S1",opportunity_id:"O1",evidence_id:"E1",organization:"ארגון",task:"t",observed_fact:"עובדה",source_url:"https://example.org/a",source_type:"job",published_at:"2026-11-30",
 checked_at:"2026-12-01",review_by:"2026-12-31",independence_group:"g1",alternative_explanation:"הסבר",verification_question:"שאלה?",recommended_use:"SHOW_WITH_EVIDENCE",missing_fields:[],review:false};
const state=(s={},o={},day=DAY)=>signalState({...S,...s},o===null?undefined:{...O,...o},day);

test("a checked signal inside its review window is active, with the stricter of its own use and its opportunity's",()=>{
 assert.deepEqual(state(),{state:"active",use:"SHOW_WITH_EVIDENCE",reasons:[]});
 assert.equal(state({recommended_use:"SHOW_AS_HYPOTHESIS"}).use,"SHOW_AS_HYPOTHESIS");
 assert.equal(state({},{recommended_use:"SHOW_AS_HYPOTHESIS"}).use,"SHOW_AS_HYPOTHESIS");
 assert.equal(state({recommended_use:"SHOW_AS_HYPOTHESIS"},{recommended_use:"DISCOVERY_ONLY"}).use,"DISCOVERY_ONLY");
});

test("a signal stops being active on its review day, and the review day of its opportunity counts the same",()=>{
 assert.equal(state({},{},"2026-12-30").state,"active");
 assert.deepEqual(state({},{},"2026-12-31"),{state:"inactive",use:null,reasons:["opportunity_expired","expired"]});
 assert.deepEqual(state({review_by:"2026-12-02"}).reasons,["expired"]);
 assert.deepEqual(state({},{next_review:"2026-12-02"}).reasons,["opportunity_expired"]);
});

test("NEEDS_REVIEW, an unknown value, an unknown source type, a source that was not checked or a missing date keep a signal inactive",()=>{
 const cases=[
  [{recommended_use:"NEEDS_REVIEW"},{},"needs_review"],[{},{recommended_use:"NEEDS_REVIEW"},"opportunity_needs_review"],
  [{recommended_use:"SHOW_FREELY"},{},"use_unknown"],[{recommended_use:""},{},"use_unknown"],[{},{recommended_use:"GO"},"opportunity_use_unknown"],
  [{source_type:"rumour"},{},"source_type_unknown"],[{checked_at:null},{},"unchecked"],[{checked_at:"2026-12-03"},{},"checked_in_future"],
  [{review_by:null},{},"review_by_missing"],[{},{next_review:null},"next_review_missing"],[{},{last_verified:null},"opportunity_unverified"],
  [{},{last_verified:"2026-12-09"},"verified_in_future"],[{evidence_id:"E9"},{},"evidence_not_listed"],[{review:true},{},"import_review"],
  [{source_url:"javascript:alert(1)"},{},"source_missing"],[{observed_fact:""},{},"fact_missing"],
 ];
 for(const [s,o,reason] of cases)assert.deepEqual(state(s,o),{state:"inactive",use:null,reasons:[reason]},reason);
 assert.deepEqual(state({},null),{state:"inactive",use:null,reasons:["opportunity_missing"]});
});

test("an organisation that may not be shown by name leaves a question only, and a question-only record that has no question shows nothing",()=>{
 assert.deepEqual(state({missing_fields:["organization"]}),{state:"active",use:"DISCOVERY_ONLY",reasons:["organization_withheld"]});
 assert.equal(state({organization:null}).use,"DISCOVERY_ONLY");
 assert.deepEqual(state({recommended_use:"DISCOVERY_ONLY",verification_question:null}),{state:"inactive",use:null,reasons:["question_missing"]});
 // a question-only record needs neither the fact nor the address
 assert.equal(state({recommended_use:"DISCOVERY_ONLY",observed_fact:null,source_url:null}).state,"active");
});

test("a DO_NOT_RECOMMEND record blocks while it is valid, and one that lapsed is a lapsed block and never an active claim",()=>{
 assert.deepEqual(state({recommended_use:"DO_NOT_RECOMMEND"}),{state:"block",use:"DO_NOT_RECOMMEND",reasons:[]});
 assert.equal(state({},{recommended_use:"DO_NOT_RECOMMEND"}).state,"block");
 assert.deepEqual(state({recommended_use:"DO_NOT_RECOMMEND",review_by:"2026-12-01"}),{state:"lapsed_block",use:"DO_NOT_RECOMMEND",reasons:["expired"]});
 assert.equal(state({recommended_use:"DO_NOT_RECOMMEND",review:true}).state,"lapsed_block");
});

// ---- does the task fit? ---------------------------------------------------------------------------------------------
test("two specific words in common are a fit, one is a question, and words that describe any work decide nothing",()=>{
 const tender="סינון תנאי סף ובקרת חוסרים בתיק הגשה למכרז חילוץ תנאי סף ממסמכי מכרז, רשימת חוסרים בתיק ההגשה ושאלות הבהרה לרכז מכרזים";
 assert.equal(taskFit("להכין תיק הגשה",tender).status,PASS);
 assert.equal(taskFit("לבדוק תנאי סף",tender).status,PASS);
 // belonging to the field, and nothing about the work itself: a question to the graduate, and no direction yet
 const field=taskFit("אני עובדת בתחום המכרזים",tender);
 assert.equal(field.status,UNKNOWN);
 assert.equal(field.shared.length,1);
 assert.equal(taskFit("לעזור לעסקים קטנים עם אוטומציה",tender).status,FAIL);
 assert.equal(taskFit("לבנות תהליך עבודה ורשימת משימות לניהול לקוחות",tender).status,FAIL);
 assert.equal(taskFit("",tender).status,FAIL);
 // one shared word stays a question also when both sides fall in the same family: the word and the family are one sign
 const sales=taskFit("להכין מצגות מכירה למנהלי שיווק","מעבר סטטוס גבייה בין מערכות עדכון סטטוס גבייה פעם אחת והעברתו בין הנהלת החשבונות למכירות");
 assert.equal(sales.status,UNKNOWN);
 assert.equal(sales.family,"sales");
 assert.equal(sales.shared.length,1);
});

// ---- the decision on the fixture ------------------------------------------------------------------------------------
test("a valid signal: the tender profile leads with the organisation that has dated public evidence, named, at the level of an approach to check a need",()=>{
 const d=run(TENDER);
 assert.deepEqual(ids(d.directions),[LEAD,HYPOTHESIS]);
 assert.equal(d.lead,LEAD);
 const a=d.directions[0];
 assert.deepEqual({use:a.use,level:a.level,named:a.named,label:a.label,opportunity_id:a.opportunity_id},{use:"SHOW_WITH_EVIDENCE",level:"outreach",named:true,label:ORG_A,opportunity_id:"SYN-OPP-01"});
 assert.deepEqual(a.conditions,{task:PASS,experience:PASS,ability:UNKNOWN,access:UNKNOWN,purchase:UNKNOWN,disqualifiers:UNKNOWN,evidence:PASS});
 const f=a.facts[0];
 assert.deepEqual({id:f.signal_id,evidence:f.evidence_id,type:f.source_type,published:f.published_at,checked:f.checked_at},{id:"SYN-S01",evidence:"SYN-E01",type:"public_award",published:"2026-11-20",checked:"2026-12-01"});
 assert.ok(f.observed_fact&&f.alternative_explanation);
 assert.equal(new URL(f.source_url).protocol,"https:");
 assert.deepEqual(d.question,{kind:"verify",text:"מי בודק היום את תנאי הסף לפני הגשה, וכמה זמן זה לוקח?",opportunity_id:"SYN-OPP-01",signal_id:"SYN-S01"});
 assert.equal(d.zero,null);
 assert.deepEqual(a.checks,["אתם לא מבטיחים עבודה בלי בדיקה של אדם","לא מדובר במכרזי רמ\"י או נדל\"ן"]);
});

test("a hypothesis stays a hypothesis: it comes after the evidence, its level is discovery, and its publication date stays unknown",()=>{
 const b=run(TENDER).directions[1];
 assert.deepEqual({use:b.use,level:b.level,label:b.label,evidence:b.conditions.evidence},{use:"SHOW_AS_HYPOTHESIS",level:"discovery",label:ORG_B,evidence:UNKNOWN});
 assert.equal(b.facts[0].published_at,null);
 assert.equal(b.facts[0].checked_at,"2026-12-01");
 // with the two records of organisation A removed from the copy, the hypothesis leads and is still not an approach
 const alone=run(TENDER,raw=>{raw.signals=raw.signals.filter(s=>!["SYN-S01","SYN-S02"].includes(s.signal_id));});
 assert.equal(alone.lead,HYPOTHESIS);
 assert.equal(alone.directions[0].level,"discovery");
});

test("an expired signal and a signal under review are shown nowhere, and the trace says why",()=>{
 const d=run(TENDER);
 assert.deepEqual(reasonsOf(d,"SYN-S04"),["expired"]);
 assert.ok(reasonsOf(d,"SYN-S05").includes("needs_review"));
 for(const hidden of ["דוגמה ג","דוגמה ד","SYN-S04","SYN-S05","SYN-E04","SYN-E05"])assert.equal(drawn(d).includes(hidden),false,hidden);
 // the same signal one day before and on its review day, with nothing else changed
 const until=day=>raw=>{sig(raw,"SYN-S01").review_by=day;sig(raw,"SYN-S02").review_by=day;};
 assert.equal(run(TENDER,until("2026-12-03")).lead,LEAD);
 const lapsed=run(TENDER,until("2026-12-02"));
 assert.equal(lapsed.lead,HYPOTHESIS);
 assert.equal(drawn(lapsed).includes("דוגמה א"),false);
 assert.deepEqual(reasonsOf(lapsed,"SYN-S01"),["expired"]);
});

test("a duplicate source: two records of one independence group count as one source, and as two once the groups differ",()=>{
 const a=run(TENDER).directions[0];
 assert.deepEqual(a.facts.map(f=>f.signal_id),["SYN-S01","SYN-S02"]);
 assert.equal(a.sources,1);
 assert.equal(run(TENDER,raw=>{sig(raw,"SYN-S02").independence_group="syn-org-a-second";}).directions[0].sources,2);
 // a record with no group cannot be told apart from another one without a group
 assert.equal(run(TENDER,raw=>{sig(raw,"SYN-S01").independence_group=null;sig(raw,"SYN-S02").independence_group=null;raw.signals.forEach(s=>{if(s.independence_group===null)s.missing_fields.push("independence_group");});}).directions[0].sources,1);
});

test("a wrong buyer: evidence about one organisation is attached only to that organisation, letter for letter",()=>{
 const d=run(TENDER);
 assert.equal(attached(d,ORG_A).id,LEAD);
 assert.equal(attached(d,"  "+ORG_A+" ").id,LEAD);
 assert.equal(attached(d,ORG_B).id,HYPOTHESIS);
 for(const other of ["עיריית דוגמה","עיריית דוגמה א","חברת בנייה בצפון",ORG_A+" ושות","",ORG_E,ORG_F])assert.equal(attached(d,other),null,other);
 assert.equal(heldBack(d,ORG_E).reason,"contradiction");
 assert.equal(heldBack(d,ORG_A),null);
});

test("a wrong buyer: a record filed under a task it does not belong to supports nothing",()=>{
 // the record of organisation B says that its own task is the clinic one
 const other=run(TENDER,raw=>{sig(raw,"SYN-S03").task=opp(raw,"SYN-OPP-02").atomic_task;});
 assert.deepEqual(ids(other.directions),[LEAD]);
 assert.deepEqual(reasonsOf(other,"SYN-S03"),["signal_task_differs"]);
 // the record of organisation A points at evidence that its opportunity does not list
 const unlisted=run(TENDER,raw=>{opp(raw,"SYN-OPP-01").evidence_ids=opp(raw,"SYN-OPP-01").evidence_ids.filter(e=>e!=="SYN-E01");});
 assert.ok(reasonsOf(unlisted,"SYN-S01").includes("evidence_not_listed"));
 assert.deepEqual(unlisted.directions[0].facts.map(f=>f.signal_id),["SYN-S02"]);
});

test("a contradiction: a record in favour and a valid record against the same organisation hold it back, with both facts kept for clarification",()=>{
 const d=run(TENDER),e=d.blocked.find(b=>b.label===ORG_E);
 assert.equal(e.reason,"contradiction");
 assert.deepEqual(e.facts.map(f=>[f.signal_id,f.use]),[["SYN-S07","DO_NOT_RECOMMEND"],["SYN-S06","SHOW_WITH_EVIDENCE"]]);
 assert.equal(d.directions.some(x=>x.label===ORG_E),false);
 assert.ok(rowOf(d,"SYN-OPP-01").reasons.includes("contradiction:SYN-S06"));
 // with the record against removed from the copy, the same organisation becomes a direction
 const cleared=run(TENDER,raw=>{raw.signals=raw.signals.filter(s=>s.signal_id!=="SYN-S07");});
 assert.equal(cleared.directions.some(x=>x.label===ORG_E),true);
 assert.equal(cleared.blocked.some(x=>x.label===ORG_E),false);
});

test("a disqualification: a valid record against an organisation holds it back alone, and a lapsed one shows nothing and still keeps the organisation out",()=>{
 const d=run(TENDER),f=d.blocked.find(b=>b.label===ORG_F);
 assert.deepEqual({reason:f.reason,use:f.use,facts:f.facts.map(x=>x.signal_id)},{reason:"do_not_recommend",use:"DO_NOT_RECOMMEND",facts:["SYN-S08"]});
 assert.deepEqual(ids(d.blocked),["ext:SYN-OPP-01:SYN-S06","ext:SYN-OPP-01:SYN-S08"]);
 // the record against organisation E lapsed after the import: it is no longer a claim, and E is still not offered
 const waiting=decide(edited(s=>{s.signals.find(x=>x.signal_id==="SYN-S07").review_by="2026-12-01";}),TENDER,{day:DAY});
 assert.equal(drawn(waiting).includes("דוגמה ה"),false);
 assert.ok(rowOf(waiting,"SYN-OPP-01").reasons.includes("block_pending_review"));
 assert.deepEqual(ids(waiting.directions),[LEAD,HYPOTHESIS]);
});

test("a disqualification in the graduate's own words holds back the whole task, and names no organisation",()=>{
 const d=run({...TENDER,experience:TENDER.experience+" אנחנו מגישים בעיקר למכרזי רמ\"י."});
 assert.deepEqual(d.directions,[]);
 assert.deepEqual(ids(d.blocked),["dq:SYN-OPP-01"]);
 assert.deepEqual({reason:d.blocked[0].reason,hits:d.blocked[0].hits,label:d.blocked[0].label,facts:d.blocked[0].facts},{reason:"disqualified",hits:["לא מדובר במכרזי רמ\"י או נדל\"ן"],label:"",facts:[]});
 assert.equal(d.blocked[0].conditions.disqualifiers,FAIL);
 assert.equal(drawn(d).includes("דוגמה"),false);
 assert.equal(d.question,null);
 assert.ok(rowOf(d,"SYN-OPP-01").reasons.includes("disqualified:targets_ila_real_estate_tenders"));
});

test("with no fitting task the decision is zero: no direction, nothing held back, no question, and the reason is that the task differs",()=>{
 const d=run(HR);
 assert.deepEqual(core(d),{directions:[],blocked:[],lead:null,question:null,zero:{reason:"task_differs"}});
 assert.deepEqual(d.trace.opportunities.map(o=>o.reasons),[["task_differs"],["task_differs"],["task_differs"]]);
});

test("evidence that is all under review gives zero with its own reason, which is different from a task that was never seen",()=>{
 const d=run(TENDER,raw=>{for(const s of raw.signals)if(s.opportunity_id==="SYN-OPP-01")s.recommended_use="NEEDS_REVIEW";});
 assert.deepEqual(core(d),{directions:[],blocked:[],lead:null,question:null,zero:{reason:"evidence_inactive"}});
 assert.deepEqual(decide(readSnapshot(committed),TENDER,{day:DAY}).zero,{reason:"no_snapshot"});
 assert.deepEqual(decide(null,TENDER,{day:DAY}).zero,{reason:"no_snapshot"});
});

test("a fitting task that the file lists with no record about it gives zero with a reason of its own, so the page does not say that evidence exists",()=>{
 const mine=raw=>raw.signals.filter(s=>s.opportunity_id==="SYN-OPP-01");
 // every record of the tender task is taken out of the copy: the task stays listed, and nothing in the file supports it
 const bare=run(TENDER,raw=>{raw.signals=raw.signals.filter(s=>s.opportunity_id!=="SYN-OPP-01");});
 assert.deepEqual(core(bare),{directions:[],blocked:[],lead:null,question:null,zero:{reason:"no_signals_for_task"}});
 assert.deepEqual(bare.trace.opportunities.find(o=>o.opportunity_id==="SYN-OPP-01").reasons,["no_signals_for_task"]);
 // the only records left under it speak about another task: they are not evidence about this one
 const other=run(TENDER,raw=>{raw.signals=raw.signals.filter(s=>s.opportunity_id!=="SYN-OPP-01"||["SYN-S01","SYN-S02"].includes(s.signal_id));for(const s of mine(raw))s.task=opp(raw,"SYN-OPP-02").atomic_task;});
 assert.deepEqual(reasonsOf(other,"SYN-S01"),["signal_task_differs"]);
 assert.deepEqual(core(other),{directions:[],blocked:[],lead:null,question:null,zero:{reason:"no_signals_for_task"}});
 // one record that waits for review is enough for the other reason: there the file does hold evidence about the task
 const waiting=run(TENDER,raw=>{raw.signals=raw.signals.filter(s=>s.opportunity_id!=="SYN-OPP-01"||s.signal_id==="SYN-S01");sig(raw,"SYN-S01").recommended_use="NEEDS_REVIEW";});
 assert.deepEqual(core(waiting).zero,{reason:"evidence_inactive"});
});

test("the user changes the choice: a rejected direction leaves, the next one leads with its own question, and the trace keeps the rejection",()=>{
 const d=run(TENDER,undefined,{rejected:[LEAD]});
 assert.deepEqual(ids(d.directions),[HYPOTHESIS]);
 assert.equal(d.lead,HYPOTHESIS);
 assert.equal(d.question.signal_id,"SYN-S03");
 assert.ok(rowOf(d,"SYN-OPP-01").reasons.includes("user_rejected:"+LEAD));
 assert.equal(attached(d,ORG_A),null);
 // rejecting the only direction of the clinic profile is a zero of the user's making
 assert.deepEqual(core(run(CLINIC,undefined,{rejected:[CLINIC_ID]})),{directions:[],blocked:[],lead:null,question:null,zero:{reason:"user_rejected"}});
});

test("the user changes direction: the evidence follows the task they describe now, and the organisation of the old task is no longer attached",()=>{
 const before=run(TENDER),after=run({...TENDER,direction:CLINIC.direction});
 assert.equal(attached(before,ORG_A).id,LEAD);
 assert.deepEqual(ids(after.directions),[CLINIC_ID]);
 assert.equal(attached(after,ORG_A),null);
 assert.equal(drawn(after).includes("דוגמה א"),false);
 // what they wrote at the start still says that they worked on tenders, and it does not bring the tender evidence back
 assert.equal(rowOf(after,"SYN-OPP-01").fit,FAIL);
});

test("the counterfactual: with the profile fixed, changing only what the evidence allows changes the decision",()=>{
 const asEvidence=run(TENDER);
 const asHypothesis=run(TENDER,raw=>{sig(raw,"SYN-S01").recommended_use="SHOW_AS_HYPOTHESIS";sig(raw,"SYN-S02").recommended_use="SHOW_AS_HYPOTHESIS";});
 const a=asHypothesis.directions.find(x=>x.label===ORG_A);
 assert.deepEqual({use:a.use,level:a.level,evidence:a.conditions.evidence},{use:"SHOW_AS_HYPOTHESIS",level:"discovery",evidence:UNKNOWN});
 assert.equal(asEvidence.directions[0].level,"outreach");
 const asQuestion=run(TENDER,raw=>{sig(raw,"SYN-S01").recommended_use="DISCOVERY_ONLY";sig(raw,"SYN-S02").recommended_use="DISCOVERY_ONLY";});
 assert.equal(drawn(asQuestion).includes("דוגמה א"),false);
 assert.equal(questionOnly(asQuestion).facts.every(f=>!("observed_fact" in f)&&!("source_url" in f)),true);
 // the whole opportunity lowered by its own use lowers every record under it
 assert.equal(run(TENDER,raw=>{opp(raw,"SYN-OPP-01").recommended_use="SHOW_AS_HYPOTHESIS";opp(raw,"SYN-OPP-01").source_recommended_use="SHOW_AS_HYPOTHESIS";}).directions.every(x=>x.level==="discovery"),true);
});

test("the control: a change that has nothing to do with the task leaves the decision as it was",()=>{
 const base=core(run(TENDER));
 assert.deepEqual(core(run(TENDER,raw=>{raw.signals=raw.signals.filter(s=>s.signal_id!=="SYN-S20");})),base);
 assert.deepEqual(core(run(TENDER,raw=>{sig(raw,"SYN-S20").recommended_use="DO_NOT_RECOMMEND";})),base);
 assert.deepEqual(core(run(TENDER,raw=>{sig(raw,"SYN-S30").verification_question="שאלה אחרת לגמרי?";})),base);
 assert.deepEqual(core(run({...TENDER,experience:TENDER.experience+" בסופי שבוע אני מדריכה טיולים ואוהבת לבשל."})),base);
 assert.deepEqual(core(run({...TENDER,buyer:"מישהו אחר",unknown_field:7})),base);
});

test("removing a signal from the test copy removes the claim that only it supported, and leaves every other claim as it was",()=>{
 const base=run(TENDER),without=run(TENDER,raw=>{raw.signals=raw.signals.filter(s=>s.signal_id!=="SYN-S03");});
 assert.deepEqual(ids(without.directions),[LEAD]);
 assert.equal(drawn(without).includes("דוגמה ב"),false);
 assert.deepEqual(without.directions[0],base.directions[0]);
 assert.deepEqual(without.blocked,base.blocked);
 assert.deepEqual(without.question,base.question);
 // one of the two records of organisation A removed: the organisation stays, on the one fact that is left
 const one=run(TENDER,raw=>{raw.signals=raw.signals.filter(s=>s.signal_id!=="SYN-S01");});
 assert.deepEqual(one.directions[0].facts.map(f=>f.signal_id),["SYN-S02"]);
 assert.equal(one.directions[0].label,ORG_A);
});

test("the user's own direct evidence leads, and an outside signal never replaces it",()=>{
 const paid=run({...TENDER,own:"paid"});
 assert.deepEqual(ids(paid.directions),["own",LEAD,HYPOTHESIS]);
 assert.equal(paid.lead,"own");
 assert.deepEqual({level:paid.directions[0].level,purchase:paid.directions[0].conditions.purchase},{level:"offer",purchase:PASS});
 const asked=run({...TENDER,own:"asked"}).directions[0];
 assert.deepEqual({id:asked.id,level:asked.level,purchase:asked.conditions.purchase},{id:"own",level:"outreach",purchase:UNKNOWN});
 // with nothing outside that fits, their own evidence is still the lead
 const alone=run({...HR,own:"paid"});
 assert.deepEqual(ids(alone.directions),["own"]);
 assert.equal(alone.lead,"own");
});

test("a job post, a public award or an index never say that an organisation buys from outside: purchase stays unknown for every outside direction",()=>{
 for(const profile of [TENDER,CLINIC,COLLECT,{...TENDER,ability:"tested",access:"direct"}])
  for(const x of [...run(profile).directions,...run(profile).blocked])assert.equal(x.conditions.purchase,UNKNOWN,x.id);
 assert.equal(run(CLINIC).directions[0].facts[0].source_type,"job");
 assert.equal(run(CLINIC).directions[0].conditions.evidence,PASS);
});

test("a question-only record gives a question and its date, and never the organisation, the fact or the address",()=>{
 const d=run(COLLECT),q=d.directions[0];
 assert.deepEqual(ids(d.directions),["ext:SYN-OPP-03:SYN-S30"]);
 assert.deepEqual({use:q.use,level:q.level,named:q.named,label:q.label},{use:"DISCOVERY_ONLY",level:"discovery",named:false,label:""});
 assert.deepEqual(q.facts,[{signal_id:"SYN-S30",evidence_id:"SYN-E30",use:"DISCOVERY_ONLY",source_type:"job",published_at:"2026-11-25",checked_at:"2026-12-01",verification_question:"לאחר גבייה, מי מעדכן את הסטטוס בכל מערכת?"}]);
 assert.deepEqual(d.question,{kind:"verify",text:"לאחר גבייה, מי מעדכן את הסטטוס בכל מערכת?",opportunity_id:"SYN-OPP-03",signal_id:"SYN-S30"});
 assert.equal(questionOnly(d).id,q.id);
 assert.equal(drawn(d).includes("דוגמה י"),false);
 assert.equal(drawn(d).includes("synthetic-source"),false);
 assert.equal(attached(d,"חברת דוגמה י (נתוני בדיקה)"),null);
 // two question-only records of one task share one direction and name nobody, even when a hand-built snapshot keeps their organisations
 const two=edited(s=>{
  const a=s.signals.find(x=>x.signal_id==="SYN-S30");a.organization="חברת דוגמה י (נתוני בדיקה)";
  s.opportunities.find(o=>o.opportunity_id==="SYN-OPP-03").evidence_ids.push("SYN-E31");
  s.signals.push({...a,signal_id:"SYN-S31",evidence_id:"SYN-E31",organization:"חברת דוגמה כ (נתוני בדיקה)",independence_group:"g99"});
 });
 const both=decide(two,COLLECT,{day:DAY}).directions;
 assert.deepEqual(ids(both),["ext:SYN-OPP-03:SYN-S30"]);
 assert.deepEqual(both[0].facts.map(f=>f.signal_id),["SYN-S30","SYN-S31"]);
 assert.deepEqual({named:both[0].named,label:both[0].label,sources:both[0].sources},{named:false,label:"",sources:2});
});

test("missing critical information leads to a question: one shared word asks the graduate about the task before any direction is offered",()=>{
 const vague={direction:"להכין מסמכים למכרז",experience:"אני עובדת בתחום המכרזים"};
 const d=run(vague);
 assert.deepEqual(d.directions,[]);
 assert.deepEqual(d.question,{kind:"confirm_task",text:"סינון תנאי סף ובקרת חוסרים בתיק הגשה למכרז (נתוני בדיקה)",opportunity_id:"SYN-OPP-01"});
 assert.equal(d.zero,null);
 assert.equal(drawn(d).includes("דוגמה א"),false);
 const yes=run(vague,undefined,{confirmed:{"SYN-OPP-01":true}});
 assert.deepEqual(ids(yes.directions),[LEAD,HYPOTHESIS]);
 assert.ok(rowOf(yes,"SYN-OPP-01").reasons.includes("task_confirmed_by_user"));
 assert.deepEqual(core(run(vague,undefined,{confirmed:{"SYN-OPP-01":false}})),{directions:[],blocked:[],lead:null,question:null,zero:{reason:"user_declined"}});
});

test("gaps are named and not guessed: an ability that was not tried keeps the level at discovery, a missing way in is a gap that leaves the level alone",()=>{
 const level=p=>run({...TENDER,...p}).directions[0];
 assert.deepEqual([level({ability:"learned"}).level,level({ability:"learned"}).conditions.ability],["discovery",REMEDIABLE]);
 assert.deepEqual([level({ability:"untested"}).level,level({ability:"untested"}).conditions.ability],["discovery",REMEDIABLE]);
 assert.deepEqual([level({ability:"tested"}).level,level({ability:"tested"}).conditions.ability],["outreach",PASS]);
 assert.deepEqual([level({access:"none"}).level,level({access:"none"}).conditions.access],["outreach",REMEDIABLE]);
 assert.equal(level({access:"direct"}).conditions.access,PASS);
 assert.equal(level({access:"intro"}).conditions.access,PASS);
 assert.equal(level({ability:"something else"}).conditions.ability,UNKNOWN);
 // experience that the text does not show is unknown, and never a failure
 assert.equal(run({...TENDER,experience:""}).directions[0].conditions.experience,UNKNOWN);
});

test("a condition that this module has no words for keeps the level at discovery and is listed in the trace",()=>{
 const d=run(TENDER,raw=>{opp(raw,"SYN-OPP-01").graduate_matching_profile.disqualifying_conditions.push("needs_security_clearance");});
 assert.equal(d.directions[0].level,"discovery");
 assert.ok(rowOf(d,"SYN-OPP-01").reasons.includes("tag_unknown:needs_security_clearance"));
 const tag=run(TENDER,raw=>{opp(raw,"SYN-OPP-01").graduate_matching_profile.experience_tags=["deep_sea_welding"];});
 assert.equal(tag.directions[0].conditions.experience,UNKNOWN);
 assert.ok(rowOf(tag,"SYN-OPP-01").reasons.includes("tag_unknown:deep_sea_welding"));
});

test("the decision can be repeated and carries no probability, score or price: the only numbers are counts of sources and of shared words",()=>{
 assert.deepEqual(run(TENDER),run(TENDER));
 assert.throws(()=>decide(snap(),TENDER,{}),/needs a day/);
 assert.throws(()=>decide(snap(),TENDER,{day:"2.12.2026"}),/needs a day/);
 const numbers=new Set(),keys=new Set();
 const walk=(v,k)=>{if(typeof v==="number")numbers.add(k);else if(Array.isArray(v))v.forEach(x=>walk(x,k));else if(v&&typeof v==="object")for(const [kk,vv] of Object.entries(v)){keys.add(kk);walk(vv,kk);}};
 for(const p of [TENDER,CLINIC,COLLECT,HR,{...TENDER,own:"paid",ability:"tested",access:"direct"}])walk(run(p),"");
 assert.deepEqual([...numbers].sort(),["shared","sources"]);
 for(const k of keys)assert.doesNotMatch(k,/prob|score|confiden|price|percent|rank|weight|likel|chance/i);
 for(const p of [TENDER,CLINIC,COLLECT])for(const x of [...run(p).directions,...run(p).blocked])
  for(const v of Object.values(x.conditions))assert.ok([PASS,FAIL,UNKNOWN,REMEDIABLE].includes(v));
});

// ---- the import command ---------------------------------------------------------------------------------------------
const inTemp=async use=>{const dir=mkdtempSync(join(tmpdir(),"compass-demand-"));try{return await use(dir);}finally{rmSync(dir,{recursive:true,force:true});}};
const command=(...args)=>spawnSync(process.execPath,[SCRIPT,...args],{encoding:"utf8"});

test("the import stops on a signature that does not match the exact bytes, and writes nothing",()=>inTemp(dir=>{
 const json=join(dir,"export.json"),sigFile=json+".sha256",out=join(dir,"snapshot.mjs");
 writeFileSync(json,Buffer.concat([BYTES,Buffer.from("\n")]));writeFileSync(sigFile,readFileSync(SIGNATURE));
 assert.throws(()=>load(json,sigFile),/signature mismatch/);
 const r=command("--json",json,"--sha256",sigFile,"--out",out);
 assert.equal(r.status,2);
 assert.match(r.stderr,/signature mismatch/);
 assert.equal(existsSync(out),false);
 writeFileSync(sigFile,"not a hash\n");
 assert.throws(()=>load(json,sigFile),/does not start with a SHA-256/);
 assert.equal(signed("ABCDEF"+"0".repeat(58)+"  name.json\n"),"abcdef"+"0".repeat(58));
 assert.equal(signed("0".repeat(65)),"");
}));

test("the import writes a module and a report, the module reads back as the same snapshot, and two runs give the same bytes",()=>inTemp(dir=>{
 const out=join(dir,"snapshot.mjs"),again=join(dir,"again.mjs");
 const r=command("--json",FIXTURE,"--sha256",SIGNATURE,"--out",out,"--strict");
 assert.equal(r.status,0,r.stderr);
 assert.match(r.stdout,/signature matches, sha256 [0-9a-f]{64}/);
 assert.match(r.stdout,/\(synthetic test data\)/);
 assert.equal(command("--json",FIXTURE,"--sha256",SIGNATURE,"--out",again).status,0);
 assert.deepEqual(readFileSync(out),readFileSync(again));
 assert.equal(readFileSync(out,"utf8"),moduleText(built().snapshot));
 const report=JSON.parse(readFileSync(out+".report.json","utf8"));
 assert.deepEqual(report.counts,{opportunities:3,signals:10,in_full:7,question_only:1,withheld:2});
 assert.deepEqual(report.review,[]);
 return import(pathToFileURL(out).href).then(m=>assert.deepEqual(readSnapshot(m.default),snap()));
}));

test("the import refuses to write inside the repository unless the owner's flag is given, and with --strict it stops when something waits for a person",()=>inTemp(dir=>{
 // a path inside the repository that no page loads: if the refusal ever broke, the test data would land here and not in the file the page reads
 const inside=fileURLToPath(new URL("./fixtures/demand/never-written.snapshot.js",import.meta.url));
 try{
  const r=command("--json",FIXTURE,"--sha256",SIGNATURE,"--out",inside);
  assert.equal(r.status,2);
  assert.match(r.stderr,/inside the repository/);
  assert.equal(existsSync(inside),false);
  assert.equal(existsSync(inside+".report.json"),false);
 }finally{rmSync(inside,{force:true});rmSync(inside+".report.json",{force:true});}
 assert.equal(command("--json",FIXTURE).status,2);
 // an export in which one record needs a person: --strict leaves the output as it was
 const raw=fixture();sig(raw,"SYN-S01").source_url="http://synthetic-source.invalid/a";
 const json=join(dir,"export.json"),out=join(dir,"snapshot.mjs"),bytes=Buffer.from(JSON.stringify(raw));
 writeFileSync(json,bytes);writeFileSync(json+".sha256",sha256(bytes)+"  export.json\n");
 const strict=command("--json",json,"--sha256",json+".sha256","--out",out,"--strict");
 assert.equal(strict.status,3);
 assert.match(strict.stdout,/review {2}SYN-S01 {2}link_unsafe {2}\(held\)/);
 assert.equal(existsSync(out),false);
 assert.equal(command("--json",json,"--sha256",json+".sha256","--out",out).status,0);
 assert.equal(existsSync(out),true);
}));

test("the committed snapshot is empty and is not synthetic: evidence about real organisations stays outside the repository",()=>{
 assert.deepEqual({opportunities:committed.opportunities,signals:committed.signals,synthetic:committed.synthetic,sha:committed.source_sha256},{opportunities:[],signals:[],synthetic:false,sha:null});
 assert.deepEqual(core(decide(readSnapshot(committed),TENDER,{day:DAY})),{directions:[],blocked:[],lead:null,question:null,zero:{reason:"no_snapshot"}});
});

test("only the agreed fields leave the import, and the report counts what was left out without quoting it",()=>{
 const {snapshot,report}=built(),text=moduleText(snapshot);
 assert.deepEqual(Object.keys(snapshot),["schema_version","as_of","synthetic","source_sha256","opportunities","signals"]);
 for(const o of snapshot.opportunities)assert.deepEqual(Object.keys(o),OPPORTUNITY_FIELDS);
 for(const s of snapshot.signals)assert.deepEqual(Object.keys(s).filter(k=>k!=="review"),SIGNAL_FIELDS);
 for(const gone of ["internal_note","industry","demand_level","buyer_candidate_count","evidence_summary","counter_evidence_summary","source_evidence_ids","technical_complexity","domain_expertise","graduate_matching_profile","\"note\"","\"status\""])
  assert.equal(text.includes(gone),false,gone);
 assert.equal(report.dropped_fields.internal_note,1);
 assert.equal(report.dropped_fields.buyer_candidate_count,3);
 assert.equal(JSON.stringify(report).includes("דוגמה"),false);
 // the names of independence groups stay behind: the snapshot carries opaque tokens, the same token for the same group
 assert.equal(text.includes("syn-org"),false);
 const g=id=>snapshot.signals.find(s=>s.signal_id===id).independence_group;
 assert.equal(g("SYN-S01"),g("SYN-S02"));
 assert.notEqual(g("SYN-S01"),g("SYN-S03"));
 assert.match(g("SYN-S01"),/^g\d+$/);
});

test("what a record may show decides what leaves the import: a record under review leaves bare, a question-only record leaves with its question alone",()=>{
 const {snapshot,report}=built(),s=id=>snapshot.signals.find(x=>x.signal_id===id);
 const shown=x=>["organization","observed_fact","source_url","alternative_explanation","verification_question"].filter(f=>x[f]!==null);
 assert.deepEqual(shown(s("SYN-S05")),[]);
 assert.deepEqual(shown(s("SYN-S30")),["verification_question"]);
 assert.equal(shown(s("SYN-S01")).length,5);
 assert.equal(shown(s("SYN-S07")).length,5);
 // a positive record that had already lapsed on the export's own day leaves bare as well, and the report lists it
 assert.deepEqual(shown(s("SYN-S04")),[]);
 assert.deepEqual(report.lapsed_at_export,["SYN-S04"]);
});

test("a contradiction between the sheet's use and the export's use is never settled in silence: a more permissive export is held, a stricter one is listed",()=>{
 const permissive=built(raw=>{opp(raw,"SYN-OPP-02").source_recommended_use="SHOW_AS_HYPOTHESIS";});
 assert.deepEqual(permissive.report.review,[{id:"SYN-OPP-02",reason:"source_use_differs:SHOW_AS_HYPOTHESIS>SHOW_WITH_EVIDENCE",action:"held"}]);
 assert.equal(permissive.snapshot.opportunities.find(o=>o.opportunity_id==="SYN-OPP-02").recommended_use,"NEEDS_REVIEW");
 assert.equal(permissive.snapshot.signals.find(s=>s.signal_id==="SYN-S20").organization,null);
 assert.deepEqual(core(decide(readSnapshot(permissive.snapshot),CLINIC,{day:DAY})),{directions:[],blocked:[],lead:null,question:null,zero:{reason:"evidence_inactive"}});
 const strict=built(raw=>{opp(raw,"SYN-OPP-02").recommended_use="NEEDS_REVIEW";});
 assert.deepEqual(strict.report.review,[{id:"SYN-OPP-02",reason:"source_use_differs:SHOW_WITH_EVIDENCE>NEEDS_REVIEW",action:"listed"}]);
 const status=built(raw=>{opp(raw,"SYN-OPP-02").status="NEEDS_REVIEW";});
 assert.deepEqual(status.report.review.map(r=>r.reason+"/"+r.action),["status_needs_review/held"]);
});

test("a record with anything doubtful in it is held for a person and leaves bare: an unsafe address, markup, a contact detail, a person's title, a missing field, a repeated id",()=>{
 const held=(change,reason,id="SYN-S01")=>{
  const {snapshot,report}=built(change),s=snapshot.signals.find(x=>x.signal_id===id);
  assert.ok(report.review.some(r=>r.id===id&&r.reason===reason&&r.action==="held"),reason+" in "+JSON.stringify(report.review));
  assert.equal(s.review,true,reason);
  assert.deepEqual([s.organization,s.observed_fact,s.source_url],[null,null,null],reason);
  assert.ok(decide(readSnapshot(snapshot),TENDER,{day:DAY}).trace.signals.find(x=>x.signal_id===id).reasons.includes("import_review"),reason);
 };
 held(raw=>{sig(raw,"SYN-S01").source_url="http://synthetic-source.invalid/a";},"link_unsafe");
 held(raw=>{sig(raw,"SYN-S01").source_url="https://docs.google.com/document/d/abc";},"link_unsafe");
 held(raw=>{sig(raw,"SYN-S01").observed_fact="פורסם <img src=x onerror=alert(1)> מכרז";},"markup:observed_fact");
 held(raw=>{sig(raw,"SYN-S01").alternative_explanation="לפרטים: someone@example.org";},"contact_detail:alternative_explanation");
 held(raw=>{sig(raw,"SYN-S01").observed_fact="לפרטים 050-1234567";},"contact_detail:observed_fact");
 held(raw=>{sig(raw,"SYN-S01").observed_fact="ראו https://example.org/x";},"link_in_text:observed_fact");
 held(raw=>{sig(raw,"SYN-S01").verification_question="האם ד\"ר לוי עדיין שם?";},"person_title:verification_question");
 held(raw=>{sig(raw,"SYN-S01").observed_fact="א".repeat(601);},"too_long:observed_fact");
 held(raw=>{sig(raw,"SYN-S01").observed_fact=["עובדה"];},"not_text:observed_fact");
 held(raw=>{delete sig(raw,"SYN-S01").checked_at;},"missing_undeclared:checked_at");
 held(raw=>{sig(raw,"SYN-S01").missing_fields=["organization"];},"declared_missing_and_present:organization");
 held(raw=>{sig(raw,"SYN-S01").recommended_use="GO";},"use_unknown");
 held(raw=>{sig(raw,"SYN-S01").source_type="rumour";},"source_type_unknown");
 held(raw=>{sig(raw,"SYN-S01").checked_at="2026-12-05";},"checked_after_as_of");
 held(raw=>{sig(raw,"SYN-S01").evidence_id="SYN-E99";},"evidence_not_listed");
 held(raw=>{sig(raw,"SYN-S01").opportunity_id="SYN-OPP-99";},"opportunity_missing");
 held(raw=>{raw.signals.push({...sig(raw,"SYN-S01"),organization:"ארגון אחר (נתוני בדיקה)"});},"duplicate_id");
});

test("a signal that carries no use of its own takes the use of its opportunity, the report says so, and it is never looser than the opportunity",()=>{
 const run=change=>{
  const {snapshot,report}=built(raw=>{delete sig(raw,"SYN-S01").recommended_use;change(raw);}),read=readSnapshot(snapshot);
  const s=read.signals.find(x=>x.signal_id==="SYN-S01"),o=read.opportunities.find(x=>x.opportunity_id===s.opportunity_id);
  return {s,report,state:signalState(s,o,DAY),notes:report.review.filter(r=>r.id==="SYN-S01").map(r=>r.reason+":"+r.action)};
 };
 // the opportunity may be shown with its evidence: so may the signal, and nothing holds it
 const full=run(()=>{});
 assert.deepEqual(full.notes,["use_from_opportunity:listed"]);
 assert.deepEqual(full.state,{state:"active",use:"SHOW_WITH_EVIDENCE",reasons:[]});
 assert.deepEqual(full.report.counts,built().report.counts);
 // the opportunity allows a question only: the signal leaves as a question-only record, without its organisation
 const question=run(raw=>{const o=opp(raw,"SYN-OPP-01");o.recommended_use=o.source_recommended_use="DISCOVERY_ONLY";});
 assert.deepEqual(question.notes,["use_from_opportunity:listed"]);
 assert.deepEqual([question.state.state,question.state.use],["active","DISCOVERY_ONLY"]);
 assert.equal(question.s.recommended_use,"DISCOVERY_ONLY");
 assert.ok(question.s.verification_question);
 assert.deepEqual([question.s.organization,question.s.observed_fact,question.s.source_url],[null,null,null]);
 // the opportunity waits for a person: so does the signal
 const waits=run(raw=>{opp(raw,"SYN-OPP-01").recommended_use="NEEDS_REVIEW";});
 assert.equal(waits.state.state,"inactive");
 assert.deepEqual([waits.s.organization,waits.s.observed_fact,waits.s.source_url],[null,null,null]);
 // a use the signal does carry is kept, and a value outside the list still holds it
 const own=built(raw=>{sig(raw,"SYN-S01").recommended_use="GO";});
 assert.ok(own.report.review.some(r=>r.id==="SYN-S01"&&r.reason==="use_unknown"&&r.action==="held"));
 assert.ok(!own.report.review.some(r=>r.id==="SYN-S01"&&r.reason==="use_from_opportunity"));
});

test("a held record against an organisation stays a block: holding it for a person never lets the organisation through",()=>{
 const d=decide(readSnapshot(built(raw=>{sig(raw,"SYN-S07").source_url="http://synthetic-source.invalid/a";}).snapshot),TENDER,{day:DAY});
 assert.equal(d.trace.signals.find(s=>s.signal_id==="SYN-S07").state,"lapsed_block");
 assert.equal(drawn(d).includes("דוגמה ה"),false);
 assert.deepEqual(ids(d.directions),[]);
 assert.ok(rowOf(d,"SYN-OPP-01").reasons.includes("block_pending_review"));
});

test("a value in the built module can never close a script or open a tag",()=>{
 const text=moduleText({a:"</script><img src=x onerror=1>&  "});
 for(const c of ["<",">","&"," "," "])assert.equal(text.includes(c),false,JSON.stringify(c));
 assert.match(text,/\\u003c\/script\\u003e/);
 assert.equal(new Function("return "+text.split("export default ")[1].replace(/;\n$/,""))().a,"</script><img src=x onerror=1>&  ");
 assert.throws(()=>build({schema_version:"compass-demand-v1",as_of:"2026-12-01",opportunities:[]}),/have to be arrays/);
 assert.throws(()=>build({schema_version:"other",as_of:"2026-12-01",opportunities:[],signals:[]}),/schema_version/);
});
