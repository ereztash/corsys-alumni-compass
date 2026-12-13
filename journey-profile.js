// Session-local context from explicit reports only. No storage or provider calls.
export const profileGoals=Object.freeze({extra:"הכנסה נוספת",independent:"עסק עצמאי",business:"שיפור עסק קיים",work:"שיפור בעבודה הנוכחית",practice:"לבדוק מה אני מסוגל/ת לעשות",explore:"לגלות אפשרויות, עוד אין לי כיוון"});
const clean=s=>String(s??"").trim();
const goalMap=new Map(Object.entries(profileGoals).map(([id,label])=>[label,id]));
const directGoals=new Map([["אני רוצה הכנסה נוספת","extra"],["אני רוצה להקים עסק עצמאי","independent"],["אני רוצה לשפר את העבודה שלי","work"],["אני רוצה לשפר את העבודה הנוכחית שלי","work"],["אני רוצה רק לבדוק מה אני מסוגל לעשות","practice"],["אני רוצה רק לבדוק מה אני מסוגלת לעשות","practice"]]);
const labels={ "רקע":"role","תפקיד":"role","AI":"ai","מטרה":"goal","מגבלה":"constraints","אילוצים":"constraints" };
// Recognize explicit self-reports in ordinary prose, not inferred intent.
const pausePreference=/^(?:אני )?(?:רוצה לעצור כאן|רוצה להמשיך מאוחר יותר|רוצה לדחות את הבדיקה כרגע|אין לי זמן להמשיך כרגע)$/;
const delegatePreference=/^(?:אני )?רוצה (?:להאציל (?:את )?(?:השיווק|המכירה|המכירות|הביצוע)|שמישהו אחר (?:יבצע|ינהל|יחזיק) (?:את )?(?:השיווק|המכירה|המכירות|השיווק והמכירות|הביצוע)(?: ב-?100%)?)$/;
const doPreference=/^(?:אני )?רוצה (?:ללמוד (?:איך )?לבצע (?:את זה|את השיווק|את המכירות) בעצמי|לעשות (?:את זה|את השיווק|את המכירות) בעצמי)$/;
const publicBoundary=/^(?:אני )?לא רוצה (?:לפרסם (?:בלינקדאין|בפומבי)|לצלם סרטונים)$/;
const blockedContact=/^(?:אני )?(?:לא רוצה לפנות|לא מעוניי[ננת]+ לפנות|אין לי אפשרות לפנות|לא יכול(?:ה)? לפנות) ל(?:אנשים|לקוחות) כרגע$|^(?:ללא|בלי) פנייה ל(?:אנשים|לקוחות)$/;
const workGoal=/^(?:אני )?רוצה לשפר (?:את )?(?:העבודה (?:הנוכחית )?שלי|תהליך פנימי בעבודה)$/;
const joinedWorkGoal=/^אני (?:עובד(?:ת)?|שכיר(?:ה)?) [^,;:!?״"]{1,100} ו(?:אני )?רוצה לשפר (?:את )?(?:העבודה (?:הנוכחית )?שלי|תהליך פנימי בעבודה)$/;
function explicitClauses(s,{questions=false}={}){
 // Do not reinterpret quoted, hypothetical or third-party lines as personal context.
 if(/[״“”"]/.test(s)||/(?:^|[\s,;])(?:אם|אילו|אולי|נניח|למשל|לדוגמה|הלקוח אמר|הלקוחה אמרה)(?:[\s,:]|$)/.test(s)||s.includes(":"))return [];
 const clauses=[];
 for(const segment of s.match(/[^.!?;]+[.!?;]*/g)||[]){
  if(!questions&&segment.includes("?"))continue;
  for(const clause of segment.replace(/[.!?;]+$/,"").split(/[,，]\s*(?=אני (?:רוצה|לא רוצה|לא מעוניי|לא יכול))|\s+אבל\s+(?=אני רוצה)/)){const value=clause.trim();if(value)clauses.push(value);}
 }
 return clauses;
}
const none=()=>({status:"unknown",value:null,source:""});
function entry(reports,normalize=x=>x){
 if(!reports.length)return none();
 const vals=reports.map(r=>normalize(r.value));
 if(vals.some(x=>x===null)||new Set(vals).size!==1)return {status:"unclear",value:null,source:reports.map(r=>r.source).join("\n"),reason:vals.some(x=>x===null)?"unmapped":"conflict"};
 return {status:"reported",value:vals[0],source:reports[0].source};
}

 // These are explicit language cues, not inferred traits or validated diagnoses.
export function reportedCues(raw,{example=false}={}){
 if(example)return [];
 const rules=[
 ["price",/^(?:כמה (?:עולה|זה עולה|עולה הכלי|עולה הליווי|עולה הייעוץ)|מה המחיר(?: של (?:הכלי|הליווי|הייעוץ))?)$/],
 ["start",/^(?:איך מתחילים|אני רוצה להתחיל עכשיו|אני רוצה להתקדם עכשיו)$/],
 ["selfBudget",/^(?:אין לי תקציב (?:לליווי|לייעוץ|לשירות בתשלום)(?: כרגע)?|אני רוצה להמשיך בלי לשלם|אני מחפש(?:ת)? רק דרך חינמית)$/],
 ["evidence",/^(?:על סמך מה (?:הכלי|אתם|אתה) (?:מציע|מציעים|אומר|אומרים) (?:את )?זה|על מה הכלי מבוסס|איך יודעים שזה עובד|איזו הכשרה יש לכם)$/],
 ["expert",/^(?:אני פשוט (?:מכינ(?:ה|ים)?|מכין|כותב(?:ת)?|בודק(?:ת)?|מרכז(?:ת)?|מסביר(?:ה)?|מתקנ(?:ת|ים)?|מתקן|מסדר(?:ת)?|עובר(?:ת)?|עושה) .{2,160}|זה בסיסי מבחינתי|כל אחד עם AI עושה את זה|אני לא רואה מה מיוחד במה שאני עושה)$/i],
 ["practical",/^(?:אני רוצה דרך פרקטית|אני רוצה להתחיל לפעול במקום ללמוד עוד|אני לא רוצה עוד תיאוריה|יש לי ערך[,，] אין לי שוק|אני יורה לכל הכיוונים)$/],
 ["method",/^(?:כבר ניסיתי (?:ייעוץ|קורס|שיטה) וזה לא התאים לי|כבר ניסיתי (?:ייעוץ|קורס) שלא התאים לי|יש לי כבר תהליך מסודר|אני כבר עובד(?:ת)? עם לידים)$/],
 ["example",/^(?:אני (?:פשוט )?לא מבינ(?:ה|ים)? מה הכוונה|אני (?:פשוט )?לא מבין(?:ה)? מה הכוונה|אני (?:פשוט )?לא מבין(?:ה)? מה להציע|אני (?:פשוט )?לא יודע(?:ת)? מה לכתוב|אני צריך(?:ה)? דוגמה|אפשר דוגמה)$/],
 ["scope",/^(?:אני לא רוצה ליווי|אני לא רוצה ייעוץ|אני רוצה פתרון נקודתי|אני מחפש(?:ת)? עזרה נקודתית)$/]
 ];
 const found=[];
 for(const line of clean(raw).split(/\r?\n/)){
  if(line.length>500)continue;
  const statements=explicitClauses(line),all=explicitClauses(line,{questions:true});
  for(const clause of all)for(const [id,re] of rules)if((statements.includes(clause)||["price","start","evidence","example"].includes(id))&&re.test(clause)&&!found.includes(id))found.push(id);
 }
 return found;
}

export function readProfile(raw,{example=false}={}){
 const groups={role:[],ai:[],goal:[],constraints:[],execution:[],availability:[]};
 if(!example)for(const line of clean(raw).split(/\r?\n/)){
  const s=line.trim();if(!s||s.length>500)continue;
  const m=/^(רקע|תפקיד|AI|מטרה|מגבלה|אילוצים)\s*[:：]\s*(.{1,400})$/.exec(s);
  if(m){const v=clean(m[2]);if(v)groups[labels[m[1]]].push({value:v,source:s});continue;}
  for(const exact of explicitClauses(s)){
   const goal=directGoals.get(exact)||(workGoal.test(exact)||joinedWorkGoal.test(exact)?"work":null);
   if(goal)groups.goal.push({value:profileGoals[goal],source:exact});
   if(blockedContact.test(exact)||publicBoundary.test(exact))groups.constraints.push({value:exact,source:exact});
   if(pausePreference.test(exact))groups.availability.push({value:"pause",source:exact});
   if(delegatePreference.test(exact))groups.execution.push({value:"delegate",source:exact});
   if(doPreference.test(exact))groups.execution.push({value:"self",source:exact});
  }
 }
 const goal=entry(groups.goal,v=>goalMap.get(v.replace(/[.!]$/,""))??null);
 const role=entry(groups.role),ai=entry(groups.ai);
 // Multiple constraints are additive; preserve their exact wording, not inferred availability.
 const unique=[...new Map(groups.constraints.map(x=>[x.value,x])).values()];
 const constraints=unique.length?{status:"reported",value:unique.map(x=>x.value),source:unique.map(x=>x.source).join("\n")}:none();
 const noContact=unique.some(x=>blockedContact.test(x.value.replace(/[.!]?$/,"")));
 return {goal,role,ai,constraints,execution:entry(groups.execution),availability:entry(groups.availability),contact:noContact?{status:"reported",value:"blocked",source:unique.find(x=>blockedContact.test(x.value.replace(/[.!]?$/,""))).source}:none()};
}
export function contextMode(p){
 if(p?.availability?.value==="pause")return "pause";
 if(p?.goal?.status==="unclear"||p?.execution?.status==="unclear")return "clarify";
 if(p?.goal?.status==="reported"&&["work","practice"].includes(p.goal.value))return "internal";
 if(p?.contact?.value==="blocked")return "no-contact";
 return p?.execution?.value==="delegate"?"delegate":"commercial";
}
export function journeyProfile(j,raw,{example=false}={}){
 const base=readProfile(j?.origin==="existing"?j.supportEvidence:raw,{example});
 const s=x=>clean(x);
 const episode=example?null:{before:s(j?.before),action:s(j?.action),after:s(j?.after),source:s(j?.supportEvidence||j?.source),status:"reported-or-inferred-source"};
 return {...base,episode,buyer:j?.buyer?{status:"hypothesis-or-user-choice",value:s(j.buyer)}:none(),pain:j?.pain?{status:"hypothesis-or-user-choice",value:s(j.pain)}:none(),access:j?.access?{status:"reported",value:j.access}:none(),demand:j?.demand?{status:"reported",value:j.demand}:none(),ability:j?.ability?{status:"reported",value:j.ability}:none(),priorAction:example?null:j?.priorAction??null};
}
export function profileRows(p){
 return [["מטרה",p.goal.status==="reported"?profileGoals[p.goal.value]:p.goal.status==="unclear"?(p.goal.reason==="unmapped"?"טרם זוהתה מתוך הניסוח":"נמסרו מטרות שונות"):""],["רקע",p.role.value],["AI שציינתם",p.ai.value],["אילוצים",p.constraints.value?.join(" · ")],["דרך ביצוע",p.execution?.status==="unclear"?"נמסרו העדפות שונות":p.execution?.value==="delegate"?"להאציל":p.execution?.value==="self"?"לבצע בעצמי":""],["זמינות",p.availability?.value==="pause"?"להמשיך מאוחר יותר":""]].filter(([,v])=>v);
}
export function internalTest(p,{candidate=null,direction="",evidence=""}={}){
 if(contextMode(p)==="commercial")return null;
 const source=clean(evidence||candidate?.span),capability=clean(candidate?.title),subject=clean(direction);
 const mode=contextMode(p);
 if(mode==="pause")return {mode,source:"",capability:"",subject,question:"",next:"אפשר לעצור כאן. שמרו לעצמכם את הכיוון או את המטרה שכבר ניסחתם, וחזרו רק אם תרצו.",signal:"אין צורך לקבוע מועד, להשאיר פרטים או להתחייב לפעולה."};
 if(mode==="clarify")return {mode,source:"",capability:"",subject,question:"איזו מטרה או דרך ביצוע מתאימה לכם כרגע?",next:"המטרה או דרך הביצוע אינן חד-משמעיות כרגע. אפשר לחזור ולציין מה תרצו לבדוק עכשיו, או לסיים כאן.",signal:"לא נבחר מסלול עסקי על סמך מידע חסר או סותר."};
 if(mode==="delegate")return {mode,source,capability,subject,question:"",next:"כתבו תוצר אחד שתרצו לקבל מאדם אחר, מה כבר יש לכם, ומה יהיה התנאי לקבלת התוצר. רק אחר כך בדקו אם מתאים ספק או שותף.",signal:"לדוגמה: ספק מכין טיוטת תהליך לפניות; אתם מאשרים קהל, נוסח ותקציב לפני כל שליחה. אין הנחה שיש תקציב, שותף מתאים או ביקוש."};
 const question=source?"":"איזו פעולה אחת עשיתם בעצמכם בהקשר הזה?";
 const next=!source?question:"בחרו משימה אחת דומה בהקשר שבו מותר לכם לעבוד. נסו לשפר חלק קטן ממנה בעזרת AI על מידע מדומה או לא חסוי, והשוו לדרך הרגילה.";
 return {mode:contextMode(p),source,capability,subject,question,next,signal:source?"בדקו אם התוצאה שימושית יותר או דורשת פחות עבודה, בלי להניח שיפור מראש. אם לא, שנו או עצרו.":""};
}
