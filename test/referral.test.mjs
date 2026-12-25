import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync,mkdtempSync,rmSync,statSync,writeFileSync} from "node:fs";
import {spawn,spawnSync} from "node:child_process";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join,resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {setTimeout as delay} from "node:timers/promises";
import {referOn,referralGaps,askPayload,encodeAsk,decodeAsk,encodeAnswer,decodeAnswer,friendText,buyerText,answerPlan,KINDS} from "../referral.js";
import {encodeJourney,decodeJourney,packLink} from "../resume-link.js";

const J={confirmed:true,origin:"existing",title:"סדר בדוח החודשי",deliverable:"דוח חודשי אחד שמתמלא לבד מהקבצים הקיימים",pain:"הדוח החודשי נבנה ביד ולוקח שעות",buyer:"מנהלות משרד בעסקים קטנים",
 supportMode:"grounded",supportEvidence:"בניתי דוח כזה במשרד שבו עבדתי",demand:"unknown",access:"intro",ability:"tested",source:"סיפור פרטי שלי",price:"1200",outreach:"טיוטה פרטית",
 heard:"כל סוף חודש אני יושבת שעות על הדוח ולא בטוחה שהוא נכון",heardWhen:"בסוף חודש, לפני הגשה",heardNot:"מי שכבר עובד עם מערכת הנהלת חשבונות מלאה"};

test("the flag is off by default",()=>{assert.equal(referOn(""),false);assert.equal(referOn("?refer=0"),false);assert.equal(referOn("?model=0&refer=1"),true);});
test("a description of a type of person gets a question, a sentence with a moment does not",()=>{
 assert.deepEqual(referralGaps(J),[]);
 assert.equal(referralGaps({}).length,1);
 for(const heard of ["מישהו שרוצה להוציא יותר מהאתר שלו","כל מי שצריך עזרה עם הדוחות שלו","בעלי עסקים קטנים שרוצים סדר","מנהלות משרד עמוסות מאוד בעבודה"])assert.match(referralGaps({heard,heardWhen:"בסוף חודש"})[0],/סוג אנשים/);
 assert.match(referralGaps({heard:"בעיות טכניות",heardWhen:"תמיד"})[0],/קצר/);
 assert.match(referralGaps({heard:J.heard})[0],/מתי/);
});
test("only the sentence, the moment and the offer travel to the buyer",async()=>{
 assert.deepEqual(Object.keys(askPayload(J)).sort(),["d","m","s"]);
 const link=await encodeAsk(J),plain=await encodeAsk(J,{compress:false});
 const raw=Buffer.from(plain.slice(4).replace(/-/g,"+").replace(/_/g,"/"),"base64").toString("utf8");
 for(const secret of [J.source,J.price,J.outreach,J.supportEvidence,J.buyer,J.heardNot,J.pain])assert.ok(!raw.includes(secret),"leaked: "+secret);
 for(const h of [link,plain])assert.deepEqual(await decodeAsk(h),{s:J.heard,m:J.heardWhen,d:J.deliverable});
});
test("an answer comes back whole, and a crafted or cut link opens nothing",async()=>{
 const ask=await decodeAsk(await encodeAsk(J));
 for(const k of Object.keys(KINDS)){const a=await decodeAnswer(await encodeAnswer(ask,k,"אני עושה את זה כל שישי ביד"));assert.equal(a.k,k);assert.equal(a.w,"אני עושה את זה כל שישי ביד");}
 assert.equal((await decodeAnswer(await encodeAnswer(ask,"no",""))).k,"no");
 assert.equal(await decodeAnswer(await encodeAnswer(ask,"yes","")),null,"a yes with no words is not an answer");
 const link=await encodeAnswer(ask,"yes","קרה בשבוע שעבר");
 assert.equal(await decodeAnswer(link.slice(0,-9)),null);assert.equal(await decodeAsk(link),null);assert.equal(await decodeAnswer(await encodeAsk(J)),null);
 for(const bad of ["","#a=","#a=z","#a=qAAAA","#r=b%%%"]){assert.equal(await decodeAnswer(bad),null);assert.equal(await decodeAsk(bad),null);}
 for(const v of [null,[],"x",{s:"א",d:"ב",k:"__proto__",w:"ג"},{s:"א",d:"ב",k:"toString",w:"ג"},{s:1,d:"ב",k:"yes",w:"ג"}])assert.equal(await decodeAnswer(await packLink("#a=",v)),null);
 const long=await decodeAsk(await packLink("#r=",{s:"א".repeat(5000),d:"ב".repeat(5000),x:"extra"}));assert.equal(long.s.length,300);assert.equal(long.d.length,300);assert.ok(!("x" in long));
});
test("messages hold the person's own words and never speak of payment",async()=>{
 const f=friendText(J,"https://example.test/#r=1"),b=buyerText("near","זה קורה לי עם המשכורות.","https://example.test/#a=1");
 assert.ok(f.includes(J.heard)&&f.includes("בסוף חודש, לפני הגשה")&&f.includes(J.heardNot)&&f.endsWith("https://example.test/#r=1"));
 assert.ok(b.includes("זה קורה לי עם המשכורות.")&&!b.includes(".."));
 const all=[f,b,...Object.keys(KINDS).map(k=>JSON.stringify(answerPlan({k,w:"אני עושה את זה ביד",s:J.heard,d:J.deliverable,m:""})))].join("\n");
 assert.doesNotMatch(all,/בחינם|תשלום|בלי עלות|undefined|null|\.\./);
 assert.equal(answerPlan({k:"no",w:""}).msg,"");
});
test("the continuation link keeps the three referral answers",async()=>{const back=await decodeJourney(await encodeJourney(J));assert.equal(back.heard,J.heard);assert.equal(back.heardWhen,J.heardWhen);assert.equal(back.heardNot,J.heardNot);});

const root=fileURLToPath(new URL("../",import.meta.url));
const chrome=[process.env.CHROME_BIN,"google-chrome","google-chrome-stable","chromium","chromium-browser","C:/Program Files/Google/Chrome/Application/chrome.exe","C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].filter(Boolean).find(x=>/[\\/]/.test(x)?existsSync(x):spawnSync("which",[x]).status===0);
test("in a browser: seller writes, buyer answers, seller sees both; without the flag nothing changes",{timeout:90000,skip:!chrome?"Chrome unavailable":false},async()=>{
 const profile=mkdtempSync(join(tmpdir(),"compass-refer-")),mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".woff2":"font/woff2"};
 const requests=[];
 const server=createServer((req,res)=>{requests.push(req.method+" "+req.url);const path=resolve(root,"."+new URL(req.url,"http://localhost").pathname.replace(/\/$/,"/index.html"));
  if(!path.startsWith(resolve(root)+sep)||!existsSync(path)||!statSync(path).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{"content-type":mime[extname(path)]||"application/octet-stream","content-security-policy":JSON.parse(readFileSync(join(root,"vercel.json"),"utf8")).headers[0].headers.find(x=>x.key==="Content-Security-Policy").value}).end(readFileSync(path));});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/";
 const proc=spawn(chrome,["--headless=new","--no-sandbox","--disable-dev-shm-usage","--disable-background-networking","--disable-gpu","--no-first-run","--no-default-browser-check","--remote-debugging-address=127.0.0.1","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
 let ws;
 try{
  const portFile=join(profile,"DevToolsActivePort");for(let i=0;i<200&&!existsSync(portFile);i++)await delay(100);await delay(100);
  const targets=await (await fetch("http://127.0.0.1:"+readFileSync(portFile,"utf8").split("\n")[0]+"/json/list")).json();
  ws=new WebSocket(targets.find(x=>x.type==="page").webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
  let id=0;const wait=new Map(),errors=[];ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.method==="Runtime.exceptionThrown")errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);const w=wait.get(d.id);if(w){wait.delete(d.id);d.error?w.j(Error(d.error.message)):w.r(d.result)}};
  const send=(method,params={})=>new Promise((r,j)=>{const n=++id;wait.set(n,{r,j});ws.send(JSON.stringify({id:n,method,params}))});
  await send("Page.enable");await send("Runtime.enable");
  const run=async expression=>{const r=await send("Runtime.evaluate",{expression:"(async()=>{"+expression+"})()",awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description);return r.result.value;};
  const until=async expression=>{for(let i=0;i<80;i++){if(await run("return Boolean("+expression+")").catch(()=>false))return;await delay(100);}assert.fail("never became true: "+expression+"\n"+errors.join("\n")+"\n"+await run("return document.body.innerText.slice(0,1500)"));};
  const open=async(target,width=390)=>{await send("Emulation.setDeviceMetricsOverride",{width,height:844,deviceScaleFactor:1,mobile:false});await send("Page.navigate",{url:"about:blank"});await send("Page.navigate",{url:target});await until("document.readyState==='complete'&&document.querySelector('#hero-title')");};
  // The clipboard is closed in a headless page, so the copied text is taken from the visible fallback box.
  const copied=async(scope,label)=>{await run("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw 1}}});[..."+scope+".querySelectorAll('button')].find(b=>b.textContent==="+JSON.stringify(label)+").click()");await until("document.querySelector('textarea.copy-fallback')?.value");return run("return document.querySelector('textarea.copy-fallback').value");};
  const shot=async name=>{if(!process.env.REFER_SHOTS)return;const h=await run("return document.documentElement.scrollHeight");const r=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip:{x:0,y:0,width:await run("return innerWidth"),height:Math.min(h,5000),scale:1}});writeFileSync(join(process.env.REFER_SHOTS,name+".png"),Buffer.from(r.data,"base64"));};
  const fits=async()=>assert.ok(await run("return document.documentElement.scrollWidth<=innerWidth+1"),"horizontal overflow");
  const {heard,heardWhen,heardNot,...before}=J,seller=await encodeJourney(before);

  await open(url+"?model=0"+seller);await until("document.querySelector('.resume-link')");
  assert.equal(await run("return document.querySelectorAll('.referral').length"),0,"hidden without the flag");
  await open(url+"?model=0&refer=1"+seller);await until("document.querySelector('.referral')");
  assert.equal(await run("return document.querySelector('.referral').tagName"),"SECTION");
  assert.equal(await run("return document.querySelector('.referral-copy button').disabled"),true);
  await run("const set=(q,v)=>{const t=document.querySelector(q);t.value=v;t.dispatchEvent(new Event('input',{bubbles:true}))};set('#r-heard',"+JSON.stringify(heard)+");set('#r-when',"+JSON.stringify(heardWhen)+");set('#r-not',"+JSON.stringify(heardNot)+")");
  assert.equal(await run("return document.querySelector('.referral-gaps').children.length"),0);await fits();await shot("1_seller");
  const friend=await copied("document.querySelector('.referral')","העתקת הודעה לחבר"),ask=friend.split("\n").pop();assert.ok(ask.startsWith(url+"?refer=1#r="),ask);

  await open(ask);await until("document.querySelector('.referral-options')");
  assert.equal(await run("return location.hash"),"");assert.equal(await run("return document.activeElement.tagName"),"H2");
  assert.ok(!(await run("return document.querySelector('#panel').innerText")).includes(J.deliverable),"the offer must not lead the answer");await fits();await shot("2_buyer");
  await run("[...document.querySelectorAll('.referral-options button')].find(b=>b.textContent==="+JSON.stringify(KINDS.near)+").click()");await until("document.querySelector('#b-words')");
  assert.equal(await run("return document.querySelector('.referral-copy button').disabled"),true);
  await run("const t=document.querySelector('#b-words');t.value='<b>אצלי זה עם המשכורות</b>, כל עשירי לחודש';t.dispatchEvent(new Event('input',{bubbles:true}))");await fits();await shot("3_buyer_answer");
  const reply=await copied("document.querySelector('.referral-copy')","העתקת התשובה שלי"),answer=reply.split("\n").pop();assert.ok(answer.startsWith(url+"?refer=1#a="));

  await open(answer,1280);await until("document.querySelector('.referral-pair')");
  const seen=await run("return document.querySelector('#panel').innerText");assert.ok(seen.includes(heard)&&seen.includes("<b>אצלי זה עם המשכורות</b>, כל עשירי לחודש"),"both sentences, as text");assert.equal(await run("return document.querySelectorAll('.referral-pair b').length"),0);await fits();await shot("4_seller_answer");
  await run("[...document.querySelectorAll('#panel button')].find(b=>b.textContent==='לעדכן את ההצעה לפי המילים שלו').click()");await until("document.querySelector('#j-pain')");
  assert.match(await run("return document.querySelector('#j-pain').value"),/המשכורות/);assert.equal(await run("return document.querySelector('#j-deliverable').value"),J.deliverable);await shot("5_seller_update");
  await open(answer.slice(0,-12));await until("document.querySelector('#panel h2')?.textContent==='הקישור לא נקרא במלואו'");
  await open(ask.replace("?refer=1",""));await delay(300);assert.equal(await run("return document.querySelectorAll('.referral-options').length"),0,"without the flag the link does nothing");
  assert.deepEqual(errors,[]);assert.ok(!requests.some(x=>x.startsWith("POST")||x.includes("#")),"nothing is sent");
 }finally{ws?.close();proc.kill();server.close();await delay(300);try{rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}}
});
