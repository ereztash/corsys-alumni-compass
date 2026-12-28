import test from "node:test";import assert from "node:assert/strict";import vm from "node:vm";import {readFileSync} from "node:fs";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const ctx=vm.createContext({});
vm.runInContext(app.slice(app.indexOf("const journeyState="),app.indexOf("function groupVisualMap("))+";globalThis.f={journeyState,nextGap,commercialReady,journeyOutput,UNSPECIFIED_BUYER}",ctx);
const f=ctx.f;const j=(extra={})=>Object.assign(f.journeyState({origin:"existing",buyer:"מנהלי שירות",deliverable:"מדריך",pain:"שאלות"}),{confirmed:true,supportMode:"grounded",supportEvidence:"הכנתי מדריך עבודה."},extra);
test("adaptive gate asks access before demand and skips irrelevant questions",()=>{
 assert.equal(f.nextGap(j()),"access");
 for(const access of ["none","intro"]) {let x=j({access});assert.equal(f.nextGap(x),"ready");assert.equal(f.commercialReady(x),false);}
 assert.equal(f.nextGap(j({buyer:f.UNSPECIFIED_BUYER})),"ready");
 assert.equal(f.nextGap(j({access:"direct"})),"demand");
 for(const demand of ["unknown","known"])assert.equal(f.nextGap(j({access:"direct",demand})),"ready");
 for(const demand of ["asked","paid"]){assert.equal(f.nextGap(j({access:"direct",demand})),"ability");assert.equal(f.nextGap(j({access:"direct",demand,ability:"tested"})),"ready")}
});
test("every adaptive route is conservative with missing information",()=>{for(const access of [null,"direct","intro","none"])for(const demand of [null,"unknown","known","asked","paid"])for(const ability of [null,"learned","untested","tested"]){let x=j({access,demand,ability});assert.equal(f.commercialReady(x),access==="direct"&&["asked","paid"].includes(demand)&&ability==="tested");if(f.nextGap(x)==="ready"&&!f.commercialReady(x))assert.notEqual(f.journeyOutput(x).mode,"pilot")}});
test("candidate filter, explicit AI capability and uncertainty are independently tested",()=>{
 const x=vm.createContext({});
 // Use the actual catalog and actual extraction function, without executing the DOM.
 const ai=app.match(/A=\[\["text"[\s\S]*?\]\],O=/)[0].slice(0,-3);
 const extract=app.slice(app.indexOf("function extract("),app.indexOf("const ranks="));
 const policy=app.slice(app.indexOf("const AI_METHODS="),app.indexOf("const valueSection="));
 vm.runInContext("const "+ai+";const P={};"+extract+policy+";globalThis.f={rankCandidates,assessCandidate}",x);
 const span="אספתי תשובות והכנתי מדריך.";const v={id:"knowledge",evidence:[span],deliverable:"מדריך",buyer:"מנהל",pain:"חפיפה",type:"single",context:"שירות"};
 const a=x.f.assessCandidate(v,span+" למדתי ChatGPT.");const b=x.f.assessCandidate(v,span+" למדתי n8n.");const unknown=x.f.assessCandidate(v,span+" לא למדתי ChatGPT.");
 assert.equal(a.variants[0].id,"text");assert.equal(b.variants[0].id,"auto");assert.notEqual(a.variants[0].plan,b.variants[0].plan);assert.equal(unknown.variants.length,0);assert.equal(unknown.status,"clarify");
 assert.equal(x.f.assessCandidate({...v,evidence:["לא בתיאור"]},span).status,"excluded");
 assert.equal(x.f.rankCandidates([{...v,evidence:["לא בתיאור"]},v],span)[0].assessment.status,"clarify");
});
test("model directions keep a stated AI capability visible without inventing a method",()=>{
 const x=vm.createContext({});
 const ai=app.match(/A=\[\["text"[\s\S]*?\]\],O=/)[0].slice(0,-3);
 const extract=app.slice(app.indexOf("function extract("),app.indexOf("const ranks="));
 const policy=app.slice(app.indexOf("const AI_METHODS="),app.indexOf("const valueSection="));
 vm.runInContext("const "+ai+";const P={};"+extract+policy+";globalThis.f={assessCandidate}",x);
 const span="בניתי לוח משמרות לצוות.";const v={id:"m1",evidence:[span],deliverable:"לוח",buyer:"מנהלת",pain:"חוסרים",type:"single"};
 const used=x.f.assessCandidate(v,span+" השתמשתי ב-Claude כדי לנסח הודעות.");
 assert.equal(used.status,"clarify");assert.equal(used.variants.length,0);assert.match(used.reason,/ציינתם שימוש ב-AI/);assert.doesNotMatch(used.reason,/טרם זוהה/);
 for(const raw of [span,span+" לא למדתי ChatGPT."]){const r=x.f.assessCandidate(v,raw);assert.equal(r.status,"clarify");assert.match(r.reason,/אפשר לבחור איך לשלב כלי AI/);assert.doesNotMatch(r.reason,/ציינתם שימוש/)}
});
