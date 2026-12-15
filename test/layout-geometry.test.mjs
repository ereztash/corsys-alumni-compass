// Rendered-geometry gate. Runs the same headless Chromium as value-first-browser, but asserts
// what the eye sees (continuity, alignment, overlap, clipping, overflow, spacing, containment)
// instead of which CSS property produced it. Born from the route-choice frame of PR #45: two
// ::before pieces that met with a 4.4px step at 1280px while every existing test passed.
import test from "node:test";
import assert from "node:assert/strict";
import {chrome,openBrowser} from "./_browser.mjs";
import {frames,frameContinuity,enclosingFrame} from "./_geometry.mjs";

const require=process.env.COMPASS_REQUIRE_BROWSER==="1";
if(require)test("geometry gate has a browser",()=>assert.ok(chrome,"No Chrome binary available"));
const skip=!chrome?"Chrome unavailable":false;

// Every breakpoint in style.css on both sides, plus common device widths.
export const WIDTHS=[320,359,360,375,380,381,390,414,420,421,560,561,600,601,760,761,1024,1280,1440,1920];
// Landing variants participants can actually receive (flags are read from the address).
export const VARIANTS=["","ux=1","ux=1&model=1","ux=1&model=1&aarrr=1","model=1","aarrr=1"];

test("route choice: label and both routes sit in one continuous frame, at every width and flag",{timeout:240000,skip},async()=>{
 const b=await openBrowser();const failures=[];
 try{
  for(const q of VARIANTS)for(const width of WIDTHS){
   await b.open(q,{width});
   const list=await frames(b,"#intro");
   for(const x of frameContinuity(list))failures.push({q,width,...x});
   const rects=await b.evaluate('["#route-label","#route-existing","#route-discover"].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top+scrollY,bottom:r.bottom+scrollY}})');
   const framed=await b.evaluate('document.documentElement.dataset.uxPilot==="1"');
   if(framed&&!enclosingFrame(list,rects,4))failures.push({q,width,rule:"frame-not-one-box",where:"#route-label + routes",detail:"no single closed frame encloses the label and both routes"});
  }
 }finally{await b.close()}
 assert.deepEqual(failures,[],report(failures));
});

// One line per rule with its count, then the first three cases of each: readable in a CI log.
export function report(list){
 const by=new Map();for(const f of list){if(!by.has(f.rule))by.set(f.rule,[]);by.get(f.rule).push(f)}
 return "\n"+[...by].map(([rule,xs])=>rule+": "+xs.length+" case(s)\n"+xs.slice(0,3).map(f=>`  [${f.state||f.q||"default"} @${f.width}${f.zoom?" zoom "+f.zoom:""}] ${f.where} (${f.detail})`).join("\n")).join("\n");
}
