#!/usr/bin/env node
// Demand evidence experiment 01: the local batch run. Both arms, one real browser at a time, all of it on this machine.
//
//   node scripts/demand-batch.mjs --cases <cases.jsonl> --out <results.jsonl> [--trace <trace.jsonl>]
//        [--snapshot <export.json> --sha256 <export.json.sha256>] [--day YYYY-MM-DD]
//        [--variant control|evidence|both] [--width 390] [--into-repo]
//
// Input: one JSON object on each line, {"case_id":"...","user_text":"...","answers":{"<question id>":"<value>"}}.
// The question ids and their values are listed in docs/release-readiness/demand-question-ids.json.
//
// Output: one line for each case in each arm, in the order of the cases file, control before evidence:
//   case_id, variant, status, visible_text, visible_links, next_question, screens.
// These fields hold what the page showed and only that. status is done, stopped, needs_input or error.
// A question the page requires and the case leaves open ends the case as needs_input, with the question in
// next_question. The batch never fills in an answer of its own.
// The trace goes to a file of its own (default: the results name with .trace.jsonl): the evidence ids that were on
// screen, why each direction was included or held back, the answers used and unused, and the hashes.
//
// Both arms get the same files, the same answers, the same day and the same local rules. The one difference is the
// query flag. Each case in each arm opens a browser of its own, so one case leaves nothing behind for the next.
// --snapshot takes the signed export through the same checks as scripts/demand-import.mjs and serves the result to
// both arms. Without it the repository's own snapshot is served, and that one is empty on purpose.
// --day pins the page's clock. Without it today's date is used and printed, so the run can be repeated.
// Results and traces are written outside the repository unless --into-repo is given.
//
// Exit codes: 0 the batch ran to its end (also when cases ended as error), 2 wrong arguments, a signature that does
// not match, or a machine without Chrome.
import {existsSync,readFileSync,statSync,writeFileSync} from "node:fs";
import {dirname,isAbsolute,relative,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const USAGE="usage: node scripts/demand-batch.mjs --cases <cases.jsonl> --out <results.jsonl> [--trace <trace.jsonl>] [--snapshot <export.json> --sha256 <export.json.sha256>] [--day YYYY-MM-DD] [--variant control|evidence|both] [--width 390] [--into-repo]";
const ARMS=["control","evidence"];
const VALUED=["--cases","--out","--trace","--snapshot","--sha256","--day","--variant","--width"];
const REMOTE=/^[a-z][a-z0-9+.-]*:\/\//i;   // an address in place of a path
const CASE_MS=120000;

const today=()=>{const d=new Date(),p=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate());};
const realDay=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s+"T00:00:00Z"))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;
const inRepo=p=>{const r=relative(ROOT,resolve(p));return !r.startsWith("..")&&!isAbsolute(r);};
const isObject=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);

// The arguments, checked. Throws an Error that says what is wrong.
export function options(argv){
 const o={intoRepo:false};
 for(let i=0;i<argv.length;i++){
  const k=argv[i];
  if(k==="--into-repo"){o.intoRepo=true;continue;}
  if(!VALUED.includes(k))throw Error("unknown argument: "+k);
  const v=argv[++i];
  if(v===undefined||v.startsWith("--"))throw Error(k+" needs a value");
  o[k.slice(2)]=v;
 }
 if(!o.cases||!o.out)throw Error("--cases and --out are required");
 for(const k of ["cases","snapshot","sha256","out","trace"])if(o[k]&&REMOTE.test(o[k]))throw Error("--"+k+" has to be a local file. The batch reads and writes on this machine only: "+o[k]);
 if(!existsSync(o.cases)||!statSync(o.cases).isFile())throw Error("--cases is not a file on this machine: "+o.cases);
 if(!!o.snapshot!==!!o.sha256)throw Error("--snapshot and --sha256 come together: the export is read only with its signature");
 o.day??=today();
 if(!realDay(o.day))throw Error("--day has to be a real date as YYYY-MM-DD: "+o.day);
 o.variant??="both";
 if(o.variant!=="both"&&!ARMS.includes(o.variant))throw Error("--variant is control, evidence or both: "+o.variant);
 o.arms=o.variant==="both"?ARMS:[o.variant];
 o.width=Number(o.width??390);
 if(!Number.isInteger(o.width)||o.width<280||o.width>2400)throw Error("--width is a whole number of pixels from 280 to 2400");
 o.trace??=o.out.replace(/\.jsonl$/i,"")+".trace.jsonl";
 if(resolve(o.trace)===resolve(o.out))throw Error("--trace and --out are two different files");
 for(const k of ["out","trace"])if(inRepo(o[k])&&!o.intoRepo)throw Error("--"+k+" is inside the repository: "+o[k]+". Cases and results stay outside it. Add --into-repo to write there anyway.");
 return o;
}

// The cases file, line by line. A line that is not a usable case keeps its place in the output as an error.
export function readCases(text){
 const cases=[];
 String(text).replace(/^\uFEFF/,"").split(/\r?\n/).forEach((line,i)=>{
  if(!line.trim())return;
  const at="line "+(i+1)+": ";
  let item=null,error=null;
  try{item=JSON.parse(line);}catch{error=at+"the line is not JSON";}
  if(!error&&!isObject(item))error=at+"a case is a JSON object";
  const id=isObject(item)&&(typeof item.case_id==="number"||typeof item.case_id==="string"&&item.case_id.trim()!=="")?item.case_id:null;
  if(!error&&id===null)error=at+"case_id is missing";
  if(!error&&item.answers!==undefined&&!isObject(item.answers))error=at+"answers is an object keyed by question id";
  cases.push({case_id:id,item,error});
 });
 return cases;
}

// The same two records as a walked case, for a case that never reached the page.
const failed=(sha256,case_id,variant,error,day,meta)=>{
 const shown={status:"error",visible_text:"",visible_links:[],next_question:null};
 return {visible:{case_id,variant,...shown,screens:[]},
  trace:{case_id,variant,status:"error",error,path:[],day,snapshot_sha256:meta.source_sha256,synthetic:meta.synthetic,answers_used:[],answers_unused:[],evidence_ids_shown:[],screens:[],visible_sha256:sha256(JSON.stringify(shown))}};
};

const within=(ms,work)=>{let t;return Promise.race([work,new Promise((_,no)=>{t=setTimeout(()=>no(Error("the case ran longer than "+ms/1000+" seconds")),ms);})]).finally(()=>clearTimeout(t));};
const lines=list=>list.map(x=>JSON.stringify(x)).join("\n")+(list.length?"\n":"");

async function main(argv){
 let o;
 try{o=options(argv);}catch(e){console.error("demand-batch: "+e.message+"\n"+USAGE);return 2;}
 let snapshot=null,meta={source_sha256:null,synthetic:null};
 if(o.snapshot){
  const {load,moduleText}=await import("./demand-import.mjs");
  let built;
  try{built=load(o.snapshot,o.sha256);}catch(e){console.error("demand-batch: "+e.message);return 2;}
  snapshot=moduleText(built.snapshot);
  meta={source_sha256:built.sha256,synthetic:!!built.snapshot.synthetic};
  const c=built.report.counts;
  console.error("demand-batch: signature matches. "+c.signals+" signals: "+c.in_full+" in full, "+c.question_only+" question only, "+c.withheld+" withheld"+(built.report.review.length?", "+built.report.review.length+" item(s) held for a person":""));
 }
 const {chrome}=await import("../test/_browser.mjs");
 if(!chrome){console.error("demand-batch: the batch drives a real Chrome. test/_browser.mjs looked on its usual paths and in CHROME_PATH, and this machine has it missing.");return 2;}
 const {openArm,walk,records,sha256}=await import("../test/_demand-driver.mjs");
 const cases=readCases(readFileSync(o.cases,"utf8"));
 const visible=[],trace=[],counts={};
 for(const c of cases)for(const variant of o.arms){
  let r;
  if(c.error)r=failed(sha256,c.case_id,variant,c.error,o.day,meta);
  else{
   let arm=null;
   try{arm=await openArm({variant,snapshot,day:o.day,width:o.width});r=records(c.item,arm,await within(CASE_MS,walk(arm,c.item)),meta);}
   catch(e){r=failed(sha256,c.case_id,variant,String(e?.message||e),o.day,meta);}
   finally{try{await arm?.close();}catch{}}
  }
  visible.push(r.visible);
  trace.push({...r.trace,width:o.width});
  counts[r.visible.status]=(counts[r.visible.status]||0)+1;
  console.error("  "+String(c.case_id)+"  "+variant+"  "+r.visible.status+(r.trace.error?"  ("+r.trace.error+")":""));
 }
 writeFileSync(o.out,lines(visible));
 writeFileSync(o.trace,lines(trace));
 console.error("demand-batch: "+cases.length+" case(s), "+o.arms.join(" and ")+", day "+o.day+", width "+o.width+", "+(meta.source_sha256?"snapshot sha256 "+meta.source_sha256+(meta.synthetic?" (synthetic test data)":""):"the repository's own snapshot"));
 console.error("demand-batch: "+Object.entries(counts).map(([k,v])=>k+" "+v).join(", "));
 console.error("demand-batch: wrote "+o.out+" and "+o.trace);
 return 0;
}

// The page helper keeps a pipe to every browser it starts. A browser child process that outlives its parent can hold
// that pipe open, and the run would then sit idle after both files are written. Both files are complete before this
// line, so the delayed exit is safe. On a clean run the timer never fires: it does not keep the process alive.
if(process.argv[1]&&import.meta.url.toLowerCase()===pathToFileURL(resolve(process.argv[1])).href.toLowerCase()){
 const code=await main(process.argv.slice(2));
 process.exitCode=code;
 setTimeout(()=>process.exit(code),3000).unref();
}
