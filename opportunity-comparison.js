import {contextMode} from "./journey-profile.js";
// Bounded comparison of already eligible directions; not a revenue or feasibility score.
const clean=x=>String(x??"").trim();
const eligible=v=>v&&v.assessment&&v.assessment.status!=="excluded"&&clean(v.deliverable)&&clean(v.buyer)&&clean(v.pain)&&Array.isArray(v.evidence)&&v.evidence.length&&v.evidence.every(e=>typeof e==="string"&&e.trim());
const key=v=>JSON.stringify([clean(v.deliverable),clean(v.buyer),clean(v.pain)]);
const isCombined=v=>v.type==="combined";
export function comparisonConstraints(profile){
 const values=profile?.constraints?.status==="reported"&&Array.isArray(profile.constraints.value)?profile.constraints.value.map(x=>clean(x).replace(/[.!]$/,"")):[];
 return {hour:values.includes("עד שעה לניסוי הראשון")||values.includes("לכל היותר שעה לניסוי הראשון"),noBuild:values.includes("בלי לבנות מוצר חדש")||values.includes("ללא בניית מוצר חדש"),noContact:contextMode(profile)!=="commercial"};
}
export function compareOpportunities(valid,profile,{reportedBuyer="",transferFor=()=>null,preferredId=""}={}){
 const constraints=comparisonConstraints(profile),seen=new Set(),direct=[];
 for(const v of valid){if(!eligible(v)||seen.has(key(v)))continue;seen.add(key(v));direct.push(v);}
 const sameBuyer=v=>!!clean(reportedBuyer)&&clean(v.buyer)===clean(reportedBuyer);
 const preferSimple=constraints.hour||constraints.noBuild;
 // Respect an explicit previously selected direction first. Exact reported audience next.
 // Only distinguish one source vs multiple-source synthesis for a bounded first test.
 // Do not turn a missing contact, AI mention or a new context into a cost estimate.
 const sorted=direct.slice().sort((a,b)=>Number(b.id===preferredId&&!!preferredId)-Number(a.id===preferredId&&!!preferredId)||Number(sameBuyer(b))-Number(sameBuyer(a))||(preferSimple?Number(isCombined(a))-Number(isCombined(b)):0));
 const first=sorted[0];
 if(!first)return {recommended:null,options:[],remaining:[],constraints,reason:""};
 const matched=sameBuyer(first)&&sorted.some(v=>!sameBuyer(v));
 const simpler=preferSimple&&!isCombined(first)&&sorted.some(isCombined);
 const reason=preferredId&&first.id===preferredId?"שמרנו את הכיוון שכבר בחנתם.":matched?"הכיוון תואם לקהל שכבר ציינתם במפורש.":simpler?"התחלנו בכיוון שאינו דורש שילוב של שתי יכולות שונות, כדי לצמצם את מספר ההנחות בבדיקה הראשונה.": "נקודת פתיחה לפי עיגון בניסיון, לא דירוג של פוטנציאל הכנסה.";
 const option=(v,transfer=false,base=null)=>{
  const bounded=constraints.hour?"הגבילו את הבדיקה לעד שעה. ":"";
  const noBuild=constraints.noBuild?"בלי לבנות מוצר מלא או להתחייב לפיתוח. ":"";
  const next=constraints.noContact?"בדקו חלק קטן בהקשר שבו מותר לכם לעבוד, על מידע מדומה או לא חסוי, מול הדרך הרגילה.":constraints.noBuild?"בררו מקרה אחד של הבעיה ואת הפתרון הקיים, לפני בנייה.":transfer?"בררו אם המצב חוזר בהקשר החדש ומה שונה בו מהניסיון שלכם.":isCombined(v)?"בדקו אם שתי הפעולות באמת נדרשות באותו מקרה.":"בררו מקרה אחד של הבעיה, מה עושים היום ומה עדיין חסר.";
  return {v,transfer,base,key:key(v),proximity:transfer?"העברה להקשר חדש":isCombined(v)?"שילוב פעולות מהניסיון":"כיוון הנשען על פעולה מדווחת",test:bounded+noBuild+next,unknown:transfer?"האם היכולת מתאימה להקשר החדש":isCombined(v)?"האם החיבור מוסיף ערך מעבר לכל פעולה בנפרד":"האם הבעיה קיימת אצל אדם מהקהל",matchedBuyer:!transfer&&sameBuyer(v)};
 };
 const options=sorted.slice(0,3).map(v=>option(v));
 // The original transfer hypothesis remains optional. A new context cannot outrank an existing direct source.
 for(const v of sorted){if(options.length>=3)break;const x=transferFor(v);if(!x||!clean(x.buyer)||!clean(x.deliverable)||!clean(x.pain)||seen.has(key(x))||!Array.isArray(x.evidence)||JSON.stringify(x.evidence)!==JSON.stringify(v.evidence))continue;seen.add(key(x));options.push(option(x,true,v));}
 return {recommended:options[0],options,remaining:sorted.slice(3),constraints,reason};
}

// Preserve explicit first-test constraints through the existing action/export path.
export function boundFirstTest(next,profile){
 const c=comparisonConstraints(profile);const n=clean(next);if(!n)return n;
 return (c.hour?"הגבילו את הבדיקה הראשונה לעד שעה. ":"")+(c.noBuild?"בשלב הבדיקה אין צורך לבנות מוצר חדש. ":"")+n;
}
