import test from "node:test";import assert from "node:assert/strict";import {decisionSnapshot,decisionText,decisionChoices,resetDecision,resetBuyerContext,toldBasis} from "../decision-ux.js";import {readFileSync} from "node:fs";
test("unknown direction evidence stays unknown",()=>{const s=decisionSnapshot({deliverable:"שירות",buyer:"לא ידוע",pain:""}, "",false);assert.equal(s.buyer,"");assert.match(s.limit,/חסר מקרה/);assert.match(decisionText(s,"hold"),/טרם תואר/);assert.throws(()=>decisionText(s,""));});
test("known prior demand does not verify a new offer",()=>{const s=decisionSnapshot({deliverable:"מדריך",buyer:"מנהלים",pain:"קליטה",demand:"paid"},"הכנתי מדריך",true);assert.match(s.limit,/עדיין אינן מאומתות/);for(const key of Object.keys(decisionChoices)){assert.match(decisionText(s,key),/לא אימות ביקוש/);}});
test("opt-in attention changes preserve baseline and provider consent",()=>{const a=readFileSync(new URL("../app.js",import.meta.url),"utf8"),css=readFileSync(new URL("../style.css",import.meta.url),"utf8");assert.match(a,/get\("ux"\)==="1"/);assert.match(a,/if\(!uxPilot\(\)\|\|!J\|\|!J.deliverable.trim\(\)\)/);assert.match(a,/runDiscovery\(localOnly=true,consented=false\)/);assert.match(a,/!consented\|\|audit.findings.length/);assert.match(css,/\[data-ux-pilot="1"\]/);});

test("no forced next-step when proposed problem is missing",()=>{const a=readFileSync(new URL("../app.js",import.meta.url),"utf8");assert.match(a,/next\.hidden=selection!=="check"\|\|missingPain/);assert.match(a,/resetDecision\(J\)/);});

test("provenance, gap-specific question and selected outcome survive export",()=>{const s=decisionSnapshot({deliverable:"מדריך",buyer:"מנהלים",pain:"קליטה",uxProvenance:"model"},"מקרה",true);assert.match(s.provenance,/Claude/);assert.match(s.nextQuestion,/נתקל/);assert.match(decisionText(s,"hold"),/Claude/);assert.match(decisionText(s,"hold"),/עדיין אין מספיק מידע/);});
test("changing a buyer invalidates buyer-specific evidence and completion without deleting the experience",()=>{const j={source:"מקרה קודם",supportEvidence:"פעולה",uxDecision:"check",uxSaved:true,uxCompleted:true,demand:"paid",ability:"tested",access:"direct",outreach:"draft",price:"500"};resetBuyerContext(j);assert.equal(j.source,"מקרה קודם");assert.equal(j.supportEvidence,"פעולה");assert.equal(j.demand,null);assert.equal(j.ability,null);assert.equal(j.uxCompleted,false);assert.equal(j.uxDecision,"");});
test("editing a decision does not claim a downloaded file",()=>{const j={uxDecision:"hold",uxSaved:true,uxCompleted:true};resetDecision(j);assert.deepEqual(j,{uxDecision:"",uxSaved:false,uxCompleted:false});});
test("a payment or a request the person already reported is not called missing information, and nobody else's summary changes",()=>{
 const base={deliverable:"לבנות קובץ תורים",pain:"תורים התפספסו"},had=decisionSnapshot(base,"בניתי קובץ תורים",false);
 assert.equal(had.limit,"חסר מידע על מי עשוי להפיק ערך ומה ישתנה עבורו.");assert.equal(had.nextQuestion,"מי עשוי להפיק תועלת מהכיוון הזה?");assert(!("told" in had));
 const paid=decisionSnapshot({...base,paid:{value:600,quote:"שילם לי 600 שקל"}},"בניתי קובץ תורים",false);
 assert.equal(paid.limit,"כתבתם: «שילם לי 600 שקל». עוד לא ידוע מי עוד צריך את זה, ואם ישלם.");assert.equal(paid.nextQuestion,"מי עוד נמצא במצב דומה למי שכבר שילם לכם?");assert.equal(paid.told,true);
 const asked=decisionSnapshot({...base,askedFor:"הורים מבקשים ממני עזרה לפני בגרות"},"",false);
 assert.equal(asked.limit,"לפי מה שכתבתם, כבר פונים אליכם בזה. עוד לא ידוע אם מישהו ישלם על זה.");assert.equal(asked.nextQuestion,"למי מאלה שכבר פנו אליכם כדאי לחזור קודם?");
 assert.equal(paid.gapKind,had.gapKind,"what is still to be checked stays the same");
 // Others already asked: that is said back, and the next question is about them, also when somebody paid.
 const wait=decisionSnapshot({...base,asks:"עוד שלושה ביקשו ממני אותו דבר"},"בניתי קובץ תורים",false),both=decisionSnapshot({...base,paid:{value:600,quote:"שילם לי 600 שקל"},asks:"עוד שלושה ביקשו ממני אותו דבר"},"בניתי קובץ תורים",false);
 assert.equal(wait.limit,"כתבתם: «עוד שלושה ביקשו ממני אותו דבר». עוד לא ידוע אם מי שביקש ישלם.");
 assert.equal(both.limit,"כתבתם: «שילם לי 600 שקל» וגם «עוד שלושה ביקשו ממני אותו דבר». עוד לא ידוע אם גם מי שביקש ישלם.");
 for(const s of [wait,both]){assert.equal(s.nextQuestion,"מה בדיוק צריך מי שכבר ביקש מכם, ומתי?");assert.equal(s.told,true);assert.equal(s.gapKind,had.gapKind);}
 // Once the person named a buyer, the question is about that buyer again, word for word as it was.
 const named={...base,buyer:"רופאים פרטיים"};
 assert.deepEqual(decisionSnapshot({...named,paid:{value:600,quote:"שילם לי 600 שקל"},askedFor:"מבקשים ממני",asks:"עוד שלושה ביקשו"},"בניתי קובץ תורים",true),decisionSnapshot(named,"בניתי קובץ תורים",true));
});
test("a person who wrote about a payment or about requests is never told that nothing was described",()=>{
 assert.equal(toldBasis({paid:{value:250,quote:"שילם לי 250 שקל"}}),"כתבתם: «שילם לי 250 שקל». עוד לא כתבתם מה עשיתם בשביל זה.");
 assert.equal(toldBasis({askedFor:"הורים מבקשים ממני עזרה"}),"כתבתם מה מבקשים מכם. עוד לא כתבתם פעם אחת שבה עשיתם את זה.");
 for(const nothing of [{},null,undefined,{paid:null,askedFor:""},{paid:{quote:"  "}}])assert.equal(toldBasis(nothing),"");
});
