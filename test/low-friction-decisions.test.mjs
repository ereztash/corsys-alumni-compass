import test from "node:test";import assert from "node:assert/strict";import vm from "node:vm";import {readFileSync} from "node:fs";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const src=app.slice(app.indexOf("// BEGIN low-friction decision pilot"),app.indexOf("// END low-friction decision pilot"));
const c=vm.createContext({buyerSpecified:j=>Boolean(j.buyer&&j.buyer!=="unknown"),UNSPECIFIED_BUYER:"unknown"});
vm.runInContext(src+";globalThis.f={easyGuideNext,easyApply}",c);const f=c.f;
test("minimal discovery requests only missing information; optional reflections deferred",()=>{
 const g={answers:{goal:"extra",role:"רכש",action:"בדקתי ספקים"},skipped:[]};
 assert.equal(f.easyGuideNext(g,true),"ai");assert.equal(f.easyGuideNext(g,false),"before");
 g.answers.ai="למדתי ChatGPT";assert.equal(f.easyGuideNext(g,true),null);
 g.skipped.push("before","after");assert.equal(f.easyGuideNext(g,false),null);
});
test("low-friction next action cannot promote demand or commercial readiness",()=>{
 for(const mode of ["explore","practice"]){const j={deliverable:"טיוטה",pain:"פער",buyer:"",demand:null,ability:null,confirmed:false};assert.equal(f.easyApply(j,mode),true);assert.equal(j.supportMode,mode);assert.equal(j.demand,null);assert.equal(j.ability,null);}
 const j={deliverable:"",pain:"פער",buyer:"קהל"};assert.equal(f.easyApply(j,"explore"),false);
 assert.equal(f.easyApply({...j,deliverable:"טיוטה",decisionReviewHold:true},"practice"),false);
 assert.equal(f.easyApply({...j,deliverable:"טיוטה",guidedProfile:{goal:"work"}},"explore"),false);
});
