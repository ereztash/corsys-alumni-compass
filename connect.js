// The page where the two sides meet. One person writes what is stuck, another writes what they already did for someone.
// The server returns the sentence that side is missing, and who on the other side said something that fits.
// Nothing is kept here. A connection starts only when the visitor sends Erez a message they can read and edit first.
import {inspectText} from "./privacy.js";
import {friendMessage,messageToErez} from "./connect-message.js";

const WHATSAPP="https://wa.me/972524545963?text=";
const p=document.querySelector("#panel");
const state={side:"need",text:"",did:"",not:"",consent:false};
const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;parent?.append(n);return n;};
const button=(label,fn,parent,cls="secondary")=>{const b=el("button",label,parent,cls);b.type="button";b.onclick=fn;return b;};
const strip=s=>String(s||"").replace(/[.\s]+$/,"");

export const COPY={
 need:{route:"משהו תקוע אצלי",under:"לגלות מה בעצם לבקש, וממי",title:"מה תקוע אצלכם?",lead:"ספרו מה קרה בפעם האחרונה, כמו שהייתם מספרים לחבר. לא צריך לדעת מה לבקש.",
  fields:[["text","",1500,6,"בלי שמות, טלפונים או פרטים חסויים."]],go:"לנסח ולחפש",
  found:"זה מה שאפשר לבקש",edit:"תקנו למילים שלכם. זה הנוסח שיישלח.",check:"שאלה לכל מי שיציע לכם עזרה",checkWhy:"התשובה מראה מי כבר עשה את זה ומי רק מכיר את התחום.",
  people:n=>n===1?"מישהו שסיפר משהו קרוב":"שניים שסיפרו משהו קרוב",did:"סיפר על מקרה כזה שכבר נגמר",ask:"עוסק בזה. עוד לא ידוע אם כבר עשה בדיוק את זה",
  none:n=>"עברנו על "+n+" אנשים, ואף אחד מהם לא סיפר על מקרה כזה. את הבקשה אפשר להשאיר אצל ארז, ולבדוק אותה שוב כשמצטרפים אנשים.",pick:"אשמח להכיר",send:"להשאיר את הבקשה אצל ארז",friend:"העתקת הבקשה, לשלוח למי שאני מכיר/ה"},
 offer:{route:"כבר עזרתי למישהו בזה",under:"לגלות מה בעצם להציע, ולמי",title:"במה כבר עזרתם?",lead:"אנשים מחפשים מי שכבר עשה את זה פעם אחת, עד הסוף. מקרה קטן אחד מספיק.",
  fields:[["text","מה אנשים מספרים לכם לפני שאתם עוזרים להם?",1000,3,"במילים שלהם. למשל: «אני שולח הצעות ואף אחד לא חוזר אליי»."],["did","למי כבר עשיתם את זה, ומה יצא מזה?",700,4,"מי זה היה בלי שם, מה עשיתם, ומה השתנה אצלו."],["not","למי זה פחות מתאים? (לא חובה)",300,2,""]],go:"לנסח ולחפש",
  found:"זה מה שאפשר להציע",edit:"תקנו למילים שלכם. זה הנוסח שיישלח.",check:"שאלה לפני שמציעים",checkWhy:"התשובה מראה אם זה באמת מה שתקוע אצל האדם.",
  people:n=>n===1?"מישהו שכתב משהו קרוב":"שניים שכתבו משהו קרוב",did:"נראה קרוב למקרה שסיפרתם",ask:"אולי מתאים. צריך לשאול",
  none:n=>"עברנו על "+n+" בקשות, ואף אחת מהן לא קרובה מספיק. את ההצעה אפשר להשאיר אצל ארז, ולבדוק אותה מול בקשות חדשות.",pick:"אשמח להכיר",send:"להשאיר את ההצעה אצל ארז",friend:"העתקת ההצעה, לשלוח למי שאני מכיר/ה"}
};
const FAIL={rate_limited:"הגעתם למספר הניסיונות להיום.",remove_identifiers:"נשאר בטקסט טלפון, מייל או מספר מזהה. מחקו אותו ונסו שוב."};

function heading(text,tag="h2"){const h=el(tag,text,p);h.tabIndex=-1;h.focus({preventScroll:true});scrollTo(0,0);return h;}
function copyLine(parent,label,value,done){
 const note=el("p","",undefined,"small");note.setAttribute("role","status");
 button(label,async()=>{const text=value();try{await navigator.clipboard.writeText(text);note.textContent=done;}catch{note.textContent="אפשר לסמן ולהעתיק:";let t=parent.querySelector("textarea.copy-fallback");if(!t){t=el("textarea",undefined,parent,"copy-fallback");t.readOnly=true;t.setAttribute("aria-label",label);}t.value=text;t.focus();t.select();}},parent);
 parent.append(note);
}
function choose(focus){
 for(const n of [...p.children].slice(2))n.remove();
 const routes=el("div",undefined,p,"entry-routes");routes.setAttribute("role","group");routes.setAttribute("aria-label","מאיזה צד אתם מגיעים");
 for(const side of ["need","offer"]){const b=button(undefined,()=>write(side),routes,"route-option"),c=el("span",undefined,b,"route-copy");el("strong",COPY[side].route,c);el("span",COPY[side].under,c);}
 const lost=el("p","עוד לא ברור לכם במה אתם יכולים לעזור? ",p,"small");const a=el("a","המצפן מתחיל בדיוק שם.",lost);a.href="/";
 if(focus)p.querySelector("h1").focus();
}
const first=[...p.children].slice(0,2);
function back(){return button("חזרה לבחירה",()=>{p.replaceChildren(...first);choose(true);},p,"text-action");}

function write(side,question=""){
 state.side=side;const c=COPY[side];p.replaceChildren();back();
 heading(question?"עוד פרט אחד":c.title);
 el("p",question||c.lead,p,question?"quote":undefined);
 if(question)el("p","הוסיפו את התשובה למה שכבר כתבתם.",p);
 for(const [k,label,max,rows,hint] of c.fields){
  const l=el("label",label||c.title,p,label?undefined:"visually-hidden"),t=el("textarea",undefined,p);t.id="c-"+k;l.htmlFor=t.id;t.rows=rows;t.maxLength=max;t.value=state[k];
  if(hint){const h=el("p",hint,p,"small");h.id=t.id+"-hint";t.setAttribute("aria-describedby",h.id);}
  t.oninput=()=>{state[k]=t.value;ready();};
 }
 const agree=el("label",undefined,p,"connect-agree"),box=el("input",undefined,agree);box.type="checkbox";box.id="c-consent";box.checked=state.consent;
 const words=el("span","אפשר לשלוח את מה שכתבתי ל-Claude כדי לנסח ולחפש. הטקסט לא נשמר באתר. ",agree);const a=el("a","איך זה עובד",words);a.href="/privacy.html#connect";
 const alert=el("p","",p,"small");alert.setAttribute("role","alert");
 const go=button(c.go,async()=>{
  if(inspectText([state.text,state.did,state.not].join("\n")).findings.length){alert.textContent=FAIL.remove_identifiers;return;}
  await search(side);
 },p,"primary");
 const ready=()=>{go.disabled=!(state.consent&&state.text.trim().length>=12);alert.textContent="";};
 box.onchange=()=>{state.consent=box.checked;ready();};ready();
}
async function search(side){
 p.replaceChildren();heading("קוראים ומחפשים");const wait=el("p","זה לוקח עד חצי דקה.",p);wait.setAttribute("role","status");
 let answer={error:"model"};
 try{const r=await fetch("/api/connect",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({side,text:state.text,did:side==="offer"?state.did:"",not:side==="offer"?state.not:"",consent:true})});answer=await r.json();}catch{}
 if(answer.route==="ok")return result(side,answer);
 if(answer.route==="thin")return write(side,answer.question);
 if(answer.route==="urgent")return urgent();
 if(answer.error==="remove_identifiers"){write(side);p.querySelector("[role=alert]").textContent=FAIL.remove_identifiers;return;}
 failed(side,FAIL[answer.error]||"");
}
function urgent(){
 p.replaceChildren();heading("זה נשמע דחוף, וצריך אדם עכשיו");
 el("p","אם יש סכנה לכם או למישהו אחר, התקשרו למשטרה 100 או למד״א 101. ער״ן, עזרה ראשונה נפשית, עונים בכל שעה בטלפון 1201.",p);
 back();
}
function failed(side,why){
 p.replaceChildren();back();heading("הניסוח האוטומטי לא זמין כרגע");
 el("p",(why?why+" ":"")+"מה שכתבתם נשאר כאן, ואפשר לשלוח אותו לארז כמו שהוא.",p);
 sendBox(side,{line:""},"");
}
function result(side,a){
 const c=COPY[side];let line=a.line,pick="";
 p.replaceChildren();button("לתקן את מה שכתבתי",()=>write(side),p,"text-action");
 heading(c.found);
 const l=el("label","הנוסח",p,"visually-hidden"),t=el("textarea",undefined,p,"connect-line");t.id="c-line";l.htmlFor=t.id;t.rows=3;t.maxLength=300;t.value=line;t.setAttribute("aria-describedby","c-line-hint");
 el("p",c.edit,p,"small").id="c-line-hint";
 const why=el("div",undefined,p,"connect-why");el("p","מהמילים שלכם",why,"call-label");el("p","«"+strip(a.quote)+"»",why,"quote");el("p",a.because,why);
 const people=el("section",undefined,p,"connect-people");
 if(a.people.length){
  el("h3",c.people(a.people.length),people);
  for(const x of a.people){
   const card=el("article",undefined,people,"connect-person"),theirs=side==="need"?x.helper:x.need;
   el("p",x.fit==="did"?c.did:c.ask,card,"call-label");el("p","«"+strip(theirs)+"»",card,"quote");el("p",x.why,card);
   const d=el("p",undefined,card,"small");el("strong","מה עוד צריך לברר: ",d);d.append(x.ask);
   const b=button(c.pick,()=>{pick=pick===x.id?"":x.id;for(const o of people.querySelectorAll("button"))o.setAttribute("aria-pressed",String(o===b&&!!pick));update();if(pick)send.scrollIntoView({block:"nearest"});},card);b.setAttribute("aria-pressed","false");
  }
 }else{el("h3","עוד אין כאן מישהו כזה",people);el("p",a.looked?c.none(a.looked):"הרשימה עוד ריקה. אפשר להשאיר אצל ארז את מה שכתבתם, ולהיות מהראשונים בה.",people);}
 const ask=el("section",undefined,p,"connect-check");el("h3",c.check,ask);el("p",a.check,ask,"quote");el("p",c.checkWhy,ask,"small");
 const {section:send,update}=sendBox(side,()=>({line,pick}),a.check);
 t.oninput=()=>{line=t.value;update();};
}
/** The message is shown before it leaves, it can be edited, and the visitor sends it from their own WhatsApp. */
function sendBox(side,get,check){
 const c=COPY[side],now=typeof get==="function"?get:()=>get,section=el("section",undefined,p,"connect-send");let touched=false;
 el("h3",c.send,section);
 el("p","זו ההודעה שתישלח מהוואטסאפ שלכם. ארז שואל גם את הצד השני, ומחבר רק אם שניכם אמרתם כן.",section);
 const l=el("label","ההודעה",section,"visually-hidden"),t=el("textarea",undefined,section);t.id="c-message";l.htmlFor=t.id;t.rows=8;
 const a=el("a","לפתוח בוואטסאפ",section,"connect-go");a.target="_blank";a.rel="noopener noreferrer";
 const aim=()=>{a.href=WHATSAPP+encodeURIComponent(t.value);};
 const update=()=>{if(!touched)t.value=messageToErez({side,text:state.text,did:side==="offer"?state.did:"",not:side==="offer"?state.not:"",...now()});aim();};
 t.oninput=()=>{touched=true;aim();};update();
 if(now().line){const more=el("div",undefined,section,"referral-copy");copyLine(more,c.friend,()=>friendMessage(side,now().line,check),"ההודעה הועתקה.");}
 return {section,update};
}
const from=new URLSearchParams(location.search).get("side");
if(Object.hasOwn(COPY,String(from)))write(from);else choose(false);
