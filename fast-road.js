// Fast road (flag fast=1, off by default): from one sentence to a draft for one person in three screens.
// 1. Directions: at most three, plus "none of these" with a field for the person's own sentence.
// 2. Person: five ways to know a person, one step and its reason, and a draft with the topic filled in.
// 3. Evidence: five rungs marked by the person, and one next check with what counts as evidence.
// Without the flag app.js never calls this file, and every screen stays as it is.
// Buttons that count carry data-fast="family:value"; measure.js sends only values from measure-codes.js.

export const fastOn=(search=typeof location==="undefined"?"":location.search)=>new URLSearchParams(search).get("fast")==="1";

export const COPY={
 directionsTitle:"איזה מאלה הכי קרוב למה שעשיתם?",
 directionsLead:"בחרו כיוון אחד. אחריו שני צעדים קצרים: למי לכתוב, ומה כבר ידוע.",
 pick:"זה הכיוון שלי",
 none:"אף אחד מאלה",
 ownLabel:"במשפט אחד: מה אנשים אומרים כשהם פונים אליכם?",
 ownGo:"להמשיך עם המשפט שלי",
 noDirections:"המילים שכתבתם לא התאימו לאף כיוון שאנחנו מכירים. אפשר להמשיך ממשפט אחד שלכם.",
 again:"לכתוב תיאור אחר",
 personTitle:"למי לכתוב קודם?",
 personLead:"חשבו על אדם אחד שאתם מכירים. מה הכי נכון לגביו?",
 topicLabel:"המצב, במילים שהאדם הזה היה אומר",
 copyDraft:"העתקת טיוטה",
 copied:"הטיוטה הועתקה",
 manual:"הטקסט מסומן להעתקה ידנית",
 noSend:"שום דבר לא נשלח מכאן. אתם מחליטים אם ולמי לשלוח.",
 toEvidence:"הצעד הבא: מה כבר ידוע",
 changeDirection:"להחליף כיוון",
 evidenceTitle:"מה כבר ידוע על הכיוון?",
 evidenceLead:"סמנו כל שורה לפי מה שקרה בפועל. השורה הראשונה שאין בה ראיה קובעת את הבדיקה הבאה.",
 prefilled:"סומן לפי האדם שבחרתם במסך הקודם. אפשר לשנות.",
 nextTitle:"הבדיקה הבאה",
 todo:"מה לעשות",
 proof:"מה ייחשב ראיה",
 copyNext:"להעתיק את הצעד הבא",
 copiedNext:"הצעד הועתק",
 backToDraft:"חזרה לטיוטה",
};

// The five ways to know a person. Steps and reasons follow the first-contact tool, word for word.
// The drafts quote the situation (21.12): what a direction carries is a whole sentence, and with the model it is in the
// buyer's voice ("we hire people, and some leave"). Spliced after "our talk about" it read as the sender's own claim.
// Same rule as the default path's drafts in app.js (outreachVoice in docs/design-copy-lock.json).
export const ROUTES=[
 {id:"need",label:"האדם הזה סיפר לי על קושי כזה",step:"בקשו רשות לברר מה קורה היום.",reason:"הקושי עלה בשיחה איתו. כדאי לבדוק שהוא עדיין רלוונטי לפני שמציעים עזרה.",draft:t=>`היי, נזכרתי בשיחה שלנו. ממה שסיפרת הבנתי שהמצב נשמע בערך כך: «${t}». זה עדיין מעסיק אותך? אם כן, יתאים לך לדבר כמה דקות ולבדוק אם אוכל לעזור?`},
 {id:"bridge",label:"האדם הזה מכיר אנשים שעסוקים בזה",step:"בקשו היכרות בהסכמה.",reason:"האדם שאתם מכירים יכול לבדוק עניין לפני חיבור ביניכם.",draft:t=>`היי, עולה לך מישהו שנמצא עכשיו במצב שנשמע כך: «${t}»? אם כן, יתאים לך לבדוק איתו אם ירצה להכיר אותי לשיחה קצרה בנושא?`},
 {id:"peer",label:"האדם הזה מכיר את העבודה שלי",step:"בקשו נקודת מבט ממי שמכיר את עבודתכם.",reason:"אפשר להיעזר בניסיון המשותף כדי לזהות למי העבודה שלכם עשויה להועיל.",draft:t=>`היי, מההיכרות שלך עם העבודה שלי, עולה לך מישהו שנמצא במצב שנשמע כך: «${t}»? אשמח לדוגמה אחת שעולה לך.`},
 {id:"none",label:"עוד לא עולה לי אדם כזה",step:"חזרו לשיחה מקצועית אחת מהחודש האחרון.",reason:"עברו על ההתכתבות האחרונה שבה מישהו ביקש מכם עצה. אם מצאתם אדם מתאים, חזרו לבחירה למעלה. אם אין כזה, אפשר לסיים כאן.",draft:null},
 {id:"stop",label:"האדם הזה ביקש שלא אפנה אליו",step:"סיימו את הפנייה לאדם הזה.",reason:"כבדו את הבקשה שלו. אם עולה אדם אחר, בחרו מחדש לפי מה שידוע לכם עליו.",draft:null},
];
export const routeFor=id=>ROUTES.find(r=>r.id===id)||null;

// As long as the longest situation the model may return (engine.js clips pain at 140), so a sentence is not cut in the middle.
export const TOPIC_MAX=140;
/** The topic the draft starts with: the state the direction would improve, else what the client gets, else its name. */
export function topicFor(j){
 const raw=String(j?.pain||j?.deliverable||j?.title||"").replace(/\s+/g," ").trim().replace(/[.!?]+$/,"");
 if(raw.length<=TOPIC_MAX)return raw;
 const cut=raw.slice(0,TOPIC_MAX),space=cut.lastIndexOf(" ");
 return (space>TOPIC_MAX/2?cut.slice(0,space):cut).trim();
}
export function draftFor(id,topic){
 const r=routeFor(id),t=String(topic||"").trim();
 return r&&r.draft&&t?r.draft(t):"";
}

// The ladder, lowest first. The first rung that is not "evidence" sets the next check.
export const RUNGS=[
 {id:"experience",label:"עשיתי את זה בעבר בשביל מישהו אחר",todo:"כתבו מקרה אחד שבו עשיתם את זה בשביל מישהו: מה היה לפני, מה עשיתם, ומה השתנה אחרי.",proof:"מקרה אמיתי אחד, עם אדם ותוצאה, שתוכלו לספר עליו בשתי דקות."},
 {id:"buyer",label:"ידוע לי מי צריך את זה",todo:"כתבו במשפט אחד מי הכי צריך את זה: התפקיד שלו, ובאיזה מצב הוא נמצא.",proof:"עולים לכם שני אנשים אמיתיים שמתאימים למשפט."},
 {id:"access",label:"יש אדם אחד כזה שאוכל לכתוב לו",todo:"חזרו לטיוטה ובחרו אדם אחד לפי מה שידוע לכם עליו.",proof:"אדם אחד מסוים שתכתבו לו השבוע."},
 {id:"need",label:"מישהו כזה תיאר לי את הקושי במילים שלו",todo:"שלחו את הטיוטה ושאלו מה קורה אצלו היום. בשלב הזה עוד לא מציעים עזרה.",proof:"הוא מתאר מקרה מהזמן האחרון במילים שלו. «נשמע מעניין» לא נחשב."},
 {id:"ask",label:"מישהו ביקש עזרה, או שילם על משהו דומה",todo:"שאלו את מי שתיאר את הקושי אם ירצה לנסות פתרון ראשון יחד, בהיקף קטן.",proof:"הוא קובע זמן, מבקש פרטים או שואל כמה זה עולה."},
];
export const MARKS=[["has","יש ראיה"],["sign","סימן ראשון"],["unknown","לא ידוע"]];
export const DONE={todo:"הציעו לאדם אחד שביקש עזרה מקרה ראשון בהיקף קטן, עם מחיר ומועד.",proof:"הוא עונה כן או לא על המחיר והמועד."};

/** Marks that follow from the person chosen on the previous screen. Shown as marked, and the person can change them. */
export function prefillMarks(relation){
 if(relation==="need")return {access:"has",need:"sign"};
 if(relation==="peer")return {access:"has"};
 if(relation==="bridge")return {access:"sign"};
 return {};
}
export function nextCheck(marks={}){
 const r=RUNGS.find(x=>marks[x.id]!=="has");
 return r?{rung:r.id,todo:r.todo,proof:r.proof}:{rung:"done",...DONE};
}

function node(tag,text,parent,cls=""){
 const e=document.createElement(tag);
 if(cls)e.className=cls;
 if(text!==undefined)e.textContent=text;
 if(parent)parent.append(e);
 return e;
}
function btn(text,onClick,parent,cls,measure){
 const b=node("button",text,parent,cls);
 b.type="button";
 if(measure)b.dataset.fast=measure;
 b.onclick=onClick;
 return b;
}
function factRow(label,value,parent){
 const d=node("div","",parent,"fact");
 node("strong",label,d);
 const s=node("span",value,d);
 s.dir="auto";
 return d;
}
function copyText(text,source,status,done){
 const manual=()=>{try{const r=document.createRange();r.selectNodeContents(source);const s=getSelection();s.removeAllRanges();s.addRange(r);}catch{}status.textContent=COPY.manual;};
 try{
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(()=>{status.textContent=done},manual);
  else manual();
 }catch{manual();}
}
function heading(text,parent){
 const h=node("h2",text,parent);
 h.tabIndex=-1;
 return h;
}
function land(p,h,focusKey){
 const target=focusKey&&p.querySelector(`[data-fast="${focusKey}"]`);
 try{(target||h).focus({preventScroll:!!target});}catch{}
 if(!target)try{p.scrollIntoView({block:"start",behavior:"instant"});}catch{}
}

/**
 * Screen 1. items: ranked directions from app.js (at most three are shown).
 * h: {example, model, unavailable, pick(v), own(text), again()}
 */
export function renderFastDirections(p,items,h){
 const list=(items||[]).slice(0,3);
 node("p",h.example?"דוגמה להמחשה בלבד":h.model?"כיוונים שהציע המודל":"כיוונים לפי כללים מקומיים",p,"kicker");
 const title=heading(list.length?COPY.directionsTitle:COPY.none,p);
 if(h.unavailable&&!h.example)node("p","Claude לא זמין כרגע. אלה כיוונים לפי כללים מקומיים בדפדפן.",p,"small");
 const wrap=node("section","",p,"value-discovery section fast-directions");
 if(list.length)node("p",COPY.directionsLead,wrap,"small");
 for(const v of list){
  const card=node("article",undefined,wrap,"value-card fast-direction");
  card.dataset.candidate=v.id;
  node("strong",v.title,card).dir="auto";
  if(v.deliverable)factRow("מה הלקוח יקבל",v.deliverable,card);
  if(v.span)node("p","«"+v.span+"»",card,"quote small").dir="auto";
  btn(COPY.pick,()=>h.pick(v),card,"primary","fast:pick");
 }
 const own=node("div","",wrap,"fast-own");
 const field=()=>{
  if(own.querySelector("#fast-own-text"))return;
  if(!list.length)node("p",COPY.noDirections,own);
  const l=node("label",COPY.ownLabel,own);l.htmlFor="fast-own-text";
  const t=node("textarea",undefined,own);t.id="fast-own-text";t.maxLength=200;t.rows=2;t.dir="auto";
  const go=btn(COPY.ownGo,()=>{const v=t.value.replace(/\s+/g," ").trim();if(v)h.own(v)},own,"primary","fast:own");
  go.disabled=true;
  t.oninput=()=>{go.disabled=!t.value.trim()};
  return t;
 };
 if(list.length){
  const none=btn(COPY.none,()=>{none.remove();field()?.focus();},own,"secondary","fast:none");
 }else field();
 btn(COPY.again,()=>h.again(),p,"text-action");
 land(p,title);
}

/**
 * Screens 2 and 3. j.fast keeps {screen, relation, topic, marks, prefilled}.
 * h: {back()}  (back to the directions)
 */
export function renderFastJourney(p,j,h){
 const f=j.fast||(j.fast={});
 if(!f.screen)f.screen="person";
 if(f.topic===undefined)f.topic=topicFor(j);
 const render=focusKey=>{
  p.replaceChildren();
  (f.screen==="evidence"?evidenceScreen:personScreen)(focusKey);
 };
 const directionLine=parent=>{
  const d=node("div","",parent,"fast-direction-line small");
  node("span","הכיוון: ",d);
  node("bdi",j.title||j.deliverable||"",d);
  btn(COPY.changeDirection,()=>h.back(),d,"text-action");
 };
 function personScreen(focusKey){
  node("p","צעד 2 מתוך 3",p,"kicker");
  const title=heading(COPY.personTitle,p);
  directionLine(p);
  const q=node("section","",p,"journey-question fast-person");
  q.dataset.gap="ready";
  node("p",COPY.personLead,q);
  for(const r of ROUTES){
   const c=node("div","",q,"journey-choice");
   const b=btn(r.label,()=>{f.relation=r.id;render("relation:"+r.id)},c,"secondary","relation:"+r.id);
   b.setAttribute("aria-pressed",String(f.relation===r.id));
  }
  const r=routeFor(f.relation);
  if(r){
   const box=node("div","",q,"fast-step");
   box.setAttribute("aria-live","polite");
   factRow("הצעד",r.step,box);
   node("p",r.reason,box,"small");
   if(r.draft){
    const l=node("label",COPY.topicLabel,box);l.htmlFor="fast-topic";
    const t=node("textarea",undefined,box);t.id="fast-topic";t.rows=2;t.maxLength=TOPIC_MAX;t.value=f.topic;t.dir="auto";
    const draft=node("p",draftFor(r.id,f.topic),box,"quote fast-draft");draft.dir="auto";
    const status=node("p","",box,"small fast-status");status.setAttribute("role","status");
    const copy=btn(COPY.copyDraft,()=>{const text=draftFor(r.id,f.topic);if(text)copyText(text,draft,status,COPY.copied)},box,"primary");
    const sync=()=>{f.topic=t.value.replace(/\s*\n\s*/g," ");draft.textContent=draftFor(r.id,f.topic);copy.disabled=!draft.textContent;status.textContent="";};
    t.oninput=sync;sync();
    node("p",COPY.noSend,box,"small");
   }
  }
  btn(COPY.toEvidence,()=>{
   if(!f.marks){f.marks=prefillMarks(f.relation);f.prefilled=Object.keys(f.marks);}
   f.screen="evidence";render();
  },p,f.relation?"primary":"secondary");
  land(p,title,focusKey);
 }
 function evidenceScreen(focusKey){
  if(!f.marks)f.marks={};
  node("p","צעד 3 מתוך 3",p,"kicker");
  const title=heading(COPY.evidenceTitle,p);
  directionLine(p);
  const q=node("section","",p,"journey-question fast-evidence");
  q.dataset.gap="demand";
  node("p",COPY.evidenceLead,q,"small");
  for(const rung of RUNGS){
   const set=node("fieldset","",q,"fast-rung");
   set.dataset.rung=rung.id;
   node("legend",rung.label,set);
   const row=node("div","",set,"fast-marks");
   for(const [m,label] of MARKS){
    const b=btn(label,()=>{f.marks[rung.id]=m;f.prefilled=(f.prefilled||[]).filter(x=>x!==rung.id);render("evidence:"+rung.id+"_"+m)},row,"secondary","evidence:"+rung.id+"_"+m);
    b.setAttribute("aria-pressed",String(f.marks[rung.id]===m));
   }
   if((f.prefilled||[]).includes(rung.id))node("p",COPY.prefilled,set,"small");
  }
  const n=nextCheck(f.marks);
  const box=node("section","",p,"fast-next");
  box.dataset.rung=n.rung;
  box.setAttribute("aria-live","polite");
  node("h3",COPY.nextTitle,box);
  factRow(COPY.todo,n.todo,box);
  const proof=factRow(COPY.proof,n.proof,box);
  const status=node("p","",box,"small fast-status");status.setAttribute("role","status");
  btn(COPY.copyNext,()=>copyText(COPY.todo+": "+n.todo+"\n"+COPY.proof+": "+n.proof,proof.parentElement,status,COPY.copiedNext),box,"secondary");
  btn(COPY.backToDraft,()=>{f.screen="person";render()},p,"text-action");
  land(p,title,focusKey);
 }
 render();
}
