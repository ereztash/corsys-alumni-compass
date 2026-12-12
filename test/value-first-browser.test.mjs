import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync,mkdtempSync,rmSync,statSync} from "node:fs";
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
  // New attention pilot: isolated flag, local flow and actual Chromium layout.
  const uxUrl=url+"?ux=1";
  const navigateUx=async(target)=>{await send("Page.navigate",{url:target});for(let i=0;i<100;i++){if(await evaluate(`location.href===${JSON.stringify(target)}&&document.readyState==="complete"&&document.documentElement?.dataset.uxPilot==="1"&&Boolean(document.querySelector("#input"))`))return;await delay(100)}throw Error("UX navigation did not complete: "+target);};
  const inventory=async(name)=>{const data=await evaluate(`(()=>{const root=document.querySelector("#panel");const host=root.hidden?document.querySelector(".hero-copy"):root;const visible=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=="hidden";const controls=[...host.querySelectorAll("button,summary,a,input,textarea,select")].filter(visible);const primary=controls.filter(e=>e.matches("button.primary"));return {view:root.hidden?"landing":root.dataset.designView,controls:controls.length,primary:primary.length,headings:[...host.querySelectorAll("h1,h2,h3")].filter(visible).length,disclosures:controls.filter(e=>e.tagName==="SUMMARY").length,hiddenLeaks:[...host.querySelectorAll("[hidden]")].filter(visible).length,unlabeled:controls.filter(e=>e.matches("textarea,input:not([type=file]),select")&&!e.labels?.length&&!e.getAttribute("aria-label")&&!e.getAttribute("aria-labelledby")).length,overflow:document.documentElement.scrollWidth>innerWidth+1,primaryBottom:primary.length?Math.round(primary[0].getBoundingClientRect().bottom):null};})()`);t.diagnostic("ATOM_INVENTORY "+name+" "+JSON.stringify(data));assert.equal(data.hiddenLeaks,0);assert.equal(data.overflow,false);return data;};
  for(const width of [320,390,1280]){
    await send("Emulation.setDeviceMetricsOverride",{width,height:820,deviceScaleFactor:1,mobile:false});
    await navigateUx(uxUrl+"&w="+width);
    assert.equal(await evaluate('document.documentElement.dataset.uxPilot'),"1");
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
    assert.match(await evaluate('document.querySelector("#hero-title").textContent'),/מה אפשר להציע/);
    assert.equal(await evaluate('document.querySelector(".entry-routes button").id'),"route-existing");
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".route-copy strong")).fontSize'),"17px");
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".route-symbol")).display'),"none");
    assert.equal(await evaluate('document.querySelectorAll(".journey-overview .journey-stations li").length'),4);
    assert.equal(await evaluate('document.querySelector(".entry-routes").compareDocumentPosition(document.querySelector(".journey-overview")) & Node.DOCUMENT_POSITION_FOLLOWING'),4);
    assert.match(await evaluate('document.querySelector(".example-output").textContent'),/מה עדיין חסר/);
    if(width===390){await inventory("landing");await visual("UX3_LANDING");t.diagnostic("UX3 landing route bottom="+await evaluate('Math.round(document.querySelector(".entry-routes").getBoundingClientRect().bottom)'));}
    await evaluate('document.querySelector("#route-existing").click()');
    assert.equal(await evaluate('document.querySelector(".journey-shell").dataset.phase'),"0");
    assert.equal(await evaluate('document.querySelectorAll(".journey-shell .journey-stations [aria-current=step]").length'),1);
    assert.equal(await evaluate('document.querySelector(".journey-transition").open'),false);
    assert.equal(await evaluate('document.querySelector(".ux-optional-offer").open'),false);
    assert.equal(await evaluate('[...document.querySelectorAll("#panel button")].find(b=>b.textContent==="לשמור טיוטת שירות ולעצור כאן").getClientRects().length'),0);
    if(width===390){await inventory("existing-empty");await visual("UX3_EXISTING");t.diagnostic("UX3 existing shell height="+await evaluate('Math.round(document.querySelector(".journey-shell").getBoundingClientRect().height)'));}
    assert.ok(await evaluate('document.querySelector(".journey-shell").getBoundingClientRect().height<=180'));
    assert.equal(await evaluate('getComputedStyle(document.querySelector("#j-deliverable")).fontSize'),"17px");
    assert.equal(await evaluate('getComputedStyle(document.querySelector("#j-deliverable")).borderRadius'),"8px");
    await fill("j-deliverable","מדריך קליטה לנציגים");
    await fill("ux-existing-evidence","הכנתי מדריך לעובדים חדשים");
    await click("לסכם מה ידוע על הכיוון");
    assert.equal(await evaluate('document.querySelector(".journey-shell").dataset.phase'),"2");
    assert.match(await evaluate('document.querySelector(".decision-basis").textContent'),/הכנתי מדריך/);
    assert.match(await evaluate('document.querySelector(".decision-limit").textContent'),/חסר מידע/);
    assert.equal(await evaluate('document.querySelector(".decision-actions button.primary").disabled'),true);
    await evaluate('document.querySelector("input[name=ux-decision][value=check]").click()');
    assert.equal(await evaluate('document.querySelector(".decision-actions button.primary").disabled'),false);
    assert.equal(await evaluate('[...document.querySelectorAll(".decision-actions button")].find(b=>b.textContent==="להמשיך לבדיקה מעשית").hidden'),true);
    assert.equal(await evaluate('document.querySelector(".journey-shell").dataset.phase'),"3");
    await click("להשלים מה הכיוון עשוי לשפר");
    assert.equal(await evaluate('document.querySelector("#ux-existing-evidence").value'),"הכנתי מדריך לעובדים חדשים");
    assert.equal(await evaluate('document.querySelector("#j-deliverable").value'),"מדריך קליטה לנציגים");
    await fill("j-pain","לקצר את הזמן הנדרש לקליטה");
    await fill("j-buyer","מנהלי צוותי שירות");
    await click("לסכם מה ידוע על הכיוון");
    await evaluate('document.querySelector(".journey-transition").open=true;document.querySelector("input[name=ux-decision][value=hold]").click()');
    assert.equal(await evaluate('document.querySelector(".journey-transition").open'),true);
    await evaluate('document.querySelector(".journey-transition").open=false');
    assert.match(await evaluate('document.querySelector(".decision-actions .ux-input-feedback").textContent'),/לעצור/);
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".decision-limit")).backgroundColor'),"rgb(255, 241, 217)");
    assert.equal(await evaluate('document.querySelector(".decision-actions button.primary").disabled'),false);
    assert.equal(await evaluate('[...document.querySelectorAll(".decision-actions button")].find(b=>b.textContent==="להמשיך לבדיקה מעשית").hidden'),true);
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true);
    assert.equal(await evaluate('[...document.querySelectorAll(".decision-choice")].every(x=>x.getBoundingClientRect().height>=44)'),true);
    if(width===390){const composition=await inventory("decision-hold");assert.ok(composition.primaryBottom<1105,"Decision action must be closer than previous baseline");assert.equal(await evaluate('document.querySelector(".decision-basis .decision-context")===null'),true);assert.equal(await evaluate('document.querySelector(".ux-hypotheses").getAttribute("aria-label")'),"השערות על קהל וערך אפשריים");await visual("UX3_DECISION");t.diagnostic("ATOMIC decision last choice bottom="+await evaluate('Math.round(document.querySelector(".decision-choice:last-child").getBoundingClientRect().bottom)'));}
  }
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:820,deviceScaleFactor:1,mobile:false});
  await navigateUx(uxUrl+"&case=discover");
  await evaluate('document.querySelector("#route-discover").click()');
  await inventory("input-empty");
  assert.match(await evaluate('document.querySelector("#input-feedback").textContent'),/תארו מקרה/);
  await fill("input",reportedAction);
  assert.equal(await evaluate('document.querySelector("#input-feedback").textContent'),"");
  await click("לגלות כיוונים מהניסיון שלי");
  assert.ok(await evaluate('Boolean(document.querySelector(".quiet-title"))'));
  assert.equal(await evaluate('document.querySelector(".journey-shell").dataset.phase'),"1");
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".ux-provenance")).display'),"block");
  assert.match(await evaluate('document.querySelector(".ux-provenance").textContent'),/כללים מקומיים/);
  assert.match(await evaluate('document.querySelector(".quiet-source").textContent'),/מדריך/);
  assert.equal(await evaluate('document.querySelector(".quiet-correction").open'),false);
  assert.equal(await evaluate('document.querySelector(".ux-source-jump").getAttribute("href")'),"#ux-discovery-source");
  assert.match(await evaluate('document.querySelector(".ux-capability-to-offer").textContent'),/מהיכולת לתוצר/);
  const displayedSource=await evaluate('document.querySelector(".quiet-source .ux-source-text").textContent');
  const bridgeText=await evaluate('document.querySelector(".quiet-source .ux-mechanism-text")?.textContent||""');
  if(bridgeText){await evaluate('document.querySelector(".quiet-source .ux-inference-bridge").open=true');assert.match(await evaluate('document.querySelector(".quiet-source .ux-inference-bridge").textContent'),/טרם נבדקה/);await evaluate('document.querySelector(".quiet-source .ux-inference-bridge").open=false');}
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".quiet-reveal")).backgroundColor'),"rgb(225, 243, 240)");
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".quiet-source")).backgroundColor'),"rgb(233, 243, 247)");
  assert.equal(await evaluate('getComputedStyle(document.body).backgroundColor'),"rgb(246, 246, 249)");
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".quiet-source .ux-source-text")).fontSize'),"17px");
  const discoveryComposition=await inventory("discovery");assert.ok(discoveryComposition.primaryBottom<789,"Discovery action must be closer than previous baseline");await evaluate('document.querySelector(".ux-source-jump").click()');assert.equal(await evaluate('document.activeElement.id'),"ux-discovery-source");await evaluate('document.querySelector("#panel").scrollIntoView({block:"start"})');
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".ux-context-heading")).fontSize'),"13px");
  await visual("UX3_DISCOVERY");t.diagnostic("UX3 discovery primary bottom="+await evaluate('Math.round(document.querySelector(".quiet-actions button").getBoundingClientRect().bottom)'));
  await click("לסכם את הכיוון");
  assert.ok(await evaluate('Boolean(document.querySelector(".decision-title"))'));
  assert.equal(await evaluate('document.querySelector(".decision-basis .ux-source-text").textContent'),displayedSource);
  assert.equal(await evaluate('document.querySelector(".decision-basis .ux-mechanism-text")?.textContent||""'),bridgeText);
  await evaluate('document.querySelector("input[name=ux-decision][value=stop]").click()');
  assert.equal(await evaluate('document.querySelector(".decision-actions button.primary").disabled'),false);
  assert.equal(await evaluate('[...document.querySelectorAll(".decision-actions button")].find(b=>b.textContent==="להמשיך לבדיקה מעשית").hidden'),true);
  assert.match(await evaluate('document.querySelector(".ux-origin-note").textContent'),/כללים מקומיים/);
  await click("לסיים עם ההכרעה");
  assert.match(await evaluate('document.querySelector("#decision-completion").textContent'),/סיימתם/);
  assert.equal(await evaluate('document.querySelector(".decision-actions button.primary").hidden'),true);
  await inventory("completed-stop");
  await navigateUx(uxUrl+"&model=1");
  await evaluate('document.querySelector("#route-discover").click()');
  await fill("input",reportedAction);
  await click("לנתח עם Claude");
  assert.ok(await evaluate('Boolean(document.querySelector("#review-text"))'));
  assert.equal(await evaluate('document.querySelector("#review-text").value'),reportedAction);
  assert.equal(await evaluate('document.querySelector(".journey-shell").dataset.view'),"privacy");
  await inventory("privacy");await visual("ATOM_PRIVACY");
  await fill("review-text","");
  assert.equal(await evaluate('document.querySelector("#panel button.primary").disabled'),true);
  await fill("review-text",reportedAction+" זהו תיאור ניסיון.");
  await click("חזרה לעריכה");
  assert.equal(await evaluate('document.querySelector("#input").value'),reportedAction+" זהו תיאור ניסיון.");
  await fill("input",reportedAction);
  await click("לנתח עם Claude");
  await click("להמשיך מקומית בלי שליחה");
  assert.ok(await evaluate('Boolean(document.querySelector(".quiet-title"))'));
  await navigateUx(uxUrl+"&model=1&case=cancel");
  await evaluate('document.querySelector("#route-discover").click()');
  await fill("input",reportedAction);
  await click("לנתח עם Claude");
  await evaluate('window.fetch=(url,options)=>new Promise(resolve=>{window.__cancelProbe=0;options.signal.addEventListener("abort",()=>{window.__cancelProbe++;resolve(new Response(JSON.stringify({items:[]}),{headers:{"content-type":"application/json"}}))})})');
  await click("אישור ושליחה ל-Claude");
  assert.equal(await evaluate('document.querySelector(".journey-shell").dataset.view'),"waiting");
  await click("להפסיק להמתין ולהמשיך מקומית");
  for(let i=0;i<60;i++){if(await evaluate('Boolean(document.querySelector(".quiet-title"))'))break;await delay(100)}
  assert.equal(await evaluate('window.__cancelProbe'),1);
  assert.match(await evaluate('document.querySelector("#panel").textContent'),/בחרתם להמשיך מקומית/);
  assert.match(await evaluate('document.querySelector(".ux-provenance").textContent'),/כללים מקומיים/);
  t.diagnostic("UX pilot browser passed: 320/390/1280, both routes, missing evidence, hold/stop, source and consent review, local fallback");
  t.diagnostic("browser journey passed: single proposal, optional alternatives, independent drafts, source disclosure, safe practice and original flows");
 }finally{ws?.close();proc.kill("SIGTERM");await new Promise(r=>server.close(r));await delay(250);try{rmSync(profile,{recursive:true,force:true})}catch{}}
});
