import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const c=vm.createContext({});
vm.runInContext(app.slice(app.indexOf("const VREL="),app.indexOf("const combineValue="))+app.slice(app.indexOf("const OUTCOMES="),app.indexOf("const selectedValue="))+";globalThis.f={deriveValue,deriveResumeValues,discoveryRoute,unresolvedResumeAction}",c);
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
test("role titles do not generate offers; explicit unmet-care report yields process-only hypothesis",()=>{
 assert.equal(f.deriveResumeValues("EXPERIENCE\nMedical representative.").length,0);
 const v=f.deriveResumeValues("EXPERIENCE\nMedical representative. Finding untreated patients.");
 assert.equal(v.length,1);assert.equal(v[0].id,"monitor");assert.match(v[0].aiHypothesis,/ללא זיהוי אנשים/);assert.match(v[0].lexicalBoundary,/אין להסיק סמכות קלינית/);
});
test("different sector changes buyer context without inventing healthcare",()=>{
 const v=f.deriveResumeValues("EXPERIENCE\nOperations lead\nLed implementation of a retail workflow.\nTrained store staff.");
 assert.equal(v.length,2);
 assert.ok(v.every(x=>!x.buyer.includes("בריאות")));
});

test("new distinctions transfer beyond health with exact source grounding",()=>{
 for(const raw of ["EXPERIENCE\nIdentified unserved customers in regional stores.\nEstablished service centers for repairs.","ניסיון מקצועי\nזיהיתי פערי שירות בשכונות.\nהקמתי מרכזי שירות לתושבים."]){
  const v=f.deriveResumeValues(raw);assert.equal(v.length,2);assert.deepEqual(Array.from(v,x=>x.id),["monitor","choose"]);assert.ok(v.every(x=>raw.includes(x.span)&&!x.buyer.includes("בריאות")));
  assert.notEqual(v[0].deliverable,v[1].deliverable);assert.notEqual(v[0].judgmentPrompt,v[1].judgmentPrompt);
 }
});
test("fragments outside experience and unsupported actions do not invent a direction",()=>{
 for(const raw of ["SKILLS\nFinding untreated patients.\nEstablish rare disease centers.","EXPERIENCE\nNever identified untreated patients.\nMy manager established service centers.","OBJECTIVE\nIdentify service gaps. Establish service centers."])assert.equal(f.deriveResumeValues(raw).length,0);
 const raw="EXPERIENCE\nManaged territory sales and negotiated distribution agreements.";
 const v=f.deriveResumeValues(raw);assert.equal(v.length,0);assert.equal(f.unresolvedResumeAction(raw,v),"Managed territory sales and negotiated distribution agreements.");
});
test("implementation report asks about competing stages instead of attributing them",()=>{
 const v=f.deriveResumeValues("EXPERIENCE\nLed implementation of a new workflow.");
 assert.equal(v.length,1);assert.match(v[0].lexicon,/Adoption/);assert.match(v[0].judgmentPrompt,/לשמר אותו לאורך זמן/);assert.match(v[0].lexicalBoundary,/אינם הוכחה/);
});
