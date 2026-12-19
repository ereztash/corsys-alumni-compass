import {activeFindings} from "./tool-return.js";
import {contextMode} from "./journey-profile.js";
const clean=x=>String(x??"").trim();
// Returned material is a self-report, scoped to its direction.
export function reuseProof(j,basis="",eligible=()=>true){
 const own=clean(basis);if(own)return own;
 const proof=activeFindings(j).find(x=>x.id==="proof"&&x.relation==="relevant");
 return proof&&eligible(proof.text)?clean(proof.text):"";
}
export function assetNeed(j,s){
 if(!clean(s.evidence))return "proof";
 if(contextMode(j.profile)!=="commercial"||j.supportMode==="practice"||!s.buyer||!s.pain)return null;
 return j.access==="none"&&!["asked","paid"].includes(j.demand)?"pain":null;
}
export function researchBrief(j,s){
 if(assetNeed(j,s)!=="pain")return "";
 return ["קהל לבדיקה: "+clean(s.buyer),"מצב לבדיקה: "+clean(s.pain),"חפשו תיאור ציבורי אחד של מקרה שבו המצב התרחש בפועל. שמרו ציטוט מדויק וקישור למקור; בדקו אם המקרה באמת דומה.","לא להסיק מכך שכיחות, ביקוש או נכונות לשלם. בדקו שאין פרטים מזהים או חסויים לפני שימוש בכלי חיצוני."].join("\n\n");
}
// First Contact's no-access route: do not draft a message for an unidentified recipient.
export function contactStep(j,{hasBuyer=false,mode=""}={}){
 if(mode==="review"||mode==="practice")return null;
 if(contextMode(j.profile)!=="commercial")return {next:"בדקו חלק קטן מהכיוון בעצמכם בלי לפנות לאנשים כרגע.",msg:"",mode:"practice",ready:false};
 if(!hasBuyer||j.access==="none")return {mode:"locate",ready:false,msg:"",next:hasBuyer?"חזרו לשיחה מקצועית אחת מהתקופה האחרונה. האם מישהו ביקש מכם עצה או מכיר אדם מהקהל הזה? אם לא מצאתם אדם מתאים, אפשר לעצור או לברר מקור ציבורי אחד. אין צורך להכין הודעה לפני שיש למי לפנות.":"חזרו למקרה אחד שבו אדם נעזר בכם. בדקו מי עוד עשוי להתמודד עם מצב דומה, בלי לנסח פנייה עד שזיהיתם אדם מתאים."};
 return null;
}
