// Reading friction against what the person gets, per screen, on a phone (390 wide).
// The owner's rule (21.12): people have a budget of words to read, and each stretch of reading has to end
// in something they get, or they lose focus. A word count alone is easy to pass with a bad screen
// (objective-audit, line 15), so the screen is read as stretches:
//  - a stop is something the person gets or does: a line about them (their choice or their words,
//    data-reward="echo"), something new made for them (data-reward="made"), or the step forward
//    (an answer to pick, the text box, the main button, a direction to choose);
//  - a stretch is the words read from one stop to the next, top to bottom; the longest one is the friction;
//  - on top of that, in the first screenful: the words that cost (outside stops: not a choice, not about the person),
//    and how many things can be clicked; the labels of choices are counted there, as choices.
// A word is a run of letters or digits; labels of things to click count, because they are read too.
// The budget numbers are a hypothesis (21.12), to be checked against people, not a finding.

export const BUDGET={stretch:25,firstScreen:45,choices:8};

export const READ=`(()=>{
 const vh=innerHeight,main=document.querySelector("main")||document.body;
 const vis=e=>{for(let x=e;x&&x!==document.body;x=x.parentElement){const s=getComputedStyle(x);if(s.display==="none"||s.visibility==="hidden"||x.hidden)return false;if(x.tagName==="DETAILS"&&!x.open&&x!==e&&!e.closest("summary"))return false;}return e.getClientRects().length>0};
 const words=t=>(t.match(/[\\p{L}\\p{N}]+/gu)||[]).length;
 const top=e=>e.getBoundingClientRect().top+scrollY;
 const out=e=>!!e.closest("header,nav,footer");
 const STOP="[data-reward],.pain-option,.pain-chip,.route-option,textarea,button.primary,.atlas-select-label";
 const actions=[...main.querySelectorAll("button,a[href],input:not([type=hidden]),textarea,select,summary")].filter(vis).filter(a=>!out(a));
 let fold=0,cost=0,all=0,run=0,text="";const stretches=[],texts=[];
 const close=()=>{stretches.push(run);texts.push(text.trim().slice(0,90));run=0;text=""};
 const add=(t,e)=>{const w=words(t);all+=w;if(top(e)<vh)fold+=w;return w};
 // walked in reading order; a stop ends the stretch above it even when it has no text (an empty text box)
 const walk=x=>{for(const c of x.childNodes){
  if(c.nodeType===3){const e=c.parentElement;if(e&&vis(e)&&!out(e)){const w=add(c.textContent,e);run+=w;if(top(e)<vh)cost+=w;text+=" "+c.textContent.replace(/\\s+/g," ");}}
  else if(c.nodeType===1&&!["SCRIPT","STYLE"].includes(c.tagName)){
   if(c.matches(STOP)&&vis(c)&&!out(c)){close();const t=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);let n;while((n=t.nextNode()))if(n.parentElement&&vis(n.parentElement))add(n.textContent,n.parentElement);continue;}
   walk(c);}}};
 walk(main);close();
 const rewards=[...main.querySelectorAll("[data-reward]")].filter(vis).filter(e=>top(e)<vh).map(e=>e.dataset.reward);
 return {all,fold,cost,stretch:Math.max(0,...stretches),toFirstStop:stretches[0]||0,stretches,texts,
  choices:actions.filter(a=>top(a)<vh).length,rewards};
})()`;

export const over=(m,b=BUDGET,{reward=true}={})=>[
 m.stretch>b.stretch&&`${m.stretch} words read in a row with nothing to get or do (budget ${b.stretch})`,
 m.cost>b.firstScreen&&`${m.cost} words to read in the first screenful that are neither a choice nor about the person (budget ${b.firstScreen})`,
 m.choices>b.choices&&`${m.choices} things to click in the first screenful (budget ${b.choices})`,
 reward&&!m.rewards.length&&"nothing about the person in the first screenful",
].filter(Boolean);
