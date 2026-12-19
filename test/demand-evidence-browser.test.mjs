// Demand evidence experiment 01 (flag evidence=1, off by default), in a real browser at phone and desktop widths.
// Both arms run the same app.js (the approved file plus the two proposal patches, on a temporary copy), the same
// answers and the same local rules; the flag is the only thing that differs. What these tests protect:
//  - a signal is shown only inside its limits: dated, with its source link, another explanation and one question;
//  - a lapsed record, a record under review, a contradiction and a do-not-recommend record never lead a direction;
//  - evidence belongs to the organisation it names and to the direction the graduate states now, also after a change;
//  - only the evidence moves the decision: an unrelated change moves nothing, and removing a signal removes its claim;
//  - with the flag off the page loads no evidence file and draws no panel.
// Every record here comes from the synthetic fixture: invented organisations and sources, marked as such on screen.
import test,{after} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {setTimeout as delay} from "node:timers/promises";
import {chrome,root} from "./_browser.mjs";
import {openArm,walk,capture,fill,press,exists,view,HANDLED,QUESTIONS,VARIANTS} from "./_demand-driver.mjs";
import {build,moduleText,sha256} from "../scripts/demand-import.mjs";
import {UNKNOWN} from "../demand-evidence.js";

const opts={skip:!chrome&&!process.env.COMPASS_REQUIRE_BROWSER,timeout:240000};
const DAY="2026-12-02",LATER="2100-01-05";

const BYTES=readFileSync(join(root,"test/fixtures/demand/compass-demand-v1.synthetic.json")),SHA=sha256(BYTES);
const RAW=JSON.parse(BYTES.toString("utf8"));
const sig=id=>RAW.signals.find(s=>s.signal_id===id);
// The snapshot file the page gets. The fixture goes through the same import as a real export. change edits the export
// before the import (what another export would hold); late edits the built file (what a tampered file would hold).
const snap=(change=()=>{},late=()=>{})=>{const raw=JSON.parse(BYTES.toString("utf8"));change(raw);const built=build(raw,{sha:SHA}).snapshot;late(built);return moduleText(built);};
const FIXTURE=snap();
const drop=(...ids)=>raw=>{raw.signals=raw.signals.filter(s=>!ids.includes(s.signal_id));};

// Sample profiles, written for these tests.
const TENDER="עבדתי שלוש שנים כרכזת מכרזים בחברת תשתיות. בניתי טבלת בדיקה של תנאי סף וחוסרים בתיק ההגשה, ומאז הפסקנו להיפסל על מסמך חסר.";
const HR="אני מנהלת משאבי אנוש בחברה של 80 עובדים. בניתי תהליך קליטה לעובדים חדשים עם רשימת משימות ושיחת סוף שבוע ראשון, ומאז פחות עובדים עוזבים בחודש הראשון. הייתי רוצה להגיע ל-3,000 שקל בחודש, ויש לי 5 שעות בשבוע.";
const COLLECT="אני מנהלת חשבונות בחברת שירות. בניתי גיליון שמעדכן סטטוס גבייה פעם אחת ומעביר אותו לשתי המערכות, ומאז נחסכו טעויות בין הנהלת החשבונות למכירות.";
const SHORT="למדתי אוטומציה ואני רוצה לעזור לעסקים קטנים.";
const PAID="עבדתי שלוש שנים כרכזת מכרזים בחברת תשתיות. בניתי טבלת בדיקה של תנאי סף וחוסרים בתיק ההגשה, ושילמו לי 1,500 שקל על בדיקה של תיק הגשה.";
const BASE={hard_before:"כל הגשה נבדקה ידנית ומסמכים חסרים התגלו מאוחר",decision:"check",access:"direct",demand:"unknown",support:"explore"};
const OTHER="מנהלת רכש בחברת בנייה";
const ORG_A="עיריית דוגמה א (נתוני בדיקה)",ORG_B="חברת דוגמה ב (נתוני בדיקה)",ORG_E="חברת דוגמה ה (נתוני בדיקה)",ORG_F="חברת דוגמה ו (נתוני בדיקה)";
const SYNTHETIC="נתוני בדיקה סינתטיים. הארגונים והמקורות כאן מומצאים.";
const SOURCE="https://synthetic-source.invalid/";
// The files the flag adds, by their path from the site root. With the flag off the page asks for none of them.
// The whole path is compared: a file of another module that shares a file name is a different file.
const EVIDENCE_FILES=["/demand-evidence-view.js","/demand-snapshot.js","/demand-evidence.js"];
// Words the panel never uses: a promise, a chance, a forecast of income.
const FORBIDDEN=/מובטח|בטוח|תרוויח|צפוי|הכנסה של|סיכוי|הסתברות|אחוז|%/;

// One browser at a time: an arm stays open while the next test asks for the same flag, width and day.
let current=null;
async function arm(variant,width,day=DAY){
 const key=[variant,width,day].join("|");
 if(current?.key!==key){await current?.a.close();current=null;current={key,a:await openArm({variant,width,day,snapshot:FIXTURE})};}
 return current.a;
}
after(async()=>{await current?.a.close();});

// Walks the real journey. Stops on the buyer screen unless until is null; the last screen captured is what was shown.
async function go(a,text,{answers={},snapshot=FIXTURE,until="buyer"}={}){
 a.instead["/demand-snapshot.js"]=snapshot;
 return walk(a,{case_id:"browser-test",user_text:text,answers:{...BASE,...answers}},{until});
}
const has=(text,...parts)=>{for(const p of parts)assert.ok(text.includes(p),"expected on screen: "+p+"\n--- shown ---\n"+text);};
const lacks=(text,...parts)=>{for(const p of parts)assert.ok(!text.includes(p),"expected to be absent: "+p);};
const body=a=>a.b.evaluate("document.body.textContent");          // every text node, also inside closed details
const html=a=>a.b.evaluate("document.body.innerHTML");            // also attributes, so a link address shows here
const status=a=>a.b.evaluate(`document.querySelector(".sig-slot .sig-chosen")?.innerText.trim()||""`);
const field=a=>a.b.evaluate(`document.querySelector("#j-buyer").value`);
const openAll=a=>a.b.evaluate(`document.querySelectorAll(".sig-slot details").forEach(d=>{d.open=true})`);
const loaded=a=>a.b.evaluate(`performance.getEntriesByType("resource").map(r=>new URL(r.name).pathname)`);
const SLOT=`(()=>{const s=[...document.querySelectorAll(".sig-slot")],vis=e=>e.checkVisibility()&&!e.closest("details:not([open])>:not(summary)");
 return {tags:s.flatMap(x=>[...x.querySelectorAll("img,script,svg,b,iframe,object,style,form")].map(e=>e.tagName)),
  links:s.flatMap(x=>[...x.querySelectorAll("a")].map(a=>({href:a.getAttribute("href"),target:a.target,rel:a.rel}))),
  asks:s.flatMap(x=>[...x.querySelectorAll(".sig-ask")]).filter(vis).length,
  pwned:globalThis.__pwned??null}})()`;
const squash=t=>t.replace(/\s+/g," ").trim();
// The screen without the evidence panel: what the same screen holds in the arm with the flag off.
const outside=s=>squash(s.slot_text.reduce((t,x)=>x?t.replace(squash(x)," "):t,squash(s.visible_text)));

for(const width of [390,1280]){
 test(`${width}: a valid signal is shown inside its limits, dated, with its source, another explanation and one question`,opts,async()=>{
  const a=await arm("evidence",width),res=await go(a,TENDER),shot=res.screens.at(-1),text=shot.slot_text[0];
  assert.equal(res.status,"paused");
  assert.deepEqual(res.path,["ownWords","ways","decision","buyer"]);
  assert.deepEqual(shot.panel,["lead"]);
  has(text,SYNTHETIC,"ראיה חיצונית שנבדקה",
   "לפי מה שכתבתם, אתם יכולים: «לבנות טבלת בדיקה של תנאי סף וחוסרים בתיק ההגשה».",
   "למי כדאי לפנות: "+ORG_A,
   "למה: יש מקור ציבורי שנבדק ומראה שהמשימה הזאת קיימת אצלם.",
   "מה נצפה: "+sig("SYN-S01").observed_fact,
   "פרסום על זכייה או התקשרות ציבורית. פורסם ב-20.11.2026. נבדק ב-01.12.2026.",
   "המקור ↗",
   "הסבר אחר לאותה עובדה: "+sig("SYN-S01").alternative_explanation,
   "מה עדיין השערה: שהארגון יקנה שירות נוסף מבחוץ. הפרסום מראה שהמשימה קיימת אצלו.",
   "שאלה אחת לבירור: "+sig("SYN-S01").verification_question,
   "השלב: פנייה כדי לבדוק צורך. עוד לא הצעה ועוד לא מחיר.",
   `לפני פנייה ודאו: אתם לא מבטיחים עבודה בלי בדיקה של אדם; לא מדובר במכרזי רמ"י או נדל"ן.`);
  assert.doesNotMatch(text,FORBIDDEN);
  assert.deepEqual(shot.evidence_ids,["SYN-E01"]);
  assert.deepEqual(shot.visible_links,[{text:"המקור ↗",href:SOURCE+"award/a1"}]);
  const dom=await a.b.evaluate(SLOT);
  assert.equal(dom.asks,1,"one question on screen");
  for(const l of dom.links){assert.ok(l.href.startsWith(SOURCE));assert.equal(l.target,"_blank");assert.equal(l.rel,"noopener noreferrer");}
  assert.equal(shot.overflow,0);
  // the decision behind the screen: an approach to check a need, and willingness to buy stays unknown
  const t=shot.decision.trace,lead=t.directions.find(d=>d.id===t.lead);
  assert.equal(t.lead,"ext:SYN-OPP-01:SYN-S01");
  assert.equal(lead.level,"outreach");
  assert.equal(lead.conditions.purchase,UNKNOWN);
  assert.equal(t.synthetic,true);
  for(const f of EVIDENCE_FILES)assert.ok((await loaded(a)).includes(f),f);
  // the organisation the graduate accepts keeps its evidence on the action screen
  const full=await go(a,TENDER,{answers:{buyer_from_evidence:"accept"},until:null}),last=full.screens.at(-1);
  assert.equal(full.status,"done");
  assert.equal(last.screen,"ready");
  assert.deepEqual(last.panel,["lead"]);
  assert.deepEqual(last.evidence_ids,["SYN-E01"]);
  has(last.slot_text[0],SYNTHETIC,ORG_A,"מה נצפה: "+sig("SYN-S01").observed_fact,"המקור ↗","שאלה אחת לבירור: "+sig("SYN-S01").verification_question);
  assert.doesNotMatch(last.slot_text[0],FORBIDDEN);
  assert.equal(last.overflow,0);
  assert.deepEqual(a.b.consoleErrors,[]);
 });

 test(`${width}: a lapsed record and a record under review are absent from the page and from the file it loads`,opts,async()=>{
  const a=await arm("evidence",width),shot=(await go(a,TENDER)).screens.at(-1),all=await body(a),markup=await html(a);
  for(const id of ["SYN-S04","SYN-S05"]){
   const s=sig(id);
   assert.ok(s.organization.length>5&&s.observed_fact.length>10&&s.source_url.startsWith(SOURCE),id);
   // a sentence this record shares with a live record stays on screen through that one, so only its own sentences count
   const own=v=>RAW.signals.filter(x=>Object.values(x).includes(v)).length===1;
   assert.ok(own(s.observed_fact)&&own(s.source_url)&&own(s.alternative_explanation),id);
   lacks(all,s.organization,s.organization.replace(" (נתוני בדיקה)",""),s.observed_fact,s.alternative_explanation,...[s.verification_question].filter(own));
   lacks(markup,s.source_url);
   lacks(FIXTURE,s.organization,s.observed_fact,s.source_url);
  }
  const state=id=>shot.decision.trace.signals.find(s=>s.signal_id===id);
  assert.equal(state("SYN-S04").state,"inactive");
  assert.ok(state("SYN-S04").reasons.includes("expired"));
  assert.equal(state("SYN-S05").state,"inactive");
  assert.ok(state("SYN-S05").reasons.includes("needs_review"));
  assert.ok(!shot.evidence_ids.includes("SYN-E04")&&!shot.evidence_ids.includes("SYN-E05"));
  // raw fields of the export stay out of the file and out of the page
  const notes=RAW.signals.map(s=>s.internal_note).filter(Boolean);
  assert.ok(notes.length>0);
  lacks(FIXTURE,"internal_note",...notes);
  lacks(all,...notes);
 });

 test(`${width}: two records of one source count as one source, and the second waits behind a click`,opts,async()=>{
  const a=await arm("evidence",width),shot=(await go(a,TENDER)).screens.at(-1),text=shot.slot_text[0];
  has(text,"רשומות על הארגון הזה: 2. מקורות בלתי תלויים: 1. רשומות מאותו מקור נספרות כמקור אחד.","הרשומות הנוספות");
  lacks(text,sig("SYN-S02").observed_fact);
  assert.ok(shot.collapsed.some(c=>c.includes(sig("SYN-S02").observed_fact)));
  const t=shot.decision.trace,lead=t.directions.find(d=>d.id===t.lead);
  assert.deepEqual(lead.evidence_ids,["SYN-E01","SYN-E02"]);
  assert.equal(lead.sources,1);
  await openAll(a);
  const open=await capture(a);
  has(open.slot_text[0],sig("SYN-S02").observed_fact);
  assert.deepEqual(open.evidence_ids,["SYN-E01","SYN-E02","SYN-E03","SYN-E07","SYN-E06","SYN-E08"]);
  assert.deepEqual(open.visible_links.map(l=>l.href.replace(SOURCE,"")),["award/a1","index/a1","job/b1","award/e2","site/e1","award/f1"]);
  assert.deepEqual(open.collapsed,[]);
  assert.equal(open.overflow,0);
 });

 test(`${width}: a contradiction and a do-not-recommend record hold their organisations back, with the reason`,opts,async()=>{
  const a=await arm("evidence",width),shot=(await go(a,TENDER)).screens.at(-1);
  has(shot.slot_text[0],"מה נעצר ולמה (2)");
  lacks(shot.slot_text[0],ORG_E,ORG_F);
  const t=shot.decision.trace;
  assert.deepEqual(t.blocked.map(b=>[b.id,b.reason]),[["ext:SYN-OPP-01:SYN-S06","contradiction"],["ext:SYN-OPP-01:SYN-S08","do_not_recommend"]]);
  assert.ok(t.directions.every(d=>!d.evidence_ids.some(e=>["SYN-E06","SYN-E07","SYN-E08"].includes(e))));
  await a.b.evaluate(`document.querySelector(".sig-slot details.sig-held").open=true`);
  const open=await capture(a);
  has(open.slot_text[0],
   ORG_E+": יש רשומות שסותרות זו את זו. צריך בירור לפני כל פנייה.",
   "רשומה נגד: "+sig("SYN-S07").observed_fact,"רשומה בעד: "+sig("SYN-S06").observed_fact,
   ORG_F+": יש רשומה שמונעת המלצה. לא פונים עד שהיא תתברר.",
   "רשומה נגד: "+sig("SYN-S08").observed_fact);
  assert.equal(await a.b.evaluate(`document.querySelectorAll(".sig-held .sig-use,.sig-stop .sig-use").length`),0);
  // typing a held organisation by hand gets the same warning, and the field stays as typed
  await fill(a.b,"#j-buyer",ORG_E);
  assert.equal(await status(a),ORG_E+": יש רשומות שסותרות זו את זו על הארגון הזה. כדאי לברר לפני פנייה.");
  await fill(a.b,"#j-buyer",ORG_F);
  assert.equal(await status(a),ORG_F+": יש רשומה שמונעת המלצה על הארגון הזה. כדאי לברר לפני פנייה.");
  assert.equal(await field(a),ORG_F);
  // and the warning follows that organisation to the action screen
  const full=await go(a,TENDER,{answers:{buyer:ORG_F},until:null}),last=full.screens.at(-1);
  assert.equal(full.status,"done");
  assert.equal(last.screen,"ready");
  assert.deepEqual(last.panel,["held"]);
  assert.deepEqual(last.evidence_ids,["SYN-E08"]);
  has(last.slot_text[0],ORG_F+": יש רשומה שמונעת המלצה. לא פונים עד שהיא תתברר.","רשומה נגד: "+sig("SYN-S08").observed_fact);
 });

 test(`${width}: evidence about one organisation is never attached to a buyer the graduate typed`,opts,async()=>{
  const a=await arm("evidence",width),NOTE="הראיה שמוצגת כאן שייכת רק לארגון שהיא נקראת על שמו. על מה שכתבתם בשדה היא לא מלמדת דבר. הבחירה שלכם נשמרת.";
  await go(a,TENDER);
  assert.equal(await status(a),"");
  await fill(a.b,"#j-buyer",OTHER);
  assert.equal(await status(a),NOTE);
  assert.equal(await field(a),OTHER);
  for(const near of ["עיריית דוגמה א","חברת דוגמה ו"]){await fill(a.b,"#j-buyer",near);assert.equal(await status(a),NOTE,near);}
  await fill(a.b,"#j-buyer","");
  assert.equal(await status(a),"");
  const full=await go(a,TENDER,{answers:{buyer:OTHER},until:null}),last=full.screens.at(-1);
  assert.equal(full.status,"done");
  assert.equal(last.screen,"ready");
  assert.deepEqual(last.panel,[""]);
  assert.deepEqual(last.slot_text,[""]);
  assert.deepEqual(last.evidence_ids,[]);
  lacks(last.visible_text,"עיריית דוגמה","חברת דוגמה",SYNTHETIC);
  assert.ok(last.visible_links.every(l=>!l.href.includes("synthetic-source")));
  has(full.screens[0].visible_text,OTHER);
 });

 test(`${width}: the graduate can reject a direction, bring it back, accept one, and type over it`,opts,async()=>{
  const a=await arm("evidence",width);
  await go(a,TENDER);
  await fill(a.b,"#j-buyer",OTHER);
  await press(a.b,".sig-reject");
  let shot=await capture(a);
  assert.deepEqual(shot.panel,["lead"]);
  has(shot.slot_text[0],"השערה שעוד לא אומתה","מול מי אפשר לברר: "+ORG_B,
   "למה: יש רשומה על משימה כזאת אצלם. היא עוד לא אומתה, ולכן זו השערה.",
   "מה נצפה: "+sig("SYN-S03").observed_fact,
   "מודעת דרושים. תאריך הפרסום לא ידוע. נבדק ב-01.12.2026.",
   "הסבר אחר לאותה עובדה: "+sig("SYN-S03").alternative_explanation,
   "מה עדיין השערה: שהארגון יקנה שירות מבחוץ. מודעת דרושים מראה שהוא מוציא שכר על המשימה.",
   "שאלה אחת לבירור: "+sig("SYN-S03").verification_question,
   "השלב: גילוי. שואלים ולומדים, עוד לא פונים בהצעה.");
  lacks(shot.slot_text[0],"למי כדאי לפנות: "+ORG_A,"ראיה חיצונית שנבדקה");
  assert.deepEqual(shot.evidence_ids,["SYN-E03"]);
  assert.equal(shot.decision.trace.directions.find(d=>d.id===shot.decision.trace.lead).level,"discovery");
  assert.equal(await field(a),OTHER);
  await press(a.b,".sig-reject");
  shot=await capture(a);
  assert.deepEqual(shot.panel,["held"]);
  has(shot.slot_text[0],"מה נעצר ולמה","דחיתם 2 כיוונים מהראיות החיצוניות.","להחזיר");
  lacks(shot.slot_text[0],"למי כדאי לפנות","מול מי אפשר לברר");
  assert.equal(await field(a),OTHER);
  await press(a.b,".sig-back");
  shot=await capture(a);
  assert.deepEqual(shot.panel,["lead"]);
  has(shot.slot_text[0],"ראיה חיצונית שנבדקה","למי כדאי לפנות: "+ORG_A);
  assert.equal(await field(a),OTHER);
  await press(a.b,".sig-use");
  assert.equal(await field(a),ORG_A);
  assert.equal(await status(a),"נבחר: "+ORG_A+". הראיה שמוצגת כאן שייכת לארגון הזה. אפשר לשנות בשדה.");
  await fill(a.b,"#j-buyer",OTHER);
  assert.equal(await field(a),OTHER);
  assert.deepEqual(a.b.consoleErrors,[]);
 });

 test(`${width}: a profile with no matching task gets a plain note and goes on without evidence`,opts,async()=>{
  const a=await arm("evidence",width),answers={hard_before:"עובדים חדשים עזבו בחודש הראשון"},shot=(await go(a,HR,{answers})).screens.at(-1);
  assert.deepEqual(shot.panel,["zero"]);
  assert.deepEqual(shot.decision.trace.zero,{reason:"task_differs"});
  assert.equal(shot.decision.trace.lead,null);
  has(shot.slot_text[0],SYNTHETIC,
   "בראיות החיצוניות שנבדקו עד 01.12.2026 עוד לא מופיעה משימה כמו שתיארתם. ביקוש יכול להתקיים גם בלי ראיה כזאת.",
   "אפשר להמשיך בלי ראיה חיצונית: כתבו אדם או סוג עסק שאתם מכירים.");
  assert.deepEqual(shot.evidence_ids,[]);
  assert.equal((await a.b.evaluate(SLOT)).links.length,0);
  lacks(await body(a),"עיריית דוגמה","חברת דוגמה","מרפאת דוגמה");
  const full=await go(a,HR,{answers:{...answers,buyer:"מנהלי משאבי אנוש בחברות של 50 עד 200 עובדים"},until:null});
  assert.equal(full.status,"done");
  assert.equal(full.screens.at(-1).screen,"ready");
  assert.deepEqual(full.screens.at(-1).evidence_ids,[]);
 });

 test(`${width}: counterfactual, only the evidence changes: the direction changes and the rest of the screen stays`,opts,async()=>{
  const a=await arm("evidence",width),base=(await go(a,TENDER)).screens.at(-1);
  const lapsed=snap(raw=>{for(const s of raw.signals)if(["SYN-S01","SYN-S02"].includes(s.signal_id))s.review_by="2020-01-01";});
  const shot=(await go(a,TENDER,{snapshot:lapsed})).screens.at(-1);
  assert.deepEqual(shot.panel,["lead"]);
  assert.deepEqual(shot.evidence_ids,["SYN-E03"]);
  assert.equal(shot.decision.trace.lead,"ext:SYN-OPP-01:SYN-S03");
  assert.equal(base.decision.trace.lead,"ext:SYN-OPP-01:SYN-S01");
  has(shot.slot_text[0],"השערה שעוד לא אומתה","מול מי אפשר לברר: "+ORG_B,"השלב: גילוי. שואלים ולומדים, עוד לא פונים בהצעה.");
  lacks(await body(a),"עיריית דוגמה א");
  assert.deepEqual(shot.decision.trace.blocked,base.decision.trace.blocked);
  assert.notEqual(outside(base),squash(base.visible_text));
  assert.equal(outside(shot),outside(base));
 });

 test(`${width}: control, a change that does not touch this task changes nothing on the screen or in the decision`,opts,async()=>{
  const a=await arm("evidence",width),base=(await go(a,TENDER)).screens.at(-1);
  const other=snap(raw=>{
   const s20=raw.signals.find(s=>s.signal_id==="SYN-S20");
   s20.recommended_use="DO_NOT_RECOMMEND";s20.observed_fact="עובדה אחרת על יומן המרפאה (נתוני בדיקה)";
   raw.signals=raw.signals.filter(s=>s.signal_id!=="SYN-S30");
  });
  assert.notEqual(other,FIXTURE);
  const shot=(await go(a,TENDER,{snapshot:other})).screens.at(-1);
  assert.equal(shot.visible_text,base.visible_text);
  assert.deepEqual(shot.visible_links,base.visible_links);
  assert.deepEqual(shot.evidence_ids,base.evidence_ids);
  assert.deepEqual(shot.collapsed,base.collapsed);
  assert.equal(shot.decision.trace.lead,base.decision.trace.lead);
  assert.deepEqual(shot.decision.trace.directions,base.decision.trace.directions);
  assert.deepEqual(shot.decision.trace.blocked,base.decision.trace.blocked);
  // a field outside the allowed list never reaches the page: the file it loads is the very same file
  assert.equal(snap(raw=>{for(const s of raw.signals)s.internal_note="הערה פנימית אחרת";}),FIXTURE);
 });

 test(`${width}: removing a signal removes the claim that rested on it alone`,opts,async()=>{
  const a=await arm("evidence",width),fact=sig("SYN-S01").observed_fact,link=sig("SYN-S01").source_url;
  const base=(await go(a,TENDER)).screens.at(-1);
  has(base.slot_text[0],"מה נצפה: "+fact);
  has(await html(a),link);
  let shot=(await go(a,TENDER,{snapshot:snap(drop("SYN-S01"))})).screens.at(-1);
  lacks(await body(a),fact);
  lacks(await html(a),link);
  assert.deepEqual(shot.panel,["lead"]);
  assert.deepEqual(shot.evidence_ids,["SYN-E02"]);
  has(shot.slot_text[0],"למי כדאי לפנות: "+ORG_A,"מה נצפה: "+sig("SYN-S02").observed_fact,"אינדקס ציבורי. פורסם ב-21.11.2026. נבדק ב-01.12.2026.");
  lacks(shot.slot_text[0],"רשומות על הארגון הזה");
  shot=(await go(a,TENDER,{snapshot:snap(drop("SYN-S01","SYN-S02"))})).screens.at(-1);
  lacks(await body(a),"עיריית דוגמה א");
  assert.deepEqual(shot.evidence_ids,["SYN-E03"]);
  has(shot.slot_text[0],"מול מי אפשר לברר: "+ORG_B,"מה נעצר ולמה (2)");
 });

 test(`${width}: a condition the graduate's own words break holds the whole task back, and no organisation is named`,opts,async()=>{
  const a=await arm("evidence",width),shot=(await go(a,TENDER+" היום אני מבטיחה ללקוחות תוצאה בלי בדיקה של אדם.")).screens.at(-1);
  assert.deepEqual(shot.panel,["held"]);
  assert.deepEqual(shot.decision.trace.blocked.map(b=>[b.id,b.reason]),[["dq:SYN-OPP-01","disqualified"]]);
  assert.deepEqual(shot.decision.trace.directions,[]);
  has(shot.slot_text[0],"מה נעצר ולמה",
   "המשימה «סינון תנאי סף ובקרת חוסרים בתיק הגשה למכרז (נתוני בדיקה)» נעצרה בגלל מה שכתבתם.",
   "התנאי שלא מתקיים לפי מה שכתבתם: אתם לא מבטיחים עבודה בלי בדיקה של אדם. אם זה לא מדויק, תקנו את התיאור והתנאי ייבדק שוב.");
  assert.deepEqual(shot.evidence_ids,[]);
  assert.equal((await a.b.evaluate(SLOT)).links.length,0);
  assert.equal(await exists(a.b,".sig-use"),false);
  lacks(await body(a),"עיריית דוגמה","חברת דוגמה");
 });

 test(`${width}: a question-only record gives one question, without the organisation, the fact or the link`,opts,async()=>{
  const a=await arm("evidence",width),s=sig("SYN-S30"),shot=(await go(a,COLLECT,{answers:{hard_before:"הסטטוס עודכן פעמיים ונוצרו טעויות"}})).screens.at(-1);
  assert.deepEqual(shot.panel,["question"]);
  assert.deepEqual(shot.evidence_ids,["SYN-E30"]);
  has(shot.slot_text[0],"שאלת בירור מתוך ראיה חיצונית",
   "לפי מה שכתבתם, אתם יכולים: «לבנות גיליון שמעדכן סטטוס גבייה פעם אחת ומעביר אותו לשתי המערכות».",
   "שאלה אחת לבירור",s.verification_question,
   "מודעת דרושים. פורסם ב-25.11.2026. נבדק ב-01.12.2026.",
   "הרשומה מאפשרת שאלת בירור בלבד. שם הארגון והעובדה עצמה לא מוצגים.",
   "השלב: גילוי. שאלו אותה בשיחת הבירור הראשונה, לפני כל הצעה.");
  assert.ok(shot.clarifying_question.includes(s.verification_question));
  const dom=await a.b.evaluate(SLOT);
  assert.equal(dom.asks,1);
  assert.equal(dom.links.length,0);
  assert.equal(await exists(a.b,".sig-use"),false);
  lacks(await body(a),"חברת דוגמה י",s.observed_fact);
  lacks(await html(a),s.source_url);
  lacks(FIXTURE,s.organization,s.observed_fact,s.source_url);
  assert.equal(shot.decision.trace.directions.find(d=>d.id===shot.decision.trace.lead).level,"discovery");
 });

 test(`${width}: what the graduate already has leads, and outside evidence waits behind a click`,opts,async()=>{
  const a=await arm("evidence",width),answers={asked_for:"מבקשים ממני לבדוק תנאי סף וחוסרים בתיק הגשה למכרז",their_difficulty:"נפסלים על מסמך חסר"};
  const res=await go(a,SHORT,{answers}),shot=res.screens.at(-1);
  assert.deepEqual(res.path,["askOne","ownAsked","ways","decision","buyer"]);
  assert.deepEqual(shot.panel,["own"]);
  assert.equal(shot.decision.trace.lead,"own");
  has(shot.slot_text[0],"כתבתם שכבר מבקשים מכם את זה. זה חזק יותר מכל ראיה חיצונית, ולכן מתחילים משם.","ראיות חיצוניות על משימה כזאת (2)","מה נעצר ולמה (2)");
  lacks(shot.slot_text[0],"למי כדאי לפנות","מול מי אפשר לברר",ORG_A,ORG_B);
  assert.deepEqual(shot.evidence_ids,[]);
  assert.deepEqual(shot.visible_links.filter(l=>l.href.includes("synthetic-source")),[]);
 });

 test(`${width}: a graduate who was already paid is at the offer stage only with the one who paid`,opts,async()=>{
  const a=await arm("evidence",width),shot=(await go(a,PAID)).screens.at(-1),t=shot.decision.trace;
  assert.deepEqual(shot.panel,["own"]);
  assert.equal(t.lead,"own");
  assert.equal(t.directions.find(d=>d.id==="own").level,"offer");
  has(shot.slot_text[0],"כתבתם שכבר שילמו לכם. זה חזק יותר מכל ראיה חיצונית, ולכן מתחילים משם.",
   "הצעה מתאימה רק מול מי שכבר שילם. מול כל ארגון אחר זה עדיין בירור.","ראיות חיצוניות על משימה כזאת (2)","מה נעצר ולמה (2)");
  lacks(shot.slot_text[0],"למי כדאי לפנות",ORG_A,ORG_B);
  assert.deepEqual(shot.evidence_ids,[]);
  // outside records stay one click away, and none of them is at the offer stage
  assert.ok(t.directions.filter(d=>d.kind==="external").length>0);
  assert.ok(t.directions.filter(d=>d.kind==="external").every(d=>d.level==="outreach"||d.level==="discovery"));
  await openAll(a);
  const open=await capture(a);
  has(open.slot_text[0],ORG_A,ORG_B,"השלב: פנייה כדי לבדוק צורך. עוד לא הצעה ועוד לא מחיר.","השלב: גילוי. שואלים ולומדים, עוד לא פונים בהצעה.");
  assert.doesNotMatch(open.slot_text[0],FORBIDDEN);
  assert.equal(open.overflow,0);
 });

 test(`${width}: when the graduate rewrites the direction, evidence about the old one is gone`,opts,async()=>{
  const a=await arm("evidence",width),fact=sig("SYN-S01").observed_fact;
  // an unrelated direction: a plain note, and no organisation
  let shot=(await go(a,TENDER,{answers:{offer_sentence:"לכתוב פוסטים לרשתות חברתיות לבעלי מסעדות"}})).screens.at(-1);
  assert.deepEqual(shot.panel,["zero"]);
  assert.deepEqual(shot.decision.trace.zero,{reason:"task_differs"});
  lacks(await body(a),"עיריית דוגמה","חברת דוגמה",fact);
  // one word in common with another task: a question first, and no record on screen before the answer
  const sales={offer_sentence:"להכין מצגות מכירה למנהלי שיווק"};
  shot=(await go(a,TENDER,{answers:sales})).screens.at(-1);
  assert.deepEqual(shot.panel,["confirm"]);
  has(shot.slot_text[0],"שאלה לפני שמציגים ראיה","האם זו המשימה שאתם מתארים?",
   "יש ראיות חיצוניות על המשימה «מעבר סטטוס גבייה בין מערכות (נתוני בדיקה)». כדי לדעת אם הן נוגעות לכם צריך תשובה אחת.","כן, זו המשימה");
  assert.deepEqual(shot.evidence_ids,[]);
  lacks(await body(a),fact,"עיריית דוגמה",sig("SYN-S30").verification_question);
  await fill(a.b,"#j-buyer",ORG_A);
  assert.equal(await status(a),"");
  // "no": the panel steps back, and the question stays one click away
  await press(a.b,".sig-no");
  shot=await capture(a);
  assert.deepEqual(shot.panel,["zero"]);
  assert.deepEqual(shot.decision.trace.zero,{reason:"user_declined"});
  has(shot.slot_text[0],"לחזור לשאלה");
  assert.deepEqual(shot.evidence_ids,[]);
  // "yes": the record of that task appears, inside its own limit (a question only)
  shot=(await go(a,TENDER,{answers:sales})).screens.at(-1);
  assert.deepEqual(shot.panel,["confirm"]);
  await press(a.b,".sig-yes");
  shot=await capture(a);
  assert.deepEqual(shot.panel,["question"]);
  assert.deepEqual(shot.evidence_ids,["SYN-E30"]);
  has(shot.slot_text[0],sig("SYN-S30").verification_question);
  // a case that leaves that question open is told which answer is missing
  const open=await go(a,TENDER,{answers:{...sales,buyer:"מנהלי שיווק בחברות תוכנה"},until:null});
  assert.equal(open.status,"needs_input");
  assert.equal(open.next_question.id,"evidence_task_confirm");
  const declined=await go(a,TENDER,{answers:{...sales,buyer:"מנהלי שיווק בחברות תוכנה",evidence_task_confirm:"no"},until:null});
  assert.equal(declined.status,"done");
  assert.deepEqual(declined.screens.at(-1).evidence_ids,[]);
 });

 test(`${width}: hostile text in a snapshot is drawn as text, and an unsafe link takes its record off the screen`,opts,async()=>{
  const bad={organization:'<b>עיריית דוגמה א</b><img src=x onerror="window.__pwned=1">',observed_fact:'<img src=x onerror="window.__pwned=2">עובדה',
   verification_question:'<script>window.__pwned=3</script>שאלה?',alternative_explanation:'"><svg onload="window.__pwned=4">הסבר'};
  const hostile=snap(()=>{},built=>{Object.assign(built.signals.find(s=>s.signal_id==="SYN-S01"),bad);built.signals.find(s=>s.signal_id==="SYN-S03").source_url="javascript:window.__pwned=5";});
  const a=await arm("evidence",width);
  await go(a,TENDER,{snapshot:hostile});
  await openAll(a);
  const open=await capture(a),dom=await a.b.evaluate(SLOT);
  has(open.slot_text[0],...Object.values(bad));
  assert.deepEqual(dom.tags,[]);
  assert.equal(dom.pwned,null);
  assert.deepEqual(dom.links.map(l=>l.href.replace(SOURCE,"")),["award/a1","index/a1","award/e2","site/e1","award/f1"]);
  for(const l of dom.links){assert.equal(l.target,"_blank");assert.equal(l.rel,"noopener noreferrer");}
  assert.ok(!open.evidence_ids.includes("SYN-E03"));
  lacks(await html(a),"javascript:");
  lacks(await body(a),sig("SYN-S03").observed_fact);
  assert.deepEqual(a.b.consoleErrors,[]);
 });

 test(`${width}: the source link opens the published source in a new tab, and the journey stays where it was`,opts,async()=>{
  const a=await arm("evidence",width);
  await go(a,TENDER);
  const pages=async()=>(await a.b.send("Target.getTargets")).targetInfos.filter(t=>t.type==="page");
  const before=(await pages()).map(t=>t.targetId);
  const box=await a.b.evaluate(`(()=>{const x=document.querySelector(".sig-slot a.sig-source");x.scrollIntoView({block:"center"});const r=x.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}})()`);
  assert.ok(box.w>=24&&box.h>=24,"the link is large enough to press");
  await a.b.mouse("mousePressed",box.x,box.y);
  await a.b.mouse("mouseReleased",box.x,box.y);
  let opened=[];
  for(let i=0;i<60;i++){await delay(50);opened=(await pages()).filter(t=>!before.includes(t.targetId));if(opened.some(t=>t.url.startsWith("https:")))break;}
  try{
   assert.equal(opened.length,1);
   assert.equal(opened[0].url,sig("SYN-S01").source_url);
   assert.equal(await view(a.b),"buyer");
  }finally{
   // an opened tab left in front stalls the next walk, so it is closed here in every outcome
   for(const t of opened)await a.b.send("Target.closeTarget",{targetId:t.targetId});
   await a.b.send("Page.bringToFront");
  }
 });

 test(`${width}: the two arms show the same screens, and the evidence panel is the whole difference`,opts,async()=>{
  const answers={buyer:ORG_A};
  const ev=await go(await arm("evidence",width),TENDER,{answers,until:null});
  const co=await go(await arm("control",width),TENDER,{answers,until:null});
  assert.equal(ev.status,"done");
  assert.equal(co.status,"done");
  assert.deepEqual(ev.path,co.path);
  assert.deepEqual(ev.screens.map(s=>s.screen),["buyer","ready"]);
  assert.deepEqual(co.screens.map(s=>s.screen),["buyer","ready"]);
  for(const [i,s] of ev.screens.entries()){
   const c=co.screens[i];
   assert.ok(s.slot_text.some(Boolean),"the evidence arm draws its panel on "+s.screen);
   assert.deepEqual(c.slot_text,[]);
   assert.notEqual(outside(s),squash(s.visible_text));
   assert.equal(outside(s),squash(c.visible_text),"outside the panel the two arms show the same text on "+s.screen);
   assert.deepEqual(s.visible_links.filter(l=>!l.href.includes("synthetic-source")),c.visible_links);
   assert.deepEqual(s.picked,c.picked);
  }
 });

 test(`${width}: with the flag off the same walk draws no panel and loads no evidence file`,opts,async()=>{
  const a=await arm("control",width),full=await go(a,TENDER,{answers:{buyer:OTHER},until:null});
  assert.equal(full.status,"done");
  assert.deepEqual(full.path,["ownWords","ways","decision","buyer","access","demand","ready"]);
  for(const s of full.screens){
   assert.deepEqual(s.panel,[]);
   assert.deepEqual(s.evidence_ids,[]);
   assert.equal(s.decision,null);
   assert.equal(s.overflow,0);
   lacks(s.visible_text,SYNTHETIC,"synthetic-source");
  }
  assert.deepEqual((await loaded(a)).filter(n=>EVIDENCE_FILES.includes(n)),[]);
  assert.equal(await a.b.evaluate(`document.querySelectorAll("[class*='sig-']").length`),0);
  lacks(await html(a),"synthetic-source");
  assert.deepEqual(a.b.consoleErrors,[]);
 });
}

test("320: the panel fits a narrow phone, closed and with everything open, on the buyer screen and the action screen",opts,async()=>{
 const a=await arm("evidence",320),shot=(await go(a,TENDER)).screens.at(-1);
 assert.deepEqual(shot.panel,["lead"]);
 assert.equal(shot.overflow,0);
 await openAll(a);
 assert.equal((await capture(a)).overflow,0);
 const full=await go(a,TENDER,{answers:{buyer_from_evidence:"accept"},until:null});
 assert.equal(full.status,"done");
 assert.deepEqual(full.screens.map(s=>s.screen),["buyer","ready"]);
 for(const s of full.screens){assert.ok(s.slot_text.some(Boolean));assert.equal(s.overflow,0,s.screen);}
});

test("validity follows the day on the page: later, the same file shows a lapsed record to no one",opts,async()=>{
 const a=await arm("evidence",390,LATER);
 let shot=(await go(a,TENDER)).screens.at(-1);
 assert.equal(shot.decision.trace.day,LATER);
 assert.deepEqual(shot.panel,["zero"]);
 assert.deepEqual(shot.decision.trace.zero,{reason:"evidence_inactive"});
 assert.deepEqual(shot.decision.trace.blocked,[]);
 has(shot.slot_text[0],"יש ראיות חיצוניות על משימה כזאת, והן עוד בבדיקה או שתוקפן עבר. עד שייבדקו הן לא מוצגות כאן. ביקוש יכול להתקיים גם בלי ראיה כזאת.");
 assert.deepEqual(shot.evidence_ids,[]);
 lacks(await body(a),"עיריית דוגמה","חברת דוגמה");
 has(FIXTURE,ORG_A);                                                   // the file still holds the record; the day keeps it off the screen
 // one record that is still in date on that day is the only one shown
 const one=snap(raw=>{raw.opportunities.find(o=>o.opportunity_id==="SYN-OPP-01").next_review="2100-12-31";raw.signals.find(s=>s.signal_id==="SYN-S03").review_by="2100-12-31";});
 has(one,ORG_A);
 shot=(await go(a,TENDER,{snapshot:one})).screens.at(-1);
 assert.deepEqual(shot.panel,["lead"]);
 assert.deepEqual(shot.evidence_ids,["SYN-E03"]);
 lacks(await body(a),"עיריית דוגמה א");
 assert.ok(shot.decision.trace.signals.find(s=>s.signal_id==="SYN-S01").reasons.includes("expired"));
});

test("the question ids in the mapping file are the ones the walk reads, and every choice names its values",()=>{
 assert.deepEqual([...HANDLED].sort(),QUESTIONS.questions.map(q=>q.id).sort());
 assert.equal(new Set(HANDLED).size,HANDLED.length);
 assert.deepEqual(Object.keys(QUESTIONS.statuses),["done","stopped","needs_input","error"]);
 assert.deepEqual(VARIANTS,{control:"pilot=1",evidence:"pilot=1&evidence=1"});
 for(const q of QUESTIONS.questions){
  assert.ok(q.text||q.heading||q.options,q.id);
  assert.ok(["both","evidence"].includes(q.arms)||Array.isArray(q.arms),q.id);
  for(const o of q.options||[])assert.ok(typeof o.value==="string"&&o.value,q.id);
  if(q.options)assert.equal(new Set(q.options.map(o=>o.value)).size,q.options.length,q.id);
 }
});
