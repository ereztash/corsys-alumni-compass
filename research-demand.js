// Deterministic use of reviewed public demand research. The private research never reaches the browser.
import snapshot from './research-public/demand-snapshot.js';
const showable=new Set(['DISCOVERY_ONLY','SHOW_AS_HYPOTHESIS','SHOW_WITH_EVIDENCE']);
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jerusalem'}).format(new Date());
export const researchDemandEnabled=search=>{const q=new URLSearchParams(search);return q.get('demand')==='1'&&q.get('researchDemand')==='1';};
const normalize=s=>String(s??'').normalize('NFKC').toLocaleLowerCase('he').replace(/[\u0591-\u05bd\u05bf-\u05c7]/g,'');
const safeLink=s=>{try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
const matches=(text,groups)=>Array.isArray(groups)&&groups.length>=2&&groups.every(g=>Array.isArray(g)&&g.length&&g.some(w=>typeof w==='string'&&w.length>=3&&text.includes(normalize(w))));
export function researchFor(texts,{day=today(),data=snapshot}={}){
 if(data?.schema_version!=='compass-public-demand-v1'||!validDate(data.as_of)||!validDate(day)||day<data.as_of||!Array.isArray(data.rows))return [];
 const terms=(Array.isArray(texts)?texts:[texts]).filter(t=>typeof t==='string'&&t.trim()).map(normalize);
 const rows=data.rows.filter(r=>r&&showable.has(r.level)&&validDate(r.checked_at)&&validDate(r.review_by)&&r.checked_at<=data.as_of&&day<r.review_by&&safeLink(r.source_url)&&[r.task_label,r.observation,r.counter_evidence,r.question,r.query,r.task_key].every(x=>typeof x==='string'&&x.trim())&&terms.some(t=>matches(t,r.match_groups)));
 // A vague or ambiguous capability does not select a task. A single public signal is never a buyer recommendation.
 if(new Set(rows.map(r=>r.task_key)).size!==1)return [];
 return rows.sort((a,b)=>b.checked_at.localeCompare(a.checked_at)).slice(0,2);
}
const date=d=>d?.split('-').reverse().join('.');
export function renderResearchDemand(parent,texts,{search=typeof location==='undefined'?'':location.search,day=today(),data=snapshot}={}){
 if(!researchDemandEnabled(search)||parent.querySelector('.research-demand'))return false;
 const rows=researchFor(texts,{day,data});if(!rows.length)return false;
 const add=(tag,text,host,css='')=>{const e=document.createElement(tag);e.className=css;e.textContent=text;host.append(e);return e;};
 const link=(host,label,url)=>{const a=add('a',label,host);a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';};
 const card=add('section','',parent,'research-demand clarity-secondary');
 add('strong','כיוון לבירור מתוך ראיות ציבוריות',card);
 add('p',rows[0].task_label,card);
 add('p',rows[0].question,card);
 add('p','האות מצדיק בירור בלבד. עדיין אין כאן קונה מזוהה שמעוניין בפתרון או הצדקה להצעת מחיר.',card,'small');
 const detail=add('details','',card);add('summary','למה לבדוק את הכיוון ומה יכול להפריך אותו?',detail);
 for(const row of rows){
  add('p',row.observation,detail);
  add('p',row.counter_evidence,detail);
  add('p',`נבדק ${date(row.checked_at)} · רענון נדרש עד ${date(row.review_by)}`,detail,'small');
  link(add('p','',detail),'בדיקת המקור הציבורי',row.source_url);
 }
 link(add('p','',detail),'חיפוש ספקים ותהליכים דומים לפי המשימה','https://www.google.com/search?q='+encodeURIComponent(rows[0].query));
 return true;
}
