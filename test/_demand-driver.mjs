// The shared driver of demand evidence experiment 01: one real browser, the real page, both arms.
// Used by test/demand-evidence-browser.test.mjs and by scripts/demand-batch.mjs.
//
// Both arms run the same app.js (the approved one with the two proposals applied on a temporary copy), the same
// server files and the same answers. The single difference is the query flag: "pilot=1" against "pilot=1&evidence=1".
// The walk follows the screens the page actually shows, never a fixed list of expected screens. It answers from a
// case's answers by question id (docs/release-readiness/demand-question-ids.json) and keeps only what was on screen.
// A question the page requires and the case leaves open ends the case as needs_input: there are no silent defaults.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {join} from "node:path";
import {openBrowser,root} from "./_browser.mjs";
import {app} from "./_proposal-evidence.mjs";

export const QUESTIONS=JSON.parse(readFileSync(join(root,"docs/release-readiness/demand-question-ids.json"),"utf8"));
const Q=Object.fromEntries(QUESTIONS.questions.map(q=>[q.id,q]));
export const VARIANTS={control:"pilot=1",evidence:"pilot=1&evidence=1"};
// Every question id the walk below reads. A test holds this list equal to the ids in the mapping file.
export const HANDLED=["offer_sentence","hard_before","asked_for","their_difficulty","goal","hours_free","way","hours_per_client","decision","evidence_task_confirm","buyer_from_evidence","buyer","buyer_none_yet","access","demand","support_case","support","ability"];

// Moves the page clock to 09:00 UTC of the given day, so validity by date can be checked on any real day.
export const clock=day=>`(()=>{const R=Date,shift=R.parse(${JSON.stringify(day+"T09:00:00Z")})-R.now();function D(...a){return new.target?Reflect.construct(R,a.length?a:[R.now()+shift],new.target):new D().toString();}D.prototype=R.prototype;D.now=()=>R.now()+shift;D.parse=R.parse;D.UTC=R.UTC;globalThis.Date=D;})()`;

// One browser for one arm. snapshot is the text of demand-snapshot.js to serve (null serves the file in the repository).
// The same files are served in both arms; instead stays mutable so a test can swap the snapshot between page loads.
export async function openArm({variant="control",snapshot=null,day=null,width=390,height=900}={}){
 if(!VARIANTS[variant])throw Error("unknown variant: "+variant);
 const instead={"/app.js":app};
 if(snapshot!=null)instead["/demand-snapshot.js"]=snapshot;
 const b=await openBrowser({instead});
 if(day)await b.send("Page.addScriptToEvaluateOnNewDocument",{source:clock(day)});
 return {b,instead,variant,day,width,height,open:()=>b.open(VARIANTS[variant],{width,height}),close:()=>b.close()};
}

const S=JSON.stringify;
const VIS=`const vis=e=>e.checkVisibility()&&!e.closest("details:not([open])>:not(summary)");`;
const TYPE=`const type=(e,v)=>{for(let d=e.closest("details");d;d=d.parentElement.closest("details"))d.open=true;e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));};`;
const BUTTON=prefix=>`[...document.querySelectorAll("#panel button")].find(e=>e.innerText.trim().startsWith(${S(prefix)})&&vis(e))`;
const NONE_YET="/^\\u05d0\\u05d9\\u05df \\u05dc\\u05d9/";   // the "no audience yet" button, matched without typing its label
const START="לגלות כיוונים מהניסיון שלי",ONWARD="לראות מה צריך כדי להרוויח מזה",CHECK="לבדוק אם מישהו צריך את זה";

export const view=b=>b.evaluate(`document.querySelector("#panel")?.dataset.designView||""`);
// Waits until every evidence slot on the screen finished drawing. With the flag off there is no slot and this returns at once.
export async function slots(b){
 const r=await b.evaluate(`new Promise(r=>{const t0=performance.now();(function w(){const s=[...document.querySelectorAll(".sig-slot")],ok=s.every(x=>x.dataset.ready);if(ok||performance.now()-t0>4000)r({count:s.length,ok});else setTimeout(w,20)})()})`);
 if(!r.ok)throw Error("the evidence panel did not finish drawing");
 return r.count;
}
const act=async(b,what,js)=>{if(!await b.evaluate(`(()=>{${VIS}${TYPE}${js}})()`))throw Error("not on screen: "+what);await b.settle();};
export const press=(b,sel)=>act(b,sel,`const x=[...document.querySelectorAll(${S(sel)})].find(e=>vis(e)&&!e.disabled);x?.click();return !!x`);
export const fill=(b,sel,value)=>act(b,sel,`const e=document.querySelector(${S(sel)});if(e)type(e,${S(String(value))});return !!e`);
export const clickLabel=(b,prefix)=>act(b,prefix,`const x=${BUTTON(prefix)};if(x&&!x.disabled)x.click();return !!x&&!x.disabled`);
export const canClick=(b,prefix)=>b.evaluate(`(()=>{${VIS}const x=${BUTTON(prefix)};return !!x&&!x.disabled})()`);
export const exists=(b,sel)=>b.evaluate(`(()=>{${VIS}return [...document.querySelectorAll(${S(sel)})].some(vis)})()`);
const LABEL=text=>`[...document.querySelectorAll("#panel label")].find(x=>x.innerText.trim()===${S(text)}&&x.htmlFor&&vis(x))`;
export const hasLabel=(b,text)=>b.evaluate(`(()=>{${VIS}return !!${LABEL(text)}})()`);
export const fillLabel=(b,text,value)=>act(b,text,`const l=${LABEL(text)},e=l&&document.getElementById(l.htmlFor);if(e)type(e,${S(String(value))});return !!e`);
const radio=(b,name,value)=>press(b,`#panel input[type=radio][name=${S(name)}][value=${S(value)}]`);

// What a person sees on the current screen: the rendered text of the panel, the values typed into visible fields,
// the visible links and the evidence ids that are visibly drawn. What the evidence panel keeps inside closed details
// is kept apart (collapsed): it is one click away, and it is not counted as shown.
const CAPTURE=`(()=>{const p=document.querySelector("#panel");${VIS}
 const fields=[...p.querySelectorAll("textarea,input:not([type=radio]):not([type=checkbox]):not([type=hidden])")].filter(e=>vis(e)&&e.value.trim()).map(e=>{const l=e.labels?.[0]?.innerText.trim()||e.getAttribute("aria-label")||"";return (l?l+": ":"")+e.value.trim()});
 const text=p.innerText.trim();
 const words=n=>{const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT),a=[];for(let t;(t=w.nextNode());){const s=t.nodeValue.trim();if(s)a.push(s);}return a.join(" ");};
 return {screen:p.dataset.designView||"",visible_text:fields.length?text+"\\n\\n"+fields.join("\\n"):text,
  visible_links:[...p.querySelectorAll("a[href]")].filter(vis).map(a=>({text:a.innerText.trim(),href:a.getAttribute("href")})),
  evidence_ids:[...new Set([...p.querySelectorAll("[data-evidence-id]")].filter(vis).map(e=>e.dataset.evidenceId).filter(Boolean))],
  picked:[...p.querySelectorAll("input[type=radio]:checked")].filter(vis).map(e=>e.name+"="+e.value),
  collapsed:[...p.querySelectorAll(".sig-slot details:not([open])")].filter(d=>d.checkVisibility()&&!d.parentElement.closest("details:not([open])")).map(d=>[...d.children].filter(c=>c.tagName!=="SUMMARY").map(words).join(" ")).filter(Boolean),
  clarifying_question:[...p.querySelectorAll(".sig-ask")].filter(vis).map(e=>e.innerText.trim())[0]||null,
  panel:[...p.querySelectorAll(".sig-slot")].map(e=>e.dataset.evidence||""),
  slot_text:[...p.querySelectorAll(".sig-slot")].map(e=>e.innerText.trim()),
  overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth}})()`;
// The decision the evidence view last drew. Asked only in the evidence arm, so the control arm never loads the module.
const DECISION=`import("./demand-evidence-view.js").then(m=>m.lastDecision()||null)`;
export async function capture(arm){
 await slots(arm.b);
 const shown=await arm.b.evaluate(CAPTURE);
 shown.decision=arm.variant==="evidence"&&shown.panel.length?await arm.b.evaluate(DECISION):null;
 return shown;
}

const option=(id,value)=>{const o=Q[id].options.find(x=>x.value===value);if(!o)throw Error("unknown value for "+id+": "+S(value));return o;};
const pick=id=>async c=>{if(!c.has(id))return c.need(id);await clickLabel(c.b,option(id,c.use(id)).text);};
const STEPS={
 async ownWords(c){
  if(c.has("offer_sentence"))await fillLabel(c.b,Q.offer_sentence.text,c.use("offer_sentence"));
  if(c.has("hard_before"))await fillLabel(c.b,Q.hard_before.text,c.use("hard_before"));
  await clickLabel(c.b,ONWARD);
 },
 async askOne(c){
  if(!c.has("asked_for"))return c.need("asked_for");
  await fillLabel(c.b,Q.asked_for.text,c.use("asked_for"));await clickLabel(c.b,"להמשיך");
 },
 async ownAsked(c){
  if(c.has("offer_sentence"))await fillLabel(c.b,Q.offer_sentence.text,c.use("offer_sentence"));
  if(c.has("their_difficulty"))await fillLabel(c.b,Q.their_difficulty.text,c.use("their_difficulty"));
  await clickLabel(c.b,ONWARD);
 },
 async ways(c){
  for(const id of ["goal","hours_free"])if(c.has(id))await fillLabel(c.b,Q[id].text,c.use(id));
  if(c.has("way"))await radio(c.b,"early-way",option("way",c.use("way")).value);
  if(c.has("hours_per_client")&&await hasLabel(c.b,Q.hours_per_client.text))await fillLabel(c.b,Q.hours_per_client.text,c.use("hours_per_client"));
  await clickLabel(c.b,"להמשיך");
 },
 async decision(c){
  if(!c.has("decision"))return c.need("decision");
  const value=option("decision",c.use("decision")).value;
  await radio(c.b,"ux-decision",value);
  if(value!=="check")return c.end("stopped");
  if(!await canClick(c.b,CHECK)){   // the page asks for one sentence before it offers the reality check
   let asked=null;
   for(const id of ["hard_before","their_difficulty"])if(await hasLabel(c.b,Q[id].text_on_decision))asked=id;
   if(!asked)throw Error("the decision screen offers no way on to the reality check");
   if(!c.has(asked))return c.need(asked,Q[asked].text_on_decision);
   await fillLabel(c.b,Q[asked].text_on_decision,c.use(asked));
  }
  await clickLabel(c.b,CHECK);
 },
 async buyer(c){
  await slots(c.b);
  let written=false;
  if(c.arm.variant==="evidence"){
   if(await exists(c.b,".sig-yes")){
    if(!c.has("evidence_task_confirm"))return c.need("evidence_task_confirm");
    const a=option("evidence_task_confirm",c.use("evidence_task_confirm")).value;
    if(a!=="skip"){await press(c.b,a==="yes"?".sig-yes":".sig-no");await slots(c.b);}
   }
   const mode=c.has("buyer_from_evidence")?option("buyer_from_evidence",c.use("buyer_from_evidence")).value:"ignore";
   if(mode==="accept"&&await exists(c.b,".sig-use")){await press(c.b,".sig-use");written=true;}
   if(mode==="reject"&&await exists(c.b,".sig-reject")){await press(c.b,".sig-reject");await slots(c.b);}
  }
  if(!written&&c.answers.buyer_none_yet===true){
   c.use("buyer_none_yet");await c.keep();
   await act(c.b,"the no-audience-yet button",`const x=[...document.querySelectorAll("#panel button")].find(e=>${NONE_YET}.test(e.innerText.trim())&&vis(e)&&!e.disabled);x?.click();return !!x`);
   return;
  }
  if(!written){if(!c.has("buyer"))return c.need("buyer");await fill(c.b,"#j-buyer",c.use("buyer"));}
  await c.keep();                 // what is on screen once a buyer is written, before moving on
  await press(c.b,"#panel button.primary");
 },
 access:pick("access"),demand:pick("demand"),ability:pick("ability"),
 async support(c){
  if(!c.has("support"))return c.need("support");
  const o=option("support",c.use("support"));
  if(c.has("support_case"))await fill(c.b,Q.support_case.selector,c.use("support_case"));
  if(!await canClick(c.b,o.text)){if(o.value==="grounded"&&!c.has("support_case"))return c.need("support_case");throw Error("the support choice is not available: "+o.value);}
  await clickLabel(c.b,o.text);
 },
 async ready(c){return c.end("done");}
};

// Walks one case in one arm. Returns {status,next_question,error,path,screens,answers_used,answers_unused}.
// screens holds what was on screen at the buyer step (once a buyer is written) and on the last screen reached.
// until names a screen to stop on before answering it (status "paused"), for tests that go on by hand from there.
export async function walk(arm,item,{until=null}={}){
 const answers=item&&item.answers&&typeof item.answers==="object"&&!Array.isArray(item.answers)?item.answers:{};
 const out={status:"error",next_question:null,error:null,path:[],screens:[],answers_used:[],answers_unused:[]};
 const done=()=>{out.answers_unused=Object.keys(answers).filter(k=>!out.answers_used.includes(k));return out;};
 const c={b:arm.b,arm,answers,
  has:id=>answers[id]!==undefined&&answers[id]!==null&&String(answers[id]).trim()!=="",
  use:id=>{if(!out.answers_used.includes(id))out.answers_used.push(id);return answers[id];},
  keep:async()=>{out.screens.push(await capture(arm));},
  end:async status=>{out.status=status;await c.keep();return out;},
  need:async(id,text)=>{out.status="needs_input";out.next_question={id,text:text??Q[id]?.text??Q[id]?.heading??id};await c.keep();return out;}};
 try{
  if(typeof item?.user_text!=="string"||!item.user_text.trim()){out.status="needs_input";out.next_question={id:"user_text",text:"user_text"};return done();}
  await arm.open();
  await press(arm.b,"#route-discover");await fill(arm.b,"#input",item.user_text);await clickLabel(arm.b,START);
  for(let turn=0;turn<16;turn++){
   await slots(arm.b);
   const screen=await view(arm.b);
   out.path.push(screen);
   if(screen===until)return c.end("paused").then(done);
   if(!Object.hasOwn(STEPS,screen)){out.error="unsupported screen: "+(screen||"(unnamed)");await c.keep();return done();}
   if(await STEPS[screen](c))return done();
   if(await view(arm.b)===screen){out.error="the screen did not advance: "+screen;await c.keep();return done();}
  }
  out.error="too many screens";
 }catch(e){out.status="error";out.error=String(e?.message||e);try{await c.keep();}catch{}}
 return done();
}

export const sha256=text=>createHash("sha256").update(text,"utf8").digest("hex");
// The two records of one case in one arm: what was visibly shown, and apart from it the trace behind it.
export function records(item,arm,res,{source_sha256=null,synthetic=null}={}){
 const visible={case_id:item?.case_id??null,variant:arm.variant,status:res.status,
  visible_text:res.screens.map(s=>s.visible_text).join("\n\n-----\n\n"),
  visible_links:res.screens.flatMap(s=>s.visible_links),
  next_question:res.next_question,
  screens:res.screens.map(s=>({screen:s.screen,visible_text:s.visible_text,visible_links:s.visible_links}))};
 const trace={case_id:visible.case_id,variant:arm.variant,status:res.status,error:res.error,path:res.path,day:arm.day,
  snapshot_sha256:source_sha256,synthetic,
  answers_used:res.answers_used,answers_unused:res.answers_unused,
  evidence_ids_shown:[...new Set(res.screens.flatMap(s=>s.evidence_ids))],
  screens:res.screens.map(s=>({screen:s.screen,panel:s.panel,evidence_ids_shown:s.evidence_ids,clarifying_question:s.clarifying_question,evidence_panel_text:s.slot_text,picked:s.picked,collapsed_text:s.collapsed,
   decision:s.decision&&{screen:s.decision.screen,lead:s.decision.trace.lead,question:s.decision.trace.question,zero:s.decision.trace.zero,included:s.decision.trace.directions,blocked:s.decision.trace.blocked,signals:s.decision.trace.signals,opportunities:s.decision.trace.opportunities}})),
  visible_sha256:sha256(S({status:visible.status,visible_text:visible.visible_text,visible_links:visible.visible_links,next_question:visible.next_question}))};
 return {visible,trace};
}
