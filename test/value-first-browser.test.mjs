import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync,mkdtempSync,rmSync,statSync,mkdirSync,writeFileSync} from "node:fs";
import {spawn,spawnSync} from "node:child_process";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join,resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {setTimeout as delay} from "node:timers/promises";
const root=fileURLToPath(new URL("../",import.meta.url));
const css=readFileSync(join(root,"style.css"),"utf8");
const html=readFileSync(join(root,"index.html"),"utf8");
test("mobile visual order agrees with source: value example before input",()=>{
 assert.ok(html.indexOf('class="example-sheet"')<html.indexOf('id="panel"'));
 assert.match(css,/\.hero-copy\{order:0\}\.example-sheet\{order:1;[^}]+\}\.panel\{order:2;/);
});
const chrome=[process.env.CHROME_BIN,"google-chrome","google-chrome-stable","chromium","chromium-browser"].filter(Boolean).find(x=>spawnSync(x,["--version"],{stdio:"ignore"}).status===0);
if(process.env.COMPASS_REQUIRE_BROWSER==="1")test("CI browser binary is available",()=>assert.ok(chrome,"No Chrome binary available"));
test("actual Chromium mobile and desktop layout: example, next action, input and overflow",{timeout:90000,skip:!chrome?"Chrome unavailable":false},async(t)=>{
 const profile=mkdtempSync(join(tmpdir(),"compass-browser-"));
 const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".woff2":"font/woff2",".json":"application/json"};
 const server=createServer((req,res)=>{
  const path=resolve(root,"."+new URL(req.url,"http://localhost").pathname.replace(/\/$/,"/index.html"));
  if(!path.startsWith(resolve(root)+sep)||!existsSync(path)||!statSync(path).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{"content-type":mime[extname(path)]||"application/octet-stream","content-security-policy":"default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'none'"}).end(readFileSync(path));
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const url="http://127.0.0.1:"+server.address().port+"/";
 const proc=spawn(chrome,["--headless=new","--no-sandbox","--disable-dev-shm-usage","--disable-background-networking","--disable-gpu","--no-first-run","--no-default-browser-check","--remote-debugging-address=127.0.0.1","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{stdio:["ignore","ignore","pipe"]});
 let chromeErrors="";proc.stderr.on("data",x=>{chromeErrors=(chromeErrors+x.toString()).slice(-4000)});proc.on("error",e=>{chromeErrors=(chromeErrors+"\n"+e.message).slice(-4000)});
 let ws;
 try{
  const portFile=join(profile,"DevToolsActivePort");for(let i=0;i<200&&!existsSync(portFile)&&proc.exitCode===null&&proc.signalCode===null;i++)await delay(100);
  assert.ok(existsSync(portFile),"Chrome did not start (exit="+proc.exitCode+", signal="+proc.signalCode+"): "+chromeErrors);
  const port=readFileSync(portFile,"utf8").split("\n")[0];
  const targets=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
  const page=targets.find(x=>x.type==="page");assert.ok(page);
  ws=new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res,rej)=>{ws.addEventListener("open",res,{once:true});ws.addEventListener("error",rej,{once:true})});
  let id=0;const pending=new Map();
  ws.addEventListener("message",ev=>{const d=JSON.parse(ev.data);const p=pending.get(d.id);if(p){pending.delete(d.id);d.error?p.reject(Error(d.error.message)):p.resolve(d.result)}});
  const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}))});
  await send("Page.enable");
  const visual=async(name)=>{await delay(250);const r=await send("Page.captureScreenshot",{format:"jpeg",quality:45,captureBeyondViewport:false});for(let i=0;i<r.data.length;i+=30000)console.log("VISUAL_"+name+"_"+(i/30000)+"="+r.data.slice(i,i+30000))};
  for(const width of [320,390,1280]){
   await send("Emulation.setDeviceMetricsOverride",{width,height:820,deviceScaleFactor:1,mobile:false});
   await send("Page.navigate",{url});
   let data;
   for(let i=0;i<60;i++){
    await delay(100);
    const q=await send("Runtime.evaluate",{expression:`(async()=>{if(document.readyState!=="complete"||!document.querySelector("#input"))return null;await document.fonts.ready;const rect=s=>document.querySelector(s).getBoundingClientRect().toJSON();return {width:innerWidth,scroll:document.documentElement.scrollWidth,example:rect(".example-sheet"),action:rect(".example-output div:last-child dd"),panel:rect("#panel"),input:rect("#input"),route:rect("#route-discover"),second:rect("#route-existing"),headline:rect("#hero-title"),primary:[...document.querySelectorAll("button.primary")].filter(b=>b.getBoundingClientRect().height>0).length,routeStyles:["#route-discover","#route-existing"].map(s=>{const c=getComputedStyle(document.querySelector(s));return [c.backgroundColor,c.color,c.borderColor,c.fontSize,c.borderRadius]}),outcomes:rect(".outcome-list"),exampleHeading:getComputedStyle(document.querySelector(".example-sheet h2")).fontSize,headlineSize:getComputedStyle(document.querySelector("#hero-title")).fontSize}})()`,awaitPromise:true,returnByValue:true});
    data=q.result?.value;if(data&&data.width===width)break;
   }
   assert.ok(data,"app did not initialize");assert.equal(data.width,width);
   assert.ok(data.scroll<=width+1,"horizontal overflow at "+width+": "+data.scroll);
   assert.ok(data.action.width>0&&data.action.height>0,"example action missing");
   assert.equal(data.input.height,0,"input must wait for route selection");assert.equal(data.primary,0,"no biased primary at symmetric route selection");assert.deepEqual(data.routeStyles[0],data.routeStyles[1],"route treatments must match");assert.ok(data.headline.top<data.outcomes.top&&data.outcomes.bottom<data.route.top);assert.ok(data.route.bottom<=820&&data.second.bottom<=820);assert.ok(parseFloat(data.headlineSize)>parseFloat(data.exampleHeading));
   assert.ok(data.outcomes.bottom<=820,"actual promised outcomes below first viewport");if(width<=760){assert.ok(data.action.bottom<=1020,"supplementary example action too far below viewport at "+width+": "+data.action.bottom);}
   if(width===390||width===1280)await visual("entry"+width);
   t.diagnostic(JSON.stringify({width,actionBottom:Math.round(data.action.bottom),routeBottom:Math.round(data.second.bottom),visiblePrimary:data.primary,outcomeBottom:Math.round(data.outcomes.bottom),scrollWidth:data.scroll}));
  }

  // Real browser flow on the existing example; no model or personal data.
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:820,deviceScaleFactor:1,mobile:false});
  await send("Page.navigate",{url});
  const evaluate=async(expression)=>{
   const q=await send("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true});
   assert.ok(!q.exceptionDetails,q.exceptionDetails?.exception?.description||q.exceptionDetails?.text);
   return q.result?.value;
  };
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  const click=async(label)=>{
   const ok=await evaluate(`(()=>{const b=[...document.querySelectorAll("#panel button")].find(x=>x.textContent.trim()===${JSON.stringify(label)});if(!b||b.disabled)return false;b.click();return true})()`);
   assert.ok(ok,"missing or disabled button: "+label);
  };
  const fill=async(id,value)=>{
   const ok=await evaluate(`(()=>{let e=document.getElementById(${JSON.stringify(id)});if(!e)return false;e.value=${JSON.stringify(value)};e.dispatchEvent(new Event("input",{bubbles:true}));return true})()`);
   assert.ok(ok,"missing field "+id);
  };
  // A real Tab sequence, rather than programmatic focus after navigation.
  for(let i=0;i<12;i++){
    await send("Input.dispatchKeyEvent",{type:"keyDown",key:"Tab",code:"Tab",windowsVirtualKeyCode:9});
    await send("Input.dispatchKeyEvent",{type:"keyUp",key:"Tab",code:"Tab",windowsVirtualKeyCode:9});
    if(await evaluate('document.activeElement.id==="route-discover"'))break;
  }
  const focus=await evaluate('({id:document.activeElement.id,style:getComputedStyle(document.activeElement).outlineStyle,width:getComputedStyle(document.activeElement).outlineWidth})');
  assert.equal(focus.id,"route-discover",JSON.stringify(focus));assert.equal(focus.style,"solid",JSON.stringify(focus));assert.ok(parseFloat(focus.width)>=2);
  assert.equal(await evaluate('document.querySelector("#intro").dataset.inspect'),"discover");
  assert.equal(await evaluate('document.querySelector("#intro").hidden'),false);
  await send("Input.dispatchKeyEvent",{type:"keyDown",key:" ",code:"Space",windowsVirtualKeyCode:32,text:" "});
  await send("Input.dispatchKeyEvent",{type:"keyUp",key:" ",code:"Space",windowsVirtualKeyCode:32});
  let opened=false;
  for(let i=0;i<20;i++){opened=await evaluate('document.querySelector("#input").getBoundingClientRect().height>0 && document.querySelector("#intro").hidden');if(opened)break;await delay(100)}
  assert.ok(opened,"Space did not activate the focused route");
  const lensState=async()=>evaluate('(()=>{let l=document.querySelector(".clarity-lens");return {view:l.dataset.view,slot:l.dataset.slot,from:l.dataset.from,now:l.querySelector(".clarity-now").textContent,status:[...l.querySelectorAll(".clarity-node")].map(n=>n.dataset.status),labels:[...l.querySelectorAll(".clarity-state")].map(n=>n.textContent),current:l.querySelectorAll("[aria-current=step]").length}})()');
  assert.equal((await lensState()).view,"input");assert.equal((await lensState()).slot,"0");assert.equal((await lensState()).status[0],"unknown");
  await fill("input","משימה");assert.equal((await lensState()).status[0],"reported");assert.equal(await evaluate('document.querySelector(".entry-actions button.primary").disabled'),true);
  await fill("input","");assert.equal((await lensState()).status[0],"unknown");
  await visual("input390");
  await click("לנסות עם דוגמה");
  await visual("discovery390");
  assert.match(await evaluate('document.querySelector(".discovery-bridge").innerText'),/מה סיפרתם שעשיתם/);
  assert.match(await evaluate('document.querySelector(".discovery-bridge").innerText'),/יכולת שאולי כבר יש לכם/);
  // Signature atlas: content and the primary action are immediately available.
  const reveal=await evaluate('(()=>{let b=document.querySelector(".atlas-featured"),p=document.querySelector(".value-card button.primary"),m=b.querySelector(".atlas-source .atlas-mark");return {featured:!!b,animated:b.classList.contains("atlas-reveal"),surface:getComputedStyle(b).backgroundColor,text:getComputedStyle(b).color,opacity:getComputedStyle(b.querySelector(".atlas-source .fact span")).opacity,available:!p.disabled&&p.getBoundingClientRect().height>0,name:getComputedStyle(m).animationName}})()');
  assert.equal(reveal.featured,true);assert.equal(reveal.animated,true);
  assert.equal(reveal.surface,"rgb(246, 246, 249)");assert.equal(reveal.text,"rgb(28, 28, 46)");
  assert.equal(reveal.opacity,"1");assert.equal(reveal.available,true);
  assert.equal(reveal.name,"atlas-node-accent");
  assert.equal(await evaluate('document.querySelector(".clarity-context").open'),false);
  assert.equal(await evaluate('document.querySelectorAll(".decision-fork path").length'),2);
  const firstDirection=await evaluate('Math.round(document.querySelector(".atlas-direction").getBoundingClientRect().top)');
  t.diagnostic("visual discovery first direction top="+firstDirection);
  assert.ok(firstDirection<820,"first opportunity should be visible on reference mobile viewport");
  assert.equal((await lensState()).slot,"1");assert.equal((await lensState()).from,"0");assert.equal((await lensState()).status[1],"candidate");assert.equal((await lensState()).current,1);
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".clarity-cursor")).animationName'),"clarity-travel");
  const animatedDirections=await evaluate('Array.from(document.querySelectorAll(".atlas-featured .atlas-direction"),x=>x.textContent)');
  const animatedDeliverable=await evaluate('document.querySelector(".atlas-featured .service-title").textContent');
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".atlas-source .atlas-mark")).animationName'),"none");
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".atlas-source"),"::after").animationName'),"none");
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".clarity-cursor")).animationName'),"none");
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"no-preference"}]});
  // Semantic atlas: actual evidence, inference, and proposed direction; no invented score.
  for(const width of [320,390,1280]){
   await send("Emulation.setDeviceMetricsOverride",{width,height:820,deviceScaleFactor:1,mobile:false});
   const atlas=await evaluate('(()=>{const x=document.querySelector(".atlas-trace");const steps=[...x.querySelectorAll(".atlas-step")];return {roles:steps.map(s=>s.className),labels:steps.map(s=>s.querySelector("strong").textContent),source:steps[0].innerText,proposal:steps[2].querySelector(".fact span").textContent,marks:steps.map(s=>s.querySelector(".atlas-mark").getAttribute("aria-hidden")),rects:steps.map(s=>s.getBoundingClientRect().toJSON()),scroll:document.documentElement.scrollWidth,columns:getComputedStyle(x).gridTemplateColumns.split(" ").length,branchColumns:getComputedStyle(x.querySelector(".atlas-branches")).gridTemplateColumns.split(" ").length,directions:x.querySelectorAll(".atlas-direction").length,selected:x.querySelectorAll(".atlas-direction.is-selected").length}})()');
   assert.equal(atlas.roles.length,3);
   assert.deepEqual(atlas.labels,["מה סיפרתם שעשיתם","יכולת שאולי כבר יש לכם","כיוון שאפשר לבדוק"]);
   assert.ok(atlas.source.length>30);
   assert.equal(atlas.proposal,await evaluate('document.querySelector(".service-title").textContent'));
   assert.deepEqual(atlas.marks,["true","true","true"]);
   assert.equal(atlas.columns,1);
   assert.equal(atlas.directions,2);assert.equal(atlas.selected,1);
   assert.equal(atlas.branchColumns,width<=760?1:2);
   assert.ok(atlas.rects[0].bottom<=atlas.rects[1].top&&atlas.rects[1].bottom<=atlas.rects[2].top,"experience and inference precede proposal");
   assert.ok(atlas.scroll<=width+1,"atlas overflows at "+width);
   assert.ok(atlas.rects.every(r=>r.width>0&&r.height>0));
  }
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:820,deviceScaleFactor:1,mobile:false});
  await evaluate('document.querySelector(".value-explanation-toggle").open=true');
  const explanation=await evaluate('(()=>{const x=document.querySelector(".value-explanation");return x?{text:x.innerText,visible:x.getBoundingClientRect().height>0,overflow:document.documentElement.scrollWidth>innerWidth+1}:null})()');
  assert.ok(explanation?.visible,"visible explanation missing");
  assert.equal(explanation.overflow,false);
  assert.match(explanation.text,/מה תיארתם מהניסיון שלכם/);
  assert.match(explanation.text,/דרך עבודה אפשרית/);
  assert.match(explanation.text,/שאלה שאפשר לקחת למשימת AI חדשה/);
  assert.match(explanation.text,/מה לבדוק אצל קונה לפני שבונים/);
  assert.match(explanation.text,/השערות לבדיקה/);
  await evaluate('document.querySelector(".transfer-compare").open=true');
  assert.match(await evaluate('document.querySelector(".transfer-pair").innerText'),/מה משותף/);
  assert.equal(await evaluate('document.querySelector(".value-card").querySelectorAll(".service-title").length'),1);
  const beforeInspection=await lensState();
  await evaluate('document.querySelector(".atlas-branches").children[1].dispatchEvent(new PointerEvent("pointerenter",{pointerType:"mouse"}))');
  assert.equal(await evaluate('document.querySelector(".atlas-featured").dataset.inspect'),"other");
  assert.match(await evaluate('document.querySelector(".branch-preview-label").textContent'),/בחינה בלבד/);
  assert.equal(await evaluate('document.querySelector(".atlas-select-label input[value=other]").checked'),false);
  assert.deepEqual(await lensState(),beforeInspection);
  await evaluate('document.querySelector(".atlas-branches").children[1].dispatchEvent(new PointerEvent("pointerleave",{pointerType:"mouse"}))');
  assert.equal(await evaluate('document.querySelector(".atlas-featured").dataset.inspect'),"first");
  // Explicit preview button works without hover, including touch and keyboard activation.
  await evaluate('document.querySelector(".atlas-branches").children[1].querySelector(".branch-inspect").click()');
  assert.equal(await evaluate('document.querySelector(".atlas-branches").children[1].querySelector(".branch-inspect").getAttribute("aria-pressed")'),"true");
  assert.equal(await evaluate('document.querySelector(".atlas-select-label input[value=other]").checked'),false);
  await evaluate('document.querySelector(".atlas-featured").dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))');
  assert.equal(await evaluate('document.querySelector(".atlas-featured").dataset.inspect'),"first");
  assert.equal(await evaluate('document.querySelector(".atlas-branches").children[1].querySelector(".branch-inspect").getAttribute("aria-pressed")'),"false");
  assert.equal(await evaluate('document.querySelectorAll(".atlas-select-label input[type=radio]").length'),2);
  assert.equal(await evaluate('document.querySelectorAll(".atlas-select-label input:checked").length'),1);
  assert.match(await evaluate('document.querySelector(".atlas-selection").textContent'),/הכיוון הראשון/);
  await evaluate('document.querySelector(".atlas-select-label input[value=other]").click()');
  assert.match(await evaluate('document.querySelector(".atlas-selection").textContent'),/ההקשר הנוסף/);
  assert.match(await evaluate('document.querySelector(".atlas-loss").textContent'),/טרם כומת הערך בהקשר החדש/);
  assert.equal(await evaluate('document.querySelector(".atlas-branches").children[1].classList.contains("is-selected")'),true);
  await evaluate('document.querySelector(".atlas-select-label input[value=first]").click()');
  assert.match(await evaluate('document.querySelector(".atlas-selection").textContent'),/הכיוון הראשון/);
  await click("זה מתאים לי, לבדוק הצעה");
  assert.match(await evaluate('document.querySelector(".stage-reason.stage-focus").innerText'),/למה השאלה הזאת/);
  assert.equal((await lensState()).view,"offer");
  await click("זה כיוון שאני רוצה לבדוק");
  assert.equal((await lensState()).view,"support");assert.equal((await lensState()).from,"1");
  await click("כן, יש לי ניסיון רלוונטי שאוכל לספר עליו");
  assert.equal((await lensState()).view,"access");assert.equal((await lensState()).slot,"2");await visual("access390");
  const beforeAccess=await lensState();
  await evaluate('document.querySelectorAll(".journey-question .journey-choice")[1].dispatchEvent(new PointerEvent("pointerenter",{pointerType:"mouse"}))');
  assert.equal(await evaluate('document.querySelector(".clarity-lens").dataset.inspect'),"3");
  assert.match(await evaluate('document.querySelectorAll(".journey-question .journey-choice")[1].querySelector(".choice-consequence").innerText'),/היכרות/);
  assert.deepEqual(await lensState(),beforeAccess);
  await evaluate('document.querySelectorAll(".journey-question .journey-choice")[1].dispatchEvent(new PointerEvent("pointerleave",{pointerType:"mouse"}))');
  assert.equal(await evaluate('document.querySelector(".clarity-lens").hasAttribute("data-inspect")'),false);
  await click("אני מכיר/ה אדם מהקהל שיכול לדבר איתי");
  assert.equal((await lensState()).view,"demand");
  assert.equal(await evaluate('document.querySelector(".journey-question .clarity-secondary").open'),false);
  await click("עדיין אין לי עדות שהבעיה קיימת אצל קונה");
  assert.equal((await lensState()).view,"ready");assert.equal((await lensState()).labels[3],"בירור צורך");await visual("ready390");
  assert.equal(await evaluate('document.querySelector(".clarity-context").open'),false);
  t.diagnostic("visual ready draft top="+await evaluate('Math.round(document.querySelector("#j-outreach").getBoundingClientRect().top)'));
  const result=await evaluate('({text:document.querySelector("#panel").innerText, draft:document.querySelector("#j-outreach")?.value, price:!!document.querySelector("#j-price")})');
  assert.match(result.text,/שיחת בירור או היכרות לפני מכירה/);
  assert.match(result.text,/למה זה הצעד הבא/);
  assert.match(await evaluate('document.querySelector(".next-focus").innerText'),/הצעד הבא שלכם/);
  assert.match(result.text,/טרם דווחה בקשת עזרה או רכישה/);
  assert.match(result.text,/זו התנסות בדוגמה/);
  assert.equal(await evaluate('!!document.querySelector(".field-options")'),false);
  assert.ok(result.draft?.length>20);assert.equal(result.price,false);
  await evaluate('document.querySelector(".journey-map").open=true');
  const list=await evaluate('Array.from(document.querySelectorAll(".visual-map-body .fact"),x=>x.textContent)');
  assert.equal(list.length,10);
  await click("מפה חזותית");
  const map=await evaluate('Array.from(document.querySelectorAll(".visual-map-body .fact"),x=>x.textContent)');
  assert.deepEqual(map,list);
  await click("לערוך את הכיוון");
  await fill("j-buyer","");
  await click("זה כיוון שאני רוצה לבדוק");
  await click("אני רוצה קודם להבין מה הלקוח צריך");
  await click("אין לי עדיין קהל");
  const unknown=await evaluate('({text:document.querySelector("#panel").innerText,draft:!!document.querySelector("#j-outreach"),price:!!document.querySelector("#j-price")})');
  assert.match(await evaluate('document.querySelector(".journey-map").textContent'),/טרם הוגדר קהל ממוקד/);
  assert.equal(unknown.draft,false);assert.equal(unknown.price,false);
  assert.match(unknown.text,/בחרו אדם אחד שכבר נעזר בכם בעבר/);
  assert.match(unknown.text,/עדיין אין קהל ממוקד/);
  await send("Page.navigate",{url});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-discover").click()');
  await fill("input","אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים. למדתי ChatGPT בקורס AI.");
  await evaluate('document.querySelector("#discovery-before").closest("details").open=true');
  await fill("discovery-before","הדרכה בלבד");
  await click("לגלות כיוונים מהניסיון שלי");
  await evaluate('document.querySelector(".field-report").open=true');
  await click("עדיין תקוע/ה בשלב הזה");
  assert.match(await evaluate('document.querySelector(".field-status").textContent'),/שלב 1/);
  await click("זה מתאים לי, לבדוק הצעה");
  await fill("j-aiUse","טיוטת מדריך עם ChatGPT ובדיקה ידנית של התשובות.");
  await click("זה כיוון שאני רוצה לבדוק");
  await click("אני רוצה קודם להבין מה הלקוח צריך");
  await click("אני מכיר/ה אדם מהקהל שיכול לדבר איתי");
  await click("עדיין אין לי עדות שהבעיה קיימת אצל קונה");
  assert.match(await evaluate('document.querySelector("#panel").innerText'),/טיוטת מדריך עם ChatGPT/);
  await evaluate('document.querySelector(".support-basis.clarity-secondary").open=true;document.querySelector(".discovery-reflection").open=true');
  assert.match(await evaluate('document.querySelector(".discovery-reflection").innerText'),/הדרכה בלבד/);
  const draftBefore=await evaluate('document.querySelector("#j-outreach").value');
  await evaluate('(()=>{const s=document.querySelector("#discovery-status");s.value="known";s.dispatchEvent(new Event("change"));return true})()');
  await fill("own-discovery","לא התחדש לי דבר.");
  await fill("discovery-limit","עוד לא בדקתי מול קונה");
  assert.equal(await evaluate('document.querySelector("#j-outreach").value'),draftBefore);
  assert.equal(await evaluate('Boolean(document.querySelector("#j-price"))'),false);
  assert.equal(await evaluate('document.querySelector("#own-discovery").value'),"לא התחדש לי דבר.");
  await click("הכנתי טיוטה, עדיין לא שלחתי");
  assert.match(await evaluate('document.querySelector(".field-status").textContent'),/עדיין לא שלחתי/);
  await click("שלחתי פנייה בפועל");
  const report=await evaluate('document.querySelector(".field-status").textContent');
  assert.match(report,/שלחתי פנייה בפועל/);assert.doesNotMatch(report,/ChatGPT|מנהלי צוות/);
  await send("Page.navigate",{url});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-existing").click()');
  await fill("j-deliverable","מדריך קליטה");await fill("j-pain","שאלות חוזרות");await fill("j-buyer","מנהלי צוות");
  await click("זה כיוון שאני רוצה לבדוק");
  await click("אני רוצה קודם להבין מה הלקוח צריך");
  await click("עדיין אין לי אדם מתאים");
  assert.match(await evaluate('document.querySelector("#panel").innerText'),/בחרו אדם אחד שמכיר את הקהל/);
  assert.equal(await evaluate('!!document.querySelector("#j-price")'),false);
  await evaluate('document.querySelector(".journey-map").open=true');
  assert.match(await evaluate('document.querySelector("#panel").innerText'),/טרם נשאל/);
  await click("לעדכן את מצב הבדיקה");
  await click("אני רוצה קודם לנסות להכין דוגמה");
  assert.match(await evaluate('document.querySelector("#panel").innerText'),/בדיקת יכולת לפני פנייה/);
  assert.equal(await evaluate('!!document.querySelector("#j-outreach")||!!document.querySelector("#j-price")'),false);
  await click("בדקתי דוגמה קטנה בעצמי");
  assert.match(await evaluate('document.querySelector(".field-status").textContent'),/שלב 1/);
  await send("Page.navigate",{url});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-discover").click()');
  await fill("input","כל פעם שהגיע עובד חדש הוא היה בא אליי עם אותן שאלות, אז עשיתי לו דף אחד עם כל מה שצריך לדעת. למדתי ChatGPT.");
  await click("לגלות כיוונים מהניסיון שלי");
  assert.match(await evaluate('document.querySelector(".discovery-bridge").innerText'),/דף אחד/);
  await evaluate('document.querySelector(".recall-more").open=true');
  await fill("recall-extra","זיהיתי פערים בין דוחות וסימנתי חריגים לטיפול.");
  await click("לבדוק אם זה מוסיף כיוון");
  assert.equal(await evaluate('!!document.querySelector(".recall-more")'),false);
  assert.match(await evaluate('document.querySelector(".additional-directions").textContent'),/פערים בין דוחות/);
  await evaluate('document.querySelector(".transfer-compare").open=true;document.querySelector(".atlas-select-label input[value=other]").click()');
  await click("זה מתאים לי, לבדוק הצעה");
  assert.match(await evaluate('document.querySelector("#j-deliverable").value'),/קליטת לקוחות/);
  assert.match(await evaluate('document.querySelector("#j-buyer").value'),/קליטת לקוחות/);
  assert.equal(await evaluate('document.querySelector("#j-aiUse").value'),"");
  // Purpose is explicit, optional, and never grants commercial readiness.
  await send("Page.navigate",{url});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-existing").click()');
  assert.equal(await evaluate('document.querySelector("#j-purpose").value'),"");
  await evaluate('(()=>{const x=document.querySelector("#j-purpose");x.value="offer";x.dispatchEvent(new Event("change"));return true})()');
  assert.equal(await evaluate('[...document.querySelectorAll("#panel button")].find(b=>b.textContent==="לשמור טיוטת שירות ולעצור כאן").disabled'),true);
  await fill("j-deliverable","מדריך קליטה");await fill("j-pain","שאלות חוזרות");
  const saved=await evaluate(`(async()=>{let b=[...document.querySelectorAll("#panel button")].find(b=>b.textContent==="לשמור טיוטת שירות ולעצור כאן");let blob;const u=URL.createObjectURL,c=HTMLAnchorElement.prototype.click;try{URL.createObjectURL=x=>{blob=x;return u.call(URL,x)};HTMLAnchorElement.prototype.click=function(){};b.click();return await blob.text()}finally{URL.createObjectURL=u;HTMLAnchorElement.prototype.click=c}})()`);
  assert.match(saved,/טרם נבדקו צורך, יכולת אספקה או גישה לקונה/);
  assert.equal(await evaluate('!!document.querySelector("#j-price")||!!document.querySelector("#j-outreach")'),false);
  await evaluate('(()=>{const x=document.querySelector("#j-purpose");x.value="practice";x.dispatchEvent(new Event("change"));return true})()');
  assert.equal(await evaluate('[...document.querySelectorAll("#panel button")].find(b=>b.textContent==="לשמור טיוטת שירות ולעצור כאן").hidden'),true);
  await click("זה כיוון שאני רוצה לבדוק");
  assert.match(await evaluate('document.querySelector(".support-basis").innerText'),/בחרתם לבדוק יכולת אספקה/);
  await click("אני רוצה קודם לנסות להכין דוגמה");
  assert.equal(await evaluate('!!document.querySelector("#j-outreach")||!!document.querySelector("#j-price")'),false);
  // A user-authored criterion is optional, local and not treated as evidence.
  await send("Page.navigate",{url});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-discover").click()');
  await fill("input","אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים. למדתי ChatGPT בקורס AI.");
  await click("לגלות כיוונים מהניסיון שלי");
  assert.match(await evaluate('document.querySelector(".judgment-probe label").textContent'),/המדריך או המידע/);
  await evaluate('document.querySelector(".judgment-probe").open=true');
  await fill("judgment-knowledge","עובד חדש ניסה לענות לבד על שאלה בלי לפנות לוותיק.");
  await click("זה מתאים לי, לבדוק הצעה");
  assert.match(await evaluate('document.querySelector(".judgment-review").textContent'),/עובד חדש ניסה לענות לבד/);
  await click("זה כיוון שאני רוצה לבדוק");
  await click("אני רוצה קודם לנסות להכין דוגמה");
  assert.match(await evaluate('document.querySelector(".next-focus").innerText'),/עובד חדש ניסה לענות לבד/);
  assert.equal(await evaluate('!!document.querySelector("#j-outreach")||!!document.querySelector("#j-price")'),false);
  await click("לערוך את הכיוון");
  await fill("j-deliverable","תוצר אחר");
  assert.equal(await evaluate('!!document.querySelector(".judgment-review")'),false);
  // Matched static variant: identical semantic content, no animation or delay.
  await send("Page.navigate",{url:url+"?atlas=static"});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-discover").click()');
  await click("לנסות עם דוגמה");
  assert.equal(await evaluate('document.querySelector(".atlas-featured").classList.contains("atlas-reveal")'),false);
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".clarity-cursor")).animationName'),"none");
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".atlas-source .atlas-mark")).animationName'),"none");
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".atlas-featured .atlas-direction"),x=>x.textContent)'),animatedDirections);
  await click("זה מתאים לי, לבדוק הצעה");
  assert.equal(await evaluate('document.querySelector("#j-deliverable").value'),animatedDeliverable);
  await send("Page.navigate",{url});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-discover").click()');
  await click("קשה להיזכר? תארו מקרה אחד");
  assert.equal((await lensState()).view,"case");
  assert.equal(await evaluate('document.querySelector(".case-input-step[data-key=before]").dataset.focused'),"true");
  await fill("case-before","הצוות שאל שאלות חוזרות");await fill("case-action","אספתי תשובות וכתבתי מדריך");await fill("case-after","לא ידוע אם השתפר");
  assert.equal(await evaluate('document.querySelectorAll(".case-input-step[data-filled=true]").length'),3);
  await click("לראות את מבנה הניסיון שלי");
  assert.equal((await lensState()).view,"caseResult");assert.equal((await lensState()).status[1],"unknown");
  // Resume discovery has one active proposal, with all other directions accessible on demand.
  await send("Page.navigate",{url:url+"?demo=resume"});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector(".quiet-stage"))'))break;await delay(100)}
  assert.equal(await evaluate('document.querySelectorAll(".quiet-stage").length'),1);
  assert.equal(await evaluate('document.querySelector(".quiet-alternatives").open'),false);
  assert.equal(await evaluate('document.querySelectorAll(".quiet-alternative-list button").length'),5);
  assert.equal(await evaluate('document.querySelector(".quiet-stage .quiet-evidence").open'),false);
  assert.match(await evaluate('document.querySelector("#panel").innerText'),/דוגמה להמחשה בלבד/);
  assert.equal(await evaluate('document.querySelectorAll(".quiet-stage button.primary").length'),1);
  assert.equal(await evaluate('document.querySelectorAll(".quiet-stage textarea").length'),1);
  assert.equal(await evaluate('document.querySelectorAll(".quiet-stage .atlas-direction").length'),0);
  assert.equal(await evaluate('document.querySelector(".quiet-source").getBoundingClientRect().height>0'),true);
  assert.match(await evaluate('document.querySelector(".quiet-source").innerText'),/Identified service gaps/);
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".quiet-actions .primary")).backgroundColor'),"rgb(28, 28, 46)");
  assert.equal(await evaluate('document.querySelector(".quiet-source").compareDocumentPosition(document.querySelector(".quiet-title")) & Node.DOCUMENT_POSITION_FOLLOWING'),4);
  assert.equal(await evaluate('document.querySelector(".quiet-stage").dataset.candidate'),"monitor");
  const readyTop=await evaluate('Math.round(document.querySelector(".quiet-actions button").getBoundingClientRect().bottom)');
  t.diagnostic("quiet resume primary bottom="+readyTop);
  assert.ok(readyTop<=820,"primary action should fit in reference mobile viewport");
  await visual("resume390");
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  await fill("quiet-answer","בדקתי נתון נוסף");
  await evaluate('document.querySelector(".quiet-alternatives").open=true;[...document.querySelectorAll(".quiet-alternative-list button")].find(b=>b.textContent.includes("להכשרה של צוותים")).click()');
  assert.equal(await evaluate('document.querySelector(".quiet-stage").dataset.candidate'),"practice");
  assert.match(await evaluate('document.querySelector(".quiet-question label").textContent'),/חוסר ידע לקושי בביצוע/);
  assert.equal(await evaluate('document.querySelector("#quiet-answer").value'),"");
  await evaluate('document.querySelector(".quiet-alternatives").open=true;[...document.querySelectorAll(".quiet-alternative-list button")].find(b=>b.textContent.includes("פערים בין צורך")).click()');
  assert.equal(await evaluate('document.querySelector("#quiet-answer").value'),"בדקתי נתון נוסף");
  await evaluate('document.querySelector(".quiet-stage .quiet-evidence").open=true');
  assert.match(await evaluate('document.querySelector(".quiet-stage .quiet-evidence").innerText'),/לא זוהתה מכאן יכולת AI/);
  await evaluate('document.querySelector(".quiet-alternatives").open=true;[...document.querySelectorAll(".quiet-alternative-list button")].find(b=>b.textContent.includes("הטמעת שינוי")).click()');
  await click("לבדוק את הכיוון הזה");
  await click("זה כיוון שאני רוצה לבדוק");
  assert.equal(await evaluate('[...document.querySelectorAll(".support-options button")].find(b=>b.textContent==="כן, יש לי ניסיון רלוונטי שאוכל לספר עליו").disabled'),true);
  await click("אני רוצה קודם לנסות להכין דוגמה");
  assert.equal(await evaluate('!!document.querySelector("#j-price")||!!document.querySelector("#j-outreach")'),false);
  // Opt-in variant: same source and proposal, visible mechanism, no duplicate.
  await send("Page.navigate",{url:url+"?demo=resume&bridge=1"});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector(".quiet-bridge"))'))break;await delay(100)}
  assert.equal(await evaluate('document.querySelector(".quiet-stage").dataset.candidate'),"monitor");
  assert.equal(await evaluate('document.querySelectorAll(".quiet-bridge").length'),1);
  assert.match(await evaluate('document.querySelector(".quiet-bridge").innerText'),/דרך עבודה אפשרית/);
  assert.equal(await evaluate('document.querySelector(".quiet-bridge").compareDocumentPosition(document.querySelector(".quiet-title")) & Node.DOCUMENT_POSITION_FOLLOWING'),4);
  assert.equal(await evaluate('document.querySelector(".quiet-stage .quiet-evidence").open'),false);
  assert.equal(await evaluate('document.querySelector(".quiet-stage .quiet-evidence").textContent.includes("דרך עבודה אפשרית")'),false);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  t.diagnostic("bridge primary bottom="+await evaluate('Math.round(document.querySelector(".quiet-actions button").getBoundingClientRect().bottom)'));
  await visual("resume-bridge390");
  await click("לבדוק את הכיוון הזה");
  assert.ok(await evaluate('Boolean(document.querySelector("#j-deliverable"))'));
  await send("Page.navigate",{url:url+"?demo=resume"});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector(".quiet-stage"))'))break;await delay(100)}
  assert.equal(await evaluate('document.querySelectorAll(".quiet-bridge").length'),0);
  // Five local wins: use the ordinary landing example and its actual journey.
  await send("Page.navigate",{url:url+"?aarrr=1"});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector(".example-try"))'))break;await delay(100)}
  assert.equal(await evaluate('document.querySelector(".example-try").getBoundingClientRect().height>=44'),true);
  await visual("five-acquisition390");
  await evaluate('document.querySelector(".example-try").click()');
  assert.equal(await evaluate('document.querySelector("#intro").hidden'),true);
  assert.ok(await evaluate('document.querySelectorAll(".five-ai-choice").length>=2'));
  assert.equal(await evaluate('document.querySelector(".five-ai input:checked").value'),"");
  assert.equal(await evaluate('document.querySelector(".atlas-variants select")===null'),true);
  await evaluate('document.querySelector(".five-ai input:not([value=\\"\\"])").click()');
  assert.ok(await evaluate('document.querySelector(".five-ai input:checked").value'));
  await evaluate('document.querySelector(".five-ai input[value=\\"\\"]").click()');
  assert.equal(await evaluate('document.querySelector(".five-ai input:checked").value'),"");
  await visual("five-activation390");
  assert.ok(await evaluate('Boolean(document.querySelector(".five-own button"))'));
  await click("לנסות עם הניסיון שלי");
  assert.equal(await evaluate('document.querySelector("#input").value'),"");
  await click("לנסות עם דוגמה");

  await click("זה מתאים לי, לבדוק הצעה");
  await click("זה כיוון שאני רוצה לבדוק");
  await click("אני רוצה קודם לנסות להכין דוגמה");
  assert.ok(await evaluate('document.querySelector(".five-next button").getBoundingClientRect().height>=44'));
  assert.equal(await evaluate('document.querySelector(".five-plan button").disabled'),true);
  await fill("five-day","2099-01-02");
  await fill("five-time","10:30");
  assert.equal(await evaluate('document.querySelector(".five-plan button").disabled'),false);
  assert.match(await evaluate('document.querySelector(".five-share-preview").textContent'),/כלי חינמי/);
  assert.match(await evaluate('document.querySelector(".five-handoff h3").textContent'),/לתרגל/);

  assert.ok(await evaluate('document.querySelector(".five-share button").getBoundingClientRect().height>=44'));
  assert.ok(await evaluate('document.querySelector(".five-contact").href.startsWith("https://wa.me/")'));
  assert.equal(await evaluate('!!document.querySelector("#j-price")||!!document.querySelector("#j-outreach")'),false);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  await evaluate('document.querySelector(".five-next").scrollIntoView({block:"start"})');
  await visual("five-retention390");
  await evaluate('document.querySelector(".five-share").scrollIntoView({block:"start"})');
  await visual("five-referral-revenue390");
  await send("Page.navigate",{url:url+"?demo=resume&aarrr=1"});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector(".quiet-bridge"))'))break;await delay(100)}
  assert.ok(await evaluate('document.querySelector(".quiet-bridge").getBoundingClientRect().height>0'));
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  await send("Page.navigate",{url});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  assert.equal(await evaluate('Boolean(document.querySelector(".example-try"))'),false);
  // Independent semantic-ownership and local research flags; no forced interaction.
  await send("Page.navigate",{url:url+"?demo=resume&ownership=1&research=1&gate=1"});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector(".ownership-control textarea"))'))break;await delay(100)}
  assert.ok(await evaluate('Boolean(document.querySelector(".local-research input"))'));
  assert.equal(await evaluate('document.querySelector(".local-research input").checked'),false);
  await evaluate('document.querySelector(".local-research input").click()');
  assert.equal(await evaluate('document.querySelector(".local-research button").disabled'),false);
  const ownId=await evaluate('document.querySelector(".ownership-control textarea").id');
  await fill(ownId,"לזהות פערי הבנה של עובדים");
  assert.equal(await evaluate('document.querySelector(".quiet-actions button").disabled'),true);
  await evaluate('document.querySelector(".ownership-control input[value=reframe]").click()');
  await click("להגדיר כיוון לפי ההבחנה שלי");
  assert.equal(await evaluate('document.querySelector("#j-deliverable").value'),"");
  assert.equal(await evaluate('document.querySelector("#j-pain").value'),"");
  assert.equal(await evaluate('document.querySelector("#j-buyer").value'),"");
  assert.match(await evaluate('document.querySelector(".journey-question").textContent'),/לזהות פערי הבנה של עובדים/);
  assert.equal(await evaluate('document.querySelector(".journey-question button.primary").disabled'),true);
  await fill("j-deliverable","בדיקת הדרכה אחת");
  await fill("j-pain","עובדים מתקשים לבצע פעולה");
  await click("זה כיוון שאני רוצה לבדוק");
  assert.equal(await evaluate('[...document.querySelectorAll(".support-options button")].find(b=>b.textContent==="כן, יש לי ניסיון רלוונטי שאוכל לספר עליו").disabled'),true);
  await click("אני רוצה קודם לנסות להכין דוגמה");
  assert.match(await evaluate('document.querySelector(".action-gate").textContent'),/אין מספיק מידע/);
  assert.equal(await evaluate('!!document.querySelector("#j-price")||!!document.querySelector("#j-outreach")'),false);
  await evaluate('document.querySelector(".local-research input").click()');
  assert.equal(await evaluate('document.querySelector(".local-research button").disabled'),true);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  await send("Page.navigate",{url:url+"?demo=resume&ownership=1"});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector(".ownership-control textarea"))'))break;await delay(100)}
  const sameId=await evaluate('document.querySelector(".ownership-control textarea").id');
  const oldOffer=await evaluate('document.querySelector(".quiet-offer").textContent');
  await fill(sameId,"הגדרה מדויקת יותר");
  await evaluate('document.querySelector(".ownership-control input[value=same]").click()');
  await click("לבדוק את הכיוון הזה");
  assert.equal(await evaluate('document.querySelector("#j-deliverable").value'),oldOffer);
  assert.match(await evaluate('document.querySelector(".journey-question").textContent'),/הגדרה מדויקת יותר/);
  assert.equal(await evaluate('Boolean(document.querySelector(".local-research"))'),false);
  await send("Page.navigate",{url:url+"?demo=resume"});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector(".quiet-stage"))'))break;await delay(100)}
  assert.equal(await evaluate('Boolean(document.querySelector(".ownership-control"))'),false);
  await send("Page.navigate",{url:url+"?demo=resume&ownership=1&remap=1&access=1"});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector(".ownership-control textarea"))'))break;await delay(100)}
  await fill(await evaluate('document.querySelector(".ownership-control textarea").id'),"לזהות פערי הבנה של עובדים");
  await evaluate('document.querySelector(".ownership-control input[value=reframe]").click()');
  await click("להגדיר כיוון לפי ההבחנה שלי");
  assert.ok(await evaluate('document.querySelectorAll(".remap-option").length>=1'));
  assert.equal(await evaluate('document.querySelector("#j-deliverable").value'),"");
  await click("להשתמש בטיוטה הזאת");
  assert.ok(await evaluate('document.querySelector("#j-deliverable").value.length>0'));
  assert.ok(await evaluate('document.querySelector("#j-buyer").value.length>0'));
  assert.match(await evaluate('document.querySelector(".journey-question").textContent'),/לזהות פערי הבנה של עובדים/);
  await evaluate('document.querySelector(".early-access").open=true;document.querySelector(".early-access input[value=direct]").click()');
  assert.equal(await evaluate('document.querySelector(".early-access input:checked").value'),"direct");
  await fill("j-buyer","מנהלי צוותים אחרים");
  assert.equal(await evaluate('document.querySelector(".early-access input:checked").value'),"unknown");
  await evaluate('document.querySelector(".early-access input[value=intro]").click()');
  await click("זה כיוון שאני רוצה לבדוק");
  assert.equal(await evaluate('[...document.querySelectorAll(".support-options button")].find(b=>b.textContent==="כן, יש לי ניסיון רלוונטי שאוכל לספר עליו").disabled'),true);
  await click("אני רוצה קודם להבין מה הלקוח צריך");
  assert.equal(await evaluate('document.querySelector(".journey-question").dataset.gap'),"ready");
  assert.equal(await evaluate('!!document.querySelector("#j-price")'),false);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  // Reuse an action already taken for the same offer, without promoting commercial evidence.
  await send("Page.navigate",{url:url+"?demo=resume&history=1"});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector(".quiet-stage"))'))break;await delay(100)}
  await click("לבדוק את הכיוון הזה");
  await click("זה כיוון שאני רוצה לבדוק");
  await click("אני רוצה קודם להבין מה הלקוח צריך");
  await click("אני מכיר/ה אדם מהקהל שיכול לדבר איתי");
  assert.equal(await evaluate('document.querySelector(".journey-question").dataset.gap'),"demand");
  await evaluate('document.querySelector(".prior-action").open=true;document.querySelector("#prior-purpose").value="feedback";document.querySelector("#prior-purpose").dispatchEvent(new Event("change"))');
  await click("לעדכן לפי הפנייה שכבר ביצעתי");
  assert.equal(await evaluate('document.querySelector(".journey-question").dataset.gap'),"ready");
  assert.match(await evaluate('document.querySelector(".next-focus").textContent'),/מה ביקשתם מהם ומה חזר/);
  assert.equal(await evaluate('!!document.querySelector("#j-price")||!!document.querySelector("#j-outreach")'),false);
  await evaluate('document.querySelector("#prior-response").value="declined"');
  await click("לעדכן לפי הפנייה שכבר ביצעתי");
  assert.match(await evaluate('document.querySelector(".next-focus").textContent'),/כבדו את הסירוב/);
  await click("לבטל את הדיווח ולחזור לבדיקה הרגילה");
  assert.equal(await evaluate('document.querySelector(".journey-question").dataset.gap'),"demand");
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  // No lexical match: abstain rather than rank unrelated offers, but preserve input.
  await send("Page.navigate",{url});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-discover").click()');
  await click("קשה להיזכר? תארו מקרה אחד");
  await fill("case-before","הכלי היה כבד מדי");
  await fill("case-action","שקלתי את הכלי ושייפתי אותו");
  await fill("case-after","הוא היה קל יותר");
  await click("לראות את מבנה הניסיון שלי");
  await fill("case-buyer","סדנאות נגרות");
  await fill("case-own","אני יכול לעזור לסדנאות נגרות במצב של כלי כבד באמצעות שיוף");
  await click("לגבש הצעה מהניסיון הזה");
  assert.ok(await evaluate('Boolean(document.querySelector(".case-unmatched"))'));
  assert.equal(await evaluate('document.querySelectorAll(".journey-choice").length'),0);
  await click("להגדיר תוצר לפי המקרה שלי");
  assert.equal(await evaluate('document.querySelector("#j-deliverable").value'),"");
  assert.equal(await evaluate('document.querySelector("#j-buyer").value'),"סדנאות נגרות");
  assert.match(await evaluate('document.querySelector(".journey-question").textContent'),/באמצעות שיוף/);
  assert.equal(await evaluate('document.querySelector(".journey-question button.primary").disabled'),true);
  await fill("j-deliverable","בדיקת כלי אחד");
  await click("זה כיוון שאני רוצה לבדוק");
  assert.equal(await evaluate('document.querySelector(".journey-question").dataset.gap'),"support");
  // Spoken input: correction must not promote an earlier retracted action.
  const reportedAction="אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים.";
  await send("Page.navigate",{url});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-discover").click()');
  await fill("input",reportedAction+" רגע, לא אני.");
  await evaluate('document.querySelector("#panel button.primary").click()');
  assert.match(await evaluate('document.querySelector(".spoken-review").textContent'),/רגע, לא אני/);
  await click("לדייק את הפעולה שלי");
  assert.equal(await evaluate('document.querySelector("#case-action").value'),"");
  assert.match(await evaluate('document.querySelector(".case-original").textContent'),/רגע, לא אני/);
  await send("Page.navigate",{url});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-discover").click()');
  await fill("input","המנהל שלי עשה את המצגת. "+reportedAction);
  await evaluate('document.querySelector("#panel button.primary").click()');
  await click("להשתמש במשפט כטיוטה למקרה");
  assert.equal(await evaluate('document.querySelector("#case-action").value'),reportedAction);
  assert.equal(await evaluate('document.querySelector("#case-before").value'),"");
  assert.equal(await evaluate('document.querySelector("#case-after").value'),"");
  assert.equal(await evaluate('document.querySelector(".case-form button.primary").disabled'),true);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  // Illustrative claims cannot become capabilities; explicitly ordered unfamiliar
  // experience is kept verbatim and does not require typing the three fields again.
  await send("Page.navigate",{url});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-discover").click()');
  await fill("input","נניח ש"+reportedAction);
  await evaluate('document.querySelector("#panel button.primary").click()');
  assert.match(await evaluate('document.querySelector(".spoken-review").textContent'),/האם זה קרה בפועל/);
  await click("לתאר מה קרה בפועל");
  assert.equal(await evaluate('document.querySelector("#case-action").value'),"");
  await send("Page.navigate",{url});
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-discover").click()');
  const spokenCase=["לפני כן הכלי היה כבד.","הכנתי כלי עבודה חדש.","אחר כך הוא היה קל יותר."];
  await fill("input",spokenCase.join(" "));
  await evaluate('document.querySelector("#panel button.primary").click()');
  await click("להמשיך מהמקרה שכבר תיארתי");
  assert.deepEqual(await evaluate('["before","action","after"].map(k=>document.querySelector("#case-"+k).value)'),spokenCase);
  assert.equal(await evaluate('document.querySelector(".case-form button.primary").disabled'),false);
  await click("לראות את מבנה הניסיון שלי");
  assert.match(await evaluate('document.querySelector(".case-steps").textContent'),/הכלי היה כבד/);
  await click("לגבש הצעה מהניסיון הזה");
  assert.ok(await evaluate('Boolean(document.querySelector(".case-unmatched"))'));
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  // Actual opt-in service bridge; independent continuation has no contact link.
  await send("Page.navigate",{url:url+"?service=1"});
  for(let i=0;i<60;i++){if(await evaluate('document.readyState==="complete" && location.search==="?service=1" && Boolean(document.querySelector("#input"))'))break;await delay(100)}
  assert.equal(await evaluate('location.search==="?service=1" && Boolean(document.querySelector("#input"))'),true);
  await evaluate('document.querySelector("#route-existing").click()');
  await fill("j-deliverable","מדריך קליטה");await fill("j-pain","שאלות חוזרות");await fill("j-buyer","מנהלי צוות");
  await click("זה כיוון שאני רוצה לבדוק");
  await click("אני רוצה קודם לנסות להכין דוגמה");
  await evaluate('document.querySelector(".service-bridge").closest("details").open=true');
  assert.match(await evaluate('document.querySelector("#service-brief").value'),/מדריך קליטה/);
  assert.equal(await evaluate('document.querySelectorAll(".service-bridge a.contact-button").length'),0);
  await evaluate('(()=>{const s=document.querySelector("#service-focus");s.value="pricing";s.dispatchEvent(new Event("change"))})()');
  assert.match(await evaluate('document.querySelector("#service-brief").value'),/היקף ותמחור/);
  assert.doesNotMatch(await evaluate('decodeURIComponent(document.querySelector(".service-bridge a.contact-button").href)'),/מדריך קליטה|מנהלי צוות|שאלות חוזרות/);
  await fill("service-brief","my edited draft");
  await evaluate('(()=>{const s=document.querySelector("#service-focus");s.value="none";s.dispatchEvent(new Event("change"))})()');
  assert.equal(await evaluate('document.querySelector("#service-brief").value'),"my edited draft");
  assert.equal(await evaluate('document.querySelectorAll(".service-bridge a.contact-button").length'),0);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  await send("Page.navigate",{url:url+"?advantage=1"});
  for(let i=0;i<60;i++){if(await evaluate('document.readyState==="complete" && location.search==="?advantage=1" && Boolean(document.querySelector("#input"))'))break;await delay(100)}
  assert.match(await evaluate('document.querySelector("#hero-title").textContent'),/לבדל/);
  await evaluate('document.querySelector("#route-existing").click()');
  await fill("j-deliverable","מדריך קליטה");await fill("j-pain","שאלות חוזרות");await fill("j-buyer","מנהלי צוות");
  await evaluate('(()=>{const s=document.querySelector("#advantage-goal");s.value="niche";s.dispatchEvent(new Event("change"))})()');
  await click("זה כיוון שאני רוצה לבדוק");
  await click("אני רוצה קודם לנסות להכין דוגמה");
  assert.match(await evaluate('document.querySelector(".advantage-content label").textContent'),/ידעתם/);
  await fill("advantage-answer","ידעתי להבחין בין שאלות חוזרות לחריגות");
  await click("להמשיך לבדיקה הבאה");
  assert.match(await evaluate('document.querySelector(".advantage-content label").textContent'),/AI/);
  await fill("advantage-answer","טיוטת תשובות עם בדיקה אנושית");
  await click("להמשיך לבדיקה הבאה");
  assert.match(await evaluate('document.querySelector(".advantage-content label").textContent'),/כלי AI כללי/);
  await fill("advantage-answer","השוואה למדריך כללי");
  await click("להמשיך לבדיקה הבאה");
  assert.match(await evaluate('document.querySelector(".advantage-content").textContent'),/בחרו קונה אפשרי אחד/);
  await evaluate('(()=>{const s=document.querySelector("#advantage-goal");s.value="improve";s.dispatchEvent(new Event("change"))})()');
  assert.match(await evaluate('document.querySelector(".advantage-content label").textContent'),/ידעתם/);
  assert.equal(await evaluate('!!document.querySelector("#j-price")||!!document.querySelector("#j-outreach")'),false);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  await send("Page.navigate",{url:url+"?advantage=1&review=1"});
  for(let i=0;i<60;i++){if(await evaluate('document.readyState==="complete" && location.search==="?advantage=1&review=1" && Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-existing").click()');
  await fill("j-deliverable","מדריך קליטה");await fill("j-pain","שאלות חוזרות");await fill("j-buyer","מנהלי צוות");
  await evaluate('(()=>{const s=document.querySelector("#advantage-goal");s.value="niche";s.dispatchEvent(new Event("change"))})()');
  await click("זה כיוון שאני רוצה לבדוק");
  await click("אני רוצה קודם לנסות להכין דוגמה");
  await evaluate('document.querySelector(".decision-review").open=true');
  await evaluate('(()=>{for(const [id,v] of [["review-evidence","observed"],["review-level","goal"],["review-goal","improve"]]){const s=document.getElementById(id);s.value=v;s.dispatchEvent(new Event("change"))}})()');
  await fill("review-note","קונה אמר שהחלופה מספיקה");
  await click("לאשר את ההכרעה ולעדכן");
  assert.equal(await evaluate('document.querySelector("#advantage-goal").value'),"improve");
  assert.equal(await evaluate('document.querySelector("#j-deliverable").value'),"");
  assert.equal(await evaluate('document.querySelector("#j-buyer").value'),"");
  assert.match(await evaluate('document.querySelector(".decision-review-history").textContent'),/קונה אמר שהחלופה מספיקה/);
  assert.equal(await evaluate('!!document.querySelector("#j-price")||!!document.querySelector("#j-outreach")'),false);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  await send("Page.navigate",{url:url+"?portfolio=1"});
  for(let i=0;i<60;i++){if(await evaluate('document.readyState==="complete" && location.search==="?portfolio=1" && Boolean(document.querySelector("#input"))'))break;await delay(100)}
  assert.match(await evaluate('document.querySelector("#route-discover").textContent'),/כיוונים נוספים/);
  await evaluate('document.querySelector("#route-discover").click()');
  await fill("input","אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים. למדתי ChatGPT בקורס AI.");
  await evaluate('document.querySelector("#panel button.primary").click()');
  assert.equal(await evaluate('document.querySelectorAll(".portfolio-card").length'),2);
  assert.equal(await evaluate('[...document.querySelectorAll(".portfolio-economics")].every(x=>!x.open)'),true);
  await evaluate('document.querySelectorAll(".portfolio-card")[1].querySelector(":scope > button").click()');
  assert.equal(await evaluate('document.querySelector(".portfolio-selected .atlas-direction input[value=other]").checked'),true);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  // Guided route: goal, one question at a time, real case, local evidence, skip and revision.
  await send("Page.navigate",{url:url+"?guided=1&portfolio=1"});
  for(let i=0;i<60;i++){if(await evaluate('document.readyState==="complete" && location.search==="?guided=1&portfolio=1" && Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-discover").click()');
  await click("הכנסה נוספת");
  await fill("guide-answer","עבדתי במוקד שירות");await click("להמשיך");
  await fill("guide-answer","עובדים חדשים היו שואלים שוב ושוב אותן שאלות.");await click("להמשיך");
  await fill("guide-answer","אספתי תשובות.");await click("להמשיך");
  await fill("guide-answer","נוצר מדריך לעובדים.");await click("להמשיך");
  assert.equal(await evaluate('document.querySelector(".guided-question").dataset.guide'),"ai");
  await fill("guide-answer","למדתי ChatGPT");await click("להמשיך");
  await click("לא יודע/ת או לדלג");
  await fill("guide-answer","ארבע שעות בשבוע");await click("להמשיך");
  assert.ok(await evaluate('document.querySelectorAll(".portfolio-card").length>0'));
  assert.match(await evaluate('document.querySelector("#panel").textContent'),/ארבע שעות בשבוע/);
  await evaluate('document.querySelector(".portfolio-card > button").click()');
  await click("זה מתאים לי, לבדוק הצעה");
  assert.ok(await evaluate('Boolean(document.querySelector("#j-beneficiary"))'));
  assert.equal(await evaluate('!!document.querySelector("#j-price")||!!document.querySelector("#j-outreach")'),false);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  await send("Page.navigate",{url:url+"?guided=1"});
  for(let i=0;i<60;i++){if(await evaluate('document.readyState==="complete" && location.search==="?guided=1" && Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-discover").click()');await click("שיפור בעבודה הנוכחית");
  for(let i=0;i<7&&await evaluate('Boolean(document.querySelector(".guided-question"))');i++)await click("לא יודע/ת או לדלג");
  assert.equal(await evaluate('document.querySelectorAll(".portfolio-card").length'),0);
  assert.match(await evaluate('document.querySelector("#panel h2").textContent'),/לשפר או לתרגל/);
  // Opt-in low-friction path: no repeated offer fields, demand test is not readiness.
  await send("Page.navigate",{url:url+"?guided=1&portfolio=1&ease=1"});
  for(let i=0;i<60;i++){if(await evaluate('document.readyState==="complete"&&location.search==="?guided=1&portfolio=1&ease=1"&&Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-discover").click()');
  await evaluate('[...document.querySelectorAll(".easy-choice")].find(b=>b.querySelector("strong").textContent==="הכנסה נוספת").click()');
  await fill("guide-answer","עבדתי במוקד שירות");await click("להמשיך");
  assert.equal(await evaluate('document.querySelector(".guided-question").dataset.guide'),"action");
  await fill("guide-answer","אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים.");await click("להמשיך");
  assert.equal(await evaluate('document.querySelector(".guided-question").dataset.guide'),"ai");
  await fill("guide-answer","למדתי ChatGPT");await click("להמשיך");
  assert.ok(await evaluate('document.querySelectorAll(".portfolio-card").length>0'));
  await evaluate('document.querySelector(".portfolio-card > button").click()');
  assert.match(await evaluate('document.querySelector("#panel h2").textContent'),/מה הייתם רוצים לבדוק קודם/);
  assert.equal(await evaluate('document.querySelectorAll("#j-deliverable,#j-pain,#j-buyer,#j-aiUse,#j-beneficiary").length'),0);
  assert.equal(await evaluate('document.querySelectorAll(".easy-choice").length'),2);
  await evaluate('[...document.querySelectorAll(".easy-choice")].find(b=>b.querySelector("strong").textContent==="לנסות להכין דוגמה").click()');
  assert.match(await evaluate('document.querySelector(".next-focus").textContent'),/הצעד הבא שלכם/);
  assert.equal(await evaluate('!!document.querySelector("#j-price")||!!document.querySelector("#j-outreach")'),false);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  await click("לחזור לאפשרויות אחרות");
  assert.ok(await evaluate('document.querySelectorAll(".portfolio-card").length>0'));
  await evaluate('document.querySelector(".portfolio-card > button").click()');
  await evaluate('[...document.querySelectorAll(".easy-choice")].find(b=>b.querySelector("strong").textContent==="לבדוק אם יש לזה ביקוש").click()');
  assert.equal(await evaluate('document.querySelector(".journey-question").dataset.gap'),"access");
  await evaluate('[...document.querySelectorAll(".easy-choice")].find(b=>b.querySelector("strong").textContent==="עדיין אין לי אדם מתאים").click()');
  assert.equal(await evaluate('!!document.querySelector("#j-price")'),false);
  await send("Page.navigate",{url:url+"?ease=1"});
  for(let i=0;i<60;i++){if(await evaluate('document.readyState==="complete"&&location.search==="?ease=1"&&Boolean(document.querySelector("#input"))'))break;await delay(100)}
  await evaluate('document.querySelector("#route-existing").click()');
  await fill("easy-situation","אנשים מבזבזים זמן על שאלות חוזרות");await click("לבדוק אם באמת יש צורך");
  assert.match(await evaluate('document.querySelector("#panel h2").textContent'),/נבדוק אם הבעיה קיימת/);
  assert.equal(await evaluate('!!document.querySelector("#j-price")||!!document.querySelector("#j-outreach")'),false);
  await click("לנסח הצעה בהמשך");
  assert.equal(await evaluate('document.querySelector("#j-pain").value'),"אנשים מבזבזים זמן על שאלות חוזרות");
  assert.equal(await evaluate('document.querySelector("#j-deliverable").value'),"");
  // Calibrated preview, retained constraints, no-contact branch, first-result feedback.
  await send("Page.navigate",{url:url+"?guided=1&portfolio=1&ease=1&calibrate=1"});
  for(let i=0;i<60;i++){if(await evaluate('document.readyState==="complete"&&location.search==="?guided=1&portfolio=1&ease=1&calibrate=1"&&Boolean(document.querySelector("#input"))'))break;await delay(100)}
  assert.match(await evaluate('document.querySelector("#hero-title").textContent'),/הניסיון שכבר יש לכם/);
  await evaluate('document.querySelector("#route-discover").click()');
  await evaluate('[...document.querySelectorAll(".easy-choice")].find(b=>b.querySelector("strong").textContent==="הכנסה נוספת").click()');
  await fill("guide-answer","עבדתי במוקד שירות");await click("להמשיך");
  await fill("guide-answer","אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים.");await click("להמשיך");
  await fill("guide-answer","למדתי ChatGPT");await click("להמשיך");
  assert.equal(await evaluate('document.querySelector(".guided-question").dataset.guide'),"constraints");
  await evaluate('[...document.querySelectorAll(".easy-choice")].find(b=>b.querySelector("strong").textContent==="לא רוצה לפנות לאנשים כרגע").click()');
  assert.ok(await evaluate('document.querySelectorAll(".calibration-compare").length>0'));
  await evaluate('document.querySelector(".portfolio-card > button").click()');
  assert.equal(await evaluate('document.querySelectorAll(".easy-choice").length'),1);
  await evaluate('document.querySelector(".easy-choice").click()');
  assert.equal(await evaluate('!!document.querySelector("#j-outreach")||!!document.querySelector("#j-price")'),false);
  await evaluate('document.querySelector(".field-report").open=true');
  await click("בדקתי דוגמה קטנה בעצמי");
  assert.match(await evaluate('document.querySelector(".next-focus").textContent'),/כבר דיווחתם שהכנתם דוגמה/);
  assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
  await click("לחזור לאפשרויות אחרות");
  assert.match(await evaluate('document.querySelector("#panel").textContent'),/לא רוצה לפנות לאנשים כרגע/);
  // Fixed synthetic review states, real rendering, no fake submission.
  const pilotURL=url+"?guided=1&portfolio=1&ease=1&calibrate=1&pilot=1";
  await send("Page.navigate",{url:pilotURL});
  for(let i=0;i<60;i++){if(await evaluate('document.readyState==="complete"&&Boolean(document.querySelector("#pilot-examples"))'))break;await delay(100)}
  assert.equal(await evaluate('document.querySelectorAll("#pilot-examples button").length'),4);
  await evaluate('document.querySelector("#pilot-examples button").click()');
  assert.equal(await evaluate('document.querySelector(".pilot-nav").dataset.pilotStep'),"goal");
  await click("הבא");
  assert.equal(await evaluate('document.querySelector(".pilot-nav").dataset.pilotStep'),"role");
  assert.equal(await evaluate('document.querySelector("#guide-answer").disabled'),true);
  await click("לנסות עם הניסיון שלי");
  assert.equal(await evaluate('!!document.querySelector(".pilot-nav")'),false);
  assert.equal(await evaluate('document.querySelector(".guided-question").dataset.guide'),"goal");
  const shotdir=process.env.COMPASS_REVIEW_SCREENSHOTS;if(shotdir)mkdirSync(shotdir,{recursive:true});
  for(const width of [390,1280]){
   await send("Emulation.setDeviceMetricsOverride",{width,height:820,deviceScaleFactor:1,mobile:false});
   await send("Page.navigate",{url:pilotURL+"&inspect=1"});
   for(let i=0;i<60;i++){if(await evaluate('document.readyState==="complete"&&Boolean(document.querySelector(".pilot-nav select"))'))break;await delay(100)}
   const count=await evaluate('document.querySelector(".pilot-nav select").options.length');assert.ok(count>=19);
   for(let i=0;i<count;i++){
    const step=await evaluate('(()=>{const s=document.querySelector(".pilot-nav select");s.value="'+i+'";s.dispatchEvent(new Event("change"));return document.querySelector(".pilot-nav").dataset.pilotStep})()');
    assert.ok(await evaluate('document.querySelector("#panel h2").textContent.length>0'),step);
    assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),step+" overflow at "+width);
    if(shotdir){const r=await send("Page.captureScreenshot",{format:"jpeg",quality:70,captureBeyondViewport:false});writeFileSync(join(shotdir,width+"-"+step+".jpg"),Buffer.from(r.data,"base64"));}
   }
   await evaluate('(()=>{const s=document.querySelectorAll(".pilot-nav select")[1];s.value="cooling";s.dispatchEvent(new Event("change"));const step=document.querySelector(".pilot-nav select");step.value=String(step.options.length-1);step.dispatchEvent(new Event("change"));})()');
   assert.match(await evaluate('document.querySelector("#panel").textContent'),/הכללים המקומיים עדיין לא זיהו/);
  }
  t.diagnostic("browser journey passed: single proposal, optional alternatives, independent drafts, source disclosure, safe practice and original flows");
 }finally{ws?.close();proc.kill("SIGTERM");await new Promise(r=>server.close(r));await delay(250);try{rmSync(profile,{recursive:true,force:true})}catch{}}
});
