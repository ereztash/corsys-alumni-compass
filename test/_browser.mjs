// Shared headless-Chromium harness for the browser tests: one static server over the
// repository, one Chrome over the DevTools protocol. Extracted from value-first-browser,
// so geometry and visual checks run on the same pages, flags and CSP as that test.
import {readFileSync,existsSync,mkdtempSync,rmSync,statSync} from "node:fs";
import {spawn,spawnSync} from "node:child_process";
import {createServer} from "node:http";
import {tmpdir} from "node:os";
import {join,resolve,extname,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {setTimeout as delay} from "node:timers/promises";

export const root=fileURLToPath(new URL("../",import.meta.url));
const candidates=[process.env.CHROME_BIN,"google-chrome","google-chrome-stable","chromium","chromium-browser",
 "C:/Program Files/Google/Chrome/Application/chrome.exe","/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
export const chrome=candidates.filter(Boolean).find(x=>spawnSync(x,["--version"],{stdio:"ignore"}).status===0);
export const chromeVersion=chrome?String(spawnSync(chrome,["--version"]).stdout||"").trim():"";
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".woff2":"font/woff2",".json":"application/json",".svg":"image/svg+xml"};
const csp="default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'none'; object-src 'none'; base-uri 'none'";

/** @param {object} o `instead`: text to serve in place of a file, by its address. Used for a proposed app.js (see _proposal.mjs). */
export async function openBrowser({instead={}}={}){
 const profile=mkdtempSync(join(tmpdir(),"compass-browser-"));
 const server=createServer((req,res)=>{
  const name=new URL(req.url,"http://localhost").pathname,path=resolve(root,"."+name.replace(/\/$/,"/index.html"));
  if(Object.hasOwn(instead,name)){res.writeHead(200,{"content-type":mime[extname(name)],"content-security-policy":csp}).end(instead[name]);return;}
  if(!path.startsWith(resolve(root)+sep)||!existsSync(path)||!statSync(path).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{"content-type":mime[extname(path)]||"application/octet-stream","content-security-policy":csp}).end(readFileSync(path));
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const base="http://127.0.0.1:"+server.address().port+"/";
 const proc=spawn(chrome,["--headless=new","--no-sandbox","--disable-dev-shm-usage","--disable-background-networking","--disable-gpu","--font-render-hinting=none","--hide-scrollbars","--no-first-run","--no-default-browser-check","--remote-debugging-address=127.0.0.1","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{stdio:["ignore","ignore","pipe"]});
 let errors="";proc.stderr.on("data",x=>{errors=(errors+x.toString()).slice(-4000)});proc.on("error",e=>{errors+="\n"+e.message});
 const portFile=join(profile,"DevToolsActivePort");
 for(let i=0;i<200&&!existsSync(portFile)&&proc.exitCode===null&&proc.signalCode===null;i++)await delay(100);
 if(!existsSync(portFile))throw Error("Chrome did not start (exit="+proc.exitCode+"): "+errors);
 const port=readFileSync(portFile,"utf8").split("\n")[0];
 const page=(await (await fetch("http://127.0.0.1:"+port+"/json/list")).json()).find(x=>x.type==="page");
 const ws=new WebSocket(page.webSocketDebuggerUrl);
 await new Promise((res,rej)=>{ws.addEventListener("open",res,{once:true});ws.addEventListener("error",rej,{once:true})});
 let id=0;const pending=new Map();const consoleErrors=[];
 ws.addEventListener("message",ev=>{const d=JSON.parse(ev.data);
  if(d.method==="Runtime.exceptionThrown")consoleErrors.push(d.params.exceptionDetails?.exception?.description||d.params.exceptionDetails?.text);
  const p=pending.get(d.id);if(p){pending.delete(d.id);d.error?p.reject(Error(d.error.message)):p.resolve(d.result)}});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}))});
 await send("Page.enable");await send("Runtime.enable");await send("DOM.enable");await send("CSS.enable");
 const evaluate=async expression=>{const q=await send("Runtime.evaluate",{expression,awaitPromise:true,returnByValue:true});
  if(q.exceptionDetails)throw Error(q.exceptionDetails.exception?.description||q.exceptionDetails.text);return q.result?.value};
 const viewport=(width,height=820,scale=1,mobile=false)=>send("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:scale,mobile});
 const settle=async()=>{for(let i=0;i<80;i++){if(await evaluate('document.readyState==="complete"&&!!document.querySelector("#intro")'))break;await delay(50)}
  await evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');};
 const open=async(query="",{width=390,height=820,scale=1,mobile=false}={})=>{await viewport(width,height,scale,mobile);
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await send("Page.navigate",{url:base+(query?"?"+query:"")});await delay(50);await settle();};
 const screenshot=async(clip)=>Buffer.from((await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false,...(clip?{clip:{...clip,scale:1}}:{})})).data,"base64");
 const mouse=(type,x,y)=>send("Input.dispatchMouseEvent",{type,x,y,button:type==="mouseMoved"?"none":"left",clickCount:type==="mouseMoved"?0:1});
 const key=async(k,code,vk)=>{await send("Input.dispatchKeyEvent",{type:"keyDown",key:k,code,windowsVirtualKeyCode:vk});await send("Input.dispatchKeyEvent",{type:"keyUp",key:k,code,windowsVirtualKeyCode:vk})};
 const close=async()=>{try{ws?.close()}catch{}const exited=proc.exitCode!==null?Promise.resolve():new Promise(r=>proc.once("exit",r));proc.kill();
  await Promise.race([exited,delay(5000)]);await new Promise(r=>server.close(r));
  try{rmSync(profile,{recursive:true,force:true,maxRetries:10,retryDelay:300})}catch{} };
 return {send,evaluate,open,settle,viewport,screenshot,mouse,key,close,base,consoleErrors};
}

// Box of every ::before/::after that paints a border, read from the layout engine
// (DOM.getBoxModel), because getBoundingClientRect cannot see pseudo-elements.
export async function pseudoFrames(b,scope="#intro"){
 const {root:doc}=await b.send("DOM.getDocument",{depth:-1,pierce:false});
 const {nodeId:scopeId}=await b.send("DOM.querySelector",{nodeId:doc.nodeId,selector:scope});
 if(!scopeId)return [];
 const {nodeIds}=await b.send("DOM.querySelectorAll",{nodeId:scopeId,selector:"*"});
 const out=[];
 const byId=new Map();const index=n=>{byId.set(n.nodeId,n);for(const c of n.children||[])index(c)};index(doc);
 for(const nid of nodeIds){const n=byId.get(nid);if(n)for(const p of n.pseudoElements||[])out.push({p,owner:n});}
 const frames=[];
 for(const {p,owner} of out){
  if(!["before","after"].includes(p.pseudoType))continue;
  let box;try{box=(await b.send("DOM.getBoxModel",{nodeId:p.nodeId})).model}catch{continue}
  const style=Object.fromEntries((await b.send("CSS.getComputedStyleForNode",{nodeId:p.nodeId})).computedStyle.map(x=>[x.name,x.value]));
  const side=s=>parseFloat(style["border-"+s+"-width"])>0&&style["border-"+s+"-style"]!=="none";
  const sides={top:side("top"),bottom:side("bottom"),left:side("left"),right:side("right")};
  if(!Object.values(sides).some(Boolean))continue;
  const q=box.border;const xs=[q[0],q[2],q[4],q[6]],ys=[q[1],q[3],q[5],q[7]];
  const cls=(owner.attributes||[]).reduce((a,v,i,arr)=>i%2===0&&v==="class"?arr[i+1]:a,"");
  frames.push({name:owner.localName+(cls?"."+cls.trim().split(/\s+/).join("."):"")+"::"+p.pseudoType,
   left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys),sides,color:style["border-left-color"]||style["border-top-color"]});
 }
 return frames;
}
