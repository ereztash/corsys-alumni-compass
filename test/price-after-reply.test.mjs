import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import vm from "node:vm";
import {capturePriorAction,priorActionPlan,priorResponses} from "../transition-ownership.js";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const line=app.split("\n").find(x=>x.startsWith("const priceStepOpen="));
const buyerSpecified=j=>!!j.buyer.trim();
const open=vm.runInNewContext(line+";priceStepOpen",{buyerSpecified,priorActionPlan});
const base={confirmed:true,buyer:"מנהלי הדרכה",pain:"קליטה לא עקבית",deliverable:"מדריך קליטה",access:"direct",supportMode:"explore",demand:"unknown",ability:null,priorAction:null};
const after=(response,extra={})=>({...base,priorAction:capturePriorAction(base,"need",response),...extra});
test("a reported reply or meeting opens the optional price field; other outcomes do not",()=>{
 assert.equal(open(base),false);
 assert.deepEqual(Object.keys(priorResponses).filter(r=>open(after(r))),["received","meeting"]);
});
test("practice, a missing buyer or a contact about another offer does not open it",()=>{
 assert.equal(open(after("received",{supportMode:"practice"})),false);
 assert.equal(open(after("received",{buyer:""})),false);
 assert.equal(open(after("meeting",{deliverable:"שירות אחר"})),false);
});
test("a price already written stays open, and in the saved map, once it was said to the buyer",()=>{
 assert.equal(open(after("price_said",{price:"100"})),true);
 assert.equal(open(after("price_said")),false);
 assert.equal(open(after("declined",{price:"100"})),false);
});
test("a reported need still opens it without a contact",()=>{
 for(const demand of ["asked","paid"])assert.equal(open({...base,demand}),true);
});
