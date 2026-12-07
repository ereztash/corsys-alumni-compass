import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const c=vm.createContext({});
vm.runInContext(app.slice(app.indexOf("const VREL="),app.indexOf("const modelFor="))+app.slice(app.indexOf("function ownershipConcern("),app.indexOf("const discoveryRoute="))+";globalThis.f={deriveValueRules,deriveCaseValues,caseEvidenceText}",c);
const f=c.f;
const cases=[
 ["knowledge",{before:"עובדים חדשים היו שואלים שוב ושוב אותן שאלות.",action:"אספתי תשובות.",after:"נוצר מדריך לעובדים."}],
 ["monitor",{before:"היו פערים בין דוחות.",action:"השוויתי את המספרים.",after:"החריגים סומנו לבדיקה."}],
 ["choose",{before:"לקוח התלבט בין אפשרויות.",action:"שאלתי מה חשוב לו.",after:"הוא הצליח לבחור."}],
 ["balance",{before:"נשארה סחורה לזרוק.",action:"התאמתי את הכמות.",after:"היו פחות עודפים."}]
];
test("context distributed across a reported episode recovers missed candidates without inventing evidence",()=>{
 let baseline=0,updated=0;
 for(const [id,d] of cases){
  baseline+=Number(f.deriveValueRules(d.action).some(x=>x.id===id));
  const found=f.deriveCaseValues(d).find(x=>x.id===id);
  assert.ok(found,id);updated++;
  assert.equal(found.span,d.action);
  for(const e of found.evidence)assert.ok(f.caseEvidenceText(d).includes(e),e);
 }
 assert.ok(updated>baseline);console.log("structured synthetic cases: "+baseline+"/"+cases.length+" -> "+updated+"/"+cases.length);
});
test("structured context never supplies agency missing from action",()=>{
 for(const action of ["לא אספתי תשובות.","המנהל שלי אסף תשובות.","אם אספתי תשובות.","הייתי רוצה לאסוף תשובות.","למדתי בקורס איך לאסוף תשובות.","הם אספו תשובות.","","רק צפיתי איך הכינו מדריך."]){
  const d={...cases[0][1],action};
  assert.equal(f.deriveCaseValues(d).length,0,action);
 }
});
test("existing directly grounded case is preserved",()=>{
 const d={before:"עובדים חדשים שאלו שאלות.",action:"אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים.",after:"אין לי מדידה."};
 assert.ok(f.deriveCaseValues(d).some(x=>x.id==="knowledge"));
});
