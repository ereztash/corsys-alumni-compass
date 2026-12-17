// The demand lexicon for AI implementation, written in the buyer's words.
// The question it answers: who already pays today, in salary, for a process the user knows how to shorten?
// A business rarely writes "AI implementation". It hires a person for the process, in public, with a date.
// Layers of evidence, strongest first: money already allocated (procurement, in demand-sources.js),
// hiring for the process (here), a request in the buyer's words (the search hint in demand-sources.js).
// No free text leaves the device: the live search carries only a title from this file.
import {hiringChecked, hiringCounts} from "./ai-demand-snapshot.js";

export const RECENT_DAYS = 30;
const AI_WORD = /בינה מלאכותית|(?<![A-Za-z])AI(?![A-Za-z])|אוטומצי|צ.?אטבוט|פרומפט|GPT/i;

// provider: how the user describes what they did, and the words of the compass's own local deliverables
// (a closed list in app.js). Labels and the reason for each: docs/release-readiness/connection-labels.json.
// A word earns its place only when it names the work. An industry, or a shared word like "reminder" or "with a
// demonstration", does not. Activities with no single process (choosing, preparing) stay unmapped, and the user chooses.
// hiring: titles a business posts for this process.
// match: the ad title must fit, so a search that drifts to another job is not counted.
export const families = [
 {key:"appointments",name:"תורים, תזכורות וביטולים",provider:/תזכור[^,.]{0,25}(?:תור|פגיש|ביקור)|(?:פגישות|ביקורים)[^,.]{0,12}תזכור|תורים|לתור|ביטול|אי.?הגעה|זימון/,
  pain:"תזכורות, ביטולים ותיאום תורים מחדש",offer:"תזכורת ואישור הגעה אוטומטיים לפני כל תור, עם עדכון ביומן",
  hiring:[{q:"מזכירה רפואית",match:/מזכיר.{0,8}רפוא/},{q:"מזכירה לקליניקה",match:/מזכיר.{0,12}(קליניק|מרפא)/},{q:"זימון תורים",match:/זימון/}]},
 {key:"service",name:"מענה ללקוחות ושאלות חוזרות",provider:/שירות לקוחות|(?<!מ)מוקד|נציג|שאלות החוזרות|שאלות חוזרות|לקוחות כועסים|תשובות מאושרות/,
  pain:"מענה לפניות שחוזרות על עצמן",offer:"מאגר תשובות שהנציגים או הבוט שולפים ממנו, עם העברה לנציג כשצריך",
  hiring:[{q:"נציג שירות לקוחות",match:/נציג.{0,8}שירות|שירות לקוחות/},{q:"מוקדן",match:/מוקד/},{q:"מנהל מוקד",match:/מנהל.{0,8}מוקד/}]},
 {key:"recruiting",name:"גיוס, סינון וקליטה",provider:/גיוס|מגייס|מועמד|ראיון|השמה|קליטה|משאבי אנוש|עובדים חדשים|שאלון סינון/,
  pain:"סינון מועמדים וקליטת עובדים",offer:"שאלון סינון וסיכום מועמד לפני הראיון, ותוכנית קליטה שנשלחת לבד",
  hiring:[{q:"רכזת גיוס",match:/רכז.{0,8}גיוס|גיוס/},{q:"מגייסת",match:/מגייס/},{q:"משאבי אנוש",match:/משאבי אנוש|HR/i}]},
 {key:"bookkeeping",name:"קבלות, חשבוניות ומסמכים",provider:/קבלות|חשבוני|הנהלת חשבונות|מנהלת חשבונות|מנהל חשבונות|רואה חשבון|רואי חשבון|הדוח השנתי/,
  pain:"איסוף ומיון ידני של מסמכים מלקוחות",offer:"קליטת קבלות ומסמכים, מיון אוטומטי ותזכורת למי שעוד לא שלח",
  hiring:[{q:"מנהלת חשבונות",match:/מנהל.{0,8}חשבונות|הנהלת חשבונות|הנה"ח/},{q:"פקידת הנהלת חשבונות",match:/הנהלת חשבונות|הנה"ח|חשבונות/},{q:"משרד רואה חשבון",match:/רואה.?חשבון|רו"ח|רואי חשבון/}]},
 {key:"operations",name:"משמרות, הזמנות ותיאום ספקים",provider:/מחסן|ליקוט|משמרות|קבלני משנה|קבלני המשנה|לוח שבועי|תפעול|לוגיסטיק|סידור עבודה|תכנון כמויות|תכנון קיבולת|אחריות ותלויות|אחריות ותנאי מסירה/,
  pain:"תיאום ידני של משמרות, הזמנות וספקים",offer:"לוח תיאום אחד שמתעדכן לבד ושולח לכל צד מה עליו לעשות",
  hiring:[{q:"מתאם לוגיסטיקה",match:/לוגיסטיק/},{q:"סדרן",match:/סדרנ|סידור עבודה/},{q:"מתאם פרויקטים",match:/מתא[םמ].{0,8}(פרויקט|תכנון|ביצוע)/}]},
 {key:"reports",name:"דוחות ונתונים מכמה מערכות",provider:/דוח|מכמה מערכות|שיטס|אקסל|דשבורד|לוח מחוונים|ניתוח נתונים|כללי חריגה/,
  pain:"הכנה ידנית של דוחות מכמה מקורות",offer:"דוח שמתעדכן לבד מכל המערכות ונשלח למי שצריך",
  hiring:[{q:"אנליסט נתונים",match:/אנליסט|נתונים|data|analyst/i},{q:"מפתח BI",match:/BI/},{q:"רכז מידע",match:/רכז.{0,8}(מידע|נתונים)/}]},
 {key:"sales",name:"פניות, לידים ומעקב מכירה",provider:/מכירות|סגירה|לידים|לקוחות קבועים|מנהלי רכש|שיווק/,
  pain:"מענה ראשון לפניות ומעקב אחריהן",offer:"מענה ראשון מהיר לכל פנייה ותזכורת מעקב עד שיש תשובה",
  hiring:[{q:"נציג מכירות",match:/מכירות/},{q:"מנהל לקוחות",match:/מנהל.{0,8}לקוח|Account/i},{q:"מתאמת פגישות",match:/מתא[םמ].{0,8}פגישות/}]},
 {key:"training",name:"הדרכה, הסבר וחומרי לימוד",provider:/לימדתי|הדרכה|בהדרכה|דפי עבודה|דף הסבר|תרגול|תרגיל|מתרגל|הכשרת|חומרי לימוד|לתלמידים|(?<!עם )המחשה|בדיקת הבנה/,
  pain:"הכנת חומרי הדרכה והסברים שחוזרים על עצמם",offer:"חומרי הדרכה והסבר מותאמים, שנבנים מהידע שכבר קיים בארגון",
  hiring:[{q:"רכז הדרכה",match:/הדרכ/},{q:"מנהל הדרכה",match:/מנהל.{0,8}הדרכ/},{q:"מפתח הדרכה",match:/(מפתח|פיתוח).{0,10}(הדרכ|תוכן|לומדה)/}]},
 {key:"ai",name:"הטמעת כלי AI ואוטומציות בארגון",provider:AI_WORD,
  pain:"הטמעה של כלים שכבר נקנו אצל העובדים",offer:"הטמעה של כלי אחד על תהליך אחד, עם הדרכה קצרה לצוות",
  hiring:[{q:"הטמעת AI",match:/AI|בינה מלאכותית/i},{q:"אוטומציות עסקיות",match:/אוטומצי|automation|(?<![A-Za-z])AI(?![A-Za-z])|בינה מלאכותית/i,exclude:/QA|בודק|בדיקות/},{q:"מטמיע מערכות",match:/מטמיע|הטמע/}]}
];

export function searchUrl(q){return "https://www.drushim.co.il/jobs/search/"+encodeURIComponent(q)+"/";}

// The text is the compass deliverable, and its head comes first ("תבנית דוח שבועי ..., עם הדרכה קצרה").
// So the family whose word appears earliest wins. None, or a tie, leaves the choice to the user.
export function matchFamily(text){
 // The area the compass appends says who the customer is, not which process this is.
 const [head,area=""]=String(text||"").split(" בהקשר של ");
 const at=families.map(f=>[f.key,head.search(f.provider)]).filter(([,i])=>i>=0).sort((a,b)=>a[1]-b[1]);
 if(!at.length||(at.length>1&&at[0][1]===at[1][1]))return "";
 // Approved answers for a training body are teaching material, not customer service.
 return at[0][0]==="service"&&/הדרכה/.test(area)?"training":at[0][0];
}
export function hiringFor(key,counts=hiringCounts){
 const f=families.find(x=>x.key===key);
 if(!f)return [];
 const seen=Object.fromEntries((counts[key]||[]).map(([q,...rest])=>[q,rest]));
 return f.hiring.map(t=>{const [fit=null,capped=false,hours=null]=seen[t.q]||[];return {q:t.q,url:searchUrl(t.q),fit,capped,hours};});
}
// "לפחות 24 מודעות ב־9 השעות שלפני הבדיקה": the page holds the newest ads, so a full page in a few hours is volume.
// Counted from the check, not from now: the snapshot is read days later.
export function volume({fit,capped,hours}){
 if(fit===null)return "";
 if(!fit)return "לא נמצאו מודעות בבדיקה";
 const span=hours===null?"":hours<24?(hours<=1?" בשעה שלפני הבדיקה":" ב־"+hours+" השעות שלפני הבדיקה"):(Math.ceil(hours/24)===1?" ביום שלפני הבדיקה":" ב־"+Math.ceil(hours/24)+" הימים שלפני הבדיקה");
 return (capped?"לפחות ":"")+fit+(fit===1?" מודעה":" מודעות")+span;
}
export function opener(f){
 return "ראיתי שאתם מגייסים ל[שם התפקיד מהמודעה]. כמה מהזמן של התפקיד הזה הולך היום על "+f.pain+"?";
}

const date=d=>d.split("-").reverse().join(".");
export function renderHiring(parent,offer,checked=hiringChecked){
 function add(tag,content,host=parent,css=""){
  const node=document.createElement(tag);
  node.className=css;
  node.textContent=content;
  host.append(node);
  return node;
 }
 const panel=add("details","",parent,"clarity-secondary demand-hiring");
 add("summary","מי משלם היום על התהליך שאתם יודעים לקצר?",panel);
 add("p","עסק כמעט לא כותב «הטמעת AI». הוא מגייס אדם לתהליך. מודעת דרושים לתפקיד הזה היא סימן פומבי ומתוארך שהעסק משלם עליו עכשיו."+(checked?" המספרים מבדיקה באתר דרושים ב־"+date(checked)+". הקישור פותח את המודעות של היום.":""),panel,"small");
 const label=add("label","איזה תהליך אתם יודעים לקצר?",panel);
 const select=add("select","",label);
 select.style.cssText="display:block;width:100%;max-width:100%;font:inherit;padding:.65em;border-radius:.6em;background:white;color:#163c40";
 add("option","בחרו תהליך",select).value="";
 for(const f of families)add("option",f.name,select).value=f.key;
 const result=add("div","",panel);
 result.setAttribute("aria-live","polite");
 function render(){
  result.replaceChildren();
  const f=families.find(x=>x.key===select.value);
  if(!f)return;
  add("p","מה אפשר להציע להם: "+f.offer+".",result);
  const list=add("ul","",result);
  for(const t of hiringFor(f.key)){
   const li=add("li","",list);
   const v=volume(t);
   const a=add("a",t.q+(v?" · "+v:"")+" ↗",li);
   a.href=t.url;
   a.target="_blank";
   a.rel="noopener noreferrer";
   a.referrerPolicy="no-referrer";
  }
  const ladder=add("ul","",result,"small");
  add("li","עובדה: המודעה קיימת, עם תאריך ושם המעסיק.",ladder);
  add("li","הסקה: העסק משלם משכורת לתפקיד שחלק ממנו הוא "+f.pain+".",ladder);
  add("li","לבדוק לפני הצעה: שקיצור התהליך שווה לו משהו, ושההחלטה אצל מי שתפנו אליו.",ladder);
  add("p","לפני השאלה, משפט אחד שלכם: מה עשיתם בתהליך דומה, ומה השתנה בעקבותיו.",result,"small");
  add("p","שאלה לפתיחת הפנייה: "+opener(f),result);
  add("p","היעדר מודעה אינו מעיד שאין צורך, ומודעה אינה מעידה שיש תקציב להטמעה.",result,"small");
 }
 select.value=matchFamily(offer);
 select.onchange=render;
 panel.ontoggle=()=>{if(panel.open)render()};
 render();
 return panel;
}
