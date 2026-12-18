// Public procurement snapshot. No free text leaves the device. Verify new dates at the issuer.
import {renderHiring} from "./ai-demand.js";
import {renderResearchDemand} from "./research-demand.js";
import {renderPayerSearch,searchWords} from "./payer-search.js";
import {matchFamily} from "./ai-demand.js";
export const checked = "2026-12-16";
export const topics = [
 ["ai","הדרכה והטמעה של כלי AI",/הטמע.{0,20}(?:AI|בינה מלאכותית)|(?:סדנ|הדרכ|הכשר).{0,24}(?:AI|בינה מלאכותית)/iu],
 ["digital","ניהול קמפיינים ושיווק דיגיטלי",/קמפיינ|קמפיין|שיווק דיגיטלי|ניהול מדיה|ניהול רשתות/],
 ["web","פיתוח אתרים ומערכות לקוחות",/(?:פיתוח|בניית|הקמת|תחזוקת) אתר/],
 ["impact","מחקר הערכה וניתוח השפעה",/מחקרי? הערכה|הערכת השפע|מדידת השפע/],
 ["survey","ביצוע סקרים",/ביצוע סקר|סקרי בריאות|סקרי תזונה/]
];
export const notices = [
 ["ai","משרד האוצר","הדרכה והטמעת כלי AI מתקדמים · 4000625875","2026-12-27","https://www.mr.gov.il/ilgstorefront/he/p/4000625875","זה הליך מחליף. בדקו את דרישות הניסיון ואת מסמכי ההליך העדכני.","2026-12-23"],
 ["ai","בנק ישראל","הדרכה והטמעת כלי בינה מלאכותית · 56/26","2026-12-17","https://www.boi.org.il/101006?culture=he","מכרז דו־שלבי. בדקו מיד את תנאי הסף ואת אופן ההגשה הממוכן."],
 ["digital","ג'וינט ישראל","פרסום ושיווק דיגיטלי","2026-12-24","https://thejoint.org.il/tenders/advertising-and-digital-marketing-services/","בדקו אילו שירותים נדרשים מעבר ליצירת תוכן ואילו דוגמאות צריך לצרף."],
 ["digital","מועצה אזורית תמר","ניהול מדיות וקמפיינים דיגיטליים · 17/26","2026-12-27","https://ma-tamar.org.il/bids/","חפשו את 17/26 ברשימה. פורסמה עלות מסמכים של 500 ש״ח. בדקו את תנאי הסף לפני רכישה."],
 ["web","מועצה מקומית סביון","אתר אינטרנט, אפליקציה יישובית ומערכת CRM · 44/2026","2026-12-17","https://savyon.muni.il/bids/?id=185","הבקשה כוללת גם אפליקציה ותחזוקה. בדקו אם ניתן לספק את המכלול או להשתלב עם ספק אחר."],
 ["impact","ג'וינט ישראל","הערכת ההשפעה והכדאיות של שנת שירות לאומי למבוגרים","2026-12-27","https://thejoint.org.il/tenders/senior-national-service-impact-evaluation-tender/","נדרש ניסיון מוכח במחקרי הערכה, מחקר חברתי יישומי וניתוח כלכלי־חברתי."],
 ["survey","משרד הבריאות","ביצוע סקרי בריאות ותזונה · 69/2026","2026-12-30","https://mr.gov.il/ilgstorefront/he/p/4000625370","בדקו את היקף איסוף הנתונים ואת דרישות הצוות. יכולת ניתוח לבדה עשויה שלא להספיק.","2026-12-29"]
].map(([topic,org,scope,end,url,note,start])=>({topic,org,scope,end,url,note,start}));

export function localDate(now=new Date()){
 return new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Jerusalem"}).format(now);
}
export function shortlist(topic,day=localDate(),rows=notices){
 // Conservative cutoff: remove at midnight on submission day, before any hour-specific deadline.
 return rows.filter(n=>n.topic===topic && day>=checked && day<n.end)
   .sort((a,b)=>b.end.localeCompare(a.end));
}
export function suggestedTopic(offer){
 const hits=topics.filter(([, ,pattern])=>pattern.test(offer||""));
 return hits.length===1?hits[0][0]:"";
}
const date=d=>d.split("-").reverse().join(".");
// "דוח" alone is a word of every office. It names this process only beside what the report is made from, or how it is kept up.
const REPORTS=/מכמה מערכות|שיטס|אקסל|דשבורד|לוח מחוונים|נתונים|כללי חריגה|דוח(?:ות)?\s+(?:יומי|שבועי|חודשי|מכירות|ניהולי|אוטומטי|שמתעדכ)/;
/** @returns {string|undefined} the first of these texts that names a process the job notices were counted for */
export const processIn=texts=>texts.find(t=>{const f=matchFamily(t||"");return f&&(f!=="reports"||REPORTS.test(t));});
// Beside the decision: who already pays for a process like this one. A process the lexicon does not know gets a search the person runs alone.
export function renderWhoPays(parent,texts){
 if(renderResearchDemand(parent,[texts.find(t=>typeof t==="string"&&t.trim())]))return;
 const process=processIn(texts);
 if(process){if(!parent.querySelector(".demand-hiring"))renderHiring(parent,process);}
 else if(searchWords(texts.find(Boolean)))renderPayerSearch(parent,{direction:texts.find(Boolean)});
}
export function renderDemand(parent,offer,chooseSource,day=localDate()){
 if(renderResearchDemand(parent,[offer],{day}))return;
 function add(tag,content,host=parent,css=""){
  const node=document.createElement(tag);
  node.className=css;
  node.textContent=content;
  host.append(node);
  return node;
 }
 function source(label,url,host){
  const a=add("a",label+" ↗",host);
  a.href=url;
  a.target="_blank";
  a.rel="noopener noreferrer";
  a.referrerPolicy="no-referrer";
 }
 renderHiring(parent,offer);
 const panel=add("details","",parent,"clarity-secondary demand-sources");
 add("summary","מי פרסם בקשה לשירות כזה?",panel);
 add("p","פרסומים שנבדקו ידנית ב־"+date(checked)+". בדקו שהשירות והקהל מתאימים לכם. ייתכנו שינויים במועדים ובדרישות.",panel,"small");
 const label=add("label","איזה שירות לבדוק?",panel);
 const select=add("select","",label);
 select.style.cssText="display:block;width:100%;max-width:100%;font:inherit;padding:.65em;border-radius:.6em;background:white;color:#163c40";
 add("option","בחרו תחום",select).value="";
 for(const [key,name] of topics)add("option",name,select).value=key;
 add("option","השירות שלי שונה",select).value="other";
 const result=add("div","",panel);
 result.setAttribute("aria-live","polite");
 function render(){
  result.replaceChildren();
  const key=select.value;
  if(!key)return;
  const rows=shortlist(key,day);
  if(!rows.length)add("p","אין כרגע פרסום מתאים במאגר המצומצם. אפשר להיעזר בהנחיית החיפוש שבהמשך. היעדר תוצאה אינו מעיד שאין ביקוש.",result);
  else add("p","נמצאה בקשה בתחום שבחרתם. לפני השקעה בהצעה, פתחו את המקור ובדקו מועד, התאמה ותנאי סף. ההגשה רק לפי ההליך הרשמי.",result);
  for(const row of rows){
   const card=add("article","",result);
   card.style.cssText="padding:1rem 0;border-top:1px solid #b6cfca;overflow-wrap:anywhere";
   add("strong",row.org,card);
   add("p",row.scope,card);
   add("p",(row.start&&day<row.start?"תחילת הגשה "+date(row.start)+" · ":"")+"מועד אחרון שפורסם "+date(row.end),card,"small");
   add("p",row.note,card);
   source("לבדיקת הפרסום הרשמי",row.url,card);
   if(chooseSource){
    const take=add("button","להעביר את הקישור לטופס הבדיקה",card,"text-action");
    take.type="button";
    take.onclick=()=>chooseSource(row.url);
   }
  }
  const name=topics.find(t=>t[0]===key)?.[1];
  if(name){
   const query='"'+name+'" ("דרוש ספק" OR "הזמנה להציע הצעות" OR "מחפשים פרילנסר" OR "קול קורא") -דרושים';
   source("חיפוש נוסף בגוגל לפי התחום בלבד","https://www.google.com/search?q="+encodeURIComponent(query),add("p","",result));
  }
 }
 select.value=suggestedTopic(offer);
 select.onchange=render;
 panel.ontoggle=()=>{if(panel.open)render()};
 render();
}
