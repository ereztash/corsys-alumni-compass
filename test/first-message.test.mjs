// The draft of the first message. It is the only text of ours that another person will read, so every sentence in it is either
// the user's own, a question, or one of a few fixed sentences. Nothing here calls a model.
import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {firstMessage,introMessage,pilotMessage,messageFor,draftNotes,madeAtWork} from "../first-message.js";
import {readOwnCase} from "../own-words.js";

const DID="בניתי תהליך קליטה לעובדים חדשים",CHANGE="מאז פחות עובדים עוזבים בחודש הראשון",PAIN="כל מנהל קלט אחרת";
const LEVELS=["unknown","known","asked","paid",null];
const inOrder=(text,...parts)=>{let at=-1;for(const p of parts){const i=text.indexOf(p,at+1);assert.ok(i>at,"missing or out of order: "+p+"\n"+text);at=i;}};

test("a cold message says who writes and what they did before it asks anything",()=>{
 for(const demand of ["unknown","known",null]){
  const {msg,next,story}=firstMessage({demand,did:DID,change:CHANGE,pain:PAIN,own:true});
  assert.equal(next,null,"the step keeps its own wording");assert.equal(story,DID+". "+CHANGE+".");
  inOrder(msg,"היי,",DID,CHANGE,"לפני כן "+PAIN+".","קורה אצלך משהו דומה?","ולספר לך מה עשיתי","עשר דקות");
  assert.ok(msg.endsWith("?"),"it ends with something to answer");
 }
});
test("what was hard for the writer is told as theirs, and the reader is only ever asked",()=>{
 // A sentence in the past is told as it is. One in the present, or a bare noun, keeps a frame and its quotation marks.
 const told={[PAIN]:"לפני כן "+PAIN+". ","תלמידים נלחצים לפני מבחן":"לפני כן המצב היה כזה: «תלמידים נלחצים לפני מבחן». ","חוסר סדר במשמרות":"לפני כן המצב היה כזה: «חוסר סדר במשמרות». "};
 for(const demand of LEVELS)for(const [pain,past] of Object.entries(told)){
  const mine=firstMessage({demand,did:DID,change:CHANGE,pain,own:true}),theirs=firstMessage({demand,did:DID,change:CHANGE,pain,own:false}).msg;
  assert.ok(theirs.includes("«"+pain+"»?"),"asked, never stated: "+theirs);assert.ok(!/לפני כן/.test(theirs),"a need heard from someone else is not told as the writer's past");
  if(mine.story){assert.ok(mine.msg.includes(past),mine.msg);assert.ok(!mine.msg.includes(pain+"»?"),mine.msg);}else assert.ok(mine.msg.includes("«"+pain+"»?"),mine.msg);
 }
 assert.ok(firstMessage({demand:"unknown",did:DID,pain:PAIN}).msg.includes("מוכר לך מצב כזה: «"+PAIN+"»?"));
});
test("someone who already asked or paid is addressed by that, and is not told their own story again",()=>{
 const asked=firstMessage({demand:"asked",did:DID,change:CHANGE,pain:PAIN,own:true}),paid=firstMessage({demand:"paid",did:DID,change:CHANGE,pain:PAIN,own:true});
 assert.match(asked.msg,/^היי, ביקשת ממני פעם עזרה, /);assert.ok(asked.msg.includes(DID));assert.match(asked.next,/קודם עם מי שכבר ביקש מכם עזרה/);
 assert.match(paid.msg,/^היי, עשיתי בשבילך פעם עבודה דומה/);assert.ok(!paid.msg.includes(DID));assert.equal(paid.story,"");assert.match(paid.next,/קודם עם מי שכבר שילם לכם/);
 for(const o of [asked,paid])assert.match(o.next,/אם אתם פונים לאדם אחר, שנו את הפתיחה/);
 for(const odd of ["constructor","toString","",0,{}])assert.equal(firstMessage({demand:odd,pain:PAIN}).next,null,String(odd));
});
test("without a deed, what people come for opens the message; without both, only the question is left",()=>{
 const req="הם מבקשים ממני לעבור על מכתבים לפני שליחה",{msg,story}=firstMessage({demand:"unknown",askedFor:req,pain:PAIN,own:false});
 assert.equal(story,req+".");inOrder(msg,"היי,",req,"מוכר לך מצב כזה");assert.ok(!/מה עשיתי/.test(msg),"nothing was done yet, so nothing is offered to be told");
 const bare=firstMessage({demand:"unknown",pain:PAIN});assert.equal(bare.story,"");assert.match(bare.msg,/^היי, מוכר לך מצב כזה: «/);assert.ok(!/ {2}|\.\./.test(bare.msg));
 assert.equal(firstMessage({demand:"unknown",did:"I built a price list",pain:PAIN}).story,"","a sentence in another language is not pasted into a Hebrew message");
});
test("a deed that was cut from the middle of a sentence gets its subject back",()=>{
 assert.match(firstMessage({did:"מתקן מחשבים לשכנים",pain:PAIN}).msg,/^היי, אני מתקן מחשבים לשכנים\./);
 for(const did of ["בניתי טבלת מחירים","אני מתקן מחשבים לשכנים","עוזרתי לשכנה"])assert.ok(firstMessage({did,pain:PAIN}).msg.startsWith("היי, "+did+"."),did);
});
test("someone who can introduce is asked to check first, and is told who is looked for",()=>{
 const o=introMessage({did:DID,change:CHANGE,pain:PAIN,own:true,buyer:"מנהלת של רשת חנויות"});
 inOrder(o.msg,"היי,",DID,CHANGE,"לפני כן "+PAIN+".","עולה לך מישהו שזה קורה אצלו היום?","חשבתי על: מנהלת של רשת חנויות.","לשאול אותו קודם אם מתאים לו שנכיר.");
 const cold=introMessage({pain:PAIN});assert.match(cold.msg,/^היי, עולה לך מישהו שמכיר מצב כזה: «/);assert.ok(!/חשבתי על/.test(cold.msg));
});
test("the journey's state chooses the story: the confirmed sentence first, and a need that was heard is never told as the writer's",()=>{
 const j={uxProvenance:"own",action:DID,after:CHANGE,before:PAIN,pain:PAIN,demand:"unknown",buyer:"מנהלת של רשת חנויות"};
 assert.ok(messageFor(j).msg.includes("לפני כן "+PAIN+"."));
 const heard=messageFor({...j,pain:"אף אחד לא עונה בערב"}).msg;assert.ok(!/לפני כן/.test(heard));assert.ok(heard.includes("מוכר לך מצב כזה: «אף אחד לא עונה בערב»?"));
 // A direction of the tool, with a case the person reported: only a sentence that is in that case may be told.
 const basis="עבדתי בחנות. בניתי טבלת משמרות לצוות, ומאז אין יותר חורים בסידור.",tool=messageFor({uxProvenance:"local",action:"לארגן משמרות",after:"סדר טוב יותר",pain:PAIN,demand:"unknown"},{basis});
 assert.ok(tool.story&&!tool.msg.includes("לארגן משמרות")&&!tool.msg.includes("סדר טוב יותר"),"a sentence of ours never speaks as the writer");
 for(const part of tool.story.replace(/\.$/,"").split(". "))assert.ok(basis.includes(part),part);
 assert.equal(messageFor({uxProvenance:"local",pain:PAIN,demand:"unknown"}).story,"");
 assert.ok(messageFor(j,{mode:"intro"}).msg.includes("חשבתי על: מנהלת של רשת חנויות."));
});
test("a need that was reported gets the story and a small offer, and the offer is spelled out only when it was reworded",()=>{
 const did="בניתי לעסק של חברה טופס לידים שנכנס לגיליון ושולח תזכורת",j={uxProvenance:"own",action:did,after:"מאז היא לא מפספסת פניות",before:PAIN,pain:PAIN,demand:"asked",buyer:"בעלת סטודיו",deliverable:"לבנות לעסק של חברה טופס לידים שנכנס לגיליון ושולח תזכורת, בביצוע עבור הלקוח",econ:{way:"for"},price:""};
 const older="היי, אני בוחן/ת פיילוט קטן: משהו",say=x=>messageFor({...j,...x},{mode:"pilot",older});
 const same=say({});
 assert.equal(same.msg,"היי, "+did+". מאז היא לא מפספסת פניות. לפני כן "+PAIN+". אשמח לעשות משהו דומה גם אצלך, בקטן, כדי לראות אם זה עוזר. מתאים לדבר על מקרה אחד, ולסכם מה כלול?");
 assert.equal(same.story,did+". מאז היא לא מפספסת פניות.","the notes under the draft know whose sentences these are");
 assert.equal(same.msg.split("טופס לידים").length,2,"the same thing is not told twice");
 assert.ok(say({econ:{way:"with"}}).msg.includes("יחד איתך"));assert.ok(say({econ:{way:"ready"}}).msg.includes("גרסה מוכנה"));assert.ok(say({econ:undefined}).msg.includes("אשמח לעשות משהו דומה גם אצלך"));
 const reworded=say({deliverable:"להקים טופס פניות לעסקים קטנים, בביצוע עבור הלקוח"}).msg;
 assert.ok(reworded.includes("ההצעה שלי: להקים טופס פניות לעסקים קטנים. אפשר להתחיל בקטן."));assert.ok(!reworded.includes("בביצוע עבור הלקוח")&&!reworded.includes("משהו דומה"));
 assert.ok(!/מחיר/.test(same.msg),"no price unless the user wrote one");assert.ok(say({price:"400 ₪"}).msg.includes("המחיר: 400 ₪."));
 assert.ok(say({pain:"אף אחד לא עונה בערב"}).msg.includes("מוכר לך מצב כזה: «אף אחד לא עונה בערב»?"),"a need that was heard is not told as the writer's");
 // Without a deed there is nothing to tell, and the draft the journey had stays.
 assert.equal(messageFor({uxProvenance:"local",pain:PAIN,demand:"asked",deliverable:"משהו"},{mode:"pilot",older}).msg,"היי, יש לי הצעה לפיילוט קטן: משהו");
});
test("over every development text: what speaks as the writer is cut from the writer's text, and nothing is promised or priced",()=>{
 const {texts}=JSON.parse(readFileSync(new URL("../docs/release-readiness/scenarios-2026-12-17.json",import.meta.url),"utf8"));let told=0;
 for(const {id,text} of texts){
  const r=readOwnCase(text);if(!r.did)continue;told++;
  for(const demand of LEVELS)for(const o of [firstMessage({demand,did:r.did,change:r.change||"",pain:PAIN,own:true}),introMessage({did:r.did,change:r.change||"",pain:PAIN,own:true,buyer:"מנהלת"})]){
   const ours=[r.did,r.change||"",PAIN].filter(Boolean).reduce((t,x)=>t.split(x).join(""),o.msg);
   assert.ok(!/[\d₪!—]|שקל|מחיר|תשלום|חינם|מובטח|בטוח|תרוויח|צפוי|אנחנו מאמינים/.test(ours),id+": "+ours);
   assert.ok(!/undefined|null|NaN|«»/.test(o.msg),id);
  }
  for(const part of [r.did,r.change].filter(Boolean))assert.ok(text.replace(/\s+/g," ").includes(part),id+": "+part);
 }
 assert.ok(told>=15,"the set still has deeds to tell: "+told);
});
test("under the draft: whose sentences these are, a word that points at nobody, and a duty to an employer",()=>{
 const all=(story,source)=>draftNotes(story,source).join("\n");
 assert.match(all(DID+".","בניתי תהליך"),/לקוחים מהטקסט שלכם[\s\S]*שם או פרט של אדם אחר/);assert.deepEqual(draftNotes("",""),[],"nothing to check in a message without a story");
 assert.match(all("בניתי לבעלי טבלה של הוצאות.",""),/למשל «[^»]*בעלי[^»]*»/);
 assert.match(all("בניתי להם טבלת עומסים.",""),/במילה «להם»/);assert.match(all("עזרתי לו לסדר את המחסן.",""),/במילה «לו»/);
 for(const ok of ["בניתי טבלת עומסים לצוות, והם משתמשים בה.","בניתי לעסק קטן טבלה ונתתי להם אותה.","סידרתי את המחסן. זה חסך להם זמן."])assert.ok(!/במילה «/.test(all(ok,"")),ok);
 for(const work of ["אני מנהלת משאבי אנוש בחברה של 80 עובדים","כשכירה סידרתי את המחסן","בניתי את זה בעבודה","המנהלת שלי ביקשה ממני נוהל"])assert.match(all("",work),/בחוזה שלכם/,work);
 for(const free of ["בניתי לשכנה טבלה","אני מתקן מחשבים לשכנים","ארגנתי יריד בשכונה"])assert.ok(!/בחוזה/.test(all("",free)),free);
});
test("a sum somebody paid is in no draft, and a line under the draft says it was left out",()=>{
 const text="אני מזכירה במרפאת שיניים. בניתי לרופא מהקומה למעלה קובץ תורים ושילם לי 600 שקל.",j={uxProvenance:"own",action:"בניתי לרופא מהקומה למעלה קובץ תורים ושילם לי 600 שקל",before:PAIN,pain:PAIN,buyer:"רופא פרטי",deliverable:"לבנות קובץ תורים"};
 for(const mode of ["discovery","intro","pilot"])for(const demand of LEVELS){const {msg}=messageFor({...j,demand},{mode});assert.ok(msg.includes("קובץ תורים")||["asked","paid"].includes(demand)&&mode==="discovery",mode+" "+demand+": "+msg);assert.ok(!/600|₪|שקל/.test(msg),msg);}
 const {story}=messageFor({...j,demand:"unknown"});
 assert.match(draftNotes(story,text).join("\n"),/הסכום שכתבתם שקיבלתם לא נכנס לטיוטה/);
 assert.ok(!/הסכום שכתבתם/.test(draftNotes(DID+".","בניתי תהליך קליטה.").join("\n")),"a person who wrote no sum is not told about one");
});
test("whoever introduces is told what is offered when the story has not said it, and only then",()=>{
 const own={did:DID,change:CHANGE,pain:PAIN,own:true,buyer:"מנהלת חנות"};
 assert.ok(introMessage({...own,offer:"לארגן יום קליטה לעובדים זמניים"}).msg.includes("מה שאני רוצה להציע: לארגן יום קליטה לעובדים זמניים."));
 assert.ok(introMessage({pain:PAIN,offer:"לארגן יום קליטה"}).msg.includes("מה שאני רוצה להציע: לארגן יום קליטה."),"without a deed the offer is the only thing that says what it is about");
 for(const offer of ["",readOwnCase(DID+".").draft])assert.ok(!/רוצה להציע/.test(introMessage({...own,offer}).msg),offer);
});
test("the reason for the deed is told once: in the sentence, or as what was hard",()=>{
 const why="כל אחת כתבה אחרת ודברים התפספסו",did="עשינו דף להעברת משמרת כי "+why,times=(t,x)=>t.split(x).length-1;
 const all=o=>[firstMessage({demand:"unknown",did,own:true,...o}),introMessage({did,own:true,...o}),pilotMessage({did,own:true,...o})].map(x=>x.msg);
 for(const msg of all({pain:why})){assert.equal(times(msg,why),1,msg);assert.ok(msg.includes("לפני כן "+why+". "),msg);}
 for(const msg of all({pain:"המשמרת נמשכה עוד חצי שעה"})){assert.equal(times(msg,why),1,msg);assert.ok(msg.includes("המשמרת נמשכה עוד חצי שעה"),msg);}
});
test("the words of whoever writes are not given as somebody else's details, and work at a clinic or a ward brings the line about the contract",()=>{
 assert.ok(!/למשל «(?:לי|לעצמי|שלי)»/.test(draftNotes("בניתי לעצמי טבלה, והיא חוסכת לי זמן.","").join("\n")));
 assert.match(draftNotes("בניתי לאחותי טבלה.","").join("\n"),/למשל «[^»]*אחותי[^»]*»/);
 for(const work of ["עשינו אצלנו דף להעברת משמרת","אני מזכירה במרפאת שיניים","אני אחות בבית חולים","אני מנהל מוקד שירות","אני מגייסת בחברת השמה","החברה שלנו קלטה עובדים"])assert.equal(madeAtWork(work),true,work);
 for(const free of ["אני מורה דרך 9 שנים","בניתי לשכנה טבלה","בניתי לעסק של חברה טופס לידים","",undefined])assert.equal(madeAtWork(free),false,String(free));
});
test("that somebody paid stays with the writer, and the next person hears what came of the work",()=>{
 const story=change=>firstMessage({did:DID,change,pain:PAIN,own:true}).story;
 assert.equal(story("הוא ירד מזה ושילם לי 250 שקל"),DID+". הוא ירד מזה.");assert.equal(story("הלקוח חזר, והוא שילם לי יפה"),DID+". הלקוח חזר.");
 for(const only of ["היא שילמה לי 300 שקל","השכן שילם לי 300 שקל על זה","הם שילמו לי"])assert.equal(story(only),DID+".",only);
 assert.equal(story("הם שילמו לי והמליצו עליי לחברים"),DID+". הם שילמו לי והמליצו עליי לחברים.","a payment inside a longer sentence does not take the rest with it");
 assert.equal(story("פחות עובדים עוזבים"),DID+". פחות עובדים עוזבים.");
});
test("the step before is not announced twice",()=>{
 for(const pain of ["קודם כל אחד כתב אחרת","לפני זה היו טעויות","לפני כן אף אחד לא ידע מי מטפל"]){
  const {msg}=firstMessage({did:DID,change:CHANGE,pain,own:true});assert.ok(msg.includes(CHANGE+". "+pain+"."),msg);assert.equal(msg.split(/לפני כן|לפני זה|קודם/).length,2,msg);
 }
});
