// The local batch of demand evidence experiment 01 (scripts/demand-batch.mjs): a cases file in, and for every case
// and arm one visible record and one trace record out. What these tests protect:
//  - the visible file holds only what the page showed: its text, its links, the missing question and a status;
//  - evidence ids, reasons and hashes go to a separate trace file and never into the visible record;
//  - the arms differ only through the export: the control arm shows the app as it is, with no record and no source;
//  - a case with a missing answer ends as needs_input with the id of the question, and the batch goes on;
//  - a line that is not a usable case keeps its place in the output as an error record;
//  - the export is read only with a matching signature, and every path is a file on this machine.
// Every record here comes from the synthetic fixture: invented organisations and sources, marked as such on screen.
import test,{after} from "node:test";
import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {chrome,root} from "./_browser.mjs";
import {options,readCases} from "../scripts/demand-batch.mjs";

const opts={skip:!chrome&&!process.env.COMPASS_REQUIRE_BROWSER,timeout:240000};
const SCRIPT=join(root,"scripts","demand-batch.mjs");
const FIXTURE=join(root,"test","fixtures","demand","compass-demand-v1.synthetic.json");
const SIGNATURE=FIXTURE+".sha256";
const DAY="2026-12-02";

const TENDER="עבדתי שלוש שנים כרכזת מכרזים בחברת תשתיות. בניתי טבלת בדיקה של תנאי סף וחוסרים בתיק ההגשה, ומאז הפסקנו להיפסל על מסמך חסר.";
const BASE={hard_before:"כל הגשה נבדקה ידנית ומסמכים חסרים התגלו מאוחר",decision:"check",access:"direct",demand:"unknown",support:"explore"};
const OTHER="מנהלת רכש בחברת בנייה";
const ORG_A="עיריית דוגמה א (נתוני בדיקה)";
const SYNTHETIC="נתוני בדיקה סינתטיים. הארגונים והמקורות כאן מומצאים.";
const SOURCE="https://synthetic-source.invalid/";
const BREAK="\n\n-----\n\n";   // between the screens of one case, inside visible_text

// Five lines: a full case, a case that stops at the buyer, a line that is not JSON, a blank line, a case without its opening text.
const FULL=JSON.stringify({case_id:"with-buyer",user_text:TENDER,answers:{...BASE,buyer:OTHER,buyer_from_evidence:"accept"}});
const CASES=[FULL,
 JSON.stringify({case_id:"open-buyer",user_text:TENDER,answers:{hard_before:BASE.hard_before,decision:"check"}}),
 "{this line is not JSON",
 "",
 JSON.stringify({case_id:"no-text",answers:{}}),
].join("\n")+"\n";

const VISIBLE=["case_id","variant","status","visible_text","visible_links","next_question","screens"];
const TRACE_ONLY=["trace","error","path","day","snapshot_sha256","synthetic","answers_used","answers_unused","evidence_ids_shown","visible_sha256","collapsed_text","decision","width"];

const hash=data=>createHash("sha256").update(data).digest("hex");
const rows=file=>readFileSync(file,"utf8").split("\n").filter(Boolean).map(l=>JSON.parse(l));
const run=(...args)=>spawnSync(process.execPath,[SCRIPT,...args],{encoding:"utf8",timeout:200000});
const made=[];
const folder=()=>{const dir=mkdtempSync(join(tmpdir(),"compass-batch-"));made.push(dir);return dir;};
after(()=>{for(const dir of made)rmSync(dir,{recursive:true,force:true});});

// One run of the five lines in both arms with the synthetic export. The browser tests below read its two files.
let ran=null;
const batch=()=>ran??=(()=>{
 const dir=folder(),cases=join(dir,"cases.jsonl"),out=join(dir,"results.jsonl"),traceFile=join(dir,"results.trace.jsonl");
 writeFileSync(cases,CASES);
 const res=run("--cases",cases,"--out",out,"--snapshot",FIXTURE,"--sha256",SIGNATURE,"--day",DAY);
 return {res,out,traceFile,visible:existsSync(out)?rows(out):[],trace:existsSync(traceFile)?rows(traceFile):[]};
})();

test("the batch writes one visible record per case and arm, in the order of the cases file",opts,()=>{
 const {res,visible}=batch();
 assert.equal(res.status,0,String(res.error||"")+res.stderr);
 assert.deepEqual(visible.map(r=>[r.case_id,r.variant,r.status]),[
  ["with-buyer","control","done"],["with-buyer","evidence","done"],
  ["open-buyer","control","needs_input"],["open-buyer","evidence","needs_input"],
  [null,"control","error"],[null,"evidence","error"],
  ["no-text","control","needs_input"],["no-text","evidence","needs_input"]]);
 for(const r of visible){
  assert.deepEqual(Object.keys(r),VISIBLE,"the fields of a visible record");
  assert.equal(typeof r.visible_text,"string");
  for(const s of r.screens)assert.deepEqual(Object.keys(s),["screen","visible_text","visible_links"],"the fields of a screen");
  for(const l of [...r.visible_links,...r.screens.flatMap(s=>s.visible_links)])assert.deepEqual(Object.keys(l),["text","href"],"the fields of a link");
  // The text of a case is the text of the screens that were kept, in the order they were shown.
  assert.equal(r.visible_text,r.screens.map(s=>s.visible_text).join(BREAK));
  assert.deepEqual(r.visible_links,r.screens.flatMap(s=>s.visible_links));
 }
});

test("the control arm shows the app as it is, and the evidence arm adds the dated record with its source",opts,()=>{
 const [control,evidence]=batch().visible;
 assert.deepEqual(control.screens.map(s=>s.screen),["buyer","ready"]);
 assert.deepEqual(evidence.screens.map(s=>s.screen),["buyer","ready"]);
 assert.equal(control.visible_text.includes(SYNTHETIC),false,"the control arm draws no evidence panel");
 assert.equal(control.visible_text.includes(ORG_A),false);
 assert.deepEqual(control.visible_links,[]);
 assert.ok(control.visible_text.includes(OTHER),"the buyer the case wrote is on the screen");
 assert.ok(evidence.visible_text.includes(SYNTHETIC),"invented records are marked as such on the screen");
 assert.ok(evidence.visible_text.includes(ORG_A));
 assert.ok(evidence.visible_links.length>0,"the record comes with its source");
 for(const l of evidence.visible_links)assert.ok(l.href.startsWith(SOURCE),l.href);
 // The case accepted the organisation the evidence names, so the buyer it wrote for the control arm is not used here.
 assert.equal(evidence.visible_text.includes(OTHER),false);
});

test("a case with a missing answer stops at that question and names it",opts,()=>{
 const {visible}=batch();
 const open=visible.filter(r=>r.case_id==="open-buyer"),bare=visible.filter(r=>r.case_id==="no-text");
 assert.equal(open.length,2);assert.equal(bare.length,2);
 for(const r of open){
  assert.equal(r.status,"needs_input");
  assert.deepEqual(r.next_question,{id:"buyer",text:"אדם או סוג עסק"});
  assert.deepEqual(r.screens.map(s=>s.screen),["buyer"],"the screen that asks is the one that is kept");
  assert.ok(r.visible_text.includes("אדם או סוג עסק"));
 }
 for(const r of bare){
  assert.equal(r.status,"needs_input");
  assert.equal(r.next_question.id,"user_text");
  assert.equal(r.visible_text,"");assert.deepEqual(r.screens,[]);
 }
 for(const r of visible.filter(r=>r.status!=="needs_input"))assert.equal(r.next_question,null);
});

test("a line that is not a usable case keeps its place as an error record, and the batch goes on",opts,()=>{
 const {res,visible,trace}=batch();
 const bad=visible.filter(r=>r.status==="error");
 assert.equal(bad.length,2,"one error record in each arm");
 for(const r of bad){assert.equal(r.case_id,null);assert.equal(r.visible_text,"");assert.deepEqual(r.visible_links,[]);assert.deepEqual(r.screens,[]);}
 assert.deepEqual(trace.filter(t=>t.status==="error").map(t=>t.error),["line 3: the line is not JSON","line 3: the line is not JSON"]);
 assert.deepEqual(visible.slice(6).map(r=>r.case_id),["no-text","no-text"],"the case after the bad line still ran");
 assert.match(res.stderr,/done 2, needs_input 4, error 2/);
});

test("the trace is a separate file that holds the evidence ids, the reasons and the hashes",opts,()=>{
 const {out,traceFile,visible,trace}=batch();
 assert.notEqual(out,traceFile);
 assert.deepEqual(trace.map(t=>[t.case_id,t.variant,t.status]),visible.map(r=>[r.case_id,r.variant,r.status]),"same cases, same order");
 const sealed=hash(readFileSync(FIXTURE));
 for(const [i,t] of trace.entries()){
  const r=visible[i];
  assert.equal(t.snapshot_sha256,sealed,"the trace names the exact export the run read");
  assert.equal(t.synthetic,true);assert.equal(t.day,DAY);assert.equal(t.width,390);
  assert.equal(t.visible_sha256,hash(JSON.stringify({status:r.status,visible_text:r.visible_text,visible_links:r.visible_links,next_question:r.next_question})),"the hash of what was shown");
 }
 // Trace fields and record ids stay out of the visible file.
 const shown=readFileSync(out,"utf8");
 for(const k of TRACE_ONLY)assert.equal(shown.includes('"'+k+'":'),false,k+" is a trace field");
 for(const id of ["SYN-E","SYN-S","SYN-OPP"])assert.equal(shown.includes(id),false,id+" is a record id");
 const [control,evidence]=trace;
 assert.deepEqual(control.evidence_ids_shown,[]);
 assert.ok(control.screens.every(s=>s.decision===null),"the control arm makes no evidence decision");
 assert.ok(control.answers_unused.includes("buyer_from_evidence"),"an answer that belongs to the other arm is reported as unused");
 assert.deepEqual(evidence.evidence_ids_shown,["SYN-E01"]);
 assert.ok(evidence.answers_used.includes("buyer_from_evidence"));
 assert.ok(evidence.answers_unused.includes("buyer"));
 const buyer=evidence.screens.find(s=>s.screen==="buyer");
 assert.ok(buyer.decision.included.length>0,"why a direction was included");
 for(const d of buyer.decision.included){
  assert.ok(d.evidence_ids.length>0);
  for(const verdict of Object.values(d.conditions))assert.ok(["PASS","FAIL","UNKNOWN","REMEDIABLE"].includes(verdict),verdict);
 }
 assert.ok(buyer.decision.blocked.length>0,"why a direction was held back");
 for(const d of buyer.decision.blocked){assert.equal(typeof d.reason,"string");assert.ok(d.reason);assert.ok(d.evidence_ids.length>0);}
 // What is folded on the page was not shown: it is kept in the trace only. Compared without white space, which
 // differs between text that is laid out on the page and text that is read from the folded nodes.
 assert.ok(buyer.collapsed_text.length>0);
 const squeeze=s=>s.replace(/\s+/g,"");
 const kept=squeeze(visible[1].screens.find(s=>s.screen==="buyer").visible_text);
 for(const folded of buyer.collapsed_text)assert.equal(kept.includes(squeeze(folded).slice(0,40)),false,folded.slice(0,40));
});

test("without an export the evidence arm runs on the repository's own snapshot, at the width that was asked for",opts,()=>{
 const dir=folder(),cases=join(dir,"cases.jsonl"),out=join(dir,"own.jsonl");
 writeFileSync(cases,FULL+"\n");
 const res=run("--cases",cases,"--out",out,"--variant","evidence","--width","1280","--day",DAY);
 assert.equal(res.status,0,String(res.error||"")+res.stderr);
 const visible=rows(out),trace=rows(join(dir,"own.trace.jsonl"));
 assert.deepEqual(visible.map(r=>[r.case_id,r.variant,r.status]),[["with-buyer","evidence","done"]],"only the arm that was asked for");
 assert.equal(trace[0].snapshot_sha256,null);assert.equal(trace[0].synthetic,null);assert.equal(trace[0].width,1280);
 assert.deepEqual(trace[0].evidence_ids_shown,[]);
 assert.equal(visible[0].visible_text.includes(SYNTHETIC),false);
 assert.equal(visible[0].visible_text.includes(ORG_A),false);
 assert.equal(visible[0].visible_links.some(l=>l.href.startsWith(SOURCE)),false);
 assert.ok(visible[0].visible_text.includes(OTHER),"with no organisation to accept, the buyer the case wrote is used");
 assert.match(res.stderr,/the repository's own snapshot/);
});

test("an export whose signature does not match is refused before any case runs",()=>{
 const dir=folder(),cases=join(dir,"cases.jsonl"),out=join(dir,"results.jsonl"),wrong=join(dir,"wrong.sha256");
 writeFileSync(cases,FULL+"\n");
 writeFileSync(wrong,"0".repeat(64)+"  compass-demand-v1.synthetic.json\n");
 const res=run("--cases",cases,"--out",out,"--snapshot",FIXTURE,"--sha256",wrong,"--day",DAY);
 assert.equal(res.status,2,String(res.error||"")+res.stderr);
 assert.match(res.stderr,/signature mismatch/);
 assert.equal(existsSync(out),false,"no visible file");
 assert.equal(existsSync(join(dir,"results.trace.jsonl")),false,"no trace file");
});

test("the batch reads and writes on this machine only",()=>{
 const dir=folder(),cases=join(dir,"cases.jsonl"),out=join(dir,"results.jsonl");
 writeFileSync(cases,FULL+"\n");
 const remote=[
  ["--cases","https://example.invalid/cases.jsonl","--out",out],
  ["--cases",cases,"--out",out,"--snapshot","https://example.invalid/export.json","--sha256",SIGNATURE],
  ["--cases",cases,"--out",out,"--snapshot",FIXTURE,"--sha256","https://example.invalid/export.json.sha256"],
  ["--cases",cases,"--out","https://example.invalid/results.jsonl"],
  ["--cases",cases,"--out",out,"--trace","file://example.invalid/trace.jsonl"],
 ];
 for(const argv of remote)assert.throws(()=>options(argv),/has to be a local file/,argv.join(" "));
 const res=run(...remote[1]);
 assert.equal(res.status,2,String(res.error||"")+res.stderr);
 assert.match(res.stderr,/--snapshot has to be a local file/);
 assert.equal(existsSync(out),false);
});

test("the arguments are checked before anything runs",()=>{
 const dir=folder(),cases=join(dir,"cases.jsonl"),out=join(dir,"results.jsonl"),sub=join(dir,"sub");
 writeFileSync(cases,FULL+"\n");mkdirSync(sub);
 const base=["--cases",cases,"--out",out];
 const plain=options(base);
 assert.deepEqual(plain.arms,["control","evidence"]);
 assert.equal(plain.width,390);
 assert.match(plain.day,/^\d{4}-\d{2}-\d{2}$/);
 assert.equal(plain.trace,join(dir,"results")+".trace.jsonl");
 assert.equal(plain.snapshot,undefined,"with no export named, the repository's own snapshot is used");
 const set=options([...base,"--variant","control","--width","1280","--day",DAY,"--trace",join(dir,"t.jsonl"),"--snapshot",FIXTURE,"--sha256",SIGNATURE]);
 assert.deepEqual(set.arms,["control"]);assert.equal(set.width,1280);assert.equal(set.day,DAY);assert.equal(set.trace,join(dir,"t.jsonl"));
 const refused=[
  [["--out",out],/--cases and --out are required/],
  [["--cases",cases],/--cases and --out are required/],
  [["--cases",cases,"--out"],/--out needs a value/],
  [["--cases","--out",out],/--cases needs a value/],
  [[...base,"--fast"],/unknown argument: --fast/],
  [[...base,"results.jsonl"],/unknown argument: results\.jsonl/],
  [["--cases",join(dir,"absent.jsonl"),"--out",out],/--cases is not a file on this machine/],
  [["--cases",sub,"--out",out],/--cases is not a file on this machine/],
  [[...base,"--snapshot",FIXTURE],/come together/],
  [[...base,"--sha256",SIGNATURE],/come together/],
  [[...base,"--day","2026-02-30"],/real date/],
  [[...base,"--day","18.12.2026"],/real date/],
  [[...base,"--variant","both-ways"],/--variant is control, evidence or both/],
  [[...base,"--width","100"],/--width is a whole number/],
  [[...base,"--width","390.5"],/--width is a whole number/],
  [[...base,"--width","wide"],/--width is a whole number/],
  [[...base,"--trace",out],/two different files/],
  [["--cases",cases,"--out",join(root,"results.jsonl")],/--out is inside the repository/],
  [[...base,"--trace",join(root,"docs","trace.jsonl")],/--trace is inside the repository/],
 ];
 for(const [argv,why] of refused)assert.throws(()=>options(argv),why,argv.join(" "));
 assert.equal(options(["--cases",cases,"--out",join(root,"results.jsonl"),"--into-repo"]).out,join(root,"results.jsonl"));
 // The command line gives the same refusal, with exit code 2 and no output file.
 const res=run(...base,"--day","2026-02-30");
 assert.equal(res.status,2,String(res.error||"")+res.stderr);
 assert.match(res.stderr,/real date/);
 assert.equal(existsSync(out),false);
});

test("the cases file is read line by line, and a line that is not a usable case is reported with its number",()=>{
 const good={case_id:"a",user_text:"x",answers:{decision:"check"}};
 const text="﻿"+[
  JSON.stringify(good),
  "",
  "   ",
  "[1,2]",
  JSON.stringify({user_text:"x"}),
  JSON.stringify({case_id:"  ",user_text:"x"}),
  JSON.stringify({case_id:"b",answers:["check"]}),
  JSON.stringify({case_id:7,user_text:"y"}),
  "{oops",
 ].join("\r\n")+"\r\n";
 const got=readCases(text);
 assert.deepEqual(got.map(c=>[c.case_id,c.error]),[
  ["a",null],
  [null,"line 4: a case is a JSON object"],
  [null,"line 5: case_id is missing"],
  [null,"line 6: case_id is missing"],
  ["b","line 7: answers is an object keyed by question id"],
  [7,null],
  [null,"line 9: the line is not JSON"]]);
 assert.deepEqual(got[0].item,good,"a file that starts with a byte order mark is read the same way");
 assert.deepEqual(readCases(""),[]);
 assert.deepEqual(readCases("\n\n"),[]);
});
