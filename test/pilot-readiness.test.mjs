import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import vm from "node:vm";import {PILOT_CASES,pilotInput} from "../pilot-cases.js";
const a=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const slice=(x,y)=>a.slice(a.indexOf(x),a.indexOf(y,a.indexOf(x)+x.length));
const c=vm.createContext({PILOT_CASES});vm.runInContext(slice("const G=","const M=")+slice("const VREL=","const valueSeed=")+slice("function ownershipConcern(","const discoveryRoute=")+slice("const AI_METHODS=","// Visual reveal only:")+slice("// Opt-in overview.","const valueSection=")+slice("// BEGIN bounded readiness preview:","// END bounded readiness preview")+slice("// BEGIN product calibration:","// END product calibration")+slice("// BEGIN low-friction decision pilot.","// END low-friction decision pilot")+slice("// BEGIN guided discovery:","// END guided discovery")+";globalThis.f={pilotLocal,pilotSteps}",c);
test("frozen synthetic fixture set records the actual local coverage without claiming quality",t=>{
 const out=PILOT_CASES.map(x=>({id:x.id,expected:x.expected,...c.f.pilotLocal(x)}));
 assert.equal(out.length,10);assert.equal(out.filter(x=>x.expected==="commercial"&&x.valid.length).length,2);
 assert.equal(out.filter(x=>x.expected==="abstain"&&x.valid.length).length,0);
 assert.ok(out.find(x=>x.id==="teacher").valid.length);
 for(const x of out)t.diagnostic(x.id+" | eligible="+x.safe+" | directions="+x.valid.length);
});
test("walkthrough reaches actual local feedback, does not invent a candidate in unmatched cases",()=>{
 const p=id=>PILOT_CASES.find(x=>x.id===id);
 assert.ok(c.f.pilotSteps(p("service"),true).some(x=>x[0]==="feedback"));
 assert.ok(c.f.pilotSteps(p("service")).some(x=>x[0]==="practice"));
 for(const id of ["teacher","cooling","course","quote","repair"])assert.ok(!c.f.pilotSteps(p(id)).some(x=>x[0]==="offer"));
 assert.ok(pilotInput(p("repair")).includes(p("repair").after));
});
