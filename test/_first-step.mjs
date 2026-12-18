// From the first sentence to the first conversation: who gets which question, how many questions, and what is on the screen that asks to act.
// Runs on the approved app.js with the proposed patch (see _proposal.mjs). Nothing here calls a model or leaves the page.
import assert from "node:assert/strict";
import test from "node:test";
import {FIND_BUYER,PAYER_STEP} from "../payer-search.js";
import {walker,toDecision,toReady,skip,P02,HARD,BEFORE,NOT_YET} from "./_walker.mjs";

const TEACHER="אני מורה למתמטיקה בתיכון ורוצה הכנסה נוספת.";
const P10="אני מנהל מוקד שירות של 12 נציגים. כתבתי מאגר תשובות לשאלות החוזרות, וזמן הטיפול הממוצע בשיחה ירד.";
const TWO="עבדתי במחסן של חברת מזון. סידרתי את כל ההזמנות בטבלה אחת, והטעויות ירדו, אבל אחרי חודשיים חזרו לעבוד כמו קודם. אחר כך כתבתי מדריך לעובדים חדשים.";
const SEVERAL="אני עובדת כמנהלת משרד ומכינה נהלים ומדריכים לעובדים חדשים. עשיתי לשכנה מדריך לאקסל והיא ביקשה עוד.";
const USE="לראות מה צריך כדי להרוויח מזה",TOOL="לראות את הכיוון שהכלי מציע",ASKED="כבר ביקשו ממני עזרה בעניין";
// the line about where the person is now; it can be folded, and it must be true either way
const header=w=>w.ev('document.querySelector(".journey-transition")?.textContent||""');
const draft=w=>w.ev('document.querySelector("#j-outreach")?.value||""');
// the order of two things on the page, by position in the document
const before=(w,a,b)=>w.ev(`(()=>{const a=document.querySelector(${JSON.stringify(a)}),b=document.querySelector(${JSON.stringify(b)});return !!(a&&b&&(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING))})()`);
const opened=(w,sel)=>w.ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].map(e=>e.open)`);

test("a person with no story gets one plain question, and whatever they answer leads on",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");
 const ask=async()=>{await w.open("pilot=1");await w.start(TEACHER);assert.equal(await w.view(),"askOne");};
 await ask();assert.match(await w.text("#panel h2"),/מה מבקשים מכם שוב ושוב/);assert.equal(await w.ev('[...document.querySelectorAll("#panel input,#panel textarea,#panel select")].filter(e=>e.checkVisibility()).length'),1,"one field");
 assert.match(await header(w),/לא זיהינו בטקסט דבר אחד מסוים שעשיתם/,"the line above says what really happened");
 await w.click("להמשיך");assert.equal(await w.view(),"askOne");assert.match(await w.text("#panel"),/כתבו משפט אחד, או עברו לשאלה האחרת\./);
 await w.label("במשפט אחד, במילים שלכם","לעבור להם על מכתבים לפני שליחה");await w.click("להמשיך");
 assert.equal(await w.view(),"ownAsked");assert.match(await header(w),/עוד לא ידוע אם מישהו ישלם על זה/);
 assert.match(await w.text(".early-source"),/לעבור להם על מכתבים לפני שליחה/);assert.equal(await w.value("איך הייתם מציעים את זה לאדם אחר?"),"לעבור להם על מכתבים לפני שליחה");
 // A deed typed into the same field is a deed, and is shown as one.
 await ask();await w.label("במשפט אחד, במילים שלכם","בניתי לשכן טבלה לניהול הוצאות, ומאז הוא יודע כמה נשאר לו");await w.click("להמשיך");
 assert.equal(await w.view(),"ownWords");assert.match(await w.text(".early-source"),/בניתי לשכן טבלה לניהול הוצאות/);
 // "Nobody asks me" and the button that says the same lead to the older question, and nothing is made up.
 await ask();await w.label("במשפט אחד, במילים שלכם","אף אחד לא מבקש");await w.click("להמשיך");assert.equal(await w.view(),"clarify");
 await ask();await w.click("לא מבקשים ממני משהו קבוע");assert.equal(await w.view(),"clarify");
 assert.deepEqual(w.b.consoleErrors,[]);
});

test("a text with a deed starts from the person's own sentence, and the tool's ready direction is one press away",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");
 await w.start(P10);assert.equal(await w.view(),"ownWords","the ready direction does not take the place of the person's own");
 assert.match(await w.text(".early-source"),/כתבתי מאגר תשובות לשאלות החוזרות/);assert.ok(await w.sees(TOOL));
 await w.click(TOOL);assert.equal(await w.view(),"resume");
 // Where the tool has no direction of its own there is nothing to offer, and the button is not there.
 await w.open("pilot=1");await w.start(P02);assert.equal(await w.view(),"ownWords");assert.equal(await w.sees(TOOL),false);
 // What went the other way is said beside what went well. Two deeds in one text: one is chosen, the other can be taken instead.
 await w.open("pilot=1");await w.start(TWO);assert.equal(await w.view(),"ownWords");
 assert.match(await w.text(".early-source"),/סידרתי את כל ההזמנות בטבלה אחת/);assert.match(await w.text(".early-source"),/וגם כתבתם[\s\S]*חזרו לעבוד כמו קודם/);
 await w.ev('document.querySelector(".early-others").open=true');await w.click("«כתבתי מדריך לעובדים חדשים");assert.equal(await w.view(),"ownWords");assert.match((await w.text(".early-source .ux-source-text")).split("\n")[0],/^«כתבתי מדריך לעובדים חדשים/);
});

test("between the decision and the first contact only what the answers call for is asked",{skip,timeout:120000},async()=>{
 const w=await walker("pilot=1");
 await toDecision(w);await w.press("input[name=ux-decision][value=check]");
 assert.deepEqual(await w.ev(`[...document.querySelectorAll("#panel button.primary")].filter(e=>e.checkVisibility()).map(e=>e.textContent.trim())`),["לבדוק אם מישהו צריך את זה"],"going on is the one filled button, and finishing is not");
 assert.ok(await w.sees("לסיים עם ההכרעה"));assert.ok(await w.sees("לבחור דרך אחרת לבדיקה"));
 assert.deepEqual(await toReady(w),["buyer","access","demand"],"nobody reported a need: no question about proof or ability yet");
 await toDecision(w,{open:"pilot=1"});
 assert.deepEqual(await toReady(w,{demand:ASKED,support:"כן, יש לי ניסיון רלוונטי"}),["buyer","access","demand","support","ability"],"a reported need: now it matters what the person can show");
 const pilot=await draft(w);assert.match(pilot,/^היי, בניתי תהליך קליטה לעובדים חדשים/,"the story opens the offer too");assert.match(pilot,/בקטן, כדי לראות אם זה עוזר\. מתאים לדבר על מקרה אחד, ולסכם מה כלול\?$/);assert.ok(!/\d/.test(pilot),"no number of the calculation in the draft");
});

test("the question about an audience helps to find one",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");
 const toBuyer=async()=>{await w.press("input[name=ux-decision][value=check]");await w.click("לבדוק אם מישהו צריך את זה");assert.equal(await w.view(),"buyer");};
 await toDecision(w);await toBuyer();
 assert.deepEqual(await opened(w,".demand-hiring"),[false],"a process that employers hire for: closed, one press away");assert.equal(await w.ev('document.querySelectorAll(".payer-search").length'),0);
 await toDecision(w,{open:"pilot=1",text:SEVERAL});await toBuyer();
 assert.equal((await opened(w,".demand-hiring,.payer-search")).length,1,"one way to look, never two");assert.deepEqual(await opened(w,".demand-hiring,.payer-search"),[false]);
});

test("the screen that asks to act shows the step, the whole draft and a date, and folds the rest",{skip,timeout:120000},async()=>{
 const w=await walker("pilot=1");
 await toDecision(w);await toReady(w);
 assert.deepEqual(await opened(w,".early-rest"),[false]);assert.match(await w.text(".early-rest summary"),/לא חובה/);
 assert.ok(await before(w,"#j-outreach",".five-plan"),"first what to say, then when");
 for(const width of [320,390,1280]){
  await w.b.viewport(width,820,1,width<1000);await w.b.settle();assert.equal(await w.ev("innerWidth"),width);
  const box=await w.ev('(e=>({inside:e.scrollHeight,seen:e.clientHeight,width:e.clientWidth}))(document.querySelector("#j-outreach"))');assert.ok(box.inside<=box.seen+1,width+": the end of the message is hidden "+JSON.stringify(box));
  assert.equal(await w.overflow(),0,width+"");
 }
 const notes=await w.text(".draft-note");assert.match(notes,/לקוחים מהטקסט שלכם/);assert.match(notes,/בדקו בחוזה שלכם שמותר לכם/);
 assert.match(await w.text("#panel .fact"),/למי הטיוטה/);
 // Through somebody who can introduce them: the draft is to that person, and says whom to look for.
 await toDecision(w,{open:"pilot=1"});await toReady(w,{access:"אני מכיר/ה מישהו שיכול לחבר אותי"});
 assert.match(await w.text("#panel .fact"),/אדם שאתם מכירים ויכול לחבר אתכם\. מחפשים: מנהלת של רשת חנויות קטנה/);
 assert.match(await draft(w),/עולה לך מישהו שזה קורה אצלו היום\? חשבתי על: מנהלת של רשת חנויות קטנה/);
 assert.deepEqual(w.b.consoleErrors,[]);
});

test("the calculation keeps one line about what is not known in view, and the rest one press away",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");
 await w.start(P02);await w.click(USE);assert.equal(await w.view(),"ways");
 assert.equal(await w.ev('[...document.querySelectorAll(".early-bound")].filter(e=>e.checkVisibility()).length'),1);
 assert.match(await w.text(".early-bound"),/עוד לא ידוע אם מישהו ישלם את זה, ואין לנו מקור למחירי שוק/);
 assert.deepEqual(await opened(w,".early-limits"),[false]);assert.ok(await before(w,".early-bound",".early-limits"));
});

test("when the person tells about another problem, their words become the next thing to check",{skip,timeout:120000},async()=>{
 const w=await walker("pilot=1"),OTHER="אנחנו מאבדים לקוחות כי אף אחד לא עונה בערב";
 await toDecision(w);await toReady(w);await w.ev('document.querySelector(".action-outcome").open=true');await w.click("האדם סיפר על בעיה אחרת");
 assert.ok(await before(w,".early-other",".five-plan"),"first what was heard, then a date");
 await w.click("לבדוק את הבעיה הזאת במקום");assert.match(await w.text(".early-other"),/כתבו במשפט אחד מה הוא סיפר\./);
 await w.label("מה הוא אמר, במילים שלו",OTHER);await w.click("לבדוק את הבעיה הזאת במקום");
 assert.equal(await w.view(),"decision");const panel=await w.text("#panel");assert.ok(panel.includes(OTHER));assert.match(panel,/מה ששמעתם מאדם אחד/);
 await toReady(w,{go:"להמשיך לבדיקה מעשית",demand:"אני מכיר/ה אנשים שחווים את הבעיה"});
 const msg=await draft(w);assert.ok(msg.includes("מוכר לך מצב כזה: «"+OTHER+"»?"),msg);assert.ok(!msg.includes("לפני כן המצב היה כזה"),"what somebody else said is not told as the person's own before");
});

test("somebody asked for the price: with no need reported there is a reminder of the person's own number, and no price field",{skip,timeout:120000},async()=>{
 const w=await walker("pilot=1"),asked=async()=>{await w.ev('document.querySelector(".action-outcome").open=true');await w.click("שאלו אותי כמה זה עולה");};
 const numbers={way:"with",hours:"4",goal:"3000"};
 await toDecision(w,numbers);await toReady(w);await asked();
 assert.equal(await w.ev('document.querySelectorAll(".ready-price").length'),0);assert.match(await w.text("#panel"),/בחשבון שלכם יצא 1,000 ₪ ללקוח \(חישוב\)\. זה מה שאתם צריכים\. מה הקונה ישלם עוד לא ידוע\./);
 // A need was reported before, and the thing itself was not made yet: the price panel opens, and stays empty.
 await toDecision(w,{...numbers,open:"pilot=1"});await toReady(w,{demand:ASKED,support:"כן, יש לי ניסיון רלוונטי",ability:"למדתי כלי AI"});await asked();
 assert.deepEqual(await opened(w,".ready-price"),[true]);assert.equal(await w.ev('document.querySelector("#j-price").value'),"");
 // The small offer names no price, so this is the answer it is most likely to get. A price enters the draft only when the person writes one.
 await toDecision(w,{...numbers,open:"pilot=1"});await toReady(w,{demand:ASKED,support:"כן, יש לי ניסיון רלוונטי"});assert.deepEqual(await opened(w,".ready-price"),[false]);
 assert.match(await draft(w),/בקטן, כדי לראות אם זה עוזר\./);assert.ok(!/\d|₪/.test(await draft(w)),"no number of ours in the draft");
 await asked();assert.deepEqual(await opened(w,".ready-price"),[true]);assert.equal(await w.ev('document.querySelector("#j-price").value'),"");
 assert.equal(await w.ev('document.querySelectorAll("#j-outreach").length'),0,"after an answer there is no first message left to send");
 assert.match(await w.text(".ready-price"),/בחשבון שלכם יצא 1,000 ₪ ללקוח \(חישוב\)\. זה מה שאתם צריכים\. מה הקונה ישלם עוד לא ידוע\./);
});

test("with nobody to talk to, the step is a search the person can do alone",{skip,timeout:120000},async()=>{
 const w=await walker("pilot=1"),links=()=>w.ev('[...document.querySelectorAll(".payer-search a")].map(e=>e.getAttribute("href")).filter(Boolean).map(decodeURIComponent)');
 await toDecision(w,{text:SEVERAL});await toReady(w,{access:"עדיין אין לי אדם מתאים"});
 assert.ok((await w.text(".next-focus")).includes(PAYER_STEP));assert.deepEqual(await opened(w,".payer-search"),[true]);
 const typed=await w.ev('document.querySelector("[id^=payer-words-]").value');assert.ok(typed.length>2);const two=await links();assert.equal(two.length,2);for(const l of two)assert.ok(l.includes(typed.split(" ")[0]),l);
 await w.fill("[id^=payer-words-]","מדריך לאקסל למשרד קטן");for(const l of await links())assert.match(l,/מדריך.לאקסל.למשרד.קטן/);
 await w.fill("[id^=payer-words-]","");assert.deepEqual(await links(),[],"an empty field searches for nothing");
 // No audience at all: the people who turn up in the search are the candidate.
 await toDecision(w,{open:"pilot=1",text:SEVERAL});await toReady(w,{buyer:""});
 assert.ok((await w.text(".next-focus")).includes(FIND_BUYER));assert.deepEqual(await opened(w,".payer-search"),[true]);assert.match(await w.text(".next-focus"),/שאלה לאדם אחד, או חיפוש קצר לבד/);
 assert.equal(await w.net(),0);assert.deepEqual(w.b.consoleErrors,[]);
});

test("from a direction of their own the way back leads to what the person wrote",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");
 for(const back of ["לא מתאים, לחזור לגילוי","לחזור לאפשרויות אחרות"]){
  await toDecision(w,{open:"pilot=1"});await w.click("חזרה לעריכת הכיוון");assert.equal(await w.view(),"offer");
  await w.click(back);assert.equal(await w.view(),"ownWords",back);assert.match(await w.text(".early-source"),/בניתי תהליך קליטה/);
 }
});

test("a question that was left for later is still asked after the file is loaded",{skip,timeout:120000},async()=>{
 const w=await walker("pilot=1");
 await toDecision(w);await w.press("input[name=ux-decision][value=check]");await w.click("לבדוק אם מישהו צריך את זה");assert.equal(await w.view(),"buyer");
 await w.fill("#j-buyer","מנהלת של רשת חנויות קטנה");await w.press("#panel button.primary");await w.click("אני מכיר/ה אדם מהקהל");await w.click(NOT_YET);assert.equal(await w.view(),"ready");
 await w.click("שמירת קובץ להמשך מאותה נקודה");const kept=JSON.parse(await w.ev("window.__blobs.at(-1)"));assert.equal(kept.supportLater,true);
 kept.demand="asked";await w.open("pilot=1");
 await w.act("a place to load the file",`(()=>{const f=document.querySelector("input[type=file][aria-label='טעינת קובץ המשך']");if(!f)return false;for(let d=f.closest("details");d;d=d.parentElement.closest("details"))d.open=true;const t=new DataTransfer();t.items.add(new File([${JSON.stringify(JSON.stringify(kept))}],"m.json",{type:"application/json"}));f.files=t.files;f.dispatchEvent(new Event("change",{bubbles:true}));return true})()`);
 await w.b.settle();assert.equal(await w.view(),"support");
});
