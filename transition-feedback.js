// Transition feedback describes observed states, never predicted progress or completion of validation.
export function transitionFeedback(view,{existing=false,editing=false,followup=false,decision=false,saved=false,completed=false,cancelled=false,unavailable=false,model=false}={}){
 if(view==="waiting")return cancelled?{kind:"processing",label:"עוברים לניתוח מקומי"}:{kind:"processing",label:"מנתחים את התיאור באמצעות Claude"};
 if(view==="privacy")return {kind:"review",label:"השלב הבא: בדיקת התיאור לפני שליחה"};
 if(view==="results"||view==="resume"||view==="caseResult"){
  return {kind:"transform",label:cancelled?"הניתוח המקומי מציג כיוון אפשרי":unavailable?"כיוון אפשרי לפי ניתוח מקומי":model?"כיוון אפשרי מתוך ניתוח התיאור":"מהניסיון לכיוון אפשרי"};
 }
 if(view==="decision")return completed?{kind:"complete",label:saved?"ההכרעה הוכנה להורדה":"ההכרעה שלכם נקלטה"}:decision?{kind:"choice",label:"הבחירה נקלטה. אפשר לסיים או לשנות."}:{kind:"review",label:"הכיוון והבסיס שלו מוכנים לבחינתכם"};
 if(view==="offer")return {kind:"navigate",label:editing?"חזרתם לעריכת הכיוון":existing?"מתחילים מהכיוון שלכם":"בודקים את הכיוון המוצע"};
 if(view==="ownWords"||view==="ownAsked")return {kind:"transform",label:"מהמשפט שלכם להצעה ראשונה"};
 if(view==="ways")return {kind:"review",label:"בודקים מה כל דרך דורשת"};
 if(view==="clarify"||view==="noExperience"||view==="askOne")return {kind:"review",label:"נדרש דיוק נוסף בתיאור"};
 if(view==="answered")return {kind:"choice",label:"קראנו את התיאור. ההמשך לבחירתכם."};
 if(view==="stopped")return {kind:"choice",label:"אפשר לעצור כאן"};
 if(view==="case")return {kind:"navigate",label:"עוברים לתיאור מקרה אחד"};
 if(view==="confirmed")return {kind:"choice",label:"נבחר סוג פעולה לבדיקה"};
 if(view==="internal")return {kind:"choice",label:"הבדיקה מותאמת למטרה ולאילוצים שתיארתם"};
 if(view==="ready")return {kind:"choice",label:"יש צעד אפשרי לבדיקה"};
 if(view==="input")return {kind:"navigate",label:"מתחילים מהניסיון שלכם"};
 if(["support","buyer","access","demand","ability"].includes(view))return {kind:"review",label:({support:"בודקים את הבסיס מהניסיון",buyer:"מבררים למי הכיוון עשוי להתאים",access:"בודקים דרך להגיע לאדם מתאים",demand:"מבררים מה קרה בפועל מול קונה",ability:"מבררים מה כבר הצלחתם לספק"})[view]};
 return null;
}
