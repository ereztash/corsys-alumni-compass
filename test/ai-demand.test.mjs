// The AI-implementation demand lexicon: who already pays, in salary, for a process the user can shorten.
// Unit checks on the lexicon and the snapshot, plus one real-browser check of the panel under the site CSP.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {families,matchFamily,searchUrl,hiringFor,volume,opener} from "../ai-demand.js";
import {hiringChecked,hiringCounts} from "../ai-demand-snapshot.js";
import {chrome,openBrowser} from "./_browser.mjs";

const read=f=>readFileSync(new URL("../"+f,import.meta.url),"utf8");

test("every process has buyer words, a pain, an offer and three hiring titles that must fit",()=>{
 assert.equal(new Set(families.map(f=>f.key)).size,families.length);
 for(const f of families){
  assert.ok(f.name&&f.pain&&f.offer&&f.provider instanceof RegExp,f.key);
  assert.equal(f.hiring.length,3,f.key);
  for(const t of f.hiring){
   assert.ok(t.q&&t.match instanceof RegExp,f.key+" "+t.q);
   assert.equal(new URL(searchUrl(t.q)).origin,"https://www.drushim.co.il");
  }
 }
});

test("the snapshot holds titles, counts and dates only: no employer, no person, no free text",()=>{
 assert.match(hiringChecked,/^\d{4}-\d{2}-\d{2}$/);
 const titles=new Map(families.map(f=>[f.key,f.hiring.map(t=>t.q)]));
 for(const [key,rows] of Object.entries(hiringCounts)){
  assert.ok(titles.has(key),key);
  for(const row of rows){
   assert.equal(row.length,4,key);
   const [q,fit,capped,hours]=row;
   assert.ok(titles.get(key).includes(q),key+" "+q);
   assert.ok(Number.isInteger(fit)&&fit>=0&&typeof capped==="boolean"&&(hours===null||Number.isInteger(hours)),key+" "+q);
  }
 }
});

test("the deliverable's head picks the process; none or a tie leaves the choice to the user",()=>{
 assert.equal(matchFamily("תבנית דוח שבועי לצוות מכירות, עם הדרכה קצרה"),"reports");
 assert.equal(matchFamily("תזכורת לפני כל תור, והדרכה קצרה לצוות"),"appointments");
 assert.equal(matchFamily("שאלון סינון קצר למשרה אחת"),"recruiting");
 assert.equal(matchFamily("עיצוב מחדש של תפריט"),"");
 assert.equal(matchFamily(""),"");
 assert.equal(matchFamily(undefined),"");
});

test("volume says what was seen, never more",()=>{
 assert.equal(volume({fit:null,capped:false,hours:null}),"");
 assert.equal(volume({fit:0,capped:false,hours:null}),"לא נמצאו מודעות בבדיקה");
 assert.equal(volume({fit:24,capped:true,hours:10}),"לפחות 24 מודעות ב־10 השעות האחרונות");
 assert.equal(volume({fit:1,capped:false,hours:1}),"1 מודעה בשעה האחרונה");
 assert.equal(volume({fit:5,capped:false,hours:30}),"5 מודעות ב־2 הימים האחרונים");
 const rows=hiringFor("appointments",{appointments:[["מזכירה רפואית",3,false,4]]});
 assert.deepEqual(rows.map(r=>r.fit),[3,null,null]);
 assert.deepEqual(hiringFor("nope"),[]);
 // Found on screen 16.12: "הולך על זמן שהולך על..." The pain is an activity that fits both sentences.
 for(const f of families){
  assert.ok(!/^(זמן|עובדים|עומס)/.test(f.pain),f.key+": "+f.pain);
  assert.equal(opener(f).split("?").length,2,f.key);
  assert.ok(opener(f).endsWith(f.pain+"?"),f.key);
 }
});

test("the panel is reachable only through the existing ?demand=1 research path",()=>{
 const app=read("app.js");
 assert.ok(!app.includes("ai-demand"),"app.js must not import the lexicon directly");
 assert.match(app,/get\("demand"\)==="1"[^;]*renderDemand\(/);
 assert.match(read("demand-sources.js"),/import \{renderHiring\} from "\.\/ai-demand\.js"/);
});

const skip=!chrome?"Chrome unavailable":false;
test("browser: the hiring panel renders above procurement, preselects, links out without user text, fits 320px",{timeout:60000,skip},async()=>{
 const b=await openBrowser();
 try{
  for(const width of [320,390,1280]){
   await b.open("",{width});
   const marker="סודי-12345";
   const out=await b.evaluate(`import("/demand-sources.js").then(m=>{
    document.querySelector("#demand-host")?.remove();const host=document.createElement("section");host.id="demand-host";document.querySelector("main").append(host);
    m.renderDemand(host,"תבנית דוח שבועי לצוות, עם הדרכה קצרה ${marker}",null,"2026-12-16");
    const hiring=host.querySelector(".demand-hiring");hiring.open=true;hiring.dispatchEvent(new Event("toggle"));hiring.scrollIntoView();
    const links=[...hiring.querySelectorAll("a")].map(a=>({href:a.href,target:a.target,rel:a.rel,ref:a.referrerPolicy}));
    return {order:[...host.children].map(n=>n.className),select:hiring.querySelector("select").value,links,
     text:hiring.textContent,height:hiring.getBoundingClientRect().height,overflow:document.documentElement.scrollWidth-innerWidth,
     right:Math.max(...[...hiring.querySelectorAll("*")].map(n=>n.getBoundingClientRect().right))-innerWidth};
   })`);
   assert.deepEqual(out.order.slice(0,2),["clarity-secondary demand-hiring","clarity-secondary demand-sources"],"width "+width);
   assert.equal(out.select,"reports","width "+width);
   assert.equal(out.links.length,3,"width "+width);
   for(const l of out.links){
    assert.ok(l.href.startsWith("https://www.drushim.co.il/jobs/search/"),l.href);
    assert.ok(!decodeURIComponent(l.href).includes(marker)&&!decodeURIComponent(l.href).includes("הדרכה קצרה"),l.href);
    assert.deepEqual([l.target,l.rel,l.ref],["_blank","noopener noreferrer","no-referrer"]);
   }
   for(const line of ["עובדה:","הסקה:","לבדוק לפני הצעה:","שאלה לפתיחת הפנייה:","היעדר מודעה אינו מעיד"])assert.ok(out.text.includes(line),line);
   assert.ok(out.height>200,"panel is not visible at "+width+": "+out.height);
   assert.ok(out.overflow<=0,"page overflows at "+width+": "+out.overflow);
   assert.ok(out.right<=1,"panel overflows at "+width+": "+out.right);
  }
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close()}
});
