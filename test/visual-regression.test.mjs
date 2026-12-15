// Visual regression against approved reference screenshots. The geometry gate catches the defect
// families it knows by rule; this catches any visible change it does not know, and shows where.
//
// Integrity: this test never writes a baseline. It writes candidates and diffs to test-results/
// only. Baselines enter test/visual/ through scripts/visual-approve.mjs, which refuses to run in
// CI and records who approved, when and why. A baseline whose hash differs from the manifest, an
// unlisted baseline file, or an entry without an approver fails here. A pull request to main (or a
// push to main) also fails while any baseline still waits for the owner's approval.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,writeFileSync,existsSync,mkdirSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {chrome,chromeVersion,openBrowser,root} from "./_browser.mjs";
import {JOURNEYS,actions} from "./_journey.mjs";
import {decode,encode,diff} from "./_png.mjs";

const major=(chromeVersion.match(/(\d+)\.\d+\.\d+/)||[])[1]||"unknown";
export const KEY=process.platform+"-chrome"+major;
const require=process.env.COMPASS_REQUIRE_VISUAL==="1";
const toMain=process.env.GITHUB_BASE_REF==="main"||process.env.GITHUB_REF==="refs/heads/main";
const manifestPath=root+"test/visual/manifest.json";
const manifest=JSON.parse(readFileSync(manifestPath,"utf8"));
const outDir=root+"test-results/visual/"+KEY+"/";
const sha=b=>createHash("sha256").update(b).digest("hex");

// Few, stable shots of the places where a broken frame or a ragged edge would be seen first.
export const SHOTS=[
 {name:"ux-route-choice-390",query:"ux=1",width:390,clip:".route-choice"},
 {name:"ux-route-choice-1280",query:"ux=1",width:1280,clip:".route-choice"},
 {name:"landing-intro-390",query:"",width:390,clip:"#intro"},
 {name:"landing-intro-1280",query:"",width:1280,clip:"#intro"},
 {name:"ux-decision-390",journey:"ux-discover",until:"ux-decision",width:390,clip:"#panel"},
 {name:"ready-390",journey:"default",until:"ready",width:390,clip:"#panel"},
];
// Changed pixels allowed per shot: anti-aliasing noise only. The 4.4px frame step of 15.12 changed
// about 250 pixels in the 1280 route-choice shot, an order of magnitude above this.
const limit=total=>Math.max(12,Math.round(total*0.0001));

async function capture(b,s){
 const J=s.journey&&JOURNEYS.find(j=>j.name===s.journey);
 await b.open(J?J.query:s.query,{width:s.width,height:1800});
 if(J){const a=actions(b);for(const step of J.steps){await step.act(a);if(step.state===s.until)break}}
 await b.mouse("mouseMoved",0,0);await b.evaluate("document.activeElement?.blur();scrollTo(0,0)");await b.settle();
 // A display:contents element (the landing's #intro) has no box of its own: clip to the union of its children.
 const r=await b.evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(s.clip)});const p=12;
  const rs=(getComputedStyle(el).display==="contents"?[...el.children]:[el]).map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height);
  if(!rs.length)throw new Error("visual clip has no box: ${s.clip}");
  const r={left:Math.min(...rs.map(r=>r.left)),top:Math.min(...rs.map(r=>r.top)),right:Math.max(...rs.map(r=>r.right)),bottom:Math.max(...rs.map(r=>r.bottom))};r.height=r.bottom-r.top;
  return {x:Math.max(0,Math.floor(r.left-p)),y:Math.max(0,Math.floor(r.top+scrollY-p)),width:Math.ceil(Math.min(innerWidth,r.right+p)-Math.max(0,r.left-p)),height:Math.ceil(Math.min(r.height+2*p,1700))}})()`);
 return b.screenshot(r);
}

test("visual baselines are intact: every file is listed, hashed and approved by a named person",()=>{
 const problems=[];
 for(const [key,set] of Object.entries(manifest.baselines||{})){
  const dir=root+"test/visual/"+key+"/";
  for(const [name,e] of Object.entries(set.shots||{})){
   const file=dir+name+".png";
   if(!existsSync(file)){problems.push(key+"/"+name+": listed but the file is missing");continue}
   if(sha(readFileSync(file))!==e.sha256)problems.push(key+"/"+name+": file changed after approval (hash differs from manifest)");
   for(const f of ["approvedBy","approvedAt","reason"])if(!e[f])problems.push(key+"/"+name+": no "+f);
   if(toMain&&e.ownerApproved!==true)problems.push(key+"/"+name+": waits for the owner's approval before it can guard main");
  }
  if(existsSync(dir))for(const f of readdirSync(dir))if(f.endsWith(".png")&&!(set.shots||{})[f.slice(0,-4)])problems.push(key+"/"+f+": baseline file not in the manifest");
 }
 assert.deepEqual(problems,[]);
});

test("nothing in CI or npm scripts can approve a baseline",()=>{
 const wf=root+".github/workflows/";
 const sources=[["package.json",readFileSync(root+"package.json","utf8")],...readdirSync(wf).map(f=>[f,readFileSync(wf+f,"utf8")])];
 assert.deepEqual(sources.filter(([,t])=>/visual-approve/.test(t)).map(([f])=>f),[],"baselines are approved by a person on a workstation, never by automation");
 assert.match(readFileSync(root+"scripts/visual-approve.mjs","utf8"),/process\.env\.CI/,"the approve script must refuse to run in CI");
});

test("screens match their approved baselines ("+KEY+")",{timeout:180000,skip:!chrome?"Chrome unavailable":false},async t=>{
 const set=(manifest.baselines||{})[KEY];
 const b=await openBrowser();const regressions=[],missing=[],meta={key:KEY,chrome:chromeVersion,platform:process.platform,shots:{}};
 mkdirSync(outDir,{recursive:true});
 try{
  for(const s of SHOTS){
   const png=await capture(b,s);writeFileSync(outDir+s.name+".actual.png",png);
   const e=set?.shots?.[s.name];
   if(!e){missing.push(s.name);meta.shots[s.name]={sha256:sha(png)};continue}
   const base=readFileSync(root+"test/visual/"+KEY+"/"+s.name+".png");
   const d=diff(decode(base),decode(png));
   meta.shots[s.name]={sha256:sha(png),changed:d.changed,total:d.total,limit:limit(d.total),...(d.sizeChanged?{sizeChanged:d.sizeChanged}:{})};
   if(d.image)writeFileSync(outDir+s.name+".diff.png",encode(d.image));
   if(d.changed>limit(d.total))regressions.push(`${s.name}: ${d.sizeChanged||d.changed+" of "+d.total+" pixels changed (limit "+limit(d.total)+")"}; see test-results/visual/${KEY}/${s.name}.diff.png`);
  }
 }finally{await b.close();writeFileSync(outDir+"meta.json",JSON.stringify(meta,null,1))}
 assert.deepEqual(regressions,[],"visible change against the approved baseline. If it is intended, a person reviews the diff and runs scripts/visual-approve.mjs; CI never does.");
 if(missing.length){
  const msg="no approved baseline on "+KEY+" for: "+missing.join(", ")+". Candidates are in test-results/visual/"+KEY+"/";
  if(require)assert.fail(msg);else t.diagnostic(msg);
 }
});
