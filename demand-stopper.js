// What stopped a buyer from this audience. One optional question after the demand choice, behind ?stopper=1.
// The compass's demand checks (procurement, hiring, a public case, unknown/known/asked/paid) ask whether a need exists.
// In 78 recorded calls (19.12, analysed locally, one model reader, nothing of the calls in this repository), when a speaker
// described their own clients hesitating, price against value and trust came up more often than "no need" (13, 13 and 7 of 49 rows).
// The answer stays on this device and only changes the next-step text. Nothing is sent, except in the measured version
// (measure=1) after the person ticked the consent box: then measure.js sends the answer's id from the closed list, and the
// line under the question says so.
export const STOPPERS=[
 ["price","המחיר נראה להם גבוה מול מה שיקבלו","לפני שאומרים מחיר, שאלו מה המצב עולה להם היום, בזמן או בכסף. כך המחיר עומד מול מספר שלהם."],
 ["trust","עוד לא סמכו עליי או על הדרך שלי","הציעו צעד ראשון קטן, והראו מקרה אחד שעשיתם בפועל, לפני שמציעים את כל השירות."],
 ["urgency","זה לא היה דחוף להם, או שלא היה צורך","חפשו בקהל הזה מי שיש לו מועד קרוב: השקה, גיוס, מכרז או תאריך יעד. אצלו הצורך דחוף."],
 ["risk","חששו שזה לא יעבוד או שיפסידו","הציעו פיילוט עם גבולות: מה בודקים, לכמה זמן, ומה קורה אם זה לא עובד."],
 ["effort","זה נראה להם יותר מדי זמן או עבודה מצידם","הראו מה אתם עושים במקומם ומה נשאר להם לעשות. ככל שנשאר להם פחות, קל יותר להגיד כן."],
 ["self","חשבו שיסתדרו לבד","הראו תוצר אחד שהם לא היו מגיעים אליו לבד, ומה הוא חוסך להם."],
 ["none","עוד לא ראיתי מישהו מתלבט","בשיחת הבירור שאלו: «מה עצר אותך בפעם האחרונה שחשבת לטפל בזה?»"]
].map(([id,label,next])=>({id,label,next}));

export const QUESTION="כשמישהו מהקהל הזה התלבט או לא קנה, מה עצר אותו?";
export const BRIEF_LINE="חפשו גם מה האדם אמר לפני שקנה או ויתר: מחיר, אמון, חשש, זמן, או שהסתדר לבד. שמרו את הציטוט המדויק.";

export const NOTE="בחרו לפי מה ששמעתם בפועל. התשובה קובעת את הצעד הבא, ונשארת במכשיר הזה.";
export const NOTE_MEASURED="בחרו לפי מה ששמעתם בפועל. התשובה קובעת את הצעד הבא. סימנתם הסכמה למדידה, ולכן הדף שולח גם איזו תשובה בחרתם, בלי שום פרט נוסף.";
// The consent box exists only in the measured version (measure.js); ticked means codes are being sent.
const measuredNow=()=>globalThis.document?.getElementById("measure-consent")?.checked===true;

export const stopperOn=(search=globalThis.location?.search||"")=>new URLSearchParams(search).get("stopper")==="1";
const buyerOf=j=>String(j?.buyer??"").trim();
export const stopperFor=id=>STOPPERS.find(s=>s.id===id)||null;

// Asked once a demand answer exists, and again when the audience changes.
export function stopperPending(j,on=stopperOn()){
 if(!on||!j||j.demand===null||j.demand===undefined)return false;
 return !j.stopper||!stopperFor(j.stopper.id)||j.stopper.buyer!==buyerOf(j);
}
export function chooseStopper(j,id){
 if(!stopperFor(id))return false;
 j.stopper={id,buyer:buyerOf(j)};
 return true;
}
// The public-case brief also looks for what the person said before buying or walking away. The caution stays last.
export function stopperBrief(brief,on=stopperOn()){
 if(!on||!brief)return brief;
 const parts=brief.split("\n\n");
 parts.splice(Math.max(parts.length-1,0),0,BRIEF_LINE);
 return parts.join("\n\n");
}

function add(tag,text,host,css=""){
 const node=document.createElement(tag);
 node.className=css;
 if(text!==undefined)node.textContent=text;
 host.append(node);
 return node;
}
// In the demand step, below the demand choices, once one of them is chosen.
export function renderStopper(parent,j,done){
 if(!stopperOn()||j.demand===null||j.demand===undefined)return null;
 const box=add("fieldset",undefined,parent,"demand-stopper");
 add("legend",QUESTION,box);
 add("p",measuredNow()?NOTE_MEASURED:NOTE,box,"small");
 const current=j.stopper&&j.stopper.buyer===buyerOf(j)?j.stopper.id:"";
 for(const s of STOPPERS){
  const row=add("div",undefined,box,"journey-choice");
  const b=add("button",s.label,row,"secondary");
  b.type="button";
  b.dataset.stopper=s.id;
  b.setAttribute("aria-pressed",String(current===s.id));
  b.onclick=()=>{if(chooseStopper(j,s.id))done()};
 }
 return box;
}
// What was reported, and the step that answers it. Called from the next-step card, which sits in a folded section;
// the line goes to the visible next-step box of the same screen when there is one, so it is seen without opening anything.
function visibleHost(parent){
 let top=parent;
 while(top.parentNode)top=top.parentNode;
 return top.querySelector?.(".next-focus")||parent;
}
export function renderStopperStep(parent,j){
 if(!stopperOn()||!j?.stopper||j.stopper.buyer!==buyerOf(j))return null;
 const s=stopperFor(j.stopper.id);
 if(!s)return null;
 const box=add("div",undefined,visibleHost(parent),"stopper-step");
 add("p","מה עצר קונים מהקהל הזה: "+s.label,box,"small");
 add("p",s.next,box);
 return box;
}
