// Optional local business assistance. Match reported experience to the user's existing direction;
// never infer purchase, access, ability, or replace a direction. Abstain on weak or ambiguous matches.
const clean=v=>String(v??"").trim();
const tokens=s=>new Set(clean(s).toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(x=>x.length>=4).map(x=>x.replace(/^[בלמכוהש](?=[א-ת]{4,}$)/u,""))||[]);
const generic=new Set(["חדש","חדשים","חדשות","עבודה","שירות","תהליך","אנשים","אפשר","יכול","באמצעות","הכנת","ערכת","תוצר","לקוחות","עובדים","ארגון"]);
const family={
 knowledge:/מדריכ|קליט|תיעוד|מאגר ידע|בסיס ידע|תשובות|manual|onboard|knowledge|documentation/i,
 monitor:/דוח|בקר|חריג|השוואת נתונ|פער|audit|monitor|reconcil/i,
 choose:/השווא|חלופ|החלט|בחיר|comparison|decision/i,
 practice:/תרגול|סימולצי|תרגיל|practice|simulat/i,
 explain:/הסבר|המחשה|הנגשה|explain/i,
 prepare:/הכנה|רשימת בדיק|צ'קליסט|checklist|prepar/i,
 balance:/מלאי|קיבולת|כמויות|capacity|inventory/i,
 coordinate:/תיאום|הטמעה|אחריות|handoff|coordinat/i,
 flow:/זרימת עבודה|אוטומצי|תהליך עבודה|workflow|automat/i
};
export function existingBusinessSuggestion(j,candidates=[]){
 const direction=clean(j.deliverable),evidence=clean(j.supportEvidence);
 if(j.origin!=="existing"||!direction||!evidence||clean(j.buyer)||clean(j.pain)||j.uxCompleted||j.bizDismissed===JSON.stringify([direction,evidence]))return null;
 const dt=tokens(direction);
 const matches=candidates.filter(v=>{
   if(v.type==="combined"||v.assessment?.status==="excluded"||!family[v.id]?.test(direction)||!clean(v.buyer)||!clean(v.pain))return false;
   if(!Array.isArray(v.evidence)||!v.evidence.length||!v.evidence.every(s=>clean(s)&&evidence.includes(s)))return false;
   const et=tokens(v.evidence.join(" "));
   return [...dt].some(t=>!generic.has(t)&&et.has(t));
 });
 if(matches.length!==1)return null;
 const v=matches[0];return {direction,evidence,buyer:clean(v.buyer),pain:clean(v.pain),capability:clean(v.title),source:v.evidence.join(" · "),method:clean(v.assessment?.variants?.[0]?.plan)};
}
export function applyBusinessSuggestion(j,s){
 if(!s||j.origin!=="existing"||clean(j.deliverable)!==s.direction||clean(j.supportEvidence)!==s.evidence||clean(j.buyer)||clean(j.pain)||!s.buyer||!s.pain)return false;
 j.buyer=s.buyer;j.pain=s.pain;j.bizAccepted={...s};return true;
}
export function clearBusinessSuggestion(j,edited=""){
 const s=j.bizAccepted;if(!s)return false;
 for(const k of ["buyer","pain"])if(k!==edited&&j[k]===s[k])j[k]="";
 j.bizAccepted=null;return true;
}
export function businessSuggestionActive(j){
 const s=j.bizAccepted;return !!s&&s.direction===clean(j.deliverable)&&s.evidence===clean(j.supportEvidence)&&s.buyer===clean(j.buyer)&&s.pain===clean(j.pain);
}
