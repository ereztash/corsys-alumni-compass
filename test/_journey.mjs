// The user journey as data: each journey opens one address and walks through named states using
// the same visible labels and field ids as value-first-browser, so the geometry gate sees every
// screen a participant can reach, not only the landing page.
import {setTimeout as delay} from "node:timers/promises";

export const REPORTED="אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים.";

export function actions(b){
 const ok=async(expr,what)=>{if(!await b.evaluate(expr))throw Error("journey step failed: "+what);await b.settle()};
 return {
  click:label=>ok(`(()=>{const x=[...document.querySelectorAll("button")].find(e=>e.textContent.trim()===${JSON.stringify(label)}&&e.getClientRects().length);if(!x||x.disabled)return false;x.click();return true})()`,"click "+label),
  press:sel=>ok(`(()=>{const x=document.querySelector(${JSON.stringify(sel)});if(!x)return false;x.click();return true})()`,"press "+sel),
  fill:(id,value)=>ok(`(()=>{const e=document.getElementById(${JSON.stringify(id)});if(!e)return false;e.value=${JSON.stringify(value)};e.dispatchEvent(new Event("input",{bubbles:true}));return true})()`,"fill "+id),
  open:sel=>ok(`(()=>{const d=document.querySelector(${JSON.stringify(sel)});if(!d)return false;d.open=true;return true})()`,"open "+sel),
  openSummary:text=>ok(`(()=>{const d=[...document.querySelectorAll("details")].find(e=>e.querySelector("summary")?.textContent.trim()===${JSON.stringify(text)});if(!d)return false;d.open=true;return true})()`,"open "+text),
 };
}

// state: the name a failure is reported under. act: what turns the previous state into this one.
export const JOURNEYS=[
 {name:"default",query:"",steps:[
  {state:"landing",act:async()=>{}},
  {state:"input",act:a=>a.press("#route-discover")},
  {state:"example-discovery",act:a=>a.click("לנסות עם דוגמה")},
  {state:"offer",act:a=>a.click("זה מתאים לי, לבדוק הצעה")},
  {state:"support",act:a=>a.click("זה כיוון שאני רוצה לבדוק")},
  {state:"access",act:a=>a.click("כן, יש לי ניסיון רלוונטי שאוכל לספר עליו")},
  {state:"demand",act:a=>a.click("אני מכיר/ה אדם מהקהל שיכול לדבר איתי")},
  {state:"ready",act:a=>a.click("עדיין אין לי עדות שהבעיה קיימת אצל קונה")},
 ]},
 {name:"ux-existing",query:"ux=1",steps:[
  {state:"ux-landing",act:async()=>{}},
  {state:"ux-existing-empty",act:a=>a.press("#route-existing")},
  {state:"ux-existing-decision",act:async a=>{await a.fill("j-deliverable","מדריך קליטה לנציגים");await a.fill("ux-existing-evidence","הכנתי מדריך לעובדים חדשים");await a.click("לסכם מה ידוע על הכיוון")}},
  {state:"ux-existing-check",act:a=>a.press("input[name=ux-decision][value=check]")},
  {state:"ux-existing-improve",act:async a=>{await a.click("להשלים מה הכיוון עשוי לשפר");await a.fill("j-pain","לקצר את הזמן הנדרש לקליטה");await a.fill("j-buyer","מנהלי צוותי שירות")}},
  {state:"ux-existing-hold",act:async a=>{await a.click("לסכם מה ידוע על הכיוון");await a.press("input[name=ux-decision][value=hold]")}},
 ]},
 {name:"ux-return",query:"ux=1&case=tool-return",steps:[
  {state:"ux-return-tool-open",act:async a=>{await a.press("#route-existing");await a.fill("j-deliverable","מדריך קליטה");await a.click("לסכם מה ידוע על הכיוון");await a.open(".ux-return-tool[data-tool=proof]")}},
 ]},
 {name:"ux-discover",query:"ux=1&case=discover",steps:[
  {state:"ux-discover-input",act:a=>a.press("#route-discover")},
  {state:"ux-discover-tools-open",act:a=>a.openSummary("כלים נוספים לגילוי ניסיון")},
  {state:"ux-discovery",act:async a=>{await a.fill("input",REPORTED);await a.click("לגלות כיוונים מהניסיון שלי")}},
  {state:"ux-decision",act:a=>a.click("לסכם את הכיוון")},
  {state:"ux-completed",act:async a=>{await a.press("input[name=ux-decision][value=stop]");await a.click("לסיים עם ההכרעה")}},
  {state:"ux-completed-recap-open",act:a=>a.open(".ux-completed-recap")},
 ]},
 {name:"ux-model",query:"ux=1&model=1",steps:[
  {state:"ux-model-landing",act:async()=>{}},
  {state:"ux-model-privacy",act:async a=>{await a.press("#route-discover");await a.fill("input",REPORTED);await a.click("לנתח עם Claude")}},
  {state:"ux-model-local",act:a=>a.click("להמשיך מקומית בלי שליחה")},
 ]},
];

// WCAG 1.4.12 text spacing, applied through the CSSOM so the page CSP still holds.
export const TEXT_SPACING=`(()=>{const s=new CSSStyleSheet();s.replaceSync("*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-block-end:2em!important}");document.adoptedStyleSheets=[...document.adoptedStyleSheets,s];return getComputedStyle(document.body).letterSpacing})()`;
