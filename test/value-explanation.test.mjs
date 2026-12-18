import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
// Explicitly evaluate the unchanged baseline; the isolated VM has no browser URL/flag state.
const context=vm.createContext({newPath:()=>false});
vm.runInContext(app.slice(app.indexOf("const journeyState="),app.indexOf("function groupVisualMap("))+"\n"+app.slice(app.indexOf("function explainValue("),app.indexOf("function renderValueExplanation("))+"\nglobalThis.f={explainValue,stageReason,journeyState,commercialReady,journeyOutput,UNSPECIFIED_BUYER}",context);
const f=context.f;
test("all eight local families yield distinct transferable questions grounded in their family; evidence unchanged",()=>{
 const ids=["choose","balance","prepare","monitor","knowledge","practice","explain","coordinate"];
 const questions=ids.map(id=>{const v={id,title:"דרך אפשרית",metric:"מדד לבדיקה",evidence:["תיאור שניתן על ידי המשתמש"]};const x=f.explainValue(v);assert.equal(x.evidence[0],v.evidence[0]);assert.equal(x.mechanism,v.title);assert.equal(x.metric,v.metric);assert.match(x.question,/\?$/);return x.question});assert.equal(new Set(questions).size,8);
 assert.match(questions[4],/ידע נדרש שוב ושוב/);
});
test("combined, edited and unknown sources never manufacture evidence or a named family",()=>{
 const v={id:"knowledge+practice",relation:"קשר מוצע",evidence:["א","ב"]};const x=f.explainValue(v);assert.equal(x.evidence.join("|"),"א|ב");assert.equal(x.mechanism,"קשר מוצע");assert.equal(x.question.split("\n").length,2);
 const unknown=f.explainValue({id:"unknown",evidence:[]});assert.equal(unknown.evidence.length,0);assert.equal(unknown.mechanism,"");assert.match(unknown.question,/איזו פעולה/);
});
test("stage reasons track existing decision across every combination and no-buyer",()=>{
 for(const demand of ["unknown","known","asked","paid"])for(const ability of ["learned","untested","tested"])for(const access of ["none","intro","direct"]){
  const j={...f.journeyState({buyer:"קונה",pain:"בעיה",deliverable:"תוצר"}),confirmed:true,supportMode:"grounded",supportEvidence:"הכנתי מדריך.",demand,ability,access};const o=f.journeyOutput(j),why=f.stageReason("ready",j);assert.ok(why.length>20);if(o.ready)assert.match(why,/פיילוט/);else assert.doesNotMatch(why,/אפשר לברר היקף של פיילוט/);
 }
 const j={...f.journeyState({buyer:f.UNSPECIFIED_BUYER,pain:"בעיה",deliverable:"תוצר"}),confirmed:true,demand:"paid",ability:"tested",access:"direct"};assert.match(f.stageReason("ready",j),/אין קהל ממוקד/);assert.equal(f.journeyOutput(j).msg,"");
 for(const g of ["offer","buyer","demand","ability","access"])assert.ok(f.stageReason(g,j));
});

test("the connected pilot still requires a buyer and separates stage reasoning from purchase proof",()=>{
 context.newPath=()=>true;
 try {
  const j={...f.journeyState({buyer:"קונה",pain:"בעיה",deliverable:"תוצר"}),confirmed:true,supportMode:"grounded",supportEvidence:"הכנתי מדריך.",demand:"paid",ability:"tested",access:"direct"};
  assert.match(f.stageReason("ready",j),/עוד לא ידוע אם מישהו רוצה/);
  assert.match(f.stageReason("ready",{...j,access:"none"}),/אין עדיין אדם נגיש/);
  assert.match(f.stageReason("ready",{...j,buyer:f.UNSPECIFIED_BUYER}),/אין קהל ממוקד/);
 } finally {context.newPath=()=>false;}
});
