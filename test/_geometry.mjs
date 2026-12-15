// Geometric invariants for rendered pages. Each check returns violations as plain objects
// ({rule, where, detail}) so a test can fail with the exact element and numbers.
import {pseudoFrames} from "./_browser.mjs";

const EPS=0.5;

// Every border-painting box in scope: elements (from the page) and ::before/::after (from the
// layout engine). A box with both inline walls but a missing cap is an open frame fragment.
export async function frames(b,scope="#intro"){
 const elements=await b.evaluate(`(()=>{const out=[];const host=document.querySelector(${JSON.stringify(scope)});if(!host)return out;
  for(const e of [host,...host.querySelectorAll("*")]){if(!e.getClientRects().length)continue;const c=getComputedStyle(e);if(c.visibility==="hidden")continue;
   const side=s=>parseFloat(c["border"+s+"Width"])>0&&c["border"+s+"Style"]!=="none"&&!/rgba\\(.*, 0\\)$/.test(c["border"+s+"Color"]);
   const sides={top:side("Top"),bottom:side("Bottom"),left:side("Left"),right:side("Right")};if(!Object.values(sides).some(Boolean))continue;
   const r=e.getBoundingClientRect();out.push({name:e.tagName.toLowerCase()+(e.id?"#"+e.id:"")+(e.classList.length?"."+[...e.classList].join("."):""),left:r.left,right:r.right,top:r.top+scrollY,bottom:r.bottom+scrollY,sides,color:c.borderLeftColor||c.borderTopColor})}
  return out})()`);
 const scroll=await b.evaluate("scrollY");
 const pseudo=(await pseudoFrames(b,scope)).map(f=>({...f,top:f.top+scroll,bottom:f.bottom+scroll}));
 return [...elements,...pseudo];
}

// A frame drawn in pieces must close: each open-bottom piece is continued by an open-top piece
// that starts where it ends, with the same inline edges and colour. Otherwise the frame has a gap,
// a step or an overlap, which is the defect that reached PR #45.
export function frameContinuity(list){
 const v=[];const walls=f=>f.sides.left&&f.sides.right;
 const openBottom=list.filter(f=>walls(f)&&f.sides.top&&!f.sides.bottom);
 const openTop=list.filter(f=>walls(f)&&!f.sides.top&&f.sides.bottom);
 const matched=new Set();
 for(const a of openBottom){
  const next=openTop.filter(c=>c!==a&&c.top>=a.top-EPS).sort((x,y)=>Math.abs(x.top-a.bottom)-Math.abs(y.top-a.bottom))[0];
  if(!next){v.push({rule:"frame-unclosed",where:a.name,detail:"open-bottom frame piece has no continuation"});continue;}
  matched.add(next);
  const seam=next.top-a.bottom,dl=next.left-a.left,dr=next.right-a.right;
  if(seam>EPS)v.push({rule:"frame-gap",where:a.name+" | "+next.name,detail:"gap "+seam.toFixed(2)+"px between frame pieces"});
  if(seam<-EPS)v.push({rule:"frame-overlap",where:a.name+" | "+next.name,detail:"pieces overlap "+(-seam).toFixed(2)+"px"});
  if(Math.abs(dl)>EPS||Math.abs(dr)>EPS)v.push({rule:"frame-step",where:a.name+" | "+next.name,detail:"inline edges differ at the seam: left "+dl.toFixed(2)+"px, right "+dr.toFixed(2)+"px"});
  if(a.color!==next.color)v.push({rule:"frame-colour",where:a.name+" | "+next.name,detail:a.color+" vs "+next.color});
 }
 for(const c of openTop)if(!matched.has(c))v.push({rule:"frame-unclosed",where:c.name,detail:"open-top frame piece has no predecessor"});
 return v;
}

// The smallest closed box (all four sides) that encloses every given rect, or null.
export function enclosingFrame(list,rects,pad=0){
 const closed=list.filter(f=>f.sides.top&&f.sides.bottom&&f.sides.left&&f.sides.right);
 const inside=(f,r)=>r.left>=f.left+pad-EPS&&r.right<=f.right-pad+EPS&&r.top>=f.top+pad-EPS&&r.bottom<=f.bottom-pad+EPS;
 return closed.filter(f=>rects.every(r=>inside(f,r))).sort((a,b)=>(a.right-a.left)*(a.bottom-a.top)-(b.right-b.left)*(b.bottom-b.top))[0]||null;
}

// In-page audit of one rendered state. Leaves are text runs (Range rects, per line) and form
// controls; containers are the nearest ancestor that paints a boundary. Tolerances are in CSS px.
export const AUDIT=String.raw`(scopeSel)=>{
 const V=[],vw=document.documentElement.clientWidth,sx=scrollX,sy=scrollY;
 const root=document.querySelector(scopeSel)||document.body;
 const hiddenUp=e=>{for(let a=e;a;a=a.parentElement){if(a.hidden)return true;const c=getComputedStyle(a);if(c.display==="none"||c.visibility==="hidden"||c.opacity==="0"||c.contentVisibility==="hidden")return true;if(a.tagName==="DETAILS"&&!a.open&&a!==e&&!(e.tagName==="SUMMARY"&&e.parentElement===a)&&!a.querySelector(":scope>summary")?.contains(e))return true}return false};
 const tiny=r=>r.width<=1||r.height<=1;
 const label=e=>{let s=e.tagName.toLowerCase()+(e.id?"#"+e.id:"")+[...e.classList].slice(0,2).map(c=>"."+c).join("");const t=(e.innerText||e.value||e.getAttribute("aria-label")||"").trim().replace(/\s+/g," ").slice(0,28);return t?s+' "'+t+'"':s};
 const box=r=>({l:r.left+sx,r:r.right+sx,t:r.top+sy,b:r.bottom+sy});
 const els=[...root.querySelectorAll("*")].filter(e=>e.getClientRects().length&&!hiddenUp(e)&&!e.closest(".skip-link"));
 const scroller=e=>{for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){const c=getComputedStyle(a);if(/(auto|scroll)/.test(c.overflowX))return a}return null};
 // overflow
 const sw=document.documentElement.scrollWidth;if(sw>vw+1)V.push({rule:"overflow-page",where:"document",detail:"scrollWidth "+sw+" > "+vw});
 const over=new Set();for(const e of els){const r=e.getBoundingClientRect();if(tiny(r)||scroller(e))continue;if(r.right>vw+1||r.left<-1){if(e.parentElement&&over.has(e.parentElement)){over.add(e);continue}over.add(e);V.push({rule:"overflow-element",where:label(e),detail:"x "+r.left.toFixed(1)+".."+r.right.toFixed(1)+" outside 0.."+vw})}}
 // clipping
 for(const e of els){const c=getComputedStyle(e);const r=e.getBoundingClientRect();if(tiny(r)||["TEXTAREA","INPUT","SELECT"].includes(e.tagName))continue;
  if(/(hidden|clip)/.test(c.overflowX)&&e.scrollWidth>e.clientWidth+1)V.push({rule:"clip",where:label(e),detail:"content "+e.scrollWidth+"px wide in "+e.clientWidth+"px"+(c.textOverflow==="ellipsis"?" (ellipsis)":"")});
  if(/(hidden|clip)/.test(c.overflowY)&&e.scrollHeight>e.clientHeight+1)V.push({rule:"clip",where:label(e),detail:"content "+e.scrollHeight+"px tall in "+e.clientHeight+"px"});}
 // leaves: text runs per line + controls
 const leaves=[];const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeValue.trim()&&n.parentElement&&els.includes(n.parentElement)?1:2});
 const range=document.createRange();for(let n;(n=tw.nextNode());){range.selectNodeContents(n);for(const r of range.getClientRects()){if(r.width<1||r.height<1)continue;leaves.push({node:n,el:n.parentElement,kind:"text",...box(r),h:r.height})}}
 for(const e of els)if(e.matches("input:not([type=hidden]),select,textarea,img")){const r=e.getBoundingClientRect();if(!tiny(r))leaves.push({node:e,el:e,kind:"control",...box(r),h:r.height})}
 // overlap between leaves of different nodes (lines of one run never compared)
 for(let i=0;i<leaves.length;i++)for(let j=i+1;j<leaves.length;j++){const a=leaves[i],b=leaves[j];if(a.node===b.node||a.el.contains(b.el)&&a.kind==="control"||b.el.contains(a.el)&&b.kind==="control")continue;
  const w=Math.min(a.r,b.r)-Math.max(a.l,b.l),h=Math.min(a.b,b.b)-Math.max(a.t,b.t);
  if(w>2&&h>0.4*Math.min(a.h,b.h))V.push({rule:"overlap",where:label(a.el)+" x "+label(b.el),detail:"intersect "+w.toFixed(1)+"x"+h.toFixed(1)+"px"})}
 // containment: a leaf stays inside the nearest ancestor that paints a boundary
 const bg=e=>{const c=getComputedStyle(e);return c.backgroundColor};
 const painted=e=>{const c=getComputedStyle(e);const all4=["Top","Right","Bottom","Left"].every(s=>parseFloat(c["border"+s+"Width"])>0&&c["border"+s+"Style"]!=="none");
  const fill=!/rgba\(.*, 0\)$|transparent/.test(c.backgroundColor)&&e.parentElement&&c.backgroundColor!==bg(e.parentElement);return all4||fill||c.boxShadow!=="none"};
 const seen=new Set();for(const L of leaves){let p=L.kind==="control"?L.el.parentElement:L.el;while(p&&p!==document.body&&!painted(p))p=p.parentElement;if(!p||p===document.body)continue;
  const r=box(p.getBoundingClientRect());const out=Math.max(r.l-L.l,L.r-r.r,r.t-L.t-2,L.b-r.b-2);
  if(out>1){const k=label(L.el)+"|"+label(p);if(seen.has(k))continue;seen.add(k);V.push({rule:"containment",where:label(L.el)+" in "+label(p),detail:"sticks out "+out.toFixed(1)+"px"})}}
 // same-kind siblings in one unbroken run: a column shares its inline-start edge (right in RTL),
 // and its end edge too when the boxes paint; gaps inside the run are even; a row shares its top
 for(const p of [root,...els]){const rtl=getComputedStyle(p).direction==="rtl";const runs=[];let cur=null;
  for(const k of p.children){if(!els.includes(k))continue;const key=typeof k.className==="string"&&k.className.trim()?k.tagName+"."+k.className.trim():null;
   if(key&&cur&&cur.key===key)cur.items.push(k);else{cur=key?{key,items:[k]}:null;if(cur)runs.push(cur)}}
  for(const {key,items} of runs){if(items.length<2)continue;const rs=items.map(e=>e.getBoundingClientRect());if(rs.some(tiny))continue;
   const stacked=rs.every((r,i)=>i===0||r.top>=rs[i-1].bottom-1);const row=rs.every(r=>Math.abs(r.top-rs[0].top)<=1);
   const spread=f=>Math.max(...rs.map(f))-Math.min(...rs.map(f));
   if(stacked){const ds=spread(r=>rtl?r.right:r.left),de=spread(r=>rtl?r.left:r.right);
    if(ds>1)V.push({rule:"align",where:label(p)+" > "+key,detail:"stacked siblings start at different edges ("+ds.toFixed(1)+"px)"});
    else if(de>1&&items.every(painted))V.push({rule:"align",where:label(p)+" > "+key,detail:"stacked painted boxes end "+de.toFixed(1)+"px apart"});
    const gaps=rs.slice(1).map((r,i)=>r.top-rs[i].bottom);if(gaps.length>1&&Math.max(...gaps)-Math.min(...gaps)>1)V.push({rule:"spacing",where:label(p)+" > "+key,detail:"gaps "+gaps.map(x=>x.toFixed(1)).join("/")+"px"})}
   else if(!row&&items.length===2&&Math.abs(rs[0].top-rs[1].top)<Math.min(rs[0].height,rs[1].height)/2)V.push({rule:"align",where:label(p)+" > "+key,detail:"row siblings tops differ "+Math.abs(rs[0].top-rs[1].top).toFixed(1)+"px"})}}
 // target size (WCAG 2.5.8): 24px, or a 24px circle around it touches no other target; inline links in text are exempt
 const targets=els.filter(e=>e.matches("button,a[href],summary,select,textarea,input:not([type=hidden]),[role=button]")).map(e=>e.matches("input[type=radio],input[type=checkbox]")&&e.closest("label")?e.closest("label"):e);
 const inlineLink=e=>e.tagName==="A"&&getComputedStyle(e).display==="inline"&&[...e.parentElement.childNodes].some(n=>n!==e&&n.nodeType===3&&n.nodeValue.trim());
 const trs=targets.map(e=>({e,r:e.getBoundingClientRect()}));
 for(const {e,r} of trs){if(tiny(r)||inlineLink(e)||(r.width>=24&&r.height>=24))continue;const cx=r.left+r.width/2,cy=r.top+r.height/2;
  const near=trs.some(o=>o.e!==e&&!o.e.contains(e)&&!e.contains(o.e)&&Math.hypot(Math.max(o.r.left-cx,0,cx-o.r.right),Math.max(o.r.top-cy,0,cy-o.r.bottom))<12);
  if(near)V.push({rule:"target-size",where:label(e),detail:r.width.toFixed(0)+"x"+r.height.toFixed(0)+"px with a neighbour inside 12px"})}
 // focus ring must not be cut by an ancestor that clips
 const f=document.activeElement;if(f&&f!==document.body&&root.contains(f)){const c=getComputedStyle(f);if(c.outlineStyle!=="none"&&parseFloat(c.outlineWidth)>0){const g=parseFloat(c.outlineWidth)+parseFloat(c.outlineOffset||0);const r=f.getBoundingClientRect();
  for(let a=f.parentElement;a&&a!==document.body;a=a.parentElement){const ac=getComputedStyle(a);if(/(hidden|clip|auto|scroll)/.test(ac.overflowX+ac.overflowY)){const q=a.getBoundingClientRect();if(r.left-g<q.left-0.5||r.right+g>q.right+0.5||r.top-g<q.top-0.5||r.bottom+g>q.bottom+0.5)V.push({rule:"focus-clipped",where:label(f)+" in "+label(a),detail:"outline "+g+"px cut by overflow"})}}}}
 return V;
}`;

export async function audit(b,scope="main"){
 const v=await b.evaluate("("+AUDIT+")("+JSON.stringify(scope)+")");
 const fr=frameContinuity(await frames(b,scope));
 return [...v,...fr];
}

// Planted defects, one per rule, appended to the live page: a gate that cannot see these is
// blind, whatever it reports on the real screens. Styles go through the CSSOM (el.style), because
// the page CSP drops inline style attributes. Every probe carries "probe" in its class.
export const PLANT=String.raw`(()=>{
 const el=(tag,cls,css,text,parent)=>{const e=document.createElement(tag);e.className=cls;e.style.cssText=css;if(text)e.textContent=text;(parent||host).append(e);return e};
 const host=document.createElement("div");host.className="probe-host";host.dir="rtl";
 host.style.cssText="position:relative;display:block;margin:24px 16px;padding:12px;background:#fff;border:1px solid #333";
 el("p","probe-wide","width:3000px;margin:0","רחב מדי");
 el("p","probe-clip","overflow:hidden;height:6px;margin:0","טקסט שנחתך בגובה");
 el("p","probe-over-a","margin:0;line-height:20px","שורה ראשונה");el("p","probe-over-b","margin:-16px 0 0;line-height:20px","שורה שנייה");
 const box=el("div","probe-box","background:#eef;border:1px solid #99a;padding:4px;width:120px");el("span","probe-out","display:inline-block;transform:translateX(-90px)","יוצא מהקופסה",box);
 el("div","probe-col","background:#eee;border:1px solid #999;height:20px");el("div","probe-col","background:#eee;border:1px solid #999;height:20px;margin-inline-start:10px");
 for(const m of [4,4,20])el("div","probe-gap","height:10px;margin-top:"+m+"px");
 const t=el("div","probe-targets","display:flex;gap:2px");for(const x of ["א","ב"])el("button","probe-t","width:14px;height:14px;padding:0;min-height:0;min-width:0",x,t);
 const c=el("div","probe-clipper","overflow:hidden;padding:0");el("button","probe-focus","display:block;width:100%;outline:3px solid #000;outline-offset:2px","מיקוד",c);
 el("div","probe-frame-a","border:1px solid #333;border-bottom:0;height:20px;width:200px");el("div","probe-frame-b","border:1px solid #333;border-top:0;height:20px;width:196px");
 el("div","probe-gap-a","border:1px solid #333;border-bottom:0;height:20px;width:200px;margin-top:8px");el("div","probe-gap-b","border:1px solid #333;border-top:0;height:20px;width:200px;margin-top:3px");
 (document.querySelector("main")||document.body).append(host);
 host.querySelector(".probe-focus").focus();
 return host.getBoundingClientRect().height>100})()`;

// One line per rule with its count, then the first three cases of each: readable in a CI log.
export function report(list){
 const by=new Map();for(const f of list){if(!by.has(f.rule))by.set(f.rule,[]);by.get(f.rule).push(f)}
 return "\n"+[...by].map(([rule,xs])=>rule+": "+xs.length+" case(s)\n"+xs.slice(0,3).map(f=>`  [${f.state||f.q||"default"} @${f.width}${f.zoom?" zoom "+f.zoom:""}${f.spacing?" text-spacing":""}] ${f.where} (${f.detail})`).join("\n")).join("\n");
}
