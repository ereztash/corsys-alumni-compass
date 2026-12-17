// From an amount the person wrote, backwards: how many paying customers, at what price, in how many hours.
// A calculation with the person's own numbers, not a forecast. No market price, no odds, nothing sent or measured.
// Definitions, order of steps and wording: docs/release-readiness/economic-spec.md

// Every number on the screen carries one of these, in words.
export const KINDS=Object.freeze({told:"כתבתם",source:"מקור",assumed:"הנחה, אפשר לשנות",derived:"חישוב"});
const FIELDS=["goal","price","customers","hours","costs","sales","admin","acquisition","available"];
const ABOVE_ZERO=new Set(["goal","price","hours"]);
export const LIMITS=Object.freeze({goal:1000000,price:1000000,customers:10000,hours:744,costs:1000000,sales:744,admin:744,acquisition:1000000,available:168});
// A rounding error in the last digit must not add a customer.
const up=x=>Math.ceil(x-1e-9),down=x=>Math.floor(x+1e-9),cents=x=>x===null?null:Math.round(x*100+(x<0?-1e-7:1e-7))/100;

function values(input){const v={};for(const k of FIELDS)v[k]=input?.[k]??null;return v;}
function wrongField(v){
 for(const k of FIELDS){const x=v[k];if(x===null)continue;if(typeof x!=="number"||!Number.isFinite(x)||x<0||(x===0&&ABOVE_ZERO.has(k)))return k;}
 return v.customers!==null&&(!Number.isInteger(v.customers)||v.customers<1)?"customers":"";
}

export function scenario(input){
 const v=values(input),nothing=(status,field="")=>({status,field,customers:null,price:null,revenue:null,contribution:null,month_hours:null,total_hours:null,hourly:null,capacity:null});
 const wrong=wrongField(v);if(wrong)return nothing("invalid",wrong);
 if(!(v.price!==null&&(v.customers!==null||v.goal!==null))&&!(v.goal!==null&&v.customers!==null))return nothing("missing");
 const customers=v.customers??up(v.goal/v.price),price=v.price??up(v.goal/v.customers);
 const revenue=price*customers,contribution=revenue-(v.costs??0)*customers-(v.acquisition??0);
 const around=(v.sales??0)+(v.admin??0),month=v.available===null?null:v.available*52/12;
 const total=v.hours===null?null:v.hours*customers+around;
 const capacity=v.hours===null||month===null?null:Math.max(0,down((month-around)/v.hours));
 const status=contribution<=0?"loss":month!==null&&month-around<=1e-9?"no_time":capacity!==null&&customers>capacity?"over_time":capacity===null?"unknown_time":"fits";
 return {status,field:"",customers,price,revenue:cents(revenue),contribution:cents(contribution),month_hours:cents(month),total_hours:cents(total),hourly:total?cents(contribution/total):null,capacity};
}

// What one free hour has to bring in. The first number a person sees, because it needs only an amount and hours.
export function hourMustEarn(goal,available){
 const wrong=wrongField(values({goal,available}));
 return wrong||goal===null||!available?null:up(goal/(available*52/12));
}
// The numbers that would turn the answer around.
export function flips(input){
 const v=values(input),r=scenario(input),out={max_hours:null,price_to_fit:null,customers_after_costs:null,gap:null};
 if(r.price===null)return out;
 const left=v.available===null?null:v.available*52/12-(v.sales??0)-(v.admin??0);
 if(left!==null&&left>0)out.max_hours=down(left/r.customers*10)/10;
 if(r.status==="over_time"&&r.capacity>=1&&v.goal!==null)out.price_to_fit=up(v.goal/r.capacity);
 if(v.goal!==null&&(v.costs||v.acquisition)&&r.price>(v.costs??0))out.customers_after_costs=up((v.goal+(v.acquisition??0))/(r.price-(v.costs??0)));
 if(v.goal!==null&&r.revenue<v.goal)out.gap=cents(v.goal-r.revenue);
 return out;
}

// One number in a field. Empty is "not given", not a mistake. A range, a word or a minus is a mistake, not a guess.
const clean=raw=>String(raw??"").replace(/[‎‏⁦-⁩]/g,"").trim();
export function parseAmount(raw,field="goal"){
 const t=clean(raw);if(!t)return {value:null,error:""};
 const m=t.match(/^(\d{1,3}(?:,\d{3})+|\d{1,9})(\.\d{1,2})?\s*(אלף|אלפים|k)?\s*(?:₪|ש["״'׳]{0,2}ח|שקל(?:ים)?|nis|ils)?(?:\s+(?:בחודש|לחודש))?$/i);
 if(!m)return {value:null,error:"number"};
 return limited(Number(m[1].replace(/,/g,"")+(m[2]||""))*(m[3]?1000:1),field);
}
export function parseHours(raw,field="available"){
 const t=clean(raw);if(!t)return {value:null,error:""};
 const m=t.match(/^(\d{1,5}(?:\.\d{1,2})?)\s*(?:שעות|שעה|hours?)?$/i);
 return m?limited(Number(m[1]),field):{value:null,error:"number"};
}
export function parseCount(raw){
 const t=clean(raw);if(!t)return {value:null,error:""};
 if(!/^\d{1,6}$/.test(t))return {value:null,error:"whole"};
 return Number(t)<1?{value:null,error:"zero"}:limited(Number(t),"customers");
}
function limited(value,field){
 if(value===0&&ABOVE_ZERO.has(field))return {value:null,error:"zero"};
 return value>LIMITS[field]?{value:null,error:field==="available"?"week":"big"}:{value,error:""};
}
export const ERRORS=Object.freeze({number:"כאן כותבים מספר אחד, בלי טווח, בלי מינוס ובלי מילים.",whole:"כאן כותבים מספר שלם של לקוחות.",zero:"המספר צריך להיות גדול מאפס.",big:"המספר גדול מדי לחשבון הזה.",week:"בשבוע יש 168 שעות. כתבו מספר קטן יותר."});

// The same experience in three shapes. The example customers only make the difference visible; they are not a norm.
export const WAYS=Object.freeze([
 {id:"for",label:"לעשות בשבילם",line:"אתם מבצעים, והם מקבלים תוצאה.",customers:1,deciding:"כמה שעות זה לקח בפעם הקודמת",ask:"כמה זמן לוקח היום לעשות את זה, ומי עושה?",test:"מקרה אמיתי אחד, ומדידה של השעות",suffix:", בביצוע עבור הלקוח"},
 {id:"with",label:"לעשות יחד איתם",line:"אתם מדריכים, והם עושים בעצמם.",customers:3,deciding:"כמה מפגשים עד שהם עושים לבד",ask:"מי אצלכם יעשה את זה אחר כך לבד, ומה חסר לו היום?",test:"שעה אחת עם אדם אחד, ובדיקה אחרי שבוע",suffix:", בליווי אישי"},
 {id:"ready",label:"למסור גרסה מוכנה",line:"אתם מכינים פעם אחת, והם משתמשים לבד.",customers:12,deciding:"לכמה אנשים כאלה כבר אפשר להגיע",ask:"מי עוד סביבכם מתמודד עם אותו דבר?",test:"חלק אחד מהגרסה, ובדיקה אם משתמשים בו בלי הסבר",suffix:", בגרסה מוכנה לשימוש עצמאי"}
].map(Object.freeze));
export const wayById=id=>WAYS.find(w=>w.id===id)||null;
export function basePhrase(offer){
 let t=String(offer||"").trim();
 for(let found=true;found;){found=false;for(const w of WAYS)if(t.endsWith(w.suffix)){t=t.slice(0,-w.suffix.length).trim();found=true;}}
 return t;
}
// The way becomes part of what is offered, so every later draft says what the buyer gets.
export function withWay(offer,id){const base=basePhrase(offer),w=wayById(id);return base&&w?base.replace(/[.,;\s]+$/,"")+w.suffix:base;}

// What matters to the person points to one way, with a reason and with what would turn it around. Never a score.
export const CRITERIA=Object.freeze([["fast","כסף ראשון מהר"],["hours","מעט שעות לכל לקוח"],["noinvest","לא להשקיע לפני שמישהו הסכים"],["known","להישאר במה שכבר עשיתי"],["steady","הכנסה קבועה כל חודש"],["perhour","הכי הרבה לשעת עבודה"]].map(([id,label])=>Object.freeze({id,label})));
export const REACH=Object.freeze([Object.freeze({id:"few",label:"למעט אנשים"}),Object.freeze({id:"many",label:"להרבה אנשים"})]);
const POINTS={
 fast:["for","לא צריך להכין כלום מראש, ולקוח אחד מספיק כדי להתחיל.","יש כבר גרסה מוכנה ומישהו ביקש אותה"],
 noinvest:["with","אפשר להתחיל משעה אחת עם אדם אחד, לפני שמכינים משהו.","כבר יש גרסה מוכנה"],
 known:["for","זה הכי קרוב למה שכבר עשיתם.","כבר לימדתם אדם אחר לעשות את זה"],
 steady:["with","ליווי בנוי מכמה מפגשים, ולכן יש לו המשך.","העבודה עצמה חוזרת כל חודש"],
 "hours-many":["ready","מכינים פעם אחת, וכל לקוח נוסף לוקח פחות זמן.","כל אדם צריך משהו אחר"],
 "hours-few":["with","למעט אנשים לא משתלם להכין גרסה שלמה, ובליווי הם עושים חלק מהעבודה.","נפתחה גישה להרבה אנשים"]
};
export function pointTo(criterion,{reach="",plan=null}={}){
 const none=ask=>({first:"",reason:"",turns:"",ask});
 if(criterion==="perhour"){
  const known=plan?WAYS.map(w=>({id:w.id,hourly:scenario(inputFor(plan,w.id)).hourly})).filter(x=>x.hourly!==null):[];
  if(known.length<2)return none("חסר כמה שעות לוקח לקוח אחד, לפחות בשתי דרכים. בלי זה אי אפשר להשוות לפי שעה.");
  const best=known.reduce((a,b)=>b.hourly>a.hourly?b:a);
  return {first:best.id,reason:"לפי המספרים שכתבתם נשארים "+roundly(best.hourly)+" לשעה, הכי הרבה מבין הדרכים שחושבו.",turns:"מספר השעות ללקוח יצא אחר ממה שכתבתם",ask:""};
 }
 if(criterion==="hours"&&!reach)return none("לכמה אנשים כאלה אתם כבר יכולים להגיע?");
 const point=POINTS[criterion==="hours"?"hours-"+reach:criterion];
 return point?{first:point[0],reason:point[1],turns:point[2],ask:""}:none("");
}

// The person's plan. null in a row means: use the example, or calculate it.
const ROW=()=>({customers:null,price:null,hours:null});
export function freshPlan({goal=null,available=null,goalQuote="",hoursQuote="",paid=null,paidQuote=""}={}){
 return {goal,available,goalQuote,hoursQuote,paid,paidQuote,way:"",criterion:"",reach:"",rows:{for:ROW(),with:ROW(),ready:ROW()},costs:null,sales:null,admin:null,acquisition:null};
}
export function inputFor(plan,id){
 const row=plan.rows[id],example=wayById(id).customers;
 return {goal:plan.goal,price:row.price,customers:row.customers??(row.price===null||plan.goal===null?example:null),hours:row.hours,costs:plan.costs,sales:plan.sales,admin:plan.admin,acquisition:plan.acquisition,available:plan.available};
}
// Where each shown number comes from.
export function kindsFor(plan,id){
 const row=plan.rows[id];
 return {price:row.price!==null?"told":"derived",customers:row.customers!==null?"told":row.price!==null&&plan.goal!==null?"derived":"assumed"};
}

// A saved file may have been edited. Only known keys, in range, come back; anything else is dropped.
export function readPlan(saved){
 if(!saved||typeof saved!=="object"||Array.isArray(saved))return null;
 const plan=freshPlan(),number=(x,field)=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&!(x===0&&ABOVE_ZERO.has(field))&&x<=LIMITS[field]?x:null;
 for(const k of ["goal","available","costs","sales","admin","acquisition"])plan[k]=number(saved[k],k);
 plan.paid=number(saved.paid,"price");
 for(const k of ["goalQuote","hoursQuote","paidQuote"])if(typeof saved[k]==="string")plan[k]=saved[k].slice(0,120);
 for(const w of WAYS){const row=saved.rows?.[w.id];if(!row||typeof row!=="object")continue;for(const k of ["customers","price","hours"]){const x=number(row[k],k);plan.rows[w.id][k]=k==="customers"&&(!Number.isInteger(x)||x<1)?null:x;}}
 if(wayById(saved.way))plan.way=saved.way;if(CRITERIA.some(c=>c.id===saved.criterion))plan.criterion=saved.criterion;if(REACH.some(c=>c.id===saved.reach))plan.reach=saved.reach;
 return plan;
}

const digits=x=>Number(x).toLocaleString("en-US",{maximumFractionDigits:2});
// What a person typed is shown as typed. What we calculated per hour is shown in whole shekels: more digits would promise precision.
export const money=x=>digits(x)+" ₪";
export const count=x=>digits(x);
const roundly=x=>money(Math.abs(x)>=10?Math.round(x):x);
const customersText=n=>n===1?"לקוח אחד":count(n)+" לקוחות";
const hoursText=n=>n===1?"שעה אחת":n===2?"שעתיים":n===0.5?"חצי שעה":count(n)+" שעות";
const moreThan=n=>n===1||n===2||n===0.5?"יותר מ"+hoursText(n):"יותר מ-"+hoursText(n);

export function headline(plan){
 const each=hourMustEarn(plan.goal,plan.available);
 return each===null?"":money(plan.goal)+" בחודש, ב-"+(plan.available===1?"שעה אחת":count(plan.available)+" שעות")+" בשבוע: כל שעה צריכה להכניס לפחות "+money(each)+", כולל השעות של חיפוש לקוחות.";
}
// What one way requires. hours=false is variant B: amount, customers and price only.
export function requirements(plan,id,hours=true){
 const input=inputFor(plan,id),r=scenario(input),kind=kindsFor(plan,id),out=[];
 if(r.price===null)return out;
 out.push({key:"customers",label:"לקוחות בחודש",text:count(r.customers),kind:kind.customers},{key:"price",label:"מחיר לכל לקוח",text:money(r.price),kind:kind.price});
 const most=flips(input).max_hours;
 if(hours&&most!==null&&input.hours===null)out.push({key:"max_hours",label:"לכל היותר שעות ללקוח"+(input.sales===null?", לפני חיפוש לקוחות":""),text:count(most),kind:"derived"});
 return out;
}
// The chosen way in full, variant C.
export function results(plan,id){
 const r=scenario(inputFor(plan,id)),out=[];if(r.price===null)return out;
 out.push({key:"revenue",label:"סך התשלומים בחודש",text:money(r.revenue),kind:"derived"});
 if(plan.costs||plan.acquisition)out.push({key:"contribution",label:"נשאר אחרי הוצאות",text:money(r.contribution),kind:"derived"});
 if(r.total_hours!==null)out.push({key:"total_hours",label:"שעות עבודה בחודש",text:count(r.total_hours),kind:"derived"});
 if(r.hourly!==null)out.push({key:"hourly",label:"נשאר לכל שעה, "+(plan.sales===null?"לפני חיפוש לקוחות":"כולל חיפוש לקוחות"),text:roundly(r.hourly),kind:"derived"});
 return out;
}
const PARTS=[["costs","הוצאה ללקוח"],["sales","שעות לחיפוש לקוחות"],["admin","שעות לניהול"],["acquisition","שיווק וכלים"]];
export const leftOut=plan=>PARTS.filter(([k])=>plan[k]===null).map(([,label])=>label);

// Hours that are enough say nothing about a buyer. What each customer would have to pay is said first, for how much work, and how many new ones a year that takes. Never called cheap or dear.
const buyerSide=(r,hours,goal)=>(goal===null?"לפי המספרים האלה, ":"כדי להגיע ל-"+money(goal)+" בחודש, ")+(r.customers===1?"לקוח אחד":"כל אחד מ-"+count(r.customers)+" לקוחות")+(goal===null?" בחודש":"")+" צריך לשלם "+money(r.price)+" על "+hoursText(hours)+(hours===1?" של":"")+" עבודה שלכם"+(hours===1?"":", "+roundly(r.price/hours)+" לשעה")+". אם משלמים פעם אחת, אלה "+count(r.customers*12)+" לקוחות חדשים בשנה. זה עוד לא נבדק מול קונה.";
/**
 * The only price in the text that came from a buyer: what somebody already paid this person. Shown for what it gives in the hours there are,
 * also when that is below the sum they wanted, and never as what the next one will pay.
 */
export function atPaid(plan,id,hours=true){
 const paid=plan?.paid,row=plan?.rows?.[id];if(!paid||!row||row.price===paid)return "";
 const net=paid-(plan.costs??0),once=plan.acquisition??0;if(net<=0)return "";
 const need=plan.goal===null?null:up((plan.goal+once)/net),room=hours?scenario({...inputFor(plan,id),price:paid,customers:1}).capacity:null;
 const start="במחיר שכבר שילמו לכם, "+money(paid)+" ("+KINDS.told+"), ",end=" זה תשלום אחד. הוא לא אומר מה אחרים ישלמו.";
 if(room===null)return need===null?"":start+"הסכום שכתבתם דורש "+customersText(need)+" בחודש."+end;
 if(room===0)return "";
 if(need!==null&&need<=room)return start+"הסכום שכתבתם דורש "+customersText(need)+" בחודש, ויש לכם שעות ל"+(room===1?"לקוח אחד":"-"+count(room))+"."+end;
 const left=cents(room*net-once);
 return left<=0?"":start+"השעות שלכם מספיקות ל"+(room===1?"לקוח אחד":"-"+count(room)+" לקוחות")+", שהם "+money(left)+" בחודש"+(need===null?"":": "+money(cents(plan.goal-left))+" פחות מהסכום שכתבתם")+"."+end;
}
// When the customers do not fit in the hours: the price, or the hours for each customer, with which the amount is still reached after the expenses.
export function toFit(input){
 const r=scenario(input),none={price:null,hours:null};if(r.status!=="over_time")return none;
 const costs=input.costs??0,once=input.acquisition??0,left=input.available*52/12-(input.sales??0)-(input.admin??0),need=Math.max(r.customers,flips(input).customers_after_costs??0);
 return {price:r.capacity>=1&&input.goal!==null?up((input.goal+once)/r.capacity+costs):null,hours:down(left/need*10)/10||null};
}
// With a price the person typed and too few hours, what does fit is worth saying too.
const whatFits=(input,r)=>{const left=cents(r.capacity*(r.price-(input.costs??0))-(input.acquisition??0));return r.capacity>=1&&left>0&&input.goal!==null&&left<input.goal?"מה שכן נכנס בשעות שלכם: "+customersText(r.capacity)+" ב-"+money(r.price)+(r.capacity===1?"":" כל אחד")+", שהם "+money(left)+" בחודש, "+money(cents(input.goal-left))+" פחות מהסכום שכתבתם.":"";};
// The work fits in the hours. It is called a fit only when the sum is left after the costs and there is time written down for finding customers.
function workFits(input,r,f){
 const month=down(r.month_hours*10)/10,of=count(r.total_hours)+" מתוך "+count(month)+" שעות בחודש",alone=input.sales===null,costs=input.costs??0,once=input.acquisition??0,around=(input.sales??0)+(input.admin??0);
 const missing=input.goal===null?0:cents(input.goal-r.contribution);
 if(missing>0){
  const more=up((input.goal+once)/(r.price-costs)),needed=more*input.hours+around;
  return {status:"short",say:(alone?"העבודה עצמה נכנסת בשעות שלכם":"השעות מספיקות")+", אבל הסכום שכתבתם לא יוצא: "+(costs||once?"אחרי ההוצאות ":"")+"חסרים "+money(missing)+" בחודש.",
   turn:"כדי שהוא ייצא: מחיר של "+money(up((input.goal+once)/r.customers+costs))+" לכל לקוח, או "+customersText(more)+" באותו מחיר."+(needed>r.month_hours+1e-9?" ל-"+customersText(more)+" צריך "+hoursText(cents(needed))+" בחודש, ויש לכם "+count(month)+".":"")};
 }
 if(alone){
  const left=Math.max(0,down((r.month_hours-r.total_hours)*10)/10),rest=left===0?"לא נשאר זמן":left<1?"נשארת פחות משעה":left===1?"נשארת שעה אחת":"נשארות "+hoursText(left);
  return {status:"work_only",say:(input.admin?"העבודה והניהול לוקחים ":"העבודה עצמה לוקחת ")+of+". לחיפוש לקוחות"+(input.admin===null?" ולניהול":"")+" "+rest+".",turn:"אם לקוח אחד ייקח "+moreThan(f.max_hours)+", גם העבודה עצמה לא תיכנס."};
 }
 return {status:"fits",say:"אם זה מתקיים, השעות מספיקות, "+(input.sales?"כולל חיפוש לקוחות":"בלי שעות לחיפוש לקוחות")+": "+of+".",turn:"הן לא יספיקו אם לקוח אחד ייקח "+moreThan(f.max_hours)+"."};
}
// One sentence on the situation, one on what it asks of the buyer, and one on what would turn it around.
export function verdict(plan,id,hours=true){
 const input=inputFor(plan,id),r=scenario(input),f=flips(input),paid=["missing","invalid"].includes(r.status)?"":atPaid(plan,id,hours);let say="",buyer="",turn="";
 if(r.status==="missing")say="כתבו סכום, ונראה כאן מחיר ושעות לכל דרך.";
 else if(r.status==="invalid")say="אחד המספרים לא מתאים לחשבון. תקנו אותו כדי להמשיך.";
 else if(r.status==="loss"){say="בחישוב הזה לא נשאר כסף: ההוצאות גבוהות מהסכום שנכנס, או שוות לו.";turn=r.price>(input.costs??0)?(f.customers_after_costs?"כדי שיישאר הסכום שכתבתם צריך "+customersText(f.customers_after_costs)+" באותו מחיר.":""):"המחיר נמוך מההוצאה על כל לקוח, ולכן עוד לקוחות לא יעזרו.";}
 else if(hours&&r.status==="no_time")say=plan.available===0?"כתבתם שאין שעות פנויות, ולכן אף דרך לא נכנסת בזמן.":"חיפוש לקוחות וניהול ממלאים את כל השעות, ולא נשאר זמן לעבודה עצמה.";
 else if(hours&&r.status==="over_time"){say="זה לא נכנס בשעות שיש לכם: "+(r.capacity===0?"אין מקום אפילו ללקוח אחד.":"יש מקום ל"+(r.capacity===1?"לקוח אחד":"-"+count(r.capacity)+" לקוחות")+", וצריך "+count(r.customers)+".");const at=toFit(input),ways=[at.hours?"לכל היותר "+hoursText(at.hours)+" ללקוח":"",at.price?"מחיר של "+money(at.price)+" לכל לקוח":""].filter(Boolean);turn=ways.length?(input.sales===null?"כדי שהעבודה עצמה תיכנס: ":"כדי שזה ייכנס: ")+ways.join(", או ")+".":"כדי שזה ייכנס צריך יותר שעות פנויות, או פחות שעות סביב העבודה.";}
 else if(hours&&r.status==="fits"){const fit=workFits(input,r,f);return {...fit,buyer:buyerSide(r,input.hours,input.goal),paid};}
 else if(hours)say=input.hours===null?"עוד לא ידוע אם זה נכנס בזמן: חסר כמה שעות לוקח לקוח אחד.":"עוד לא ידוע אם זה נכנס בזמן: חסר כמה שעות פנויות יש לכם בשבוע.";
 if(f.customers_after_costs&&r.status!=="loss"&&f.customers_after_costs>r.customers)turn+=(turn?" ":"")+"אחרי ההוצאות צריך "+customersText(f.customers_after_costs)+" כדי שיישאר הסכום שכתבתם.";
 if(f.gap)turn+=(turn?" ":"")+"עד הסכום שכתבתם חסרים "+money(f.gap)+" בחודש.";
 if(hours&&r.status==="over_time"&&input.price!==null)buyer=whatFits(input,r);
 return {status:r.status,say,buyer,turn,paid};
}
// The order in which the sentences are read. When the hours are enough, a price that somebody already paid comes first, because it is the only one that came from a buyer.
// After it, or first when there is none, stands what the sum asks of the next buyer: the part nobody has checked. In every other answer the problem comes first.
export const spoken=v=>(["fits","work_only"].includes(v.status)?[v.paid,v.buyer,v.say,v.turn]:[v.say,v.buyer,v.turn,v.paid]).filter(Boolean);

export const TITLE="חשבון שלכם, לא תחזית ולא מחיר שנאמר לקונה";
export const FIXED=Object.freeze(["אין לנו מקור למחירי שוק של שירות כזה. מחיר שלא כתבתם הוא הסכום שרציתם חלקי מספר הלקוחות. מספר לקוחות שלא שיניתם הוא הנחה שלנו.","מה עוד לא ידוע: אם מישהו ישלם את זה, כמה פניות זה ידרוש ומתי הכסף ייכנס.","לקונה אומרים מחיר רק אחרי שברור מה הוא צריך ובאיזה היקף."]);
// What the calculation cannot know, in one line that is always on the screen. The full list waits in a closed line.
export const UNKNOWN="עוד לא ידוע אם מישהו ישלם את זה, ואין לנו מקור למחירי שוק. החשבון הוא לחודש אחד, לפני מסים.";
export const ONE_MONTH="החשבון הוא לחודש אחד, לפני מסים וביטוח לאומי. לקוח שמשלם פעם אחת לא נספר בחודש הבא.";
// The chosen way and its numbers in plain lines, for the decision screen and for the file a person downloads.
export function planLines(plan,hours=true){
 const w=plan&&wayById(plan.way);if(!w)return [];
 const row=x=>x.label+": "+x.text+" ("+KINDS[x.kind]+")",lines=["הדרך: "+w.label];
 if(plan.goal!==null)lines.push("הסכום שרציתם: "+money(plan.goal)+" בחודש ("+KINDS.told+")");
 if(hours&&plan.available!==null)lines.push("שעות פנויות: "+count(plan.available)+" בשבוע ("+KINDS.told+")");
 for(const x of requirements(plan,w.id,hours))lines.push(row(x));
 if(hours&&plan.rows[w.id].hours!==null){lines.push("שעות ללקוח: "+count(plan.rows[w.id].hours)+" ("+KINDS.told+")");for(const x of results(plan,w.id))lines.push(row(x));}
 const v=verdict(plan,w.id,hours);if(plan.goal!==null||plan.rows[w.id].price!==null)lines.push(...spoken(v),ONE_MONTH);
 lines.push("מה מכריע: "+w.deciding,"בדיקה ראשונה: "+w.test);
 return lines;
}
// The same lines as one block of text, for a file the person downloads. Empty when no way was chosen.
export function planText(plan,hours=true){const lines=planLines(plan,hours);return lines.length?[TITLE+".",...lines].join("\n"):"";}

// Choosing a way changes what is offered. Only what rested on the old wording is dropped;
// who it is for, the need, the access and the evidence stay as they were.
export function applyWay(j,plan,base){
 const before=String(j.deliverable||"").trim(),offer=withWay(base,plan.way);
 j.econ=plan;j.econFor=base;
 if(offer===before)return false;
 j.deliverable=offer;j.uxDecision="";j.uxSaved=false;j.uxCompleted=false;
 if(j.uxTrace&&j.uxTrace.direction===before)j.uxTrace={...j.uxTrace,direction:offer};
 if(j.outreach&&String(j.outreach).includes(before))j.outreach=null;
 j.ability=null;j.price="";
 return true;
}
