import {resetDecision} from "../decision-ux.js";
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const ctx=vm.createContext({resetDecision,kind:"description",discoveryBaseline:"מדריך"});
vm.runInContext(app.slice(app.indexOf("const journeyState="),app.indexOf("function groupVisualMap("))+";globalThis.f={journeyState,nextGap,commercialReady,journeyOutput,discoveryReflection,invalidateOfferContext}",ctx);
const f=ctx.f;
test("reflection is optional, neutral and not a commercial gate",()=>{
 const j=f.journeyState({origin:"value",source:"כתבתי מדריך",buyer:"מנהלים",pain:"שאלות",deliverable:"מדריך"});
 Object.assign(j,{confirmed:true,supportMode:"grounded",access:"direct",demand:"asked",ability:"tested"});
 const before=JSON.stringify([f.nextGap(j),f.commercialReady(j),f.journeyOutput(j)]);
 assert.equal(f.discoveryReflection(j).length,0);
 for(const discoveryStatus of ["new","revised","known","none","invalid",""]){
  Object.assign(j,{discoveryStatus,ownDiscovery:"מקרה מדווח",discoveryLimit:"עדיין לא בדקתי"});
  assert.equal(JSON.stringify([f.nextGap(j),f.commercialReady(j),f.journeyOutput(j)]),before);
  const report=f.discoveryReflection(j).join("\n");
  assert.match(report,/לא מדד מאומת/);assert.match(report,/מה שקלתי לפני ההצעות: מדריך/);assert.match(report,/עדיין לא בדקתי/);
  if(discoveryStatus==="none")assert.match(report,/לא זיהיתי כיוון/);
  if(discoveryStatus==="invalid")assert.doesNotMatch(report,/איך המשתמש מתאר/);
 }
 f.invalidateOfferContext(j);assert.equal(j.discoveryStatus,"");assert.equal(j.ownDiscovery,"");assert.equal(j.discoveryLimit,"");assert.equal(j.beforeDiscovery,"מדריך");
});
test("missing baseline is explicit; existing service and examples do not inherit one",()=>{
 assert.equal(f.journeyState({origin:"existing"}).beforeDiscovery,"");
 ctx.kind="example";assert.equal(f.journeyState({origin:"value"}).beforeDiscovery,"");
 ctx.kind="description";ctx.discoveryBaseline="";const j=f.journeyState({origin:"value"});j.discoveryStatus="known";
 assert.match(f.discoveryReflection(j).join("\n"),/אין תיאור מוקדם להשוואה/);
});
test("prospective baseline freezes once, including blank and example",()=>{
 const code=app.slice(app.indexOf("let discoveryBaseline=null"),app.indexOf("function startExisting()"));
 const x=vm.createContext({kind:"description"});vm.runInContext(code+";globalThis.setDraft=v=>discoveryBaselineDraft=v;globalThis.get=()=>discoveryBaseline;globalThis.capture=captureDiscoveryBaseline;globalThis.reset=()=>discoveryBaseline=null",x);
 x.setDraft("ראשון");x.capture();x.setDraft("בדיעבד");x.capture();assert.equal(x.get(),"ראשון");
 x.reset();x.setDraft("");x.capture();x.setDraft("בדיעבד");x.capture();assert.equal(x.get(),"");
 x.reset();x.kind="example";x.setDraft("אישי");x.capture();assert.equal(x.get(),"");
});
