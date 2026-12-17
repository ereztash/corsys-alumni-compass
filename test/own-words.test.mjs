// The reader of the person's own sentence: what it must find, what it must leave alone, and that it never rewrites.
// The development texts were open while the rules were written. New texts are measured only by the frozen holdout.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {infinitive,personalWords,priceFree,readAsked,readGoal,readHours,readOwnCase,readPaid,readRequests,toldOnce,MAX_WORDS} from "../own-words.js";

const read=name=>JSON.parse(readFileSync(new URL("../docs/release-readiness/"+name,import.meta.url),"utf8"));
const set=read("scenarios-2026-12-17.json"),personas=read("scenarios.json").personas;
const rows=[...set.texts,...personas.map(p=>({id:p.id,text:p.text,read:true,goal_month:null,hours_week:null,...set.seen[p.id]}))];
const words=t=>String(t||"").match(/[\p{L}\p{N}"'׳״’%-]+/gu)||[];
const share=(shown,label)=>words(label).filter(w=>words(shown).includes(w)).length/words(label).length;

test("the development set meets the thresholds that were frozen before the code",()=>{
 const n={did:[0,0],abstain:[0,0],change:[0,0],false_change:[0,0],wrong:0};
 for(const t of rows){
  const r=readOwnCase(t.text);
  if(t.read===false){n.abstain[1]++;if(!r.did)n.abstain[0]++;continue;}
  n.did[1]++;if(r.did&&words(r.did).includes(words(t.did)[0])&&share(r.did,t.did)>=.6&&words(r.did).length<=25)n.did[0]++;
  if(t.change){n.change[1]++;if(r.change&&share(r.change,t.change)>=.6)n.change[0]++;}else{n.false_change[1]++;if(r.change)n.false_change[0]++;}
  const g=readGoal(t.text)?.value??null,h=readHours(t.text)?.value??null;
  if(g!==null&&g!==t.goal_month)n.wrong++;if(h!==null&&h!==t.hours_week)n.wrong++;
 }
 const rate=x=>x[0]/x[1],limit=set.thresholds.development||set.thresholds;
 assert.ok(rate(n.did)>=limit.did,JSON.stringify(n));assert.ok(rate(n.abstain)>=limit.abstain,JSON.stringify(n));
 assert.ok(rate(n.change)>=limit.change,JSON.stringify(n));assert.ok(rate(n.false_change)<=limit.false_change,JSON.stringify(n));
 assert.equal(n.wrong,0,JSON.stringify(n));
});

test("every quote is copied from the text, in this set and in 211 other synthetic answers",()=>{
 const labels=read("reading-labels.json"),others=[...labels.reading,...labels.goals,...read("reading-long-labels.json").reading].map(x=>x.text);
 assert.equal(others.length,211);
 for(const text of [...rows.map(t=>t.text),...others]){
  const r=readOwnCase(text);
  for(const q of [r.did,r.change,...r.others.flatMap(o=>[o.did,o.change])])if(q!==null){
   assert.ok(text.includes(q),q);assert.ok(words(q).length<=MAX_WORDS*2,q);
  }
  for(const q of [readGoal(text)?.quote,readHours(text)?.quote])if(q!==undefined)assert.ok(text.includes(q),q);
 }
});

// The two stop signals app.js already uses. If one of them fires there, no deed may be shown here.
test("a deed that was taken back, or only imagined, is not shown",()=>{
 const app=readFileSync(new URL("../app.js",import.meta.url),"utf8"),c=vm.createContext({});
 const cut=name=>{const a=app.indexOf("function "+name+"(");assert.ok(a>0,name);return app.slice(a,app.indexOf("\n}",a)+2);};
 vm.runInContext(cut("explicitSpeechRepair")+cut("illustrativeSpeech")+";globalThis.f={explicitSpeechRepair,illustrativeSpeech}",c);
 const deed="אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים.";
 const back=[" בעצם לא."," רגע, לא אני."," סליחה, לא אני."," למעשה לא בניתי את זה."," בעצם, לא אני הכנתי."].map(t=>deed+t);
 const imagined=["לצורך העניין, "+deed,"נניח. "+deed,"בואי נגיד: "+deed];
 for(const text of [...back,...imagined]){
  assert.ok(c.f.explicitSpeechRepair(text)||c.f.illustrativeSpeech(text),"app.js no longer stops on: "+text);
  assert.equal(readOwnCase(text).did,null,text);
 }
 for(const tail of [""," כלומר, ריכזתי את הידע שלהם."," בעצם לא עבד כמו שציפיתי."])assert.ok(readOwnCase(deed+tail).did,tail);
});

test("somebody else's words and somebody else's work are not credited to the person",()=>{
 for(const text of ["המנהל שלי כתב לי: אספתי תשובות של עובדים ובניתי מדריך.","היא אמרה לי \"בניתי לכם טבלה חדשה לכל המשמרות\".","המנהל שלי כתב מדריך לעובדים חדשים.","לא בניתי את האתר, רק השתמשתי בו.","האמת שמי שבנה את הטבלה זו חברה שלי."])
  assert.equal(readOwnCase(text).did,null,text);
 const group=readOwnCase("בנינו בגן פינת קריאה לילדים.");assert.equal(group.group,true);assert.equal(group.did,"בנינו בגן פינת קריאה לילדים");
});

test("words that only end like a verb, plans, studies and life events are left alone",()=>{
 for(const text of ["אני עובדת במרכז הקהילתי כבר שנתיים.","מבחינתי זה מתאים לכולם.","אמרו לי מתי להגיע ומתי לצאת.","זה קרה בהדרכתי ובאחריותי.","מחברת אחת לזוג שמתכנן חתונה.","עשיתי קורס AI ואני רוצה לעבוד בתחום.","שיניתי קריירה וגידלתי שלושה ילדים.","רציתי לבנות אתר.","הצעתי לבנות אתר והם סירבו."])
  assert.equal(readOwnCase(text).did,null,text);
});

test("a result is quoted only when the text tells one, and only next to its own deed",()=>{
 const toy=readOwnCase("אני עובדת בחנות צעצועים. סידרתי את המדפים לפי גיל, והלקוחות מוצאים לבד.");
 assert.deepEqual([toy.did,toy.change,toy.draft],["סידרתי את המדפים לפי גיל","הלקוחות מוצאים לבד","לסדר את המדפים לפי גיל"]);
 assert.equal(readOwnCase("סידרתי את המדפים לפי גיל.").change,null);
 const two=readOwnCase("תיקנתי את השלט בכניסה. אחר כך כתבתי דף הסבר לקופה, ומאז אין תור.");
 assert.equal(two.did,"כתבתי דף הסבר לקופה");assert.equal(two.others.find(o=>o.did==="תיקנתי את השלט בכניסה")?.change,null);
});

test("a draft is offered only when the verb is known; personal words are pointed out",()=>{
 const table={כתבתי:"לכתוב",בניתי:"לבנות",סידרתי:"לסדר",הדרכתי:"להדריך",תיקנתי:"לתקן",מיפיתי:"למפות",ארגנתי:"לארגן",קיטלגתי:"לקטלג",צילמתי:"לצלם",ליוויתי:"ללוות",הסברתי:"להסביר"};
 for(const [past,todo] of Object.entries(table))assert.equal(infinitive(past),todo,past);
 assert.equal(infinitive("שולחן"),"");
 assert.deepEqual(personalWords("לתפור וילונות לאחותי"),["לאחותי"]);assert.deepEqual(personalWords("לתפור וילונות לסלון"),[]);
});

test("a monthly amount and free weekly hours are read only when they are clear and about the person",()=>{
 const goals=[["אני רוצה להרוויח 5,000 שקל בחודש",5000],["רוצה להגיע ל-10 אלף שקל בחודש",10000],["המטרה שלי היא 7000 ש\"ח לחודש",7000],["I want to make 4000 NIS a month",4000],["אני מרוויחה 9,000 בחודש",null],["אני מרוויחה 9,000 בחודש ורוצה עוד 2,000 בחודש",2000],["רוצה הכנסה של 4,000 עד 6,000 שקל בחודש",null],["רוצה להרוויח 120,000 שקל בשנה",null],["אני רוצה לקחת 300 שקל ללקוח בחודש",null],["רוצה להרוויח 5000 דולר בחודש",null],["רוצה לחסוך 1,000 שקל בחודש",null]];
 const hours=[["יש לי 6 שעות בשבוע",6],["יש לי שעתיים וחצי פנויות בשבוע",2.5],["אני עובדת 40 שעות בשבוע",null],["אני עובדת 40 שעות בשבוע ויש לי עוד 5 שעות פנויות בשבוע",5],["חסכתי 4 שעות בשבוע",null],["יש לי בין 5 ל-8 שעות בשבוע",null],["I can spend 5 hours a week",5]];
 for(const [text,value] of goals)assert.equal(readGoal(text)?.value??null,value,text);
 for(const [text,value] of hours)assert.equal(readHours(text)?.value??null,value,text);
});

test("no text, odd text and very long text do not break it",()=>{
 for(const raw of ["",null,undefined,"   ","???","123","בניתי","א".repeat(6000),"בניתי טבלה. ".repeat(500)]){
  const r=readOwnCase(raw);assert.ok(r&&Array.isArray(r.others));assert.ok(r.others.length<=3);readGoal(raw);readHours(raw);
 }
});

// What the reader must leave alone. An adversarial review on 17.12 turned each of these into an offer or a goal.
test("a death, care for a relative, a dismissal or a deed that never happened is not turned into an offer",()=>{
 for(const text of [
  "טיפלתי באמא שלי שנתיים עד שנפטרה.",
  "טיפלתי באמא שלי שנתיים, ובסוף היא חזרה לעצמה.",
  "קברתי את אבא שלי ומאז קשה לי לעבוד.",
  "ליוויתי את אבא שלי שנה. הוא נפטר בקיץ.",
  "הקמתי אתר לזכר אחי שנהרג.",
  "פיטרתי 12 עובדים ומאז ההוצאות ירדו.",
  "חלמתי שבניתי עסק מצליח.",
  "אילו בניתי מערכת כזאת היינו חוסכים.",
  "כמעט בניתי מערכת לניהול תורים."
 ]){const r=readOwnCase(text);assert.equal(r.did,null,text);assert.equal(r.draft,"",text);}
 // The rule is about the person's own family and about things that did not happen. Work with families, and help to a sister, stay.
 assert.equal(readOwnCase("ליוויתי משפחות שכולות מול הרשויות.").did,"ליוויתי משפחות שכולות מול הרשויות");
 assert.equal(readOwnCase("עזרתי לאחותי לבנות אתר לחנות.").did,"עזרתי לאחותי לבנות אתר לחנות");
 assert.equal(readOwnCase("כמעט כל שבוע הכנתי דוח מכירות לצוות.").did,"הכנתי דוח מכירות לצוות");
});

test("what the person wrote against the deed is kept beside it, word for word, and stays out of the offer",()=>{
 for(const [text,did,but] of [
  ["בניתי טופס הזמנות למאפייה אבל אף אחד לא השתמש בו.","בניתי טופס הזמנות למאפייה","אבל אף אחד לא השתמש בו"],
  ["שיניתי את סדר העבודה במטבח, ולכן המנות יוצאות מהר יותר, אבל שני טבחים עזבו.","שיניתי את סדר העבודה במטבח","אבל שני טבחים עזבו"],
  ["כתבתי נהלים לצוות הקבלה, רק שאף אחד לא קורא אותם.","כתבתי נהלים לצוות הקבלה","רק שאף אחד לא קורא אותם"]
 ]){const r=readOwnCase(text);assert.equal(r.did,did);assert.equal(r.but,but);assert.ok(text.includes(r.but));assert.ok(!r.draft.includes("אבל")&&!r.draft.includes("אף אחד"),r.draft);}
 // A wish after "but" is not a failure, and a "but" before the deed says nothing against it.
 assert.equal(readOwnCase("הכנתי מצגת למנהלת. אבל אני רוצה לעבוד לבד.").but,null);
 assert.equal(readOwnCase("לא היה לי זמן, אבל בניתי טופס פניות לחנות.").but,null);
 // A short deed does not swallow the clause after "but".
 assert.equal(readOwnCase("בניתי טופס, אבל אחרי חודש הפסיקו להשתמש בו.").did,"בניתי טופס");
});

test("a deed told inside another sentence starts at the verb, or at the thing that was made",()=>{
 assert.equal(readOwnCase("המנהלת אמרה שבניתי לוח תורנויות ברור.").did,"בניתי לוח תורנויות ברור");
 const made=readOwnCase("הדוח שבניתי חוסך להם שעתיים בשבוע.");
 assert.equal(made.did,"הדוח שבניתי חוסך להם שעתיים בשבוע");
 assert.equal(made.draft,"","there is no ready wording for it, so the person writes one");
 assert.deepEqual(personalWords("לכתוב נהלים לחברה שאני עובדת בה"),["שאני"]);
});

test("somebody else's sum, a cost, a refusal and today's pay are not the person's goal",()=>{
 for(const text of [
  "הבוס שלי רוצה להרוויח 50,000 ₪ בחודש מהפרויקט.","הלקוח שלי רוצה 5,000 ₪ בחודש רווח.","בעלי רוצה להכניס 10,000 ₪ בחודש, ואני רוצה רק ללמוד.",
  "אני לא רוצה להרוויח 3,000 ₪ בחודש, אני רוצה לעזור.","אני לא מחפשת 5,000 ₪ בחודש.","אני רוצה לשכור משרד ב-3,000 ₪ בחודש.",
  "אני רוצה לעזוב עבודה שמכניסה לי 9,000 ₪ בחודש.","אני רוצה להחליף את העבודה, היום אני מקבלת 8,500 ₪ בחודש.","אני רוצה ללמוד, וזה עולה 1,200 ₪ בחודש.","אשמח לעצה, אני מרוויחה 7,000 ₪ בחודש."
 ])assert.equal(readGoal(text),null,text);
 for(const [text,value] of [
  ["אני עובדת עם לקוחות ורוצה להרוויח 3,000 ₪ בחודש",3000],["אשתי ואני רוצים להכניס עוד 4,000 ₪ בחודש",4000],["אני רוצה להרוויח חמישה אלף שקל בחודש",5000],
  ["הייתי שמחה לעוד 3,000 ₪ בחודש",3000],["בא לי עוד 3,000 ₪ בחודש",3000],["אני רוצה לשכור משרד ב-3,000 ₪ בחודש, ואני רוצה להרוויח 8,000 ₪ בחודש",8000]
 ])assert.equal(readGoal(text)?.value,value,text);
});

test("somebody else's hours, hours that are not there and two numbers in a row are not the person's time",()=>{
 for(const text of [
  "אין לי אפילו 5 שעות פנויות בשבוע.","לא נשארו לי 10 שעות פנויות בשבוע.","הפסקתי להקדיש לזה 10 שעות בשבוע.","לבעלי יש זמן, 10 שעות בשבוע.",
  "הלקוח מוכן להשקיע 4 שעות בשבוע.","התהליך חוסך להם זמן, 6 שעות בשבוע.","יש לי שלוש ארבע שעות בשבוע","יש לי עשרים וחמש שעות בשבוע"
 ])assert.equal(readHours(text),null,text);
 for(const [text,value] of [
  ["אני מלמדת 24 שעות בשבוע ויש לי 4 שעות בשבוע.",4],["אין לי כסף ויש לי 5 שעות בשבוע",5],["אני יכולה לתת לפרויקט 6 שעות בשבוע",6],["יש לי 5 שעות בשבוע, בעלי עובד 50 שעות בשבוע",5]
 ])assert.equal(readHours(text)?.value,value,text);
});

test("what people keep asking for is kept in the person's words, and offered back only when it names a piece of work",()=>{
 const lead="מבקשים ממני שוב ושוב ";
 for(const [typed,asked,story,draft] of [
  ["לעבור להם על מכתבים לפני שליחה","לעבור להם על מכתבים לפני שליחה",lead+"לעבור להם על מכתבים לפני שליחה","לעבור להם על מכתבים לפני שליחה"],
  ["מבקשים ממני כל הזמן לסדר להם אקסל.","מבקשים ממני כל הזמן לסדר להם אקסל","מבקשים ממני כל הזמן לסדר להם אקסל","לסדר להם אקסל"],
  ["עזרה עם מחשבים","עזרה עם מחשבים",lead+"עזרה עם מחשבים","עזרה עם מחשבים"],
  ["תרגום מסמכים. גם עריכה","תרגום מסמכים",lead+"תרגום מסמכים","תרגום מסמכים"],
  // A moment, a subject or a kind of people is not an offer: the field stays empty and the person writes it.
  ["חברות מתקשרות אליי לפני ראיון עבודה","חברות מתקשרות אליי לפני ראיון עבודה","חברות מתקשרות אליי לפני ראיון עבודה",""],
  ["פונים אליי עם שאלות על חשמל","פונים אליי עם שאלות על חשמל","פונים אליי עם שאלות על חשמל",""],
  ["לקוחות","לקוחות",lead+"לקוחות",""],
  ["עזרה, בדרך כלל פונים אליי לפני ראיון עבודה","עזרה, בדרך כלל פונים אליי לפני ראיון עבודה","עזרה, בדרך כלל פונים אליי לפני ראיון עבודה",""],
 ])assert.deepEqual(readAsked(typed),{asked,story,draft},typed);
});

test("an answer that says nobody asks is not turned into a request",()=>{
 for(const typed of ["","   ","אין","לא יודע","שום דבר","לא מבקשים ממני כלום","כלום, אף אחד לא פונה אליי"])assert.equal(readAsked(typed),null,JSON.stringify(typed));
});

test("a long answer stays whole as the person's words, and only the suggested offer is cut",()=>{
 const long="לעזור להם עם "+Array.from({length:60},(_,i)=>"מילה"+i).join(" "),r=readAsked(long);
 assert.equal(r.asked,long);assert.equal(words(r.draft).length,MAX_WORDS);assert.ok(long.startsWith(r.draft),r.draft);
});

// Found by a blind reader on 2026-12-17: "הייתי בשתי חברות" was shown as the person's deed, because "בשתי" ends like a verb.
test("a word that only ends like a verb is not a deed, and it does not cut the sentence",()=>{
 const none=["אני חשבת שכר כבר 17 שנה, הייתי בשתי חברות ובלשכת שירות. יש לי המון ניסיון. עכשיו ירדתי לחצי משרה ורוצה השלמת הכנסה.",
  "עבדתי בשתי חברות.","עבדתי בבתי ספר ובבתי קפה.","אני עובדת עם הציבור הדתי כבר שנים.","אני יועצת ומחפשת ייעוץ תעסוקתי לבני חמישים.","השכר שעתי והעבודה בצוותי שירות.","יש לי ניסיון עוצמתי ומשמעותי.",
  "אני במערך שיווק רשתי ושכונתי.","אני עובדת בתמיכתי הטכנית, בעזרתי ובשליטתי.","לפי טבלה שנתית ותשלום שעתי לשתי קבוצות."];
 for(const text of none)assert.equal(readOwnCase(text).did||null,null,text);
 const some=[["עזרתי לשתי שכנות לסדר את החשבון.","עזרתי לשתי שכנות לסדר את החשבון"],["בניתי מערך הדרכה עוצמתי לשתי כיתות.","בניתי מערך הדרכה עוצמתי לשתי כיתות"],["הכנתי לוח תורנויות לבתי ספר.","הכנתי לוח תורנויות לבתי ספר"],
  ["ניהלתי שתי חברות.","ניהלתי שתי חברות"],["שמתי שלט בכניסה לכל חדר.","שמתי שלט בכניסה לכל חדר"]];
 for(const [text,did] of some)assert.equal(readOwnCase(text).did,did,text);
});

test("a step in somebody's own life is not a deed, and the same verb with other work is one",()=>{
 const life="ירדתי לחצי משרה|עליתי לארץ לפני שנתיים|השתחררתי מהצבא|הועברתי לסניף אחר|חתמתי על חוזה|השלמתי תואר ראשון|הוצאתי כסף על פרסום|שכרתי דירה|השכרתי דירה|ויתרתי על הקביעות|פתחתי תיק במס הכנסה|סגרתי את העסק|גויסתי לפרויקט|החזרתי חובות|הגשתי מועמדות לעבודות|שלחתי הרבה קורות חיים|קבעתי תור|גמרתי קורס|עשיתי שינוי קריירה|הכשרתי את עצמי|צמצמתי משרה|החלפתי מקום עבודה|פרנסתי את המשפחה|הפקדתי לפנסיה".split("|");
 for(const step of life)assert.equal(readOwnCase("אני מזכירה במשרד. "+step+" ורוצה השלמת הכנסה.").did||null,null,step);
 const work="סגרתי פערים במלאי של החנות|השלמתי מחסור במלאי|פתחתי קבוצת תמיכה להורים|החזרתי לקוחות שעזבו|קבעתי תורים לפי אזור|צמצמתי את זמן ההמתנה בתור|החלפתי את טופס הקבלה בטופס קצר|הכשרתי מתנדבים חדשים|שלחתי תזכורות ללקוחות|הגשתי בקשות למענקים עבור עמותה|מילאתי טפסים עבור קשישים".split("|");
 for(const deed of work){const r=readOwnCase("אני מזכירה במשרד. "+deed+".");assert.equal(r.did,deed);assert.ok(r.draft,"no wording for "+deed);}
});

test("a wish after the deed is not part of it",()=>{
 for(const wish of ["ורוצה להרוויח מזה","ומחפשת השלמת הכנסה","וצריכה עוד הכנסה","ומתלבטת אם להמשיך"])assert.equal(readOwnCase("בניתי טבלת מעקב לתורים "+wish+".").did,"בניתי טבלת מעקב לתורים",wish);
});

test("the proposed wording is spelled the way the verb is written",()=>{
 const table={הרצתי:"להריץ",הזזתי:"להזיז",הנעתי:"להניע",הסעתי:"להסיע",הפצתי:"להפיץ",הגהתי:"להגיה",הזנתי:"להזין",הקציתי:"להקצות",הדמיתי:"להדמות",הפניתי:"להפנות",דייקתי:"לדייק",תייגתי:"לתייג",ייעלתי:"לייעל",ביימתי:"לביים",איישתי:"לאייש",יישמתי:"ליישם",ייצגתי:"לייצג",וידאתי:"לוודא",ווידאתי:"לוודא",ויסתתי:"לווסת",כיולתי:"לכייל",הקצתי:"להקצות",הרסתי:"להרוס",סדרתי:"לסדר",תעדתי:"לתעד",עודדתי:"לעודד",קניתי:"לקנות",הטיתי:"להטות"};
 for(const [past,todo] of Object.entries(table))assert.equal(infinitive(past),todo,past);
 for(const word of ["עוצמתי","תעסוקתי","תשתיתי","שכונתי","פוטרתי"])assert.equal(infinitive(word),"",word);
 assert.match(readOwnCase("הרצתי סדנה קצרה לצוות המכירות.").draft,/^להריץ סדנה קצרה/);
});
test("a sum somebody already paid is read with its quote; a wish, a cost, a wage or a rate is not",()=>{
 const paid={"בניתי לרופא מהקומה למעלה קובץ תורים ושילם לי 600 שקל.":600,"בניתי אתר לחברה תמורת 1,500 ₪.":1500,"מכרתי תבנית ב-200 שקל.":200,"גביתי על זה 350 ש\"ח והם היו מרוצים.":350,"שילמו לי אלפיים שקל על הקובץ.":2000,"שילמה לי 450.":450,"הכנתי מצגת במחיר של 700 שקל":700,"שולם לי על זה 500 ש\"ח":500};
 for(const [text,sum] of Object.entries(paid)){const r=readPaid(text);assert.equal(r?.value,sum,text);assert(text.includes(r.quote),text+" / "+r.quote);}
 for(const text of ["שילמו לי 3 פעמים.","לא שילמו לי 600 שקל שהבטיחו.","הבוס אמר «שילמו לי 600 שקל».","שילמתי 600 שקל על קורס.","קיבלתי משכורת של 9,000 שקל.","קיבלתי 9,000 שקל בחודש.","שילמו לי 100 שקל לשעה.","קיבלתי הלוואה של 5,000 שקל.","שילמו לי 200 שקל ואז שילמו לי 300 שקל.","שילמו לי 200 דולר.","קניתי מחשב במחיר של 700 שקל","חסכתי לבית הספר 4,000 שקל.","אני רוצה להרוויח 3,000 ₪ בחודש","שילמו לי 5 כוכבים"])
  assert.equal(readPaid(text),null,text);
});
test("a sentence on its way to somebody else loses what was paid, and no other number",()=>{
 const same=["בניתי אוטומציה שחסכה 5,000 שקל בחודש","הורדתי את ההוצאות ב-2,000 שקל","סידרתי 40 תיקים ב-3 ימים","לימדתי 12 אנשים"];
 for(const text of same)assert.equal(priceFree(text),text);
 const cut={"בניתי לו אתר והוא שילם לי 600 שקל":"בניתי לו אתר והוא שילם לי","כתבתי לה מצגת ב-800 ₪ והיא שילמה לי 3 פעמים":"כתבתי לה מצגת והיא שילמה לי 3 פעמים","גביתי 1,500 ש\"ח על שלוש פגישות":"גביתי תשלום על שלוש פגישות","מכרתי את זה במחיר של 450 שקל לשתי חברות":"מכרתי את זה בתשלום לשתי חברות"};
 for(const [from,to] of Object.entries(cut))assert.equal(priceFree(from),to);
});
test("the reason inside the deed is kept as what was hard, unless it is the person's own motive",()=>{
 const because={"בניתי טבלת מעקב כי כל אחד עבד עם גיליון אחר. מאז אין טעויות.":"כל אחד עבד עם גיליון אחר","סידרתי את המחסן בגלל שלא מצאו שום דבר.":"לא מצאו שום דבר","כתבתי מדריך כי רציתי ללמוד לכתוב.":"","בניתי אתר כי ביקשו ממני.":"","בניתי טבלה כי.":"","בניתי טבלה לצוות.":""};
 for(const [text,why] of Object.entries(because)){const r=readOwnCase(text);assert.equal(r.because,why,text);assert(text.includes(r.because),text);assert(!/כי$/.test(r.did),r.did);}
});
test("the same reason is told once, and another difficulty leaves the sentence whole",()=>{
 const deed="עשינו דף להעברת משמרת כי כל אחת כתבה אחרת ודברים התפספסו";
 assert.equal(toldOnce(deed,"כל אחת כתבה אחרת ודברים התפספסו"),"עשינו דף להעברת משמרת");
 assert.equal(toldOnce(deed,"כל אחת כתבה אחרת"),"עשינו דף להעברת משמרת");
 assert.equal(toldOnce(deed,"המשמרת נמשכה עוד חצי שעה"),deed);assert.equal(toldOnce(deed,""),deed);
 assert.equal(toldOnce("עשינו דף להעברת משמרת","כל אחת כתבה אחרת"),"עשינו דף להעברת משמרת");
});
test("a goal and hours are read alike from a man and from a woman, and somebody else's wish is not a goal",()=>{
 for(const [a,b] of [["אני צריך להגיע ל-12,000 בחודש","אני צריכה להגיע ל-12,000 בחודש"],["אני רוצה להרוויח 3,000 ₪ בחודש","אני רוצה להרוויח 3,000 ₪ בחודש בערך"],["אני מחפש להוסיף 4,000 שקל בחודש","אני מחפשת להוסיף 4,000 שקל בחודש"]]){const x=readGoal(a),y=readGoal(b);assert(x&&y,a+" / "+b);assert.equal(x.value,y.value,a);}
 for(const text of ["השותף שלי רוצה להרוויח 5,000 בחודש","השותפה שלי רוצה להרוויח 5,000 בחודש","אני לא צריך להרוויח 5,000 בחודש","אני לא צריכה להרוויח 5,000 בחודש"])assert.equal(readGoal(text),null,text);
});
test("what people come for is told as one sentence, and a question is asked while a thing is requested",()=>{
 const told={"עזרה בקורות חיים":"מבקשים ממני שוב ושוב עזרה בקורות חיים","איך מדברים עם מתבגרים":"שואלים אותי שוב ושוב איך מדברים עם מתבגרים","שאלות על משכנתא":"שואלים אותי שוב ושוב שאלות על משכנתא"};
 for(const [from,to] of Object.entries(told))assert.equal(readAsked(from).story,to);
 for(const whole of ["חברות שולחות לי קבצים ומבקשות שאבדוק את התלושים","חברים שואלים אותי איזה מחשב לקנות","הורים מבקשים ממני עזרה לפני בגרות"])assert.equal(readAsked(whole).story,whole);
});
test("the offer goes without the workplace, the loose word and the reason, and the deed keeps the person's own sentence",()=>{
 const rows=[["עשיתי קורס AI קצר ובניתי איתו סיור לקבוצה של גמלאים.","בניתי איתו סיור לקבוצה של גמלאים","לבנות סיור לקבוצה של גמלאים"],["בניתי אצלנו בעבודה לוח משמרות.","בניתי אצלנו בעבודה לוח משמרות","לבנות לוח משמרות"],["עשינו אצלנו דף להעברת משמרת כי כל אחת כתבה אחרת.","עשינו אצלנו דף להעברת משמרת כי כל אחת כתבה אחרת","לעשות דף להעברת משמרת"]];
 for(const [text,did,draft] of rows){const r=readOwnCase(text);assert.equal(r.did,did);assert(text.includes(did));assert.equal(r.draft,draft);}
});
test("how the person is doing now is not what came of the work, and a result that sounds alike still is",()=>{
 const deed="הכנתי למשרד טבלה שמראה מי חייב כסף. ";
 for(const own of ["עכשיו קצת שקט","היום אני בפנסיה","מאז אני מובטלת","עכשיו אני בין עבודות","עכשיו פחות עבודה אצלי","היום אני עצמאי","עכשיו אני בבית","בסוף פוטרתי","עכשיו יש לי זמן","עכשיו פחות לקוחות","אני מפיקה אירועים קטנים, ועכשיו קצת שקט","היום אני לומדת תואר"]){
  const r=readOwnCase(deed+own+".");assert.ok(r.did,own);assert.equal(r.change,null,own);
 }
 for(const result of ["עכשיו כולם משתמשים בה","עכשיו שקט במחלקה","עכשיו יש יותר לקוחות","מאז אני מסיים את הדוח בשעה","עכשיו יש פחות טעויות","בסוף הם שילמו בזמן","מאז אין עיכובים","עכשיו יש לי יותר זמן","עכשיו זה לוקח שעה"]){
  const r=readOwnCase(deed+result+".");assert.ok(r.change,result);assert.ok(deed.concat(result).includes(r.change),result);
 }
});
test("work that somebody asked for and paid for is a deed; a favour, an employer and a refusal are not",()=>{
 const told={
  "לפני חודשיים שכן ביקש שאבוא איתו לראות מאזדה יד 2 לפני שהוא קונה, ראיתי שהיא עברה תאונה והוא ירד מזה ושילם לי 250 שקל.":/^לבוא .*לראות/,
  "חברה ביקשה ממני לסדר לה את הארון, ושילמה לי 300 שקל.":/^לסדר את הארון$/,
  "בשנה שעברה שכנה ביקשה שאתפור לה וילונות לסלון. היא שילמה לי יפה.":/^לתפור וילונות לסלון$/,
  "בשבוע שעבר זוג חברים ביקשו ממני לצלם את הברית ושילמו לי 800 שקל":/^לצלם את הברית$/,
 };
 for(const [text,draft] of Object.entries(told)){const r=readOwnCase(text);assert.ok(r.did&&text.includes(r.did),text);assert.equal(r.requested,true,text);assert.match(r.draft,draft);}
 for(const text of ["הבוס ביקש שאכין דוח והוא שילם לי בונוס.","שכן ביקש שאבוא איתו לראות רכב ולא שילם לי.","שכן ביקש שאעזור לו לעבור דירה.","אף אחד לא ביקש שאעשה את זה ולא שילמו לי.","הוא ביקש ממני לעזוב ושילם לי פיצויים.","אחי ביקש שאשלם לו.","המנהלת ביקשה ממני להכין מצגת ושילמה לי שעות נוספות"])
  assert.equal(readOwnCase(text).did,null,text);
});
test("others who asked are found in the text and quoted; a boss, a refusal and a question about the person are not",()=>{
 const asked={"מאז עוד שלושה ביקשו ממני אותו דבר. רוצה להגיע לאיזה 10,000 בחודש":"עוד שלושה ביקשו ממני אותו דבר","חברים שואלים אם אעשה גם להם":"חברים שואלים אם אעשה גם להם","מישהי שאלה אם אפשר גם לה, אבל לא עניתי":"מישהי שאלה אם אפשר גם לה","מאז עוד מישהי שאלה אותי על זה.":"עוד מישהי שאלה אותי על זה","אנשים פונים אליי בשביל עזרה עם הטלפון":"אנשים פונים אליי בשביל עזרה עם הטלפון","יש עוד 2 אנשים שביקשו ממני את זה":"2 אנשים שביקשו ממני את זה","הורים מבקשים ממני עזרה מול המורה של הילד":"הורים מבקשים ממני עזרה מול המורה של הילד"};
 for(const [text,quote] of Object.entries(asked)){const got=readRequests(text);assert.ok(got.includes(quote),text+" → "+got);assert.ok(text.includes(got),"copied, not rewritten");}
 for(const text of ["אף אחד לא ביקש ממני את זה","חברים לא ביקשו ממני כלום","הבוס ביקש ממני להכין מצגת","עוד שני מנהלים ביקשו ממני אותו דבר","אנשים שאלו אותי איך הגעתי לזה","אנשים שאלו אותי על הדרך","אנשים שאלו אותי על זה","כמה אנשים ביקשו ממני לעזוב","הלקוחות ביקשו החזר","המנהלים ביקשו ממני להכין דוח","הורים רבים לא פונים אליי","",undefined])
  assert.equal(readRequests(text),"",String(text));
});
test("short acts told one after the other, with one result, are offered together; a long one stands alone",()=>{
 const text="היו טעויות בליקוט, אז צילמתי כל פריט והדבקתי תמונה גדולה על המדף וסידרתי את דף הליקוט לפי הסדר במחסן. תוך חודשיים ההחזרות ירדו בחצי.";
 const r=readOwnCase(text);
 assert.equal(r.draft,"לצלם כל פריט, להדביק תמונה גדולה על המדף ולסדר את דף הליקוט לפי הסדר במחסן");
 assert.equal(r.did,"צילמתי כל פריט והדבקתי תמונה גדולה על המדף וסידרתי את דף הליקוט לפי הסדר במחסן");assert.ok(text.includes(r.did));assert.match(r.change,/ההחזרות ירדו בחצי/);
 assert.ok(r.others.length>=2,"each act can still be chosen by itself");
 // Without a result that belongs to all of them, and with a first act that already says enough, nothing is joined.
 assert.equal(readOwnCase("צילמתי כל פריט והדבקתי תמונה על המדף.").draft,"לצלם כל פריט");
 assert.equal(readOwnCase("בניתי טבלה שמראה לכל לקוח מה נשאר לו לשלם וכתבתי הודעת תזכורת. מאז כולם משלמים בזמן.").draft,"לבנות טבלה שמראה לכל לקוח מה נשאר לו לשלם");
});
// The rules below were added after the first closed set had been run (decision-log.md, D23). Every sentence here was written for the test; none is taken from a closed set.
const readsAs=rows=>{for(const [text,did,change=""] of rows){const r=readOwnCase(text);assert.equal(r.did||"",did,text);assert.equal(r.change||"",change,text);if(did)assert.ok(text.includes(r.did),"copied, not rewritten");}};
test("what people say they do is read from «that I»; an opinion about them and a thing named before the verb are not",()=>{
 readsAs([
  ["מה שאני עושה ביום יום זה שאני מתקן מזגנים בבתים בשכונה","מתקן מזגנים בבתים בשכונה"],
  ["אומרים לי שאני מסביר טוב מתמטיקה לילדים",""],
  ["כולם חושבים שאני מכינה מצגות יפות",""],
  ["התחביב שאני עושה בערבים הוא סריגה",""],
  ["הקורס שאני מלמדת הוא על ניהול זמן",""]
 ]);
});
test("homework is not a deed for somebody else, and neither is a thing made for oneself that nobody uses",()=>{
 readsAs([
  ["הגשתי עבודת גמר בקורס על ניתוח נתונים",""],
  ["הגשתי תוכנית עסקית לבית קפה של חבר והוא קיבל הלוואה","הגשתי תוכנית עסקית לבית קפה של חבר","הוא קיבל הלוואה"],
  ["בניתי אפליקציה לעצמי לניהול תקציב ואף אחד אחר לא משתמש בה",""],
  ["בניתי לעצמי גיליון תקציב","בניתי לעצמי גיליון תקציב"]
 ]);
});
test("a sentence that only points back gives way to the one that names the work",()=>{
 readsAs([
  ["עשיתי את זה לשכן ואז הוא המליץ עלי. אני משפץ מטבחים קטנים","אני משפץ מטבחים קטנים"],
  ["עשיתי כבר ל 20 לקוחות. אני מצלמת מוצרים לחנויות קטנות","אני מצלמת מוצרים לחנויות קטנות"],
  ["הכנתי לשכנה עוגה לבר מצווה","הכנתי לשכנה עוגה לבר מצווה"]
 ]);
});
test("work told in the present is read when it names what is made, and a title or the opening of a list is not",()=>{
 readsAs([
  ["אני מעצבת לוגואים לעסקים קטנים","אני מעצבת לוגואים לעסקים קטנים"],
  ["אני עורכת סרטונים לאינסטגרם של מסעדות","אני עורכת סרטונים לאינסטגרם של מסעדות"],
  ["אני מעצבת פנים",""],["אני מנהלת חנויות",""],["אני עורכת דין",""],["אני מפתח תוכנה",""],
  ["אני עובדת חצי משרה בספרייה ובערבים מלמדת אנגלית מבוגרים","מלמדת אנגלית מבוגרים"],
  ["אני נהג משאית ובסופי שבוע מתקן אופניים לשכנים","מתקן אופניים לשכנים"],
  ["אני אמא לשלושה ובערבים מכינה ארוחת ערב",""],
  ["אני עושה כמה דברים במקביל: מלמדת גיטרה מבוגרים, ומעצבת הזמנות לאירועים","מלמדת גיטרה מבוגרים"],
  ["אני עושה דברים מעץ לגינות","אני עושה דברים מעץ לגינות"]
 ]);
 // Three trades in one sentence: the one that the rest of the text goes on about.
 assert.equal(readOwnCase("אני מתקנת מחשבים, מלמדת גיטרה ומסדרת ארונות. את הארונות עשיתי כבר לשמונה משפחות, וכל ארון אחר.").did,"מסדרת ארונות");
});
test("English work in the present is read after I, and an opinion or a job is not",()=>{
 readsAs([
  ["I teach yoga to pregnant women twice a week","I teach yoga to pregnant women twice a week"],
  ["I usually fix laptops for my neighbours","I usually fix laptops for my neighbours"],
  ["I think I can teach people to cook",""],["I work at a bank and I hate it",""],["I don't teach anymore",""]
 ]);
});
test("what came of it is something that somebody or something else did; a length of time, half a job and the next item of a list are not",()=>{
 readsAs([
  ["אני מסדרת ארונות, בעיקר למשפחות, כבר שנה וחצי","אני מסדרת ארונות, בעיקר למשפחות"],
  ["אני מתקינה וילונות, ובבקרים עובדת חצי משרה במשרד","אני מתקינה וילונות"],
  ["כתבתי נוהל פתיחה לסניף, ושאלון קצר לעובדים","כתבתי נוהל פתיחה לסניף"],
  ["כתבתי נוהל פתיחה לסניף, והדגש היה על בטיחות","כתבתי נוהל פתיחה לסניף"],
  ["כתבתי נוהל פתיחה לסניף, והסניף נפתח עכשיו בזמן","כתבתי נוהל פתיחה לסניף","הסניף נפתח עכשיו בזמן"],
  ["כתבתי נוהל פתיחה לסניף, והמנהלת מרוצה מאוד","כתבתי נוהל פתיחה לסניף","המנהלת מרוצה מאוד"],
  ["הכנתי דף הוראות למכונה, והם תלו אותו על הקיר","הכנתי דף הוראות למכונה","הם תלו אותו על הקיר"],
  ["בניתי טופס הזמנות לחנות, וזה חוסך להם שעה ביום","בניתי טופס הזמנות לחנות","זה חוסך להם שעה ביום"],
  ["כתבתי מדריך לשכנים, ושלושה מהם הדפיסו אותו","כתבתי מדריך לשכנים","שלושה מהם הדפיסו אותו"],
  ["החלפתי את המנוע של השער. מאז השער נתקע אולי פעם בחודש","החלפתי את המנוע של השער","מאז השער נתקע אולי פעם בחודש"]
 ]);
});
test("a result told by the people who got it is kept in their words, and their opinion of the writer is not a result",()=>{
 readsAs([
  ["תיקנתי מזגן לשכנה. השכנים אומרים לי שעכשיו הבית שלה קריר גם בצהריים","תיקנתי מזגן לשכנה","הבית שלה קריר גם בצהריים"],
  ["אני מסדרת ארונות למשפחות. לקוחות מספרות לי שמאז הן מגיעות לעבודה בזמן","אני מסדרת ארונות למשפחות","הן מגיעות לעבודה בזמן"],
  ["אני מסדרת ארונות למשפחות. לקוחות אומרות לי שכדאי לי לפתוח עסק","אני מסדרת ארונות למשפחות"],
  ["אני מסדרת ארונות למשפחות. לקוחות אומרות לי שאני הכי טובה בעיר","אני מסדרת ארונות למשפחות"],
  ["אני מסדר את לוח התורנויות. כולם אומרים שמאז שאני עושה את זה יש פחות ריבים","אני מסדר את לוח התורנויות","מאז שאני עושה את זה יש פחות ריבים"]
 ]);
});
