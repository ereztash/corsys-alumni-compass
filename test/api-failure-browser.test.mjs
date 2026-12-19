// Release readiness §17: what a person sees when the model service fails.
// The request to /api/value is replaced in the page (before any app script runs) by a stub chosen
// with ?qaapi=<mode>, so every failure is the real browser path: fetch, abort, JSON parse, fallback render.
import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { chrome, openBrowser } from "./_browser.mjs";

const TEXT="אני מנהל מוקד שירות של 12 נציגים. כתבתי מאגר תשובות לשאלות החוזרות, וזמן הטיפול הממוצע בשיחה ירד.";
const STUB=`(()=>{const mode=new URLSearchParams(location.search).get("qaapi");if(!mode)return;
 window.__apiCalls=0;const real=window.fetch.bind(window);const realTimeout=window.setTimeout.bind(window);
 if(mode==="timeout")window.setTimeout=(f,ms,...a)=>realTimeout(f,ms===55000?400:ms,...a);
 window.fetch=(url,opt={})=>{if(!String(url).includes("/api/value"))return real(url,opt);window.__apiCalls++;
  const res=(body,status=200)=>Promise.resolve(new Response(body,{status,headers:{"content-type":"application/json"}}));
  if(mode==="503")return res(JSON.stringify({error:"not_connected"}),503);
  if(mode==="empty")return res("");
  if(mode==="html")return res("<html>gateway error</html>",200);
  if(mode==="noitems")return res(JSON.stringify({items:"x"}));
  if(mode==="offline")return Promise.reject(new TypeError("Failed to fetch"));
  if(mode==="slow")return new Promise(r=>realTimeout(()=>r(new Response(JSON.stringify({error:"x"}),{status:503})),600));
  return new Promise((_,rej)=>{opt.signal?.addEventListener("abort",()=>rej(new DOMException("aborted","AbortError")))})};})()`;

const UNAVAILABLE=/Claude לא זמין כרגע/;

test("model failures fall back to local rules with an honest notice and no script error",{skip:!chrome&&!process.env.COMPASS_REQUIRE_BROWSER,timeout:240000},async()=>{
 assert.ok(chrome,"no Chrome found");
 const b=await openBrowser();
 try{
  await b.send("Page.addScriptToEvaluateOnNewDocument",{source:STUB});
  const click=async label=>{for(let i=0;i<60;i++){const ok=await b.evaluate(`(()=>{const x=[...document.querySelectorAll("#panel button")].find(x=>x.textContent.trim()===${JSON.stringify(label)});if(!x||x.disabled)return false;x.click();return true})()`);if(ok)return;await delay(100)}throw Error("no enabled button: "+label)};
  const fill=async(id,value)=>{for(let i=0;i<60;i++){const ok=await b.evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)});if(!e)return false;e.value=${JSON.stringify(value)};e.dispatchEvent(new Event("input",{bubbles:true}));return true})()`);if(ok)return;await delay(100)}throw Error("no field: "+id)};
  const panelText=()=>b.evaluate('document.querySelector("#panel").innerText');
  const waitFor=async(re,ms=15000)=>{const end=Date.now()+ms;let t="";while(Date.now()<end){t=await panelText();if(re.test(t))return t;await delay(100)}throw Error("timed out waiting for "+re+"\n"+t.slice(0,400))};
  const reach=async(query)=>{await b.open(query,{width:390});await b.evaluate('document.querySelector("#route-discover")?.click()');await fill("input",TEXT);await click(query.includes("ux=1")?"לנתח עם Claude":"לבדוק את הערך שכבר יצרתי בעזרת Claude");await click("אישור ושליחה ל-Claude")};
  const overflow=()=>b.evaluate('document.documentElement.scrollWidth>innerWidth+1');

  const rows=[];
  for(const mode of ["503","empty","html","noitems","offline","timeout"]){
   for(const flags of ["model=1","ux=1&model=1"]){
    const before=b.consoleErrors.length;
    await reach(flags+"&qaapi="+mode);
    const text=await waitFor(UNAVAILABLE);
    rows.push({mode,flags,calls:await b.evaluate("window.__apiCalls"),errors:b.consoleErrors.length-before,overflow:await overflow(),directions:/כיוון|להציע|שירות/.test(text)});
   }
  }
  for(const r of rows){
   assert.equal(r.calls,1,JSON.stringify(r));
   assert.equal(r.errors,0,JSON.stringify(r)+"\n"+b.consoleErrors.join("\n"));
   assert.equal(r.overflow,false,JSON.stringify(r));
   assert.ok(r.directions,"the local result is still shown: "+JSON.stringify(r));
  }

  // The person stops waiting: the pilot offers a cancel button, and the notice says it was their choice.
  await reach("ux=1&model=1&qaapi=hang");
  await click("להפסיק להמתין ולהמשיך מקומית");
  const cancelled=await waitFor(/בחרתם להמשיך מקומית/);
  assert.doesNotMatch(cancelled,UNAVAILABLE);

  // A double press on send makes one request: the busy flag holds while the first is open.
  await b.open("ux=1&model=1&qaapi=slow",{width:390});await b.evaluate('document.querySelector("#route-discover")?.click()');
  await fill("input",TEXT);await click("לנתח עם Claude");
  await b.evaluate('(()=>{const x=[...document.querySelectorAll("#panel button")].find(x=>x.textContent.trim()==="אישור ושליחה ל-Claude");x.click();x.click();x.click()})()');
  await waitFor(UNAVAILABLE);
  assert.equal(await b.evaluate("window.__apiCalls"),1,"double submit sent more than one request");

  // Refresh and back: the description lives in page memory only (privacy.html), so both return to a clean start.
  await b.send("Page.reload");await delay(300);await b.settle();
  assert.equal(await b.evaluate('document.querySelector("#intro")&&!document.querySelector("#intro").hidden'),true,"refresh did not return to the start");
  assert.equal(await b.evaluate('document.body.innerText.includes("מוקד שירות של 12")'),false,"the description survived a refresh");
  await reach("model=1&qaapi=503");await waitFor(UNAVAILABLE);
  await b.send("Page.navigate",{url:"about:blank"});await delay(300);
  await b.evaluate("history.back()").catch(()=>{});await delay(500);await b.settle();
  assert.equal(await b.evaluate('document.body.innerText.includes("מוקד שירות של 12")'),false,"the description survived back navigation");
  assert.equal(b.consoleErrors.length,0,b.consoleErrors.join("\n"));
  console.log(JSON.stringify(rows));
 }finally{await b.close()}
});
