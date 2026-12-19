// Field test, 16.12: a participant on the default path ("I have a direction") wrote three offers in English,
// chose "try a sample first", and on the action screen (1) got his whole paragraph pasted back as "a small part",
// with the periods in the wrong places, (2) could not find a way back, and (3) left the tool through the logo.
// The text below is synthetic; it only keeps the shape that broke (English, several offers, "or").
import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { chrome, openBrowser } from "./_browser.mjs";

const MULTI="I can turn messy spreadsheets into one clear weekly report for shop owners. Or I can set up a simple booking page for a clinic that has none. I can also run the project and keep the client updated";
const CASES=[
 {name:"several offers in English",deliverable:MULTI,pain:"Owners lose an hour every week merging files by hand",buyer:"owners of small shops",several:true},
 {name:"one short offer in Hebrew",deliverable:"מדריך קליטה לנציגים חדשים",pain:"נציגים חדשים שואלים שוב ושוב את אותן שאלות",buyer:"מנהלי צוותי שירות",several:false},
 {name:"one short offer in English",deliverable:"Onboarding guide for new agents",pain:"New agents ask the same questions again",buyer:"service team leads",several:false},
];

test("field 16.12: the action screen names one small part, keeps typed English in order, and offers a way back above the fold",{skip:!chrome&&!process.env.COMPASS_REQUIRE_BROWSER,timeout:240000},async()=>{
 assert.ok(chrome,"no Chrome found");
 const b=await openBrowser();
 try{
  const click=async label=>{for(let i=0;i<60;i++){const ok=await b.evaluate(`(()=>{const x=[...document.querySelectorAll("#panel button")].find(x=>x.textContent.trim()===${JSON.stringify(label)});if(!x||x.disabled)return false;x.click();return true})()`);if(ok){await delay(250);return}await delay(100)}throw Error("no enabled button: "+label)};
  const fill=async(id,value)=>{for(let i=0;i<60;i++){const ok=await b.evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)});if(!e)return false;e.value=${JSON.stringify(value)};e.dispatchEvent(new Event("input",{bubbles:true}));return true})()`);if(ok)return;await delay(100)}throw Error("no field "+id)};
  const nextStep=()=>b.evaluate(`(()=>{const h=[...document.querySelectorAll("#panel h3")].find(x=>x.textContent.trim()==="הצעד הבא שלכם");return h?.nextElementSibling?.textContent||""})()`);
  const reachAction=async(c,width)=>{
   await b.open("",{width,height:820});
   await b.evaluate('document.querySelector("#route-existing").click()');await delay(300);
   await fill("j-deliverable",c.deliverable);await fill("j-pain",c.pain);await fill("j-buyer",c.buyer);
   await click("זה כיוון שאני רוצה לבדוק");
   await click("אני רוצה קודם לנסות להכין דוגמה");
  };
  for(const width of [390,1280]){
   for(const c of CASES){
    const where=c.name+" @"+width;
    const errors=b.consoleErrors.length;
    await reachAction(c,width);
    const step=await nextStep();
    assert.ok(step,"no next step: "+where);
    // 1. a small part, not the whole text back
    if(c.several){
     assert.ok(!step.includes(c.deliverable.slice(0,40)),"the whole paragraph is pasted back as the small part: "+where+"\n"+step);
     assert.match(step,/בחרו אחד מהם/,where);
    }else{
     // counterfactual: a short single deliverable is still named, the check does not blank good output
     assert.ok(step.includes(c.deliverable),"a short deliverable is no longer named: "+where+"\n"+step);
    }
    // 2. every run of typed English renders left-to-right (Hebrew sentences with a Latin brand name are fine as they are), so its periods stay with it
    const typed=JSON.stringify([c.deliverable,c.pain,c.buyer].filter(x=>/[A-Za-z]/.test(x)).map(x=>x.slice(0,25)));
    const misplaced=await b.evaluate(`(()=>{const typed=${typed};const out=[];const w=document.createTreeWalker(document.querySelector("#panel"),NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(!typed.some(t=>n.textContent.includes(t))||!n.parentElement.offsetParent)continue;const e=n.parentElement;if(getComputedStyle(e).direction!=="ltr")out.push(e.tagName+": "+n.textContent.slice(0,50))}return out})()`);
    assert.deepEqual(misplaced,[],"English text laid out right-to-left: "+where);
    // 3. a way back is visible without scrolling, and it keeps what was written
    const back=await b.evaluate(`(()=>{const x=[...document.querySelectorAll("#panel button")].find(x=>x.textContent.trim()==="חזרה לשלב הקודם");if(!x)return null;const r=x.getBoundingClientRect();return {top:r.top+scrollY,visible:r.bottom<=innerHeight&&r.top>=0,scrollY}})()`);
    assert.ok(back,"no way back on the action screen: "+where);
    await b.evaluate("scrollTo(0,0)");
    assert.ok(back.top<820,"the way back is below the first screen: "+where+" top "+Math.round(back.top));
    await click("חזרה לשלב הקודם");
    await click("אני רוצה קודם לנסות להכין דוגמה");
    assert.equal(await nextStep(),step,"going back and forward changed the step, so something written was lost: "+where);
    assert.equal(await b.evaluate("document.documentElement.scrollWidth>innerWidth+1"),false,"horizontal overflow: "+where);
    assert.equal(b.consoleErrors.length,errors,"console error: "+where+" "+b.consoleErrors.slice(errors).join(" | "));
   }
  }
  // 4. links to other sites open beside the tool, so the journey is not left behind
  const sameTab=await b.evaluate(`[...document.querySelectorAll("a[href^='http']")].filter(a=>new URL(a.href).host!==location.host&&a.target!=="_blank").map(a=>a.textContent.trim()||a.getAttribute("aria-label"))`);
  assert.deepEqual(sameTab,[],"links that leave the tool in the same tab");
  assert.match(await b.evaluate('document.querySelector("header .brand").getAttribute("aria-label")'),/לשונית חדשה/);
  // 5. Back from another page restores the screen as it was (the page stays eligible for the back/forward cache)
  await b.evaluate("window.__kept=1");
  const before=await nextStep();
  await b.send("Page.navigate",{url:b.base+"privacy.html"});await delay(800);
  await b.evaluate("history.back()").catch(()=>{});await delay(1200);
  assert.equal(await b.evaluate("window.__kept"),1,"Back reloaded the tool instead of restoring it");
  assert.equal(await nextStep(),before);
 }finally{await b.close()}
});
