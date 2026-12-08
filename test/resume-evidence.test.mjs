import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const c=vm.createContext({});
vm.runInContext(app.slice(app.indexOf("const VREL="),app.indexOf("const combineValue="))+app.slice(app.indexOf("const OUTCOMES="),app.indexOf("const selectedValue="))+";globalThis.f={deriveValue,deriveResumeValues,discoveryRoute}",c);
const f=c.f;
const en="EXPERIENCE\nHealthcare operations specialist\nLed implementation of an administrative workflow across departments.\nTrained staff on approved procedures.\nDelivered lectures for professional forums.\nDeveloped speakers for internal learning events.\nSKILLS\nExcellent communication.";
const he="ניסיון מקצועי\nהובלתי הטמעת תהליכים בין מחלקות בבית חולים.\nהדרכה ואימון צוותי מכירות.\nהעברתי הרצאות לרופאים.\nפיתחתי דוברים מקצועיים.\nכישורים\nיחסי אנוש טובים.";
test("bilingual resume action evidence gives distinct bounded hypotheses",()=>{
 for(const raw of [en,he]){
  const v=f.deriveResumeValues(raw);
  assert.equal(v.length,4);
  assert.equal(f.discoveryRoute(raw),"direct");
  assert.equal(new Set(v.map(x=>x.id)).size,4);
  for(const x of v){assert.ok(raw.includes(x.span));assert.deepEqual(Array.from(x.evidence),[x.span]);assert.ok(x.judgmentPrompt&&x.aiHypothesis&&x.firstTest);assert.equal(x.inference,"resume");}
 }
});
test("skills, aspiration, third-person and negated action are not resume evidence",()=>{
 for(const raw of ["SKILLS\nTraining sales teams. Coaching employees.","EDUCATION\nTrained staff. Delivered lectures.","EXPERIENCE\nNever led implementation of workflows. My manager trained staff.","EXPERIENCE\nWant to develop professional speakers. Will train staff.","EXPERIENCE\nLed not implementation of workflows.","EXPERIENCE\nMy colleague delivered lectures.","כישורים\nהדרכה ואימון צוותי מכירות.","ניסיון מקצועי\nלא הובלתי הטמעת תהליכים."])assert.equal(f.deriveResumeValues(raw).length,0,raw);
});
test("medical role title alone and patient finding alone do not generate clinical or targeting offers",()=>{
 assert.equal(f.deriveResumeValues("EXPERIENCE\nMedical representative. Finding untreated patients.").length,0);
});
test("different sector changes buyer context without inventing healthcare",()=>{
 const v=f.deriveResumeValues("EXPERIENCE\nOperations lead\nLed implementation of a retail workflow.\nTrained store staff.");
 assert.equal(v.length,2);
 assert.ok(v.every(x=>!x.buyer.includes("בריאות")));
});
