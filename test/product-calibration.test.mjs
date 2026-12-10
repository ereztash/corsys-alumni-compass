import test from "node:test";import assert from "node:assert/strict";import vm from "node:vm";import {readFileSync} from "node:fs";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const slice=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b,app.indexOf(a)+a.length));
const c=vm.createContext({});
vm.runInContext(slice("const journeyState=","function fieldStage")+slice("// BEGIN product calibration:","// END product calibration")+slice("// BEGIN low-friction decision pilot.","// END low-friction decision pilot")+slice("// BEGIN guided discovery:","// END guided discovery")+";globalThis.f={journeyState,nextGap,commercialReady,guideState,calibrationNext,calibrationRevise,calibrationArchive,calibrationFieldResult,calibrationPractice,easyApply,invalidateOfferContext,guideSet,guideExperimentText}",c);
const f=c.f;
test("a missing preference is a single choice before choosing an opportunity; explicit skip remains unknown",()=>{
 const g=f.guideState({goal:"extra",role:"תפעול",action:"אספתי תשובות",ai:"למדתי ChatGPT"});
 assert.equal(f.calibrationNext(g,true),"constraints");f.guideSet(g,"constraints","");assert.equal(f.calibrationNext(g,true),null);
});
test("new action retires incompatible old context and retains historical self-report",()=>{
 const g=f.guideState({goal:"extra",role:"תפעול",action:"אספתי תשובות",before:"שאלות",after:"מדריך",judgment:"מיון"});
 f.calibrationRevise(g,"action","בדקתי חשבוניות");assert.equal(g.answers.before,undefined);assert.equal(g.answers.after,undefined);assert.equal(g.answers.judgment,undefined);assert.equal(g.history[0].after,"מדריך");assert.equal(g.answers.role,"תפעול");
});
test("explicit no-contact constraint routes to practice, without promoting readiness",()=>{
 const j=f.journeyState({origin:"value",source:"אספתי תשובות",buyer:"מנהל",pain:"שאלות",deliverable:"מדריך"});j.calibrated=true;j.guidedProfile={goal:"extra",constraints:"לא רוצה לפנות לאנשים כרגע"};
 assert.equal(f.easyApply(j,"explore"),false);assert.equal(f.easyApply(j,"practice"),true);assert.equal(f.nextGap(j),"ready");assert.equal(f.commercialReady(j),false);assert.match(f.guideExperimentText(j.guidedProfile),/בלי לפנות/);
});
test("reported demand and tested delivery trigger explicit support review, not automatic sale",()=>{
 const j=f.journeyState({origin:"value",source:"אספתי תשובות",buyer:"מנהל",pain:"שאלות",deliverable:"מדריך"});j.calibrated=true;f.easyApply(j,"explore");j.access="direct";j.demand="paid";j.ability="tested";
 assert.equal(f.nextGap(j),"support");assert.equal(f.commercialReady(j),false);j.supportReviewed=true;assert.equal(f.nextGap(j),"ready");assert.equal(f.commercialReady(j),false);j.supportMode="grounded";assert.equal(f.commercialReady(j),true);
});
test("changed offer retires scoped beneficiary, old timing, access and demand; retains source",()=>{
 const j=f.journeyState({source:"אספתי תשובות",buyer:"מנהל",pain:"שאלות",deliverable:"מדריך"});j.calibrated=true;j.beneficiary="עובדים";j.planDay="2026-12-11";j.planTime="09:00";j.demand="paid";j.access="direct";f.invalidateOfferContext(j);
 assert.equal(j.beneficiary,"");assert.equal(j.planDay,"");assert.equal(j.access,null);assert.equal(j.demand,null);assert.equal(j.source,"אספתי תשובות");assert.equal(j.contextHistory[0].beneficiary,"עובדים");assert.equal(j.contextHistory[0].demand,"paid");
});
test("self-reported experiment completion changes next intervention without proof promotion",()=>{
 const j=f.journeyState({deliverable:"מדריך",pain:"שאלות"});j.calibrated=true;j.fieldStatus="practice_done";assert.match(f.calibrationFieldResult(j,"practice"),/כבר דיווחתם/);assert.equal(j.ability,null);j.fieldStatus="intro_sent";assert.match(f.calibrationFieldResult(j,"intro"),/המתינו/);j.fieldStatus="sent";assert.match(f.calibrationFieldResult(j,"discovery"),/לפני פנייה נוספת/);
});
test("one-hour constraint actually bounds the suggested test, no full build",()=>{
 const j=f.journeyState({deliverable:"מדריך",valueMetric:"זמן חיפוש"});j.guidedProfile={constraints:"עד שעה לניסוי הראשון"};assert.match(f.calibrationPractice(j),/עד שעה/);assert.match(f.calibrationPractice(j),/זמן חיפוש/);assert.match(f.calibrationPractice(j),/מידע מדומה/);
});
