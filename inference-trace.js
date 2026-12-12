// Preserve the actual candidate fields; no new inference, no invented rationale.
const clean=v=>typeof v==="string"?v.trim():"";
export function captureInferenceTrace(v){
 const quotes=Array.isArray(v.evidence)?[...new Set(v.evidence.map(clean).filter(Boolean))]:[];
 return {evidence:quotes.length?quotes.join(" · "):clean(v.span),capability:clean(v.title),direction:clean(v.deliverable),buyer:clean(v.buyer),pain:clean(v.pain),mechanism:clean(v.mechanism)};
}
export function activeInferenceTrace(j){
 const t=j?.uxTrace;
 if(!t||j.uxNeedsEvidenceReview||j.origin==="existing"||j.uxProvenance==="revised")return null;
 if(t.direction!==clean(j.deliverable)||t.buyer!==clean(j.buyer)||t.pain!==clean(j.pain)||t.capability!==clean(j.title))return null;
 if(clean(j.supportEvidence)&&clean(j.supportEvidence)!==t.evidence)return null;
 return t;
}
