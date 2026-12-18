// What people see today must not change when the proposal is applied. The same walk is done on both versions of app.js:
// the approved one and the one with the patch. At every step the whole text of the screen is kept, and the two lists must be equal.
import assert from "node:assert/strict";
import test from "node:test";
import {walker,skip,OLDER,P02} from "./_walker.mjs";

const P10="אני מנהל מוקד שירות של 12 נציגים. כתבתי מאגר תשובות לשאלות החוזרות, וזמן הטיפול הממוצע בשיחה ירד.";
const TEACHER="אני מורה למתמטיקה בתיכון ורוצה הכנסה נוספת.";
const ANSWER="עסקים קטנים שמאבדים פניות בערב";
// Going on, not going back and not saving. On the practical step one outcome is reported, a different one on each walk.
const SKIP=/^(חזרה|לחזור|לבחירת מסלול|העתק|להעתיק|שמיר|לשמור|טעינ|לנקות|מחיקת|הדפס|לסיים)/;
const step=(turn,seed)=>`(()=>{
 const panel=document.querySelector("#panel"),seen=e=>e.checkVisibility()&&!e.disabled;
 const snap={view:panel.dataset.designView||"",text:panel.innerText,all:panel.textContent.length,fields:[...panel.querySelectorAll("input,textarea,select")].map(e=>(e.id||e.name)+":"+e.type+":"+e.value)};
 for(const e of panel.querySelectorAll("textarea,input[type=text],input:not([type])"))if(seen(e)&&!e.value){e.value=${JSON.stringify(ANSWER)};e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))}
 const check=[...panel.querySelectorAll("input[type=radio],input[type=checkbox]")].filter(seen);if(check.length&&!check.some(e=>e.checked)){check[0].checked=true;check[0].dispatchEvent(new Event("change",{bubbles:true}));check[0].dispatchEvent(new Event("input",{bubbles:true}))}
 const list=[...panel.querySelectorAll("button")].filter(e=>seen(e)&&!${SKIP}.test(e.textContent.trim()));
 const outcome=panel.querySelector(".action-outcome");if(outcome)outcome.open=true;
 const told=[...panel.querySelectorAll(".action-outcome button")].filter(seen);snap.told=told.length?told[${seed}%told.length].textContent.trim():"";
 const next=told.length?told[${seed}%told.length]:list.find(e=>e.classList.contains("primary"))||list[${turn}%Math.max(1,list.length)];snap.pressed=next?next.textContent.trim():"";next?.click();return snap;
})()`;
async function walk(w,query,text,seed){
 await w.open(query);await w.start(text);const steps=[];
 for(let i=0;i<12;i++){const s=await w.ev(step(i,seed+i));steps.push(s);await w.b.settle();if(!s.pressed)break;}
 return steps;
}

test("every older link shows the same screens with the proposal as without it",{skip,timeout:400000},async()=>{
 const views=new Set(),told=new Set();let screens=0;
 // All three texts on the plain link and on the full older one, and one text on each of the others. The two new flags alone, without
 // the older ones they stand on, must change nothing either.
 const pairs=[...["",OLDER].flatMap(q=>[P02,P10,TEACHER].map(t=>[q,t])),["ux=1&profile=1&intervention=1&assets=1&outcome=1",P02],["own=1",P10],["econ=c",P02],["demo=1",TEACHER],[OLDER+"&history=1&ownership=1&remap=1",P10]];
 // One version after the other, so that only one browser is open.
 const all=async approved=>{const w=await walker("",{approved}),walks=[];for(const [seed,[query,text]] of pairs.entries())walks.push(await walk(w,query,text,seed));return {walks,errors:[...w.b.consoleErrors]};};
 const now=await all(true),then=await all(false);
 for(const [i,[query,text]] of pairs.entries()){
  const a=now.walks[i];
  assert.deepEqual(then.walks[i],a,"«"+query+"» "+text.slice(0,24));assert.ok(a.length>=3,query+": only "+a.length+" steps");screens+=a.length;for(const s of a){views.add(s.view);if(s.told)told.add(s.told);}
 }
 // A comparison that never left the first screens would prove nothing.
 for(const v of ["clarify","resume","results","offer","support","access","demand","decision","ready"])assert.ok(views.has(v),v+" was not reached: "+[...views].join(", "));
 assert.ok(screens>=100,screens+" screens");assert.ok(told.size>=5,"outcomes: "+[...told].join(" | "));assert.deepEqual(then.errors,now.errors);
 if(process.env.SHOW)console.log(screens,[...views].join(","),[...told].join(" | "));
});
