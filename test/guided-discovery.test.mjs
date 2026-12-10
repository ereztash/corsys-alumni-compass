import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const src=app.slice(app.indexOf("// BEGIN guided discovery:"),app.indexOf("// END guided discovery"));
const c=vm.createContext({});
vm.runInContext(src+";globalThis.f={guideState,guideNext,guideSet,guideCase,guideHasCase,guideCommercial,guideSummaryRows,guideExternalText,guideExperimentText}",c);
const f=c.f;
test("guided answers drive the next missing question; no arbitrary prefill",()=>{
 const g=f.guideState({goal:"extra",before:"לפני",action:"עשיתי",after:"תוצאה"});
 assert.equal(f.guideNext(g),"role");f.guideSet(g,"role","");assert.equal(f.guideNext(g),"ai");
 f.guideSet(g,"ai","למדתי ChatGPT");assert.equal(f.guideNext(g),"judgment");
 assert.equal(f.guideHasCase(g),true);assert.equal(f.guideCase(g).ai,"למדתי ChatGPT");
 assert.equal(f.guideCase(g).buyer,"");assert.equal(f.guideCase(g).own,"");
});
test("skipped and revised answers remain distinct; no stale evidence",()=>{
 const g=f.guideState({goal:"extra",before:"מצב",action:"פעולה",after:"לא מדדתי"});
 f.guideSet(g,"action","");assert.equal(f.guideHasCase(g),false);assert.equal(f.guideCase(g).action,"");
 f.guideSet(g,"action","פעולה מתוקנת");assert.equal(f.guideHasCase(g),true);assert.ok(!g.skipped.includes("action"));
 assert.equal(f.guideSet(g,"goal","made-up"),false);assert.equal(g.answers.goal,"extra");
});
test("noncommercial goals stay noncommercial and practice is separate",()=>{
 for(const goal of ["work","practice"]){const g=f.guideState({goal});assert.equal(f.guideCommercial(g),false);assert.match(f.guideExternalText(g),/אל תציעו מכירה/);}
 assert.match(f.guideExperimentText({goal:"practice"}),/אין צורך לפנות ללקוח/);
});
test("profile uses only user reports; missing outcome or AI remains missing",()=>{
 const g=f.guideState({role:"טכנאית",action:"בדקתי חיישן",constraints:"בלי שבת"});
 const d=f.guideCase(g);assert.equal(d.after,"");assert.equal(d.ai,"");assert.equal(d.constraints,"בלי שבת");
 assert.equal(f.guideHasCase(g),false);assert.match(f.guideExternalText(g),/בלי שבת/);
 assert.doesNotMatch(f.guideExternalText(g),/ניסיון מוכח/);
});

test("skip action suppresses irrelevant follow-ups; later correction restores them",()=>{
 const g=f.guideState({goal:"extra",role:"תפעול",before:"מצב"});
 f.guideSet(g,"action","");assert.equal(f.guideNext(g),"ai");f.guideSet(g,"ai","");assert.equal(f.guideNext(g),"constraints");
 f.guideSet(g,"action","אספתי תשובות");assert.equal(f.guideNext(g),"after");assert.equal(f.guideHasCase(g),true);assert.equal(f.guideCase(g).after,"");
});

test("guided gate uses real action context, not title or an invented outcome",()=>{
 const slice=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+a.length));
 const cc=vm.createContext({});vm.runInContext(slice("const G=","const M=")+slice("const VREL=","const valueSeed=")+slice("function ownershipConcern(","const discoveryRoute=")+slice("const AI_METHODS=","// Visual reveal only:")+src+";globalThis.f={guideEvidenceEligible,deriveCaseValues}",cc);
 const d={guided:true,role:"מוקד שירות",before:"עובדים חדשים היו שואלים שוב ושוב אותן שאלות.",action:"אספתי תשובות.",after:"נוצר מדריך לעובדים."};
 assert.equal(cc.f.guideEvidenceEligible(d),true);assert.ok(cc.f.deriveCaseValues(d).length>0);
 assert.equal(cc.f.guideEvidenceEligible({...d,after:"בסוף הבנתי שלא אני אספתי אותם."}),false);
 assert.equal(cc.f.guideEvidenceEligible({...d,action:"המנהל שלי כתב לי: אספתי תשובות."}),false);
 assert.equal(cc.f.guideEvidenceEligible({...d,after:""}),true);
 assert.equal(cc.f.guideEvidenceEligible({...d,action:"למדתי בקורס איך להכין מדריך"}),false);
});
