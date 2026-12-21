// Pain entry (flag pain=1, off by default): the landing asks first what is stuck, in the words people use.
// People name what hurts before they name how they cope with it, so the first question is the pain.
// Each answer changes the first question to the case that answers it; it is still about what the person did.
// The answer does not change the engine, the directions or the path. It is kept for the measured pilot only.
// With the flag the page is also lean (body.pain-lean in style.css): the reading budget is in test/_friction.mjs.
// Without the flag app.js never calls this file, and the landing keeps its two routes.
// Buttons that count carry data-pain="<id>"; measure.js sends only ids from measure-codes.js.
// Under the name the tool gives, two buttons carry data-fit="<code>" (FIT below, family name_fit).
// When the text holds no case, the bridge question takes the place of the three fixed actions; its button
// carries data-bridge="go" (BRIDGE below, family bridge).

export const painOn=(search=typeof location==="undefined"?"":location.search)=>new URLSearchParams(search).get("pain")==="1";

export const COPY={
 legend:"מה הכי תקוע לכם עכשיו?",
 fitYes:"כן, זה מתאר אותי",
 fitNo:"לא בדיוק",
 fitAsk:"אז איך הייתם אומרים?",
 fitHint:"המילים שלכם נשארות בדפדפן, ונמשיך איתן.",
 // The bridge (21.12): asked once, when what the person wrote holds no case of their own.
 bridge:"מי כבר נעזר במה שתיארתם, או בכם, ומה השתנה אצלו?",
 bridgeHint:"כתבו מה עשיתם בעצמכם ומה השתנה. בלי שמות, והתיאור נשאר בדפדפן.",
 bridgeGo:"להמשיך עם המקרה הזה",
 // The button waits for this many words: a name of a person or a thing alone is not a case.
 bridgeWords:4,
 existing:"יש לי כבר כיוון שאני רוצה לבדוק",
 echo:"בחרתם",
 // Replaces the long hint under the first question: what to write, and the one line of trust that pays for it.
 hint:"מקרה אחד, בכמה מילים. בלי שמות. התיאור נשאר בדפדפן.",
 // The example in the box answers the new questions (who, what you did, what it saved), not the old one.
 example:"למשל: מנהלת צוות ביקשה שאכין מדריך לעובדים חדשים, וזה חסך לה שעה ביום של שאלות.",
 // The closing question, asked right above the button that picks a direction.
 closing:"אם זה היה עובד מושלם, מה האדם שתפנו אליו היה מצפה מכם לעשות בשבילו?",
 closingHint:"משפט אחד, לא חובה. נשאר רק בדפדפן הזה ולא נשלח.",
 // Starters (21.12): picking is easier than recalling, so the box does not start empty. Two short rows of
 // buttons write the start of the sentence (for whom, then what you did); the person finishes it in their words.
 // The buttons carry no data mark, so nothing about them is measured or sent; the words stay in the box.
 who:[["בשביל לקוח","לקוח"],["בשביל מישהו בעבודה","מישהו בעבודה"],["בשביל מישהו קרוב","מישהו קרוב"]],
 did:["בניתי","הסברתי","סידרתי"],
 whoGroup:"בשביל מי",
 didGroup:"מה עשיתם",
 saved:"זה חסך לו",
 // The main button waits for this many words of the person's own after a starter, so a starter alone is not a case.
 ownWords:2,
};
export const starterFor=(who="",did="")=>(who?"בשביל "+who+", ":"")+(did?did+" ":"");
export const wordsIn=t=>(String(t).match(/[\p{L}\p{N}]+/gu)||[]).length;

// The five answers are the words customers opened with in recorded first calls (16.11 to 17.12),
// in the order they came up most: clients, the product, the niche, the price, what is special.
// Each answer changes the first question (ask): it asks for the case that answers that pain, and is still
// a question about something the person already did. The engine and the road after it are unchanged.
// Lean (21.12): the long bridge paragraph and the "is it worth anything" line were read in a row with nothing
// to get; the pain now shows only in the question itself and in one line that echoes the choice.
export const PAINS=[
 // bridge (21.12): the second question, for a person whose first answer held no case. It starts from what they
 // wrote (a thing they built, an idea, a question) and asks for one person it already reached.
 {id:"clients",label:"אין לי מספיק לקוחות",ask:"מי כבר ביקש מכם עזרה, ובמה?",bridge:"מי האדם האחרון שנעזר בכם, גם בלי לשלם, ומה השתנה אצלו?"},
 {id:"offer",label:"לא ברור לי מה בדיוק אני מוכר",ask:"מה עשיתם פעם בשביל מישהו, שהוא היה מוכן לשלם עליו?",bridge:"מה מישהו כבר קיבל מכם בפועל, גם בחינם, ומה השתנה אצלו?"},
 {id:"niche",label:"לא מצאתי את הנישה שלי",ask:"מי האדם האחרון שעזרתם לו, ובאיזה מצב הוא היה?",bridge:"מי האדם האחד שכבר נעזר במה שתיארתם, ובאיזה מצב הוא היה לפני?"},
 // Split (21.12): the price question asked two things at once. The second half now comes after the person
 // wrote the first, as a closed choice that finishes their sentence (then).
 {id:"price",label:"אני לא בטוח כמה לבקש",ask:"מה מישהו קיבל מכם בפעם האחרונה?",then:{ask:"מה זה חסך לו?",options:["זמן","כסף","כאב ראש"]},closing:"אם זה היה עובד מושלם, על מה האדם שתפנו אליו היה מוכן לשלם?",bridge:"מי כבר קיבל מכם משהו מזה, גם בחינם, ומה זה שינה לו?"},
 {id:"special",label:"קשה לי להסביר מה מיוחד בי",ask:"מתי מישהו שאל אתכם «איך עשית את זה?», ועל מה?",bridge:"מי כבר נעזר בדרך שבה אתם עובדים, ומה יצא לו מזה?"},
 {id:"other",label:"משהו אחר, או שאני לא בטוח",ask:""},
];
export const painFor=id=>PAINS.find(x=>x.id===id)||null;
export const askFor=id=>painFor(id)?.ask||"";
export const closingFor=id=>painFor(id)?.closing||COPY.closing;
export const bridgeFor=id=>painFor(id)?.bridge||COPY.bridge;
// The answer picked on the landing, kept here so a later screen can ask its bridge. Cleared when the gate is drawn.
let picked="";
export const pickedPain=()=>picked;

function node(tag,text,parent,cls=""){
 const e=document.createElement(tag);
 if(cls)e.className=cls;
 if(text!==undefined)e.textContent=text;
 if(parent)parent.append(e);
 return e;
}

/**
 * The landing gate. Hides the two route buttons and puts the pain question in their place.
 * intro: the landing section. h: {pick(id), existing()}
 * Drawn once; drawing again only shows it.
 */
export function renderPainGate(intro,h){
 const routes=intro.querySelector(".route-choice");
 let gate=intro.querySelector(".pain-entry");
 picked="";
 if(routes)routes.hidden=true;
 if(gate){gate.hidden=false;return gate;}
 gate=document.createElement("fieldset");
 gate.className="route-choice pain-entry";
 const legend=node("legend",COPY.legend,gate,"route-label");
 legend.id="pain-label";
 const list=node("div","",gate,"pain-options");
 for(const x of PAINS){
  const b=node("button",x.label,list,"route-option pain-option");
  b.type="button";
  b.dataset.pain=x.id;
  b.onclick=()=>{picked=x.id;h.pick(x.id)};
 }
 const other=node("button",COPY.existing,gate,"text-action pain-existing");
 other.type="button";
 other.onclick=()=>h.existing();
 if(routes)routes.after(gate);else intro.querySelector(".hero-copy")?.append(gate);
 return gate;
}

/**
 * The first question, after a pain was picked: one line that echoes the choice (something about the person,
 * marked as a reward), the question asked for that pain, and a short hint in place of the long one.
 * "Something else" keeps the usual question and gets no line.
 */
export function renderPainAsk(p,id){
 const x=painFor(id);
 if(!x||!x.ask)return null;
 const echo=document.createElement("p");
 echo.className="pain-echo";
 echo.dataset.painChosen=x.id;
 echo.dataset.reward="echo";
 echo.textContent=COPY.echo+": "+x.label;
 const label=p.querySelector("label.entry-label");
 if(label){label.textContent=x.ask;label.before(echo);}
 else(p.querySelector(".kicker")||p.firstChild)?.after?.(echo);
 const hint=p.querySelector("#input-hint");
 if(hint)hint.textContent=COPY.hint;
 const box=p.querySelector("textarea#input");
 if(box){box.placeholder=COPY.example;renderPainStarters(p,box,x);}
 return echo;
}

/**
 * The rows of starters above the box, and for a split question its second half under it.
 * Shown only while the box is empty or holds just what the buttons wrote; once the person types their own
 * words, the rows step aside. The main button waits for COPY.ownWords words of the person's own after a starter.
 * Writes go through the box's own input event, so the page reads them as typed text.
 */
export function renderPainStarters(p,box,x){
 if(p.querySelector(".pain-starters"))return null;
 let who="",did="",saved="",written="",tailWritten="";
 const rows=node("div","",null,"pain-starters");
 box.before(rows);
 const row=(label,items,pick)=>{
  const g=node("div","",rows,"pain-chips");
  g.setAttribute("role","group");g.setAttribute("aria-label",label);
  for(const [text,value] of items){const b=node("button",text,g,"chip pain-chip");b.type="button";b.onclick=()=>pick(value);}
  return g;
 };
 // The person's own words: what is in the box after what the buttons wrote, and before the second half.
 const own=()=>{let o=box.value;if(written&&o.startsWith(written))o=o.slice(written.length);if(tailWritten&&o.endsWith(tailWritten))o=o.slice(0,-tailWritten.length);return o;};
 // A pick rebuilds the sentence from its parts and keeps whatever the person typed.
 const set=change=>{
  const o=own().trimStart();
  if("who" in change)who=change.who;
  if("did" in change)did=change.did;
  if("saved" in change)saved=change.saved;
  written=starterFor(who,did);
  // the second half is its own sentence: the person's words end with a full stop before it
  tailWritten=saved?". "+COPY.saved+" "+saved+".":"";
  box.value=written+(saved?o.replace(/[\s.]+$/,""):o.replace(/\s+$/,""))+tailWritten;
  box.dispatchEvent(new Event("input",{bubbles:true}));
 };
 const whoRow=row(COPY.whoGroup,COPY.who,v=>set({who:v}));
 const didRow=row(COPY.didGroup,COPY.did.map(v=>[v,v]),v=>{set({did:v});box.focus();box.setSelectionRange(box.value.length,box.value.length);});
 let thenBox=null;
 if(x.then){
  thenBox=node("div","",null,"pain-then");
  box.after(thenBox);
  node("p",x.then.ask,thenBox,"pain-then-q").id="pain-then-q";
  const g=node("div","",thenBox,"pain-chips");
  g.setAttribute("role","group");g.setAttribute("aria-labelledby","pain-then-q");
  for(const v of x.then.options){const b=node("button",v,g,"chip pain-chip");b.type="button";b.onclick=()=>set({saved:v});}
 }
 const main=()=>p.querySelector(".entry-actions button.primary");
 const sync=()=>{
  if(!box.value.trim()){who="";did="";saved="";written="";tailWritten="";}
  // changed by hand inside what the buttons wrote: from here it is all the person's text
  if(written&&!box.value.startsWith(written)){who="";did="";written="";}
  if(tailWritten&&!box.value.endsWith(tailWritten)){saved="";tailWritten="";}
  const mine=wordsIn(own());
  whoRow.hidden=!!who||!!did||mine>0;
  didRow.hidden=!who||!!did||mine>0;
  rows.hidden=whoRow.hidden&&didRow.hidden;
  if(thenBox)thenBox.hidden=mine<COPY.ownWords;
  if(written&&mine<COPY.ownWords){const b=main();if(b)b.disabled=true;}
 };
 box.addEventListener("input",sync);
 sync();
 return rows;
}

/**
 * Under the name the tool gives (the capability line of every direction): two buttons, yes and not exactly.
 * Only "not exactly" opens a box for the person's own words. In the owner's calls, a name the person corrected
 * brought more exact words than a name they could only accept, so the correction is one tap away, not an
 * optional box.
 * pick: the label of the button that picks the direction. take(words) is called right before that button's own
 * handler, with the person's words, or "" when they said yes or wrote nothing; the caller carries them on.
 * The words are never measured or sent. What counts: the tap (data-fit "yes" | "inexact") and, on the picking
 * button, that the person goes on with words of their own (data-fit "words").
 */
export const FIT=["yes","inexact","words"];
export function renderPainFit(p,pick,take){
 const made=[];
 for(const body of p.querySelectorAll(".atlas-inference .atlas-body")){
  if(body.querySelector(".pain-fit"))continue;
  const card=body.closest(".value-card")||p;
  const cta=[...card.querySelectorAll("button")].find(b=>b.textContent.trim()===pick)||null;
  const box=node("div","",body,"pain-fit");
  const row=node("div","",box,"pain-chips");
  const own=node("div","",box,"pain-fit-own");
  own.hidden=true;
  const id="pain-fit-"+(card.dataset?.candidate||made.length);
  node("label",COPY.fitAsk,own).htmlFor=id;
  const t=node("textarea",undefined,own);
  t.id=id;
  t.maxLength=500;
  t.rows=2;
  node("p",COPY.fitHint,own,"small");
  const words=()=>own.hidden?"":t.value.trim().slice(0,500);
  const mark=()=>{if(!cta)return;if(words())cta.dataset.fit=FIT[2];else delete cta.dataset.fit;};
  const press=(b,open)=>{for(const x of row.children)x.setAttribute("aria-pressed",String(x===b));own.hidden=!open;if(open)t.focus();mark();};
  for(const [code,text,open] of [[FIT[0],COPY.fitYes,false],[FIT[1],COPY.fitNo,true]]){
   const b=node("button",text,row,"chip pain-chip");
   b.type="button";
   b.dataset.fit=code;
   b.setAttribute("aria-pressed","false");
   b.onclick=()=>press(b,open);
  }
  t.oninput=mark;
  if(cta)card.addEventListener("click",e=>{if(cta.contains(e.target))take(words())},true);
  made.push(box);
 }
 return made;
}

/**
 * The bridge, on the "one question" screen (the text held no case the tool could read): the chosen pain's second
 * question takes the heading, with a box and one button, and the three fixed actions move under "more options".
 * A person who comes with a thing they built and the question "who would want it" wrote no case, and the
 * three fixed actions are not about what they wrote. The second question is the way from that thing to one
 * person it reached. The line above it repeats the choice, so the screen says something about the person.
 * Left alone when the screen already offers the person a sentence of their own to go on from.
 * go(words) gets the answer; the caller runs it through the same engine as a first description.
 * The words are never measured or sent; the button carries data-bridge "go".
 */
export const BRIDGE=["go"];
export function renderPainBridge(p,id,go){
 const first=p.querySelector("section.clarify-options"),h=p.querySelector("h2");
 if(!first||!h||p.querySelector(".pain-bridge")||p.querySelector(".spoken-review,.resume-ai"))return null;
 h.textContent=bridgeFor(id);
 h.id="pain-bridge-q";
 const x=painFor(id);
 if(x&&x.ask){const echo=node("p",COPY.echo+": "+x.label,null,"pain-echo");echo.dataset.reward="echo";h.before(echo);}
 // the line that said what was missing: the question now says it
 for(let e=h.nextElementSibling;e&&e!==first;e=e.nextElementSibling)if(e.tagName==="P"&&!e.classList.contains("small"))e.hidden=true;
 p.querySelector(".pain-closing")?.remove();
 const box=node("section","",null,"next pain-bridge");
 first.before(box);
 const t=node("textarea",undefined,box);
 t.id="pain-bridge-text";
 t.setAttribute("aria-labelledby","pain-bridge-q");
 t.maxLength=600;
 t.rows=3;
 node("p",COPY.bridgeHint,box,"small");
 const b=node("button",COPY.bridgeGo,box,"primary");
 b.type="button";
 b.dataset.bridge=BRIDGE[0];
 b.disabled=true;
 const words=()=>t.value.trim().slice(0,600);
 t.oninput=()=>{b.disabled=wordsIn(words())<COPY.bridgeWords||words().length<12;};
 b.onclick=()=>go(words());
 // the fixed actions are still there, one tap away, under "more options"
 const rest=p.querySelector("details.optional-help .clarify-options");
 if(rest){
  rest.prepend(...first.children);first.hidden=true;
  // the exit that says "none of these" is about the actions, so it goes where they went
  const row=rest.closest("details").nextElementSibling,none=row&&row.classList.contains("row")?row.querySelector("button"):null;
  if(none)rest.append(none);
 }
 return box;
}

/**
 * On the directions screen: the person's own words and the direction made from them are what they get,
 * so they are marked as rewards for the friction measure. Marks only; nothing is sent.
 */
export function markPainRewards(p){
 p.querySelector(".atlas-source")?.setAttribute("data-reward","echo");
 p.querySelector(".atlas-direction .service-title")?.setAttribute("data-reward","made");
 p.querySelector(".atlas-loss")?.setAttribute("data-reward","made");
}

/**
 * The closing question on the directions screen, right above the button that picks a direction, so it is read
 * at the moment of choosing and not under the follow-up tools. before: that button's row; without it, at the end.
 * The answer stays in the page: not saved, not measured, not sent.
 */
export function renderPainClosing(p,before=null,id=""){
 if(p.querySelector(".pain-closing"))return null;
 const box=node("section","",null,"next pain-closing");
 if(before)before.before(box);else p.append(box);
 const h=node("h3",closingFor(id),box);
 h.id="pain-closing-q";
 const t=node("textarea",undefined,box);
 t.id="pain-closing-text";
 t.setAttribute("aria-labelledby","pain-closing-q");
 t.placeholder=COPY.closingHint;
 t.maxLength=600;
 t.rows=2;
 return box;
}
