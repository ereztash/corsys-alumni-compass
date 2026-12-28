import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import vm from "node:vm";
import {capturePriorAction,priorActionPlan,priorResponses} from "../transition-ownership.js";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const line=app.slice(app.indexOf("const journeyState="),app.indexOf("function groupVisualMap("));
const buyerSpecified=j=>!!j.buyer.trim();
const open=vm.runInNewContext(line+";priceStepOpen",{buyerSpecified,priorActionPlan});
const base={confirmed:true,buyer:"מנהלי הדרכה",pain:"קליטה לא עקבית",deliverable:"מדריך קליטה",access:"direct",supportMode:"explore",demand:"unknown",ability:null,priorAction:null};
const after=(response,extra={})=>({...base,priorAction:capturePriorAction(base,"need",response),...extra});
const scoped={supportMode:"grounded",supportEvidence:"הכנתי מדריך למחלקה",ability:"tested",scopeConfirmed:true,demand:"asked"};
test("neither a reply nor a meeting alone establishes scope",()=>{
 assert.equal(open(base),false);
 for(const response of Object.keys(priorResponses))assert.equal(open(after(response)),false,response);
});
test("practice, missing buyer and changed offer do not carry over pricing",()=>{
 assert.equal(open(after("received",{...scoped,supportMode:"practice"})),false);
 assert.equal(open(after("received",{...scoped,buyer:""})),false);
 assert.equal(open(after("meeting",{...scoped,deliverable:"שירות אחר"})),false);
});
test("a quoted price stays in a scoped record and is not prompted after rejection",()=>{
 assert.equal(open(after("price_said",{...scoped,price:"100"})),true);
 assert.equal(open(after("price_said",{...scoped,price:""})),false);
 assert.equal(open(after("declined",{...scoped,price:"100"})),false);
});
test("a request or prior payment needs a defined scope and evidence of delivery",()=>{
 for(const demand of ["asked","paid"]){
  assert.equal(open({...base,demand}),false);
  assert.equal(open({...base,...scoped,demand,scopeConfirmed:false}),false);
  assert.equal(open({...base,...scoped,demand}),true);
 }
});
