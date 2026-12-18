// The screen part of demand experiment 01. The page loads this file only when the address carries evidence=1.
// It keeps three things apart: what the graduate wrote they can do, a dated public record that a task exists
// in an organisation, and the still open question whether that organisation buys from outside.
// Everything is drawn with createElement and textContent, so a value from the snapshot can never become markup.
// The day is always the page's own clock: a snapshot has no way to switch off the expiry of what it holds.
import raw from "./demand-snapshot.js";
import {readSnapshot,decide,attached,heldBack,questionOnly,safeLink,PASS,FAIL,UNKNOWN,REMEDIABLE} from "./demand-evidence.js";
import {localDate} from "./demand-sources.js";

const snapshot=readSnapshot(raw);
// What the user said about the evidence (not for me, another task) is kept for this visit only, and only for the
// direction it was said about: once the description changes, an answer given for the old one is dropped.
const memory={direction:"",rejected:new Set(),confirmed:{}};
const recall=direction=>{if(memory.direction!==direction){memory.direction=direction;memory.rejected=new Set();memory.confirmed={};}return memory;};
let last=null;
/** The decision behind what was drawn last: {screen, trace}. Read by the local batch run, never shown. */
export const lastDecision=()=>last;

const make=(host,tag,css="",text)=>{const e=host.appendChild(document.createElement(tag));if(css)e.className=css;if(text!==undefined)e.textContent=text;return e;};
const v=value=>({value});
// A sentence from fixed words and values. Each value sits in its own <bdi>, so a name in another script keeps the punctuation in place.
const say=(host,css,...parts)=>{const p=make(host,"p",css);for(const x of parts){if(typeof x==="string")p.append(x);else make(p,"bdi","",String(x.value??""));}return p;};
const press=(host,label,run,css="secondary")=>Object.assign(make(host,"button",css,label),{type:"button",onclick:run});
const day=d=>d.slice(8)+"."+d.slice(5,7)+"."+d.slice(0,4);
const decideNow=(profile,m)=>decide(snapshot,profile,{day:localDate(new Date()),confirmed:m.confirmed,rejected:[...m.rejected]});

const SOURCE={job:"מודעת דרושים",public_award:"פרסום על זכייה או התקשרות ציבורית",index:"אינדקס ציבורי",website:"אתר הארגון",primary_rfp:"מסמך מכרז"};
const STATUS={[PASS]:"מתקיים",[FAIL]:"לא מתקיים",[UNKNOWN]:"עוד לא ידוע",[REMEDIABLE]:"אפשר להשלים"};
const CONDITIONS=[["task","המשימה מתאימה למה שתיארתם"],["experience","ניסיון בתחום"],["ability","יכולת שנוסתה"],["access","דרך להגיע לארגון"],
 ["evidence","ראיה שמותר להציג כראיה"],["purchase","הארגון קונה מספק חיצוני"],["disqualifiers","תנאי הסף של המשימה"]];
// A job post, an award or a web page show that a task exists. None of them shows a purchase from outside.
const OPEN={job:"מה עדיין השערה: שהארגון יקנה שירות מבחוץ. מודעת דרושים מראה שהוא מוציא שכר על המשימה.",
 public_award:"מה עדיין השערה: שהארגון יקנה שירות נוסף מבחוץ. הפרסום מראה שהמשימה קיימת אצלו.",
 other:"מה עדיין השערה: שהארגון יקנה את זה מספק חיצוני. המקור מראה שהמשימה קיימת אצלו."};
const SYNTHETIC="נתוני בדיקה סינתטיים. הארגונים והמקורות כאן מומצאים.";
// Three steps only, and the screen always says which one this is: discovery, an approach to check a need, an offer.
const levelText=d=>d.level==="outreach"?"השלב: פנייה כדי לבדוק צורך. עוד לא הצעה ועוד לא מחיר."
 :d.conditions.ability===REMEDIABLE?"השלב: גילוי. התוצר עוד לא נוסה, ולכן קודם בודקים יכולת ורק אחר כך פונים."
 :"השלב: גילוי. שואלים ולומדים, עוד לא פונים בהצעה.";

// One record: what was seen, where and when, the address when it is safe, and the other way to read the same fact.
function factBlock(host,f,{lead="מה נצפה: ",bare="",tag=false,other=true}={}){
 const box=make(host,"div","sig-fact"),kind=SOURCE[f.source_type]||"מקור";box.dataset.evidenceId=f.evidence_id||"";
 if(f.observed_fact){const p=say(box,"sig-seen",lead,v(f.observed_fact));if(tag)make(p,"span","sig-tag","רשומה שעוד לא אומתה");}
 else if(bare)make(box,"p","sig-seen",bare);
 make(box,"p","sig-when",kind+". "+(f.published_at?"פורסם ב-"+day(f.published_at)+".":"תאריך הפרסום לא ידוע.")+(f.checked_at?" נבדק ב-"+day(f.checked_at)+".":""));
 const href=f.source_url?safeLink(f.source_url):null;
 if(href){const a=make(box,"a","sig-source","המקור ↗");a.href=href;a.target="_blank";a.rel="noopener noreferrer";a.referrerPolicy="no-referrer";a.setAttribute("aria-label","המקור ↗, "+kind+", נפתח בלשונית חדשה");}
 if(other&&f.alternative_explanation)say(box,"sig-other","הסבר אחר לאותה עובדה: ",v(f.alternative_explanation));
 return box;
}
function canLine(host,profile,ability){
 const can=String(profile.can||"").trim();if(!can)return;
 if(ability===PASS)say(host,"sig-can","לפי מה שכתבתם, אתם יכולים: «",v(can),"», וכבר הפקתם תוצר דומה.");
 else if(ability===REMEDIABLE)say(host,"sig-can","לפי מה שכתבתם, הכיוון שלכם: «",v(can),"». תוצר דומה עוד לא הופק, ולכן קודם בודקים יכולת.");
 else say(host,"sig-can","לפי מה שכתבתם, אתם יכולים: «",v(can),"».");
}
const cardOf=(host,d)=>{const card=make(host,"article","sig-card");Object.assign(card.dataset,{direction:d.id,use:d.use,level:d.level});return card;};
const countLine=(host,d,about)=>make(host,"p","sig-count","רשומות על "+about+": "+d.facts.length+". מקורות בלתי תלויים: "+d.sources+"."+(d.sources<d.facts.length?" רשומות מאותו מקור נספרות כמקור אחד.":""));

// An organisation that may be shown by name: who, why, the record, what is still a guess, one question, the step.
function namedCard(host,d,ctx){
 const step=ctx.screen==="step",approach=d.level==="outreach",guess=d.use==="SHOW_AS_HYPOTHESIS",[first,...rest]=d.facts,card=cardOf(host,d);
 make(card,"p","sig-kind",guess?"השערה שעוד לא אומתה":"ראיה חיצונית שנבדקה").dataset.kind=guess?"assumed":"source";
 if(ctx.lead&&!step)canLine(card,ctx.profile,d.conditions.ability);
 const title=make(card,step?"h4":"h3","sig-who");
 title.append(step?"הראיה החיצונית על ":approach?"למי כדאי לפנות: ":"מול מי אפשר לברר: ");make(title,"bdi","",d.label);
 if(!step)make(card,"p","sig-why-line",guess?"למה: יש רשומה על משימה כזאת אצלם. היא עוד לא אומתה, ולכן זו השערה.":"למה: יש מקור ציבורי שנבדק ומראה שהמשימה הזאת קיימת אצלם.");
 factBlock(card,first,{other:!step});
 if(rest.length){
  countLine(card,d,"הארגון הזה");
  const more=make(card,"details","sig-more");make(more,"summary","","הרשומות הנוספות");
  for(const f of rest)factBlock(more,f,{tag:f.use==="SHOW_AS_HYPOTHESIS"&&!guess});
 }
 const open=OPEN[first.source_type]||OPEN.other;
 if(!step)make(card,"p","sig-open",open);
 if(d.question)say(card,"sig-ask","שאלה אחת לבירור: ",v(d.question));
 make(card,"p","sig-level",levelText(d));
 if(approach&&d.checks.length)make(card,"p","sig-before","לפני פנייה ודאו: "+d.checks.join("; ")+".");
 if(step){
  const box=make(card,"details","sig-more");make(box,"summary","","מה עדיין השערה");make(box,"p","sig-open",open);
  if(first.alternative_explanation)say(box,"sig-other","הסבר אחר לאותה עובדה: ",v(first.alternative_explanation));
 }else{
  const row=make(card,"div","sig-actions");
  press(row,"לבחור בארגון הזה",()=>ctx.onUse(d),"secondary sig-use").setAttribute("aria-label","לבחור בארגון הזה: "+d.label);
  press(row,"לא מתאים לי",()=>ctx.onReject(d),"secondary sig-reject").setAttribute("aria-label","לא מתאים לי: "+d.label);
 }
 return card;
}
// A record that allows a question only: the question and its date. The organisation, the fact and the address stay out.
function questionCard(host,d,ctx){
 const step=ctx.screen==="step",card=cardOf(host,d);
 make(card,"p","sig-kind","שאלת בירור מתוך ראיה חיצונית").dataset.kind="derived";
 if(ctx.lead&&!step)canLine(card,ctx.profile,d.conditions.ability);
 make(card,step?"h4":"h3","sig-who","שאלה אחת לבירור");
 say(card,"sig-ask",v(d.question));
 for(const f of d.facts)factBlock(card,f);
 if(d.facts.length>1)countLine(card,d,"המשימה הזאת");
 make(card,"p","sig-open","הרשומה מאפשרת שאלת בירור בלבד. שם הארגון והעובדה עצמה לא מוצגים.");
 make(card,"p","sig-level","השלב: גילוי. שאלו אותה בשיחת הבירור הראשונה, לפני כל הצעה.");
 if(!step)press(make(card,"div","sig-actions"),"לא מתאים לי",()=>ctx.onReject(d),"secondary sig-reject").setAttribute("aria-label","לא מתאים לי: שאלת הבירור");
 return card;
}
// One shared word is too little to attach evidence to a person. The graduate says whether this is their task.
function confirmCard(host,ask,answer){
 const card=make(host,"article","sig-card");card.dataset.confirm=ask.opportunity_id;
 make(card,"p","sig-kind","שאלה לפני שמציגים ראיה").dataset.kind="derived";
 make(card,"h3","sig-who","האם זו המשימה שאתם מתארים?");
 say(card,"","יש ראיות חיצוניות על המשימה «",v(ask.text),"». כדי לדעת אם הן נוגעות לכם צריך תשובה אחת.");
 const row=make(card,"div","sig-actions");
 press(row,"כן, זו המשימה",()=>answer(true),"secondary sig-yes");press(row,"זו משימה אחרת",()=>answer(false),"secondary sig-no");
 return card;
}
// What was held back and why. A record against an organisation is shown as openly as a record in its favour.
function heldBlock(host,b){
 const box=make(host,"div","sig-stop");box.dataset.blocked=b.id;box.dataset.reason=b.reason;
 if(b.reason==="disqualified"){
  say(box,"sig-stop-title","המשימה «",v(b.title),"» נעצרה בגלל מה שכתבתם.");
  make(box,"p","","התנאי שלא מתקיים לפי מה שכתבתם: "+b.hits.join("; ")+". אם זה לא מדויק, תקנו את התיאור והתנאי ייבדק שוב.");
  return box;
 }
 const who=b.named&&b.label?v(b.label):"ארגון ששמו לא מוצג";
 say(box,"sig-stop-title",who,b.reason==="contradiction"?": יש רשומות שסותרות זו את זו. צריך בירור לפני כל פנייה.":": יש רשומה שמונעת המלצה. לא פונים עד שהיא תתברר.");
 for(const f of b.facts){const against=f.use==="DO_NOT_RECOMMEND";factBlock(box,f,{lead:against?"רשומה נגד: ":"רשומה בעד: ",bare:against?"רשומה נגד. הפרטים שלה לא מוצגים.":"רשומה בעד, שמאפשרת שאלת בירור בלבד."});}
 return box;
}
function whyBox(host,d){
 const box=make(host,"details","sig-why");make(box,"summary","","איך הוכרע");
 const list=make(box,"ul","sig-checks");
 for(const [key,label] of CONDITIONS)make(list,"li","",label+": "+(STATUS[d.conditions[key]]||STATUS[UNKNOWN])+".");
 if(d.level!=="outreach"&&d.checks.length)make(box,"p","sig-before","לפני פנייה ודאו: "+d.checks.join("; ")+".");
 return box;
}
function zeroNote(host,decision,{own,again,reask}){
 const reason=decision.zero.reason,until=decision.trace.as_of?" שנבדקו עד "+day(decision.trace.as_of):"";
 if(reason==="user_rejected"){press(make(host,"p","sig-note","דחיתם את מה שהוצג כאן מהראיות החיצוניות. "),"להציג שוב",again,"secondary sig-back");return;}
 if(reason==="user_declined"){press(make(host,"p","sig-note","אמרתם שהמשימה שבראיות החיצוניות היא משימה אחרת, ולכן הן לא מוצגות. "),"לחזור לשאלה",reask,"secondary sig-back");return;}
 make(host,"p","sig-note",reason==="evidence_inactive"
  ?"יש ראיות חיצוניות על משימה כזאת, והן עוד בבדיקה או שתוקפן עבר. עד שייבדקו הן לא מוצגות כאן. ביקוש יכול להתקיים גם בלי ראיה כזאת."
  :"בראיות החיצוניות"+until+" עוד לא מופיעה משימה כמו שתיארתם. ביקוש יכול להתקיים גם בלי ראיה כזאת.");
 if(!own)make(host,"p","sig-note","אפשר להמשיך בלי ראיה חיצונית: כתבו אדם או סוג עסק שאתם מכירים.");
}
const panelIn=(slot,decision)=>{
 const panel=make(slot,"section","sig-panel");panel.setAttribute("aria-label","ראיה חיצונית");
 if(decision.trace.synthetic)make(panel,"p","sig-synthetic",SYNTHETIC);
 return panel;
};

/** The buyer screen: at most one leading direction, a way to choose it, to reject it, and to keep one's own choice. */
export function renderEvidence(slot,{profile,onUse}){
 let stop=null;
 const draw=byUser=>{
  if(!slot.isConnected)return;
  if(stop){stop();stop=null;}
  slot.replaceChildren();delete slot.dataset.evidence;
  const m=recall(profile.direction),decision=decideNow(profile,m);
  last={screen:"buyer",trace:decision.trace};
  // With no snapshot the screen stays exactly as it is without the flag.
  if(decision.zero?.reason==="no_snapshot"){slot.dataset.ready="1";return;}
  const outside=decision.directions.filter(d=>d.kind==="external"),own=decision.directions.find(d=>d.kind==="own"),blocked=decision.blocked;
  const ask=decision.question?.kind==="confirm_task"?decision.question:null;
  const again=()=>{m.rejected=new Set();draw(true);},reask=()=>{for(const k of Object.keys(m.confirmed))if(m.confirmed[k]===false)delete m.confirmed[k];draw(true);};
  const ctx={screen:"buyer",profile,onUse:d=>onUse(d.label),onReject:d=>{m.rejected.add(d.id);draw(true);}};
  const card=(host,d,lead)=>(d.named?namedCard:questionCard)(host,d,{...ctx,lead});
  const panel=panelIn(slot,decision);
  let kind="zero",showsName=false;
  if(own&&(outside.length||ask||blocked.length)){
   // What the graduate wrote about people who asked or paid leads. Anything from outside waits, closed, below it.
   kind="own";
   make(panel,"p","sig-own",own.level==="offer"?"כתבתם שכבר שילמו לכם. זה חזק יותר מכל ראיה חיצונית, ולכן מתחילים משם.":"כתבתם שכבר מבקשים מכם את זה. זה חזק יותר מכל ראיה חיצונית, ולכן מתחילים משם.");
   if(own.level==="offer")make(panel,"p","sig-own","הצעה מתאימה רק מול מי שכבר שילם. מול כל ארגון אחר זה עדיין בירור.");
   if(outside.length||ask){
    const box=make(panel,"details","sig-others");make(box,"summary","",outside.length?"ראיות חיצוניות על משימה כזאת ("+outside.length+")":"ראיות חיצוניות: שאלה אחת לפני שמציגים");
    outside.forEach((d,i)=>card(box,d,i===0));
    if(outside.length)whyBox(box,outside[0]);else confirmCard(box,ask,yes=>{m.confirmed[ask.opportunity_id]=yes;draw(true);});
   }
  }else if(outside.length){
   kind=outside[0].named?"lead":"question";showsName=outside[0].named;
   card(panel,outside[0],true);
   if(outside.length>1){const more=make(panel,"details","sig-others");make(more,"summary","","כיוונים נוספים ("+(outside.length-1)+")");for(const d of outside.slice(1))card(more,d,false);}
   whyBox(panel,outside[0]);
  }else if(ask){kind="confirm";confirmCard(panel,ask,yes=>{m.confirmed[ask.opportunity_id]=yes;draw(true);});}
  else if(blocked.length)kind="held";
  else zeroNote(panel,decision,{own:!!own,again,reask});
  if(blocked.length){
   if(kind==="held"){
    make(panel,"h3","sig-who","מה נעצר ולמה");heldBlock(panel,blocked[0]);
    if(blocked.length>1){const more=make(panel,"details","sig-held");make(more,"summary","","עוד שנעצרו ("+(blocked.length-1)+")");for(const b of blocked.slice(1))heldBlock(more,b);}
   }else{const box=make(panel,"details","sig-held");make(box,"summary","","מה נעצר ולמה ("+blocked.length+")");for(const b of blocked)heldBlock(box,b);}
  }
  if(m.rejected.size&&decision.zero?.reason!=="user_rejected")
   press(make(panel,"p","sig-undo",m.rejected.size===1?"דחיתם כיוון אחד מהראיות החיצוניות. ":"דחיתם "+m.rejected.size+" כיוונים מהראיות החיצוניות. "),"להחזיר",again,"secondary sig-back");
  // The field stays the user's: the panel only says whether what is typed there is the organisation the evidence is about.
  const field=slot.parentElement?.querySelector("#j-buyer"),chosen=make(panel,"div","sig-chosen");chosen.setAttribute("role","status");
  if(field){
   let shown="";
   const tell=()=>{
    const typed=field.value.trim(),stopped=typed?heldBack(decision,typed):null,mine=typed&&!stopped?attached(decision,typed):null;
    const now=stopped?"stop:"+stopped.id:mine?"mine:"+mine.id:typed&&showsName?"other":"";
    if(now===shown)return;
    shown=now;chosen.replaceChildren();
    if(stopped)say(chosen,"",v(stopped.label),stopped.reason==="contradiction"?": יש רשומות שסותרות זו את זו על הארגון הזה. כדאי לברר לפני פנייה.":": יש רשומה שמונעת המלצה על הארגון הזה. כדאי לברר לפני פנייה.");
    else if(mine)say(chosen,"","נבחר: ",v(mine.label),". הראיה שמוצגת כאן שייכת לארגון הזה. אפשר לשנות בשדה.");
    else if(now)make(chosen,"p","","הראיה שמוצגת כאן שייכת רק לארגון שהיא נקראת על שמו. על מה שכתבתם בשדה היא לא מלמדת דבר. הבחירה שלכם נשמרת.");
   };
   field.addEventListener("input",tell);stop=()=>field.removeEventListener("input",tell);tell();
  }
  panel.dataset.evidence=slot.dataset.evidence=kind;
  if(byUser){panel.tabIndex=-1;panel.focus();}
  slot.dataset.ready="1";
 };
 draw(false);
}

/** The action screen: only what belongs to the buyer that was chosen. Evidence about another organisation is never attached to them. */
export function renderEvidenceStep(slot,{profile}){
 if(!slot.isConnected)return;
 slot.replaceChildren();delete slot.dataset.evidence;
 const decision=decideNow(profile,recall(profile.direction)),buyer=String(profile.buyer||"");
 last={screen:"step",trace:decision.trace};
 const stopped=heldBack(decision,buyer),mine=stopped?null:attached(decision,buyer),ask=stopped||mine?null:questionOnly(decision);
 if(stopped||mine||ask){
  const panel=panelIn(slot,decision),ctx={screen:"step",profile,lead:true};
  if(stopped)heldBlock(panel,stopped);else if(mine)namedCard(panel,mine,ctx);else questionCard(panel,ask,ctx);
  panel.dataset.evidence=slot.dataset.evidence=stopped?"held":mine?"lead":"question";
 }
 slot.dataset.ready="1";
}
