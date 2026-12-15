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
