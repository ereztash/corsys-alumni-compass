import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {encodeJourney,decodeJourney} from "../resume-link.js";
import {priorActionPlan} from "../transition-ownership.js";
const source=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const f=runInNewContext(section("const journeyState=","function groupVisualMap(")+
 section("function clearTerms(","const journey=function journey(")+
 section("function assessCandidate(","function rankCandidates(")+
 ";({journeyState,chooseAnswer,nextGap,journeyOutput,callScript,assessCandidate,priceStepOpen})",
 {priorActionPlan,aiMethods:()=>[],aiEvidence:()=>[]});
const example=()=>Object.assign(f.journeyState({origin:"existing"}),{
 confirmed:true,supportEvidence:"הכנתי טבלה לבדיקת הרשאות",supportMode:"grounded",
 deliverable:"מפת הרשאות",buyer:"צוות שירות",pain:"עבודה כפולה",demand:"asked",
 access:"direct",ability:"tested",price:"950",scopeConfirmed:true,
 serviceForm:"סדנה",benefit:"פחות זמן על תיקונים"});
test("Claude Code mention stays visible even without a mapped AI method, without asserting use",()=>{
 for(const text of ["נעזרתי ב-Claude Code","לא עבדתי עם קלוד קוד"]){
  const a=f.assessCandidate({...example(),evidence:[text]},text);
  assert.match(a.reason,/Claude Code מופיע בתיאור/);
  assert.doesNotMatch(a.reason,/טרם זוהה|ציינתם שימוש/);
 }
});
test("no price without scope, access, demand and delivery evidence",()=>{
 for(const delta of [{scopeConfirmed:false},{ability:"learned"},{access:"intro"},{demand:"unknown"},{supportMode:"practice"}]){
  const j={...example(),...delta};
  assert.equal(f.priceStepOpen(j),false);
  assert.doesNotMatch(JSON.stringify([f.journeyOutput(j),f.callScript(j)]),/950/);
 }
});
test("editing a dependency clears terms, keeping unrelated work",()=>{
 const j=example();j.outreach="edited";
 f.chooseAnswer(j,"ability","tested");
 assert.equal(j.outreach,"edited");
 f.chooseAnswer(j,"access","intro");
 assert.equal(j.demand,null);assert.equal(j.ability,null);
 assert.equal(j.price,"");assert.equal(j.scopeConfirmed,false);
 assert.equal(j.outreach,null);assert.equal(j.benefit,"פחות זמן על תיקונים");
 f.chooseAnswer(j,"access","direct");assert.equal(f.nextGap(j),"demand");
});
test("resume preserves an explicit scope, service and hypothesized benefit",async()=>{
 const restored=await decodeJourney(await encodeJourney(example()));
 assert.equal(restored.scopeConfirmed,true);assert.equal(restored.serviceForm,"סדנה");
 assert.equal(restored.benefit,example().benefit);
});
