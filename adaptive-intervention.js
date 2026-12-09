// Narrow local prototype based on COR-SYS codebook v0.2.2.
// These are observed linguistic cues, not psychological diagnoses or learned policy.
export const DEMO_TEXT = "הדרכתי עובדים חדשים והכנתי מדריכים. שמתי לב שתמיד פנו אליי כדי שאסביר דברים מורכבים. למדתי ChatGPT בקורס AI.";
export function chooseIntervention(raw) {
 const sentences=String(raw??"").split(/[\n.!?]+/u).map(s=>s.trim()).filter(Boolean);
 // Negated or uncertain cues are deliberately excluded from the reflection rule.
 const uncertainty=sentences.find(s=>s.length<=280 && /(?:לא ברור לי אם|אני לא בטוח(?:ה)? אם|אינני בטוח(?:ה)? אם|not sure whether|not sure if)/iu.test(s));
 if(uncertainty)return {family:"F04",evidence:uncertainty,reason:"explicit_uncertainty"};
 const reflection=sentences.find(s=>s.length<=280 && /(?:שמתי לב|הבנתי ש|גיליתי ש|I noticed|I realized)/iu.test(s) && /(?:תמיד|שוב ושוב|כל פעם|בכל פעם|often|repeatedly|every time|always)/iu.test(s) && /(?:פנו אליי|פונים אליי|ביקשו ממני|ביקשו שא|הדרכתי|הסברתי|עזרתי|asked me|came to me|I helped|I taught)/iu.test(s) && !/(?:לא |אולי|נדמה לי|לא בטוח|\bnot\b|\bnever\b|\bmaybe\b)/iu.test(s));
 if(reflection)return {family:"F07",evidence:reflection,reason:"explicit_self_observation"};
 // No adaptation is not an observed human F00; the codebook requires explicit hold.
 return {family:null,evidence:"",reason:"no_supported_trigger"};
}
export function nextInterventionAfterReflection(response) {
 return ({confirm:"F06",partial:"F04",reject:"F11",skip:null})[response]??null;
}
