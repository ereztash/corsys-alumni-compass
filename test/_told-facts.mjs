// What a person already told is used where it helps, in their own words, and nothing is added to it. In a real browser, on the proposed app.js.
// All texts here are made up.
import assert from "node:assert/strict";
import test from "node:test";
import {walker,toDecision,toReady,skip,P02,HARD,NOT_YET} from "./_walker.mjs";

const PAID="אני מזכירה במרפאת שיניים. כתבתי למרפאה הודעות תזכורת לתורים בווטסאפ והודעה למי שלא הגיע, ואז רופא מהקומה למעלה ביקש שאעשה גם לו ושילם לי 600 שקל. מאז עוד מישהי שאלה אותי על זה.";
const WARD="אני אחות בפנימית 11 שנה. עשינו אצלנו דף להעברת משמרת כי כל אחת כתבה אחרת ודברים התפספסו. מחפשת משהו מהצד ואין לי מושג למי זה יכול לעניין.";
const FRIEND="סיימתי קורס אוטומציה. בניתי לעסק של חברה טופס לידים שנכנס לגיליון ושולח תזכורת, ומאז היא לא מפספסת פניות.";
const ASKED="אני מורה למתמטיקה כבר 15 שנה. אני רוצה לעבוד גם עצמאית ולא יודעת מה להציע.";
const HOURS="כמה שעות עבודה לוקח לקוח אחד?",SEARCH="כמה שעות בחודש ילכו על חיפוש לקוחות?",ALREADY="כמה כבר שילמו לכם על עבודה כזאת, ₪",CHANGE="מה היה צריך להשתנות כדי שתחזרו לזה? (לא חובה)";
const ways=async(w,text,{goal,week,way,hours,search,hard=""})=>{
 await w.start(text);if(hard)await w.label(HARD,hard);await w.click("לראות מה צריך כדי להרוויח מזה");
 await w.label("סכום רצוי לחודש, ₪",goal);await w.label("שעות פנויות בשבוע",week);
 if(way){await w.press(`input[name=early-way][value=${way}]`);if(hours)await w.label(HOURS,hours);if(search)await w.label(SEARCH,search);}
};
const onScreen=(w,label)=>w.ev(`[...document.querySelectorAll("#panel label")].some(e=>e.checkVisibility()&&e.textContent.trim()===${JSON.stringify(label)})`);
const copy=async w=>{await w.click("לסיים עם ההכרעה");await w.click("להוריד עותק של ההכרעה");await new Promise(r=>setTimeout(r,60));return w.ev("window.__blobs.at(-1)");};

test("a sum somebody already paid is used for the hours there are, stays marked as theirs, and goes into no draft and no price",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");await ways(w,PAID,{goal:"2500",week:"5",way:"ready",hours:"5",search:"1",hard:"התקשרתי לכולם ערב לפני וחצי לא ענו"});
 const line=/במחיר שכבר שילמו לכם, 600 ₪ \(כתבתם\)[\s\S]*4 לקוחות, שהם 2,400 ₪ בחודש[\s\S]*זה תשלום אחד\. הוא לא אומר מה אחרים ישלמו\./;
 assert.match(await w.text(".early-answer"),line);assert.equal(await w.value(ALREADY),"600");
 assert.ok(await w.ev('[...document.querySelectorAll(".early-hint")].some(e=>e.textContent.includes("«שילם לי 600 שקל»"))'),"the field says which words it came from");
 await w.label(ALREADY,"");assert.ok(!/שכבר שילמו/.test(await w.text(".early-answer")),"an empty field says nothing");
 await w.label(ALREADY,"900");assert.match(await w.text(".early-answer"),/900 ₪ \(כתבתם\)/);await w.label(ALREADY,"600");
 await w.click("להמשיך");assert.equal(await w.view(),"decision");assert.match(await w.text(".early-plan"),line);
 const open=await w.text("#panel");assert.match(open,/מה בדיוק צריך מי שכבר ביקש מכם, ומתי\?/);assert.match(open,/כתבתם: «שילם לי 600 שקל» וגם «עוד מישהי שאלה אותי על זה»\. עוד לא ידוע אם גם מי שביקש ישלם\./);assert.ok(!/חסר מידע על מי/.test(open));
 await toReady(w,{buyer:"מרפאות שיניים קטנות",demand:"מישהו כבר שילם לי על עבודה דומה",support:"כן, יש לי ניסיון רלוונטי"});
 const draft=await w.ev('document.querySelector("#j-outreach").value');assert.ok(!/\d|₪|שקל/.test(draft),draft);assert.match(await w.text(".draft-note"),/הסכום שכתבתם שקיבלתם לא נכנס לטיוטה/);
 assert.equal(await w.ev('document.querySelector("#j-price")?.value??""'),"","the sum never becomes the price");
 await w.press(".stage-reason summary");const why=await w.text(".stage-reason");assert.match(why,/סיפרתם שמישהו כבר שילם לכם על עבודה דומה/);assert.ok(!/סיפרתם שכבר ביקשו מכם/.test(why),"a payment and a request are not mixed");
 // Somebody asks how much: the person sees what was really paid and what the hours ask for, and the field is still empty.
 const REMINDER=/על עבודה כזאת כבר שילמו לכם 600 ₪ \(כתבתם\)\. כדי להגיע לסכום שרציתם בשעות שיש לכם צריך 625 ₪ ללקוח \(חישוב\)\. זה מה שאתם צריכים\. מה הקונה ישלם עוד לא ידוע\./;
 await w.press(".action-outcome summary");await w.click("שאלו אותי כמה זה עולה");
 assert.match(await w.text(".ready-price"),REMINDER);assert.ok(!/209/.test(await w.text(".ready-price")),"a price that does not fit in the hours is not offered again");
 assert.equal(await w.ev('document.querySelector("#j-price").value'),"");
 await w.click("חזרה לסיכום ההכרעה");await w.press("input[name=ux-decision][value=check]");const text=await copy(w);assert.match(text,/600 ₪ \(כתבתם\)/);
 assert.equal(await w.net(),0);assert.deepEqual(w.b.consoleErrors,[]);
});

test("people who already ask are the first place to look, and nobody is said to have paid",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");await w.start(ASKED);assert.equal(await w.view(),"askOne");
 await w.label("מה מבקשים מכם שוב ושוב?","הורים מבקשים ממני עזרה לפני בגרות").catch(()=>w.fill("#panel textarea","הורים מבקשים ממני עזרה לפני בגרות"));await w.click("להמשיך");
 await w.label("מה קשה להם, לפי מה שהם אומרים? (אפשר גם אחר כך)","תלמידים נלחצים לפני מבחן");await w.click("לראות מה צריך כדי להרוויח מזה");await w.click("להמשיך");assert.equal(await w.view(),"decision");
 const open=await w.text("#panel");assert.match(open,/למי מאלה שכבר פנו אליכם כדאי לחזור קודם\?/);assert.match(open,/עוד לא ידוע אם מישהו ישלם על זה/);assert.ok(!/שכבר שילם|חסר מידע על מי/.test(open));
 await w.press("input[name=ux-decision][value=check]");await w.click("לבדוק אם מישהו צריך את זה");
 for(let i=0;i<4&&await w.view()!=="buyer";i++)await w.click("אני רוצה קודם להבין מה הלקוח צריך");
 assert.match(await w.text(".early-like"),/^כתבתם שכבר מבקשים מכם את זה\. כדאי להתחיל ממי שביקש\./);assert.equal(await w.ev('document.querySelector("#j-buyer").value'),"");
 await w.fill("#j-buyer","הורים של תלמידים לפני בגרות");await w.press("#panel button.primary");
 for(let i=0;i<5&&await w.view()!=="ready";i++)await w.click({access:"אני מכיר/ה אדם מהקהל שיכול לדבר איתי",demand:"כבר ביקשו ממני עזרה בעניין",support:"אני רוצה קודם להבין מה הלקוח צריך",ability:"כבר הפקתי תוצר דומה בעצמי"}[await w.view()]);
 assert.ok(!/שכבר שילמו לכם|שמישהו כבר שילם/.test(await w.text("#panel")));assert.deepEqual(w.b.consoleErrors,[]);
});

test("stopping or waiting asks what would have to change, and the answer goes into the copy only with that decision",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1"),words="אם אמצא אחות ראשית שמחפשת דבר כזה";
 for(const [choice,kept] of [["stop",true],["hold",true],["check",false]]){
  await w.open("pilot=1");await w.start(WARD);await w.click("לראות מה צריך כדי להרוויח מזה");await w.click("להמשיך");assert.equal(await w.view(),"decision");
  assert.equal(await onScreen(w,CHANGE),false,"nobody is asked before they decide");
  for(const c of ["check","revise"]){await w.press(`input[name=ux-decision][value=${c}]`);assert.equal(await onScreen(w,CHANGE),false,c);}
  for(const c of ["hold","stop"]){await w.press(`input[name=ux-decision][value=${c}]`);assert.equal(await onScreen(w,CHANGE),true,c);}
  await w.label(CHANGE,words);await w.press(`input[name=ux-decision][value=${choice}]`);
  const text=await copy(w);assert.equal(text.includes("מה היה צריך להשתנות כדי שאחזור לזה: "+words),kept,choice);
 }
 assert.equal(await w.net(),0);assert.deepEqual(w.b.consoleErrors,[]);
});

test("the reason a person gave becomes the first answer about what was hard, and they can change it",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");await w.start(WARD);
 assert.equal(await w.value(HARD),"כל אחת כתבה אחרת ודברים התפספסו");assert.match(await w.text("#panel"),/לקחנו את זה מהמשפט שלכם\. אפשר לתקן\./);
 await w.label(HARD,"דברים נפלו בין המשמרות");await w.click("לראות מה צריך כדי להרוויח מזה");await w.click("להמשיך");assert.match(await w.text("#panel"),/דברים נפלו בין המשמרות/);
 await w.open("pilot=1");await w.start(P02);assert.equal(await w.value(HARD),"","without a reason in the text the field is empty");assert.ok(!/לקחנו את זה מהמשפט שלכם/.test(await w.text("#panel")));
});

test("an idea whom to approach is a button next to an empty field, and it says it is only an idea",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1"),toBuyer=async text=>{await w.open("pilot=1");await w.start(text);if(!await w.value(HARD))await w.label(HARD,"פניות היו נעלמות בוואטסאפ");await w.click("לראות מה צריך כדי להרוויח מזה");await w.click("להמשיך");
  await w.press("input[name=ux-decision][value=check]");await w.click("לבדוק אם מישהו צריך את זה");for(let i=0;i<3&&await w.view()!=="buyer";i++)await w.click("אני רוצה קודם להבין מה הלקוח צריך");assert.equal(await w.view(),"buyer");};
 const field=()=>w.ev('document.querySelector("#j-buyer").value'),blocked=()=>w.ev('document.querySelector("#panel button.primary").disabled');
 await toBuyer(WARD);assert.equal(await field(),"");assert.equal(await blocked(),true);
 const box=await w.text(".early-like");assert.match(box,/^כתבתם «העברת משמרת»\. אפשר להתחיל ממי שעובד במקום דומה:/);assert.match(box,/זה רעיון שלנו\. עוד לא ידוע אם הם צריכים את זה\.$/);
 await w.press(".early-like button");assert.match(await field(),/^מי שאחראי על הצוות/);assert.equal(await blocked(),false);
 const ideas=()=>w.ev('[...document.querySelectorAll(".early-like button")].map(b=>b.textContent)');
 // Somebody paid and nobody else is mentioned: the one who paid comes first. When somebody else asked, that sentence is quoted and has its own button.
 await toBuyer(PAID.replace(" מאז עוד מישהי שאלה אותי על זה.",""));assert.match(await w.text(".early-like"),/^כתבתם שכבר שילמו לכם\. כדאי להתחיל ממי ששילם/);assert.deepEqual(await ideas(),["מי שמנהל מרפאת שיניים אחרת"],"the same clinic named twice is one idea");assert.equal(await field(),"");
 await toBuyer(PAID);assert.match(await w.text(".early-like"),/^כתבתם: «עוד מישהי שאלה אותי על זה»\. כדאי להתחיל משם\./);assert.deepEqual(await ideas(),["מי שכבר ביקש ממני את זה","מי שמנהל מרפאת שיניים אחרת"]);assert.equal(await field(),"");
 await toBuyer(FRIEND);assert.equal(await w.ev('document.querySelectorAll(".early-like").length'),0,"no place word, nobody who asked: nothing is made up");
});

test("work done for an employer gets one line about the contract, other work does not",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1"),line="אם עשיתם את זה במקום העבודה, בדקו בחוזה שמותר לכם להציע את זה לאחרים.";
 await w.start(WARD);await w.click("לראות מה צריך כדי להרוויח מזה");await w.click("להמשיך");assert.equal(await w.text(".early-employer"),line);
 await w.open("pilot=1");await w.start(FRIEND);await w.click("לראות מה צריך כדי להרוויח מזה");await w.click("להמשיך");assert.equal(await w.view(),"decision");assert.equal(await w.ev('document.querySelectorAll(".early-employer").length'),0);
});

// Words and numbers a person sees at once, with a way and both hours written. This person: 274 and 21. Another one, who was paid before: 271 and 19, down from 340 and 26.
const LIMIT=[290,24];
test("once a way is chosen the other two close, the chosen one stays in its place, and the screen stays short",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1",{size:{width:390,height:844,mobile:true}});await ways(w,P02,{goal:"3000",week:"5"});
 const rows=()=>w.ev('[...document.querySelectorAll(".early-way")].map(c=>c.querySelectorAll(".early-row").length)');
 assert.deepEqual(await rows(),[3,3,3],"all three are laid out until one is chosen");
 // A browser that does not keep the place by itself, like the one on an iPhone.
 const moved=await w.ev(`(()=>{document.documentElement.style.overflowAnchor="none";const c=document.querySelectorAll(".early-way")[2];c.scrollIntoView({block:"center"});const at=c.getBoundingClientRect().top;c.querySelector("input").click();return Math.round(c.getBoundingClientRect().top-at)})()`);
 assert.ok(Math.abs(moved)<=2,"the chosen way moved by "+moved);
 let shown=await rows();assert.deepEqual(shown.slice(0,2),[0,0]);assert.ok(shown[2]>=2);
 await w.press("input[name=early-way][value=with]");shown=await rows();assert.deepEqual([shown[0],shown[2]],[0,0]);assert.ok(shown[1]>=2,"another way opens with one press");
 await w.label(HOURS,"4");await w.label(SEARCH,"4");
 assert.ok(!/סך התשלומים בחודש/.test(await w.text(".early-answer")),"their own sum is not repeated as a result");
 const size=await w.ev(`(()=>{const t=[...document.querySelectorAll("#panel *")].filter(e=>e.checkVisibility()).flatMap(e=>[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent)).join(" ");return [t.split(/\\s+/).filter(Boolean).length,(t.match(/\\d[\\d,.]*/g)||[]).length]})()`);
 assert.ok(size[0]<=LIMIT[0]&&size[1]<=LIMIT[1],"words and numbers on the screen: "+size.join(", "));
 await w.label("מחיר לכל לקוח, ₪","500");assert.match(await w.text(".early-answer"),/סך התשלומים בחודש/,"with a typed price the sum is a result");
});

const TOLD="אני מכונאי במוסך בחולון כבר 12 שנה. לפני חודש שכנה ביקשה שאבוא איתה לבדוק קיה יד 2 לפני שהיא קונה, מצאתי נזילת שמן והיא שילמה לי 300 שקל. מאז עוד שניים ביקשו ממני אותו דבר.";
test("work that was asked for and paid for opens the story, and what was really paid comes before a number that rests on an assumption",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");await ways(w,TOLD,{goal:"8000",week:"4",way:"for",hours:"2",search:"2",hard:"אנשים קונים רכב בלי לדעת מה יש בו"});
 const answer=await w.text(".early-answer"),paid=answer.indexOf("במחיר שכבר שילמו לכם, 300 ₪ (כתבתם)"),assumed=answer.indexOf("נשאר לכל שעה");
 assert.ok(paid>=0&&assumed>paid,answer);
 await w.click("להמשיך");assert.equal(await w.view(),"decision");
 // Whoever wants another direction is told which number does not fit, in a whole sentence.
 await w.press("input[name=ux-decision][value=revise]");await w.click("לסיים עם ההכרעה");
 assert.match(await w.text("#panel"),/ההכרעה שלכם: אני רוצה לשנות או לדייק את הכיוון\. לפי החשבון שלכם: במחיר שכבר שילמו לכם, 300 ₪ \(כתבתם\), השעות שלכם מספיקות ל-7 לקוחות, שהם 2,100 ₪ בחודש: 5,900 ₪ פחות מהסכום שכתבתם\./);
 // The own words, and the others who asked.
 await w.open("pilot=1");await w.start(TOLD);assert.equal(await w.view(),"ownWords");
 const own=await w.text("#panel");for(const t of ["מה ביקשו מכם, ושילמו עליו","«שכנה ביקשה שאבוא איתה לבדוק קיה יד 2 לפני שהיא קונה»","מי עוד פנה אליכם","«עוד שניים ביקשו ממני אותו דבר»"])assert.ok(own.includes(t),t);
 // Naming the one who asked is the person's own press. Until then the field is empty and the way on is closed.
 await w.label(HARD,"אנשים קונים רכב בלי לדעת מה יש בו");await w.click("לראות מה צריך כדי להרוויח מזה");await w.click("להמשיך");await w.press("input[name=ux-decision][value=check]");await w.click("לבדוק אם מישהו צריך את זה");
 for(let i=0;i<3&&await w.view()!=="buyer";i++)await w.click("אני רוצה קודם להבין מה הלקוח צריך");
 const field=()=>w.ev('document.querySelector("#j-buyer").value'),closed=()=>w.ev('document.querySelector("#panel button.primary").disabled');
 assert.match(await w.text(".early-like"),/^כתבתם: «עוד שניים ביקשו ממני אותו דבר»\. כדאי להתחיל משם\./);assert.equal(await field(),"");assert.equal(await closed(),true);
 await w.click("מי שכבר ביקש ממני את זה");assert.equal(await field(),"מי שכבר ביקש ממני את זה");assert.equal(await closed(),false);assert.deepEqual(w.b.consoleErrors,[]);
});

test("whoever wrote about a payment or about requests is asked about exactly that, and no screen says that nothing happened",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");
 for(const [text,title,quoted,answer,basis] of [
  ["אני חשמלאי. כבר שילמו לי 400 שקל ועוד שניים ביקשו ממני אותו דבר.","על מה שילמו לכם?","«שילמו לי 400 שקל»","תיקון של לוח חשמל ישן","כתבתם: «שילמו לי 400 שקל». עוד לא כתבתם מה עשיתם בשביל זה."],
  ["אני מכונאי רכב. חברים שואלים אם אעשה גם להם.","מה בדיוק ביקשו מכם?","«חברים שואלים אם אעשה גם להם»","לבדוק רכב לפני קנייה","כתבתם מה מבקשים מכם. עוד לא כתבתם פעם אחת שבה עשיתם את זה."]]){
  await w.open("pilot=1");await w.start(text);assert.equal(await w.view(),"askOne");
  const asked=await w.text("#panel");assert.ok(asked.includes(title),title);assert.ok(asked.includes(quoted),quoted);
  await w.fill("#panel textarea",answer);await w.click("להמשיך");await w.click("לראות מה צריך כדי להרוויח מזה");await w.click("להמשיך");assert.equal(await w.view(),"decision");
  const open=await w.text("#panel");assert.ok(open.includes(basis),basis);assert.ok(!/לא תואר מקרה רלוונטי|לא מצאנו בטקסט/.test(open),open);
 }
 assert.deepEqual(w.b.consoleErrors,[]);
});

test("whoever said that people come to them is sent back to one of those people, and not told that there is nobody to write to",{skip,timeout:90000},async()=>{
 const w=await walker("pilot=1");
 const last=async(text,answer,label)=>{
  await w.open("pilot=1");await w.start(text);if(answer){await w.fill("#panel textarea",answer);await w.click("להמשיך");}
  await w.label(label,"תלמידים נלחצים לפני מבחן");await w.click("לראות מה צריך כדי להרוויח מזה");await w.click("להמשיך");await toReady(w,{buyer:""});return w.text("#panel");
 };
 const known=await last(ASKED,"הורים מבקשים ממני עזרה לפני בגרות","מה קשה להם, לפי מה שהם אומרים? (אפשר גם אחר כך)");
 assert.ok(known.includes("חזרו לאדם אחד שכבר ביקש מכם. שאלו אותו מתי זה קורה לו בפעם הבאה ומה הוא צריך."),known);assert.ok(known.includes("שיחה עם מי שכבר פנה אליכם"));
 assert.ok(known.includes("לא הכנו הודעה: זה אדם שכבר פנה אליכם."));assert.ok(!known.includes("לא נכין פנייה לפני שיש אדם מתאים"));
 const nobody=await last(P02,"",HARD);
 assert.ok(!/חזרו לאדם אחד|זה אדם שכבר פנה אליכם/.test(nobody),"nobody came to this person, so nobody is named");assert.ok(nobody.includes("לא נכין פנייה לפני שיש אדם מתאים"));
 assert.deepEqual(w.b.consoleErrors,[]);
});
