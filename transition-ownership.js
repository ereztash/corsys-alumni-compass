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
