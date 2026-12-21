// Pain entry (flag pain=1, off by default): the landing asks first what is stuck, in the words people use.
// People name what hurts before they name how they cope with it, so the first question is the pain.
// Each answer changes the first question to the case that answers it; it is still about what the person did.
// The answer does not change the engine, the directions or the path. It is kept for the measured pilot only.
// With the flag the page is also lean (body.pain-lean in style.css): the reading budget is in test/_friction.mjs.
// Without the flag app.js never calls this file, and the landing keeps its two routes.
// Buttons that count carry data-pain="<id>"; measure.js sends only ids from measure-codes.js.

export const painOn=(search=typeof location==="undefined"?"":location.search)=>new URLSearchParams(search).get("pain")==="1";

export const COPY={
 legend:"מה הכי תקוע לכם עכשיו?",
 existing:"יש לי כבר כיוון שאני רוצה לבדוק",
 echo:"בחרתם",
 // Replaces the long hint under the first question: what to write, and the one line of trust that pays for it.
 hint:"מקרה אחד, בכמה מילים. בלי שמות. התיאור נשאר בדפדפן.",
 // The example in the box answers the new questions (who, what you did, what it saved), not the old one.
 example:"למשל: מנהלת צוות ביקשה שאכין מדריך לעובדים חדשים, וזה חסך לה שעה ביום של שאלות.",
 // The closing question, asked right above the button that picks a direction.
 closing:"אם זה היה עובד מושלם, מה האדם שתפנו אליו היה מצפה מכם לעשות בשבילו?",
 closingHint:"משפט אחד, לא חובה. נשאר רק בדפדפן הזה ולא נשלח.",
};

// The five answers are the words customers opened with in recorded first calls (16.11 to 17.12),
// in the order they came up most: clients, the product, the niche, the price, what is special.
// Each answer changes the first question (ask): it asks for the case that answers that pain, and is still
// a question about something the person already did. The engine and the road after it are unchanged.
// Lean (21.12): the long bridge paragraph and the "is it worth anything" line were read in a row with nothing
// to get; the pain now shows only in the question itself and in one line that echoes the choice.
export const PAINS=[
 {id:"clients",label:"אין לי מספיק לקוחות",ask:"מי כבר ביקש מכם עזרה, ובמה?"},
 {id:"offer",label:"לא ברור לי מה בדיוק אני מוכר",ask:"מה עשיתם פעם בשביל מישהו, שהוא היה מוכן לשלם עליו?"},
 {id:"niche",label:"לא מצאתי את הנישה שלי",ask:"מי האדם האחרון שעזרתם לו, ובאיזה מצב הוא היה?"},
 {id:"price",label:"אני לא בטוח כמה לבקש",ask:"מה מישהו קיבל מכם בפעם האחרונה, ומה זה חסך לו?",closing:"אם זה היה עובד מושלם, על מה האדם שתפנו אליו היה מוכן לשלם?"},
 {id:"special",label:"קשה לי להסביר מה מיוחד בי",ask:"מתי מישהו שאל אתכם «איך עשית את זה?», ועל מה?"},
 {id:"other",label:"משהו אחר, או שאני לא בטוח",ask:""},
];
export const painFor=id=>PAINS.find(x=>x.id===id)||null;
export const askFor=id=>painFor(id)?.ask||"";
export const closingFor=id=>painFor(id)?.closing||COPY.closing;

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
  b.onclick=()=>h.pick(x.id);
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
 if(box)box.placeholder=COPY.example;
 return echo;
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
