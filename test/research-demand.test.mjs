import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {compileResearch,signalFingerprint,opportunityFingerprint} from '../scripts/import-demand-research.mjs';
import {researchFor,researchDemandEnabled,renderResearchDemand} from '../research-demand.js';
import {pilotSearch} from '../pilot-link.js';
import snapshot from '../research-public/demand-snapshot.js';
const DAY='2026-12-18', MATCH='בדיקת בקרת איכות של מסמכים סרוקים';
const example=()=>({schema_version:'compass-demand-v1',as_of:DAY,opportunities:[{opportunity_id:'OP-A',atomic_task:'synthetic task',industry:'example',status:'DISCOVERY',recommended_use:'DISCOVERY_ONLY',last_verified:DAY,next_review:'2026-12-25',evidence_ids:['EV-A','historical-only']}],signals:[{signal_id:'SIG-A',opportunity_id:'OP-A',evidence_id:'EV-A',organization:'PRIVATE ORGANIZATION',task:'example task',observed_fact:'private observation',source_url:'https://example.org/process',source_type:'primary_rfp',published_at:'2026-12-01',checked_at:DAY,review_by:'2026-12-25',independence_group:'issuer-A',alternative_explanation:'PRIVATE alternative',verification_question:'PRIVATE question'}]});
const approval=d=>({schema_version:'public-demand-policy-v1',entries:[{signal_id:d.signals[0].signal_id,fingerprint:signalFingerprint(d.signals[0]),opportunity_fingerprint:opportunityFingerprint(d.opportunities[0]),task_key:'archive-index-quality',task_label:'בדיקת איכות סריקות',match_groups:[['סריק','סרוק'],['בדיקת','איכות']],source_url:d.signals[0].source_url,public_observation:'Reviewed public observation',public_counter_evidence:'Reviewed alternative',public_question:'Reviewed question',public_query:'Reviewed query'}]});
const compile=(d,p=approval(d),day=DAY)=>{const bytes=Buffer.from(JSON.stringify(d));return compileResearch(bytes,createHash('sha256').update(bytes).digest('hex'),p,{day});};
test('verified canonical public snapshot is usable only for matched task, with one discovery signal',()=>{
 assert.equal(snapshot.source_sha256.length,64);assert.equal(snapshot.summary.source_opportunities,7);assert.equal(snapshot.summary.source_signals,1);
 assert.equal(snapshot.rows.length,1);const row=researchFor([MATCH],{day:DAY})[0];
 assert.equal(row.level,'DISCOVERY_ONLY');assert.equal(row.source_url,'https://mr.gov.il/ilgstorefront/he/p/4000625099');assert.match(row.question,/מפתוח/);
 assert.equal(researchFor(['בניתי אתר','דוח שבועי','אוטומציה','סריקה','בקרת איכות'],{day:DAY}).length,0);
 assert.equal(researchFor([MATCH],{day:'2026-12-17'}).length,0);assert.equal(researchFor([MATCH],{day:'2026-12-25'}).length,0);
});
test('compiler verifies SHA and links; historical evidence references without signals are allowed',()=>{
 const d=example();const out=compile(d);assert.equal(out.rows.length,1);assert.ok(!JSON.stringify(out).includes('PRIVATE'));
 assert.throws(()=>compileResearch(Buffer.from(JSON.stringify(d)),'0'.repeat(64),approval(d),{day:DAY}),/checksum/);
 d.signals[0].evidence_id='not-linked';assert.throws(()=>compile(d),/link/);
});
test('blocked, expired, missing and unapproved research never shows',()=>{
 for(const status of ['NEEDS_REVIEW','REJECTED']){const d=example();d.opportunities[0].status=status;assert.equal(compile(d).rows.length,0);}
 const d=example();const p=approval(d);assert.equal(compile(d,p,'2026-12-25').rows.length,0);
 assert.equal(compile(d,{...p,entries:[]}).rows.length,0);
 d.signals[0].observed_fact='changed claim';assert.equal(compile(d,p).rows.length,0);
 d.signals[0].checked_at=null;assert.equal(compile(d).rows.length,0);
});
test('unknown gates and duplicate IDs fail closed; one qualified source cannot promote a discovery',()=>{
 const d=example();d.opportunities[0].recommended_use='UNKNOWN';assert.throws(()=>compile(d),/gate/);
 d.opportunities[0].recommended_use='SHOW_WITH_EVIDENCE';d.opportunities[0].status='GO';assert.equal(compile(d).rows[0].level,'SHOW_AS_HYPOTHESIS');
 d.signals.push({...d.signals[0]});assert.throws(()=>compile(d),/Duplicate/);
});
test('changed atomic task requires a fresh review; unsupported source and invalid dates do not enter',()=>{
 const d=example(),p=approval(d);d.opportunities[0].atomic_task='different task';assert.equal(compile(d,p).rows.length,0);
 d.signals[0].source_type='index';assert.equal(compile(d).rows.length,0);
 d.opportunities[0].next_review='2026-02-30';assert.throws(()=>compile(d),/dates/);
});
test('the research flag is pilot-only by default with explicit opt-out and no data transmission',()=>{
 assert.equal(researchDemandEnabled(''),false);assert.equal(researchDemandEnabled('?demand=1'),false);
 assert.equal(researchDemandEnabled(pilotSearch('?pilot=1')),true);assert.equal(researchDemandEnabled(pilotSearch('?pilot=1&researchDemand=0')),false);
 const source=readFileSync(new URL('../research-demand.js',import.meta.url),'utf8');assert.doesNotMatch(source,/\bfetch\s*\(|localStorage|innerHTML/);
});
test('browser-facing runtime abstains on ambiguous or invalid rows and never renders without both flags',()=>{
 const row=snapshot.rows[0];assert.deepEqual(researchFor([MATCH],{day:DAY,data:{...snapshot,rows:[row,{...row,task_key:'different'}]}}),[]);
 assert.deepEqual(researchFor([MATCH],{day:DAY,data:{...snapshot,rows:[{...row,source_url:'javascript:alert(1)'}]}}),[]);
 assert.equal(renderResearchDemand(null,[MATCH],{search:'?demand=1',day:DAY}),false);
});
