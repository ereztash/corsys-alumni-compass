// The user's own offer sentence from the guided case. Kept whole as their wording; split into
// audience / problem / means only when it follows the prompt's own pattern, otherwise nothing is
// inferred. The sentence never becomes the deliverable and is not evidence of demand or ability.
export function ownParts(own){
 const statement=String(own||"").trim().slice(0,500);
 if(!statement)return {statement:""};
 const m=statement.match(/^אני\s+(?:יכול|יכולה|יכול\/ה|יכולה\/ה)\s+לעזור\s+ל(\S.*?)\s+(?:במצב\s+של|במצב\s+ש\S*|כש)\s*(\S.*?)\s+(?:באמצעות|בעזרת|דרך)\s+(\S.*?)[.!]?$/);
 if(!m)return {statement};
 const [audience,problem,means]=m.slice(1).map(x=>x.trim());
 return audience&&problem&&means?{statement,audience,problem,means}:{statement};
}

// Explicit human semantic choice; no language-model inference and no evidence promotion.
export function ownershipPlan(original, wording, choice) {
 const text=String(wording||"").trim().slice(0,500);
 if(choice==="reframe" && text) return {kind:"reframe",wording:text};
 if(choice==="same" && text) return {kind:"same",wording:text};
 return {kind:"proposed",wording:""};
}
export function applyOwnership(seed, plan) {
 if(plan.kind==="reframe") {
  // Original experience remains provenance only, not support for a new offer.
  return {origin:"reauthored",title:plan.wording,source:seed.source||"",ownCapability:plan.wording,ownershipStatus:"reframed",buyer:"",pain:"",deliverable:"",family:""};
 }
 return {...seed,...(plan.kind==="same"?{ownCapability:plan.wording,ownershipStatus:"same_meaning"}:{ownershipStatus:"proposed"})};
}
const allowed={
 screen:["input","results","offer","support","buyer","access","demand","ability","ready","other"],
 discovery:["personal","example"],
 ownership:["proposed","same","reframe","reject"],
 field:["blocked","practice_done","contact_found","intro_sent","draft","sent"],
 gate:["confirmed","support_grounded","support_explore","support_practice"],
 remap:["source_candidate","template","manual"],
 access:["direct","intro","none","unknown"],
 prior_purpose:["feedback","need","offer","price","other"],
 prior_response:["unknown","pending","no_reply","declined","received"],
 prior_action:["cleared"],
};
export function createResearchLog(clock=()=>performance.now()) {
 let enabled=false,items=[],visible=true,active=0,last=0;
 function update(){const now=clock();if(enabled&&visible)active+=Math.max(0,now-last);last=now;}
 return {
  enable(){if(enabled)return;items=[];active=0;last=clock();enabled=true;},
  disable(){enabled=false;items=[];active=0;},
  setVisible(v){update();visible=Boolean(v);},
  get enabled(){return enabled;},
  record(event,value){if(!enabled||!Object.hasOwn(allowed,event)||!allowed[event].includes(value)||items.length>=200)return false;update();items.push({event,value,activeSeconds:Math.floor(active/5e3)*5});return true;},
  snapshot(){return {schema:1,mode:"local_opt_in",events:items.map(x=>({...x}))};}
 };
}

// A guard authorizes a bounded test, not commercial viability.
const tests={
 practice:["להכין דוגמה מצומצמת","הדוגמה עומדת בתנאי הקבלה שהגדרתם","לא הצלחתם לספק את התוצר בתנאים האלה","בדקו מה חסר, או שנו את היקף התוצר"],
 locate:["למצוא נתיב גישה מתאים","נמצא אדם רלוונטי שאפשר לבקש ממנו שיחה בהסכמה","הנתיב הזה אינו מתאים או אינו זמין","בדקו נתיב אחר; אין להסיק מכאן שאין שוק"],
 intro:["לבקש היכרות בהסכמה","המכר והאדם המתאים מסכימים להיכרות","אחד מהם אינו מעוניין","כבדו את הסירוב ובדקו נתיב אחר"],
 discovery:["לברר צורך אצל אדם אחד","האדם מתאר מקרה ממשי, חלופה קיימת וקושי שעדיין נותר","האדם אומר שהבעיה אינה רלוונטית לו","בדקו אם לשנות קונה, בעיה או הצעה"],
 pilot:["להגדיר פיילוט תחום","הקונה מאשר תוצר, תנאי קבלה והיקף לבדיקה","אין התאמה לתוצר או לתנאים","שנו את היקף הבדיקה או עצרו"],
};
export function actionTest(mode){
 const t=tests[mode];if(!t)return null;
 return {action:t[0],go:t[1],noGo:t[2],revise:t[3],hold:"אין מספיק מידע או לא התקבלה תשובה. אין להסיק מכך דחייה.",boundary:"הכרעה על הבדיקה הזאת בלבד. אין כאן אישור לבנות מוצר מלא או הבטחת הכנסה."};
}

// Lexical routing only. A match is a possible interpretation, never a capability claim.
// Priority prevents generic "gap" from silently meaning data reconciliation when the
// person describes understanding or learning. No automatic selection or evidence promotion.
const semanticRoutes=[
 ["explain",/פערי?\s+הבנה|אי[ -]?הבנ|להבין|הבנה|הנגשה|להנגיש|המחשה|הסבר|understand|explain|comprehension/i],
 ["practice",/תרגול|תרגיל|סימולצי|הכשר|להדריך|הדרכה|אימון|practice|train|coach/i],
 ["knowledge",/ידע|מדריכ|שאלות חוזרות|תיעוד|knowledge|documentation|manual/i],
 ["monitor",/חריג|הצלב|נתונ|פער|טעויות|בקרה|data|discrepanc|anomal|monitor/i],
 ["choose",/לבחור|בחיר|החלט|חלופ|אילוצ|choose|decision|alternativ/i],
 ["prepare",/הכנה|להכין|מוכנות|חוסרים|checklist|prepar/i],
 ["balance",/כמויות|עודפ|בזבוז|מלאי|משאבים|inventory|resource|waste/i],
 ["coordinate",/תיאום|לתאם|אחריות|תלות|גורמים|coordinat|handoff/i],
 ["flow",/המתנה|שלבים|ידני|עיכוב|workflow|delay|manual step/i],
];
export function remapOptions(wording, candidates, templates, oldFamily="", oldOffer=""){
 const text=String(wording||"").trim();
 if(!text||/(?:^|\s)(?:לא|אינני|אין לי|never|not|cannot)\s/i.test(text))return [];
 const routes=semanticRoutes.filter(([,re])=>re.test(text)).map(([id])=>id);
 const found=[];
 for(const id of routes){
  // Only previously filtered source candidates, with an explicit source span.
  for(const v of candidates.filter(x=>x.id===id && x.assessment?.status!=="excluded" && Array.isArray(x.evidence)&&x.evidence.some(e=>typeof e==="string"&&e.trim()))){
   if(v.id!==oldFamily && v.deliverable!==oldOffer && v.deliverable&&v.pain&&v.buyer)found.push({kind:"source_candidate",id,title:v.title,deliverable:v.deliverable,pain:v.pain,buyer:v.buyer,source:v.evidence.join(" · ")});
  }
  const t=templates.find(x=>x.id===id);
  if(t&&t.output!==oldOffer&&t.output&&t.pain&&t.buyer)found.push({kind:"template",id,title:t.label,deliverable:t.output,pain:t.pain,buyer:t.buyer});
 }
 // Prefer source candidates within the matching family; don't fill the list with
 // nearly identical alternatives, and don't force a match if none is supported.
 const seen=new Set(),unique=[];
 for(const v of found){if(seen.has(v.id))continue;seen.add(v.id);unique.push(v);if(unique.length===2)break;}
 return unique;
}
export function useRemap(j,option){
 if(!option||!["source_candidate","template"].includes(option.kind)||!option.deliverable||!option.pain||!option.buyer)return false;
 if(j.origin!=="reauthored"||j.confirmed)return false;
 // A suggested draft never installs a claim of ability, market demand, or access.
 Object.assign(j,{deliverable:option.deliverable,pain:option.pain,buyer:option.buyer,access:null,demand:null,ability:null,supportMode:null,supportEvidence:"",ai:"",aiUse:"",outreach:null,price:"",remapChoice:option.kind,remapSource:option.source||""});
 return true;
}

// Bounded action context: only an explicitly reported completed contact for the
// current offer and buyer. No NLP, automatic evidence promotion or persistence.
export const priorPurposes={feedback:"קבלת משוב",need:"בירור צורך",offer:"הצעת שירות בתשלום",price:"בדיקת מחיר",other:"מטרה אחרת או לא ברורה"};
export const priorResponses={unknown:"טרם ביררתי מה חזר",pending:"עדיין מחכה לתשובה",no_reply:"לא התקבלה תשובה",declined:"האדם סירב או אמר שזה לא רלוונטי",received:"התקבלה תשובה",meeting:"נקבעה שיחה או פגישה",price_said:"אמרתי מחיר לאדם"};
const scope=j=>[j.buyer,j.pain,j.deliverable].map(x=>String(x||"").trim());
export function capturePriorAction(j,purpose,response="unknown"){
 if(!j.confirmed||j.access!=="direct"||!j.buyer||!j.pain||!j.deliverable||j.supportMode==="practice"||!Object.hasOwn(priorPurposes,purpose)||!Object.hasOwn(priorResponses,response))return null;
 return {scope:scope(j),purpose,response,status:"reported_sent"};
}
export function priorActionPlan(j){
 const a=j.priorAction;
 if(!a||a.status!=="reported_sent"||!j.confirmed||!j.supportMode||j.supportMode==="practice"||j.access!=="direct"||!Array.isArray(a.scope)||a.scope.length!==3||!scope(j).every((s,i)=>s&&s===a.scope[i])||!Object.hasOwn(priorPurposes,a.purpose)||!Object.hasOwn(priorResponses,a.response))return null;
 const base={summary:"פנייה שבוצעה לפי דיווחכם: "+priorPurposes[a.purpose]+"; "+priorResponses[a.response],boundary:"דיווח עצמי על פנייה זו בלבד. אין כאן אימות ביקוש, יכולת אספקה, התחייבות, תשלום או העברת למידה.",purpose:a.purpose,response:a.response};
 if(a.response==="declined")return {...base,id:"respect_decline",next:"כבדו את הסירוב. בדקו האם כדאי לשנות קהל, בעיה או הצעה; אין להסיק מסירוב של אדם אחד שאין שוק.",reason:"האדם הזה כבר נתן תשובה שלילית. אין צורך להציע לו שוב את אותה פנייה."};
 if(a.response==="pending"||a.response==="no_reply")return {...base,id:"hold",next:"קבעו מועד לבחינה מחדש לפי הזמן שעומד לרשותכם. אם אין תגובה, אפשר לבדוק נתיב אחר; אל תתייחסו לשתיקה כאל דחיית ההצעה.",reason:"פנייה דווחה, אך אין עדיין תשובה שמאפשרת להעריך את ההתאמה."};
 if(a.response==="meeting")return {...base,id:"meeting",next:["offer","price"].includes(a.purpose)?"הכינו לשיחה מקרה אחד, את התוצר ואת המחיר הראשוני שתאמרו. אחרי השיחה עדכנו כאן מה נאמר.":"הכינו לשיחה מקרה אחד ושאלה אחת על מה שקורה אצלם היום. אחרי השיחה עדכנו כאן מה נאמר.",reason:"נקבעה שיחה עם האדם. כדאי להגיע אליה עם מה שאתם רוצים לבדוק בה."};
 if(a.response==="price_said")return {...base,id:"price_said",next:"רשמו מה ענה האדם על המחיר: שאלה, התנגדות, הסכמה או תשלום. אל תורידו מחיר לפני שהבנתם מה עומד מאחורי התגובה.",reason:"המחיר כבר נאמר. מה שחשוב עכשיו הוא התגובה אליו, ולא ניסוח מחדש של ההצעה."};
 const next={
 feedback:"מה ביקשתם מהם ומה חזר? בדקו אם המשוב משנה את הבעיה, התוצר או הקהל. נכונות לשלם עדיין פתוחה.",
 need:"מה למדתם על מקרה אמיתי, הפתרון הקיים והקושי שנותר? אל תסיקו נכונות לשלם מעצם קיום הבעיה.",
 offer:"כיצד הגיבו להצעה? הפרידו בין עניין, התנגדות, התחייבות ותשלום; בדקו מה חסר לפני התחייבות לאספקה.",
 price:"מה הייתה התגובה למחיר? הפרידו בין שאלה, התנגדות, התחייבות ותשלום בפועל.",
 other:"מה ביקשתם מהאדם, ומה קרה בעקבות הפנייה? הגדירו מה הפעולה בדקה לפני שמסיקים מסקנה.",
 }[a.purpose];
 return {...base,id:"review_"+a.purpose,next,reason:"כבר דיווחתם על פנייה לאותו קהל ובאותו כיוון. כדאי לנצל את מה שקרה לפני שמציעים פנייה נוספת."};
}
