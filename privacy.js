// Adapted from Local Privacy Bridge's deterministic-first principle. Not full anonymization.
export const INPUT_LIMIT=6000;
const patterns=[
 ["email",/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,"[מייל הוסר]"],
 ["phone",/(?<!\d)(?:\+972[-\s]?|0)(?:5\d|[2-9])[-\s]?\d{3}[-\s]?\d{4}(?!\d)/g,"[טלפון הוסר]"],
 ["id",/(?<!\d)\d{9}(?!\d)/g,"[מספר מזהה הוסר]"],
 ["credential",/(?:sk-(?:ant-)?[A-Za-z0-9_-]{16,}|AKIA[A-Z0-9]{16}|gh[pousr]_[A-Za-z0-9_]{20,})/g,"[מפתח הוסר]"]
];
export function inspectText(text){
 let cleaned=String(text||"").replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g,"");
 const findings=[];
 for(const [kind,pattern,replacement] of patterns){let count=0;cleaned=cleaned.replace(pattern,()=>{count++;return replacement});if(count)findings.push({kind,count});}
 return {cleaned,findings};
}
