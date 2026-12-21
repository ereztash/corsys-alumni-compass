#!/usr/bin/env node
/*
 * Imports the signed demand export. It checks the signature over the exact bytes, checks the records against each
 * other, and writes the snapshot the page loads when the experiment flag is on (?evidence=1). The page never reads
 * the export itself and never reaches a private drive: this command is the only way evidence gets to it.
 *
 *   node scripts/demand-import.mjs --json <compass-demand-v1.json> --sha256 <compass-demand-v1.json.sha256> --out <snapshot.js>
 *   node scripts/demand-import.mjs --json … --sha256 … --out … --strict       anything a person still has to settle is a failure
 *   node scripts/demand-import.mjs --json … --sha256 … --out demand-snapshot.js --into-repo
 *                               evidence inside the repository is the owner's decision, so writing there is asked for by name
 *
 * Writes <snapshot.js> (an ES module) and <snapshot.js>.report.json (ids and reasons, never the text of a record).
 * Exit codes: 0 written · 2 wrong signature, wrong shape or wrong arguments, and the output is left as it was ·
 *             3 --strict and something waits for a person, and the output is left as it was.
 *
 * What leaves the export is the list of fields below and only that. A record that is NEEDS_REVIEW, that carries a
 * value this code does not know, or that failed a check here leaves with its ids, its task, its use and its dates:
 * the organisation, the fact, the address and the question stay behind. A DISCOVERY_ONLY record leaves with its
 * question as well. The same input always gives the same output, byte for byte.
 */
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {isAbsolute,relative,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {SCHEMA,USES,SOURCE_TYPES,KNOWN_TAGS,isDay,safeLink,readSnapshot} from "../demand-evidence.js";

const ROOT=fileURLToPath(new URL("../",import.meta.url));

// ---- the allowed list: a field that is not named here never reaches the page ---------------------------------------
export const OPPORTUNITY_FIELDS=["opportunity_id","title","atomic_task","recommended_use","last_verified","next_review","evidence_ids","experience_tags","disqualifying_conditions"];
export const SIGNAL_FIELDS=["signal_id","opportunity_id","evidence_id","organization","task","observed_fact","source_url","source_type","published_at","checked_at","review_by","independence_group","alternative_explanation","verification_question","recommended_use","missing_fields"];
// The hand-over contract: every signal carries these fourteen, or names the empty ones in missing_fields.
const REQUIRED=SIGNAL_FIELDS.slice(0,14);
// What a record leaves behind. bare: it cannot be shown at all. question: one clarifying question and no organisation.
const LEFT={bare:["organization","observed_fact","source_url","alternative_explanation","verification_question"],question:["organization","observed_fact","source_url","alternative_explanation"],full:[]};
const MAX={title:200,atomic_task:600,organization:120,task:600,observed_fact:600,alternative_explanation:600,verification_question:300};

const ID=/^[\w.:-]{1,60}$/,TAG=/^[a-z][a-z0-9_]{0,59}$/,NAME=/^[a-z_][a-z0-9_]{0,40}$/i,TOKEN=/^[A-Z_]{1,40}$/;
const INVISIBLE=/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
const tidy=v=>v.normalize("NFC").replace(/\s+/g," ").replace(INVISIBLE,"").trim();
// The page writes every value as text, so none of this could run there. A record that carries it is still not one to trust.
const DOUBTFUL=[
 ["markup",/<\s*[\/!?]?\s*[a-z]|&#|&[a-z]{2,8};|\b(?:java|vb)script\s*:|\bdata\s*:\s*[a-z]+\/|\bon[a-z]{3,}\s*=/i],
 ["link_in_text",/\bhttps?:\/\/|\bwww\.[a-z0-9-]+\.[a-z]/i],
 ["contact_detail",/[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}|(?:\+972|\b0)[-\s]?\d{1,2}[-\s]?\d{3}[-\s]?\d{4}\b|\b1[-\s]?[78]00[-\s]?\d{3}[-\s]?\d{3}\b|\b\d{9}\b/i],
 // A title before a name is the plainest sign of a person. This is best effort: a name without a title passes, and a person reads the report.
 ["person_title",/(?:^|[\s(,;:])(?:ד["״']ר|עו["״']ד|רו["״']ח|פרופ['׳]?|מר|גב['׳]|גברת)\s+[א-ת]{2}/],
];

export const sha256=bytes=>createHash("sha256").update(bytes).digest("hex");
/** The signature file holds the hash first, the way sha256sum writes it: "<64 hex>  <file name>". */
export const signed=text=>(/^\s*([0-9a-fA-F]{64})(?![0-9a-fA-F])/.exec(String(text))||[])[1]?.toLowerCase()||"";

/**
 * Builds the snapshot and the review report from a parsed export. Pure: the clock and the disk stay out of it.
 * @param {object} raw the parsed export
 * @param {{sha?:string|null}} [from] sha: the SHA-256 of the signed file, kept in the snapshot as its origin
 * @returns {{snapshot:object,report:{review:{id:string,reason:string,action:"held"|"listed"|"dropped"}[]}}}
 */
export function build(raw,{sha=null}={}){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("the export is not an object");
 if(raw.schema_version!==SCHEMA)throw Error("schema_version is not "+SCHEMA);
 if(!isDay(raw.as_of))throw Error("as_of is not a day, YYYY-MM-DD");
 if(!Array.isArray(raw.opportunities)||!Array.isArray(raw.signals))throw Error("opportunities and signals have to be arrays");
 const review=[],dropped={};
 const note=(id,reason,action)=>{review.push({id,reason,action});};
 const drop=(record,allowed)=>{for(const k of Object.keys(record))if(!allowed.includes(k)){const n=NAME.test(k)?k:"(other)";dropped[n]=(dropped[n]||0)+1;}};
 const empty=v=>v===null||v===undefined||v==="";
 // One reader for every text field. Anything doubtful empties the field and sends the record to review.
 const text=(v,field,flag)=>{
  if(empty(v))return null;
  if(typeof v!=="string"){flag("not_text:"+field);return null;}
  const t=tidy(v);
  if(!t)return null;
  for(const [why,re] of DOUBTFUL)if(re.test(t)){flag(why+":"+field);return null;}
  if(t.length>MAX[field]){flag("too_long:"+field);return null;}
  return t;
 };
 const day=(v,field,flag)=>empty(v)?null:isDay(v)?v:(flag("date_invalid:"+field),null);
 const ref=(v,field,flag)=>empty(v)?null:typeof v==="string"&&ID.test(v)?v:(flag("id_invalid:"+field),null);
 const list=(v,re,field,flag)=>{
  if(empty(v))return [];
  if(!Array.isArray(v)||v.some(x=>typeof x!=="string"||!re.test(x))){flag("list_invalid:"+field);return Array.isArray(v)?[...new Set(v.filter(x=>typeof x==="string"&&re.test(x)))]:[];}
  return [...new Set(v)];
 };
 const link=(v,flag)=>{
  if(empty(v))return null;
  const u=typeof v==="string"&&v.length<=500?safeLink(v.trim()):"";
  if(!u){flag("link_unsafe");return null;}
  return u;
 };
 const token=v=>typeof v==="string"&&TOKEN.test(v)?v:null;
 drop(raw,["schema_version","as_of","synthetic","opportunities","signals"]);

 const opportunities=[],byId=new Map();
 raw.opportunities.forEach((o,i)=>{
  const id=o&&typeof o==="object"&&typeof o.opportunity_id==="string"&&ID.test(o.opportunity_id)?o.opportunity_id:null;
  if(!id)return note("opportunities["+i+"]","id_invalid","dropped");
  if(byId.has(id)){byId.get(id).recommended_use="NEEDS_REVIEW";note(id,"duplicate_id","held");return note("opportunities["+i+"]","duplicate_id","dropped");}
  drop(o,[...OPPORTUNITY_FIELDS,"graduate_matching_profile"]);
  let held=false;const flag=reason=>{held=true;note(id,reason,"held");};
  const profile=o.graduate_matching_profile&&typeof o.graduate_matching_profile==="object"?o.graduate_matching_profile:{};
  const out={opportunity_id:id,title:text(o.title,"title",flag),atomic_task:text(o.atomic_task,"atomic_task",flag),recommended_use:token(o.recommended_use),
   last_verified:day(o.last_verified,"last_verified",flag),next_review:day(o.next_review,"next_review",flag),evidence_ids:list(o.evidence_ids,ID,"evidence_ids",flag),
   experience_tags:list(profile.experience_tags,TAG,"experience_tags",flag),disqualifying_conditions:list(profile.disqualifying_conditions,TAG,"disqualifying_conditions",flag)};
  const was=out.recommended_use,positive=USES.indexOf(was)>1;
  if(!USES.includes(was))flag("use_unknown");
  // The sheet and the export disagree about this record. Nobody picks a side here: it waits for a person.
  if(!empty(o.source_recommended_use)&&o.source_recommended_use!==o.recommended_use){
   const reason="source_use_differs:"+(token(o.source_recommended_use)||"?")+">"+(was||"?");
   if(positive)flag(reason);else note(id,reason,"listed");
  }
  if(o.status==="NEEDS_REVIEW"&&positive)flag("status_needs_review");
  const declared=Array.isArray(o.missing_fields)?o.missing_fields:[];
  for(const f of ["title","atomic_task","last_verified","next_review"])if(empty(o[f])&&!declared.includes(f))note(id,"missing_undeclared:"+f,"listed");
  for(const t of out.experience_tags)if(!KNOWN_TAGS.experience.includes(t))note(id,"experience_tag_unknown:"+t,"listed");
  for(const t of out.disqualifying_conditions)if(!KNOWN_TAGS.disqualifiers.includes(t))note(id,"disqualifier_unknown:"+t,"listed");
  if(held)out.recommended_use="NEEDS_REVIEW";
  byId.set(id,out);opportunities.push(out);
 });

 const kept=[],seen=new Map(),groups=new Map();
 // The group says which signals lean on one source. Its name is built from an organisation's name, so only a token leaves.
 const group=v=>{const k=typeof v==="string"?tidy(v).toLowerCase():"";if(!k)return null;if(!groups.has(k))groups.set(k,"g"+(groups.size+1));return groups.get(k);};
 raw.signals.forEach((s,i)=>{
  const id=s&&typeof s==="object"&&typeof s.signal_id==="string"&&ID.test(s.signal_id)?s.signal_id:null;
  if(!id)return note("signals["+i+"]","id_invalid","dropped");
  if(seen.has(id)){seen.get(id).held=true;note(id,"duplicate_id","held");return note("signals["+i+"]","duplicate_id","dropped");}
  drop(s,SIGNAL_FIELDS);
  const row={held:false,out:null},flag=reason=>{row.held=true;note(id,reason,"held");};
  const missing=list(s.missing_fields,NAME,"missing_fields",flag).filter(f=>SIGNAL_FIELDS.includes(f));
  const out=row.out={signal_id:id,opportunity_id:ref(s.opportunity_id,"opportunity_id",flag),evidence_id:ref(s.evidence_id,"evidence_id",flag),
   organization:text(s.organization,"organization",flag),task:text(s.task,"task",flag),observed_fact:text(s.observed_fact,"observed_fact",flag),
   source_url:link(s.source_url,flag),source_type:typeof s.source_type==="string"&&NAME.test(s.source_type)?s.source_type:null,
   published_at:day(s.published_at,"published_at",flag),checked_at:day(s.checked_at,"checked_at",flag),review_by:day(s.review_by,"review_by",flag),
   independence_group:group(s.independence_group),alternative_explanation:text(s.alternative_explanation,"alternative_explanation",flag),
   verification_question:text(s.verification_question,"verification_question",flag),recommended_use:token(s.recommended_use),missing_fields:missing};
  for(const f of REQUIRED){
   if(empty(s[f])&&!missing.includes(f))flag("missing_undeclared:"+f);
   if(!empty(s[f])&&missing.includes(f))flag("declared_missing_and_present:"+f);
  }
  const o=byId.get(out.opportunity_id);
  if(!o)flag("opportunity_missing");
  else{
   if(out.evidence_id&&!o.evidence_ids.includes(out.evidence_id))flag("evidence_not_listed");
   // The page checks the fit of a signal's own task by itself. Here the difference is only pointed out.
   if(out.task&&o.atomic_task&&out.task!==o.atomic_task)note(id,"task_differs_from_opportunity","listed");
  }
  // The contract puts the use on the opportunity. A signal that carries no use of its own takes its opportunity's,
  // and the report says so. A use the signal does carry is kept, and a value outside the list still holds it.
  if(empty(s.recommended_use)&&o){out.recommended_use=o.recommended_use;note(id,"use_from_opportunity","listed");}
  if(!USES.includes(out.recommended_use))flag("use_unknown");
  if(!SOURCE_TYPES.includes(out.source_type))flag("source_type_unknown");
  if(out.checked_at&&out.checked_at>raw.as_of)flag("checked_after_as_of");
  if(out.published_at&&out.checked_at&&out.published_at>out.checked_at)flag("published_after_checked");
  seen.set(id,row);kept.push(row);
 });
 const counts={full:0,question:0,bare:0},lapsed=[];
 const signals=kept.map(({held,out})=>{
  const o=byId.get(out.opportunity_id),mine=out.recommended_use,over=o?.recommended_use;
  // A date that had passed on the export's own day: the record can never be shown, so what it says stays behind.
  // A record against an organisation keeps its name, because it still holds that organisation back.
  const stale=(!!out.review_by&&out.review_by<=raw.as_of)||(!!o?.next_review&&o.next_review<=raw.as_of);
  if(stale)lapsed.push(out.signal_id);
  const level=held||!USES.includes(mine)||!USES.includes(over)||mine==="NEEDS_REVIEW"||over==="NEEDS_REVIEW"?"bare"
   :mine==="DO_NOT_RECOMMEND"||over==="DO_NOT_RECOMMEND"?"full":stale?"bare":mine==="DISCOVERY_ONLY"||over==="DISCOVERY_ONLY"?"question":"full";
  for(const f of LEFT[level])out[f]=null;
  counts[level]++;
  return held?{...out,review:true}:out;
 });

 const origin=typeof sha==="string"&&/^[0-9a-f]{64}$/.test(sha)?sha:null,synthetic=raw.synthetic===true;
 const snapshot={schema_version:SCHEMA,as_of:raw.as_of,synthetic,source_sha256:origin,opportunities,signals};
 const back=readSnapshot(snapshot);
 if(!back||back.opportunities.length!==opportunities.length||back.signals.length!==signals.length)throw Error("the snapshot does not read back as it was built");
 const report={schema_version:SCHEMA,as_of:raw.as_of,synthetic,source_sha256:origin,
  counts:{opportunities:opportunities.length,signals:signals.length,in_full:counts.full,question_only:counts.question,withheld:counts.bare},
  dropped_fields:Object.fromEntries(Object.entries(dropped).sort(([a],[b])=>a<b?-1:a>b?1:0)),lapsed_at_export:lapsed,review};
 return {snapshot,report};
}

/** The file the page imports. A value can never close a script or open a tag, even though it is a module and written as text. */
export const moduleText=snapshot=>"// Built by scripts/demand-import.mjs from a signed export. Build it again instead of editing it.\nexport default "
 +JSON.stringify(snapshot,null,1).replace(/[<>&\u2028\u2029]/g,c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0"))+";\n";

/** Reads the two files, checks the signature over the exact bytes and builds. Throws with a plain reason when it has to stop. */
export function load(jsonPath,signaturePath){
 const bytes=readFileSync(jsonPath);
 if(bytes.length>5e6)throw Error("the export is larger than 5 MB");
 const hash=sha256(bytes),want=signed(readFileSync(signaturePath,"utf8"));
 if(!want)throw Error("the signature file does not start with a SHA-256");
 if(hash!==want)throw Error("signature mismatch\n  the file:      "+hash+"\n  the signature: "+want);
 let raw;
 try{raw=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes).replace(/^\ufeff/,""));}catch(e){throw Error("the export is not UTF-8 JSON: "+e.message);}
 return {sha256:hash,...build(raw,{sha:hash})};
}

function main(argv){
 const opt=n=>argv.includes(n)?argv[argv.indexOf(n)+1]:null,json=opt("--json"),signature=opt("--sha256"),out=opt("--out"),strict=argv.includes("--strict");
 if(!json||!signature||!out){console.error("usage: node scripts/demand-import.mjs --json <export.json> --sha256 <export.json.sha256> --out <snapshot.js> [--strict] [--into-repo]");return 2;}
 const inside=relative(ROOT,resolve(out)),inRepo=!inside.startsWith("..")&&!isAbsolute(inside);
 if(inRepo&&!argv.includes("--into-repo")){console.error("demand-import: "+out+" is inside the repository. Evidence in the repository is the owner's decision: add --into-repo to write there.");return 2;}
 let built;
 try{built=load(json,signature);}catch(e){console.error("demand-import: "+e.message);return 2;}
 const {snapshot,report}=built,c=report.counts;
 console.log("demand-import: signature matches, sha256 "+built.sha256);
 console.log("demand-import: "+c.opportunities+" opportunities, "+c.signals+" signals: "+c.in_full+" in full, "+c.question_only+" question only, "+c.withheld+" withheld"+(snapshot.synthetic?" (synthetic test data)":""));
 if(report.lapsed_at_export.length)console.log("  lapsed on the export's own day: "+report.lapsed_at_export.join(", "));
 for(const r of report.review)console.log("  review  "+r.id+"  "+r.reason+"  ("+r.action+")");
 if(strict&&report.review.length){console.error("demand-import: --strict, and "+report.review.length+" item(s) wait for a person. The output was left as it was.");return 3;}
 writeFileSync(out,moduleText(snapshot));
 writeFileSync(out+".report.json",JSON.stringify(report,null,1)+"\n");
 console.log("demand-import: wrote "+out+" and "+out+".report.json");
 return 0;
}

if(process.argv[1]&&import.meta.url.toLowerCase()===pathToFileURL(resolve(process.argv[1])).href.toLowerCase())process.exitCode=main(process.argv.slice(2));
