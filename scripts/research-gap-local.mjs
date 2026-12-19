// A local stand-in transport for demand-research-gap.js. It is not a research adapter and it searches nothing.
// It reads a candidates file that the existing research route filled in by hand after opening the source, and passes
// it to runJob() as one attempt, marked handoff "manual". Without --candidates there is no adapter, and the journal
// gets "unavailable": nothing here can say that research started.
//
//   node scripts/research-gap-local.mjs --flag --gap <gap-input.json> --json <export.json> --sha256 <export.json.sha256>
//        --journal <journal.jsonl> --deadline YYYY-MM-DD [--candidates <candidates.json>] [--day YYYY-MM-DD]
//
// gap-input.json: {"input": {...as readGap() reads it, without base_checksum...}, "profile": {...as decide() reads it}}
// candidates.json: {"route":["official_index","source_document"],"alternate_used":"","cost":{"usd":0,"calls":0},"candidates":[...]}
// Every file stays outside the repository; writing inside it is refused. No network, no model, no queue.
import {readFileSync,appendFileSync,existsSync} from "node:fs";
import {isAbsolute,relative,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {readSnapshot,decide,isDay} from "../demand-evidence.js";
import {load} from "./demand-import.mjs";
import {readGap,planJob,runJob} from "../demand-research-gap.js";

const ROOT=fileURLToPath(new URL("..",import.meta.url));
const inRepo=p=>{const r=relative(ROOT,resolve(p));return !r.startsWith("..")&&!isAbsolute(r);};

/** A journal in a local JSON-lines file: one record a line, appended and never rewritten. */
export function fileJournal(path){
 return {list:()=>existsSync(path)?readFileSync(path,"utf8").split("\n").filter(Boolean).map(l=>JSON.parse(l)):[],
  append:r=>appendFileSync(path,JSON.stringify(r)+"\n")};
}
/** The stand-in adapter: the candidates a person wrote down, handed over once. */
export const fileAdapter=path=>({name:"local-file",authorised:true,attempt:async()=>({...JSON.parse(readFileSync(path,"utf8")),handoff:"manual"})});

export async function main(argv,{now=()=>new Date()}={}){
 const opt=n=>argv.includes(n)?argv[argv.indexOf(n)+1]:null;
 const gapPath=opt("--gap"),json=opt("--json"),sig=opt("--sha256"),journalPath=opt("--journal"),deadline=opt("--deadline"),cand=opt("--candidates");
 const day=opt("--day")??now().toISOString().slice(0,10);
 if(!gapPath||!json||!sig||!journalPath||!deadline||!isDay(day)){console.error("usage: node scripts/research-gap-local.mjs --flag --gap <gap.json> --json <export.json> --sha256 <sig> --journal <journal.jsonl> --deadline YYYY-MM-DD [--candidates <file>] [--day YYYY-MM-DD]");return {code:2};}
 if(inRepo(journalPath)){console.error("research-gap-local: the journal has to stay outside the repository");return {code:2};}
 const built=load(json,sig),base=readSnapshot(built.snapshot);
 const {input:given,profile={}}=JSON.parse(readFileSync(gapPath,"utf8"));
 const input={...given,day,base_checksum:built.sha256};
 const answers={day,confirmed:{},rejected:[]};
 const decision=decide(base,profile,answers),journal=fileJournal(journalPath);
 const gap=readGap(decision,input,{flag:argv.includes("--flag"),log:journal.list()});
 const out={day,base_checksum:built.sha256,synthetic_base:base.synthetic,zero:decision.zero,gap:{action:gap.action,reason:gap.reason,gap:gap.gap}};
 if(gap.action==="bounded_research"){
  const job=await planJob(gap,input,{deadline});
  const res=await runJob(job,{journal,adapter:cand?fileAdapter(cand):null,base,profile,answers,currentDirectionVersion:()=>input.direction_version,now});
  out.job_id=job.job_id;out.status=res.status;out.record=res.record;
  if(res.temp){const after=decide(readSnapshot(res.temp.snapshot),profile,answers);out.after={zero:after.zero,directions:after.directions.map(d=>({id:d.id,use:d.use,level:d.level,label:d.label,question:d.question}))};}
 }
 console.log(JSON.stringify(out,null,1));
 return {code:0,out};
}

if(process.argv[1]&&import.meta.url.toLowerCase()===pathToFileURL(resolve(process.argv[1])).href.toLowerCase())main(process.argv.slice(2)).then(r=>{process.exitCode=r.code;});
