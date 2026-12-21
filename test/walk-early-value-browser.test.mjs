// The two early screens and everything that hangs on them, in a real browser.
// Nothing here calls a model or the network: a request to /api is counted, and the count must stay zero.
import assert from "node:assert/strict";
import test from "node:test";
import {WAYS} from "../economic-scenario.js";
import {walker,toDecision,toReady,skip,OLDER,P02,HARD,BEFORE,NOT_YET} from "./_walker.mjs";
// More walks of the same path. They run in this process, so that only one browser is open for all of them. The name of this file sorts last,
// so that it starts after the older browser tests: beside them the development machine ran short of memory, and an older test that depends on
// Chrome keeping a page in memory failed (decision-log.md, D24).
import "./_older-paths.mjs";
import "./_first-step.mjs";
import "./_told-facts.mjs";

const PLAIN="אני מנהלת משאבי אנוש בחברה של 80 עובדים. בניתי תהליך קליטה לעובדים חדשים עם רשימת משימות ושיחת סוף שבוע ראשון, ומאז פחות עובדים עוזבים בחודש הראשון.";
// "I built this": the deed is there, the thing itself is not, so no wording can be offered.
const POINTER="הצעתי לבעלת סטודיו לפילאטיס לבנות לה מערכת תזכורות, והיא אמרה שזה לא רלוונטי לה. בסטודיו שבו עבדתי בעבר בניתי את זה, והמנויים שחודשו עלו.";
const THOUGHT="אני רוצה להתחיל לעבוד עצמאית ולא יודעת במה. יש לי הרבה ניסיון בארגונים.";
const MONEY=/מובטח|בטוח|תרוויח|צפוי|סיכוי|הסתברות|אחוז|%/;

test("without the new flags the same text gets the same question as before",{skip,timeout:90000},async()=>{
 const w=await walker("");
 for(const q of ["",OLDER,"own=1","econ=c","ux=1&econ=c","own=1&econ=c"]){
  await w.open(q);await w.start(P02);const v=await w.view();
  assert.ok(!["ownWords","ownAsked","askOne","ways"].includes(v),q+" -> "+v);assert.equal(await w.ev('document.querySelectorAll("[class*=early-]").length'),0,q);
 }
 assert.deepEqual(w.b.consoleErrors,[]);
});

test("the first screen gives back the person's own sentence, and asks nothing they must answer",{skip,timeout:90000},async()=>{
 const w=await walker(OLDER+"&own=1&econ=c");
 await w.start(P02);assert.equal(await w.view(),"ownWords");
 const quotes=(await w.text(".early-source .ux-source-text")).split("\n").map(q=>q.replace(/^«|»$/g,""));
 assert.equal(quotes.length,2);for(const q of quotes)assert.ok(P02.includes(q),"not the person's words: "+q);
 assert.match(quotes[0],/^בניתי תהליך קליטה/);assert.match(quotes[1],/פחות עובדים עוזבים/);
 assert.match(await w.text(".early-source"),/לא בדקנו את זה/);
 await w.click("לראות מה צריך כדי להרוויח מזה");assert.equal(await w.view(),"ways","both questions may stay unanswered");
 // No wording of ours: the field is empty, nothing pretends to be a suggestion, and the next press says what is missing.
 const ASK="איך הייתם מציעים את זה לאדם אחר?";
 await w.open(OLDER+"&own=1&econ=c");await w.start(POINTER);assert.equal(await w.view(),"ownWords");assert.equal(await w.value(ASK),"");
 assert.match(await w.text("#panel"),/לא יצא לנו ניסוח מוכן\. כתבו במשפט אחד/);assert.ok(!/הצעה ראשונה לניסוח/.test(await w.text("#panel")));
 await w.click("לראות מה צריך כדי להרוויח מזה");assert.equal(await w.view(),"ownWords","an empty offer does not go on");
 await w.label(ASK,"לבנות מערך תזכורות לסטודיו קטן");assert.match(await w.text("#panel"),/הניסוח שלכם\./);await w.click("לראות מה צריך כדי להרוויח מזה");assert.equal(await w.view(),"ways");
 // A text with no deed in it still gets the question, and nothing is made up.
 await w.open(OLDER+"&own=1&econ=c");await w.start(THOUGHT);assert.equal(await w.view(),"askOne");
 assert.equal(await w.net(),0);assert.deepEqual(w.b.consoleErrors,[]);
});

test("a sentence wrongly taken for what happened afterwards leaves the screen and the first message in one press, and comes back in one",{skip,timeout:120000},async()=>{
 const OFF="זה לא מה שקרה אחר כך",BACK="להחזיר את המשפט",focused="document.activeElement.textContent",told=()=>w.text(".early-source");
 const w=await walker("pilot=1");
 await w.start(P02);assert.match(await told(),/פחות עובדים עוזבים/);
 await w.click(OFF);assert.ok(!/פחות עובדים עוזבים/.test(await told()));assert.match(await told(),/הורדנו את המשפט הזה, והוא לא ייכנס לפנייה\./);
 assert.equal(await w.ev(focused),BACK,"whoever uses a keyboard stays in the same place");
 await w.click(BACK);assert.match(await told(),/פחות עובדים עוזבים/);assert.equal(await w.ev(focused),OFF);
 await w.click(OFF);await w.label(HARD,BEFORE);await w.click("לראות מה צריך כדי להרוויח מזה");await w.click("להמשיך");assert.equal(await w.view(),"decision");
 await toReady(w);const draft=await w.ev('document.getElementById("j-outreach").value');
 assert.match(draft,/בניתי תהליך קליטה/);assert.ok(!/פחות עובדים עוזבים/.test(draft),"taken out, and still in the message: "+draft);
 // Looking at another sentence and coming back does not bring it in again.
 await w.open("pilot=1");await w.start("בניתי טבלת מלאי לחנות פרחים קטנה, ומאז הזרים לא נגמרים להם באמצע השבוע. כתבתי גם מדריך קצר לעובדים חדשים.");
 const first=(await told()).split("\n").find(x=>x.startsWith("«"));assert.match(await told(),/לא נגמרים להם/);await w.click(OFF);
 await w.ev('document.querySelector(".early-others").open=true');await w.click("«כתבתי");assert.ok(!(await told()).includes(first));
 await w.ev('document.querySelector(".early-others").open=true');await w.click(first.slice(0,14));assert.ok((await told()).includes(first));assert.ok(!/לא נגמרים להם/.test(await told()));
 assert.deepEqual(w.b.consoleErrors,[]);
});

test("when Claude was asked and gave nothing, the first screen says so and goes on with the person's own sentence",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");
 const ask=async reply=>{await w.open("pilot=1&model=1");await w.ev(`window.fetch=()=>${reply}`);await w.press("#route-discover");await w.fill("#input",P02);await w.click("לנתח עם Claude");await w.click("אישור ושליחה ל-Claude");for(let i=0;i<50&&await w.view()!=="ownWords";i++)await new Promise(r=>setTimeout(r,60));assert.equal(await w.view(),"ownWords");return w.text("#panel");};
 const json=(body,status=200)=>`Promise.resolve(new Response(${JSON.stringify(body)},{status:${status},headers:{"content-type":"application/json"}}))`;
 for(const bad of [json("{}",503),json("<html>"),json('{"items":"x"}'),'Promise.reject(new TypeError("Failed to fetch"))'])assert.match(await ask(bad),/Claude לא זמין כרגע/,bad);
 const none=await ask(json(JSON.stringify({items:[],reason:"לא כתוב מה השתנה."})));assert.match(none,/Claude קרא את התיאור ולא הציע כיוון\. לא כתוב מה השתנה\./);assert.ok(!/לא זמין/.test(none));
 await w.open("pilot=1");await w.start(P02);assert.ok(!/Claude/.test(await w.text("#panel")),"nothing about Claude when nobody asked it");
 assert.deepEqual(w.b.consoleErrors,[]);
});

test("the calculation answers as the person types, and each number says where it came from",{skip,timeout:90000},async()=>{
 const w=await walker(OLDER+"&own=1&econ=c");
 await w.start(P02);await w.click("לראות מה צריך כדי להרוויח מזה");
 assert.equal(await w.value("סכום רצוי לחודש, ₪"),"3000");assert.equal(await w.value("שעות פנויות בשבוע"),"5");
 assert.match(await w.text(".early-fields"),/מהטקסט שלכם: «[^»]*3,000[^»]*»/);
 assert.equal(await w.ev('document.querySelectorAll("input[name=early-way]:checked").length'),0,"no way is chosen for them");
 const status=()=>w.ev('document.querySelector(".early-answer")?.dataset.status');
 const origins=async atLeast=>{
  const rows=await w.ev('[...document.querySelectorAll(".early-row")].map(r=>[r.querySelector(".early-value").textContent,r.querySelector(".early-kind")?.textContent||""])');
  assert.ok(rows.length>=atLeast,"numbers on the screen: "+rows.length);for(const [v,k] of rows)assert.ok(["כתבתם","חישוב","הנחה, אפשר לשנות","מקור"].includes(k),v+" has no origin");
 };
 await origins(9);
 await w.press("input[name=early-way][value=with]");assert.equal(await status(),"unknown_time");
 const asked=()=>w.ev('[...document.querySelectorAll("label")].some(e=>e.checkVisibility()&&e.textContent==="כמה שעות בחודש ילכו על חיפוש לקוחות?")');
 assert.equal(await asked(),false,"the second question waits for the first answer");
 await w.label("כמה שעות עבודה לוקח לקוח אחד?","4");assert.equal(await status(),"work_only");assert.match(await w.text(".early-answer"),/12 מתוך 21\.6[\s\S]*נשארות 9\.6 שעות/);assert.equal(await asked(),true);
 assert.match(await w.text(".early-answer"),/כל אחד מ-3 לקוחות צריך לשלם 1,000 ₪ על 4 שעות עבודה שלכם, 250 ₪ לשעה[\s\S]*36 לקוחות חדשים בשנה[\s\S]*לא נבדק מול קונה/);
 await w.label("כמה שעות בחודש ילכו על חיפוש לקוחות?","5");assert.equal(await status(),"fits");assert.match(await w.text(".early-answer"),/כולל חיפוש לקוחות: 17 מתוך 21\.6/);await w.label("כמה שעות בחודש ילכו על חיפוש לקוחות?","");
 await w.label("הוצאה לכל לקוח, ₪","500");assert.equal(await status(),"short");assert.match(await w.text(".early-answer"),/6 לקוחות באותו מחיר/);await w.label("הוצאה לכל לקוח, ₪","");
 // The sentence that will carry their name is shown before the button that takes it.
 assert.match(await w.text(".early-named"),/^להצעה שלכם יתווסף: «בליווי אישי»\.$/);
 await w.label("כמה שעות עבודה לוקח לקוח אחד?","12");assert.equal(await status(),"over_time");assert.ok(!/צריך לשלם|מספיקות/.test(await w.text(".early-answer")),"hours that are not there are not followed by a price to ask for");
 await w.label("הוצאה לכל לקוח, ₪","1200");await w.label("כמה שעות עבודה לוקח לקוח אחד?","4");assert.equal(await status(),"loss");
 await w.label("הוצאה לכל לקוח, ₪","");await w.label("סכום רצוי לחודש, ₪","בערך אלפיים");
 assert.equal(await w.ev('document.querySelector(".early-hint[data-wrong=true]")?.textContent'),"כאן כותבים מספר אחד, בלי טווח, בלי מינוס ובלי מילים.");
 assert.ok(!/3,000/.test(await w.text(".early-ways")),"a sum that could not be read is not used");
 await w.label("סכום רצוי לחודש, ₪","3000");
 // What an empty field stands for changes once there is a price, and the line under it says so.
 const empty=()=>w.ev('[...document.querySelectorAll(".early-field")].find(f=>f.querySelector("label").textContent==="לקוחות בחודש").querySelector(".early-hint").textContent');
 assert.equal(await empty(),"אם משאירים ריק: 3, כדוגמה.");await w.label("מחיר לכל לקוח, ₪","500");assert.equal(await empty(),"אם משאירים ריק: יחושב מהסכום ומהמחיר שכתבתם.");assert.match(await w.text(".early-answer"),/שעות עבודה בחודש:?\s*24/);
 await w.label("מחיר לכל לקוח, ₪","");assert.equal(await empty(),"אם משאירים ריק: 3, כדוגמה.");
 await origins(4);
 const all=await w.text("#panel");assert.ok(!MONEY.test(all),"no promise and no probability");assert.match(all,/אין לנו מקור למחירי שוק/);assert.match(all,/לא תחזית/);
 assert.equal(await w.net(),0);assert.deepEqual(w.b.consoleErrors,[]);
});

test("three links, three amounts of detail",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");
 const fields=()=>w.ev('[...document.querySelectorAll(".early-fields")][0]?.querySelectorAll("input").length||0');
 await w.start(PLAIN);await w.click("לראות מה צריך כדי להרוויח מזה");assert.equal(await w.view(),"ways");assert.equal(await fields(),2);
 assert.equal(await w.value("סכום רצוי לחודש, ₪"),"","nothing is filled in for a person who wrote no sum");
 await w.open("pilot=1&econ=b");await w.start(PLAIN);await w.click("לראות מה צריך כדי להרוויח מזה");assert.equal(await fields(),1);assert.ok(!/שעות פנויות/.test(await w.text("#panel")));
 await w.open("pilot=1&econ=a");await w.start(PLAIN);await w.click("לבדוק את הכיוון הזה");assert.equal(await w.view(),"decision");assert.equal(await w.ev('document.querySelectorAll(".early-plan").length'),0);
 const address=await w.ev("location.search");assert.ok(!/model|measure|demo/.test(address),address);
 assert.equal(await w.net(),0);assert.deepEqual(w.b.consoleErrors,[]);
});

test("one missing sentence is asked in place, and the first step never carries the price",{skip,timeout:120000},async()=>{
 const w=await walker("pilot=1");
 await w.start(P02);await w.click("לראות מה צריך כדי להרוויח מזה");await w.press("input[name=early-way][value=with]");await w.label("כמה שעות עבודה לוקח לקוח אחד?","4");await w.click("להמשיך עם");
 assert.equal(await w.view(),"decision");assert.match(await w.text(".early-plan"),/כל אחד מ-3 לקוחות צריך לשלם 1,000 ₪ על 4 שעות עבודה שלכם/);assert.match(await w.text("#panel"),/המשפט שלכם, בניסוח שאישרתם, ועם הדרך שבחרתם/);await w.press("input[name=ux-decision][value=check]");
 assert.equal(await w.ev('[...document.querySelectorAll("#panel button")].some(e=>e.checkVisibility()&&e.textContent.trim()==="לבדוק אם מישהו צריך את זה")'),false,"no way on before there is a question to ask");
 await w.label("מה היה קשה לפני כן?","כל מנהל קלט אחרת ועובדים עזבו");
 await toReady(w);
 const draft=await w.ev('document.getElementById("j-outreach").value');assert.ok(draft.includes("לפני כן כל מנהל קלט אחרת ועובדים עזבו."));assert.ok(!/₪|שקל|\d/.test(draft),"no number in the message: "+draft);
 assert.equal(await w.ev('!!document.querySelector("#j-price,.ready-price")'),false,"no price step before a reported need, not even a closed one");assert.ok(!/בחשבון שלכם יצא/.test(await w.ev('document.getElementById("panel").textContent')));
 // What can be reported afterwards, and what each answer teaches.
 await w.ev('document.querySelector(".action-outcome").open=true');const list=await w.text(".action-outcome");
 for(const x of ["עוד מחכים","התקבלה תשובה","עוצרים כאן","נקבעה שיחה","בחרתי לעצור כאן"])assert.ok(list.includes(x),x);assert.ok(!list.includes("התקבל תשלום"));
 await w.click("פניתי, עדיין אין תשובה");assert.match(await w.text("#panel"),/מה זה מלמד[\s\S]*אי אפשר ללמוד[\s\S]*מה לקחת לפעם הבאה/);
 // A date goes into a file that a calendar can open. Nothing is sent.
 // The day is a week from now: a fixed day stopped being saved on the morning it passed.
 await w.fill("#five-day",new Date(Date.now()+7*864e5).toISOString().slice(0,10));await w.fill("#five-time","10:30");await w.click("לשמור מועד ביומן");
 const file=await w.ev("window.__blobs.at(-1)");assert.ok(file.startsWith("BEGIN:VCALENDAR\r\n")&&file.endsWith("END:VCALENDAR\r\n"));assert.ok(!file.includes("\\r"));
 await w.click("שמירת מפת ההזדמנות");const map=await w.ev("window.__blobs.at(-1)");
 assert.ok(map.includes("חשבון שלכם, לא תחזית ולא מחיר שנאמר לקונה."));assert.match(map,/מחיר לכל לקוח: 1,000 ₪ \(חישוב\)/);assert.match(map,/מה לקחת לפעם הבאה/);
 assert.equal(await w.net(),0);assert.deepEqual(w.b.consoleErrors,[]);
});

test("a reported need opens the price step: the field stays empty and the reminder says whose number it is",{skip,timeout:120000},async()=>{
 const w=await walker("pilot=1");
 await w.start(P02);await w.label(HARD,BEFORE);await w.click("לראות מה צריך כדי להרוויח מזה");await w.press("input[name=early-way][value=with]");await w.click("להמשיך עם");
 // A hardship the person told us about is not "possible value": it keeps the name of what it is.
 const shown=await w.text("#panel");assert.match(shown,/הקושי שתיארתם\s*כל מנהל קלט אחרת ועובדים עזבו/);assert.ok(!shown.includes("ערך אפשרי"));
 await toReady(w,{demand:"כבר ביקשו ממני עזרה בעניין"});await w.ev('document.querySelector(".ready-price").open=true');
 assert.equal(await w.ev('document.getElementById("j-price").value'),"");assert.match(await w.text(".ready-price"),/1,000 ₪ ללקוח \(חישוב\)\. זה מה שאתם צריכים\. מה הקונה ישלם עוד לא ידוע/);
 const draft=await w.ev('document.getElementById("j-outreach").value');assert.ok(!/1,000|₪/.test(draft));
 assert.match(draft,/^היי, ביקשת ממני פעם עזרה, ורציתי לשאול איך זה אצלך היום\./);assert.ok(draft.includes("לפני כן "+BEFORE+"."),draft);assert.match(await w.text(".next-focus"),/קודם עם מי שכבר ביקש מכם עזרה/);
 assert.deepEqual(w.b.consoleErrors,[]);
});

test("the file kept for later brings back the same screen, with the way and the numbers",{skip,timeout:120000},async()=>{
 const w=await walker("pilot=1");
 const load=async body=>{
  await w.open("pilot=1");
  await w.act("a place to load the file",`(()=>{const f=document.querySelector("input[type=file][aria-label='טעינת קובץ המשך']");if(!f)return false;for(let d=f.closest("details");d;d=d.parentElement.closest("details"))d.open=true;const t=new DataTransfer();t.items.add(new File([${JSON.stringify(body)}],"m.json",{type:"application/json"}));f.files=t.files;f.dispatchEvent(new Event("change",{bubbles:true}));return true})()`);
  for(let i=0;i<40&&await w.view()!=="ready";i++)await new Promise(r=>setTimeout(r,50));
  assert.equal(await w.view(),"ready");
 };
 await w.start(P02);await w.label(HARD,BEFORE);await w.click("לראות מה צריך כדי להרוויח מזה");await w.press("input[name=early-way][value=with]");await w.label("כמה שעות עבודה לוקח לקוח אחד?","4");await w.click("להמשיך עם");
 await toReady(w);
 const all='document.querySelectorAll("#panel details").forEach(d=>d.open=true)';await w.ev(all);const before=await w.text("#panel");
 await w.click("שמירת קובץ להמשך מאותה נקודה");const kept=await w.ev("window.__blobs.at(-1)");
 await load(kept);await w.ev(all);assert.equal(await w.text("#panel"),before);
 await w.click("חזרה לסיכום ההכרעה");await w.click("לשנות את החשבון");
 assert.equal(await w.value("סכום רצוי לחודש, ₪"),"3000");assert.equal(await w.value("כמה שעות עבודה לוקח לקוח אחד?"),"4");assert.equal(await w.ev('document.querySelector("input[name=early-way]:checked").value'),"with");
 // A file someone changed by hand: numbers that cannot be read are dropped, never shown.
 for(const odd of ["text",[1,2],{goal:"הרבה",way:"none",rows:"x"}]){
  await load(JSON.stringify({...JSON.parse(kept),econ:odd}));await w.ev(all);const t=await w.text("#panel");assert.ok(!/NaN|undefined|Infinity|\[object/.test(t),JSON.stringify(odd));
  await w.click("חזרה לסיכום ההכרעה");await w.click("לפתוח את החשבון");assert.equal(await w.view(),"ways");assert.ok(!/NaN|undefined|Infinity|\[object/.test(await w.text("#panel")));
 }
 assert.equal(await w.net(),0);assert.deepEqual(w.b.consoleErrors,[]);
});

test("changing the direction keeps the numbers and says so",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");
 await w.start(P02);await w.click("לראות מה צריך כדי להרוויח מזה");await w.press("input[name=early-way][value=for]");await w.label("כמה שעות עבודה לוקח לקוח אחד?","9");await w.click("להמשיך עם");
 await w.press("input[name=ux-decision][value=revise]");await w.click("לדייק את הכיוון");await w.fill("#j-deliverable","לבנות סדר קליטה לחנויות קטנות");await w.click("זה כיוון שאני רוצה לבדוק");
 assert.equal(await w.view(),"ways");assert.equal(await w.value("סכום רצוי לחודש, ₪"),"3000");assert.equal(await w.value("כמה שעות עבודה לוקח לקוח אחד?"),"9");
 assert.equal(await w.text(".early-note"),"שיניתם את הכיוון. המספרים שכתבתם קודם נשמרו, כדאי לבדוק שהם עדיין נכונים.");
 await w.click("להמשיך עם");assert.match(await w.text("#panel"),/לבנות סדר קליטה לחנויות קטנות/);
 assert.deepEqual(w.b.consoleErrors,[]);
});

test("the new screens fit from 320 to 1920, can be used from the keyboard, and every control has a name",{skip,timeout:180000},async()=>{
 const w=await walker("pilot=1");
 for(const width of [320,360,390,430,768,1024,1366,1920]){
  const size={width,height:width<768?740:900,mobile:width<768};await w.b.open("pilot=1",size);
  await w.start(P02);assert.equal(await w.overflow(),0,"own words "+width);
  await w.click("לראות מה צריך כדי להרוויח מזה");await w.press("input[name=early-way][value=with]");await w.label("כמה שעות עבודה לוקח לקוח אחד?","4");
  await w.ev('[...document.querySelectorAll("#panel details")].forEach(d=>d.open=true)');assert.equal(await w.overflow(),0,"ways "+width);
  await w.click("להמשיך עם");await w.press("input[name=ux-decision][value=check]");assert.equal(await w.overflow(),0,"decision "+width);
 }
 await w.b.open("pilot=1",{width:390,height:820,mobile:true});await w.start(P02);
 const focus=()=>w.ev('(()=>{const a=document.activeElement;return a.tagName+"|"+(a.name||a.textContent.trim().slice(0,30))})()');
 assert.match(await focus(),/^H2\|/,"a new screen starts at its title");
 await w.click("לראות מה צריך כדי להרוויח מזה");assert.match(await focus(),/^H2\|/);
 for(let i=0;i<3;i++)await w.b.key("Tab","Tab",9);assert.equal(await focus(),"INPUT|early-way");
 await w.b.key(" ","Space",32);await w.b.settle();assert.equal(await w.ev('document.querySelector("input[name=early-way]:checked")?.value'),"for");
 await w.b.key("ArrowDown","ArrowDown",40);await w.b.settle();assert.equal(await w.ev('document.querySelector("input[name=early-way]:checked")?.value'),"with");
 const outline=await w.ev('(()=>{const c=document.activeElement.closest(".early-way"),a=getComputedStyle(document.activeElement),b=getComputedStyle(c);return [a.outlineStyle,b.outlineStyle].some(x=>x!=="none")})()');assert.ok(outline,"the focused choice is marked");
 // Names as assistive technology reads them.
 await w.b.send("Accessibility.enable");const {nodes}=await w.b.send("Accessibility.getFullAXTree");
 const controls=nodes.filter(n=>!n.ignored&&["textbox","radio","button","checkbox"].includes(n.role?.value));assert.ok(controls.length>=8,String(controls.length));
 for(const n of controls)assert.ok(n.name?.value?.trim(),n.role.value+" without a name");
 assert.deepEqual(controls.filter(n=>n.role.value==="radio").map(n=>n.name.value.trim()),WAYS.map(x=>x.label),"each choice is read by its own label");
 const ids=await w.ev('(()=>{const a=[...document.querySelectorAll("[id]")].map(e=>e.id);return a.filter((x,i)=>a.indexOf(x)!==i)})()');assert.deepEqual(ids,[],"ids are used once");
 const broken=await w.ev('[...document.querySelectorAll("#panel [aria-describedby],#panel [aria-labelledby]")].flatMap(e=>((e.getAttribute("aria-describedby")||"")+" "+(e.getAttribute("aria-labelledby")||"")).trim().split(/\\s+/)).filter(i=>i&&!document.getElementById(i))');assert.deepEqual(broken,[]);
 assert.deepEqual(w.b.consoleErrors,[]);
});
