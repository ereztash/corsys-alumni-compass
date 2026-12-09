import test from "node:test";
import assert from "node:assert/strict";
import {ownershipPlan,applyOwnership,createResearchLog,actionTest,remapOptions,useRemap} from "../transition-ownership.js";
const seed={origin:"value",title:"knowledge",source:"reported action",buyer:"manager",pain:"questions",deliverable:"guide",family:"knowledge",ai:"AI",market:{},demand:"paid",ability:"tested",access:"direct"};
test("reframe invalidates dependent proposal but preserves source and human wording",()=>{const p=ownershipPlan("knowledge","diagnose gaps","reframe");const r=applyOwnership(seed,p);assert.equal(r.ownCapability,"diagnose gaps");assert.equal(r.source,seed.source);assert.equal(r.origin,"reauthored");for(const k of ["buyer","pain","deliverable","family"])assert.equal(r[k],"");for(const k of ["ai","market","demand","ability","access"])assert.equal(r[k],undefined);});
test("explicit same meaning retains proposal and does not promote evidence",()=>{const r=applyOwnership(seed,ownershipPlan("knowledge","organize knowledge","same"));assert.equal(r.buyer,seed.buyer);assert.equal(r.ownCapability,"organize knowledge");assert.equal(r.ownershipStatus,"same_meaning");assert.equal(r.demand,seed.demand);});
test("empty correction cannot replace the direction",()=>assert.equal(ownershipPlan("knowledge","  ","reframe").kind,"proposed"));
test("log disabled by default, rejects arbitrary fields and values, no absolute timestamps, clears on withdrawal",()=>{let t=0;const l=createResearchLog(()=>t);assert.equal(l.record("screen","input"),false);l.enable();t=6000;assert.equal(l.record("screen","input"),true);assert.equal(l.record("ownership","private text"),false);assert.equal(l.record("text","input"),false);l.setVisible(false);t=60000;l.setVisible(true);t=65000;l.record("ownership","same");assert.deepEqual(l.snapshot().events,[{event:"screen",value:"input",activeSeconds:5},{event:"ownership",value:"same",activeSeconds:10}]);l.disable();assert.deepEqual(l.snapshot().events,[]);});
test("bounded events",()=>{const l=createResearchLog(()=>0);l.enable();for(let i=0;i<201;i++)l.record("screen","input");assert.equal(l.snapshot().events.length,200);});
test("action boundaries are scoped and distinguish missing evidence from rejection",()=>{for(const mode of ["practice","locate","intro","discovery","pilot"]){const r=actionTest(mode);assert.ok(r.go&&r.noGo&&r.revise&&r.hold.includes("אין מספיק מידע")&&r.boundary.includes("בלבד"));}assert.equal(actionTest("unknown"),null);});

const templates=[{id:"explain",label:"explain",output:"comprehension check",pain:"not understood",buyer:"training manager"},{id:"monitor",label:"monitor",output:"data check",pain:"data errors",buyer:"operations"}];
const candidates=[{id:"explain",title:"grounded",deliverable:"specific check",pain:"unclear explanation",buyer:"manager",evidence:["original action"],assessment:{status:"test"}},{id:"monitor",title:"excluded",deliverable:"bad",pain:"gap",buyer:"x",evidence:["wrong"],assessment:{status:"excluded"}}];
test("reframe routes to relevant existing options and prefers source candidates, never promotes support",()=>{
 const opts=remapOptions("לזהות פערי הבנה של עובדים",candidates,templates,"knowledge","old");
 assert.equal(opts[0].id,"explain");assert.equal(opts[0].kind,"source_candidate");assert.equal(opts[1].kind,"template");assert.equal(opts[0].source,"original action");
 const j={origin:"reauthored",confirmed:false,ownCapability:"my words",source:"prior",access:"direct",demand:"paid",ability:"tested",supportEvidence:"old"};
 assert.equal(useRemap(j,opts[0]),true);assert.equal(j.deliverable,"specific check");assert.equal(j.ownCapability,"my words");assert.equal(j.source,"prior");assert.equal(j.remapSource,"original action");
 for(const k of ["access","demand","ability","supportMode"])assert.equal(j[k],null);
 assert.equal(j.supportEvidence,"");assert.equal(j.confirmed,false);
});
test("no semantic match, negation, or repeated old proposal cannot be promoted",()=>{
 assert.deepEqual(remapOptions("משהו אחר לגמרי",candidates,templates),[]);
 assert.deepEqual(remapOptions("אני לא יודע להסביר",candidates,templates),[]);
 assert.deepEqual(remapOptions("הבנה",candidates,templates,"explain","comprehension check"),[]);
 assert.equal(useRemap({origin:"value",confirmed:false}, {kind:"template",deliverable:"x",pain:"y",buyer:"z"}),false);
});

// Guided case: the offer sentence the user already wrote is kept, never becomes the deliverable.
import {ownParts} from "../transition-ownership.js";
import vm from "node:vm";
import {readFileSync} from "node:fs";
test("own offer sentence is split only on the prompt pattern and otherwise kept whole",()=>{
 const p=ownParts("אני יכולה לעזור למרפאות קטנות במצב של ביטולים ודחיות של תורים באמצעות הכנה מראש של המטופל.");
 assert.deepEqual([p.audience,p.problem,p.means],["מרפאות קטנות","ביטולים ודחיות של תורים","הכנה מראש של המטופל"]);
 const free=ownParts("מדריך קליטה לחברות שעובדים עוזבים אותן מהר");
 assert.equal(free.statement,"מדריך קליטה לחברות שעובדים עוזבים אותן מהר");
 assert.equal(free.audience,undefined);assert.equal(free.problem,undefined);
 assert.deepEqual(ownParts("  "),{statement:""});
 assert.equal(ownParts("x".repeat(900)).statement.length,500);
});
test("guided case keeps the user's wording and audience; deliverable stays the chosen form",()=>{
 const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
 const ctx=vm.createContext({kind:"description",discoveryBaseline:"",ownParts});
 const cut=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b));
 vm.runInContext(cut("const journeyState=","function groupVisualMap(")+";"+cut("const withOwn=","const openFromCase=")+";globalThis.f={fromCase,journeyOutput}",ctx);
 const fam={id:"prepare",label:"להכין אנשים לפעולה",output:"ערכת הכנה קצרה"};
 const own="אני יכולה לעזור למרפאות קטנות במצב של ביטולים ודחיות של תורים באמצעות הכנה מראש של המטופל.";
 const j=ctx.f.fromCase({before:"משפחות לא ידעו מה להביא.",action:"בניתי רשימת הכנה.",after:"פחות דחיות.",buyer:"",own},fam);
 assert.equal(j.ownCapability,own);assert.equal(j.buyer,"מרפאות קטנות");assert.equal(j.pain,"ביטולים ודחיות של תורים");
 assert.equal(j.deliverable,"ערכת הכנה קצרה");assert.notEqual(j.deliverable,own);assert.equal(j.confirmed,false);
 // An explicit buyer field wins over the sentence; no own -> behaviour unchanged.
 assert.equal(ctx.f.fromCase({before:"a",action:"b",after:"c",buyer:"מנהלות מרפאה",own},fam).buyer,"מנהלות מרפאה");
 const plain=ctx.f.fromCase({before:"משפחות לא ידעו מה להביא.",action:"בניתי רשימת הכנה.",after:"",buyer:"",own:""},fam);
 assert.equal(plain.pain,"משפחות לא ידעו מה להביא.");assert.equal(plain.ownCapability,undefined);assert.equal(plain.buyer,"");
});
