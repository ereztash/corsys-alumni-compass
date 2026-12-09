import test from "node:test";
import assert from "node:assert/strict";
import {capturePriorAction,priorActionPlan,createResearchLog} from "../transition-ownership.js";
const base={confirmed:true,buyer:"מנהלי הדרכה",pain:"קליטה לא עקבית",deliverable:"מדריך קליטה",access:"direct",supportMode:"explore",demand:null,ability:null};
const withAction=(purpose,response="unknown")=>({...base,priorAction:capturePriorAction(base,purpose,response)});
test("completed feedback contact redirects to review, not a sale",()=>{
 const j=withAction("feedback");const plan=priorActionPlan(j);
 assert.equal(plan.id,"review_feedback");assert.match(plan.next,/נכונות לשלם עדיין פתוחה/);
 assert.equal(j.demand,null);assert.equal(j.ability,null);
});
test("same action with different purpose produces different next question",()=>{
 assert.notEqual(priorActionPlan(withAction("feedback")).next,priorActionPlan(withAction("price")).next);
 assert.match(priorActionPlan(withAction("price")).next,/תשלום בפועל/);
});
test("silence and refusal are not equivalent",()=>{
 assert.equal(priorActionPlan(withAction("need","pending")).id,"hold");
 assert.equal(priorActionPlan(withAction("need","no_reply")).id,"hold");
 assert.equal(priorActionPlan(withAction("need","declined")).id,"respect_decline");
});
test("stale or different offer, buyer, or problem cannot reuse the contact",()=>{
 const j=withAction("offer","received");
 for(const k of ["buyer","pain","deliverable"])assert.equal(priorActionPlan({...j,[k]:"different"}),null);
 assert.equal(priorActionPlan({...j,confirmed:false}),null);
 assert.equal(priorActionPlan({...j,access:"intro"}),null);
 assert.equal(priorActionPlan({...j,supportMode:"practice"}),null);
});
test("drafts, plans, missing action and invalid categories do not qualify",()=>{
 assert.equal(priorActionPlan(base),null);
 assert.equal(capturePriorAction(base,"draft"),null);
 assert.equal(capturePriorAction(base,"offer","invented"),null);
 assert.equal(priorActionPlan({...base,priorAction:{...capturePriorAction(base,"offer"),status:"draft"}}),null);
 assert.equal(capturePriorAction({...base,access:"none"},"offer"),null);
});
test("opt-in local research allows categories but rejects raw text",()=>{
 const r=createResearchLog(()=>0);
 assert.equal(r.record("prior_purpose","feedback"),false);r.enable();
 assert.equal(r.record("prior_purpose","feedback"),true);
 assert.equal(r.record("prior_response","no_reply"),true);
 assert.equal(r.record("prior_purpose","private text"),false);
 assert.equal(r.record("prior_action","cleared"),true);
 assert.equal(r.snapshot().events.length,3);r.disable();assert.equal(r.snapshot().events.length,0);
});
