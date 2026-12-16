// Local, explicit handoff of a user-reported finding. No cross-origin transport.
export const findingLabels=Object.freeze({relevant:"מחזק את הכיוון",contrary:"מערער את הכיוון",unclear:"עדיין לא ברור"});
const clean=v=>String(v??"").trim();
const context=j=>JSON.stringify([clean(j.deliverable),clean(j.buyer),clean(j.pain)]);
const supported=id=>id==="proof"||id==="pain";
export function publicSource(value){
 const s=clean(value);if(!s)return "";
 try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password?u.href:"";}catch{return "";}
}
export function prepareFinding(j,id,{text,relation,source=""}={}){
 if(!supported(id)||!Object.hasOwn(findingLabels,relation))return {ok:false,error:"בחרו כיצד הממצא משפיע על הכיוון."};
 const note=clean(text),url=publicSource(source);
 if(note.length<12||note.length>500)return {ok:false,error:"כתבו ממצא אחד, בין 12 ל-500 תווים."};
 if(clean(source)&&!url)return {ok:false,error:"יש להזין כתובת HTTPS ציבורית תקינה או להשאיר את השדה ריק."};
 if(id==="pain"&&relation!=="unclear"&&!url)return {ok:false,error:"כדי להשתמש בממצא ממפת הכאב, צרפו קישור למקור הציבורי. בלי מקור, בחרו עדיין לא ברור."};
 return {ok:true,finding:{id,text:note,relation,source:url,context:context(j)}};
}
export function activeFindings(j){
 return ["proof","pain"].map(id=>j?.uxToolFindings?.[id]).filter(x=>x&&supported(x.id)&&x.context===context(j));
}
export function findingImpact(j,evidence,buyer,pain,question){
 const findings=activeFindings(j),proof=findings.find(x=>x.id==="proof"),market=findings.find(x=>x.id==="pain");
 const proofUsed=!evidence&&proof?.relation==="relevant";
 const basis=evidence||(proofUsed?proof.text:"");
 let nextQuestion=question;
 if(!basis&&proof?.relation==="contrary")nextQuestion="איזה מקרה אחר מהניסיון עשוי להתאים, או האם כדאי לשנות כיוון?";
 else if(!basis&&proof?.relation==="unclear")nextQuestion="מה עשיתם בעצמכם באחד המקרים שאיתרתם?";
 else if(basis&&buyer&&pain&&market){
  if(market.relation==="contrary")nextQuestion="האם הממצא מצדיק שינוי בקהל או בבעיה שבחרתם?";
  else if(market.relation==="relevant")nextQuestion="האם אדם מהקהל שאתם יכולים להגיע אליו מתמודד עם אותו מצב כיום?";
  else nextQuestion="איזו ראיה ישירה מהקהל תעזור להבחין בין האפשרויות?";
 }
 return {findings,basis,proofUsed:!!proofUsed,nextQuestion};
}
