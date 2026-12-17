// The reader of the person's own sentence: what it must find, what it must leave alone, and that it never rewrites.
// The development texts were open while the rules were written. New texts are measured only by the frozen holdout.
import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {infinitive,personalWords,readGoal,readHours,readOwnCase,MAX_WORDS} from "../own-words.js";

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
