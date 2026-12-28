import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {priorActionPlan} from "../transition-ownership.js";
import {toItems} from "../api/_lib/engine.js";
// Invented cases. The need is written as the buyer would say it; the message is sent by someone else.
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
const ctx=vm.createContext({priorActionPlan,priorOutcomeEnabled:()=>true});
vm.runInContext(app.slice(app.indexOf("const journeyState="),app.indexOf("function groupVisualMap("))+";globalThis.f={journeyState,journeyOutput,buyerSpeaks,ownDeed}",ctx);
const f=ctx.f,said="אני מגיע לפניות מהאתר רק בערב, ולא יודע מה היה דחוף",plain="תורים שמתבטלים ברגע האחרון";
const state=(extra={})=>Object.assign(f.journeyState({origin:"existing",buyer:"בעלי עסקים קטנים",deliverable:"תהליך שממיין פניות",pain:said}),{confirmed:true,supportMode:"explore",demand:"known",ability:"unknown",access:"direct"},extra);
const all=[["direct",{}],["intro",{access:"intro"}],["none",{access:"none"}],["ready",{supportMode:"grounded",supportEvidence:"סידרתי יומן תורים במרפאה",demand:"paid",ability:"tested"}]];
test("in every message the buyer's own words are quoted, so they do not read as the sender's problem",()=>{
 for(const [name,x] of all){const msg=f.journeyOutput(state(x)).msg;assert.ok(msg.includes('"'+said+'"'),name+": "+msg);assert.doesNotMatch(msg,/במצב הזה: אני|לנושא של אני/,name);}
 assert.match(f.journeyOutput(state()).msg,/איך אפשר לעזור למי שאומר: "אני מגיע[^"]+"\. זה קורה גם אצלך\?/);
});
test("a need with no speaker keeps the wording it had",()=>{
 for(const [name,x] of all){const msg=f.journeyOutput(state({...x,pain:plain})).msg;assert.ok(msg.includes(plain),name);assert.doesNotMatch(msg,/למי שאומר|"/,name);}
});
test("speaker check: prefixes count, look-alike words do not",()=>{
 for(const x of ["הטכנאים שלי נוסעים שוב","אין לנו דרך לדעת","מטופלים מגיעים בלי טופס, ואני מחכה","משפחות פונות אלינו"])assert.equal(f.buyerSpeaks(x),true,x);
 for(const x of [plain,"לילות בלי מענה","אניות מתעכבות בנמל","הלקוח שליווינו עזב",""])assert.equal(f.buyerSpeaks(x),false,x);
});
test("of two quoted passages, the deed is the one a message can open with; both stay as evidence",()=>{
 const text="הפניות מהאתר הגיעו בלי סדר. בניתי לעסק קטן תהליך שממיין אותן.";
 const d={title:"סדר בפניות",quotes:["הפניות מהאתר הגיעו בלי סדר","בניתי לעסק קטן תהליך שממיין אותן"],deliverable:"תהליך",buyer:"בעל עסק",pain:said,loss:"זמן",metric:"שעות",context:"",relation:"כתבתם",mechanism:"",first_test:"",test_signal:"",market_sector:"unknown",help_focus:"unknown",pain_map:"unknown"};
 const r=toItems({route:"direct",clarify_reason:"",directions:[d]},text);
 assert.equal(r.items.length,1);assert.equal(r.items[0].span,d.quotes[1]);assert.deepEqual(r.items[0].evidence,d.quotes);
});
test("the reminder is a valid calendar file two days ahead, with the whole link inside",()=>{
 const c=vm.createContext({TextEncoder});vm.runInContext(app.slice(app.indexOf("const reminderFile="),app.indexOf("const resumeUrl="))+";globalThis.r=reminderFile",c);
 const url="https://example.test/#c="+"aB9_-".repeat(100),ics=c.r(url,new Date(2026,11,30,18,5));
 assert.ok(ics.split("\r\n").every(x=>Buffer.byteLength(x)<=75));const flat=ics.replace(/\r\n /g,"");
 assert.match(flat,/DESCRIPTION:מה קרה עם ההודעה ששלחתם\? [^\r]*\\n\\n/);assert.ok(flat.split("DESCRIPTION:")[1].split("\r\n")[0].endsWith(url),"the words come first and the link last, whole");assert.match(flat,/DTSTART:20270101T100000\r\nDTEND:20270101T101000/);assert.match(flat,/^BEGIN:VCALENDAR[\s\S]*END:VCALENDAR\r\n$/);
});
const cal=vm.createContext({TextEncoder,priorActionPlan,priorOutcomeEnabled:()=>true});
vm.runInContext(app.slice(app.indexOf("const journeyState="),app.indexOf("function groupVisualMap("))+app.slice(app.indexOf("const reminderFile="),app.indexOf("const resumeUrl="))+";globalThis.f={journeyState,journeyOutput,planFile,plannedAt,reminderFile}",cal);
const unfold=x=>x.replace(/\r\n /g,""),line=(ics,k)=>unfold(ics).split("\r\n").find(x=>x.startsWith(k+":")).slice(k.length+1);
test("the time a person sets becomes a valid calendar file that says who, and holds the message",()=>{
 const now=new Date(2026,11,30,18,5),url="https://example.test/#c=zAb9_-",j=state({planWho:"נועם",planDay:"2027-01-03",planTime:"09:30"}),msg=f.journeyOutput(j).msg;
 const ics=cal.f.planFile(j,url,now);
 assert.ok(ics.split("\r\n").every(x=>Buffer.byteLength(x)<=75));assert.ok(!/[^\r]\n/.test(ics),"every line ends the way a calendar reads it");
 assert.match(ics,/^BEGIN:VCALENDAR\r\n[\s\S]*END:VCALENDAR\r\n$/);assert.match(line(ics,"DTSTAMP"),/^\d{8}T\d{6}Z$/);
 assert.equal(line(ics,"DTSTART"),"20270103T093000");assert.equal(line(ics,"DTEND"),"20270103T094000");
 assert.equal(line(ics,"SUMMARY"),"אמרתם שתכתבו היום לנועם");
 const wa="https://wa.me/?text="+encodeURIComponent(msg);assert.equal(line(ics,"URL"),wa);assert.ok(line(ics,"DESCRIPTION").endsWith("לפתוח את ההודעה בוואטסאפ:\\n"+wa));
 assert.equal(line(cal.f.planFile(state({planWho:"Noa",planDay:"2027-01-03",planTime:"09:30"}),url,now),"SUMMARY"),"אמרתם שתכתבו היום ל-Noa");
 assert.equal(line(cal.f.planFile(state({planDay:"2027-01-03",planTime:"09:30"}),url,now),"SUMMARY"),"אמרתם שתכתבו היום");
});
test("a message too long for a link stays in the calendar as text, and a name cannot break the file",()=>{
 const now=new Date(2026,11,30,18,5),url="https://example.test/#c=zAb9_-",ics=cal.f.planFile(state({outreach:"שלום, ".repeat(300),planWho:"א\r\nEND:VEVENT",planDay:"2027-01-03",planTime:"09:30"}),url,now);
 assert.equal(line(ics,"URL"),url);assert.equal(unfold(ics).split("\r\n").filter(x=>x==="END:VEVENT").length,1);
});
test("no file for a time that passed or was not filled in; a step without a message gets its own words",()=>{
 const now=new Date(2026,11,30,18,5),url="https://example.test/#c=z";
 for(const x of [{},{planDay:"2026-12-30",planTime:"18:00"},{planDay:"2027-01-03"},{planTime:"09:30"},{planDay:"מחר",planTime:"09:30"}])assert.equal(cal.f.planFile(state(x),url,now),null,JSON.stringify(x));
 const ics=cal.f.planFile(state({supportMode:"practice",planWho:"נועם",planDay:"2027-01-03",planTime:"09:30"}),url,now);
 assert.equal(line(ics,"SUMMARY"),"אמרתם שתעשו היום את הצעד הבא");assert.equal(line(ics,"URL"),url);assert.ok(!ics.includes("נועם"));
});
test("the question of what happened comes two days after the time that was set, not before the message went out",()=>{
 const now=new Date(2026,11,30,18,5),j=state({planDay:"2027-01-03",planTime:"09:30"});
 assert.equal(line(cal.f.reminderFile("https://example.test/",now,cal.f.plannedAt(j,now)),"DTSTART"),"20270105T100000");
});
test("a request for an introduction reads the same for any buyer, singular or plural",()=>{
 for(const buyer of ["מנהלת משרד בארגון שמחזיק ארכיון בנייר","בעלים של חוות סוסים","בעלי עסקים קטנים"]){
  const intro=f.journeyOutput(state({access:"intro",buyer})).msg,none=f.journeyOutput(state({access:"none",buyer})).msg;
  assert.ok(intro.includes("עולה לך מישהו שזה קורה אצלו, למשל "+buyer+"?"),intro);assert.ok(none.includes("שמכיר מקרוב אנשים כאלה, למשל "+buyer+"?"),none);
  assert.ok(!intro.includes("מישהו מ"+buyer));
 }
});
test("the opening never says her or them before the reader knows who that is",()=>{
 const own=x=>f.ownDeed(state({supportMode:"grounded",supportEvidence:x}));
 assert.equal(own("בניתי לה טבלה אחת שכל פנייה נכנסת אליה עם תאריך לחזרה"),"בניתי טבלה אחת שכל פנייה נכנסת אליה עם תאריך לחזרה");
 assert.equal(own("הפניות נעלמו, אז שלחתי להם הודעה אחת יום לפני ההגעה"),"שלחתי הודעה אחת יום לפני ההגעה");
 assert.equal(own("הדרכתי אותם לפני כל משמרת ראשונה"),"");
 assert.equal(own("בניתי לוח זמנים שכל ספק מאשר יום לפני"),"בניתי לוח זמנים שכל ספק מאשר יום לפני");
});
test("a deed told after its situation opens the message, in the person's exact words",()=>{
 const own=x=>f.ownDeed(state({supportMode:"grounded",supportEvidence:x}));
 for(const [told,deed] of [
  ["הספקים הגיעו בשעות לא נכונות, אז בניתי לוח זמנים שכל ספק מאשר יום לפני.","בניתי לוח זמנים שכל ספק מאשר יום לפני"],
  ["בסוף כתבתי מדריך של עמוד אחד, ומאז חדשים מסתדרים לבד.","כתבתי מדריך של עמוד אחד, ומאז חדשים מסתדרים לבד"],
  ["התחלתי לשלוח לכל מתאמן חדש הודעה אחרי האימון השלישי.","התחלתי לשלוח לכל מתאמן חדש הודעה אחרי האימון השלישי"],
  ["ואני התקשרתי לכל משפחה לפני המפגש הראשון","אני התקשרתי לכל משפחה לפני המפגש הראשון"]]){assert.equal(own(told),deed,told);assert.ok(told.includes(deed));}
 for(const x of ["חסרו תמיד שלושה מסמכים, אז ביקשתי אותם מראש","התחלתי לעשות איתם שיחה שבוע לפני","התחלתי ללמוד לבנות אוטומציות","היה קשה, אז רציתי לסדר את היומן","בצוות שלנו בנינו תהליך חדש","הייתי טכנאי שירות של מכונות קפה","נמאס לי, אז בעצם מישהו אחר כתב תוכנית"])assert.equal(own(x),"",x);
});
