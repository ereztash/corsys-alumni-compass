// Walks the new path in a real browser, the way a person would: by the words on the buttons and the labels of the fields.
// The page is the repository with the proposed app.js (see _proposal.mjs), unless a test asks for the approved one.
import assert from "node:assert/strict";
import {after} from "node:test";
import {openBrowser,chrome} from "./_browser.mjs";
import {proposed,baseline} from "./_proposal.mjs";

export const skip=!chrome?"Chrome unavailable":false;
export const OLDER="ux=1&profile=1&intervention=1&assets=1&outcome=1&compare=1&demand=1";
export const P02="אני מנהלת משאבי אנוש בחברה של 80 עובדים. בניתי תהליך קליטה לעובדים חדשים עם רשימת משימות ושיחת סוף שבוע ראשון, ומאז פחות עובדים עוזבים בחודש הראשון. הייתי רוצה להגיע ל-3,000 שקל בחודש, ויש לי 5 שעות בשבוע.";
export const HARD="מה היה קשה לפני כן? (אפשר גם אחר כך)";
export const BEFORE="כל מנהל קלט אחרת ועובדים עזבו";
export const NOT_YET="עדיין אין לי עדות שהבעיה קיימת אצל קונה";

// One browser at a time for the whole process, closed after its last test. Asking for the other version of app.js closes the open one.
// Every walker starts from an empty profile and an empty list of errors. A browser for each test, or for each file, slowed the suite and
// used so much memory that older tests failed beside it.
let running=null;
const browser=async approved=>{
 if(running?.approved!==approved){if(running)await (await running.started).close();running={approved,started:openBrowser(approved?baseline:proposed)};}
 return running.started;
};
after(async()=>{if(running)await (await running.started).close();});

export async function walker(query,{size={width:390,height:820,mobile:true},approved=false}={}){
 const b=await browser(approved),ev=s=>b.evaluate(s);
 await b.send("Storage.clearDataForOrigin",{origin:new URL(b.base).origin,storageTypes:"all"});b.consoleErrors.length=0;
 // On a busy machine the harness can stop waiting while the page before this one is still there, and the first click would go to it.
 const open=async(q,at=size)=>{await ev("window.__before=1").catch(()=>{});await b.open(q,at);
  const here='!window.__before&&document.readyState==="complete"&&!!document.querySelector("#intro")';
  for(let i=0;i<300&&!await ev(here).catch(()=>false);i++)await new Promise(r=>setTimeout(r,50));
  await ev(`(()=>{
  window.__blobs=[];const make=URL.createObjectURL;URL.createObjectURL=x=>{x.text().then(t=>window.__blobs.push(t));return make.call(URL,x)};
  HTMLAnchorElement.prototype.click=function(){window.__name=this.download};
  window.__net=[];const real=window.fetch;window.fetch=(...a)=>{window.__net.push(String(a[0]?.url||a[0]));return real(...a)};
 })()`);};
 const act=async(what,js)=>{assert.ok(await ev(js),"not on screen: "+what);await b.settle();};
 const click=l=>act(l,`(()=>{const x=[...document.querySelectorAll("button")].find(e=>e.textContent.trim().startsWith(${JSON.stringify(l)})&&e.checkVisibility()&&!e.disabled);x?.click();return !!x})()`);
 const sees=l=>ev(`[...document.querySelectorAll("button")].some(e=>e.textContent.trim().startsWith(${JSON.stringify(l)})&&e.checkVisibility()&&!e.disabled)`);
 const press=sel=>act(sel,`(()=>{const x=document.querySelector(${JSON.stringify(sel)});x?.click();return !!x})()`);
 const type=`(e,v)=>{for(let d=e.closest("details");d;d=d.parentElement.closest("details"))d.open=true;e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))}`;
 const fill=(sel,v)=>act(sel,`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(e)(${type})(e,${JSON.stringify(v)});return !!e})()`);
 const label=(l,v)=>act(l,`(()=>{const L=[...document.querySelectorAll("#panel label")].find(x=>x.textContent.trim()===${JSON.stringify(l)}&&x.htmlFor),e=L&&document.getElementById(L.htmlFor);if(e)(${type})(e,${JSON.stringify(v)});return !!e})()`);
 const value=l=>ev(`(()=>{const L=[...document.querySelectorAll("#panel label")].find(x=>x.textContent.trim()===${JSON.stringify(l)}&&x.htmlFor);return L?document.getElementById(L.htmlFor).value:null})()`);
 const view=()=>ev('document.querySelector("#panel").dataset.designView||""');
 const text=sel=>ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].filter(e=>e.checkVisibility()).map(e=>e.innerText.trim()).join("\\n")`);
 const start=async raw=>{await press("#route-discover");await fill("#input",raw);await click("לגלות כיוונים מהניסיון שלי");};
 const overflow=()=>ev('document.documentElement.scrollWidth-document.documentElement.clientWidth');
 const net=()=>ev("window.__net.filter(u=>u.includes('/api/')).length");
 await open(query);
 return {b,ev,act,open,click,sees,press,fill,label,value,view,text,start,overflow,net};
}
// text -> own words -> calculation -> decision, with the sentence about what was hard
export async function toDecision(w,{text=P02,hard=BEFORE,way="",hours="",goal,open}={}){
 if(open!==undefined)await w.open(open);
 await w.start(text);if(hard)await w.label(HARD,hard);await w.click("לראות מה צריך כדי להרוויח מזה");
 if(goal)await w.label("סכום רצוי לחודש, ₪",goal);
 if(way){await w.press(`input[name=early-way][value=${way}]`);if(hours)await w.label("כמה שעות עבודה לוקח לקוח אחד?",hours);}
 await w.click("להמשיך");assert.equal(await w.view(),"decision");
}
// decision -> the practical step, answering whatever is asked on the way; returns the screens that came up
export async function toReady(w,{go="לבדוק אם מישהו צריך את זה",buyer="מנהלת של רשת חנויות קטנה",access="אני מכיר/ה אדם מהקהל שיכול לדבר איתי",demand=NOT_YET,support="אני רוצה קודם להבין מה הלקוח צריך",ability="כבר הפקתי תוצר דומה בעצמי"}={}){
 await w.press("input[name=ux-decision][value=check]");await w.click(go);const seen=[];
 for(let i=0;i<8;i++){
  const v=await w.view();if(v==="ready")return seen;seen.push(v);
  if(v==="buyer"){if(buyer){await w.fill("#j-buyer",buyer);await w.press("#panel button.primary");}else await w.click("אין לי עדיין קהל");}
  else if(v==="access")await w.click(access);
  else if(v==="demand")await w.click(demand);
  else if(v==="support")await w.click(support);
  else if(v==="ability")await w.click(ability);
  else assert.fail("unexpected screen "+v);
 }
 assert.fail("no practical step after "+seen.join(", "));
}
