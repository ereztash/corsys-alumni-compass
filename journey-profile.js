// Session-local context from explicit reports only. No storage or provider calls.
export const profileGoals=Object.freeze({extra:"הכנסה נוספת",independent:"עסק עצמאי",business:"שיפור עסק קיים",work:"שיפור בעבודה הנוכחית",practice:"לבדוק מה אני מסוגל/ת לעשות",explore:"לגלות אפשרויות, עוד אין לי כיוון"});
const clean=s=>String(s??"").trim();
const goalMap=new Map(Object.entries(profileGoals).map(([id,label])=>[label,id]));
const directGoals=new Map([["אני רוצה הכנסה נוספת","extra"],["אני רוצה להקים עסק עצמאי","independent"],["אני רוצה לשפר את העבודה שלי","work"],["אני רוצה לשפר את העבודה הנוכחית שלי","work"],["אני רוצה רק לבדוק מה אני מסוגל לעשות","practice"],["אני רוצה רק לבדוק מה אני מסוגלת לעשות","practice"]]);
const labels={ "רקע":"role","תפקיד":"role","AI":"ai","מטרה":"goal","מגבלה":"constraints","אילוצים":"constraints" };
const none=()=>({status:"unknown",value:null,source:""});
function entry(reports,normalize=x=>x){
 if(!reports.length)return none();
 const vals=reports.map(r=>normalize(r.value));
 if(vals.some(x=>x===null)||new Set(vals).size!==1)return {status:"unclear",value:null,source:""};
 return {status:"reported",value:vals[0],source:reports[0].source};
}
export function readProfile(raw,{example=false}={}){
 const groups={role:[],ai:[],goal:[],constraints:[]};
 if(!example)for(const line of clean(raw).split(/\r?\n/)){
  const s=line.trim();if(!s||s.length>500)continue;
  const m=/^(רקע|תפקיד|AI|מטרה|מגבלה|אילוצים)\s*[:：]\s*(.{1,400})$/.exec(s);
  if(m){const v=clean(m[2]);if(v)groups[labels[m[1]]].push({value:v,source:s});continue;}
  const exact=s.replace(/[.!]$/,"").trim();
  if(directGoals.has(exact))groups.goal.push({value:profileGoals[directGoals.get(exact)],source:s});
  if(/^(?:אני )?(?:לא רוצה לפנות לאנשים כרגע|לא מעוניי[ננת]+ לפנות לאנשים כרגע|לא רוצה לפנות ללקוחות כרגע)$/.test(exact))groups.constraints.push({value:exact,source:s});
 }
 const goal=entry(groups.goal,v=>goalMap.get(v.replace(/[.!]$/,""))??null);
 const role=entry(groups.role),ai=entry(groups.ai);
 // Multiple constraints are additive; preserve their exact wording, not inferred availability.
 const unique=[...new Map(groups.constraints.map(x=>[x.value,x])).values()];
 const constraints=unique.length?{status:"reported",value:unique.map(x=>x.value),source:unique.map(x=>x.source).join("\n")}:none();
 const noContact=unique.some(x=>/^(?:אני )?(?:לא רוצה לפנות לאנשים כרגע|לא רוצה לפנות ללקוחות כרגע|ללא פנייה לאנשים|בלי פנייה ללקוחות|בלי פנייה לאנשים)[.!]?$/.test(x.value));
 return {goal,role,ai,constraints,contact:noContact?{status:"reported",value:"blocked",source:unique.find(x=>/^(?:אני )?(?:לא רוצה לפנות לאנשים כרגע|לא רוצה לפנות ללקוחות כרגע|ללא פנייה לאנשים|בלי פנייה ללקוחות|בלי פנייה לאנשים)[.!]?$/.test(x.value)).source}:none()};
}
export function contextMode(p){return p?.goal?.status==="reported"&&["work","practice"].includes(p.goal.value)?"internal":p?.contact?.value==="blocked"?"no-contact":"commercial";}
export function journeyProfile(j,raw,{example=false}={}){
 const base=readProfile(j?.origin==="existing"?j.supportEvidence:raw,{example});
 const s=x=>clean(x);
 const episode=example?null:{before:s(j?.before),action:s(j?.action),after:s(j?.after),source:s(j?.supportEvidence||j?.source),status:"reported-or-inferred-source"};
 return {...base,episode,buyer:j?.buyer?{status:"hypothesis-or-user-choice",value:s(j.buyer)}:none(),pain:j?.pain?{status:"hypothesis-or-user-choice",value:s(j.pain)}:none(),access:j?.access?{status:"reported",value:j.access}:none(),demand:j?.demand?{status:"reported",value:j.demand}:none(),ability:j?.ability?{status:"reported",value:j.ability}:none(),priorAction:example?null:j?.priorAction??null};
}
export function profileRows(p){
 return [["מטרה",p.goal.status==="reported"?profileGoals[p.goal.value]:p.goal.status==="unclear"?"לא ברורה מתוך התיאור":""],["רקע",p.role.value],["AI שציינתם",p.ai.value],["אילוצים",p.constraints.value?.join(" · ")]].filter(([,v])=>v);
}
export function internalTest(p,{candidate=null,direction="",evidence=""}={}){
 if(contextMode(p)==="commercial")return null;
 const source=clean(evidence||candidate?.span),capability=clean(candidate?.title),subject=clean(direction);
 const question=source?"":"איזו פעולה אחת עשיתם בעצמכם בהקשר הזה?";
 const next=!source?question:"בחרו משימה אחת דומה בהקשר שבו מותר לכם לעבוד. נסו לשפר חלק קטן ממנה בעזרת AI על מידע מדומה או לא חסוי, והשוו לדרך הרגילה.";
 return {mode:contextMode(p),source,capability,subject,question,next,signal:source?"בדקו אם התוצאה שימושית יותר או דורשת פחות עבודה, בלי להניח שיפור מראש. אם לא, שנו או עצרו.":""};
}
