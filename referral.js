// The missing middle between a seller and a buyer: one question, two links, no server. Behind ?refer=1.
// The seller answers "what would the right person say out loud?". A friend gets that sentence and can recognise the person.
// The person answers in their own words whether it happens to them, and sends the answer back only if they choose to.
// The seller then sees what they assumed next to what was actually said.
// Everything travels after the "#" of a link, which a browser does not send to a server. Nothing is stored and nothing is sent from here.
import {packLink,unpackLink} from "./resume-link.js";

export const referOn=(search=globalThis.location?.search||"")=>new URLSearchParams(search).get("refer")==="1";
const ASK="#r=",ANSWER="#a=";
const text=(v,max)=>typeof v==="string"?v.replace(/\s+/g," ").trim().slice(0,max):"";
const noStop=x=>text(x,700).replace(/[.\s]+$/,"");
export const KINDS={yes:"כן, זה קורה אצלי",near:"משהו דומה, אבל לא בדיוק",other:"לא, אבל יש משהו אחר שתקוע",no:"לא עכשיו"};
export const FOLLOW={yes:"מתי זה קרה בפעם האחרונה, ומה עשיתם?",near:"איך זה נראה אצלכם?",other:"מה אתם עושים שוב ושוב ביד, או דוחים כבר חודשים?"};

/** What a friend would still miss. Questions to the writer, never a verdict on the offer. */
export function referralGaps({heard="",heardWhen=""}={}){
 const h=text(heard,300),out=[];
 if(!h)return ["כתבו משפט אחד שהאדם עצמו יגיד."];
 if(/^[«"']?\s*(?:כל (?:מי|אחד|עסק|בעל)|מישהו|מישהי|מי ש|אנשים|עסקים|חברות|ארגונים|בעלי|בעלות|מנהלים|מנהלות)/.test(h))out.push("זה תיאור של סוג אנשים. מה אחד מהם אומר בקול כשזה קורה לו?");
 else if(h.split(" ").length<4)out.push("זה קצר מכדי לזהות. מה הוא מספר שקרה?");
 if(!text(heardWhen,200))out.push("מתי זה קורה? לפי רגע מסוים קל יותר להיזכר בכם.");
 return out;
}
/** Only what the friend and the buyer need. The seller's story, evidence, price and drafts never travel in this link. */
export const askPayload=j=>({s:text(j?.heard,300),m:text(j?.heardWhen,200),d:text(j?.deliverable,300)});
export const encodeAsk=(j,options)=>packLink(ASK,askPayload(j),options);
export async function decodeAsk(hash){
 const v=await unpackLink(ASK,hash);if(!v||typeof v!=="object"||Array.isArray(v))return null;
 const out={s:text(v.s,300),m:text(v.m,200),d:text(v.d,300)};
 return out.s&&out.d?out:null;
}
export const encodeAnswer=(ask,kind,words,options)=>packLink(ANSWER,{...ask,k:kind,w:text(words,700)},options);
export async function decodeAnswer(hash){
 const v=await unpackLink(ANSWER,hash);if(!v||typeof v!=="object"||Array.isArray(v)||!Object.hasOwn(KINDS,String(v.k)))return null;
 const out={s:text(v.s,300),m:text(v.m,200),d:text(v.d,300),k:v.k,w:text(v.w,700)};
 return out.s&&out.d&&(out.k==="no"||out.w)?out:null;
}
export function friendText(j,url){
 const s=noStop(j.heard),m=noStop(j.heardWhen),n=noStop(j.heardNot);
 return ["היי, אשמח לעזרה קטנה ממך.","אם מישהו אומר לך משהו כמו «"+s+"»"+(m?", במיוחד "+m:"")+", אני יכול/ה לעזור לו.",
  "מה שאני עושה: "+noStop(j.deliverable)+"."+(n?" פחות מתאים: "+n+".":""),
  "עולה לך מישהו? אפשר לשלוח לו את הקישור הזה. הוא רואה שאלה אחת ומחליט אם לענות לי:",url].join("\n");
}
export const buyerText=(kind,words,url)=>[kind==="no"?"תודה שחשבת עליי. זה לא מתאים לי עכשיו.":kind==="other"?"זה לא קורה אצלי, אבל משהו אחר כן: "+noStop(words)+".":(kind==="yes"?"זה קורה גם אצלי. ":"קורה אצלי משהו דומה. ")+noStop(words)+".",url].join("\n");
/** What the seller does with an answer. Said by one person; it is not proof of a market or of willingness to pay. */
export function answerPlan(a){
 const w=noStop(a.w);
 if(a.k==="yes")return {title:"זה קורה אצלו. עכשיו מדברים",next:"הציעו שיחה קצרה, ופתחו במילים שלו ולא בשירות.",msg:"תודה שענית. כתבת: «"+w+"». אני רוצה להבין איך זה נראה אצלך, ומה זה עולה לך בזמן או בכסף. מתאים לדבר עשר דקות?"};
 if(a.k==="near")return {title:"קרוב, אבל לא מה שחשבתם",next:"שאלו על מה שהוא תיאר, לפני שמציעים משהו. אחר כך עדכנו את המשפט שלכם לפי המילים שלו.",msg:"תודה שענית. כתבת: «"+w+"». זה קצת שונה ממה שחשבתי, ואני רוצה להבין. מתי זה קרה בפעם האחרונה?"};
 if(a.k==="other")return {title:"יש לו בעיה אחרת",next:"אתם יודעים לפתור אותה? שאלו עוד שאלה אחת. לא? חשבו מי מהמכרים שלכם כבר עשה בדיוק את זה, ושאלו את שניהם לפני שאתם מחברים.",msg:"תודה שסיפרת. כתבת: «"+w+"». זה לא מה שאני עושה ביום יום. רוצה שאבדוק אם אני מכיר/ה מישהו שכבר עשה את זה?"};
 return {title:"לא עכשיו",next:"אין צורך לשלוח עוד הודעה. חזרו לחבר אחר עם אותו משפט.",msg:""};
}

const base=()=>location.origin+location.pathname+"?refer=1";
function area(ui,parent,id,label,hint,value,max,rows,onInput){
 const l=ui.el("label",label,parent);l.htmlFor=id;
 const t=ui.el("textarea",undefined,parent);t.id=id;t.rows=rows;t.maxLength=max;t.value=value||"";
 if(hint){const n=ui.el("p",hint,parent,"small");n.id=id+"-hint";t.setAttribute("aria-describedby",n.id);}
 t.oninput=()=>onInput(t.value);return t;
}
/** Seller side, on the last screen. */
export function renderReferral(parent,j,ui){
 if(!referOn()||j.supportMode==="practice"||!text(j.deliverable,300))return null;
 // With a known person to talk to, that conversation comes first and this stays folded.
 const fold=j.access==="direct",box=ui.el(fold?"details":"section",undefined,parent,"referral");
 ui.el(fold?"summary":"h3","שמישהו ישלח אליכם את האדם הנכון",box);
 ui.el("p","אנשים שמכירים אתכם שומעים בעיות כל יום. הם יחשבו עליכם רק אם יידעו איזה משפט לחפש.",box);
 if(text(j.pain,300))ui.el("p","הבעיה שכתבתם: «"+noStop(text(j.pain,300))+"». איך אדם אומר את זה על עצמו?",box);
 const notes=()=>{gap.replaceChildren();for(const g of referralGaps(j))ui.el("li",g,gap);copy.querySelector("button").disabled=!text(j.heard,300);};
 area(ui,box,"r-heard","מה האדם הזה יגיד בקול, במילים שלו?","למשל: «כל סוף חודש אני יושבת שעות על הדוח ולא בטוחה שהוא נכון».",j.heard,300,2,v=>{j.heard=v;notes()});
 area(ui,box,"r-when","מתי זה קורה לו?","למשל: לפני הגשה, כשעובד עוזב, כשנפתח סניף.",j.heardWhen,200,1,v=>{j.heardWhen=v;notes()});
 area(ui,box,"r-not","למי זה לא מתאים? (לא חובה)","",j.heardNot,200,1,v=>{j.heardNot=v});
 const gap=ui.el("ul",undefined,box,"referral-gaps");gap.setAttribute("aria-live","polite");
 const copy=ui.el("div",undefined,box,"referral-copy");
 ui.copyLine(copy,"העתקת הודעה לחבר",async()=>friendText(j,base()+await encodeAsk(j)),"ההודעה הועתקה. שלחו אותה למי שמכיר אנשים כאלה.");
 ui.el("p","בקישור יש רק את המשפט, הרגע ומה שאתם מציעים. כשמישהו יענה, תקבלו ממנו קישור עם התשובה שלו.",box,"small");
 const n=ui.el("p","כבר עשיתם את זה למישהו? ",box,"small"),a=ui.el("a","ספרו מה יצא, ובדקו מי צריך את זה עכשיו",n);a.href="/connect.html?side=offer";n.append(".");
 notes();return box;
}
/** Buyer side. The question comes first; what is offered is shown after the answer, so it does not lead it. */
function renderBuyer(ask,ui){
 const p=ui.page("buyer");
 ui.el("p","מישהו שמכיר אתכם שלח לכם שאלה אחת",p,"kicker");
 ui.el("h2","זה קורה גם אצלכם?",p);
 ui.el("p","«"+noStop(ask.s)+"»",p,"quote");
 if(ask.m)ui.el("p","מתי: "+noStop(ask.m)+".",p);
 ui.el("p","התשובה מיועדת לאדם שמציע עזרה בזה. היא נשארת אצלכם, ומגיעה אליו רק אם תשלחו אותה בעצמכם.",p,"small");
 const row=ui.el("div",undefined,p,"referral-options"),rest=ui.el("div",undefined,p);
 for(const [k,label] of Object.entries(KINDS)){const b=ui.button(label,()=>{for(const x of row.querySelectorAll("button"))x.setAttribute("aria-pressed",String(x===b));answer(k)},row,"secondary");b.setAttribute("aria-pressed","false");}
 function answer(k){
  rest.replaceChildren();let words="";
  if(k!=="no")area(ui,rest,"b-words",FOLLOW[k],"משפט או שניים מספיקים. בלי שמות ובלי פרטים חסויים.","",700,3,v=>{words=v;copy.querySelector("button").disabled=!text(v,700)}).focus();
  if(k!=="no"){const d=ui.el("details",undefined,rest);ui.el("summary","מה מציעים כאן?",d);ui.el("p",noStop(ask.d)+".",d);}
  const copy=ui.el("div",undefined,rest,"referral-copy");
  ui.copyLine(copy,"העתקת התשובה שלי",async()=>buyerText(k,words,base()+await encodeAnswer(ask,k,words)),"התשובה הועתקה. שלחו אותה למי ששלח לכם את הקישור.");
  copy.querySelector("button").disabled=k!=="no";
  if(k==="other"){const n=ui.el("p","ואפשר גם ",rest,"small"),a=ui.el("a","לבדוק מי כבר פתר דבר כזה",n);a.href="/connect.html?side=need";n.append(".");}
 }
}
/** Back to the seller: the sentence they expected, next to the one that was said. */
function renderAnswer(a,ui){
 const p=ui.page("answer"),plan=answerPlan(a);
 ui.el("p","הגיעה תשובה",p,"kicker");ui.el("h2",plan.title,p);
 const pair=ui.el("div",undefined,p,"referral-pair");
 for(const [label,value] of [["מה שחשבתם שיגיד",a.s],["מה שהוא אמר",a.w||KINDS.no]]){const c=ui.el("div",undefined,pair);ui.el("p",label,c,"call-label");ui.el("p","«"+noStop(value)+"»",c,"quote");}
 ui.el("h3","מה עושים עכשיו",p);ui.el("p",plan.next,p);
 if(plan.msg){ui.el("p",plan.msg,p,"quote");ui.copyLine(p,"העתקת ההודעה",()=>plan.msg,"ההודעה הועתקה.");}
 if(a.k!=="no"&&a.k!=="other")ui.button("לעדכן את ההצעה לפי המילים שלו",()=>ui.resume({deliverable:a.d,pain:a.w,heard:a.w,heardWhen:a.m}),p,"secondary");
 ui.el("p","זו תשובה של אדם אחד. היא לא מוכיחה שיש ביקוש או נכונות לשלם.",p,"small");
}
/** Opens a referral link when the address holds one. Returns true when it was handled. */
export async function openReferral(ui,hash=location.hash){
 if(!hash.startsWith(ASK)&&!hash.startsWith(ANSWER))return false;
 const ask=await decodeAsk(hash),answer=ask?null:await decodeAnswer(hash);
 history.replaceState(history.state,"",location.pathname+location.search);
 if(ask)renderBuyer(ask,ui);else if(answer)renderAnswer(answer,ui);
 else{const p=ui.page("broken");ui.el("h2","הקישור לא נקרא במלואו",p);ui.el("p","בקשו ממי ששלח אותו להעתיק אותו שוב.",p);}
 const h=document.querySelector("#result h2, .results h2");if(h){h.tabIndex=-1;h.focus({preventScroll:true});scrollTo(0,0);}
 return true;
}
