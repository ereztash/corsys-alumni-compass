import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync,existsSync,mkdtempSync,rmSync,statSync} from "node:fs";
import {spawn,spawnSync} from "node:child_process";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join,resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {setTimeout as delay} from "node:timers/promises";
import {priorActionPlan} from "../transition-ownership.js";
import {toDirection,DIRECTION_SYSTEM} from "../api/_lib/direction.js";
import {makeHandler,makePilotHandler} from "../api/value.js";
import {resetLimits} from "../api/_lib/limits.js";
// Invented cases throughout. This route is for a person who already has something to sell.
const root=fileURLToPath(new URL("../",import.meta.url)),app=readFileSync(join(root,"app.js"),"utf8");
const TEXT="אני רוצה לעזור לסטודיו קטן להעלות תוכן בלי להסתבך. ישבתי עם שתי בעלות סטודיו ובנינו לוח תוכן, והן ממשיכות איתו לבד.";
const ANSWER={route:"draft",clarify_reason:"",deliverable:"סדנה שבסופה יש לוח תוכן מוכן לחודש.",buyer:"בעלות סטודיו קטן",pain:"אני יושבת מול הטלפון בערב ולא יודעת מה להעלות",quote:"ישבתי עם שתי בעלות סטודיו ובנינו לוח תוכן"};

test("a draft keeps only what can be placed in the message, and a quote only when it was written",()=>{
 const r=toDirection(ANSWER,TEXT);
 assert.equal(r.route,"draft");assert.equal(r.draft.deliverable,"סדנה שבסופה יש לוח תוכן מוכן לחודש");assert.equal(r.draft.quote,ANSWER.quote);
 assert.equal(toDirection({...ANSWER,quote:"ניהלתי צוות של עשרים אנשים"},TEXT).draft.quote,"");
 assert.equal(toDirection({...ANSWER,deliverable:"12 מפגשים שבסופם יש לוח תוכן"},TEXT).route,"error","a number the person did not write is refused");
 assert.equal(toDirection({...ANSWER,pain:""},TEXT).route,"error");assert.equal(toDirection(null,TEXT).route,"error");
 const c=toDirection({route:"clarify",clarify_reason:"מה תעשו עבור הלקוח?"},TEXT);assert.equal(c.route,"clarify");assert.equal(c.reason,"מה תעשו עבור הלקוח?");
});
const fake=answer=>{const calls=[];return {calls,messages:{create:async x=>{calls.push(x);return {stop_reason:"end_turn",usage:{input_tokens:900,output_tokens:120},content:[{type:"text",text:JSON.stringify(answer)}]};}}};};
const req=body=>new Request("https://compass.test/api/value",{method:"POST",headers:{"content-type":"application/json",origin:"https://compass.test",host:"compass.test"},body:JSON.stringify(body)});
test("the server answers the second question with its own instructions, and refuses an unknown one",async()=>{
 resetLimits();const client=fake(ANSWER),res=await makeHandler({client,env:{}})(req({text:TEXT,kind:"direction"}));
 assert.equal(res.status,200);assert.equal((await res.json()).draft.buyer,ANSWER.buyer);
 assert.ok(JSON.stringify(client.calls[0].system).includes(JSON.stringify(DIRECTION_SYSTEM).slice(1,80)));
 assert.equal((await makeHandler({client,env:{}})(req({text:TEXT,kind:"other"}))).status,400);assert.equal(client.calls.length,1);
 assert.equal((await makeHandler({client:fake({...ANSWER,buyer:""}),env:{}})(req({text:TEXT,kind:"direction"}))).status,502);
});
test("nothing goes to the model on this route without consent",async()=>{
 resetLimits();const client=fake(ANSWER),h=makePilotHandler({client,env:{VERCEL_ENV:"production",COMPASS_MODEL_PUBLIC:"1"}});
 assert.equal((await h(req({text:TEXT,kind:"direction"}))).status,400);assert.equal(client.calls.length,0);
 assert.equal((await h(req({text:TEXT,kind:"direction",consent:true}))).status,200);
});

const ctx=vm.createContext({priorActionPlan,priorOutcomeEnabled:()=>true});
vm.runInContext(app.slice(app.indexOf("const journeyState="),app.indexOf("function groupVisualMap("))+";globalThis.f={journeyState,journeyOutput,callScript}",ctx);
const starts=vm.runInContext(app.match(/const startsWithVerb=(.+);/)[1],vm.createContext({}));
const ready=x=>Object.assign(ctx.f.journeyState({origin:"existing"}),{deliverable:"סדנה שבסופה יש לוח תוכן",buyer:"בעלות סטודיו",pain:ANSWER.pain,confirmed:true,supportMode:"grounded",supportEvidence:"בניתי לוח תוכן עם שתי בעלות סטודיו.",scopeConfirmed:true,demand:"paid",ability:"tested",access:"direct",price:"1,200 שקל."},x);
test("the offer message stays whole when people type full stops, line breaks and ranges",()=>{
 const m=ctx.f.journeyOutput(ready()).msg;
 assert.equal(m,'היי, רציתי לחזור למה שדיברנו עליו. בניתי לוח תוכן עם שתי בעלות סטודיו. זה עדיין קורה אצלך: "'+ANSWER.pain+'"? אם כן, אפשר להתחיל בקטן: סדנה שבסופה יש לוח תוכן. המחיר: 1,200 שקל. מתאים לדבר על מקרה אחד אצלך ולראות מה כלול?');
 const messy=ready({pain:"פחות פניות מהרשת, בעיקר בקיץ. ",deliverable:"לוח תוכן לחודש. \n",price:"1,200 עד 1,800 שקל, תלוי בהיקף."});
 for(const x of [ctx.f.journeyOutput(messy).msg,ctx.f.callScript(messy)?.say||""]){assert.doesNotMatch(x,/\.\s*\.|\s\.|\.\?|:\s*\./,x);}
 assert.match(ctx.f.journeyOutput(messy).msg,/עליו: פחות פניות מהרשת, בעיקר בקיץ\. .*המחיר: 1,200 עד 1,800 שקל, תלוי בהיקף\. מתאים/);
});
test("the message asks whether the need is there, and does not put words in the reader's mouth",()=>{
 assert.doesNotMatch(ctx.f.journeyOutput(ready()).msg,/אמרת|סיפרת|כשהלקוח/);
});
test("a deliverable that opens with what the client will do is noticed; the name of a thing is not",()=>{
 for(const x of ["יידע לבנות לוח תוכן","הלקוח יקבל מדריך","ידע להשתמש בכלי","ללמוד להשתמש בכלי"])assert.equal(starts(x),true,x);
 for(const x of ["סדנה של שעתיים","לוח תוכן לחודש","מפגש אחד שבסופו יש תבנית","ידע מסודר במסמך",""])assert.equal(starts(x),false,x);
});

const chrome=[process.env.CHROME_BIN,"google-chrome","google-chrome-stable","chromium","chromium-browser","C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].filter(Boolean).find(x=>spawnSync(x,["--version"],{stdio:"ignore"}).status===0);
test("browser: free text, a draft to edit, one case, and a message that opens in WhatsApp only on a press",{timeout:60000,skip:!chrome?"Chrome unavailable":false},async()=>{
 const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".woff2":"font/woff2"},sent=[];let answer=ANSWER;
 const server=createServer((q,r)=>{
  const path=new URL(q.url,"http://x").pathname,reply=(code,x)=>r.writeHead(code,{"content-type":"application/json"}).end(JSON.stringify(x));
  if(path==="/api/status")return reply(200,{connected:true,open:true,model:"test"});
  if(path==="/api/value"){let b="";q.on("data",x=>b+=x);q.on("end",()=>{const x=JSON.parse(b);sent.push(x);answer?reply(200,toDirection(answer,x.text)):reply(502,{error:"model"});});return;}
  const file=resolve(root,"."+(path==="/"?"/classic.html":path));if(!file.startsWith(resolve(root)+sep)||!existsSync(file)||!statSync(file).isFile())return r.writeHead(404).end();
  r.writeHead(200,{"content-type":mime[extname(file)]||"application/octet-stream"}).end(readFileSync(file));
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const profile=mkdtempSync(join(tmpdir(),"compass-direct-")),proc=spawn(chrome,["--headless=new","--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--no-first-run","--no-default-browser-check","--remote-debugging-address=127.0.0.1","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
 let ws;
 try{
  const portFile=join(profile,"DevToolsActivePort");for(let i=0;i<200&&!existsSync(portFile);i++)await delay(100);
  const port=readFileSync(portFile,"utf8").split("\n")[0],page=(await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(x=>x.type==="page");
  ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((a,b)=>{ws.addEventListener("open",a,{once:true});ws.addEventListener("error",b,{once:true})});
  let id=0;const pending=new Map();ws.addEventListener("message",e=>{const d=JSON.parse(e.data),x=pending.get(d.id);if(x){pending.delete(d.id);d.error?x.b(Error(d.error.message)):x.a(d.result)}});
  const cdp=(method,params={})=>new Promise((a,b)=>{const n=++id;pending.set(n,{a,b});ws.send(JSON.stringify({id:n,method,params}))});
  const run=async x=>{const q=await cdp("Runtime.evaluate",{expression:x,awaitPromise:true,returnByValue:true});if(q.exceptionDetails)throw Error(q.exceptionDetails.exception?.description);return q.result.value;};
  const until=async x=>{for(let i=0;i<80;i++){if(await run(x))return;await delay(100)}assert.fail("waited for "+x);};
  const press=async x=>{assert.equal(await run(`(()=>{const b=[...document.querySelectorAll("#panel button")].find(b=>b.offsetParent&&b.textContent.trim().startsWith(${JSON.stringify(x)}));if(!b||b.disabled)return false;b.click();return true})()`),true,x);await delay(120);};
  const type=(sel,x)=>run(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.value=${JSON.stringify(x)};e.dispatchEvent(new Event("input",{bubbles:true}))})()`);
  const enter=async()=>{await cdp("Page.navigate",{url:"about:blank"});await cdp("Page.navigate",{url:"http://127.0.0.1:"+server.address().port+"/"});await until('document.readyState==="complete"&&Boolean(document.querySelector("#route-existing"))');await delay(200);await run('document.querySelector("#route-existing").click()');await until('Boolean(document.querySelector("#direction-text"))');};
  await cdp("Emulation.setDeviceMetricsOverride",{width:390,height:820,deviceScaleFactor:1,mobile:false});
  await enter();
  assert.equal(await run('document.querySelectorAll("#panel textarea").length'),1,"one question on the first screen");
  assert.equal(await run('[...document.querySelectorAll("#panel button")].find(b=>b.textContent.startsWith("לשלוח ל-Claude")).disabled'),true);
  await type("#direction-text",TEXT);assert.equal(sent.length,0,"typing sends nothing");
  await press("לשלוח ל-Claude ולקבל ניסוח");await until('Boolean(document.querySelector("#j-deliverable"))');
  assert.deepEqual(sent,[{text:TEXT,consent:true,kind:"direction"}]);
  assert.equal(await run('document.querySelector("#j-deliverable").value'),"סדנה שבסופה יש לוח תוכן מוכן לחודש");
  assert.equal(await run('document.querySelector(".direction-mine .quote").textContent'),TEXT);
  await press("זה כיוון שאני רוצה לבדוק");
  assert.match(await run('document.querySelector("#panel h2").textContent'),/למי אפשר לפנות/,"the case they told is not asked for again");
  await press("אני מכיר/ה אדם מהקהל שיכול לדבר איתי");
  await press("כבר ביקשו ממני עזרה בעניין");
  await press("כבר הפקתי תוצר דומה בעצמי");assert.equal(await run('!!document.querySelector("#j-price")'),false);
  await run('document.querySelector("#scope-confirmed").click()');
  await type("#j-price","1,200 שקל");
  const msg=await run('document.querySelector("#j-outreach").value');
  assert.match(msg,/^היי, רציתי לחזור למה שדיברנו עליו\. ישבתי עם שתי בעלות סטודיו/);assert.match(msg,/המחיר: 1,200 שקל\./);
  await run('window.__opened=[];window.open=(...x)=>{window.__opened.push(x);return null}');
  await press("לפתוח את ההודעה בוואטסאפ");
  const opened=await run("window.__opened");assert.equal(opened.length,1);assert.equal(decodeURIComponent(opened[0][0]),"https://wa.me/?text="+msg);
  // Not sending now: who, a day and an hour, on the regular address. The file goes only to the person's own calendar.
  const plan='[...document.querySelectorAll(".five-plan button")].find(b=>b.textContent==="לשמור ביומן")',calls=sent.length;
  await run('window.__files=[];HTMLAnchorElement.prototype.click=function(){const n=this.download;fetch(this.href).then(async r=>window.__files.push([n,r.headers.get("content-type"),await r.text()]))}');
  assert.equal(await run(plan+".disabled"),true);await type("#five-who","נועם");assert.equal(await run(plan+".disabled"),true,"a name alone is not a time");
  await type("#five-day","2020-01-02");await type("#five-time","10:30");assert.equal(await run(plan+".disabled"),true);assert.match(await run('document.querySelector(".five-plan [role=status]").textContent'),/כבר עבר/);
  assert.match(await run('document.querySelector("#resume-remind").textContent'),/בעוד יומיים/);
  await type("#five-day","2099-01-02");assert.equal(await run(plan+".disabled"),false);assert.match(await run('document.querySelector("#resume-when").textContent'),/^יומיים אחרי המועד/);
  await press("לשמור ביומן");await until("window.__files.length===1");await press("תזכורת ליומן, יומיים אחרי המועד");await until("window.__files.length===2");await run('document.querySelector(".resume-more").open=true');await press("שמירת קובץ להמשך");await until("window.__files.length===3");await run('document.querySelector(".resume-more").open=false');
  const files=await run("window.__files"),flat=files.map(x=>x[2].replace(/\r\n /g,""));
  assert.match(files[0][0],/\.ics$/);assert.match(files[0][1],/^text\/calendar/);assert.match(flat[0],/DTSTART:20990102T103000\r\n/);assert.match(flat[0],/SUMMARY:אמרתם שתכתבו היום לנועם\r\n/);assert.ok(flat[0].includes(encodeURIComponent(msg)));
  assert.match(flat[1],/DTSTART:20990104T100000\r\n/);for(const x of flat.slice(1))assert.ok(!x.includes("נועם"),"the name is only in the entry for sending");
  assert.equal(sent.length,calls,"the name and the time are not sent anywhere");
  assert.equal(await run('document.querySelector(".resume-more").open'),false,"the long link stays folded");
  assert.equal(await run('document.documentElement.scrollWidth<=innerWidth'),true);
  // Opening previous answers must not erase a hand-edited draft or an agreed scope.
  await type("#j-outreach","נוסח אישי לבדיקה");
  await press("חזרה");
  assert.equal(await run('document.querySelector(".journey-question").dataset.gap'),"ability");
  await press("כבר הפקתי תוצר דומה בעצמי");
  assert.equal(await run('document.querySelector("#j-outreach").value'),"נוסח אישי לבדיקה");
  assert.equal(await run('document.querySelector("#j-price").value'),"1,200 שקל");
  await run('document.querySelector("#scope-confirmed").click()');
  assert.equal(await run('!!document.querySelector("#j-price")'),false);
  await press("עריכת התיאור");
  assert.equal(await run('document.querySelector("#direction-text").value'),TEXT);
  await press("חזרה לטיוטה הקיימת");
  await type("#j-buyer","מנהלות בתי ספר");
  await press("זה כיוון שאני רוצה לבדוק");
  assert.equal(await run('document.querySelector(".journey-question").dataset.gap'),"access");
  await press("אני מכיר/ה מישהו שיכול לחבר אותי");
  assert.match(await run('document.querySelector("#j-outreach").value'),/מנהלות בתי ספר/);
  assert.equal(await run('!!document.querySelector("#j-price,#scope-confirmed")'),false);
  assert.equal(sent.length,1,"navigation never resubmits text");
  // The model is down: the person fills in the form alone, with what they wrote in front of them.
  answer=null;await enter();await type("#direction-text",TEXT);await press("לשלוח ל-Claude ולקבל ניסוח");await until('Boolean(document.querySelector("#j-deliverable"))');
  assert.match(await run('document.querySelector(".direction-note").textContent'),/Claude לא זמין/);assert.equal(await run('document.querySelector(".direction-mine").open'),true);
  await type("#j-deliverable","יידע לבנות לוח תוכן לבד");assert.match(await run('document.querySelector(".deliverable-tip").textContent'),/אפשר להתחיל בקטן/);
  await type("#j-pain","בעיקר עומס בערב");await press("זה כיוון שאני רוצה לבדוק");
  assert.equal(await run('Boolean(document.querySelector(".support-case")?.offsetParent)'),false,"the case is asked only after yes");
  await press("כן, יש לי ניסיון רלוונטי");assert.equal(await run('Boolean(document.querySelector(".support-case").offsetParent)'),true);
  // Something is missing: the same screen comes back with the one question, and the text is still there.
  answer={route:"clarify",clarify_reason:"מה תעשו עבור הלקוח?",deliverable:"",buyer:"",pain:"",quote:""};await enter();await type("#direction-text",TEXT);await press("לשלוח ל-Claude ולקבל ניסוח");
  await until('/מה תעשו עבור הלקוח/.test(document.querySelector(".direction-note")?.textContent||"")');assert.equal(await run('document.querySelector("#direction-text").value'),TEXT);
  // Filling in alone sends nothing.
  const before=sent.length;await press("למלא לבד, בלי לשלוח");await until('Boolean(document.querySelector("#j-deliverable"))');assert.equal(sent.length,before);
 }finally{ws?.close();proc.kill("SIGTERM");await new Promise(r=>server.close(r));await delay(250);try{rmSync(profile,{recursive:true,force:true})}catch{}}
});
