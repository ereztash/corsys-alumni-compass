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
 // The compass's own local deliverables (a closed list in app.js), with the area appended last.
 assert.equal(matchFamily("מדריך עבודה קצר עם תשובות מאושרות ודוגמאות בהקשר של צוותי שירות"),"service");
 // 17.12: the area says who the customer is, not which process this is. Until then it answered "appointments" here.
 assert.equal(matchFamily("דף בירור צרכים ואילוצים, עם חלופות מנומקות בהקשר של מרפאות"),"");
 assert.equal(matchFamily("דוח התאמה בין מקורות עם רשימת פערים לבדיקה ידנית בהקשר של מרפאות"),"reports");
 assert.equal(matchFamily("דף בירור צרכים ואילוצים, עם חלופות מנומקות בהקשר של בתי דפוס"),"");
});

// Labels written before the fix (docs/release-readiness/connection-labels.json). The four sets are separate on purpose:
// the lexicon was tuned on the first three. The holdout only guards against getting worse, and nothing may be tuned to it.
test("the lexicon never preselects a process the labels reject, and the holdout does not get worse",()=>{
 const rows=JSON.parse(read("docs/release-readiness/connection-labels.json")).labels;
 const of=set=>rows.filter(x=>set==="holdout"||set==="dev"?x.split===set:x.set===set&&!x.ambiguous);
 const wrong=list=>list.filter(x=>{const got=matchFamily(x.text);return got&&!x.accept.includes(got)}).map(x=>x.id+" "+matchFamily(x.text));
 const right=list=>list.filter(x=>x.accept.includes(matchFamily(x.text))).length;
 assert.deepEqual([of("local").length,of("pair").length,of("dev").length,of("holdout").length],[117,4,30,12]);
 for(const set of ["local","pair","dev"])assert.deepEqual(wrong(of(set)),[],set);
 assert.equal(right(of("local")),117);
 assert.ok(right(of("dev"))>=27,"dev "+right(of("dev")));
 assert.ok(wrong(of("holdout")).length<=1&&right(of("holdout"))>=6,"holdout "+right(of("holdout")));
});

test("volume says what was seen, never more",()=>{
 assert.equal(volume({fit:null,capped:false,hours:null}),"");
 assert.equal(volume({fit:0,capped:false,hours:null}),"לא נמצאו מודעות בבדיקה");
 assert.equal(volume({fit:24,capped:true,hours:10}),"לפחות 24 מודעות ב־10 השעות שלפני הבדיקה");
 assert.equal(volume({fit:1,capped:false,hours:1}),"1 מודעה בשעה שלפני הבדיקה");
 assert.equal(volume({fit:5,capped:false,hours:30}),"5 מודעות ב־2 הימים שלפני הבדיקה");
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

// The same panel, reached the way a user reaches it in the test version: model off, local analysis,
// "check" decision, no person yet, then the research brief. Guards the wiring in app.js, not only the module.
test("browser: the real local flow reaches the hiring panel with a process preselected",{timeout:60000,skip},async()=>{
 const b=await openBrowser();
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const click=async label=>{for(let i=0;i<40;i++){if(await b.evaluate(`(()=>{const x=[...document.querySelectorAll("#panel button")].find(x=>x.textContent.trim()===${JSON.stringify(label)});if(!x||x.disabled)return false;x.click();return true})()`))return;await wait(100)}assert.fail("missing button: "+label)};
 try{
  await b.open("ux=1&profile=1&intervention=1&assets=1&demand=1",{width:390});
  await b.evaluate('document.querySelector("#route-discover").click()');
  for(let i=0;i<40&&!await b.evaluate('Boolean(document.querySelector("#input"))');i++)await wait(100);
  await b.evaluate(`(()=>{const e=document.querySelector("#input");e.value="אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים.";e.dispatchEvent(new Event("input",{bubbles:true}))})()`);
  await click("לגלות כיוונים מהניסיון שלי");
  await click("לסכם את הכיוון");
  await b.evaluate('document.querySelector("input[name=ux-decision][value=check]").click()');
  await click("להכין בדיקת צורך בלי להתחייב לאספקה");
  await click("עדיין אין לי אדם מתאים");
  await b.evaluate('document.querySelector(".ux-return-tool[data-tool=pain]").open=true;document.querySelector(".asset-research-brief").open=true');
  const out=await b.evaluate(`(()=>{const h=document.querySelector(".demand-hiring");if(!h)return null;h.open=true;h.dispatchEvent(new Event("toggle"));
   return {select:h.querySelector("select").value,links:h.querySelectorAll("a").length,sources:Boolean(document.querySelector(".demand-sources")),overflow:document.documentElement.scrollWidth-innerWidth}})()`);
  assert.ok(out,"the hiring panel did not appear in the research brief");
  assert.equal(out.select,"service");
  assert.equal(out.links,3);
  assert.ok(out.sources);
  assert.ok(out.overflow<=0,"page overflows: "+out.overflow);
  assert.deepEqual(b.consoleErrors,[]);
 }finally{await b.close()}
});
