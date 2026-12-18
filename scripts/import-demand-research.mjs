// Compile the reviewed public subset of a private research export. Run offline; never copy the input into the repo.
import {readFileSync,writeFileSync,renameSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
const SCHEMA='compass-demand-v1';
const LEVELS=['DO_NOT_RECOMMEND','NEEDS_REVIEW','DISCOVERY_ONLY','SHOW_AS_HYPOTHESIS','SHOW_WITH_EVIDENCE'];
const STATUSES=['REJECTED','NEEDS_REVIEW','DISCOVERY','CONDITIONAL','GO'];
const TYPES=new Set(['primary_rfp','public_award','job','website','index','primary_document','public_register','review','vendor_case','survey','other']);
const allowedSourceTypes=new Set(['primary_rfp','public_award','primary_document','public_register','job','website']);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const id=s=>typeof s==='string'&&/^[A-Za-z0-9_.:-]{1,120}$/.test(s);
const nonempty=s=>typeof s==='string'&&s.trim().length>0&&s.length<=4000;
const need=(v,msg)=>{if(!v)throw new Error(msg);};
const lower=(a,b)=>LEVELS[Math.min(LEVELS.indexOf(a),LEVELS.indexOf(b))];
function levelFor(o){
 if(o.status==='REJECTED')return 'DO_NOT_RECOMMEND';
 if(o.status==='NEEDS_REVIEW')return 'NEEDS_REVIEW';
 if(o.status==='DISCOVERY')return lower(o.recommended_use,'DISCOVERY_ONLY');
 return o.recommended_use;
}
function publicUrl(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.hash&&u.href===s;}catch{return false;}}
// Review binds the exact factual content; a later check can renew dates only while facts remain unchanged.
export function opportunityFingerprint(o){return sha(JSON.stringify([o.opportunity_id,o.atomic_task,o.industry??null]));}
export function signalFingerprint(s){return sha(JSON.stringify([s.signal_id,s.opportunity_id,s.evidence_id,s.organization,s.task,s.observed_fact,s.source_url,s.source_type,s.published_at??null,s.independence_group,s.alternative_explanation,s.verification_question]));}
export function compileResearch(bytes,checksum,policy,{day}={}){
 const sourceSha=String(checksum).trim().split(/\s+/)[0];
 need(/^[0-9a-f]{64}$/.test(sourceSha)&&sourceSha===sha(bytes),'Research checksum mismatch');
 const data=JSON.parse(bytes.toString('utf8'));
 need(data?.schema_version===SCHEMA&&validDate(data.as_of)&&Array.isArray(data.opportunities)&&Array.isArray(data.signals),'Invalid research envelope');
 day??=data.as_of;need(validDate(day)&&data.as_of<=day,'Invalid review date / future snapshot');
 need(policy?.schema_version==='public-demand-policy-v1'&&Array.isArray(policy.entries),'Invalid public review policy');
 const opportunities=new Map(), signals=new Set(), approved=new Map(), rejected={blocked:0,expired:0,unapproved:0};
 for(const o of data.opportunities){
  need(id(o.opportunity_id)&&!opportunities.has(o.opportunity_id),'Duplicate or invalid opportunity ID');
  need(STATUSES.includes(o.status)&&LEVELS.includes(o.recommended_use),'Unrecognized opportunity gate');
  need(validDate(o.last_verified)&&validDate(o.next_review)&&o.last_verified<=data.as_of&&o.last_verified<o.next_review,'Invalid opportunity dates');
  need(Array.isArray(o.evidence_ids)&&o.evidence_ids.every(id)&&new Set(o.evidence_ids).size===o.evidence_ids.length,'Invalid opportunity evidence references');
  opportunities.set(o.opportunity_id,o);
 }
 const policies=new Map();
 for(const p of policy.entries){
  need(id(p.signal_id)&&!policies.has(p.signal_id)&&/^[0-9a-f]{64}$/.test(p.fingerprint)&&/^[0-9a-f]{64}$/.test(p.opportunity_fingerprint),'Invalid or duplicate public review entry');
  need(id(p.task_key)&&nonempty(p.task_label)&&Array.isArray(p.match_groups)&&p.match_groups.length>=2&&p.match_groups.every(g=>Array.isArray(g)&&g.length&&g.every(t=>nonempty(t)&&t.length>=3)),'Invalid atomic task matching policy');
  need([p.public_observation,p.public_counter_evidence,p.public_question,p.public_query].every(nonempty)&&publicUrl(p.source_url),'Invalid reviewed public copy');
  policies.set(p.signal_id,p);
 }
 for(const s of data.signals){
  need(id(s.signal_id)&&!signals.has(s.signal_id),'Duplicate or invalid signal ID');signals.add(s.signal_id);
  const o=opportunities.get(s.opportunity_id);
  need(o&&id(s.evidence_id)&&o.evidence_ids.includes(s.evidence_id),'Broken opportunity/evidence link');
  const use=s.recommended_use??o.recommended_use;
  need(LEVELS.includes(use)&&TYPES.has(s.source_type),'Unknown signal gate or source type');
  const level=lower(use,levelFor(o));
  if(LEVELS.indexOf(level)<2){rejected.blocked++;continue;}
  // Missing fields on eligible rows never become positive evidence.
  if(!validDate(s.checked_at)||!validDate(s.review_by)||s.checked_at>data.as_of||s.checked_at>=s.review_by||
     (s.published_at!=null&&(!validDate(s.published_at)||s.published_at>s.checked_at))){rejected.blocked++;continue;}
  const until=[o.next_review,s.review_by].sort()[0];
  if(day>=until){rejected.expired++;continue;}
  if(!nonempty(o.atomic_task)||!nonempty(s.task)||!nonempty(s.observed_fact)||!nonempty(s.alternative_explanation)||!nonempty(s.verification_question)||!id(s.independence_group)||!allowedSourceTypes.has(s.source_type)||!publicUrl(s.source_url)){rejected.blocked++;continue;}
  const p=policies.get(s.signal_id);
  if(!p||p.source_url!==s.source_url||p.fingerprint!==signalFingerprint(s)||p.opportunity_fingerprint!==opportunityFingerprint(o)){rejected.unapproved++;continue;}
  // All display text comes from the reviewed public policy. No raw buyer names, contact details, private notes, or historical references.
  const row={signal_id:s.signal_id,opportunity_id:s.opportunity_id,evidence_id:s.evidence_id,task_key:p.task_key,task_label:p.task_label,match_groups:p.match_groups,level,source_url:p.source_url,source_type:s.source_type,published_at:s.published_at??null,checked_at:s.checked_at,review_by:until,independence_group:s.independence_group,observation:p.public_observation,counter_evidence:p.public_counter_evidence,question:p.public_question,query:p.public_query};
  const key=[row.opportunity_id,row.source_url,row.independence_group].join('|');
  if(approved.has(key))continue;approved.set(key,row);
 }
 const rows=[...approved.values()];
 for(const row of rows){
  // A stronger label requires genuinely distinct sources bound to the SAME task/opportunity.
  const peers=rows.filter(r=>r.opportunity_id===row.opportunity_id&&r.task_key===row.task_key&&r.level==='SHOW_WITH_EVIDENCE');
  if(row.level==='SHOW_WITH_EVIDENCE'&&(new Set(peers.map(r=>r.independence_group)).size<2||new Set(peers.map(r=>new URL(r.source_url).hostname)).size<2))row.level='SHOW_AS_HYPOTHESIS';
 }
 return {schema_version:'compass-public-demand-v1',as_of:data.as_of,source_sha256:sourceSha,rows,summary:{source_opportunities:opportunities.size,source_signals:signals.size,eligible:rows.length,...rejected}};
}
const here=fileURLToPath(new URL('../',import.meta.url));
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [input,checksum,day]=process.argv.slice(2);need(input&&checksum&&day,'Usage: node scripts/import-demand-research.mjs PRIVATE_EXPORT PRIVATE_SHA256 YYYY-MM-DD');
 const policy=JSON.parse(readFileSync(here+'research-public/review-policy.json','utf8'));
 const result=compileResearch(readFileSync(input),readFileSync(checksum,'utf8'),policy,{day});
 const out=here+'research-public/demand-snapshot.js';
 writeFileSync(out+'.tmp','// Generated public subset. Do not edit; see scripts/import-demand-research.mjs.\nexport default '+JSON.stringify(result,null,2)+';\n');renameSync(out+'.tmp',out);
 console.log(JSON.stringify(result.summary));
}
