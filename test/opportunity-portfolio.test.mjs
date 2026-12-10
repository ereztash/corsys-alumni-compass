import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const slice=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+a.length));
const c=vm.createContext({});
vm.runInContext(slice("const G=","const M=")+slice("const VREL=","const valueSeed=")+slice("function ownershipConcern(","const discoveryRoute=")+slice("const AI_METHODS=","// Visual reveal only:")+slice("// Opt-in overview.","const valueSection=")+";globalThis.f={deriveValue,combineValue,rankCandidates,portfolioOptions,portfolioPrompt}",c);
const f=c.f,cases=[["S01","אני מנהלת רכש כבר שמונה שנים. השוויתי ספקים לפי איכות ועלות כדי לבחור ספק. למדתי ChatGPT.","choose"],["S02","אני עובדת בתפעול. בכל חודש בדקתי נתונים בין המערכת למחסן וגיליתי פערים במלאי. למדתי Make.","monitor"],["S03","אני מנהלת צוות שירות. בניתי דף תשובות חוזרות כדי שעובדים חדשים יוכלו לעבוד לבד. למדתי ChatGPT.","knowledge"],["S04","אני מורה. הייתי מכינה תרחישים לתרגול עם משוב לתלמידים לפני מבחן. למדתי Claude.","practice"],["S05","אני מעצבת מוצר. בדקתי היכן משתמשים נתקעים במסך וערכתי ניסויי שימוש. משתמשת ב-ChatGPT.",""],["S06","אני עורכת דין בתחום מסחרי ועוסקת בחוזים. אני מכירה ChatGPT ברמה בסיסית.",""],["S07","אני מנהל מסעדה. חישבתי כמויות לפי הזמנות כדי שלא יישאר חומר לזרוק. למדתי אוטומציה.","balance"],["S08","אני מנהלת פרויקטים. דאגתי שהמחלקות ידעו מי אחראי על כל משימה ומתי. למדתי Claude.","coordinate"],["S09","למדתי בקורס איך להכין מדריך שאלות לעובדים חדשים. עוד לא בניתי מדריך.","none"],["S10","המנהל שלי אסף תשובות והפך אותן למדריך לעובדים חדשים. אני צפיתי.","none"],["S11","נניח הכנתי דף אחד עם תשובות לעובדים חדשים.","none"],["S12","אני מנהלת חשבונות, משתמשת באקסל וב-ChatGPT. יש לי שירות קיים ורוצה כיוונים נוספים.",""]];
test("frozen synthetic discovery diagnostic: report coverage and hard negatives, never optimize for forced output",()=>{
 let found=0,negative=0;const report=[];
 for(const [id,raw,expected] of cases){
  const d=f.deriveValue(raw),valid=f.rankCandidates([...d,...f.combineValue(d)],raw).filter(v=>v.assessment.status!=="excluded");
  const opts=f.portfolioOptions(valid);
  if(expected==="none"){negative++;assert.equal(valid.length,0,id);assert.equal(opts.length,0,id);}else if(valid.length)found++;
  assert.ok(opts.length<=3);assert.equal(new Set(opts.map(o=>JSON.stringify([o.v.buyer,o.v.deliverable]))).size,opts.length);
  for(const o of opts){assert.ok(o.v.evidence.every(e=>raw.includes(e)),id);assert.ok(o.v.buyer&&o.v.deliverable);}
  report.push({id,direct:valid.map(x=>x.id),portfolio:opts.map(x=>({id:x.v.id,transfer:x.transfer,buyer:x.v.buyer,deliverable:x.v.deliverable}))});
 }
 assert.equal(negative,3);console.log("PORTFOLIO_BASELINE "+JSON.stringify({found,nonnegative:cases.length-negative,negative,report}));
});
test("research prompt is editable template and excludes raw source spans",()=>{
 const p=f.portfolioPrompt({deliverable:"דוגמה",buyer:"קונה",pain:"קושי",metric:"זמן",evidence:["PRIVATE_MARKER"],span:"PRIVATE_MARKER"});
 assert.match(p,/אל תמציאו/);assert.doesNotMatch(p,/PRIVATE_MARKER/);assert.match(f.portfolioPrompt(),/הניסיון המקצועי שלי/);
});