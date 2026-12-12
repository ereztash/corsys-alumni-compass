import {resetDecision} from "../decision-ux.js";
import test from "node:test";import assert from "node:assert/strict";import vm from "node:vm";import {readFileSync} from "node:fs";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const ctx=vm.createContext({resetDecision});
vm.runInContext(app.slice(app.indexOf("const journeyState="),app.indexOf("function groupVisualMap("))+";globalThis.f={journeyState,fieldStage,fieldChoices,fieldReport,UNSPECIFIED_BUYER,commercialReady,invalidateOfferContext}",ctx);
const f=ctx.f;
test("three stages distinguish blocked, contact found, draft and real outreach; example never reported",()=>{
 const j=f.journeyState({buyer:"מנהלי צוות",deliverable:"מדריך",pain:"חפיפה"});j.access="direct";
 assert.equal(f.fieldStage("offer"),1);assert.equal(f.fieldStage("demand"),2);assert.equal(f.fieldStage("ability"),2);assert.equal(f.fieldStage("ready"),3);
 assert.match(f.fieldReport("ready",j,"sent"),/שלחתי פנייה בפועל/);assert.match(f.fieldReport("ready",j,"draft"),/עדיין לא שלחתי/);
 assert.equal(f.fieldReport("ready",j,"sent",true),"");assert.equal(f.fieldReport("offer",j,"sent"),"");
 assert.match(f.fieldReport("offer",j,"blocked"),/שלב 1/);
 j.access="intro";assert.equal(f.fieldReport("ready",j,"sent"),"");assert.match(f.fieldReport("ready",j,"intro_sent"),/בקשת היכרות/);
 j.access="none";assert.equal(f.fieldReport("ready",j,"sent"),"");j.buyer=f.UNSPECIFIED_BUYER;assert.equal(f.fieldReport("ready",j,"draft"),"");
});
test("report uses fixed labels, never user content; AI use is not proof of readiness",()=>{
 const j=f.journeyState({buyer:"PRIVATE_BUYER",source:"PRIVATE_SOURCE",pain:"PRIVATE_PAIN",deliverable:"PRIVATE_OFFER"});j.access="direct";j.aiUse="PRIVATE_AI";
 assert.doesNotMatch(f.fieldReport("ready",j,"sent"),/PRIVATE/);assert.equal(f.commercialReady(j),false);
 j.fieldStatus="sent";f.invalidateOfferContext(j);assert.equal(j.fieldStatus,"");assert.equal(j.aiUse,"");
});
test("existing export carries user AI use and reusable question without claiming payment or automatic send",()=>{assert.match(app,/j\.aiUse\?"שימוש מוצע ב-AI/);assert.match(app,/explainValue\(\{id:j\.family\}\)\.question/);assert.match(app,/הכלי לא שולח פניות/);});
test("local professional context follows evidence span, not unrelated career text",()=>{
 const x=vm.createContext({});
 vm.runInContext(app.slice(app.indexOf("const VREL="),app.indexOf("const modelFor="))+app.slice(app.indexOf("function ownershipConcern("),app.indexOf("const discoveryRoute="))+";globalThis.derive=deriveValueRules",x);
 const a="עבדתי באבטחת מידע, זיהיתי פערים בין דוחות וסימנתי חריגים לטיפול. למדתי Make.";
 const b=a+" קודם לכן עבדתי במוקד שירות לקוחות.";
 assert.equal(x.derive(a)[0].buyer,x.derive(b)[0].buyer);
 assert.equal(x.derive("אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים.")[0].buyer,"מנהלי צוותי שירות");
});
