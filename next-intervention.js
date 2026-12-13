import {contextMode} from "./journey-profile.js";
import {priorActionPlan} from "./transition-ownership.js";
// Single decision policy for the opt-in summary and continuation. Pure; never upgrades evidence.
const clean=x=>String(x??"").trim();
const question=(screen,gapKind,nextQuestion,reason)=>({screen,gapKind,nextQuestion,reason,kind:"question"});
const action=(screen,gapKind,nextQuestion,reason,mode)=>({screen,gapKind,nextQuestion,reason,kind:"action",mode});
export function selectIntervention(j,{phase="journey",evidence="",hasBuyer=false,profile=null}={}){
 const basis=clean(evidence),offer=clean(j.deliverable),pain=clean(j.pain),summary=phase==="summary";
 const context=profile?contextMode(profile):"commercial";
 if(!offer||!pain)return !basis&&summary?question("offer","experience","איזה מקרה אחד יכול להמחיש פעולה שעשיתם בעצמכם?","חסר מקרה רלוונטי."):question("offer","value","מה הכיוון הזה יכול לשפר?","חסר תוצר או מצב לבדיקה.");
 if(!summary&&!j.confirmed)return question("offer","value","האם זה הכיוון שאתם רוצים לבדוק?","הכיוון טרם נבחר.");
 if(context==="pause")return action("internal","fit","אפשר לשמור סיכום ולעצור כאן.","ציינתם רצון להמשיך מאוחר יותר.","pause");
 if(context==="delegate")return action("internal","fit","איזה תוצר תרצו שאדם אחר יבצע?","ציינתם העדפה להאצלה; אין להסיק תקציב או מוכנות לרכישה.","delegate");
 if(context==="clarify")return question("internal","fit","איזו מטרה או דרך ביצוע מתאימה כרגע?","נמסר מידע שאינו חד-משמעי.");
 if(context!=="commercial")return action("internal","fit","מה אפשר לבדוק במשימה אחת בלי לפנות לקונים?","בהתאם למטרה או לאילוץ שהגדרתם.","internal");
 const prior=priorActionPlan({...j,confirmed:summary?true:j.confirmed});
 if(prior)return action("ready","review",prior.next,prior.reason,"review");
 if(j.supportMode==="practice")return action("ready","fit","אפשר להכין דוגמה מצומצמת ולבדוק אותה.","בחרתם לבדוק יכולת לפני פנייה.","practice");
 if(summary&&!j.supportMode&&j.purpose==="practice")return {...action("ready","fit","אפשר להכין דוגמה מצומצמת ולבדוק אותה.","זו המטרה שבחרתם.","practice"),proposedSupport:"practice"};
 if(!j.supportMode){
  if(!summary||!basis||!hasBuyer)return question("support",!basis?"experience":!hasBuyer?"buyer":"fit",!basis?"איזה מקרה אחד יכול להמחיש פעולה שעשיתם בעצמכם?":!hasBuyer?"מי עשוי להפיק תועלת מהכיוון הזה?":"איך תרצו להשתמש בניסיון שתיארתם?","צריך לבחור בסיס מתאים לבדיקה.");
  // Only an explicit CTA click applies explore. No silent claim of relevant/verified experience.
  const proposed=selectIntervention({...j,supportMode:"explore"},{phase,evidence:basis,hasBuyer,profile});
  return {...proposed,proposedSupport:"explore"};
 }
 if(!clean(j.buyer))return question("buyer","buyer","מי עשוי להפיק תועלת מהכיוון הזה?","קהל מסוים משנה את דרך הבדיקה.");
 if(!hasBuyer)return action("ready","buyer","אתרו אדם אחד שמכיר מצב דומה.","אין קהל מוגדר; אין טעם לנסח פנייה לקהל.","locate");
 if(j.access===null||j.access===undefined)return question("access","access","האם אתם מכירים אדם מהקהל הזה, או מישהו שיכול לחבר ביניכם?","הדרך להגיע לקונה קובעת מה אפשר לעשות עכשיו.");
 if(j.access==="none")return action("ready","access","אתרו אדם אחד שמכיר את הקהל.","טרם נמצא נתיב מתאים.","locate");
 if(j.access==="intro")return action("ready","access","בקשו היכרות בהסכמה.","יש קשר מתווך; אין צורך לבדוק אספקה לפני היכרות.","intro");
 if(j.access!=="direct")return question("access","access","איזה נתיב גישה לקהל יש לכם?","לא ידוע איך להגיע לקהל.");
 if(j.demand===null||j.demand===undefined)return question("demand","demand","מה כבר קרה בפועל מול אנשים מהקהל הזה?","הפעולה הבאה תלויה במה שכבר ידוע, לא רק במה שנשמע מעניין.");
 const positive=["asked","paid"].includes(j.demand);
 // Only a possible commercial pilot can benefit from another ability question.
 if(positive&&j.supportMode==="grounded"&&basis&&(j.ability===null||j.ability===undefined))return question("ability","ability","איזה תוצר דומה כבר הצלחתם להכין?","לפני התחייבות יש לברר יכולת אספקה.");
 const ready=positive&&j.supportMode==="grounded"&&!!basis&&j.ability==="tested";
 return action("ready",ready?"fit":"demand",ready?"בדקו היקף ותנאי קבלה של פיילוט קטן.":"בררו מקרה אמיתי אצל הקונה, בלי להבטיח תוצר.",ready?"דווחו ניסיון, סימן לצורך ויכולת; ההצעה החדשה טרם אומתה.":"אפשר ללמוד על הצורך בלי להציע אספקה.",ready?"pilot":"discovery");
}
