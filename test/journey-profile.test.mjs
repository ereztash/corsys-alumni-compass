import test from "node:test";import assert from "node:assert/strict";import {readProfile,profileRows,contextMode,journeyProfile,internalTest,reportedCues} from "../journey-profile.js";import {PILOT_CASES,pilotInput} from "../pilot-cases.js";
test("all ten existing structured profiles reuse explicitly supplied goals, constraints and AI",()=>{for(const c of PILOT_CASES){const p=readProfile(pilotInput(c));assert.equal(p.goal.value,c.goal,c.id);assert.equal(p.role.value,c.role,c.id);assert.equal(p.ai.value,c.ai,c.id);assert.deepEqual(p.constraints.value,[c.constraints],c.id);assert.equal(contextMode(p),c.expected==="internal"?"internal":"commercial");}});
test("goal and outreach constraints are not invented from title, hypothetical, quotes or absence",()=>{for(const raw of ['מורה לכימיה','הלקוח אמר: אני רוצה לשפר את העבודה שלי','אם הייתי רוצה הכנסה נוספת','אני לא רוצה להקים עסק עצמאי','מטרה: אולי הכנסה נוספת'])assert.notEqual(readProfile(raw).goal.status,"reported",raw);assert.equal(readProfile("").contact.status,"unknown");assert.equal(readProfile("מגבלה: ארבע שעות בשבוע").contact.status,"unknown");assert.equal(contextMode(readProfile("מגבלה: לא רוצה לפנות ללקוחות כרגע")),"no-contact");});
test("contradictory goals remain unclear; examples never become personal context",()=>{assert.equal(readProfile("מטרה: הכנסה נוספת\nמטרה: שיפור בעבודה הנוכחית").goal.status,"unclear");assert.equal(profileRows(readProfile("מטרה: הכנסה נוספת",{example:true})).length,0);});
test("recomputing context after edit removes stale constraints; existing route does not read old discovery input",()=>{const j={origin:"existing",supportEvidence:"מגבלה: לא רוצה לפנות לאנשים כרגע",buyer:"קהל אפשרי",demand:null};assert.equal(contextMode(journeyProfile(j,"מטרה: הכנסה נוספת")),"no-contact");assert.equal(journeyProfile(j,"מטרה: הכנסה נוספת").goal.status,"unknown");j.supportEvidence="";assert.equal(contextMode(journeyProfile(j,"")),"commercial");assert.equal(journeyProfile(j,"").buyer.status,"hypothesis-or-user-choice");});
test("internal test abstains without source and never asserts buyer, demand or successful outcome",()=>{const p=readProfile("מטרה: שיפור בעבודה הנוכחית");const empty=internalTest(p);assert.ok(empty.question);const plan=internalTest(p,{candidate:{title:"יכולת",span:"כתבתי מדריך"}});assert.equal(plan.source,"כתבתי מדריך");assert.ok(plan.next.includes("מידע מדומה"));assert.ok(plan.signal.includes("בלי להניח"));assert.equal(internalTest(readProfile("מטרה: הכנסה נוספת")),null);});

test("ordinary explicit self-report reaches internal mode without exact standalone wording",()=>{
 for(const raw of ["אני לא רוצה להיות עצמאי. אני עובד בצוות שירות ורוצה לשפר את העבודה שלי. הכנתי מדריך תשובות לנציגים חדשים.","אני רוצה לשפר תהליך פנימי בעבודה.","הכנתי מדריך. אני רוצה לשפר את העבודה הנוכחית שלי."])assert.equal(contextMode(readProfile(raw)),"internal",raw);
});
test("explicit inability or unwillingness to contact does not infer commercial readiness",()=>{
 for(const raw of ["אין לי אפשרות לפנות ללקוחות כרגע. הכנתי מדריך.","אני לא רוצה לפנות ללקוחות כרגע.","מגבלה: אין לי אפשרות לפנות לאנשים כרגע"])assert.equal(contextMode(readProfile(raw)),"no-contact",raw);
 for(const raw of ["אין לי לקוחות כרגע","אם אין לי אפשרות לפנות ללקוחות כרגע","הלקוח אמר: אני לא רוצה לפנות לאנשים כרגע"])assert.equal(readProfile(raw).contact.status,"unknown",raw);
});
test("free-text parser abstains on hypothetical, quoted, or conflicting statements",()=>{
 for(const raw of ['אם אני רוצה לשפר את העבודה שלי.','הלקוח אמר: אני רוצה לשפר את העבודה שלי.','"אני רוצה לשפר את העבודה שלי".','אני לא רוצה לשפר את העבודה שלי.','אולי אני רוצה לשפר את העבודה שלי.','המטרה של הלקוח היא לשפר את העבודה שלו.'])assert.notEqual(readProfile(raw).goal.status,"reported",raw);
 assert.equal(readProfile("אני רוצה הכנסה נוספת. אני רוצה לשפר את העבודה שלי.").goal.status,"unclear");
});

test("explicit preferences preserve intent before commercial routing",()=>{
 for(const [raw,mode] of [
 ["אני לא רוצה להיות עצמאי, אני רוצה לשפר תהליך פנימי בעבודה.","internal"],
 ["אין לי אפשרות לפנות ללקוחות כרגע.","no-contact"],
 ["אני רוצה שמישהו אחר ינהל את השיווק.","delegate"],
 ["אני רוצה להמשיך מאוחר יותר.","pause"],
 ["אני רוצה הכנסה נוספת. אני רוצה לשפר את העבודה שלי.","clarify"],
 ["אני רוצה לעשות את השיווק בעצמי. אני רוצה להאציל את השיווק.","clarify"],
 ["אני לא רוצה לפרסם בלינקדאין.","commercial"],
 ["אם אני רוצה שמישהו אחר ינהל את השיווק.","commercial"],
 ["הלקוח אמר: אני רוצה להמשיך מאוחר יותר.","commercial"],
 ["אני רוצה הכנסה נוספת.","commercial"]
 ])assert.equal(contextMode(readProfile(raw)),mode,raw);
 assert.equal(contextMode(readProfile("אני רוצה להמשיך מאוחר יותר.",{example:true})),"commercial");
 assert.equal(readProfile("אני לא רוצה לפרסם בלינקדאין.").contact.status,"unknown");
});
test("pause and delegation do not assert outcome, budget or buyer and are removable by editing",()=>{
 const paused=internalTest(readProfile("אני רוצה להמשיך מאוחר יותר."));
 assert.equal(paused.mode,"pause");assert.ok(paused.signal.includes("אין צורך"));
 const delegated=internalTest(readProfile("אני רוצה להאציל את השיווק."));
 assert.equal(delegated.mode,"delegate");assert.ok(delegated.signal.includes("אין הנחה"));
 const j={origin:"existing",supportEvidence:"אני רוצה להאציל את השיווק."};
 assert.equal(contextMode(journeyProfile(j,"")),"delegate");
 j.supportEvidence="הכנתי מדריך";
 assert.equal(contextMode(journeyProfile(j,"")),"commercial");
});

test("reported cues are bounded to explicit utterances, not inferred WTP or traits",()=>{
 const cases=[["אני פשוט מכין מדריכים.","expert"],["אני לא יודע מה לכתוב.","example"],["כמה זה עולה?","price"],["על מה הכלי מבוסס?","evidence"],["אני רוצה דרך פרקטית.","practical"],["יש לי כבר תהליך מסודר.","method"],["אין לי תקציב לליווי כרגע.","selfBudget"],["אני רוצה פתרון נקודתי.","scope"],["איך מתחילים?","start"]];
 for(const [raw,id] of cases){assert.deepEqual(reportedCues(raw),[id]);assert.equal(contextMode(readProfile(raw)),"commercial");}
 for(const raw of ["אם אני רוצה דרך פרקטית.","הלקוח אמר: אני פשוט מכין מדריכים.","אני אולי מחפש רק דרך חינמית","אני לא רוצה לפרסם בלינקדאין."])assert.deepEqual(reportedCues(raw),[]);
 assert.deepEqual(reportedCues("אני פשוט מכין מדריכים.",{example:true}),[]);
 assert.deepEqual(reportedCues("אני רוצה דרך פרקטית. אין לי תקציב לליווי כרגע."),["practical","selfBudget"]);
});

test("questions do not become preferences and explicit cost questions stay answerable",()=>{
 for(const raw of ["אני רוצה להמשיך מאוחר יותר?","אני רוצה שמישהו אחר ינהל את השיווק?","אני רוצה לשפר את העבודה שלי?","אין לי אפשרות לפנות ללקוחות כרגע?"])assert.equal(contextMode(readProfile(raw)),"commercial",raw);
 assert.deepEqual(reportedCues("אני פשוט לא רוצה לעבוד עכשיו."),[]);
 assert.deepEqual(reportedCues("אני פשוט לא יודע מה לכתוב."),["example"]);
 assert.deepEqual(reportedCues("אני פשוט מכין מדריכים."),["expert"]);
 assert.deepEqual(reportedCues("כמה זה עולה? אין לי תקציב לליווי כרגע."),["price","selfBudget"]);
 assert.deepEqual(reportedCues("אין לי תקציב לליווי כרגע?"),[]);
 assert.equal(readProfile("מטרה: להבין מה אפשר להציע").goal.reason,"unmapped");
 assert.equal(readProfile("אני רוצה הכנסה נוספת. אני רוצה לשפר את העבודה שלי.").goal.reason,"conflict");
});
