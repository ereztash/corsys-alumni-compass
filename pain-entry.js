// Pain entry (flag pain=1, off by default): the landing asks first what is stuck, in the words people use.
// People name what hurts before they name how they cope with it, so the first question is the pain.
// Each answer gives one sentence that ties it to the next question, which is unchanged: what you already did.
// The answer does not change the engine, the directions or the path. It is kept for the measured pilot only.
// Without the flag app.js never calls this file, and the landing keeps its two routes.
// Buttons that count carry data-pain="<id>"; measure.js sends only ids from measure-codes.js.

export const painOn=(search=typeof location==="undefined"?"":location.search)=>new URLSearchParams(search).get("pain")==="1";

export const COPY={
 legend:"מה הכי תקוע לכם עכשיו?",
 lead:"בחרו את מה שהכי קרוב. אין תשובה לא נכונה.",
 existing:"יש לי כבר כיוון שאני רוצה לבדוק",
 bridgeKicker:"מה שבחרתם",
 // The doubt people raised right after naming the pain, in their own words: is this worth anything at all?
 // The answer is a real case, not reassurance, so the line points to what someone already needed from you.
 worth:"זה בכלל שווה משהו? לפני שבודקים אם זה מיוחד, נבדוק מה מישהו כבר היה צריך מכם.",
 // The closing question, asked at the end of the directions: what would the person expect if it worked perfectly.
 closing:"אם זה היה עובד מושלם, מה האדם שתפנו אליו היה מצפה מכם לעשות בשבילו?",
 closingLead:"משפט אחד מספיק. הוא נשאר רק בדפדפן הזה ולא נשלח לשום מקום.",
 closingLabel:"מה הוא היה מצפה מכם (לא חובה)",
};

// The five answers are the words customers opened with in recorded first calls (16.11 to 17.12),
// in the order they came up most: clients, the product, the niche, the price, what is special.
// Each bridge says why the next question is about what the person already did, without promising the answer.
export const PAINS=[
 {id:"clients",label:"אין לי מספיק לקוחות",bridge:"לפני שמחפשים לקוחות, כדאי לדעת מה להציע להם. נתחיל ממה שכבר עשיתם בשביל מישהו, כי משם יוצא גם למי לפנות."},
 {id:"offer",label:"לא ברור לי מה בדיוק אני מוכר",bridge:"מה שאפשר למכור מתחיל במה שכבר עשיתם בפועל. נתחיל ממקרה אחד כזה, ונגזור ממנו הצעה אחת."},
 {id:"niche",label:"לא מצאתי את הנישה שלי",bridge:"נישה מתחילה במי שכבר נעזר בכם. ספרו על פעם אחת שעשיתם משהו בשביל מישהו, ונבדוק ממנה למי זה מתאים."},
 {id:"price",label:"אני לא בטוח כמה לבקש",bridge:"מחיר נשען על מה שהלקוח מקבל. קודם נגדיר את זה מתוך מה שכבר עשיתם, ונגיע למחיר אחרי שמישהו יספר שהוא צריך את זה."},
 {id:"special",label:"קשה לי להסביר מה מיוחד בי",bridge:"מה שמיוחד בכם נראה במקרים שכבר עשיתם, יותר מאשר בתיאור כללי. נתחיל ממקרה אחד."},
 {id:"other",label:"משהו אחר, או שאני לא בטוח",bridge:""},
];
export const painFor=id=>PAINS.find(x=>x.id===id)||null;
export const bridgeFor=id=>painFor(id)?.bridge||"";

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
 node("p",COPY.lead,gate,"small");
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

/** One line above the first question: the chosen pain and why the question is about what was already done. */
export function renderPainBridge(p,id){
 const x=painFor(id);
 if(!x||!x.bridge)return null;
 const box=document.createElement("div");
 box.className="pain-bridge";
 box.dataset.painChosen=x.id;
 node("p",COPY.bridgeKicker+": "+x.label,box,"small pain-chosen");
 node("p",COPY.worth,box,"pain-worth");
 node("p",x.bridge,box,"pain-bridge-text");
 const kicker=p.querySelector(".kicker");
 if(kicker)kicker.after(box);else p.prepend(box);
 return box;
}

/**
 * The closing question on the directions screen, right above the button that picks a direction, so it is read
 * at the moment of choosing and not under the follow-up tools. before: that button's row; without it, at the end.
 * The answer stays in the page: not saved, not measured, not sent.
 */
export function renderPainClosing(p,before=null){
 if(p.querySelector(".pain-closing"))return null;
 const box=node("section","",null,"next pain-closing");
 if(before)before.before(box);else p.append(box);
 node("h3",COPY.closing,box);
 node("p",COPY.closingLead,box,"small");
 const label=node("label",COPY.closingLabel,box);
 label.htmlFor="pain-closing-text";
 const t=node("textarea",undefined,box);
 t.id="pain-closing-text";
 t.maxLength=600;
 t.rows=2;
 return box;
}
