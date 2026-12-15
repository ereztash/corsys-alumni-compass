import {activeInferenceTrace} from "./inference-trace.js";
import {activeFindings,findingImpact,findingLabels} from "./tool-return.js";
// Decision output is a review of reported evidence, not independent validation.
export const decisionChoices=Object.freeze({check:"יש בסיס לבדוק את הכיוון",revise:"אני רוצה לשנות או לדייק את הכיוון",hold:"עדיין אין מספיק מידע להחליט",stop:"הכיוון אינו מתאים לי כרגע"});
const origins=Object.freeze({self:"מקור הכיוון: רעיון שהבאתם",local:"מקור הכיוון: ניתוח לפי כללים מקומיים",model:"מקור הכיוון: ניתוח Claude",selection:"מקור הכיוון: בחירה שלכם מתוך אפשרויות",revised:"מקור הכיוון: הבחנה שתיקנתם",example:"מקור הכיוון: דוגמה להמחשה"});
export function decisionProvenance(j){return origins[j.uxProvenance]||origins[j.origin==="existing"?"self":j.origin==="confirmed"?"selection":"local"];}
export function resetDecision(j){j.uxDecision="";j.uxSaved=false;j.uxCompleted=false;}
export function resetBuyerContext(j){resetDecision(j);j.uxTrace=null;j.uxToolFindings=null;for(const k of ["demand","access","ability","outreach","priorAction","market","marketContext","painMap"])j[k]=null;for(const k of ["fieldStatus","price","priceMode","valueEvidence","lossOwner","alternative","alternativeA","alternativeB","valueMetric","valueLoss","firstTest","testSignal"])j[k]="";}
export function decisionSnapshot(j,evidence="",hasBuyer=false){
 const clean=v=>String(v??"").trim();
 const direction=clean(j.deliverable),pain=clean(j.pain),buyer=hasBuyer?clean(j.buyer):"";const initial=clean(evidence);const impact=findingImpact(j,initial,buyer,pain,"");const basis=impact.basis;
 const gapKind=!basis?"experience":!buyer?"buyer":!pain?"value":!["asked","paid"].includes(j.demand)?"demand":j.ability!=="tested"?"ability":"fit";
 let limit=!basis?"חסר מקרה שמראה מה כבר עשיתם בעצמכם.":!buyer||!pain?"חסר מידע על מי עשוי להפיק ערך ומה ישתנה עבורו.":!["asked","paid"].includes(j.demand)?"טרם דווחה בקשת עזרה או רכישה מצד קונה.":"דיווחתם על סימן לצורך בעבר; התאמה ונכונות לשלם על הכיוון הנוכחי עדיין אינן מאומתות.";
 const nextQuestion=!basis?"איזה מקרה אחד יכול להמחיש פעולה שעשיתם בעצמכם?":!buyer?"מי עשוי להפיק תועלת מהכיוון הזה?":!pain?"מה יהיה קל יותר או טוב יותר עבורו?":!["asked","paid"].includes(j.demand)?"האם אדם מהקהל נתקל במצב הזה לאחרונה?":j.ability!=="tested"?"איזה תוצר דומה כבר הצלחתם להכין?":"באיזה מחיר ראשוני תציעו את זה, ובאילו תנאים שמתאימים לכם?";
 const trace=activeInferenceTrace(j);const update=findingImpact(j,initial,buyer,pain,nextQuestion);return {direction,evidence:basis,buyer,pain,gapKind,limit,nextQuestion:update.nextQuestion,provenance:decisionProvenance(j),capability:clean(j.ownCapability||j.title),mechanism:trace?.mechanism||"",findings:update.findings,proofUsed:update.proofUsed};
}
export function decisionText(s,choice){
 if(!Object.hasOwn(decisionChoices,choice))throw new Error("Choose a decision before saving");
 return ["הכיוון שלי: "+s.direction,s.provenance,s.capability?"יכולת אפשרית: "+s.capability:"",s.mechanism?"דרך עבודה אפשרית (לא אומתה): "+s.mechanism:"","ההכרעה שלי: "+decisionChoices[choice],"בסיס מהניסיון (דיווח עצמי): "+(s.evidence||"טרם תואר"),s.buyer?"קהל אפשרי: "+s.buyer:"",s.pain?"מצב אפשרי לשיפור: "+s.pain:"",...(s.findings||[]).map(x=>"ממצא מדווח מ-"+(x.id==="proof"?"ProofMiner":"מפת הכאב")+" ("+findingLabels[x.relation]+", לא אומת במצפן): "+x.text+(x.source?"\nמקור שהמשתמש הוסיף: "+x.source:"")),"מה עוד צריך לברר: "+s.limit,"שאלה להמשך: "+s.nextQuestion,"השערה לבדיקה, לא אימות ביקוש, יכולת אספקה או הכנסה."].filter(Boolean).join("\n\n");
}
