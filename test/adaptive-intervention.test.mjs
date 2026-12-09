import test from "node:test";
import assert from "node:assert/strict";
import {chooseIntervention,nextInterventionAfterReflection,DEMO_TEXT} from "../adaptive-intervention.js";
test("explicit recurring self-observation triggers F07 with exact evidence",()=>{
 const m=chooseIntervention(DEMO_TEXT);assert.equal(m.family,"F07");assert.ok(DEMO_TEXT.includes(m.evidence));assert.match(m.evidence,/שמתי לב/);
});
test("uncertain assertion routes to clarification not confirmation",()=>assert.equal(chooseIntervention("אני לא בטוח אם הדרכתי מספיק.").family,"F04"));
test("neutral, negated, hypothetical or third-person descriptions abstain",()=>{
 for(const s of ["הדרכתי עובדים חדשים.","שמתי לב שלא תמיד פנו אליי.","שמתי לב שאולי תמיד פנו אליי.","היא גילתה שתמיד פנו אליה.","I noticed that they never asked me for help.","I hope to teach in the future."])assert.equal(chooseIntervention(s).family,null,s);
});
test("explicit uncertainty takes precedence",()=>assert.equal(chooseIntervention(DEMO_TEXT+" אני לא בטוח אם זה קשור.").family,"F04"));
test("English cue uses same narrow rule",()=>assert.equal(chooseIntervention("I noticed people repeatedly asked me for help.").family,"F07"));
test("three response paths and abstention",()=>{
 assert.equal(nextInterventionAfterReflection("confirm"),"F06");
 assert.equal(nextInterventionAfterReflection("partial"),"F04");
 assert.equal(nextInterventionAfterReflection("reject"),"F11");
 assert.equal(nextInterventionAfterReflection("skip"),null);
 assert.equal(nextInterventionAfterReflection("unknown"),null);
});
