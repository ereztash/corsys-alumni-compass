// Geometry gate for the whole journey: every screen a participant can reach, at every layout
// breakpoint, at 200% and 400% page zoom, with WCAG text spacing, and on the landing routes in
// hover, keyboard-focus and pressed states. Known defects are listed by hand in
// layout-known-issues.json; anything else fails, and so does a listed defect that went away.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {chrome,openBrowser} from "./_browser.mjs";
import {audit,frames,frameContinuity,enclosingFrame,report,PLANT} from "./_geometry.mjs";
import {JOURNEYS,actions,TEXT_SPACING} from "./_journey.mjs";

const require=process.env.COMPASS_REQUIRE_BROWSER==="1";
if(require)test("journey geometry gate has a browser",()=>assert.ok(chrome,"No Chrome binary available"));
const skip=!chrome?"Chrome unavailable":false;

// Both sides of each style.css breakpoint that changes layout, plus the 320 floor and wide desks.
const WIDTHS=[320,360,390,421,561,601,761,768,1024,1280,1366,1920];
// Page zoom as the layout sees it: the CSS viewport shrinks, the device pixel ratio grows.
const ZOOMS=[{width:640,scale:2,zoom:"200%@1280"},{width:320,scale:4,zoom:"400%@1280"},{width:195,scale:2,zoom:"200%@390"}];
const SPACING=[390,1280];

const known=JSON.parse(readFileSync(new URL("./layout-known-issues.json",import.meta.url),"utf8")).issues;
const matches=(k,v)=>k.rule===v.rule&&new RegExp(k.where).test(v.where.replace(/ "[^"]*"/g,""))&&k.states.includes(v.state)
 &&(k.zoom?v.zoom===k.zoom:true)&&(v.spacing?!!k.spacing:(k.maxWidth?v.width<=k.maxWidth:true));

async function sweep(b,{width,scale=1,zoom=null,spacing=false},found){
 for(const J of JOURNEYS){
  await b.open(J.query,{width,scale});
  if(spacing)assert.notEqual(await b.evaluate(TEXT_SPACING),"normal","text spacing override did not apply");
  const a=actions(b);
  for(const s of J.steps){
   try{await s.act(a)}catch(e){found.push({state:s.state,width,zoom,spacing,rule:"journey-broken",where:J.name,detail:e.message});break}
   await b.evaluate("scrollTo(0,0)");
   for(const v of await audit(b,"body"))found.push({state:s.state,width,zoom,spacing,...v});
  }
 }
}

test("the audit sees one planted defect of every rule (a blind gate fails here first)",{timeout:60000,skip},async()=>{
 const b=await openBrowser();
 try{
  await b.open("ux=1",{width:390});
  assert.deepEqual(await audit(b,"body"),[],"landing must be clean before planting");
  assert.equal(await b.evaluate(PLANT),true);await b.settle();
  const v=await audit(b,"body");
  const seen=r=>v.some(x=>x.rule===r&&(r==="overflow-page"||/probe/.test(x.where+x.detail)));
  const blind=["overflow-page","overflow-element","clip","overlap","containment","align","spacing","target-size","focus-clipped","frame-step","frame-gap"].filter(r=>!seen(r));
  assert.deepEqual(blind,[],"rules that did not fire on their planted defect");
 }finally{await b.close()}
});

test("every journey screen, width, zoom and text spacing: no geometric defect outside the known list",{timeout:420000,skip},async t=>{
 const b=await openBrowser();const found=[];
 try{
  for(const width of WIDTHS)await sweep(b,{width},found);
  for(const z of ZOOMS)await sweep(b,z,found);
  for(const width of SPACING)await sweep(b,{width,spacing:true},found);
 }finally{await b.close()}
 const fresh=found.filter(v=>!known.some(k=>matches(k,v)));
 const stale=known.filter(k=>!found.some(v=>matches(k,v)));
 for(const k of known)t.diagnostic("known "+k.id+": "+found.filter(v=>matches(k,v)).length+" case(s)");
 assert.deepEqual(fresh,[],report(fresh));
 assert.deepEqual(stale.map(k=>k.id),[],"known issues that no longer reproduce: remove them from layout-known-issues.json");
});

test("landing routes in hover, keyboard focus and press keep one frame and a clean layout",{timeout:120000,skip},async()=>{
 const b=await openBrowser();const failures=[];
 try{
  for(const q of ["ux=1",""])for(const width of [320,390,1280]){
   const check=async state=>{
    const list=await frames(b,"#intro");
    for(const x of frameContinuity(list))failures.push({state,q,width,...x});
    if(q){const rects=await b.evaluate('["#route-label","#route-existing","#route-discover"].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top+scrollY,bottom:r.bottom+scrollY}})');
     if(!enclosingFrame(list,rects,4))failures.push({state,q,width,rule:"frame-not-one-box",where:"#route-label + routes",detail:"no single closed frame encloses the label and both routes"});}
    for(const v of await audit(b,"body"))failures.push({state,q,width,...v});
   };
   const centre=async sel=>b.evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
   await b.open(q,{width});
   let p=await centre("#route-existing");await b.mouse("mouseMoved",p.x,p.y);await b.settle();await check("hover");
   await b.mouse("mouseMoved",0,0);
   for(let i=0;i<14&&!await b.evaluate('document.activeElement?.id==="route-discover"');i++)await b.key("Tab","Tab",9);
   assert.equal(await b.evaluate('document.activeElement.matches("#route-discover:focus-visible")'),true,"keyboard focus did not reach the second route");
   await b.settle();await check("focus");
   await b.open(q,{width});
   p=await centre("#route-existing");await b.mouse("mouseMoved",p.x,p.y);await b.mouse("mousePressed",p.x,p.y);await b.settle();await check("press");
  }
 }finally{await b.close()}
 assert.deepEqual(failures,[],report(failures));
});
