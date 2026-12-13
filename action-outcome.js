// Session-local self-reported outcome. No new demand, ability, payment or access claims.
const clean=x=>String(x??"").trim();
const scope=(j,mode)=>JSON.stringify([mode,...["deliverable","buyer","pain","source","supportEvidence","supportMode","access","demand","ability"].map(k=>clean(j[k])),j.profile?.goal?.value??null,j.profile?.constraints?.value??null]);
const choices={
 discovery:{pending:["פניתי, עדיין אין תשובה","המתינו לתשובה או קבעו מועד לבחינה מחדש. שתיקה אינה דחייה."],declined:["האדם אמר שזה לא רלוונטי","כבדו את התשובה. בדקו אם לשנות קהל או בעיה; אין להסיק מאדם אחד שאין שוק."],need:["האדם תיאר מקרה שבו הבעיה קיימת","בררו מה עושים היום, מה עדיין חסר ומי מחליט על שינוי. קיום הבעיה אינו נכונות לשלם."],unclear:["דיברנו, עדיין לא ברור מה למדתי","הפרידו בין מה שהאדם סיפר שקרה לבין מה ששיערתם. אם אין מקרה ברור, אל תתקדמו להצעת מחיר."]},
 pilot:{pending:["הצעתי לבדוק פיילוט, עדיין אין תשובה","המתינו לתשובה לפני התחייבות או פנייה נוספת."],declined:["הפיילוט לא התאים לאדם","כבדו את התשובה. בדקו מה לא התאים: התוצר, ההיקף או הקהל. אל תשלחו שוב אותה הצעה."],scope:["יש עניין, עדיין לא סוכם פיילוט","הגדירו מקרה אחד, תוצר, תנאי קבלה, זמן ועלויות לפני התחייבות. עניין אינו עסקה."],unclear:["התקבלה תשובה, עוד לא ברורה משמעותה","הפרידו בין עניין, התחייבות ותשלום בפועל. אין להסיק תשלום מהתגובה."]},
 intro:{pending:["ביקשתי היכרות, עדיין אין תשובה","המתינו להסכמת שני הצדדים. אין לפנות לאדם שטרם הסכים."],declined:["ההיכרות לא התאפשרה","כבדו את התשובה. אם מתאים, בחנו נתיב אחר או עצרו."],agreed:["נמסר לי שאדם מתאים מעוניין בהיכרות","בדקו שההיכרות אכן נוצרה ושאפשר לדבר על המצב. עד אז אין להסיק גישה ישירה." ]},
 locate:{found:["מצאתי אדם שעשוי לעזור","בדקו אם הוא מהקהל או יכול לחבר אתכם בהסכמה. אפשר לעדכן רק את נתיב הגישה."],none:["בדקתי ולא מצאתי אדם מתאים","אפשר לעצור או לברר מקרה ציבורי אחד לפני השקעה נוספת. אין צורך לנסח הודעה." ]},
 practice:{useful:["בדקתי דוגמה קטנה וקיבלתי תוצאה שימושית","השוו לדוגמה קודמת לפי תנאי בדיקה מוגדר. בדקו אם אפשר לחזור על התוצאה; אין בכך הוכחת יכולת אספקה מסחרית."],notUseful:["הדוגמה עדיין לא הייתה שימושית","זהו רכיב אחד שלא עבד ובדקו תיקון קטן, או עצרו. אין צורך להציע שירות לפני כן."],unclear:["בדקתי, עדיין לא ברור אם השתפר משהו","בחרו תנאי אחד להשוואה מול הדרך הרגילה. אם אי אפשר להבחין בשינוי, אל תניחו שהתרחש."]},
};
export function outcomeOptions(mode){return Object.entries(choices[mode]??{}).map(([id,[label]])=>({id,label}));}
export function captureOutcome(j,mode,id,{example=false}={}){
 if(example||!j.confirmed||!clean(j.deliverable)||!clean(j.pain)||!Object.hasOwn(choices,mode)||!Object.hasOwn(choices[mode],id))return null;
 return {scope:scope(j,mode),mode,id,status:"reported_outcome"};
}
export function outcomePlan(j,mode){
 const x=j.actionOutcome;if(!x||x.status!=="reported_outcome"||x.mode!==mode||x.scope!==scope(j,mode)||!Object.hasOwn(choices,mode)||!Object.hasOwn(choices[mode],x.id)||!j.confirmed)return null;
 const [label,next]=choices[mode][x.id];
 return {id:x.id,mode,label,summary:"תוצאה לפי דיווחכם: "+label,next,reason:"השתמשנו בתוצאה שדיווחתם עליה במקום להציע שוב את הפעולה המקורית.",boundary:"דיווח עצמי על בדיקה אחת. אין כאן אימות ביקוש, יכולת אספקה, עסקה או תשלום."};
}
export function applyOutcome(j,mode,id,options){
 const x=captureOutcome(j,mode,id,options);if(!x)return false;
 j.actionOutcome=x;j.uxDecision="";j.uxSaved=false;j.uxCompleted=false;j.outreach=null;j.fieldStatus="";j.planDay="";j.planTime="";return true;
}
