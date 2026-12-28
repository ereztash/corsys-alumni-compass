import {inspectText,INPUT_LIMIT} from "./privacy.js";
import {decisionSnapshot,decisionText,decisionChoices,decisionProvenance,resetDecision,resetBuyerContext} from "./decision-ux.js";
import {journeyStations,journeyOrientation} from "./journey-shell.js";
import {inputReadiness,decisionFeedback,toolForGap} from "./interaction-ux.js";
import {captureInferenceTrace,activeInferenceTrace} from "./inference-trace.js";
import {findingLabels,prepareFinding} from "./tool-return.js";
import {ownershipPlan,applyOwnership,createResearchLog,actionTest,remapOptions,useRemap,ownParts,priorPurposes,priorResponses,capturePriorAction,priorActionPlan} from "./transition-ownership.js";
import {encodeJourney,decodeJourney} from "./resume-link.js";
'use strict';const G=[["train","הדרכת עובדים והעברת ידע",["הדרכ","הכשיר","הכשרת","הוראת","לימד","מורה","training","teach","onboard"]],["manage","ניהול צוות",["ניהל","ניהול צוות","מנהל צוות","מנהלת צוות","הובל","managed","team lead"]],["service","טיפול בלקוחות",["שירות לקוחות","תלונות","לקוחות","מוקד","customer","client","support"]],["process","שיפור תהליכים",["תהליכ","נהלים","תפעול","ייעל","ייעול","workflow","operations","process"]],["research","מחקר והשוואת מידע",["מחקר","חקר","סקירת","השווא","מקורות","research","analys"]],["data","ניתוח נתונים",["נתונים","דוחות","אקסל","excel","sql","dashboard","analytics","תקציב","בקרת"]],["write","כתיבה והנגשת ידע",["כתבתי","כתיבה","עריכה","ערכתי","תוכן","מסמכים","writing","content"]],["visual","עיצוב והמחשה",["עיצוב","עיצבתי","מעצב","מצגות","וידאו","גרפ","design","visual","video"]],["sales","מכירה והבנת שוק",["מכירות","מכרתי","שיווק","הצעת מחיר","קמפיין","sales","marketing"]],["coordinate","תיאום פרויקטים",["תיאום","תיאמתי","פרויקט","ספקים","לוגיסטיק","רכש","project","vendor"]],["tech","בניית מערכות",["פיתחתי","פיתוח תוכנה","מתכנת","תכנות","קוד","developer","software"]],["people","ליווי והבנת אנשים",["אימון","ייעוץ","ליוויתי","ליווי","משאבי אנוש","גיוס","טיפול","coaching","counsel","recruit"]]],A=[["text","כתיבה ועבודה עם צ'אט AI",["chatgpt","claude","gemini","צ׳אט","צ'אט","צאט","מודל שפה","פרומפט","prompt","copilot"]],["auto","אוטומציות",["make.com","אוטומציה ב-make","אוטומציות ב-make","אוטומציה ב make","למדתי make","n8n","zapier","אוטומציה עם ai","אוטומציות ai","אוטומציה ב-ai"]],["build","בניית כלים ואפליקציות",["lovable","replit","cursor","vibe coding","בניתי אפליקציה","בניתי אתר","בניתי כלי עם ai"]],["visual","יצירת תמונות או וידאו",["midjourney","dall-e","runway","יצירת תמונות","תמונות עם ai","וידאו עם ai"]],["data","ניתוח נתונים עם AI",["ניתוח נתונים עם ai","ניתוח נתונים באמצעות ai","ניתוח נתונים ב-ai","ai data analysis"]],["search","מחקר בעזרת AI",["perplexity","deep research","מחקר עם ai","מחקר באמצעות ai"]]],O=[["train","text","ערכת קליטה לעובדים חדשים","מנהלי הדרכה ומשאבי אנוש","עובדים חדשים שואלים שוב ושוב את אותן שאלות","מדריך תשובות ותרגול לתפקיד אחד","מה עובד חדש מתקשה לעשות לבד בשבוע הראשון?","הכינו תרגיל אחד ובדקו אותו עם מנהל הדרכה."],["train","build","סימולטור לתרגול מצבי עבודה","מנהלי הדרכה","קשה לתרגל מצבים לפני מפגש עם לקוח","תרגיל אינטראקטיבי אחד עם משוב","איזה מצב קשה במיוחד לעובדים חדשים?","בנו תרחיש על מידע מדומה ובקשו משוב."],["manage","text","ערכת הכנה לשיחות צוות","מנהלי צוותים","מנהלים אוספים מידע מחדש לפני כל שיחה","דף הכנה ועדכון שבועי","איזה מידע חסר לפני ישיבת צוות?","הציגו דוגמת דף הכנה אחת."],["service","text","ערכת מענה לפניות מורכבות","מנהלי שירות לקוחות","אותן פניות דורשות שוב התערבות של מנהל","תשובות מוצעות ותרגול עם אישור אנושי","אילו פניות דורשות התערבות מנהל שוב ושוב?","בדקו תרחיש אנונימי אחד מול מנהל שירות."],["service","build","כלי הכנה לשיחת שירות","מנהלי מוקדים","נציגים מחפשים מידע בזמן שיחה","ממשק הכנה לשיחה על נתוני דמה","איזה מידע נציגים מחפשים שוב ושוב?","הדגימו מסלול אחד בלי מידע אישי."],["process","text","מפת שיפור של תהליך עבודה","בעלי עסקים ומנהלי תפעול","תהליך ידני חוזר יוצר עיכובים","מפת תהליך והצעה לשינוי אחד","איפה העבודה נתקעת או חוזרת אחורה?","שחזרו תהליך אמיתי ובדקו כמה זמן הוא דורש."],["process","auto","אוטומציה למשימה חוזרת","מנהלי תפעול ובעלי עסקים","העתקה בין כלים לוקחת זמן ויוצרת טעויות","אוטומציה אחת על נתוני דמה","מה אתם מעתיקים ידנית מדי שבוע?","הדגימו זרימה קטנה עם אפשרות ביטול."],["research","search","דוח השוואת חלופות","מנהלים שצריכים להחליט","המידע הדרוש להחלטה מפוזר","דוח קצר עם מקורות וחלופות","איזו החלטה מתעכבת בגלל מידע חסר?","הפיקו דוגמה על החלטה אחת ממקורות פתוחים."],["research","text","ספריית ידע לצוות","מנהלים מקצועיים","מידע קיים קשה לאיתור","מפת ידע ומדריך שימוש","איזה מידע מחפשים מחדש בכל פעם?","בדקו דוגמה ממסמך ציבורי."],["data","data","דוח חריגות שבועי","מנהלי תפעול וכספים","חריגות מתגלות מאוחר","דוח עם חישובים בדוקים","איזה חריג גיליתם מאוחר לאחרונה?","הדגימו חישוב על נתוני דמה ואמתו ידנית."],["data","text","מפת מדדים להחלטה","בעלי עסקים","מדדים נאספים בלי החלטה ברורה","דף המחבר מדד לפעולה","איזה נתון אתם מקבלים בלי לדעת מה לעשות איתו?","בדקו מדד אחד מול בעל סמכות."],["write","text","ערכת מסמכים שחוזרים בעבודה","בעלי עסקים מקצועיים","כתיבת מסמך חוזר צורכת זמן","שלוש תבניות למסמך חוזר","איזה מסמך אתם כותבים מחדש מדי שבוע?","צרו דוגמה ממידע ציבורי והשוו לזמן העבודה."],["visual","visual","ערכת המחשה למוצר מורכב","מנהלי תוכן והדרכה","קשה להבין הסברים מילוליים","שלוש המחשות ומבחן הבנה","מה הלקוחות לא מבינים עד שמראים להם?","בדקו המחשה אחת וודאו דיוק וזכויות שימוש."],["visual","text","תסריט להדרכה חזותית","מנהלי תוכן","תכנון חומר הדרכה לוקח זמן","תסריט ולוח סצנות","איזה הסבר חוזר צריך המחשה?","בדקו תסריט קצר לפני הפקה."],["sales","text","תבנית הצעת שירות","עצמאים ומנהלי מכירות","לקוחות לא מבינים מה כלול בהצעה","הצעה עם תוצר והיקף מוגדרים","מתי לקוח לא הבין מה הוא מקבל?","בדקו נוסח אחד מול קונה אפשרי."],["sales","search","מפת שאלות של קונים","מנהלי שיווק","שאלות קונים לא מתורגמות להצעה","מפת בעיות עם קישורים","איזו התנגדות מעכבת רכישה?","בדקו מידע ציבורי ושוחחו עם קונה אחד."],["coordinate","auto","אוטומציה לעדכון סטטוס","מנהלי פרויקטים","עדכונים הולכים לאיבוד בין גורמים","זרימת עדכון אחת על נתוני דמה","איזה עדכון הולך לאיבוד בדרך?","בדקו דוגמה בלי לחבר מערכת חיה."],["coordinate","text","ערכת מעקב לפרויקט","מנהלי פרויקטים","תלויות בין משימות אינן ברורות","תבנית סטטוס ופעולות","איזו תלות יצרה עיכוב לאחרונה?","בדקו מול פרויקט אחד עם בעל הסמכות."],["tech","build","אב טיפוס לכלי עבודה","מנהלי מוצר","משתמשים נתקעים בפעולה","ממשק לפעולה אחת על נתוני דמה","על איזו פעולה משתמשים מוותרים?","בדקו עם משתמש אחד לפני הרחבה."],["tech","auto","חיבור AI לתהליך עבודה","מנהלי תפעול ומוצר","הכלי לא משתלב בשגרת העבודה","חיבור אחד עם טיפול בכשל","איזה מעבר בין כלים דורש עבודה ידנית?","בדקו הרשאות, עלות ואפשרות חזרה."],["people","text","מדריך לשיחת קליטה","מנהלי משאבי אנוש ושירות","שיחות קליטה אינן עקביות","ערכה עם שאלות והכוונה אנושית","מה חסר בשיחות הקליטה היום?","בדקו תרחיש כללי בלי דירוג עובדים."],["people","build","ממשק ניווט לשירות","מנהלי שירות ועמותות","אנשים מתקשים לדעת לאן לפנות","מפת אפשרויות על מידע מאושר","באיזה שלב פונים צריכים עזרה נוספת?","בדקו על תרחישים סינתטיים בלבד."]];const P={"train":["הסברתי לעובדים","עובדים חדשים","חנכתי","הכנתי תרגילים","העברת ידע"],"manage":["חילקתי משימות","ניהלתי אנשים","תעדפתי משימות"],"service":["הרגעתי לקוחות","פתרתי תלונות","טיפלתי בפניות"],"process":["קיצרתי את הזמן","העתקה ידנית","חסכתי זמן","סידרתי את העבודה","שיפרתי תהליך"],"research":["בדקתי חלופות","השוויתי ספקים","אספתי מידע","בדקתי מקורות"],"data":["טבלאות","חישבתי","זיהיתי חריגות","מדדים"],"write":["ניסחתי","כתבתי מדריך","הכנתי חומרי הדרכה"],"visual":["המחשה","המחשות","הכנתי מצגות"],"sales":["סגרתי עסקאות","הבאתי לקוחות","הצעתי מחיר"],"coordinate":["תיאמתי בין","דאגתי שכולם","סנכרנתי","לוחות זמנים"],"tech":["בניתי מערכת","כתבתי קוד"],"people":["עזרתי לאנשים","הקשבתי","שיחות אישיות","קונפליקטים"],"text":["כתבתי עם","סיכמתי עם","ניסחתי עם","עבדתי עם chatgpt"],"auto":["חיברתי בין כלים","בניתי אוטומציה"],"build":["הקמתי אפליקציה","בניתי ממשק","בניתי אב טיפוס"],"search":["חקרתי עם ai","מחקר בעזרת ai"]};const extract=function extract(t,rows,ai=false){const result=[];for(const [id,label,terms] of rows){let found=[];for(let raw of t.slice(0,24000).split(/[\n!?;]+|(?<=[.])\s+|[,，]\s*|\s+(?:אבל|אך|אולם|but)\s+/i)){let span=raw.trim(),low=span.toLowerCase();let term=[...terms,...(P[id]||[])].filter(k=>low.includes(k.toLowerCase())).sort((a,b)=>b.length-a.length)[0];if(!term)continue;let i=low.indexOf(term.toLowerCase()),left=low.slice(Math.max(0,i-75),i);let doubt=/אין לי|אין ניסיון|לא יודע|לא יודעת|לא עשיתי|לא עבדתי|לא התנסיתי|לא ניהלתי|לא מכיר|רוצה ללמוד|רוצה לעבוד|רוצה להיות|מתכננ|מעוניי|no experience|never|not familiar|want to|planning to|looking to/.test(left)||/אין לי ניסיון|לא התנסיתי|never used/.test(low);
let learning=ai&&/קורס|למדתי|לומד|לומדת|מתחיל|course|learning|beginner/.test(low);
let doing=/בניתי|הדרכתי|ניהלתי|טיפלתי|עבדתי|ליוויתי|כתבתי|הסברתי|הכשירתי|לימדתי|יצרתי|הכנתי|תיאמתי|מכרתי|חקרתי|ניתחתי|חישבתי|שיפרתי|ייעלתי|חסכתי|סגרתי|הרגעתי|פתרתי|חנכתי|בדקתי|השוויתי|סידרתי|פיתחתי|עיצבתי|ניסחתי|קיצרתי|אספתי|הפעלתי|חיברתי|זיהיתי|הקמתי|השתמשתי|managed|built|trained|created|wrote|led|used|worked|developed|coordinated|analyzed|designed|handled/i.test(low);let status=doubt?"unknown":learning?"learned":"mentioned";found.push({span,term,status,strength:doubt?0:learning?1:doing?3:1});}if(found.length){found.sort((a,b)=>b.strength-a.strength||b.term.length-a.term.length);result.push({id,label,found,strength:found[0].strength,status:found.some(x=>x.status==="mentioned")?"mentioned":found.some(x=>x.status==="learned")?"learned":"unknown"})}}return result};const ranks=function ranks(s,a,hits=[],ah=[]){return O.map((o,i)=>{let k=hits.find(x=>x.id===o[0]),at=ah.find(x=>x.id===o[1]),tool=a.includes(o[1]);return {o,i,tool,learned:at?.status==="learned",score:(k?.strength??1)*3+(tool?4:at?.status==="learned"?2:0)};}).filter(x=>s.includes(x.o[0])).sort((x,y)=>y.score-x.score||x.i-y.i)};const M=[{"id":"knowledge","label":"הפיכת ידע מפוזר למענה שאפשר לשכפל","act":["אספתי","רכזתי","ריכזתי","ריכזתי","איגדתי","כתבתי","הפכתי"],"obj":["תשובות","שאלות חוזרות","ידע של","ידע אצל","ידע מפוזר"],"rel":["מדריך","תשובות מסודרות","תיעדתי","מאגר תשובות","תיעוד","הפכתי"],"tool":"text","target":["קליטת לקוחות","בעלי חברות שירות","לקוחות חדשים שואלים שוב את אותן שאלות לפני תחילת העבודה","ערכת קליטה ללקוח עם תשובות מאושרות"],"near":["שימור ידע בצוות","מנהלי צוותים","ידע תלוי באנשים ותיקים","מדריך עבודה מצומצם"],"question":"אילו שאלות חדשות חוזרות שוב ושוב אצלכם?","reason":"אותו מבנה קיים בקליטת עובדים, קליטת לקוחות והטמעת מערכות: ידע חוזר צריך להפוך להנחיה זמינה."},{"id":"decision","label":"הפיכת חלופות שונות לבחירה ברורה","act":["השוויתי","בדקתי","מיפיתי","בחנתי"],"obj":["הצעות","ספקים","חלופות","אפשרויות"],"rel":["לפי עלות","לפי מחיר","לפי איכות","עלות ואיכות","כדי ש","קריטריונים","החלטה"],"tool":"search","target":["דוח בחירת תוכנה","בעלי עסקים שמתלבטים בין כלי תוכנה","קשה להשוות חלופות לפי צרכים ועלות כוללת","טבלת חלופות עם מקורות וקריטריונים"],"near":["השוואת הצעות רכש","מנהלי רכש","הצעות שונות אינן בנות השוואה","דוח השוואה לפני החלטה"],"question":"איזו בחירה מתעכבת בגלל שקשה להשוות את האפשרויות?","reason":"מבנה הבעיה הוא השוואת חלופות לפי קריטריונים; אפשר להעביר אותו מרכש לבחירת תוכנה."},{"id":"monitor","label":"איחוד מידע כדי לזהות חריגים","act":["איחדתי","אספתי","ריכזתי","רכזתי","ניתחתי","חישבתי"],"obj":["נתונים","קבצים","טבלאות","דוחות"],"rel":["חריגות","חריגים","פערים","זיהוי חריג","דוח","בקרה"],"tool":"data","target":["מעקב אחרי חריגות בפרויקטים","מנהלי פרויקטים","סטטוסים מפוזרים וחריגות מתגלות באיחור","דוח חריגות עם חישובים בדוקים"],"near":["בקרת נתונים תפעולית","מנהלי תפעול","חיבור נתונים ידני מקשה לזהות חריגים","דוח בקרה אחד"],"question":"איזו חריגה זיהיתם באיחור לאחרונה?","reason":"אפשר להעביר את מבנה איסוף הנתונים וזיהוי החריגות מתחום נתונים אחד לפרויקטים."},{"id":"flow","label":"צמצום מעברים מיותרים בתהליך","act":["צמצמתי","קיצרתי","הסרתי","ביטלתי","שיפרתי","ייעלתי"],"obj":["שלבים","העברה","מעבירים","בקשות","אישורים","העתקה"],"rel":["בין מחלקות","בין צוותים","בין מערכות","בין כלים","ידנית","זמן","עיכוב"],"tool":"auto","target":["פיילוט לקיצור טיפול בפניות","מנהלי מוקדי שירות","בקשות עוברות ידנית בין גורמים ומתעכבות","מפת מסלול ופיילוט אוטומציה אחד על נתוני דמה"],"near":["קיצור תהליך אישורים","מנהלי תפעול","מעברים ידניים יוצרים עיכוב","מפת תהליך ושינוי אחד"],"question":"באיזה מעבר בקשה ממתינה הכי הרבה?","reason":"הפחתת מספר המעברים יכולה לעבור מתהליך פנים-ארגוני לטיפול בפניות."},{"id":"practice","label":"הפיכת מצבים חוזרים לתרגול","act":["בניתי","יצרתי","הכנתי","פיתחתי"],"obj":["תרגול","תרגילים","תרחישים","סימולציה"],"rel":["מצבים שחוזרים","מצבים חוזרים","מקרים אמיתיים","פניות","תלונות","התנסות"],"tool":"text","target":["ערכת תרגול לשיחות מכירה","מנהלי מכירות","קשה לתרגל התנגדויות לפני פגישות אמיתיות","שלושה תרחישי תרגול עם משוב אנושי"],"near":["תרגול פניות שירות","מנהלי הדרכה","אין מספיק הזדמנויות לתרגל לפני שיחה","ערכת תרחישים"],"question":"אילו מצבים חוזרים הכי קשה לתרגל?","reason":"תרגול מצבים חוזרים בשירות עשוי לעבור לשיחות מכירה; התוכן המקצועי דורש אימות."},{"id":"coordination","label":"הפיכת תלות בין אנשים לאחריות ברורה","act":["תיאמתי","סנכרנתי","חילקתי","הגדרתי","ארגנתי"],"obj":["ספקים","צוותים","גורמים","משימות"],"rel":["אחראי","אחריות","לוחות זמנים","תלויות","מי עושה"],"tool":"text","target":["ערכת תיאום למסירת לקוח","מנהלי שירות וסוכנויות","לא ברור מי אחראי בכל מעבר בין מכירה לאספקה","לוח אחריות וסטטוס למסירה אחת"],"near":["לוח תיאום ספקים","מנהלי פרויקטים","לא ברור מי עושה מה ומתי","לוח משימות ותלויות"],"question":"באיזה מעבר לא ברור מי אחראי?","reason":"מבנה של תלות ואחריות יכול לעבור מתיאום ספקים למסירת לקוח."},{"id":"explain","label":"הפיכת מורכבות להסבר שאפשר להבין","act":["הסברתי","המחשת","המחשתּי","פישטתי","תרגמתי","הנגשתי"],"obj":["נושא מורכב","מידע מורכב","תהליך מורכב","מושג מורכב"],"rel":["דוגמאות","הבינו","המחשות","בשפה פשוטה","הבנה"],"tool":"text","target":["ערכת הסבר למוצר טכנולוגי","מנהלי מוצר והדרכה","לקוחות מתקשים להבין איך להשתמש במוצר","מדריך קצר ודוגמאות עם מבחן הבנה"],"near":["המחשת ידע מקצועי","מנהלי הדרכה","הסבר מקצועי לא מובן לקהל","שלוש המחשות עם בדיקת הבנה"],"question":"מה משתמשים לא מצליחים להבין בלי הסבר אישי?","reason":"היכולת להפוך מורכבות לדוגמאות ניתנת לבדיקה גם בהסבר מוצרים טכנולוגיים."}];const E={"knowledge":{"act":["אספתי","רכזתי","ריכזתי","איגדתי","כתבתי","הפכתי","יצרתי","תיעדתי","הייתי אחראית להפוך","הייתי אחראי להפוך","הכנתי"],"obj":["תשובות","שאלות חוזרות","ידע של","ידע אצל","ידע מפוזר","שאלות שחזרו","ידע","הוותיקים"],"rel":["מדריך","תשובות מסודרות","תיעדתי","מאגר תשובות","תיעוד","הפכתי","מסמך אחד","דף תשובות","מרכז אותן","מרכז את","במקום לשאול","מאגר ידע","משתמשים בו"]},"decision":{"act":["השוויתי","בדקתי","מיפיתי","בחנתי","בניתי","ערכתי","הכנתי","דירגתי"],"obj":["הצעות","ספקים","חלופות","אפשרויות","ספק"],"rel":["לפי עלות","לפי מחיר","לפי איכות","עלות ואיכות","כדי ש","קריטריונים","החלטה","טבלה","מחיר","עלות","זמינות","איכות"]},"monitor":{"act":["איחדתי","אספתי","ריכזתי","רכזתי","ניתחתי","חישבתי","מחבר","מחברת","סימנתי","מסמן","מסמנת","הצלבתי"],"obj":["נתונים","קבצים","טבלאות","דוחות","אקסל","קבצי","מספר"],"rel":["חריגות","חריגים","פערים","זיהוי חריג","דוח","בקרה","חורג","חריגה","מהרגיל"]},"flow":{"act":["צמצמתי","קיצרתי","הסרתי","ביטלתי","שיפרתי","ייעלתי"],"obj":["שלבים","העברה","מעבירים","בקשות","אישורים","העתקה","בקשה"],"rel":["בין מחלקות","בין צוותים","בין מערכות","בין כלים","ידנית","זמן","עיכוב","לעבור","הגיעה","מחלקה","מחלקות"]},"practice":{"act":["בניתי","יצרתי","הכנתי","פיתחתי","לקחתי"],"obj":["תרגול","תרגילים","תרחישים","סימולציה","מקרים מהשטח","מקרים אמיתיים","פניות","תלונות","מצבים"],"rel":["מצבים שחוזרים","מצבים חוזרים","מקרים אמיתיים","פניות","תלונות","התנסות","משחק תפקידים","תרגול","תרגילים","תרחישים","סימולציה"]},"coordination":{"act":["תיאמתי","סנכרנתי","חילקתי","הגדרתי","ארגנתי","קבעתי"],"obj":["ספקים","צוותים","גורמים","משימות","בעלי מקצוע","אנשים"],"rel":["אחראי","אחריות","לוחות זמנים","תלויות","מי עושה","מועד ותכולה","לוח זמנים","לא יפריעו"]},"explain":{"act":["הסברתי","המחשת","המחשתּי","פישטתי","תרגמתי","הנגשתי","הפכתי"],"obj":["נושא מורכב","מידע מורכב","תהליך מורכב","מושג מורכב","הסבר משפטי","מסובך","מורכב","מורכבת","מושג"],"rel":["דוגמאות","הבינו","המחשות","בשפה פשוטה","הבנה","בלי רקע"]}};const graphExtract=function graphExtract(input,guard=true){
const raw=input.slice(0,24000);const chunks=(raw.match(/[^\n.!?;]+[.!?;]?/g)||[]).map(s=>s.trim()).filter(Boolean);
const blocked=s=>/\?|(?:^|[\s,])(?:לא\s+(?:אני|ריכזתי|רכזתי|אספתי|הכנתי|הפכתי|בניתי|יצרתי|עבדתי|הסברתי|ניהלתי|השוויתי|איחדתי|ביטלתי|קבעתי|עשיתי|התנסיתי|למדתי|הייתי)|אין לי|אין ניסיון|רוצה ללמוד|רוצה לעבוד|שוקל[ת]?\s+ללמוד|בעתיד|מתכננ|הייתי רוצה|אולי א|המנהל שלי|עמית שלי|מישהו אחר|צפיתי|ראיתי אנשים|דוגמה ל|never|no experience|want to|planning to)/i.test(s)||/חופשה משפחתית|ארוחת ערב|קראתי על|רק קראתי|רק צפיתי/.test(s);
const out=[];for(const m of M){let best=null;for(let i=0;i<chunks.length;i++){for(let size=1;size<=2;size++){if(i+size>chunks.length)continue;const group=chunks.slice(i,i+size);if(guard&&group.some(blocked))continue;const start=raw.indexOf(group[0]);let end=start+group[0].length;if(size===2){let p=raw.indexOf(group[1],end);if(p<0||p-end>8)continue;end=p+group[1].length;}const span=raw.slice(start,end);const v=span.toLowerCase();const terms=E[m.id];const act=terms.act.find(x=>v.includes(x)),obj=terms.obj.find(x=>v.includes(x)),rel=terms.rel.find(x=>v.includes(x));if(!act||!obj||!rel)continue;
// First-person/habit cue required. Avoid generic topic matches and claimed third-party work.
const agency=/(?:תי\b|תי[ ,.]|הייתי|ממני|מחבר|מחברת|מסמן|מסמנת|(?:^|\s)אני\s)/u.test(v)||/(?:אספתי|רכזתי|ריכזתי|כתבתי|הפכתי|הכנתי|בניתי|יצרתי|הסברתי|השוויתי|איחדתי|ביטלתי|צמצמתי|קבעתי|תיאמתי|לקחתי|הסרתי|פישטתי)/.test(v);
if(!agency)continue;
let score=size===1?5:4;if(!best||score>best.strength)best={span,term:[act,obj,rel].join(" / "),status:"mentioned",strength:score};}}
if(best)out.push({id:"struct_"+m.id,label:m.label,status:"mentioned",strength:best.strength,found:[best],mechanism:m.id});}return out;
};const graphRows=function graphRows(transfer=true){return M.flatMap(m=>{let make=(t,kind)=>["struct_"+m.id,m.tool,t[0],t[1],t[2],t[3],m.question,"בדקו עם אדם אחד שהבעיה קיימת, ואז הכינו דוגמה קטנה על מידע לא חסוי.",kind,m.reason];return transfer?[make(m.near,"direct"),make(m.target,"transfer")]:[make(m.near,"direct")];});};G.push(...M.map(m=>["struct_"+m.id,m.label,[]]));O.push(...graphRows(true));const LINKS={"home":"https://corsys.co.il/?utm_source=alumni_compass&utm_medium=referral&utm_campaign=launch","articles":"https://corsys.co.il/insights","linkedin":"https://www.linkedin.com/in/erez-tal-shir/","whatsapp":"https://wa.me/972524545963","pain":"https://corsys-pain-map.vercel.app/","contact":"https://corsys-first-contact.vercel.app/","read":"https://corsys-first-read.vercel.app/","proof":"https://proofminer-gamma.vercel.app/"},CHOICES={"knowledge":"ריכזתי ידע מכמה אנשים למדריך או תשובה שאחרים יכולים להשתמש בהם","decision":"השוויתי אפשרויות כדי לעזור למישהו לבחור","monitor":"חיברתי נתונים וזיהיתי חריגים","flow":"הסרתי שלבים מיותרים בתהליך","practice":"הפכתי מצבים מהעבודה לתרגול","coordination":"תיאמתי בין אנשים והבהרתי מי אחראי על מה","explain":"הפכתי נושא מסובך להסבר ברור"},names={"proof":["לגלות עוד ראיות לניסיון שלי","ProofMiner מסייע לארגן ניסיון מקצועי והוכחות. כלי נפרד, אופציונלי."],"pain":["להבין מה מעסיק את הקהל שלי","מפת כאב עם דוגמאות ומקורות פומביים בתחומים שכבר מופו."],"contact":["למצוא למי לפנות קודם","בחרו אדם שמכיר אתכם וקבלו טיוטת פנייה מתאימה."],"read":["לבדוק אם מבינים מה אני מציע","כרטיס לבדיקה של פתיח דף שירות עם קורא אמיתי. מתאים לאחר שיש לכם הצעה כתובה."]};const nextTools=function nextTools(stage,answer){if(stage==="input")return ["proof"];if(stage==="results")return ["pain","contact"];if(stage==="detail")return answer===2?["read","contact"]:["pain","contact","read"];return [];};const related=function related(stage,parent=p){const ids=nextTools(stage,answer);let section=el("section","",parent,"related section");el("h3",stage==="input"?"קשה להיזכר במה שעשיתם?":"רוצים להתקדם בעצמכם?",section);for(const id of ids){let item=el("div","",section,"related-item");link(names[id][0]+"",LINKS[id],item);el("p",names[id][1],item,"small");}el("p","כלי המשך נפתחים בנפרד. המידע שהזנתם כאן אינו מועבר אליהם.",section,"small");};const contactBlock=function contactBlock(stage,parent=p){let c=el("section","",parent,"contact-path section");let titles={results:"לא בטוחים איזה כיוון לבחור?",detail:"רוצים להפוך את הכיוון להצעה שאפשר לשלוח ללקוח?"};let copy={results:"בשיחה עם ארז תוכלו לבדוק איזה כיוון מתאים לניסיון שלכם ומה כדאי לברר לפני שמשקיעים בבנייה.",detail:"בשיחה עם ארז אפשר לבדוק מה יהיה כלול בשירות, איך לקבוע מחיר ולמי לפנות ראשון."};let msg=stage==="results"?"היי ארז, השתמשתי בכלי ורוצה לבדוק איזה כיוון עסקי מתאים לי.":"היי ארז, השתמשתי בכלי ורוצה לבדוק איך להפוך כיוון עסקי להצעת שירות.";el("h3",titles[stage],c);el("p",copy[stage],c);let row=el("div","",c,"row");let a=link(stage==="results"?"לבדוק כיוון עם ארז":"לדבר עם ארז על ההצעה",LINKS.whatsapp+"?text="+encodeURIComponent(msg),row);a.className="contact-button";link("להכיר את דרך העבודה באתר",LINKS.home,row);link("LinkedIn",LINKS.linkedin,row);};const recognition=function recognition(parent=p){if(hits.some(h=>h.id.startsWith("struct_")))return;let box=el("section","",parent,"section");el("h3","האם עשיתם משהו דומה בעבר?",box);el("p","אם ביצעתם משהו דומה בעבר, אפשר לסמן אותו ולקבל כיוונים נוספים. אין צורך לבחור אם שום דבר לא מתאים.",box,"small");let r=el("div","",box,"recognition-grid");for(const m of M){let id="struct_"+m.id;chip(CHOICES[m.id],id,s,r);}el("p","בחירה כאן היא תיאור עצמי. היא אינה הוכחה שהיכולת אומתה.",box,"small");};const MARKET={"knowledge":["בקשת עבודה: הדרכת שירות, תיעוד תהליכים ומאגר ידע מבוסס AI","https://www.upwork.com/freelance-jobs/apply/Customer-Service-Training-Shopify-SOP-Knowledge-Base-Specialist_~022099273355287608685/","בקשה מתועדת לחילוץ ידע לא מתועד, כתיבת נהלים והדרכה. דורשת גם ניסיון ספציפי במערכות שירות."],"decision":["דוח Upwork על מיומנויות מבוקשות, 2025","https://www.upwork.com/press/releases/upwork-unveils-2025s-most-in-demand-skills","מחקר שוק וניתוח עסקי מופיעים בקטגוריות ביקוש. זו ראיה רחבה בלבד, לא הזמנה לדוח בחירת תוכנה."],"monitor":["בקשות עבודה בתחום דשבורדים","https://www.upwork.com/freelance-jobs/dashboard/","דוגמאות כוללות דוחות מתעדכנים ובקרת נתונים. נדרש לבדוק התאמה לנתוני הקונה ולהרשאותיו."],"flow":["בקשות עבודה באוטומציה","https://www.upwork.com/freelance-jobs/automation/","קיימות בקשות לפישוט תהליכי עבודה וחיבור כלים. חלקן מחייבות מומחיות טכנית מתקדמת."],"practice":["בקשת עבודה: עריכה ועיצוב חומרי הדרכה","https://www.upwork.com/freelance-jobs/apply/Training-Materials-Editor-and-Designer-100-Page-Participant-Guide-and-PowerPoint-Slides_~022125937245691589805/","מופיעה דרישה לחומרי הדרכה מקצועיים; אין כאן אימות ביקוש לסימולטור הספציפי."],"coordination":["דוח Upwork על מיומנויות מבוקשות, 2025","https://www.upwork.com/press/releases/upwork-unveils-2025s-most-in-demand-skills","ניהול פרויקטים עסקיים מופיע בדוח. יש לבדוק צורך בפיילוט מסוים מול קונה."],"explain":["בקשות עבודה בכתיבה טכנית","https://www.upwork.com/freelance-jobs/technical-writing/","קיים שוק לתיעוד והסברים טכניים. אין בכך אישור שהמומחיות מתאימה לכל מוצר."],"train":["בקשות עבודה בעיצוב הדרכה","https://www.upwork.com/freelance-jobs/instructional-design/","דוגמאות כוללות הפקת חומרי הדרכה באמצעות AI."],"process":["בקשות עבודה באוטומציה","https://www.upwork.com/freelance-jobs/automation/","בקשות לשיפור זרימות עבודה; יש לבדוק יכולת אספקה."],"data":["בקשות עבודה בתחום דשבורדים","https://www.upwork.com/freelance-jobs/dashboard/","דוגמאות לדוחות ובקרת נתונים."],"write":["בקשות עבודה בכתיבה טכנית","https://www.upwork.com/freelance-jobs/technical-writing/","דוגמאות לביקוש לתיעוד, לא לכל סוג כתיבה."],"research":["דוח Upwork, 2025","https://www.upwork.com/press/releases/upwork-unveils-2025s-most-in-demand-skills","מחקר שוק מופיע בין המיומנויות המבוקשות."],"tech":["דוח Upwork, 2026","https://www.upwork.com/research/in-demand-skills-2026","בדוח מופיעה צמיחה בביקוש לשילוב AI, לא הוכחת ביקוש לכלי שלכם."],"visual":["דוח Upwork, 2026","https://www.upwork.com/research/in-demand-skills-2026","בדוח מופיעה צמיחה בביקוש ליצירה חזותית עם AI."],"service":["בקשת עבודה: הדרכה ותיעוד שירות","https://www.upwork.com/freelance-jobs/apply/Customer-Service-Training-Shopify-SOP-Knowledge-Base-Specialist_~022099273355287608685/","בקשה ספציפית בתחום שיפור שירות ותיעוד."],"sales":["דוח Upwork, 2026","https://www.upwork.com/research/in-demand-skills-2026","קטגוריית מכירות ושיווק כוללת מיומנויות מבוקשות, אך לא אומדן לשירות מסוים."]};const marketEvidence=function marketEvidence(o,parent){let m=MARKET[o[0].replace(/^struct_/,"")];const box=el("section","",parent,"section evidence");el("p","מה אפשר לבדוק בשוק",box,"kicker");if(m){el("p",m[2],box);link(m[0],m[1],box);el("p","קישור שנאסף בגרסה קודמת. יש לבדוק את המקור; הבקשה עשויה להיסגר. אין בכך הוכחת ביקוש בישראל, מחיר או התאמה אישית.",box,"small")}else{el("p","אין לנו כרגע ראיה ממוקדת לשירות הזה.",box);link("סקר שימוש עסקי ב-AI בישראל","https://www.sba.org.il/hb/PolicyAndInformation/Researches/Pages/sr90.aspx",box)}};const offerDraft=function offerDraft(o){return "אני בוחן/ת שירות עבור "+o[3]+": "+o[5]+". המטרה היא לבדוק אם אפשר לתת מענה לבעיה הזו: "+o[4]+". לפני הצעת מחיר או התחייבות, נבדוק מקרה אחד אמיתי."};const planFor=function planFor(o,answer,capable){if(answer===2)return capable?"בקשו דוגמה אחת מהקונה, הגדירו תוצר קטן ותנאי קבלה, ורק אז בדקו מחיר לפיילוט.":"בררו מה ביקשו מכם ובדקו תוצר קטן על נתונים לא חסויים לפני התחייבות.";if(answer===1)return "בחרו אדם שמכיר את הבעיה. שאלו מתי זה קרה לאחרונה ומה הוא עושה כיום. רק אם יש צורך ממשי, בדקו תוצר קטן.";return "מצאו אדם אחד שמכיר את הבעיה ובקשו ממנו לתאר מקרה אמיתי. אל תבנו מוצר מלא לפני שיחה כזו.";};const caseData={before:"",action:"",after:"",buyer:"",own:""};const routing=function routing(hits,s,rejected){return rejected?"rejected":!s.length?"no_match":!hits.some(h=>h.id.startsWith("struct_")&&s.includes(h.id)&&h.status==="mentioned")?"weak_structure":"candidate";};const caseDraft=function caseDraft(data){
 const clean=k=>String(data[k]??"").trim().slice(0,1500);
 const before=clean("before"),action=clean("action"),after=clean("after"),buyer=clean("buyer"),own=clean("own");
 return {complete:!!(before&&action&&after),before,action,after,buyer,own,
 question:buyer?"מתי בפעם האחרונה נתקלתם במצב דומה? איך טיפלתם בו ומה עדיין לא עובד?":"מי שאתם מכירים נתקל כיום במצב דומה? התחילו מאדם אחד שיכול לתאר מקרה אמיתי.",
 test:"לפני בנייה או הצעת מחיר, בדקו שהמצב קיים אצל אדם נוסף. בררו מה הוא כבר עושה ומה עולה לו הפער. רק אם יש צורך, בדקו תוצר קטן שאפשר לספק."};
};const caseExport=function caseExport(d){
 return ["מפת הזדמנות מתוך הניסיון שלי","לפני: "+d.before,"מה עשיתי: "+d.action,"מה השתנה: "+d.after,d.buyer?"קהל אפשרי: "+d.buyer:"קהל: טרם נבחר",d.own?"הכיוון במילים שלי: "+d.own:"הצעת השירות: טרם גובשה","שאלה לבדיקה: "+d.question,"צעד הבא: "+d.test,"ניסיון מדווח והשערת העברה; ביקוש, יכולת אספקה ומחיר אינם מאומתים."].join("\n\n");
};const guidedCase=function guidedCase(){
 intro.hidden=true;p.classList.add("results");p.replaceChildren();
 el("p","מהניסיון שלכם לכיוון עסקי",p,"kicker");
 el("h2","חשבו על משימה אחת שביצעתם בעבודה");clarityLens("case");
 el("p","בחרו מקרה מסוים, גם אם לא היה מוצלח או נראה לכם שגרתי. אפשר לבחור מקרה שלא קשור ל-AI.");
 let box=el("section","",p,"case-form section");
 let defs=[["before","מה היה המצב לפני?","למשל: לקוחות התקשו לבחור בין האפשרויות."],["action","מה עשיתם בעצמכם בפועל?","מה עשיתם או החלטתם באותו מקרה? הפרידו בין הפעולה שלכם לפעולות של אחרים."],["after","מה קרה אחר כך?","אפשר לציין מה השתנה, מה לא השתנה או שאינכם יודעים."]];
 let submit;const caseFields=[];
 for(const [key,title,ph] of defs){
  let step=el("div",undefined,box,"case-input-step");step.dataset.key=key;
  let label=el("label",title,step);label.htmlFor="case-"+key;
  let status=el("span","",step,"case-input-state");
  let t=el("textarea",undefined,step);t.id="case-"+key;t.placeholder=ph;t.maxLength=1500;t.value=caseData[key];
  caseFields.push({key,step,status});
  t.onfocus=()=>refreshCaseSteps(key);
  t.oninput=()=>{caseData[key]=t.value;submit.disabled=!caseDraft(caseData).complete;refreshCaseSteps(key)};
 }
 function refreshCaseSteps(focused=""){
  const missing=defs.find(([key])=>!caseData[key].trim())?.[0]||"";
  for(const {key,step,status} of caseFields){
   const filled=!!caseData[key].trim();step.dataset.filled=String(filled);step.dataset.focused=String(key===(focused||missing));
   status.textContent=filled?"תואר":key===missing?"כדאי להתחיל כאן":"טרם תואר";
  }
 }
 refreshCaseSteps();
 submit=button("לראות את מבנה הניסיון שלי",()=>{captureDiscoveryBaseline();show(caseResult)},box,"primary");submit.disabled=!caseDraft(caseData).complete;
 if(input.trim()){const original=el("details",undefined,box,"case-original");el("summary","התיאור המקורי שלכם (אפשר להיעזר בו)",original);el("p",input,original,"quote");}
 el("p","שלושת השדות נשארים במכשיר שלכם. התוצאה מתבססת על מה שתכתבו, ללא טענה שהמערכת אימתה אותו.",box,"small");
 button("לחזור לכיוונים שהמערכת הציעה",()=>show(results),p,"secondary");renderFieldReport(p,"offer",{fieldStatus:""});
};const caseResult=function caseResult(){
 let d=caseDraft(caseData);
 if(!d.complete){show(guidedCase);return;}
 intro.hidden=true;p.classList.add("results");p.replaceChildren();
 el("p","הניסיון שלכם, במילים שלכם",p,"kicker");el("h2","כך נראה השינוי שתיארתם");clarityLens("caseResult");
 let steps=el("section","",p,"case-steps");fact("לפני",d.before,steps);fact("מה עשיתם",d.action,steps);fact("מה השתנה לפי התיאור שלכם",d.after,steps);
 let next=el("section","",p,"next");el("h3","איפה עוד שינוי כזה יכול להיות שימושי?",next);
 el("p","נסו לחשוב על אדם או עסק שנתקל במצב דומה היום. אין צורך להחליף מקצוע; אפשר לבדוק קודם את אותו סוג בעיה בהקשר חדש.",next);
 let label=el("label","למי הייתם רוצים לבדוק את זה? (לא חובה)",next);label.htmlFor="case-buyer";let b=el("input",undefined,next);b.id="case-buyer";b.type="text";b.maxLength=1500;b.value=caseData.buyer;b.placeholder="אדם, עסק או מצב שאתם מכירים";b.oninput=()=>{caseData.buyer=b.value;q.textContent=caseDraft(caseData).question};
 let q=el("p",d.question,next,"quote");
 el("h3","איך הייתם מתארים את מה שאפשר להציע?",next);let lab=el("label","הצעה ראשונית במילים שלכם (לא חובה)",next);lab.htmlFor="case-own";let t=el("textarea",undefined,next);t.id="case-own";t.maxLength=1500;t.value=caseData.own;t.placeholder="אני יכול/ה לעזור ל... במצב של... באמצעות...";t.oninput=()=>caseData.own=t.value;
 el("p",d.test,next);
 el("p","זהו מבנה של ניסיון מדווח, לא הוכחה לבידול או לביקוש. עדיין לא ידוע האם אדם אחר ישלם על המענה, או האם AI יוכל לשפר אותו.",p,"small");
 let row=el("div","",p,"row");button("לגבש הצעה מהניסיון הזה",()=>show(openFromCase),row,"primary");button("לשמור את מפת ההזדמנות",()=>{let u=URL.createObjectURL(new Blob([caseExport(caseDraft(caseData))],{type:"text/plain;charset=utf-8"}));let a=document.createElement("a");a.href=u;a.download="מפת-הזדמנות-שלי.txt";a.click();setTimeout(()=>URL.revokeObjectURL(u),500)},row,"primary");button("לתקן את התיאור",()=>show(guidedCase),row,"secondary");button("לחזור לכיוונים נוספים",()=>show(results),row,"secondary");contactBlock("detail");related("detail");
};const caseNudge=function caseNudge(){
 const route=routing(hits,s,skip.length>0);
 const box=el("section","",p,"case-nudge section");
 el("h3",route==="candidate"?"יש לכם מקרה שמדייק את הכיוונים?":route==="rejected"?"הכיוונים לא התאימו?":"יכול להיות שיש בניסיון שלכם משהו שעוד לא זיהינו",box);
 el("p","במקום לבחור מתוך רשימה, אפשר לתאר מה השתנה בזכות העבודה שלכם. שלושה משפטים יספיקו כדי ליצור מפת ניסיון שאפשר לקחת לבדיקת לקוח.",box);
 button("לבנות כיוון מתוך מקרה אמיתי",()=>show(guidedCase),box,route==="candidate"?"secondary":"primary");
};const FAMILIES=[{"id":"choose","label":"לעזור לאנשים לבחור בין אפשרויות","output":"דף בירור צרכים ואילוצים ושתי חלופות מנומקות","cue":"בחיר|לבחור|להחליט|תקציב|חלופות|התאמ|אילוצים"},{"id":"prepare","label":"להכין אנשים לפעולה ולמנוע חוסרים","output":"ערכת הכנה קצרה: שאלות, רשימת בדיקה והנחיות מאושרות","cue":"להביא|מסמכים|מוכנ|הכנה|חסר|תור|קליט"},{"id":"knowledge","label":"להפוך ידע מפוזר למשהו שאפשר להשתמש בו","output":"מדריך קצר עם תשובות מאושרות ודוגמה אחת","cue":"ידע|מדריך|תשובות|וותיק|שאלות חוזרות|תיעוד"},{"id":"balance","label":"להתאים כמויות לצורך ולצמצם בזבוז","output":"טבלת תכנון כמויות לפי ביקוש, אילוצים ועודפים","cue":"כמויות|עודפ|בזבוז|מלאי|שאריות|לזרוק|הזמנות"},{"id":"monitor","label":"לזהות טעויות ופערים","output":"דוח בדיקה עם כללי חריגה וחישובים שאומתו ידנית","cue":"חריג|פער|טעות|לא הסתדר|בדיקת נתונים|הצלבה"},{"id":"practice","label":"לעזור לאנשים לתרגל ולהשתפר","output":"שלושה תרחישי תרגול עם משוב אנושי","cue":"תרגול|תרגילים|סימולציה|משחק תפקידים|תרחיש"},{"id":"explain","label":"להפוך משהו מורכב למובן","output":"דף הסבר עם המחשה ובדיקת הבנה","cue":"הסבר|המחשה|שרטוט|דוגמאות|מורכב|הבינו|תמונות"},{"id":"flow","label":"לצמצם המתנה ושלבים ידניים","output":"מפת תהליך ובדיקת שיפור אחד על נתוני דמה","cue":"אישורים|שלבים|העתקה|עיכוב|המתנה|ידני"},{"id":"coordinate","label":"להבהיר אחריות ולתאם בין גורמים","output":"לוח אחריות ותלויות למשימה אחת","cue":"תיאמ|אחריות|אחראי|ספקים|לוחות זמנים|תלויות"},{"id":"other","label":"שינוי אחר שתיארתי","output":"בדיקת מקרה אחד עם המלצה מעשית וסיכום","cue":""}];let J=null;const caseCandidates=function caseCandidates(d){
 const t=[d.before,d.action,d.after].join(" ");
 return FAMILIES.filter(x=>x.id!=="other").map((x,i)=>({x,i,score:(t.match(new RegExp(x.cue,"g"))||[]).length})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.x);
};const journeyState=function journeyState(seed){
 return {origin:seed.origin||"graph",benefit:"",serviceForm:"",scopeConfirmed:false,title:seed.title||"",source:seed.source||"",before:seed.before||"",action:seed.action||"",after:seed.after||"",buyer:seed.buyer||"",pain:seed.pain||"",deliverable:seed.deliverable||"",family:seed.family||"",market:seed.market||null,ai:seed.ai||"",confirmed:false,purpose:seed.purpose||"",judgmentQuestion:"",judgmentAnswer:"",supportMode:null,supportEvidence:"",ownDiscovery:"",discoveryStatus:"",discoveryLimit:"",beforeDiscovery:seed.origin==="existing"||typeof kind==="undefined"||kind==="example"||typeof discoveryBaseline==="undefined"?"":(discoveryBaseline??""),transferBoundary:seed.transferBoundary||"",demand:null,ability:null,access:null,aiUse:seed.aiUse||"",fieldStatus:"",price:"",priceMode:"",outreach:null,valueMetric:seed.valueMetric||"",valueLoss:seed.valueLoss||"",combination:seed.combination||"",lossOwner:"",alternative:"",valueEvidence:"",alternativeA:"",alternativeB:"",mechanism:seed.mechanism||"",firstTest:seed.firstTest||"",testSignal:seed.testSignal||"",marketContext:seed.marketContext||null,helpFocus:seed.helpFocus||"none",painMap:seed.painMap||null};
};const nextGap=function nextGap(j){
 if(!j.confirmed||!j.pain.trim()||!j.deliverable.trim())return "offer";
 if(!j.supportMode)return "support";
 if(j.supportMode==="practice")return "ready";
 if(!j.buyer.trim())return "buyer";
 // Ask only what changes the next intervention. Unknown values remain unknown.
 if(!buyerSpecified(j))return "ready";
 if(j.access===null)return "access";
 if(j.access!=="direct")return "ready";
 if(j.priorAction&&priorActionPlan(j))return "ready";
 if(j.demand===null)return "demand";
 if(["asked","paid"].includes(j.demand)&&j.ability===null)return "ability";
 return "ready";
};// A source is a self-report, not an independently verified accomplishment. A selected label alone is not an episode.
function supportBasis(j){return String(j.supportEvidence||"").trim()||(!j.uxNeedsEvidenceReview&&(j.origin==="value"||j.origin==="case")?String(j.action||j.source||"").trim():"");}
function supportPlan(j){
 const evidence=supportBasis(j);
 return {basis:evidence,claim:j.supportMode==="grounded"&&evidence?"אפשר לתאר את הניסיון שדיווחתם ולבדוק אם הוא רלוונטי ללקוח.":j.supportMode==="practice"?"עדיין לא נציע תוצר בתשלום.":"אפשר לברר צורך בלי להציג ניסיון או יכולת שלא הוכחו.",limit:"לא מבטיחים תוצאה, ביקוש או תוצר שלא נוסה.",test:"בחרו חלק קטן מתוך התוצר: "+(j.deliverable||"תוצר אחד")+". הכינו דוגמה על מידע מדומה או לא חסוי, ובדקו אם היא עובדת לפי תנאי קבלה שתבחרו."};
}
const PURPOSE_OPTIONS={offer:"לנסח שירות ברור",buyer:"להגיע ללקוח אפשרי",practice:"לבדוק מה אני מסוגל/ת לספק"};
const PURPOSE_HINTS={offer:"אפשר לשמור טיוטת שירות ולעצור, גם בלי לבחור קונה או להכין פנייה.",buyer:"נגדיר רק תוצר ומצב, ואז נבדוק איך להגיע לאדם מתאים. לא נניח שיש ביקוש.",practice:"נגדיר תוצר קטן ונוכל לבחור בדיקת יכולת לפני כל פנייה."};
function judgmentQuestion(id){
 const questions={choose:"במקרה שתיארתם, מה גרם לכם לבחור אפשרות אחת ולא אחרת?",balance:"במקרה הזה, לפי מה ידעתם שהכמות מתאימה לצורך ולא גדולה או קטנה מדי?",prepare:"מה בדקתם לפני הפעולה כדי לדעת שהכול מוכן?",monitor:"איך הבחנתם בין פער שדורש טיפול לפער שאינו דורש טיפול, אם בכלל?",knowledge:"איך בדקתם, אם בכלל, שהמדריך או המידע באמת מספיקים למי שצריך להשתמש בהם?",practice:"איך ידעתם, אם בכלל, שהתרגול משפר את הביצוע?",explain:"איך ידעתם, אם בכלל, שהאדם הבין את ההסבר ולא רק אמר שהבין?",coordinate:"איך ידעתם, אם בכלל, שהעברת האחריות בין האנשים הושלמה?"};
 return questions[String(id||"")]||"מה ידעתם לזהות באותו מקרה שעזר לכם להחליט מה לעשות, אם בכלל?";
}
function judgmentLines(j){
 const answer=String(j.judgmentAnswer||"").trim().slice(0,500);
 return answer?["שאלת שיפוט מקצועי: "+j.judgmentQuestion,"תשובה במילים שלכם (דיווח עצמי, לא אימות): "+answer,"בדקו אם אותה הבחנה רלוונטית לתוצר ולקונה החדשים; אין להסיק ממנה ביקוש או יכולת אספקה."]:[];
}
function saveLocalText(text,name,type="text/plain;charset=utf-8"){
 const u=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),500);
}
const DISCOVERY_STATUSES={new:"כיוון שלא שקלתי קודם",revised:"כיוון מוכר שקיבל משמעות אחרת",known:"כיוון שכבר הכרתי",none:"לא זיהיתי כיוון שמתאים לי"};
function discoveryReflection(j){
 const status=Object.hasOwn(DISCOVERY_STATUSES,j.discoveryStatus)?j.discoveryStatus:"";
 const own=String(j.ownDiscovery||"").trim().slice(0,500),limit=String(j.discoveryLimit||"").trim().slice(0,500),before=String(j.beforeDiscovery||"").trim().slice(0,500);
 if(!status&&!own&&!limit)return [];
 return ["התבוננות עצמית, לא מדד מאומת",before?"מה שקלתי לפני ההצעות: "+before:"אין תיאור מוקדם להשוואה",status?"איך המשתמש מתאר את הכיוון: "+DISCOVERY_STATUSES[status]:"",own?"במילים שלי: "+own:"",limit?"גבול או תנאי לבדיקה: "+limit:""].filter(Boolean);
}
const UNSPECIFIED_BUYER="אנשים או עסקים שנתקלים במצב שתיארתי";
function buyerSpecified(j){return !!j.buyer.trim()&&j.buyer!==UNSPECIFIED_BUYER}
function invalidateOfferContext(j){
 resetDecision(j);j.uxTrace=null;j.uxToolFindings=null;
 for(const key of ["title","ai","aiUse","supportEvidence","judgmentQuestion","judgmentAnswer","ownDiscovery","discoveryStatus","discoveryLimit","transferBoundary","fieldStatus","valueMetric","valueLoss","combination","mechanism","firstTest","testSignal","lossOwner","alternative","valueEvidence","alternativeA","alternativeB","price","remapSource"])j[key]="";
 for(const key of ["market","marketContext","painMap","supportMode","demand","ability","access","outreach"])j[key]=null;
 j.helpFocus="none";j.priorAction=null;
}
const commercialReady=function commercialReady(j){return j.confirmed&&j.supportMode==="grounded"&&!!supportBasis(j)&&buyerSpecified(j)&&!!j.pain.trim()&&!!j.deliverable.trim()&&["asked","paid"].includes(j.demand)&&j.ability==="tested"&&j.access==="direct";};
// A conversation or reply alone does not define the scope.
const priceStepOpen=j=>{
 if(!commercialReady(j)||j.scopeConfirmed!==true)return false;
 if(!j.priorAction)return true;
 const response=priorActionPlan(j)?.response;
 return response==="received"||response==="meeting"||(response==="price_said"&&!!j.price);
};
// The draft may open with one deed, in the exact words the person wrote and chose to rely on. Anything that is not a plain first-person deed, mentions payment, or corrects itself stays out.
const POINTS_BACK=/^(?:\S+\s+){1,3}(?:אותם|אותן|אותו|אותה|איתם|איתן|איתו|איתה|להם|להן|לה|לו|זה|זאת)(?![א-ת])/;
// "I built her a table" reads as a riddle to someone who never heard who "her" is, so the recipient word is dropped.
const withoutPointer=x=>x.replace(/^((?:אני\s+)?[א-ת]{2,}תי)\s+(?:להם|להן|לה|לו)\s+(?=\S+\s+\S)/,"$1 ");
const ownDeed=j=>{const s=j.supportMode==="grounded"?supportBasis(j):"";if(!s||/בעצם|מישהו אחר|לא אני|₪|ש"ח|שקל|מחיר|שיל(?:ם|מ)|תשלום/.test(s))return "";const first=withoutPointer(s.split(/[.!?\n]/)[0].trim()),told=first=>first.length>=12&&first.length<=160&&/^(?:אני\s+)?(?!(?:רציתי|חשבתי|תכננתי|ניסיתי|העברתי|הייתי|למדתי|קיוויתי|שקלתי|התחלתי|השתתפתי|ראיתי|צפיתי|שמעתי|קראתי|קיבלתי|נתקלתי|נכשלתי|התקשיתי)\s)[א-ת]{2,}תי\s/.test(first)||first.length>=12&&first.length<=160&&/^(?:אני\s+)?התחלתי\s+ל(?!למוד|הבין|חשוב|התעניין|קרוא|צפות|השתתף|עבוד|חפש|הכיר|רצות)[א-ת]{3,}\s/.test(first);
 // The deed can follow the situation that led to it ("X happened, so I built Y"). Only the person's own words are used, and not a run that opens by pointing back ("I asked for them").
 if(told(first))return POINTS_BACK.test(first)?"":first;const later=withoutPointer((first.match(/(?:^(?:בסוף|לבסוף|ואז)\s+|,\s*(?:אז|לכן|ולכן|ואז)\s+|^ו(?=אני\s))(.+)$/)||[])[1]||"");return told(later)&&!POINTS_BACK.test(later)?later:"";};
const noStop=x=>String(x||"").trim().replace(/[.\s]+$/,"");
// The need is written in the words the buyer would use, so it often speaks as the buyer ("I only reach the enquiries at night"). Inside a message the person sends, that reads as the sender's own problem. There it is quoted, and the sentence says who would say it.
const buyerSpeaks=x=>/(?:^|[^א-ת])[ושכה]?(?:אני|אנחנו|לי|לנו|שלי|שלנו|אצלי|אצלנו|אותי|אותנו|אליי|אלינו|ממני|מאיתנו)(?![א-ת])/.test(String(x||""));
const helpWith=x=>buyerSpeaks(x)?"לעזור למי שאומר: \""+noStop(x)+"\"":"לעזור במצב הזה: "+noStop(x);
// What to say in the talk itself. The price is said only after the person described a real case; until one is written the place stays open.
const callScript=j=>{
 const r=j.priorAction?priorActionPlan(j)?.response:"";
 if(!j.confirmed||j.supportMode==="practice"||!buyerSpecified(j)||!["direct","intro"].includes(j.access)||j.priorAction&&priorActionPlan(j)&&!["received","meeting"].includes(r))return null;
 const price=priceStepOpen(j)?noStop(j.price):"";
 return {ask:"איך אתם מתמודדים עם זה היום ומה הייתם רוצים לשפר?",say:price?"אפשר להתחיל בקטן: "+noStop(j.deliverable)+". המחיר הוא "+price+". מתאים לך?":"מה צריך להיות מוכן, עבור כמה אנשים ועד מתי? מי מאשר את העבודה?",open:!price};
};
const callText=c=>c.ask+"\n"+c.say;
const journeyOutput=function journeyOutput(j){
 let ready=commercialReady(j);
 const offer="טיוטת שירות לבדיקה: "+noStop(j.deliverable)+" עבור "+(j.buyer||"קהל שטרם נבחר")+". המצב שנרצה לשפר"+(buyerSpeaks(j.pain)?", במילים של הקונה: \""+noStop(j.pain)+"\"":": "+noStop(j.pain))+".";
 const review=j.priorAction?priorActionPlan(j):null;
 if(review)return {offer,next:review.next,mode:"review",msg:"",ready:false,review};
 let next,mode,msg;const deed=ownDeed(j),hello="היי, "+(deed?deed+". ":"");
 if(j.supportMode==="practice"){mode="practice";next=supportPlan(j).test;msg="";}
 else if(!buyerSpecified(j)){mode="locate";next="בחרו אדם אחד שכבר נעזר בכם בעבר. בדקו מי עוד נמצא היום במצב דומה, לפני שמנסחים פנייה לקהל.";msg="";}
 else if(j.access==="none"){mode="locate";next="בחרו אדם אחד שמכיר את הקהל, ובקשו היכרות. אין צורך לבנות מוצר כדי להתחיל.";msg=hello+"אני רוצה "+helpWith(j.pain)+". עולה לך מישהו שמכיר מקרוב אנשים כאלה, למשל "+noStop(j.buyer)+"? אם כן, אפשר לשאול אותו קודם אם מתאים לו שנכיר.";}
 else if(j.access==="intro"){mode="intro";next="שלחו את ההודעה שלמטה למי שיכול לחבר ביניכם. קודם הוא שואל את האדם המתאים אם נוח לו להכיר, ורק אחר כך אתם פונים.";msg=hello+"אני רוצה "+helpWith(j.pain)+". עולה לך מישהו שזה קורה אצלו, למשל "+noStop(j.buyer)+"? אם כן, אפשר לשאול אותו קודם אם מתאים לו שנכיר.";}
 else if(ready){mode="pilot";const price=priceStepOpen(j)?noStop(j.price):"";next="סכמו עם הלקוח מה יקבל, באיזו כמות ועד מתי. בררו מי מאשר את העבודה.";const own=deed?deed+". ":"";msg="היי, רציתי לחזור למה שדיברנו עליו"+(buyerSpeaks(j.pain)?". "+own+"זה עדיין קורה אצלך: \""+noStop(j.pain)+"\"? אם כן, אפשר":": "+noStop(j.pain)+". "+own+"אפשר")+" להתחיל בקטן: "+noStop(j.deliverable)+"."+(price?" המחיר: "+price+".":"")+" מתאים לדבר על מקרה אחד אצלך ולראות מה כלול?";}
 else {mode="discovery";next=j.ability==="tested"?"בררו תחילה מה קורה אצל הקונה בפועל ומה מחיר הבעיה, לפני הצעת מחיר.":"בחרו אדם אחד שאתם מכירים ושלחו לו את ההודעה שלמטה. אם הוא מספר על מקרה שקרה לו, יש על מה לדבר.";msg=hello+"אני רוצה להבין איך אפשר "+helpWith(j.pain)+". זה קורה גם אצלך? אם כן, אשמח לשמוע מתי זה קרה לאחרונה ומה עושים עם זה היום. מתאים לדבר עשר דקות?";}
 if(j.outreach!==null&&buyerSpecified(j)&&mode!=="practice")msg=j.outreach;
 return {offer,next,mode,msg,ready};
};function fieldStage(g){
 return g==="offer"||g==="support"?1:g==="buyer"||g==="demand"||g==="ability"||g==="access"?2:3;
}
function fieldChoices(g,j){
 const blocked={id:"blocked",label:"עדיין תקוע/ה בשלב הזה"};
 if(g!=="ready")return [blocked];
 if(j.supportMode==="practice")return [blocked,{id:"practice_done",label:"בדקתי דוגמה קטנה בעצמי"}];
 if(!buyerSpecified(j)||j.access==="none")return [blocked,{id:"contact_found",label:"מצאתי אדם שיכול לעזור להגיע לקונה"}];
 if(j.access==="intro")return [blocked,{id:"contact_found",label:"מצאתי אדם שיכול לחבר אותי"},{id:"intro_sent",label:"שלחתי בקשת היכרות בפועל"}];
 return [blocked,{id:"contact_found",label:"בחרתי אדם מסוים לפנייה"},{id:"draft",label:"הכנתי טיוטה, עדיין לא שלחתי"},{id:"sent",label:"שלחתי פנייה בפועל"}];
}
function fieldReport(g,j,status,isExample=false){
 const choice=fieldChoices(g,j).find(x=>x.id===status);
 if(!choice||isExample)return "";
 const stage=status==="practice_done"?1:status==="blocked"?(j.supportMode==="practice"?1:fieldStage(g)):3;
 return "מצפן | דיווח עצמי: שלב "+stage+" | "+choice.label+" | טרם אומת תשלום.";
}
function renderFieldReport(parent,g,j){
 const d=el("details",undefined,parent,"field-report");
 d.open=g==="ready"&&kind==="example";
 el("summary",g==="ready"?"התנסות בקהילה: מה קרה בפועל?":"נתקעתם? אפשר לשתף איפה",d);
 if(kind==="example"){el("p","זו התנסות בדוגמה. כדי לדווח על פעולה שלכם, חזרו והזינו את הניסיון שלכם.",d,"small");return;}
 el("p","בחרו רק פעולה שביצעתם. אפשר להעתיק את הסטטוס לקהילה אם תרצו. הכלי אינו שולח את הדיווח, ואין צורך בשמות או בתוכן הפנייה.",d,"small");
 const choices=el("div",undefined,d,"field-options");
 const out=el("p","",d,"field-status");
 const copy=button("העתקת סטטוס לקהילה",async()=>{const t=fieldReport(g,j,j.fieldStatus,kind==="example");if(!t)return;try{await navigator.clipboard.writeText(t);note.textContent="הסטטוס הועתק. אפשר להדביק בקהילה."}catch{note.textContent="אפשר לסמן ולהעתיק את הסטטוס המוצג."}},d,"secondary");
 const note=el("p","",d,"small");note.setAttribute("aria-live","polite");
 const bs=[];
 function refresh(){const txt=fieldReport(g,j,j.fieldStatus,kind==="example");out.textContent=txt;copy.disabled=!txt;for(const [b,id] of bs)b.setAttribute("aria-pressed",String(j.fieldStatus===id));}
 for(const x of fieldChoices(g,j)){const b=button(x.label,()=>{j.fieldStatus=x.id;researchEvent("field",x.id);refresh()},choices,"secondary");bs.push([b,x.id]);}
 refresh();
}
function groupVisualMap(rows) {
  const schema=[
    ["הכיוון שלכם",["ניסיון מקצועי","כיוון ותוצר","קונה ומצב"]],
    ["מה ידוע ומה עדיין נבדק",["מקור על השוק","צורך בפועל","מה תוכלו לספק","הגעה לקונה","ערך כלכלי","מי סופג את ההפסד"]],
    ["מצב הפעולה",["הפעלה"]]
  ];
  if(!Array.isArray(rows)||rows.length!==10)return null;
  const byName=new Map(rows);
  if(byName.size!==rows.length||schema.flatMap(x=>x[1]).some(k=>typeof byName.get(k)!=="string"))return null;
  return schema.map(([title,keys])=>({title,rows:keys.map(k=>[k,byName.get(k)])}));
}
const knowledgeMap=function knowledgeMap(j){
 return [
 ["ניסיון מקצועי",j.source||j.action?"תיאור המשתמש קיים":"חסר תיאור ניסיון"],
 ["כיוון ותוצר",j.confirmed?"נבחר לבדיקה":"טרם נבחר"],
 ["קונה ומצב",buyerSpecified(j)&&j.pain?"הוגדרו כהשערה":"טרם הוגדר קהל ממוקד"],
 ["מקור על השוק",j.market?"קישור קשור שנאסף מראש; לבדוק מקור":"אין מקור ממוקד"],
 ["צורך בפועל",j.demand===null?"טרם נשאל":({unknown:"אין עדות",known:"בעיה מוכרת למשתמש",asked:"בקשת עזרה מדווחת",paid:"תשלום קודם מדווח"})[j.demand]],
 ["מה תוכלו לספק",j.ability===null?"טרם נשאלה":({learned:"למידה בלבד",untested:"טרם נוסה",tested:"תוצר דומה נוסה לפי המשתמש"})[j.ability]],
 ["הגעה לקונה",j.access===null?"טרם נבדקה":({direct:"אדם נגיש",intro:"קשר מתווך",none:"טרם זוהה אדם"})[j.access]],
 ["ערך כלכלי",j.valueEvidence?"מידע שסיפק המשתמש: "+j.valueEvidence:j.valueMetric?"מדד לבדיקה: "+j.valueMetric:"טרם כומת"],["מי סופג את ההפסד",j.lossOwner||"טרם ידוע"],["הפעלה",j.priorAction&&priorActionPlan(j)?"פנייה שבוצעה לפי דיווח; בודקים תגובה לפני פנייה נוספת":nextGap(j)==="ready"?(j.supportMode==="practice"?"נבחרה בדיקת יכולת; אין טיוטת פנייה":buyerSpecified(j)?"טיוטת פנייה מוכנה לבדיקה; לא נשלחה":"קהל חסר; טרם גובשה פנייה"):"טרם גובשה"]
 ];
};const exportJourney=function exportJourney(j){
 let o=journeyOutput(j);
 return ["מפת הזדמנות עסקית | COR-SYS",j.source?"ניסיון מדווח: "+j.source:"",j.before?"מצב קודם: "+j.before:"",j.action?"פעולה: "+j.action:"",j.after?"שינוי מדווח: "+j.after:"",o.offer,j.serviceForm?"שירות: "+j.serviceForm:"",j.benefit?"תועלת משוערת לבדיקה: "+j.benefit:"","בסיס לפנייה: "+supportPlan(j).claim,supportBasis(j)?"מקרה מדווח: "+supportBasis(j):"",supportPlan(j).limit,j.transferBoundary?"גבול ההעברה לבדיקה: "+j.transferBoundary:"",...discoveryReflection(j),j.ownCapability?"הבחנה מקצועית שנוסחה על ידכם (לא ראיה): "+j.ownCapability:"",j.remapSource?"מקור נוסף שנבחר לבדיקה (דיווח עצמי, לא ראיה להתאמה): "+j.remapSource:"",...judgmentLines(j),j.aiUse?"שימוש מוצע ב-AI לפי התיאור שלכם: "+j.aiUse:"",j.family?"שאלה להעברה למשימת AI: "+explainValue({id:j.family}).question:"",...knowledgeMap(j).map(x=>x.join(": ")),j.market?"מקור לבדיקה: "+j.market[1]:"",j.alternative?"חלופה קיימת לפי המשתמש: "+j.alternative:"",j.combination?"השערת חיבור: "+j.combination:"",j.alternativeA?"בדיקת הצטלבות ראשונה: "+j.alternativeA:"",j.alternativeB?"בדיקת הצטלבות שנייה: "+j.alternativeB:"",j.mechanism?"השערת מנגנון מהכיוון המקורי: "+j.mechanism:"",j.firstTest?"בדיקה מוצעת לכיוון המקורי (יש להתאים אם נערך): "+j.firstTest:"",j.testSignal?"אות להמשך לבדיקה, לא תוצאה שנמדדה: "+j.testSignal:"",j.marketContext?"הקשר ענפי (לא ביקוש): "+j.marketContext.label+"; "+j.marketContext.current+"% במרץ 2026; "+j.marketContext.scope+"; "+j.marketContext.url:"",j.painMap?"מפת כאב אפשרית: "+j.painMap.audience+"; "+j.painMap.limit+"; "+j.painMap.url:"",j.price&&priceStepOpen(j)?"מחיר ראשוני שהמשתמש בחר לבדוק: "+j.price:"",o.review?o.review.summary:"",o.review?o.review.boundary:"", "הצעד הבא: "+o.next,o.msg?"טיוטת פנייה: "+o.msg:o.review?"לא הוכנה פנייה נוספת במסגרת בירור התגובה.":o.mode==="practice"?"נבחרה בדיקת יכולת לפני פנייה.":"טרם נוסחה פנייה לקהל ממוקד.",callScript(j)?"לשיחה עצמה\n"+callText(callScript(j)):"","הצעת שירות ונכונות לשלם אינן מאומתות. הכלי לא שולח פניות.",...(j.fieldStatus&&typeof kind!=="undefined"?[fieldReport(nextGap(j),j,j.fieldStatus,kind==="example")]:[])].filter(Boolean).join("\n\n");
};// The guided case already asked for the offer in the user's own words. Keep it as their wording
// (shown and exported through the existing ownCapability field), and use its audience and problem
// only when the sentence follows the prompt pattern. The sentence never fills the deliverable.
const withOwn=function withOwn(j,d){const o=ownParts(d?.own);if(!o.statement)return j;j.ownCapability=o.statement;j.ownershipStatus="case_own";if(o.audience&&!String(d.buyer||"").trim())j.buyer=o.audience;if(o.problem)j.pain=o.problem;return j;};
const fromCase=function fromCase(d,f){
 return withOwn(journeyState({origin:"case",title:f.label,source:[d.before,d.action,d.after].filter(Boolean).join(" | "),before:d.before,action:d.action,after:d.after,buyer:d.buyer,pain:d.before,deliverable:f.output,family:f.id}),d);
};const openFromCase=function openFromCase(){
 let d=caseDraft(caseData);
 if(!d.complete){show(guidedCase);return}
 intro.hidden=true;p.classList.add("results");p.replaceChildren();
 el("p","מהניסיון להצעת שירות",p,"kicker");el("h2","איזה תוצר יכול להעביר את השינוי הזה ללקוח נוסף?");clarityLens("caseResult");
 let map=el("div","",p,"facts");fact("המצב שתיארתם",d.before,map);fact("מה כבר עשיתם",d.action,map);fact("השינוי לפי התיאור שלכם",d.after,map);
 el("p","אפשר לחבר את מה שעשיתם לתוצר שאדם נוסף עשוי להזדקק לו. נבדוק התאמה לפני התחייבות.");
 const uncertainOwner=ownershipConcern(d.action);
 let found=!uncertainOwner&&valueSection(d.action,d);
 // A lexical match is only a possible category. Never append unrelated templates
 // or imply that a fixed first choice is personalized when there is no match.
 let ordered=found||uncertainOwner?[]:caseCandidates(d);
 if(!found&&uncertainOwner){el("p","כדי להציע שירות, צריך להפריד בין מה שאתם עשיתם לבין מה שאדם אחר ביצע.");button("לתקן את הפעולה שעשיתי בעצמי",()=>show(guidedCase),p,"primary");}
 if(!found&&!uncertainOwner){
  if(!ordered.length)el("p","לא זיהינו תוצר מסוים שמתאים למקרה שלכם. במקום לנחש, אפשר להגדיר מה אדם במצב דומה צריך לקבל, ולהמשיך מהניסיון שכבר תיארתם.",p,"case-unmatched");
  else el("p","אלה דוגמאות לפי מילים שהופיעו במקרה, לא דירוג של הזדמנויות או הוכחת התאמה לקונה.",p,"small");
  button("להגדיר תוצר לפי המקרה שלי",()=>{J=fromCase(d,{id:"",label:"",output:""});show(journey)},p,ordered.length?"secondary":"primary");
 }
 for(const f of ordered){let c=el("section","",p,"journey-choice");el("strong",f.label,c);el("p",f.output,c,"small");button("לבדוק כיוון זה",()=>{J=fromCase(d,f);openDecision()},c,"secondary");}
 button("לתקן את המקרה שלי",()=>show(guidedCase),p,"secondary");contactBlock("results");
};const launchJourney=function launchJourney(i){
 const o=O[i];if(!o)return;
 let h=hits.find(x=>x.id===o[0]);let ev=h?.found.find(x=>x.status!=="unknown");
 J=journeyState({origin:"graph",title:o[2],source:ev?.span||"יכולת שהמשתמש סימן",buyer:o[3],pain:o[4],deliverable:o[5],market:MARKET[o[0].replace(/^struct_/,"")]||null,ai:A.find(x=>x[0]===o[1])?.[1]||""});
 show(journey);
};
// Back changes the active question only. Keep answers until a dependent input really changes.
const visits=new WeakMap();
function navigate(j,gap){
 const v=visits.get(j);
 if(!v)return;
 v.override=gap;
 show(journey);
}
function currentQuestion(j){
 if(uxPilot())return nextGap(j);
 if(!visits.has(j))visits.set(j,{trail:[],override:null});
 const v=visits.get(j),gap=v.override||nextGap(j);
 v.override=null;
 const previous=v.trail.indexOf(gap);
 if(previous>=0)v.trail.length=previous;
 v.trail.push(gap);
 return gap;
}
function journeyNavigation(j,g){
 const v=visits.get(j),previous=v.trail.at(-2);
 const nav=el("nav",undefined,p,"p0-nav");
 nav.setAttribute("aria-label","חזרה ועריכה");
 const source=()=>{
  if(fromDirection()){show(directionEntry);return;}
  if(j.origin==="case"||j.before){show(guidedCase);return;}
  const original=input;
  show(start);
  const resume=button("חזרה לטיוטה הקיימת",()=>navigate(j,"offer"),p,"text-action");
  p.querySelector("#input")?.addEventListener("input",e=>{resume.hidden=e.target.value!==original;});
  p.querySelector(".back-route")?.after(resume);
 };
 const back=()=>previous?navigate(j,previous):g!=="offer"?navigate(j,"offer"):
   fromDirection()?source():j.origin==="existing"?source():show(j.origin==="case"||j.before?openFromCase:results);
 button("חזרה",back,nav,"text-action p0-back");
 if(g!=="offer"&&previous!=="offer")button("לערוך את הכיוון",()=>navigate(j,"offer"),nav,"text-action");
 if(g!=="offer"||!fromDirection())button(fromDirection()?"עריכת התיאור":"עריכת הניסיון",source,nav,"text-action");
}
function clearTerms(j){
 j.price="";j.scopeConfirmed=false;j.outreach=null;j.fieldStatus="";j.priorAction=null;
}
function chooseAnswer(j,key,val,also={}){
 if(j[key]!==val||Object.entries(also).some(([k,v])=>j[k]!==v)){
  clearTerms(j);
  if(key==="access")j.demand=null;
  if(key!=="ability")j.ability=null;
 }
 j[key]=val;Object.assign(j,also);
}
const journey=function journey(){
 if(!J){show(results);return}
 intro.hidden=true;p.classList.add("results");p.replaceChildren();
 const g=currentQuestion(J);if(uxPilot())el("p",g==="ready"?"פעולה לבדיקה":"בירור ממוקד",p,"kicker");
 let stage={offer:uxPilot()&&J.origin==="existing"?"איזה כיוון כבר שקלתם?":fromDirection()?(J.origin==="existing"?"מה אתם מציעים, ולמי?":"בדקו שזה נשמע כמוכם"):!uxPilot()&&J.origin==="value"?"נסחו את זה במילים שלכם":"בדקו שהכיוון מתאים לכם",support:"מה תוכלו לספר ללקוח על מה שכבר עשיתם?",buyer:"למי אפשר להציע את זה?",demand:"מה ידוע לכם על הצורך?",ability:"מה כבר תוכלו לספק?",access:"למי אפשר לפנות?",ready:g==="ready"?({practice:"בדיקה קטנה לפני פנייה",review:"מה קרה בפנייה ששלחתם?",locate:"עכשיו מוצאים אדם אחד",intro:"עכשיו מבקשים היכרות אחת",pilot:"מה כלול בעבודה הראשונה?"})[journeyOutput(J).mode]||"עכשיו שולחים הודעה אחת":""};
 el("h2",stage[g]);
 clarityLens(g,J);if(!uxPilot())journeyNavigation(J,g);
 let summary=el("details","",p,"journey-summary clarity-secondary");el("summary",g==="offer"?"מקור הכיוון שאתם בודקים":"השירות שאתם בודקים",summary);el("strong",J.title||J.deliverable||"שירות שאתם מגדירים בעצמכם",summary);if(g!=="offer"){if(J.serviceForm)fact("שירות",J.serviceForm,summary);fact("תוצר",J.deliverable,summary);if(J.benefit)fact("תועלת משוערת לבדיקה",J.benefit,summary);if(J.buyer)fact("קהל אפשרי",J.buyer,summary);fact("במה זה עוזר",J.pain,summary);}
 if(J.source){let d=el("details",undefined,summary);el("summary","מה מקור הכיוון?",d);el("p",J.source,d,"quote");el("p","ניסיון מדווח או בחירה שלכם. לא אימות עצמאי.",d,"small");}
 let q=el("section","",p,"journey-question");p.insertBefore(q,summary);q.dataset.gap=g;
 if(g==="offer"&&fromDirection()&&direction.note)el("p",direction.note,q,"direction-note").setAttribute("role","status");
 if(J.ownCapability){fact("ההבחנה שניסחתם בתחילת הדרך",J.ownCapability,q);if(J.remapSource){const d=el("details",undefined,q);el("summary","מקור נוסף שנבחר לבדיקה",d);el("p",J.remapSource,d,"quote");el("p","דיווח עצמי, לא אימות של ההתאמה להצעה.",d,"small");}if(J.ownershipStatus==="reframed"&&g==="offer")el("p","הכיוון הקודם לא הועבר. הגדירו תוצר ומצב לבדיקה לפי ההבחנה החדשה; אין עדיין ראיה שהיא מתאימה לקונה.",q,"small");}
 if(g!=="ready"){let reason=el("details",undefined,q,"stage-reason stage-focus clarity-reason");el("summary","למה השאלה הזאת?",reason);el("p",stageReason(g,J),reason);}
 function field(k,label,max=500,host=q){let l=el("label",label,host);l.htmlFor="j-"+k;let t=el("textarea",undefined,host);t.id="j-"+k;t.maxLength=max;t.value=J[k];t.oninput=()=>{if(J[k]!==t.value&&k==="serviceForm"){J.price="";J.scopeConfirmed=false;J.outreach=null;}if(J[k]!==t.value&&["deliverable","buyer","pain"].includes(k)&&g!=="buyer"){const selfReport=uxPilot()&&J.origin==="existing"?evidenceField?.value:null;if(!uxPilot()&&k==="buyer"){resetBuyerContext(J);J.title="";}
 else {const evidence=J.supportEvidence;invalidateOfferContext(J);if(!uxPilot())J.supportEvidence=evidence;}
 J.scopeConfirmed=false;if(!uxPilot())J.aiUse=q.querySelector("#j-aiUse")?.value||"";if(uxPilot()){J.uxNeedsEvidenceReview=true;if(selfReport!==null&&selfReport!==undefined)J.supportEvidence=selfReport;}}if(k==="buyer"&&g==="buyer"&&J[k]!==t.value){resetBuyerContext(J);J.scopeConfirmed=false;}J[k]=t.value;if(g==="offer"){ok.disabled=offerIncomplete();if(offerFeedback)offerFeedback(J.deliverable.trim()?"":"כתבו את הכיוון כדי להמשיך. אפשר להשאיר את המידע הנוסף ריק.");if(draftOnly)draftOnly.disabled=!J.pain.trim()||!J.deliverable.trim();if(!J.judgmentAnswer)q.querySelector(".judgment-review")?.remove();}if(g==="buyer")ok.disabled=!J.buyer.trim();refreshJourneyLens(g,J);if(earlyAccessRefresh)earlyAccessRefresh();};return t;}
 function opts(items,key){for(const [val,label,desc,also] of items){let c=el("div","",q,"journey-choice");let b=button(label,()=>{chooseAnswer(J,key,val,also);show(journey)},c,"secondary");b.setAttribute("aria-pressed",String(J[key]===val));if(desc)el("p",desc,c,"small");inspectJourneyChoice(c,key,val,J,also);}}
 let ok,draftOnly,earlyAccessRefresh,evidenceField,offerFeedback,footing,saveMap;
 const existingUx=uxPilot()&&J.origin==="existing";const offerIncomplete=()=>!J.deliverable.trim()||(!existingUx&&!J.pain.trim());
 if(g==="offer"){
 el("p",J.origin==="existing"?(existingUx?"גם רעיון ראשוני מספיק.":"כתבו את הכיוון שכבר יש לכם, גם אם עוד אינו שירות מוגדר. אין צורך לעבור שוב גילוי ניסיון."):!uxPilot()&&J.origin==="value"?(fromDirection()?"Claude ניסח את מה שכתבתם. ":"")+"זו טיוטה. שנו כל מילה שלא הייתם אומרים כך ללקוח.":"הטיוטה היא נקודת התחלה. שנו אותה אם היא לא מתארת את מה שתרצו לבדוק.",q);
 if(fromDirection()&&direction.text.trim()){const mine=el("details",undefined,q,"direction-mine");mine.open=J.origin==="existing"&&!J.deliverable;el("summary","מה שכתבתם",mine);el("p",direction.text.trim(),mine,"quote");}
 let purposeHint=null;
 if(J.origin==="existing"){
  const purposeHost=existingUx?el("details",undefined,q,"ux-optional-purpose"):q;if(existingUx)el("summary","מטרה נוספת להמשך (לא חובה)",purposeHost);
  const lab=el("p","מה תרצו להשיג כרגע? (לא חובה)",purposeHost,"purpose-title");lab.id="j-purpose-title";
  const group=el("div",undefined,purposeHost,"purpose-options");group.id="j-purpose";group.setAttribute("role","group");group.setAttribute("aria-labelledby",lab.id);
  purposeHint=el("p","",purposeHost,"small purpose-hint");purposeHint.setAttribute("aria-live","polite");
  const showPurpose=()=>{for(const b of group.children)b.setAttribute("aria-pressed",String(b.dataset.purpose===J.purpose));purposeHint.textContent=J.purpose?PURPOSE_HINTS[J.purpose]+" לחיצה נוספת מבטלת את הבחירה.":"";};
  for(const [key,label] of Object.entries(PURPOSE_OPTIONS))button(label,()=>{J.purpose=J.purpose===key?"":key;showPurpose();draftOnly.hidden=J.purpose!=="offer";refreshJourneyLens(g,J);},group,"chip").dataset.purpose=key;
  showPurpose();
 }
 if(J.judgmentAnswer){let jbox=el("details",undefined,q,"judgment-review");el("summary","דרך השיפוט שתיארתם",jbox);fact(J.judgmentQuestion,J.judgmentAnswer,jbox);el("p","בדקו אם ההבחנה מתאימה גם לשירות הזה. אם עורכים את הכיוון, התשובה לא תישמר עבורו אוטומטית.",jbox,"small");}
 if(remapEnabled()&&J.origin==="reauthored"&&J.remapOptions?.length){
  const suggestions=el("section",undefined,q,"remap-options");
  el("h3","מה אפשר לבדוק בעקבות ההבחנה שלכם?",suggestions);
  el("p","בחרו רק אם הכיוון מתאים למשמעות שהתכוונתם אליה. אלה טיוטות לבדיקה, לא ראיות לביקוש או ליכולת.",suggestions,"small");
  for(const option of J.remapOptions){
   const card=el("article",undefined,suggestions,"remap-option");
   el("strong",option.deliverable,card);fact("בעיה אפשרית",option.pain,card);fact("קהל לבדיקה",option.buyer,card);
   if(option.source)fact("פעולה נוספת מתוך התיאור שלכם",option.source,card);
   else el("p","דוגמה מתוך מילון הכיוונים, ללא עיגון נוסף בניסיון שלכם.",card,"small");
   button("להשתמש בטיוטה הזאת",()=>{if(!useRemap(J,option))return;researchEvent("remap",option.kind);J.remapOptions=[];show(journey)},card,"secondary");
  }
  button("להגדיר בעצמי",()=>{J.remapOptions=[];researchEvent("remap","manual");show(journey)},suggestions,"text-action");
 }
 const directionField=field("deliverable",existingUx?"הכיוון שלכם":"עם מה הלקוח ייצא בסוף?");if(existingUx)directionField.placeholder="למשל: הכנת מדריכי קליטה לעובדים חדשים";
 // The deliverable is placed inside the message after "אפשר להתחיל בקטן:", so it has to be a thing and not something the client will do.
 if(!uxPilot()){directionField.placeholder="למשל: ארבעה מפגשים שבסופם יש לכם לוח תורים שעובד";const tip=el("p","",q,"small deliverable-tip"),check=()=>{const x=startsWithVerb(directionField.value)?"המשפט הזה נכנס להודעה אחרי «אפשר להתחיל בקטן:». נסו לפתוח בשם של הדבר: מפגש, סדנה, מסמך או תהליך.":"";if(tip.textContent!==x)tip.textContent=x;};tip.setAttribute("role","status");directionField.addEventListener("input",check);check();}
 if(existingUx){const l=el("label","איזה מקרה מהניסיון שלכם קשור לכיוון? (אם יש)",q);l.htmlFor="ux-existing-evidence";evidenceField=el("textarea",undefined,q);evidenceField.id="ux-existing-evidence";evidenceField.maxLength=500;evidenceField.value=J.supportEvidence;evidenceField.placeholder="מה עשיתם בעצמכם, ולמי זה עזר? בלי פרטים מזהים.";evidenceField.oninput=()=>{J.supportEvidence=evidenceField.value;resetDecision(J);J.supportMode=null;J.ability=null;J.outreach=null;};}
 const extraOffer=existingUx?el("details",undefined,q,"ux-optional-offer"):q;if(existingUx){el("summary","קהל וערך אפשרי (אם כבר ידועים)",extraOffer);extraOffer.open=!!(J.pain||J.buyer||J.uxEditing);}
 const painField=field("pain",existingUx?"מה זה עשוי לשפר עבור מישהו? (אם ידוע)":uxPilot()?"באיזה מצב זה יכול לעזור? (במילים של הקונה)":"איך הלקוח היה מספר על הבעיה?",500,extraOffer);if(!uxPilot()){painField.placeholder="למשל: אני מגיע לפניות מהאתר רק בערב";if(fromDirection()){const tip=el("p","",extraOffer,"small deliverable-tip"),check=()=>{const v=painField.value.trim(),x=v.length>14&&!buyerSpeaks(v)?"נסו לכתוב את זה כמו שהלקוח היה אומר לחבר: «אני…», «אצלנו…».":"";if(tip.textContent!==x)tip.textContent=x;};tip.setAttribute("role","status");painField.addEventListener("input",check);check();}}field("buyer","למי זה עשוי להתאים? (אפשר להשאיר ריק ולבחור בהמשך)",500,extraOffer);
 if(!uxPilot()){
  const detail=el("details",undefined,q,"offer-value");
  el("summary","איך תספקו את השירות ומה ישתפר? (לא חובה)",detail);
  detail.open=!!(J.serviceForm||J.benefit);
  field("serviceForm","איך תעבדו עם הלקוח?",200,detail).placeholder="למשל, פגישת הכנה להטמעה";
  const outcome=field("benefit","מה עשוי להשתפר ללקוח?",400,detail);
  outcome.placeholder="למשל, פחות זמן על תיקונים חוזרים. זו השערה שנבדוק עם הלקוח.";
 }
 if(earlyAccessEnabled()){
  const box=el("details",undefined,q,"early-access clarity-secondary");
  el("summary","האם כבר יש לכם דרך להגיע לקונה כזה? (לא חובה)",box);
  const note=el("p","",box,"small");const group=el("fieldset",undefined,box);el("legend","גישה לקהל שהגדרתם",group);
  const radios=[];
  for(const [id,label] of [["direct","אני מכיר/ה אדם מתאים"],["intro","מישהו יכול לחבר אותי"],["none","טרם מצאתי נתיב"],["unknown","אבדוק בהמשך"]]){
   const lab=el("label",undefined,group,"five-ai-choice"),r=el("input",undefined,lab);r.type="radio";r.name="early-access";r.value=id;el("span",label,lab);
   r.onchange=()=>{if(!r.checked||!buyerSpecified(J))return;J.access=id==="unknown"?null:id;J.demand=null;J.ability=null;J.outreach=null;J.fieldStatus="";researchEvent("access",id);earlyAccessRefresh();};radios.push(r);
  }
  earlyAccessRefresh=()=>{box.hidden=!buyerSpecified(J);note.textContent=J.access==="direct"?"יש דרך לשיחה, עדיין אין ראיה לצורך.":J.access==="intro"?"אפשר לבדוק היכרות בהסכמה.":J.access==="none"?"לא נדרשת פסילת הכיוון. בהמשך נבחר דרך לאתר קשר.":"אפשר להשאיר לבירור בהמשך. אין צורך למסור שם או פרטי קשר.";for(const r of radios)r.checked=r.value===(J.access||"unknown");};
  earlyAccessRefresh();
 }
 const aiFolded=uxPilot()||J.origin==="value"||fromDirection(),aiHost=aiFolded?el("details",undefined,q,uxPilot()?"ux-optional-ai":"clarity-secondary"):q;if(aiFolded){el("summary","שימוש אפשרי ב-AI (לא חובה)",aiHost);if(!uxPilot())aiHost.open=!!J.aiUse;}let aiField=field("aiUse","איך תשתמשו ביכולת AI שכבר רכשתם כדי להפיק את התוצר? (לא חובה)",400,aiHost);aiField.placeholder="כלי שאתם יודעים להפעיל, מה הוא יעשה ומה תבדקו בעצמכם";el("p","כתבו רק מה שאתם יודעים לעשות או רוצים לבדוק. אין צורך לבנות דבר לפני שיחה עם קונה.",aiHost,"small");
 ok=button(existingUx?"לסכם מה ידוע על הכיוון":"זה כיוון שאני רוצה לבדוק",()=>{if(existingUx){J.supportEvidence=evidenceField.value.trim();resetDecision(J);openDecision();return;}J.confirmed=true;researchEvent("gate","confirmed");if(modelPilot()&&!uxPilot()&&J.origin==="value"&&!J.supportMode&&!J.purpose&&ownDeed({...J,supportMode:"grounded"}))J.supportMode="grounded";if(uxPilot()&&!J.uxFollowup){openDecision();return;}show(journey)},q,"primary");ok.disabled=offerIncomplete();
 if(existingUx){q.insertBefore(ok,extraOffer);offerFeedback=inputFeedback(q,directionField,"offer-feedback");offerFeedback(J.deliverable.trim()?"":"כתבו את הכיוון כדי להמשיך. אפשר להשאיר את המידע הנוסף ריק.");q.insertBefore(q.querySelector("#offer-feedback"),ok);const purpose=q.querySelector(".ux-optional-purpose");if(purpose)q.append(purpose);}
 if(J.origin==="existing"){
  draftOnly=button("לשמור טיוטת שירות ולעצור כאן",()=>saveLocalText(["טיוטת שירות, לא הצעה מאומתת",journeyOutput(J).offer,J.aiUse?"שימוש מוצע ב-AI: "+J.aiUse:"","עוד לא נבדק אם יש צורך, מה תוכלו לספק ואיך מגיעים לקונה."].filter(Boolean).join("\n\n"),"טיוטת-שירות.txt"),q,"secondary");
  draftOnly.hidden=J.purpose!=="offer";draftOnly.disabled=!J.pain.trim()||!J.deliverable.trim();
 if(existingUx)q.querySelector(".ux-optional-purpose")?.append(draftOnly);
 }
 if(!existingUx)button(fromDirection()?"לכתוב את זה אחרת":"לא מתאים, לחזור לגילוי",()=>{if(fromDirection()){show(directionEntry);return;}if(uxPilot()&&J.origin==="existing"){returnToRoutes();return;}show(J.origin==="existing"?start:J.origin==="confirmed"?clarification:J.origin==="case"||J.origin==="value"&&J.before?openFromCase:results)},q,"secondary");
 }else if(g==="support"){
 const basis=supportBasis(J);let card=el("section",undefined,q,"support-basis");if(J.purpose==="practice")el("p","בחרתם לבדוק קודם מה תוכלו לספק. אפשר להתחיל בדוגמה קטנה ללא פנייה לקונה; הבחירה עדיין בידיכם.",card,"small");else if(J.purpose==="buyer")el("p","בחרתם להתקדם ללקוח. אפשר לבחור שיחת בירור גם בלי להבטיח תוצר.",card,"small");
 // Outside the ?ux=1 comparison the case is asked for only by the answer that needs it. Before that it stood above the answers, marked optional, while the first answer refused to go on without it.
 const lean=!uxPilot();
 if(!lean||basis)el("p","חשבו מה הייתם יכולים לספר לאדם שמתעניין בשירות הזה.",card);
 if(basis){fact("משהו שסיפרתם שעשיתם",basis,card);el("p","האם זה ניסיון שתרצו להזכיר בשיחה על השירות? עדיין לא ידוע אם הלקוח צריך אותו.",card,"small");}
 else el("p",lean?"אם עשיתם פעם משהו דומה, משפט אחד על זה יפתח את ההודעה. אם לא, ההודעה תתחיל בשאלה ללקוח.":"אפשר להיזכר במישהו שכבר נעזר בכם או במשימה שהשלמתם. אם אין מקרה מתאים, אפשר להתחיל בשיחת בירור.",card,lean?"":"small");
 const caseBox=lean?el(basis?"details":"div",undefined,card,"support-case"):card;if(lean&&basis)el("summary","להוסיף מקרה אחר (לא חובה)",caseBox);
 let l=el("label",lean?"מקרה אחד שעשיתם בעצמכם. משפט אחד מספיק.":basis?"להוסיף מקרה רלוונטי (לא חובה)":"מקרה אחד שכבר עשיתם בעצמכם (לא חובה)",caseBox);l.htmlFor="j-supportEvidence";let t=el("textarea",undefined,caseBox);t.id="j-supportEvidence";t.maxLength=500;t.value=J.supportEvidence;t.placeholder=lean?"למשל: סידרתי יומן תורים במרפאה, והביטולים ירדו. בלי שמות.":"מה עשיתם, ומה השתנה או מי נעזר בכם? ללא פרטים מזהים.";const need=el("p","",caseBox,"small support-need");need.setAttribute("role","status");
 if(!lean)el("p","אפשר להתחיל גם בלי לדעת מראש מה יהיה הפתרון.",card,"small");
 const select=mode=>{if(uxPilot()&&J.supportEvidence!==t.value.trim())resetDecision(J);J.supportEvidence=t.value.trim();chooseAnswer(J,"supportMode",mode);researchEvent("gate","support_"+mode);show(journey)};
 const choices=el("div",undefined,card,"support-options");
 const askCase=()=>{caseBox.hidden=false;need.textContent=lean?"כתבו כאן במשפט אחד מה עשיתם, ואז המשיכו. אין מקרה כזה? בחרו באחת התשובות האחרות.":"כתבו כאן במשפט אחד מה עשיתם, ואז לחצו שוב. אין מקרה כזה? בחרו באחת האפשרויות האחרות.";t.focus();};
 function supportChoice(label,mode){const c=el("div",undefined,choices,"journey-choice");const b=button(label,()=>{if(mode==="grounded"&&!supportBasis(J)){askCase();return;}select(mode)},c,"secondary");inspectJourneyChoice(c,"supportMode",mode,J);return b;}
 let b=supportChoice("כן, יש לי ניסיון רלוונטי שאוכל לספר עליו","grounded");t.oninput=()=>{if(uxPilot()&&J.supportEvidence!==t.value.trim())resetDecision(J);if(J.supportEvidence!==t.value.trim()){clearTerms(J);J.ability=null;}J.supportEvidence=t.value.trim();need.textContent="";refreshJourneyLens(g,J)};
 supportChoice("אני רוצה קודם להבין מה הלקוח צריך","explore");
 const practiceButton=supportChoice("אני רוצה קודם לנסות להכין דוגמה","practice");if(J.purpose==="practice")choices.insertBefore(practiceButton.parentElement,b.parentElement);
 if(lean&&!basis){caseBox.hidden=true;button("להמשיך עם המקרה הזה",()=>supportBasis(J)?select("grounded"):askCase(),caseBox,"primary");b.parentElement.after(caseBox);}
 }else if(g==="buyer"){
 el("p","מי חווה את הבעיה? מספיק לציין תפקיד או סוג עסק.",q);field("buyer","אדם או סוג עסק");
 ok=button("להמשיך",()=>show(journey),q,"primary");ok.disabled=!J.buyer.trim();
 button("אין לי עדיין קהל",()=>{resetBuyerContext(J);J.scopeConfirmed=false;J.buyer=UNSPECIFIED_BUYER;J.access="none";J.demand=null;J.ability=null;J.outreach=null;J.price="";J.fieldStatus="";show(journey)},q,"secondary");
 }else if(g==="demand"){
 if(actionContextEnabled())renderPriorAction(q,J);
 el("p","מה קרה עם מי שתרצו לפנות אליו?",q);
 opts([["unknown","עדיין אין לי עדות שהבעיה קיימת אצל קונה","נתחיל בשיחת בדיקה."],["known","אני מכיר/ה אנשים שחווים את הבעיה","טרם ידוע אם ירצו לשלם."],["asked","כבר ביקשו ממני עזרה בעניין","בקשת עזרה אינה תשלום."],["paid","מישהו כבר שילם לי על עבודה דומה","עדיין צריך לבדוק התאמה להצעה החדשה."]],"demand");
 const extra=el("details",undefined,q,"clarity-secondary");el("summary","מקורות שוק וערך עסקי (לא חובה)",extra);marketContextCard(J,extra);valueProbe(extra,J);if(J.market){el("p",J.market[2],extra,"small");link("מקור שוק קשור לבדיקה",J.market[1],extra);el("p","מקור שנאסף מראש, אינו אימות לקונה שלכם.",extra,"small")}
 }else if(g==="ability"){
 el("p","גם אם הבעיה קיימת, חשוב לדעת מה תוכלו להפיק בעצמכם. "+(J.ai?"יכולת רלוונטית לבדיקה: "+J.ai+".":""),q);
 opts([["learned","למדתי כלי AI, אבל עוד לא הפקתי תוצר דומה","אפשר לברר צורך, בלי להבטיח אספקה."],["untested","יש לי ניסיון מקצועי, אך התוצר החדש עוד לא נוסה","בדקו דוגמה מצומצמת."],["tested","כבר הפקתי תוצר דומה בעצמי","נשאר להגדיר מתי זה נחשב גמור."]],"ability");
 }else if(g==="access"){
 el("p","בחרו לפי הקשר שלכם עם הקהל. בארגון, מי שנתקל בבעיה ומי שמאשר רכישה יכולים להיות שני אנשים שונים.",q);
 opts([["direct","אני מכיר/ה אדם מהקהל שיכול לדבר איתי","נבדוק מה כבר ידוע על הצורך."],["intro","אני מכיר/ה מישהו שיכול לחבר אותי","נכין בקשת היכרות."],["none","עדיין אין לי אדם מתאים","נבחר צעד לאיתור קשר, בלי לשלוח דבר."]],"access");
 }else{
 let o=journeyOutput(J);
 const askPrior=priorOutcomeEnabled()&&J.access==="direct"&&buyerSpecified(J)&&J.supportMode!=="practice",priorFirst=cameBack||!!o.review;if(askPrior&&priorFirst)renderPriorAction(q,J);
 let focus=el("section",undefined,q,"stage-focus next-focus");el("p",o.review?"בירור תוצאה לפני פנייה נוספת":o.mode==="practice"?"בדיקת יכולת לפני פנייה":o.ready?"מקרה ניסיון אחד מול קונה":"שיחת בירור או היכרות לפני מכירה",focus,"focus-label");el("h3","הצעד הבא שלכם",focus);if(o.review){el("p",o.review.summary,focus,"small");el("p",o.review.boundary,focus,"small");}el("p",o.next,focus);if(o.mode==="practice"&&J.judgmentAnswer){fact("תנאי אפשרי לבדיקה, לפי מה שסיפרתם",J.judgmentAnswer,focus);el("p","הגדירו מראש איך תבדקו אם התנאי מתקיים בתוצר החדש. אפשר לבחור תנאי אחר.",focus,"small");}
 if(!uxPilot()&&J.serviceForm)fact("שירות",J.serviceForm,focus);
 if(!uxPilot()&&J.benefit)fact("תועלת משוערת לבדיקה",J.benefit,focus);
 let reason=el(uxPilot()?"div":"details",undefined,focus,"stage-reason");el(uxPilot()?"strong":"summary","למה זה הצעד הבא?",reason);el("p",stageReason(g,J),reason);
 if(new URLSearchParams(location.search).get("gate")==="1"){const t=actionTest(o.mode);if(t){const d=el("details",undefined,focus,"action-gate");el("summary","איך תדעו אם להמשיך?",d);fact("מה בודקים",t.action,d);fact("אם זה קורה – המשיכו",t.go,d);fact("אם זה קורה – שנו או עצרו",t.noGo,d);el("p",t.revise,d,"small");fact("אם עדיין לא ברור",t.hold,d);el("p",t.boundary,d,"small");}}
 if(fiveWins())copySmallWin(focus,"להעתיק את הצעד הבא",o.next,"הצעד הועתק. אפשר לשמור אותו ביומן או ברשימת משימות.","five-next");
 footing=el("details",undefined,q,"support-basis clarity-secondary");el("summary",o.mode==="practice"?"הבסיס לבדיקה ומה עדיין חסר":"מה תוכלו להביא לשיחה ומה עדיין חסר",footing);const support=supportPlan(J);if(support.basis)fact("ניסיון לפי התיאור שלכם",support.basis,footing);fact("מה אפשר לומר כרגע",support.claim,footing);if(J.supportMode==="grounded")el("p","בחרו פרט אחד מהניסיון הזה שנכון לכם להזכיר, אם הוא רלוונטי. אפשר לערוך את הפנייה לפני שליחה.",footing,"small");el("p",support.limit,footing,"small");if(J.transferBoundary)fact("מה עדיין צריך לבדוק בהקשר החדש",J.transferBoundary,footing);if(J.judgmentAnswer){let jd=el("details",undefined,footing,"judgment-review");el("summary","דרך השיפוט שתיארתם",jd);fact(J.judgmentQuestion,J.judgmentAnswer,jd);el("p","השתמשו בזה כתנאי אפשרי לבדיקה של התוצר. בדקו אם הוא רלוונטי גם בהקשר החדש; זו אינה ראיה לביקוש או לאיכות מוכחת.",jd,"small");}if(kind!=="example"){let reflection=el("details",undefined,footing,"discovery-reflection");el("summary","האם משהו השתנה בדרך שבה אתם רואים את הניסיון שלכם? (לא חובה)",reflection);if(J.beforeDiscovery)fact("מה כתבתם לפני שהוצגו הכיוונים",J.beforeDiscovery,reflection);else el("p","לא נשמר תיאור של מה ששקלתם לפני ההצעות. אפשר עדיין לתאר מה אתם חושבים עכשיו.",reflection,"small");let sl=el("label","איך הייתם מתארים את הכיוון הזה?",reflection);sl.htmlFor="discovery-status";let sel=el("select",undefined,reflection);sel.id="discovery-status";el("option","בלי בחירה כרגע",sel).value="";for(const [key,label] of Object.entries(DISCOVERY_STATUSES)){el("option",label,sel).value=key;}sel.value=J.discoveryStatus;sel.onchange=()=>J.discoveryStatus=sel.value;for(const [key,id,label] of [["ownDiscovery","own-discovery","מה גורם לכם לחשוב שהכיוון מתאים או לא מתאים? איזה מקרה מהניסיון שלכם מסביר זאת?"],["discoveryLimit","discovery-limit","מה עדיין חסר, או באיזה מצב הכיוון הזה לא יתאים?"]]){let l=el("label",label,reflection);l.htmlFor=id;let t=el("textarea",undefined,reflection);t.id=id;t.maxLength=500;t.placeholder="במילים שלכם, ללא פרטים מזהים";t.value=J[key];t.oninput=()=>J[key]=t.value;}el("p","אין תשובה נכונה. השדות נשארים בדפדפן ומצורפים למפה רק אם בחרתם לשמור אותה. הם אינם משפיעים על ההצעה או על ההמלצה לפעולה.",reflection,"small");}el("p",o.offer,footing,"quote");if(J.aiUse.trim())fact("השימוש ב-AI שאתם מציעים לבדוק",J.aiUse,q);
 if(o.ready&&(!J.priorAction||priorActionPlan(J))){
  const scope=el("label",undefined,q,"scope-choice");
  const check=el("input",undefined,scope);check.type="checkbox";check.id="scope-confirmed";check.checked=J.scopeConfirmed;
  el("span","ברור לי מה כלול, באיזו כמות ועד מתי. אני רוצה להוסיף מחיר.",scope);
  check.onchange=()=>{if(!check.checked&&J.price&&J.outreach?.includes(J.price)){
    if(!window.confirm("המחיר מופיע בטיוטה שערכתם. להסיר אותו גם ממנה?")){check.checked=true;return;}
    J.outreach=J.outreach.replaceAll(J.price,"");
   }
   J.scopeConfirmed=check.checked;if(!check.checked)J.price="";show(journey);document.querySelector(check.checked?"#j-price":"#scope-confirmed")?.focus();};
  if(priceStepOpen(J)){
   const l=el("label","מחיר לעבודה שהגדרתם (לא חובה)",q);l.htmlFor="j-price";
   const x=el("input",undefined,q);x.id="j-price";x.type="text";x.maxLength=100;x.value=J.price;
   x.oninput=()=>{J.price=x.value;
    const script=callScript(J),say=q.querySelector("#call-say");if(say&&script)say.textContent=script.say;
    if(J.outreach===null)q.querySelector("#j-outreach").value=journeyOutput(J).msg;
   };
   el("p","אפשר לציין טווח ליחידה מוגדרת. בדקו את הסכום בטיוטה לפני שליחה. טקסט שערכתם נשמר כפי שכתבתם.",q,"small");
  }
 }
 if(o.msg&&buyerSpecified(J)){let l=el("label","טיוטת פנייה לעריכה במילים שלכם",q);l.htmlFor="j-outreach";let t=el("textarea",undefined,q);t.id="j-outreach";t.maxLength=2500;t.value=o.msg;t.oninput=()=>{J.outreach=t.value;};
 // One action ends the journey: the message opens in the person's own WhatsApp, and they choose who gets it.
 if(!uxPilot())button("לפתוח את ההודעה בוואטסאפ",()=>{window.open("https://wa.me/?text="+encodeURIComponent(t.value),"_blank","noopener");status.textContent="ההודעה נפתחה בוואטסאפ. בחרו שם למי לשלוח.";},q,"primary");
 button(uxPilot()?"העתקת טיוטה":"העתקת ההודעה",async()=>{try{await navigator.clipboard.writeText(t.value);status.textContent="הטיוטה הועתקה."}catch{t.select();status.textContent="סמנו והעתיקו את הטקסט ידנית."}},q,uxPilot()?"primary":"secondary");let status=el("p",uxPilot()?"לא תישלח הודעה באופן אוטומטי.":"שום דבר לא נשלח לבד. בוואטסאפ אתם בוחרים למי, ושולחים בעצמכם.",q,"small");status.setAttribute("aria-live","polite");}else el("p",o.review?"לא נציע פנייה חוזרת לפני שנבין מה קרה בפנייה שכבר ביצעתם.":o.mode==="practice"?"בחרתם לתרגל קודם. אין צורך לשלוח הודעה כדי להשלים את השלב הזה.":"לא נכין פנייה לקהל שטרם הוגדר. אפשר לשמור את המפה ולחזור לעדכן את הכיוון.",q,"small");
 if(!o.review)renderPlan(q,J,o);
 if(callScript(J))renderCallScript(q,J);
 if(askPrior&&!priorFirst)renderPriorAction(q,J);
 renderResumeLink(q,J);
 saveMap=button(o.msg?"שמירת מפת ההזדמנות והפנייה":"שמירת מפת ההזדמנות",()=>{let u=URL.createObjectURL(new Blob([exportJourney(J)],{type:"text/plain;charset=utf-8"}));let a=document.createElement("a");a.href=u;a.download="הצעה-ופנייה-ראשונה.txt";a.click();setTimeout(()=>URL.revokeObjectURL(u),500)},q,(o.msg||!uxPilot()?"secondary":"primary")+" fold-later");
 q.append(footing);
 }
 if(g!=="ready"){const why=q.querySelector(".clarity-reason");if(why)q.append(why);}
 if(uxPilot()&&g!=="offer"&&J.deliverable.trim())button("לסכם את הכיוון ולעצור כאן",()=>openDecision(),q,"text-action");
 if(!uxPilot()&&g==="ready"&&kind==="example"){const own=el("div",undefined,p,"example-end");el("p","זו התנסות בדוגמה. כדי לקבל הודעה משלכם, מתחילים מהניסיון שלכם.",own);button("להתחיל מהניסיון שלי",()=>{input="";kind="description";J=null;discoveryBaseline=null;discoveryBaselineDraft="";resetClarity();show(start);},own,"secondary");}
 else if(!(g==="ready"&&J.priorAction&&priorActionPlan(J)))renderFieldReport(p,g,J);
 let m=el("details",undefined,p,"journey-map");m.open=false;el("summary","מה כבר ידוע ומה עדיין חסר?",m);
 const mapRows=knowledgeMap(J);
 const grouped=g==="ready"?groupVisualMap(mapRows):null;
 if(!grouped){for(const [k,v] of mapRows)fact(k,v,m)}
 else{
   const view=el("div",undefined,m,"visual-map-controls");
   const textButton=button("רשימה",()=>renderMap(false),view,"secondary");
   const visualButton=button("מפה חזותית",()=>renderMap(true),view,"secondary");
   const body=el("div",undefined,m,"visual-map-body");
   function renderMap(visual){
     textButton.setAttribute("aria-pressed",String(!visual));visualButton.setAttribute("aria-pressed",String(visual));
     body.replaceChildren();
     if(!visual){for(const [k,v] of mapRows)fact(k,v,body);return}
     el("p","המפה מקבצת את המידע לפי תפקידו. אין כאן ציון מוכנות או אימות של הביקוש.",body,"small");
     for(const group of grouped){
       const section=el("section",undefined,body,"visual-map-group");
       el("h3",group.title,section);
       const grid=el("div",undefined,section,"visual-map-grid");
       for(const [k,v] of group.rows)fact(k,v,grid);
     }
   }
   renderMap(false);
 }
 let row=el("div","",p,"row");
 if(uxPilot()&&g!=="offer")button("לערוך את הכיוון",editCurrentDirection,row,"secondary");
 if(g==="ready")button("לעדכן את מצב הבדיקה",()=>{J.scopeConfirmed=false;J.supportMode=null;J.fieldStatus="";J.demand=null;J.ability=null;J.access=buyerSpecified(J)?null:"none";J.outreach=null;J.price="";J.priorAction=null;show(journey)},uxPilot()?row:p,"secondary fold-later");
 if(g!=="offer"||uxPilot()||J.origin!=="value")button("לחזור לאפשרויות אחרות",()=>{if(uxPilot()&&J.origin==="existing"){returnToRoutes();return;}if(fromDirection()){show(directionEntry);return;}show(J.origin==="existing"?start:J.origin==="case"?openFromCase:results)},uxPilot()?row:p,"secondary fold-later");
 if(g==="ready"){if(fiveWins()){const share=el("section",undefined,p,"five-share");el("h3","מכירים מישהו שהכלי יכול לעזור לו?",share);el("p","הודעה מוכנה עם קישור לכלי, בלי התשובות שלכם.",share,"small");el("p","חשבתי שזה יכול לעניין אותך: כלי חינמי לבדיקת מה אפשר להציע ללקוחות על בסיס ניסיון מקצועי וידע ב-AI.",share,"five-share-preview");copySmallWin(share,"להעתיק הודעה לחבר או לעמית","חשבתי שזה יכול לעניין אותך: כלי חינמי לבדיקת מה אפשר להציע ללקוחות על בסיס ניסיון מקצועי וידע ב-AI. https://corsys-alumni-compass.vercel.app/?utm_source=compass&utm_medium=referral&utm_campaign=peer_share","ההודעה הועתקה. אתם מחליטים אם ולמי לשלוח.","five-share-action");if(J.helpFocus!=="technical"){const hand=el("section",undefined,p,"five-handoff");const n=nextIntervention(J,false);const h=J.supportMode==="practice"?{title:"לבדוק יחד מה כדאי לתרגל",why:"אם קשה להגדיר דוגמה שתאפשר לבדוק את השירות, אפשר לברר יחד מה כדאי להכין ואיך לדעת אם זה מספיק.",msg:"היי ארז, הגעתי דרך הכלי. אשמח לבדוק איך להגדיר דוגמה קטנה שתאפשר לבחון את השירות."}:n.msg?n:nextIntervention(J,true);el("h3",h.title,hand);el("p",h.why,hand,"small");const c=link("לבדוק את זה עם ארז",LINKS.whatsapp+"?text="+encodeURIComponent(h.msg),hand);c.className="five-contact";el("p","לא חובה. התיאור והתשובות שלכם אינם נשלחים.",hand,"small");}}let help=el("details",undefined,p,"optional-help");el("summary","עזרה בהמשך הדרך (לא חובה)",help);if(J.helpFocus!=="technical")interventionCard(J,false,help);handoffChoice(J,help);let more=el("details",undefined,p,"optional-help");el("summary","כלים נוספים להמשך עצמאי",more);for(const key of ["pain","contact","read","proof"])link(names[key][0],LINKS[key],more);researchBasis();}else optionalHelp();
 if(!uxPilot()&&g==="ready"){p.insertBefore(footing,summary);p.insertBefore(saveMap,p.querySelector(".optional-help"));}
 foldRest(g==="ready"?"מה כבר ידוע, שמירה ועזרה":"מה כבר ידוע ועזרה");
};const nextIntervention=function nextIntervention(j,help=false){
 if(help)return {kind:"human",title:"לבדוק את הכיוון יחד",why:"אם קשה לבחור, אפשר להביא את מפת ההזדמנות לשיחה ולבחון התאמה לניסיון ולקונה.",cta:"לבדוק כיוון עם ארז",msg:"היי ארז, השתמשתי בכלי ואני רוצה לבדוק איזה כיוון עסקי מתאים לי."};
 if(!j||nextGap(j)!=="ready")return {kind:"self",title:"להמשיך בקצב שלכם"};
 const review=j.priorAction?priorActionPlan(j):null;if(review)return {kind:"self",title:"לברר מה קרה בפנייה שכבר ביצעתם",why:review.next};
 if(j.supportMode==="practice")return {kind:"self",title:"לבדוק דוגמה קטנה",why:supportPlan(j).test};
 if(!buyerSpecified(j)||j.access==="none"||j.access==="intro")return {kind:"tool",title:"למצוא את האדם הראשון לפנייה",why:"כבר יש כיוון שאפשר לבדוק. כרגע חסרה דרך להגיע לאדם מתאים.",tool:"contact",cta:"למי לפנות קודם?",msg:"היי ארז, גיבשתי כיוון עסקי בכלי ואני רוצה עזרה בבחירת האנשים הראשונים לפנייה."};
 if(j.demand==="unknown"||j.demand==="known")return {kind:"tool",title:"לבדוק מה מעסיק את הקהל",why:"עדיין אין ראיה מספקת לביקוש להצעה. התחילו בשיחת בירור; מפת הכאב מציגה דוגמאות מתחומים שכבר מופו.",tool:"pain",cta:"לפתוח את מפת הכאב",msg:"היי ארז, גיבשתי כיוון ואני רוצה לבדוק למי יש צורך בשירות הזה."};
 if(j.ability!=="tested")return {kind:"self",title:"לנסות תוצר קטן",why:"קיים סימן לצורך, אבל עדיין צריך לברר אם תוכלו לספק את התוצר. בדקו דוגמה לא חסויה לפני התחייבות.",msg:"היי ארז, יש כיוון ועניין אפשרי בשירות, ואני רוצה לבדוק איך להגדיר פיילוט שאוכל לספק."};
 if(!commercialReady(j))return {kind:"self",title:"לברר התאמה לפני התחייבות",why:"אפשר להמשיך בשיחת בירור בלי להתחייב למחיר או לתוצר."};
 return {kind:"human",title:"לגבש פיילוט, היקף ומחיר",why:"לפי מה שסיפרתם יש ניסיון רלוונטי, בקשת עזרה או תשלום קודם ואדם נגיש. אפשר להמשיך לבד, או לבדוק יחד מה להציע, מה כלול ואיך לדבר על מחיר.",cta:"לגבש את הפיילוט עם ארז",msg:"היי ארז, השתמשתי בכלי ויש לי כיוון וקונה אפשרי. אשמח לבדוק איך לגבש פיילוט, היקף ומחיר."};
};const interventionCard=function interventionCard(j,help=false,parent=p){
 const n=nextIntervention(j,help);let c=el("section","",parent,"intervention section");el("p","הצעד הבא לפי מה שסיפרתם",c,"kicker");el("h3",n.title,c);if(n.why)el("p",n.why,c);
 let row=el("div","",c,"row");if(n.tool)link(n.cta+"",LINKS[n.tool],row);
 if(n.msg){let l=link(n.kind==="human"?n.cta:"אם תרצו עזרה, לדבר עם ארז",LINKS.whatsapp+"?text="+encodeURIComponent(n.msg),row);if(n.kind==="human")l.className="contact-button";}
 link("להכיר את דרך העבודה באתר",LINKS.home,row);
 el("p","אפשר להמשיך בעצמכם. אם תבחרו לפנות, תוכלו לשתף את המפה בעצמכם. שום פרט מהתשובות לא מועבר אוטומטית.",c,"small");
};// One folded row at the end of a screen holds everything that is not the next action, in the order it was drawn. The ?ux=1 comparison keeps its own layout.
const FOLDED=["details.journey-summary","details.support-basis","details.journey-map","details.field-report","details.optional-help","details.research-basis","details.entry-more","details.original-text",".related",".fold-later"].map(x=>":scope>"+x).join(",");
const foldRest=function foldRest(label){
 if(uxPilot())return;
 const rest=[...p.querySelectorAll(FOLDED)];if(rest.length<2)return;
 const d=el("details",undefined,p,"more-fold");el("summary",label,d);rest.forEach(x=>d.append(x));
};const optionalHelp=function optionalHelp(parent=p){
 let d=el("details",undefined,parent,"optional-help");el("summary","רוצים לבדוק כיוון יחד עם ארז? (לא חובה)",d);
 interventionCard(null,true,d);
};const researchBasis=function researchBasis(parent=p){
 let d=el("details",undefined,parent,"research-basis");el("summary","על מה הכלי מבוסס?",d);
 el("p","הכלי פותח מתוך המתודולוגיה של COR-SYS לליווי עסקי של עצמאים ומומחים, ולא מתוך רשימת רעיונות כללית.",d);
 for(const x of [["ניתוח שיחות","מחקר פנימי שכלל קריאה וקידוד של 72 תמלולי שיחות, ובחן מה אנשים מבקשים ומה ניתן להם בפועל."],["מטריצת מהלכים","מיפוי של 34 כללים מקצועיים לפי מצב וסימן, לרבות חילוץ ניסיון, בעלות על ניסוח ובדיקת שוק. רק חלקם הוטמעו בכלי."],["העברה אנלוגית","ספרות מקצועית על הבחנה בין דמיון שטחי לדמיון מבני והעברת ידע בין הקשרים."],["ProofMiner","עקרון חילוץ ראיה מתוך תיאור ניסיון לפני ניסוח טענה מקצועית."]]){fact(x[0],x[1],d);}
 fact("מודל שפה","אפשר לבחור: ניתוח של Claude, אחרי שראיתם את הטקסט ואישרתם את השליחה, או כללים קבועים בדפדפן בלי שליחה. בשני המקרים התאמת הכיוון לניסיון היא השערה שאתם יכולים לבדוק ולערוך.",d);fact("CampaignCraft","עקרונות חילוץ דרך עבודה, אילוצים, הפחתת סיכון וחיבור יכולות. ההצעה והבדיקה הן השערות, לא בידול מוכח.",d);fact("חילוץ ערך והצטלבות יכולות","משפחת F06 בקודבוק COR-SYS ומבחן H14: תרגום פעולה לערך עסקי, שאלות על החלופה ועל מי שסופג הפסד, ושילוב מהלכים רק כשיש תיאור נפרד. אלה השערות לבדיקה.",d);el("p","המחקרים הנחו את התכנון. הם אינם תיקוף של האפליקציה או הבטחה להכנסה. אין תמלולי לקוחות או ציטוטים פרטיים בקוד המוצר.",d,"small");
};const VREL=[{"id":"choose","label":"לעזור לאנשים לבחור לפי הצורך והאילוצים","act":"שאלתי|ביררתי|התאמתי|השוויתי|הצעתי|עזרתי|בדקתי","object":"לקוח|לקוחו|אפשרוי|חלופ|תקציב|אילוצ|סגנונ|העדפ|צרכ|ספק","result":"לבחור|בחיר|להחליט|החלט|חלופ|התאמ|אפשרוי|תקציב|אילוצ","output":"דף בירור צרכים ואילוצים, עם חלופות מנומקות","pain":"קושי לבחור אפשרות שמתאימה לצורך ולאילוצים","metric":"מספר סבבי הבחירה או זמן עד לבחירה","loss":"זמן החלטה ועבודה חוזרת","buyer":"מי שאחראי לסגור את הבחירה מול לקוחות"},{"id":"balance","label":"להתאים משאבים לביקוש ולצמצם עודפים","act":"תכננתי|התאמתי|שיניתי|חישבתי|קבעתי|עדכנתי|הזמנתי|צמצמתי","object":"כמוי|מלאי|חומר|הזמנות|ייצור|משאבים|שאריות","result":"עודפ|בזבוז|שאריות|לזרוק|חוסר|ביקוש|הזמנות","output":"טבלת תכנון כמויות לפי הזמנות, אילוצים ועודפים","pain":"עודפים או חוסרים שנוצרים כשכמות העבודה או החומר אינה מותאמת לביקוש","metric":"כמות עודפים או חוסרים לאורך שבוע","loss":"חומר, זמן ועלויות מלאי","buyer":"מי שאחראי לכמויות, מלאי או ייצור"},{"id":"prepare","label":"להכין אנשים לפעולה ולמנוע חוסרים","act":"ביררתי|הסברתי|הכנתי|שלחתי|בניתי|בדקתי|ריכזתי|הנחיתי","object":"מסמכ|להביא|תור|ביקור|הכנה|רשימ|הנחיות|קליט","result":"חוסר|חוסרים|להביא|מוכנ|הכנה|מנע|טעו|הגיעו|תור|ביקור","output":"ערכת הכנה עם רשימת בדיקה והנחיות לפי סוג המקרה","pain":"אנשים מגיעים לפעולה בלי מידע או ציוד נדרש","metric":"מספר מקרים של חוסר או פנייה חוזרת","loss":"זמן צוות ועיכובים","buyer":"מי שאחראי על קליטה או תיאום"},{"id":"monitor","label":"להפוך נתונים לפערים שאפשר לטפל בהם","act":"איחדתי|חיברתי|הצלבתי|השוויתי|סימנתי|בדקתי|זיהיתי","object":"קובצ|קובצי|נתונ|דוח|מספר|מלאי|תשלומ|מכיר","result":"פער|חריג|לא הסתדר|טעו|אי התאמה|הבדל","output":"דוח התאמה בין מקורות עם רשימת פערים לבדיקה ידנית","pain":"פערים בין מקורות מידע מתגלים מאוחר או נשארים בלתי מטופלים","metric":"מספר פערים שלא אותרו וזמן הבדיקה","loss":"זמן בדיקה וסיכון לטעויות","buyer":"מי שאחראי על הנתונים או התפעול"},{"id":"knowledge","label":"להפוך ידע שתלוי באנשים לידע שאפשר להשתמש בו","act":"אספתי|ריכזתי|רכזתי|איגדתי|כתבתי|הפכתי|תיעדתי|בניתי","object":"תשובות|ידע|שאלות|וותיק|מומח|נציג","result":"מדריך|מאגר|הנחיות|תיעוד|מסמך|תשובות מסודרות|באופן עצמאי","output":"מדריך עבודה קצר עם תשובות מאושרות ודוגמאות","pain":"אנשים חוזרים על שאלות או תלויים בזמינות מומחים","metric":"מספר שאלות חוזרות או זמן חיפוש תשובה","loss":"זמן מומחים וזמן קליטה","buyer":"מי שאחראי להכשרת עובדים או לשימור ידע"},{"id":"practice","label":"להפוך מצבים חוזרים לתרגול שאפשר ללמוד ממנו","act":"בניתי|יצרתי|הכנתי|פיתחתי|הדרכתי|תרגלתי","object":"תרחיש|תרגיל|תרגול|מדריכ|סימולצי|משחק תפקידים","result":"תרחיש|תרגול|תרגילים|משוב|להתאמן|להתמודד|הכשרה","output":"ערכת תרגול עם שלושה תרחישים ומשוב אנושי","pain":"אנשים צריכים להתנסות במצב חוזר לפני שיפגשו אותו בפועל","metric":"יכולת ביצוע בתרחיש חדש לפי קריטריון מוסכם","loss":"טעויות והכשרה חוזרת","buyer":"מי שאחראי להכשרה מקצועית"},{"id":"explain","label":"להפוך הסבר מורכב למשהו שאפשר להבין","act":"הסברתי|הפכתי|המחשת|המחישתי|יצרתי|פישטתי|תרגמתי|בניתי","object":"הסבר|מורכב|שרטוט|תמונ|דוגמא|מידע|נושא","result":"להבין|יבינו|הבינו|המחשה|תמונות|דוגמאות|מובן|פשוט","output":"דף המחשה עם דוגמאות ובדיקת הבנה","pain":"פער בין הסבר מקצועי לבין מה שאנשים צריכים להבין כדי לפעול","metric":"מספר אי-הבנות או שאלות חוזרות","loss":"טעויות, זמן הסבר ועבודה חוזרת","buyer":"מי שאחראי להסביר או להדריך"},{"id":"coordinate","label":"לתאם בין גורמים ולמנוע עבודה חוזרת","act":"תיאמתי|סידרתי|חילקתי|פתרתי|ביררתי|מיפיתי|דאגתי","object":"גורמים|ספק|בעלי מקצוע|משימות|אחריות|צוות|שרטוט","result":"תלות|התנגש|אחריות|עיכוב|הבינו|מנע|תיאום|מסירה","output":"מפת אחריות ותלויות עם רשימת בדיקה למסירה","pain":"גורמים שונים פועלים בלי תיאום ונוצרות טעויות או המתנה","metric":"מספר תקלות תיאום או זמן המתנה","loss":"עבודה חוזרת ועיכובים","buyer":"מי שאחראי על תיאום העבודה"}];const VDOM=[{"cue":"מאפי|מאפייה|מסעד|מטבח","name":"מאפיות ועסקי מזון","buyer":"מנהלי ייצור בעסקי מזון"},{"cue":"דפוס|נייר|בית דפוס","name":"בתי דפוס","buyer":"מנהלי ייצור בבתי דפוס"},{"cue":"מרפא|מטופל|תורים|מזכיר","name":"מרפאות","buyer":"מנהלי מרפאות או מזכירות רפואית"},{"cue":"אולם אירוע|אולם|שולחנות|אירוע","name":"אולמות אירועים","buyer":"מנהלי אולמות אירועים"},{"cue":"מתנות|פרחים|חנות פרחים","name":"חנויות מתנות ופרחים","buyer":"בעלי חנויות מתנות ופרחים"},{"cue":"עיצוב פנים|אדריכ|שיפוץ|שרטוט","name":"משרדי עיצוב ותכנון","buyer":"מנהלי משרדי עיצוב ותכנון"},{"cue":"מלאי|מחסן","name":"עסקים עם מלאי","buyer":"מנהלי מלאי או תפעול"},{"cue":"תשלומים|חשבונ|גבייה","name":"עסקים שמנהלים תשלומים","buyer":"מנהלי כספים או תפעול"},{"cue":"מוקד|נציג|שירות לקוחות","name":"צוותי שירות","buyer":"מנהלי צוותי שירות"},{"cue":"תנועת נוער|מדריכים|קייטנ","name":"ארגוני הדרכה","buyer":"רכזי הדרכה"},{"cue":"הוראה|תלמיד|מורים|גננת|הורים","name":"מסגרות חינוך והדרכה","buyer":"מנהלי מסגרות חינוך והדרכה"}];const VPAIR=[{"ids":["knowledge","practice"],"title":"ערכת קליטה ותרגול","output":"מדריך עבודה עם שלושה תרחישים שמתרגלים את ההנחיות","relation":"הידע נותן את ההנחיה; התרגול בודק אם אפשר ליישם אותה."},{"ids":["monitor","explain"],"title":"דוח פערים עם הנחיות לפעולה","output":"דוח פערים עם המחשה והסבר מה צריך לבדוק בכל פער","relation":"הנתונים מסמנים מה חריג; ההסבר עוזר לאדם לדעת מה לבדוק."},{"ids":["choose","explain"],"title":"ערכת החלטה והמחשה","output":"דף חלופות לפי אילוצים עם המחשה של ההבדלים","relation":"הבירור קובע אילוצים; ההמחשה מאפשרת להשוות את החלופות."},{"ids":["prepare","coordinate"],"title":"ערכת הכנה ותיאום","output":"רשימת הכנה עם אחריות לכל פעולה ותנאי מסירה","relation":"ההכנה מונעת חוסרים; התיאום מגדיר מי מטפל בהם."}];let recallUsed=false;let recallAnchor="";let rejectedValue=[];let modelUnavailable=false;let MODEL={input:null,items:null,reason:""};const deriveValueRules=function deriveValueRules(raw,domainHint=""){
 const txt=String(raw||"").slice(0,24000);
 if(ownershipConcern(txt))return [];
 const clauses=txt.match(/[^.!?\n;]+[.!?]?/g)||[];
 let out=[];
 for(const m of VREL){
  for(const orig of clauses){
   const span=orig.trim();if(!span||span.includes("?"))continue;
   // Conservative exclusion: uncertain, aspirational, negative and third-person clauses.
   if(/(?:^|[\s,])(?:לא|עוד לא|רוצה|רציתי|מתכננ|מתכנן|מתכוונ|מתכוון|הלוואי|אולי|חבר שלי|המנהל שלי|מישה[וי] אחר|רק ראיתי)(?:[\s,]|$)/.test(span)||/למדתי (?:איך|כיצד) ל/.test(span))continue;
   if(!new RegExp(m.act).test(span)||!new RegExp(m.object).test(span)||!new RegExp(m.result).test(span))continue;
   const domain=VDOM.find(x=>new RegExp(x.cue).test(span))||VDOM.find(x=>new RegExp(x.cue).test(domainHint));
   const role=domain?.buyer||m.buyer;
   let output=m.output;
   if(domain?.name)output+=" בהקשר של "+domain.name;
   out.push({id:m.id,title:m.label,span,buyer:role,pain:m.pain,deliverable:output,metric:m.metric,loss:m.loss,context:domain?.name||"",type:"single",evidence:[span]});break;
  }
 }
 return [...out,...everydayCandidates(txt,domainHint,out)];
};
// Local, auditable semantic cues: all three roles must occur in one reported episode.
// These are original Hebrew rules, not imported occupational data or a semantic model.
const EVERYDAY_ROLES={
 choose:[/הייתי יושב(?:ת)?|ישבתי|דיברתי|עברתי אית|שאלתי|עזרתי|ביררתי|מצאנו/,/לקוח|אנשים|אפשרוי|התלבט|תקציב|ספק/,/מתאי|הכרענו|בחרנו|לבחור|החלט|מה שצריך/],
 balance:[/חישבתי|הייתי מזמי[נן]|הזמנתי|שיניתי|קבעתי|הייתי מכינ|התאמתי/,/כמויות|מלאי|חומר|מנות|הזמנות|סחורה/,/שלא יישאר|שלא יחסר|נשאר|לזרוק|בזבוז|עודפ|חוסר/],
 prepare:[/שלחתי|הייתי שולח|הכנתי|אמרתי להם מראש|הזכרתי|דאגתי/,/מראש|לפני|מגיעים|תור|ביקור|מסמכ|להביא/,/מה שצריך|מה להביא|שלא ישכח|בלי|חוסר|מוכנ/],
 monitor:[/הייתי עובר|הייתי עוברת|עברתי|הצלבתי|השוויתי|בדקתי|סימנתי|מצאתי|זיהיתי/,/מספרים|מערכות|טבלאות|דוח|קבצ|נתונ|רשומות/,/לא היו זהים|לא התאימ|לא הסתדר|איפה זה נשבר|איפה נתקע|פער|חריג|הבדל|אי התאמה/],
 knowledge:[/עשיתי|הכנתי|כתבתי|ריכזתי|אספתי|בניתי|סידרתי|הפכתי/,/שאלות|תשובות|ידע|עובד חדש|עובדים חדשים|נציג|מידע/,/דף אחד|דף מסודר|במקום לשאול|כל מה שצריך לדעת|מדריך|מאגר|מסמך|לבד/],
 practice:[/הכנתי|בניתי|הייתי מתרגל|תרגלתי|יצרתי|עשיתי|שיחקתי/,/תרגיל|תרגול|תרחיש|מקרה|סימולצי|משחק תפקידים/,/לפני|להתאמן|משוב|לנסות|מתרגל|להתמודד/],
 explain:[/הסברתי|ציירתי|המחישתי|פישטתי|פירקתי|הייתי מסביר|הייתי מסבירה|תרגמתי/,/רעיון|נושא|תהליך|מידע|מושג|הסבר|מסובך/,/הבינו|שיבינו|מובן|בשפה שלהם|במילים פשוטות|דוגמ|פשוט/],
 coordinate:[/תיאמתי|סידרתי|חילקתי|דאגתי|הייתי מחבר|הייתי מחברת|קבעתי|ריכזתי/,/צוות|ספק|גורמים|משימות|בעלי מקצוע|מחלקות/,/מי עושה|מי אחראי|מתי|לא ידרכו|לא יתנגש|עיכוב|אחריות|מסירה/]
};
function everydayEpisode(span,roles){
 if(!span||span.includes("?")||ownershipConcern(span))return false;
 // A negative state is permissible; a negated, conditional, quoted or aspirational action is not.
 if(/(?:לא|טרם|עוד לא|עדיין לא)\s+(?:אני\s+)?(?:הייתי|ישבתי|דיברתי|עברתי|שאלתי|עזרתי|ביררתי|חישבתי|הזמנתי|שיניתי|קבעתי|התאמתי|שלחתי|הכנתי|אמרתי|הזכרתי|דאגתי|הצלבתי|השוויתי|בדקתי|סימנתי|מצאתי|זיהיתי|עשיתי|כתבתי|ריכזתי|אספתי|בניתי|סידרתי|הפכתי|תרגלתי|יצרתי|שיחקתי|הסברתי|ציירתי|המחישתי|פישטתי|פירקתי|תרגמתי|תיאמתי|חילקתי)/.test(span))return false;
 if(/(?:רוצה|רציתי|מתכננ|מתכוונ|אולי|הלוואי|אם הייתי|לו הייתי|יכולתי|הייתי יכול|הייתי רוצה|למדתי|בקורס|דמיינתי|דוגמה של|אמר[הו]?\s+לי\s+ש|סיפר[הו]?\s+ש|כאילו הייתי|נגיד ש|״|")/.test(span))return false;
 return roles.every(r=>r.test(span));
}
function everydayCandidates(raw,domainHint="",existing=[]){
 const txt=String(raw||"").slice(0,24000);
 if(ownershipConcern(txt))return [];
 const clauses=txt.match(/[^.!?\n;]+[.!?]?/g)||[];
 const out=[];
 for(const m of VREL){
  if(existing.some(x=>x.id===m.id))continue;
  const span=clauses.map(s=>s.trim()).find(s=>everydayEpisode(s,EVERYDAY_ROLES[m.id]));
  if(!span)continue;
  const domain=VDOM.find(x=>new RegExp(x.cue).test(span))||VDOM.find(x=>new RegExp(x.cue).test(domainHint));
  out.push({id:m.id,title:m.label,span,buyer:domain?.buyer||m.buyer,pain:m.pain,deliverable:m.output+(domain?.name?" בהקשר של "+domain.name:""),metric:m.metric,loss:m.loss,context:domain?.name||"",type:"single",evidence:[span],inference:"everyday"});
 }
 return out;
}
// Explicit transfer hypotheses: different setting, same mechanism, different constraints.
const TRANSFER={
 knowledge:{scenario:"לקוחות חדשים חוזרים על שאלות לפני תחילת שירות.",buyer:"מנהלי קליטת לקוחות",pain:"לקוחות חדשים מחפשים שוב ושוב מידע לפני תחילת השירות",deliverable:"ערכת קליטת לקוחות עם תשובות מאושרות ודוגמאות",shared:"לרכז תשובות שחוזרות ולהפוך אותן למידע זמין",boundary:"ידע פנימי על עובדים אינו בהכרח ידע שהלקוחות צריכים",recall:"האם קרה גם מחוץ להדרכת עובדים שמישהו פנה אליכם שוב ושוב לאותה תשובה?"},
 monitor:{scenario:"מנהלי תפעול מקבלים נתונים סותרים על משימות.",buyer:"מנהלי תפעול",pain:"פערים בין דיווחי משימות מתגלים מאוחר",deliverable:"דוח פערים בין שני מקורות תפעוליים",shared:"להשוות מקורות ולסמן חריגה שאדם יכול לבדוק",boundary:"נדרשת הבנה של מקור הנתונים ושל הגדרת חריגה",recall:"האם פעם נוספת מצאתם אי התאמה שאחרים לא שמו לב אליה?"},
 choose:{scenario:"בעל עסק מתלבט בין שתי מערכות תוכנה.",buyer:"בעלי עסקים הבוחנים כלי תוכנה",pain:"קשה לבחור מערכת שמתאימה לצרכים ולתקציב",deliverable:"דף השוואת שתי מערכות לפי צרכים ואילוצים",shared:"לברר מה חשוב לפני שמשווים חלופות",boundary:"היכרות עם הקונה והחלופות החדשות עדיין נדרשת",recall:"האם מישהו נעזר בכם כדי לבחור בין אפשרויות גם מחוץ לעבודה הזאת?"},
 balance:{scenario:"עסק מתכנן כמה זמן וצוות להקצות להזמנות.",buyer:"מנהלי תפעול בעסקי שירות",pain:"קושי להתאים קיבולת להזמנות",deliverable:"טבלת תכנון קיבולת והזמנות לבדיקה",shared:"להתאים כמות משאבים לצורך ולמנוע חוסר או עודף",boundary:"זמן עובדים שונה ממלאי ודורש אילוצים אחרים",recall:"איפה עוד הייתם צריכים להחליט כמה משאבים להקצות?"},
 prepare:{scenario:"לקוח מגיע לפגישת שירות בלי מידע נדרש.",buyer:"מנהלי שירות",pain:"לקוחות מגיעים לפגישה ללא המידע הדרוש",deliverable:"ערכת הכנה לפגישת שירות עם רשימת בדיקה",shared:"לזהות מה חסר לפני פעולה ולשלוח הכנה מראש",boundary:"הדרישות משתנות בין סוגי שירותים",recall:"איפה עוד מנעתם מצב שבו אדם הגיע לא מוכן?"},
 practice:{scenario:"נציגי שירות צריכים להתנסות בשיחה קשה לפני שיחה אמיתית.",buyer:"מנהלי הדרכה ושירות",pain:"נציגים לא מתרגלים שיחות קשות מראש",deliverable:"ערכת תרגול של שלוש שיחות עם משוב אנושי",shared:"להפוך מצב אמיתי לתרגול עם משוב",boundary:"תרגול אינו הוכחה לביצוע אמיתי, התוכן דורש אישור",recall:"איזה מצב נוסף עזרתם למישהו לתרגל לפני שנדרש לבצע אותו?"},
 explain:{scenario:"משתמשים מתקשים להבין איך להפעיל מוצר חדש.",buyer:"מנהלי מוצר והדרכה",pain:"משתמשים מתקשים להבין פעולה במוצר",deliverable:"המחשה של פעולה אחת עם בדיקת הבנה",shared:"לתרגם מורכבות לדוגמה שאפשר להבין וליישם",boundary:"ההסבר חייב להתאים למוצר ולמשתמשים החדשים",recall:"האם יש עוד נושא שאנשים ביקשו מכם להסביר כי הצלחתם לעשות אותו ברור?"},
 coordinate:{scenario:"העברת לקוח ממכירה לאספקה יוצרת בלבול באחריות.",buyer:"מנהלי שירות ותפעול",pain:"לא ברור מי אחראי על כל שלב במסירת לקוח",deliverable:"מפת אחריות ותנאי מסירה לשירות אחד",shared:"לזהות תלות בין אנשים ולהגדיר מי עושה מה ומתי",boundary:"סמכויות ואחריות צריכות להיבדק עם הצוות החדש",recall:"האם היה מקרה נוסף שבו מנעתם בלבול בין אנשים או מחלקות?"}
};
function transferHypothesis(v){
 const x=TRANSFER[v.id];
 if(!x||!v.evidence?.length||v.reported||v.inference==="resume"||v.type==="combined"||v.buyer===x.buyer||v.deliverable===x.deliverable)return null;
 return {...x,source:v.evidence.join("\n"),family:v.id};
}
function transferCandidate(v){
 const x=transferHypothesis(v);
 return x?{...v,buyer:x.buyer,pain:x.pain,deliverable:x.deliverable,context:"",marketContext:null,painMap:null,mechanism:x.shared,metric:"טרם נקבע מדד בהקשר החדש",loss:"טרם כומת הערך בהקשר החדש",firstTest:"בררו עם אדם אחד מהקהל אם המצב חוזר ואיך הוא מטופל היום.",testSignal:"מקרה קונקרטי שבו המצב חוזר",transferBoundary:x.boundary}:null;
}
function recallGain(raw,extra){
 const next=String(extra||"").trim();
 if(next.length<12||next.length>500||String(raw).includes(next)||ownershipConcern(next)||String(raw).length+next.length+1>6000)return [];
 const old=new Set(deriveValueRules(raw).map(x=>x.id));
 return deriveValueRules(String(raw)+"\n"+next).filter(x=>!old.has(x.id)&&x.evidence.every(e=>next.includes(e)));
}
// A structured case is one episode, not three unrelated input sentences.
// Only the action field can establish reported agency; other fields supply context.
function caseEvidenceText(d){return [d.before,d.action,d.after].map(x=>String(x||"").trim()).filter(Boolean).join("\n");}
function deriveCaseValues(d){
 const action=String(d.action||"").trim(),raw=caseEvidenceText(d);
 if(!action||!everydayEpisode(action,[])||/(?:^|[\s,])(?:אם|אילו|לו)\s/.test(action)||!/(?:תי(?=$|[\s,.!?;])|הייתי\s)/.test(action))return [];
 const direct=deriveValueRules(action,d.buyer||"");
 const out=[...direct];
 for(const m of VREL){
  if(out.some(x=>x.id===m.id))continue;
  const patterns=[new RegExp(m.act),new RegExp(m.object),new RegExp(m.result)];
  const roles=EVERYDAY_ROLES[m.id];
  const actionMatches=everydayEpisode(action,[patterns[0]])||everydayEpisode(action,[roles[0]]);
  if(!actionMatches)continue;
  if(!((patterns[1].test(raw)&&patterns[2].test(raw))||(roles[1].test(raw)&&roles[2].test(raw))))continue;
  const domain=VDOM.find(x=>new RegExp(x.cue).test(raw))||VDOM.find(x=>new RegExp(x.cue).test(d.buyer||""));
  out.push({id:m.id,title:m.label,span:action,buyer:domain?.buyer||m.buyer,pain:m.pain,deliverable:m.output+(domain?.name?" בהקשר של "+domain.name:""),metric:m.metric,loss:m.loss,context:domain?.name||"",type:"single",evidence:[d.before,action,d.after].map(x=>String(x||"").trim()).filter(Boolean),inference:"structured_case"});
 }
 return out;
}
// Resume evidence: reported action, not proven outcomes or qualifications.
function resumeEvidence(raw){
 const txt=String(raw||"").slice(0,6000);
 if(ownershipConcern(txt))return {actions:[],medical:false};
 // Skills, education and objective sections are not evidence of performed actions.
 const experienceLines=[];let excluded=false,explicitExperience=false;
 for(const line of txt.split(/\n/)){
  const heading=line.trim();
  if(/^(?:experience|work experience|professional experience|employment|ניסיון מקצועי|ניסיון תעסוקתי)\s*:?$/i.test(heading)){excluded=false;explicitExperience=true;continue;}
  if(/^(?:skills|education|certifications?|qualifications?|objective|profile|job requirements|כישורים|השכלה|הסמכות|מטרה)\s*:?\s*/i.test(heading)){excluded=true;continue;}
  if(!excluded)experienceLines.push(line);
 }
 const clauses=(experienceLines.join("\n").match(/[^.!?;\n•]+[.!?]?/g)||[]).map(x=>x.trim().replace(/^[-–—]\s*/,"")).filter(Boolean);
 const actionStart=/^(?:I\s+)?(?:led|managed|implemented|established|developed|built|delivered|trained|coached|conducted|coordinated|collaborated|created|designed|organized|identified|found|mapped|audited|reviewed|launched|training and coaching|training|coaching)\b/i;
 const hebStart=/^(?:הובלתי|ניהלתי|הטמעתי|הקמתי|פיתחתי|בניתי|העברתי|הדרכתי|אימנתי|תיאמתי|יצרתי|ארגנתי|שיתפתי|הדרכה ואימון|פיתוח|הקמת|יצירת)(?:\s|$)/;
 const safe=span=>!/\?|["״]|(?:^|\s)(?:not|never|no experience|did not|want to|hope to|plan to|will|would|could|should|learned how|observed|responsible for|seeking|job requires|my manager|my team member|he|she|they|לא|טרם|מתכננ|רוצה|למדתי|ראיתי|אם)(?:\s|$)/i.test(span);
 const additional=/^(?:זיהיתי|איתרתי|מיפיתי|בדקתי|השקתי|הקמתי)(?:\s|$)/;
 const cvFragment=/^(?:establish|finding|identifying|creating|conduct|הקמת|איתור|זיהוי|יצירת)\s/i;
 const actions=clauses.filter(span=>safe(span)&&(actionStart.test(span)||hebStart.test(span)||additional.test(span)||(explicitExperience&&cvFragment.test(span)))&&(explicitExperience||!/^(?:training|coaching)\b/i.test(span)&&!/^(?:הדרכה ואימון|פיתוח|הקמת|יצירת)\s/.test(span)));
 if(!explicitExperience&&actions.length<2)return {actions:[],medical:false};
 const medical=/\b(?:medical|physicians?|doctors?|clinical|healthcare|hospitals?|pharma(?:ceutical)?|hematology|COPD|rare disease|KOLs?)\b|רופא|רפואה|רפואי|מרפא|פרוטוקולי טיפול|בתי חולים|מחלות נדירות/i.test(txt);
 return {actions,medical};
}
function deriveResumeValues(raw){
 const {actions,medical}=resumeEvidence(raw);
 const domain=medical?"מערכות בריאות ופארמה":"ארגונים וצוותים מקצועיים";
 const rules=[
 {id:"monitor",match:/(?:found|finding|identified|identifying|mapped|איתרתי|איתור|זיהיתי|זיהוי|מיפיתי).*(?:untreated patients|unmet needs|unserved (?:customers|clients|users)|unmet service needs|service gaps?|פערי (?:שירות|מענה)|צרכים שלא קיבלו מענה|מטופלים שלא קיבלו טיפול|מטופלים לא מטופלים)/i,title:"לזהות פערים בין צורך למענה",mechanism:"לברר מהו פער במענה, כיצד הוא מתגלה ומה מבדיל אותו מחוסר מידע",buyer:medical?"מנהלי איכות ושיפור שירות בארגוני בריאות":"מנהלי איכות ושירות בארגונים",pain:"הארגון אינו יודע באיזה שלב צורך שאמור לקבל מענה נשאר ללא מענה",deliverable:"מפת פערי שירות ותנאי בדיקה של תהליך אחד על נתוני דמה",metric:"פערי תהליך שאומתו על ידי בעל התהליך",loss:"עיכובים ואי־בהירות באחריות",question:"כיצד ידעתם שקיים צורך שלא קיבל מענה, ולא רק מידע חסר? איזה סימן או בדיקה אפשרו לכם להבחין בין השניים?",ai:"טיוטת קטגוריות לפערים ומפת תהליך על נתונים סינתטיים בלבד, ללא זיהוי אנשים, החלטה קלינית או פנייה למטופלים",lexicon:"Needs assessment / service gap identification",boundary:"אין להסיק סמכות קלינית, הרשאה למידע אישי או יכולת לאתר מטופלים; בודקים רק תהליך ארגוני."},
 {id:"choose",match:/(?:establish(?:ed)?|launched|created|הקמתי|הקמת|השקתי|יצרתי).*(?:rare disease cent(?:er|re)s?|service cent(?:er|re)s?|service hubs?|new service (?:units?|cent(?:er|re)s?)|מרכזים למחלות נדירות|מרכזי שירות|מערכי שירות|יחידות שירות)/i,title:"לגבש מערך שירות סביב צורך לא מטופל",mechanism:"לברר אילו תנאים ובעלי תפקידים נדרשים להפיכת צורך למערך שירות",buyer:medical?"מנהלי פיתוח שירות בארגוני בריאות":"מנהלי פיתוח שירות ותפעול",pain:"הקמת מערך שירות חדש דורשת תיאום בין צורך, משאבים, אחריות ודרך מסירה",deliverable:"מפת היתכנות להקמת שירות אחד: צרכים, תלות, משאבים ותנאי קבלה",metric:"תנאים הכרחיים שנבדקו מול אחראי השירות",loss:"השקעה בהקמה שאינה מתאימה לצורך",question:"מה היה החלק שלכם בהקמת המערך: זיהוי הצורך, הגדרת מבנה השירות, גיוס בעלי תפקידים או תיאום ההקמה? תארו החלטה אחת שקיבלתם בעצמכם.",ai:"טיוטת מפת היתכנות וחלופות הקמה על בסיס תיאור לא חסוי; אימות מקצועי של כל תנאי",lexicon:"Service development / implementation planning",boundary:"הקמה אינה מוכיחה סמכות תכנון, הצלחה או אחריות לכל חלקי המערך."},
 {id:"coordinate",match:/(?:led|implemented|managed|coordinated|established|הובלתי|הטמעתי|ניהלתי|תיאמתי|הקמתי).*(?:implementation|protocols?|rollout|process|workflow|cross.department|multidisciplinary|הטמע|פרוטוקול|תהליכ|מחלקות|גורמים|שיתוף פעולה)/i,title:"להוביל הטמעת שינוי בין בעלי תפקידים",mechanism:"לתרגם שינוי נדרש לצעדים מתואמים בין אנשים ולזהות חסמים בדרך ליישום",buyer:medical?"מנהלי תפעול והטמעה בארגוני בריאות":"מנהלי תפעול והטמעה בארגונים",pain:"הנחיה חדשה אינה הופכת בהכרח לעבודה עקבית של בעלי התפקידים",deliverable:"ערכת הטמעה לתהליך אחד: מפת בעלי תפקידים, חסמים ורשימת בדיקה",metric:"שלבים שלא הושלמו, שאלות פתוחות וזמן עד יישום",loss:"זמן תיאום, עיכובים ועבודה חוזרת",question:"במקרה אחד, מה היה האתגר: לגרום לאנשים להתחיל להשתמש בתהליך, לבדוק שהוא מיושם כנדרש, או לשמר אותו לאורך זמן? מה עשיתם בעצמכם כדי להתמודד איתו?",lexicon:"Adoption / fidelity / sustainment",boundary:"שלבי הטמעה שונים אינם הוכחה שביצעתם את כולם.",ai:"טיוטת מפת תפקידים ורשימת חסמים על בסיס תהליך דמה או מידע מאושר, עם בדיקת בעל התהליך"},
 {id:"practice",match:/(?:trained|coached|training(?: and coaching)?|coaching|הדרכתי|אימנתי|הדרכה ואימון).*(?:teams?|staff|employees|sales|professionals|צוות|עובד|מכירו|אנשי מקצוע)/i,title:"להפוך ניסיון מקצועי להכשרה של צוותים",mechanism:"להתאים הדרכה לקושי של אנשי הצוות ולבדוק מה הם יכולים לבצע בעקבותיה",buyer:medical?"מנהלי הכשרת צוותים בחברות בריאות ופארמה":"מנהלי הכשרת צוותים",pain:"צוותים צריכים לתרגם ידע מקצועי לפעולה עקבית",deliverable:"ערכת הכשרה לתרחיש מקצועי אחד עם שאלות תרגול ומשוב של מומחה",metric:"יכולת לבצע תרחיש חדש לפי תנאי קבלה מוסכם",loss:"זמן הדרכה חוזרת וטעויות בתהליך",question:"מה עשיתם אחרת כשאדם הכיר את החומר אבל התקשה ליישם אותו? איך הבחנתם בין חוסר ידע לקושי בביצוע, אם בכלל?",ai:"טיוטת תרחישי הדרכה ממידע מאושר בלבד ובדיקה אנושית של התוכן"},
 {id:"explain",match:/(?:delivered|conducted|gave|presented|created|העברתי|יצרתי|הצגתי).*(?:lectures?|presentations?|professional forums?|awareness campaigns?|הרצא|מצג|קמפיינ|מודעות)/i,title:"להנגיש ידע מקצועי לקהלים שונים",mechanism:"להתאים את מסירת הידע לקהל ולהבחין בין חשיפה למידע לבין הבנה",buyer:medical?"מנהלי הדרכה ותקשורת מקצועית בארגוני בריאות":"מנהלי הדרכה ותקשורת מקצועית",pain:"מידע מקצועי מורכב אינו בהכרח ברור לקהל שאליו הוא מופנה",deliverable:"ערכת הסברה לנושא אחד: מסרים, שאלות נפוצות ובדיקת הבנה",metric:"יכולת להסביר את המסר במילים עצמאיות ושאלות שנותרו פתוחות",loss:"זמן הסברים חוזרים ואי־הבנות",question:"האם שיניתם את ההסבר בין שני קהלים מקצועיים? לפי מה ידעתם שהשינוי נדרש?",ai:"טיוטת גרסאות הסבר שונות על בסיס תוכן ציבורי או מאושר, באישור מומחה"},
 {id:"prepare",match:/(?:developed|built|established|maintained|פיתחתי|בניתי|יצרתי|הקמתי).*(?:KOLs?|key opinion leaders?|speakers?|stakeholder relationships?|מובילי דעה|דוברים|קשרים מקצועיים)/i,title:"לפתח שותפים מקצועיים ולהכין אותם למעורבות",mechanism:"לזהות בעלי עניין מתאימים ולבנות תנאים לשיתוף פעולה מקצועי",buyer:medical?"מנהלי קשרי מקצוע ושותפויות בארגוני בריאות":"מנהלי שותפויות וקשרי מקצוע",pain:"קשה לזהות מה נדרש כדי ששותפים מקצועיים יוכלו להשתתף בתהליך",deliverable:"מפת שותפים לפי תפקידים ותוכנית הכנה לשיתוף פעולה אחד",metric:"בהירות תפקידים, שאלות פתוחות ומוכנות לפעולה מוסכמת",loss:"זמן תיאום ופניות שאינן מתאימות",question:"לפי מה ידעתם איזה אדם מתאים לשיתוף פעולה מקצועי, ומה עשיתם אם הוא עדיין לא היה מוכן?",ai:"טיוטת מפת תפקידים ודרישות הכנה ללא פרטים מזהים, עם בדיקה אנושית"}
 ];
 const out=[];
 for(const r of rules){
  const matches=actions.filter(x=>r.match.test(x));
  const span=r.id==="prepare"?(matches.find(x=>/(?:developed|פיתחתי).*(?:speakers?|דוברים|KOLs?|מובילי דעה)/i.test(x))||matches[0]):matches[0];
  if(!span)continue;
  out.push({id:r.id,title:r.title,span,buyer:r.buyer,pain:r.pain,deliverable:r.deliverable,metric:r.metric,loss:r.loss,context:domain,type:"single",evidence:[span],inference:"resume",mechanism:r.mechanism,judgmentPrompt:r.question,aiHypothesis:r.ai,lexicon:r.lexicon||"",lexicalBoundary:r.boundary||"",firstTest:"בררו עם אדם אחד בקהל אם הבעיה מתרחשת בפועל, ובדקו אם התוצר המוצע יהיה שימושי לפני בנייה.",testSignal:"מקרה קונקרטי ותנאי קבלה מוסכם"});
 }
 return out;
}
// Uncovered action is a research/elicitation candidate, never a new inferred capability.
function unresolvedResumeAction(raw,items){
 const {actions}=resumeEvidence(raw);
 return actions.find(x=>!items.some(v=>v.evidence?.some(e=>e===x))&&/(?:campaign|awareness|sales|territory|workflow|protocol|service|center|centre|process|team|קמפיינ|מודעות|מכירו|אזור פעילות|תהליכ|פרוטוקול|שירות|מרכז|צוות)/i.test(x))||"";
}
const modelFor=function modelFor(raw){return MODEL.items&&MODEL.input===String(raw||"")?MODEL:null};const deriveValue=function deriveValue(raw,domainHint=""){const m=modelFor(raw);if(m)return m.items.map(x=>({...x,evidence:[...x.evidence]}));const direct=deriveValueRules(raw,domainHint);const resume=deriveResumeValues(raw);return [...resume,...direct.filter(x=>!resume.some(r=>r.id===x.id))]};const combineValue=function combineValue(items){
 const out=[];
 for(const pair of VPAIR){
  const a=items.find(x=>x.id===pair.ids[0]),b=items.find(x=>x.id===pair.ids[1]);
  if(!a||!b||a.inference==="resume"||b.inference==="resume"||a.span===b.span||a.span.includes(b.span)||b.span.includes(a.span))continue;
  out.push({id:pair.ids.join("+"),title:pair.title,span:a.span+"\n"+b.span,buyer:a.context&&a.context===b.context?a.buyer:"מי שאחראי על שני חלקי התהליך",pain:a.pain+"; "+b.pain,deliverable:pair.output+(a.context&&a.context===b.context?" בהקשר של "+a.context:""),metric:a.metric+"; "+b.metric,loss:a.loss+"; "+b.loss,context:a.context===b.context?a.context:"",type:"combined",evidence:[a.span,b.span],relation:pair.relation});
 }
 return out;
};const valueSeed=function valueSeed(v,d=null){
 return withOwn(journeyState({origin:v.inference==="resume"?"resume":"value",title:v.title,source:v.span,before:d?.before||"",action:d?.action||"",after:d?.after||"",buyer:d?.buyer||v.buyer,pain:d?.before||v.pain,deliverable:v.deliverable,family:v.id,valueMetric:v.metric,valueLoss:v.loss,combination:v.type==="combined"?v.relation:"",mechanism:v.mechanism||"",firstTest:v.firstTest||"",testSignal:v.testSignal||"",marketContext:v.marketContext||null,helpFocus:v.helpFocus||"none",painMap:v.painMap||null}),d);
};function explainValue(v){
 const questions={
 choose:"מה ההכרעה שהלקוח צריך לקבל, לפי אילו אילוצים, ומה יבדיל בין חלופה מתאימה לחלופה גרועה?",
 balance:"אילו משאבים מוגבלים, איך נמדוד עודף או חוסר, ואיפה שינוי קטן עשוי לחסוך הכי הרבה?",
 prepare:"מה צריך להיות מוכן לפני הפעולה, ומה בדרך כלל חסר כשמגיעים אליה?",
 monitor:"אילו מקורות צריך להשוות, מה נחשב פער, ואיך נבדוק שלא החמצנו חריגה חשובה?",
 knowledge:"איזה ידע נדרש שוב ושוב, מי מחזיק בו, ואיך נדע שאדם חדש יכול להשתמש בו בעצמו?",
 practice:"איזו פעולה צריך ללמוד לבצע, באיזה תרחיש נתרגל אותה, ומה ייחשב ביצוע מוצלח?",
 explain:"מה האדם צריך להבין כדי לפעול, ואיזו בדיקה תראה אם ההסבר באמת הובן?",
 coordinate:"מי תלוי במי, איפה העבודה נתקעת, ואיזה תנאי מסירה ימנע עבודה חוזרת?"
 };
 const ids=String(v.id||"").split("+");
 const selected=ids.map(id=>questions[id]).filter(Boolean);
 const evidence=Array.isArray(v.evidence)?v.evidence.filter(s=>typeof s==="string"&&s.trim()):[];
 return {evidence,mechanism:v.mechanism||v.relation||v.title||"",metric:v.metric||"",question:selected.length===ids.length?selected.join("\n"):"איזו פעולה מתוך הניסיון שלי יכולה לעזור במצב החדש, ואיך נבדוק אם היא מתאימה לפני שמתחייבים?"};
}
function stageReason(g,j){
 if(g==="ready"){
  const review=j.priorAction?priorActionPlan(j):null;if(review)return review.reason;
  if(j.supportMode==="practice")return "בחרתם קודם לבדוק יכולת. דוגמה קטנה יכולה לתת בסיס אמיתי להחלטה, בלי להתחייב ללקוח.";
  if(!buyerSpecified(j))return "עדיין אין קהל ממוקד. לכן הצעד הוא לזהות אדם או סוג עסק, לפני כתיבת פנייה.";
  if(j.access==="none")return "יש כיוון לבדיקה, אבל עוד אין אדם שאפשר לדבר איתו. לכן מתחילים במציאת אדם אחד.";
  if(j.access==="intro")return "יש מי שיכול לחבר אתכם, אבל עוד לא דיברתם עם הקונה עצמו. לכן מבקשים היכרות, בהסכמת שני הצדדים.";
  if(commercialReady(j))return "כבר ביקשו מכם עזרה דומה או שילמו עליה, כבר עשיתם את זה, ויש עם מי לדבר. לכן מציעים מקרה אחד. עוד לא ידוע אם ירצו דווקא את זה.";
  if(j.supportMode!=="grounded"||!supportBasis(j))return "אפשר לבדוק צורך בלי להתחייב לתוצר שעדיין אינכם רוצים להציע. ההכרעה נשארת אצלכם.";
  if(j.demand==="unknown"||j.demand==="known"||j.demand===null)return "עוד לא ידוע אם מישהו ביקש את זה או שילם על זה. לכן בודקים צורך בשיחה לפני שמציעים מחיר.";
  return "סיפרתם שכבר ביקשו מכם עזרה, אבל עוד לא ניסיתם להכין את זה. לכן בודקים מה תוכלו לספק לפני שמתחייבים.";
 }
 return ({
 offer:"נבדוק שהשירות מתאר את מה שאתם באמת רוצים ויכולים לבדוק, לפני שנבחר קונה.",
 support:"כדאי לחבר את ההצעה למה שעשיתם בפועל, כדי שלא תצטרכו להבטיח משהו שאתם עדיין לא יודעים.",
 buyer:"אותו ניסיון יכול לשרת קונים שונים. בחירת קהל ממקדת את בדיקת הצורך.",
 demand:"רעיון מתאים לניסיון עדיין אינו ראיה שמישהו צריך אותו או מוכן לשלם.",
 ability:"צורך בשוק אינו מבטיח שתוכלו לספק את התוצר. השאלה מפרידה בין השניים.",
 access:"הצעד הבא תלוי בשאלה אם אפשר להגיע לאדם מתאים, ישירות או דרך היכרות."
 })[g]||"";
}
function renderValueExplanation(v,parent){
 const x=explainValue(v);
 const block=el("section",undefined,parent,"value-explanation");
 el("h4","איך הגענו לכיוון הזה?",block);
 const steps=el("div",undefined,block,"explanation-steps");
 if(x.evidence.length){
  const step=el("div",undefined,steps,"explanation-step");
  el("strong","מה תיארתם מהניסיון שלכם",step);
  for(const span of x.evidence)el("p",span,step,"quote");
 }else fact("מקור","אין קטע תיאור זמין. בדקו את הכיוון בעצמכם.",steps);
 if(x.mechanism)fact("דרך עבודה אפשרית שעולה מהתיאור",x.mechanism,steps);
 const ask=el("div",undefined,steps,"explanation-step transfer-question");
 el("strong","שאלה שאפשר לקחת למשימת AI חדשה",ask);
 el("p",x.question,ask);
 el("p","בדקו אם דרך החשיבה הזאת באמת מאפיינת אתכם. השאלה היא הצעה להעברת ידע, לא אבחון של מיומנות.",block,"small");
 const test=el("div",undefined,block,"explanation-check");
 el("strong","מה לבדוק אצל קונה לפני שבונים",test);
 el("p",v.firstTest||"בררו אם המצב שתואר אכן חוזר אצל הקונה ואיך הוא מתמודד איתו היום.",test);
 if(x.metric)fact("מדד אפשרי לבדיקה",x.metric,test);
 if(v.testSignal)fact("אות אפשרי להמשך",v.testSignal,test);
 el("p","הערך, המדד והביקוש הם השערות לבדיקה, לא תוצאות שנמדדו.",test,"small");
}
// Candidate selection uses a qualitative policy, not calibrated probabilities or market scores.
const AI_METHODS={
 text:{choose:"טיוטת שאלון והשוואת חלופות בעזרת צ׳אט, עם בדיקה אנושית",balance:"טיוטת טבלת אילוצים וכמויות בעזרת צ׳אט, עם אימות החישובים",prepare:"טיוטת רשימת בדיקה בעזרת צ׳אט, עם אישור בעל התהליך",monitor:"טיוטת כללי בדיקה בעזרת צ׳אט, עם אימות ידני של חריגים",knowledge:"טיוטת מדריך ותשובות בעזרת צ׳אט, עם אישור מומחה",practice:"טיוטת תרחישי תרגול בעזרת צ׳אט, עם משוב מקצועי",explain:"טיוטת הסבר בעזרת צ׳אט ובדיקת הבנה עם קורא",coordinate:"טיוטת מפת אחריות בעזרת צ׳אט ובדיקתה עם הצוות"},
 auto:{prepare:"הדגמת רשימת בדיקה אוטומטית על נתוני דמה",monitor:"הדגמת התראה על חריגה אחת על נתוני דמה",knowledge:"הדגמת תהליך עדכון ידע אחד על נתוני דמה",coordinate:"הדגמת העברת משימה אחת בין שלבים על נתוני דמה"},
 build:{choose:"אב-טיפוס לבחירה בין שתי חלופות על נתוני דמה",knowledge:"אב-טיפוס לחיפוש תשובה אחת במדריך לא חסוי",practice:"אב-טיפוס לתרגול תרחיש אחד על נתוני דמה",explain:"אב-טיפוס להסבר אינטראקטיבי אחד"},
 data:{balance:"בדיקת חישוב כמויות על טבלת דמה",monitor:"בדיקת זיהוי חריגה אחת על נתונים לא חסויים"},
 visual:{practice:"המחשת תרחיש תרגול אחד ובדיקת הבנה",explain:"המחשת רעיון אחד ובדיקת הבנה עם קורא"},
 search:{choose:"השוואת שתי חלופות ממקורות פתוחים עם אימות מקורות",knowledge:"מדריך קצר ממקורות פתוחים עם אימות מקורות"}
};
function aiMethods(v,raw){
 const ids=String(v.id||"").split("+");
 const variants=[];
 for(const {x,evidence} of aiEvidence(raw)){
  const methods=ids.map(id=>AI_METHODS[x.id]?.[id]).filter(Boolean);
  if(methods.length!==ids.length)continue;
  variants.push({id:x.id,label:x.label,evidence:evidence.span,status:evidence.status,plan:methods.join(" + ")});
 }
 return variants;
}
function aiEvidence(raw){
 const out=[];
 for(const x of extract(String(raw||""),A,true)){
  const evidence=x.found.find(y=>y.status==="learned"||(y.status==="mentioned"&&y.strength>=3));
  if(!evidence||/(?:לא למדתי|טרם למדתי|לא יודע|לא יודעת|אין לי|רק צפיתי|רוצה ללמוד|מתכננ|never|no experience)/i.test(evidence.span))continue;
  out.push({x,evidence});
 }
 return out;
}
function assessCandidate(v,raw,capabilities=raw){
 const ev=Array.isArray(v.evidence)?v.evidence:[];
 const grounded=ev.length>0&&ev.every(s=>typeof s==="string"&&s.trim()&&raw.includes(s));
 const basic=!!(v.deliverable&&v.buyer&&v.pain);
 if(!grounded||!basic)return {status:"excluded",reason:"אין עיגון מספיק בתיאור או חסר תוצר, קונה או מצב.",variants:[],priority:0};
 const variants=aiMethods(v,capabilities);
 const combined=v.type==="combined";
 const status=combined||!variants.length?"clarify":"test";
 const named=!variants.length&&aiEvidence(capabilities).length>0;
 const claudeCode=/\bclaude[ -]+code\b|קלוד[ -]קוד/i.test(String(capabilities));
 return {status,reason:claudeCode?"Claude Code מופיע בתיאור. בדקו איזה חלק מהעבודה כדאי לבצע בעזרתו.":combined?"החיבור בין הפעולות דורש בדיקת התאמה משותפת.":!variants.length?(aiEvidence(ev.join(" ")).length>0?"ה-AI כבר חלק ממה שתיארתם. בשיחה כדאי לדבר על מה שהשתנה אצל מי שנעזר בכם.":named?"ציינתם שימוש ב-AI. איך לשלב אותו בכיוון הזה עוד לא נקבע, ואפשר לבחור בעצמכם.":"אפשר לבחור איך לשלב כלי AI בכיוון הזה."):"יש מקור בתיאור ושימוש אפשרי ביכולת AI שציינתם. הביקוש והאספקה עדיין לא אומתו.",variants,priority:(combined?0:2)+(variants.length?2:0)+(v.context?1:0)};
}
function rankCandidates(items,raw,capabilities=raw){
 return items.map((v,i)=>({...v,assessment:assessCandidate(v,raw,capabilities),originalOrder:i}))
 .sort((a,b)=>b.assessment.priority-a.assessment.priority||a.originalOrder-b.originalOrder);
}
// Visual reveal only: no artificial wait, no network request, no changes to the inferred results.
let atlasMotionPlayed=false;
const valueSection=function valueSection(raw,context=null){
 let evidenceRaw=context?caseEvidenceText(context):raw;
 let items=context?deriveCaseValues(context):deriveValue(raw);
 let all=rankCandidates([...items,...combineValue(items)].filter(v=>!rejectedValue.includes(v.id)),evidenceRaw,context?evidenceRaw+"\n"+input:raw);
 let valid=all.filter(v=>v.assessment.status!=="excluded");
 if(!context&&recallAnchor){const i=valid.findIndex(v=>v.id===recallAnchor);if(i>0)valid.unshift(...valid.splice(i,1));}
 if(!valid.length)return false;
 let wrap=el("section","",p,"value-discovery section");
 
 function add(v,parent,featured=false){
  const transfer=transferHypothesis(v);let selectedTransfer=false;
  let card=el("article",undefined,parent,"value-card");card.dataset.candidate=v.id;
  let bridge=el("section",undefined,card,"discovery-bridge"+(featured?" atlas-featured":""));
  if(featured&&!atlasMotionPlayed){
   atlasMotionPlayed=true;
   if(new URLSearchParams(window.location.search).get("atlas")!=="static")bridge.classList.add("atlas-reveal");
  }
  const heading=el("div",undefined,bridge,"atlas-header");
  el("h3","מהניסיון שלכם לכיוון חדש",heading,"atlas-heading");
  el("p","כיוון לבדיקה, לא אימות יכולת או ביקוש.",heading,"atlas-subtitle");
  let trace=el("ol",undefined,bridge,"atlas-trace");
  function traceStep(role,label,value){
   let item=el("li",undefined,trace,"atlas-step atlas-"+role);
   let mark=el("span",undefined,item,"atlas-mark");mark.setAttribute("aria-hidden","true");
   let body=el("div",undefined,item,"atlas-body");
   if(label)fact(label,value,body);
   return body;
  }
  if(v.evidence?.length)traceStep("source",v.inference==="resume"?"מה מופיע בניסיון המקצועי (דיווח עצמי)":v.inference==="structured_case"?"מה סיפרתם על המקרה":"מה סיפרתם שעשיתם",v.evidence.join(" · "));
  else traceStep("source","מה סיפרתם","אין קטע מקור זמין");
  const inference=traceStep("inference","יכולת שאולי כבר יש לכם",v.title);
  const ownership=ownershipEnabled()?ownershipControl(inference,v):null;
  const proposal=traceStep("proposal",null,null);
  if(transfer)el("p","אותה דרך עבודה, שני הקשרים אפשריים",proposal,"atlas-branch-caption");
  const branches=el("div",undefined,proposal,"atlas-branches"+(transfer?" atlas-branches-pair":""));
  // A fork depicts the actual number of candidate contexts, not a confidence or score.
  if(transfer){
   const ns="http://www.w3.org/2000/svg",diagram=document.createElementNS(ns,"svg");
   diagram.setAttribute("viewBox","0 0 240 32");diagram.setAttribute("preserveAspectRatio","none");diagram.setAttribute("aria-hidden","true");diagram.setAttribute("class","decision-fork");
   ["M120 0 V8 Q120 16 180 16 V32","M120 0 V8 Q120 16 60 16 V32"].forEach((d,i)=>{const path=document.createElementNS(ns,"path");path.setAttribute("d",d);path.setAttribute("fill","none");path.setAttribute("vector-effect","non-scaling-stroke");path.setAttribute("class","fork-line fork-"+(i?"other":"first"));diagram.append(path)});
   proposal.insertBefore(diagram,branches);
  }
  const original=el("div",undefined,branches,"atlas-direction");
  fact("כיוון שאפשר לבדוק",v.deliverable,original);
  original.querySelector(".fact span").classList.add("service-title");
  fact("למי לבדוק",context?.buyer||v.buyer,original);
  let alternate=null,choiceStatus=null,branchPreview=null,inspectButtons=[],pinnedBranch=null;
  if(transfer){
   alternate=el("div",undefined,branches,"atlas-direction");
   fact("כיוון נוסף לבדיקה",transfer.deliverable,alternate);
   fact("למי לבדוק",transfer.buyer,alternate);
   branches.setAttribute("role","group");branches.setAttribute("aria-label","באיזה כיוון תרצו להתמקד לבדיקה?");
   function directChoice(node,id){
    const facts=[...node.querySelectorAll(":scope > .fact")];
    const lab=el("label",undefined,node,"atlas-select-label");
    const radio=el("input",undefined,lab);radio.type="radio";radio.name="direction-"+v.id;radio.value=id;radio.checked=id==="first";
    const content=el("span",undefined,lab,"atlas-select-content");facts.forEach(x=>{const phrasing=el("span",undefined,content,"fact");phrasing.append(...x.childNodes);x.remove()});
    radio.onchange=()=>{if(!radio.checked)return;selectedTransfer=id==="other";pinnedBranch=null;refreshDirection();showBranchInspection(null);};
    node.prepend(lab);
   }
   directChoice(original,"first");directChoice(alternate,"other");
   choiceStatus=el("p","",proposal,"atlas-selection");choiceStatus.setAttribute("aria-live","polite");
   branchPreview=el("div",undefined,proposal,"branch-preview");
   const previewLabel=el("p","",branchPreview,"branch-preview-label");
   const previewText=el("p","",branchPreview,"branch-preview-text");
   function setupBranch(node,branch){
    const b=button("מה צריך לברר?",()=>{pinnedBranch=pinnedBranch===branch?null:branch;showBranchInspection(pinnedBranch)},node,"branch-inspect");
    b.setAttribute("aria-label",branch==="first"?"לבחון את הכיוון הראשון בלי לבחור בו":"לבחון את ההקשר הנוסף בלי לבחור בו");
    inspectButtons.push([b,branch]);
    bindInspection(node,()=>showBranchInspection(branch),()=>showBranchInspection(pinnedBranch),true);
   }
   function showBranchInspection(branch){
    const active=branch||(selectedTransfer?"other":"first");
    bridge.dataset.inspect=active;bridge.dataset.inspecting=String(!!branch);
    original.classList.toggle("is-inspected",active==="first");alternate.classList.toggle("is-inspected",active==="other");
    for(const [b,id] of inspectButtons)b.setAttribute("aria-pressed",String(pinnedBranch===id));
    previewLabel.textContent=branch?"בחינה בלבד · מה לברר לפני בחירה":"בכיוון שנבחר לבדיקה · מה לברר";
    previewText.textContent=active==="other"?transfer.boundary:(v.firstTest||"בררו עם אדם אחד מהקהל אם המצב חוזר ואיך הוא מטופל היום.");
   }
   setupBranch(original,"first");setupBranch(alternate,"other");showBranchInspection(null);
   bridge.addEventListener("keydown",e=>{if(e.key==="Escape"){pinnedBranch=null;showBranchInspection(null)}});
  }
  if(v.inference==="structured_case")el("p","הכיוון מחבר בין המצב, הפעולה והתוצאה שתיארתם. הקשר ביניהם והערך ללקוח הם השערה לבדיקה.",bridge,"small");
  el("p","בדקו אם זה באמת מתאר את מה שעשיתם. אפשר לתקן או לבחור כיוון אחר.",bridge,"small");
  const lossBlock=el("div",undefined,card,"atlas-loss");
  fact("מה תוכלו לעזור להם לחסוך או לשפר",v.loss,lossBlock);
  let assessment=el("p",v.assessment.reason,card,"small");
  if(transfer){
   let d=el("details",undefined,card,"transfer-compare");
   el("summary","למה אותה יכולת עשויה להתאים גם להקשר נוסף?",d);
   let pair=el("div",undefined,d,"transfer-pair");
   fact("מצב נוסף שאפשר לבדוק",transfer.scenario,pair);fact("מה משותף",transfer.shared,pair);fact("מה צריך לברר מחדש",transfer.boundary,pair);
   el("p","זו אפשרות נוספת, לא המלצה על מקצוע חדש או הוכחת ביקוש.",d,"small");
  }
  let variantArea=null;
  function refreshDirection(){
   original.classList.toggle("is-selected",!selectedTransfer);
   if(alternate)alternate.classList.toggle("is-selected",selectedTransfer);bridge.dataset.selected=selectedTransfer?"other":"first";
   if(choiceStatus)choiceStatus.textContent=selectedTransfer?"נבחר ההקשר הנוסף לבדיקה":"נבחר הכיוון הראשון לבדיקה";
   lossBlock.querySelector(".fact span").textContent=selectedTransfer?"טרם כומת הערך בהקשר החדש":v.loss;
   assessment.textContent=selectedTransfer?"העברה אפשרית: "+transfer.boundary:v.assessment.reason;
   if(variantArea)variantArea.hidden=selectedTransfer;
  }
  if(v.lexicon){const lex=el("details",undefined,card,"clarity-secondary");el("summary","הבחנה מקצועית שמאחורי הכיוון",lex);el("p",v.lexicon,lex);el("p",v.lexicalBoundary,lex,"small");}
  if(v.aiHypothesis){const ai=el("section",undefined,card,"resume-ai");el("h4","איך AI עשוי לעזור כאן?",ai);el("p",v.aiHypothesis,ai);el("p","אפשרות לבדיקה בלבד. לא זוהתה מכאן יכולת AI, ואין צורך להשתמש במידע אישי או רפואי.",ai,"small");el("h4","בדיקת הצורך לפני בנייה",ai);el("p",v.firstTest,ai);}
  let chosen=null;
  const variants=v.assessment.variants;
  if(variants.length){
   variantArea=el("div",undefined,card,"atlas-variants");
   if(fiveWins()&&variants.length<=3){const group=el("fieldset",undefined,variantArea,"five-ai");el("legend","בחרו שימוש אפשרי ב-AI (לא חובה)",group);const note=el("p","האפשרויות מבוססות על אזכור או למידה שדיווחתם. הן אינן הוכחת יכולת.",variantArea,"small");for(const x of [...variants,{id:"",label:"בלי בחירה כרגע",plan:""}]){const l=el("label",undefined,group,"five-ai-choice");const r=el("input",undefined,l);r.type="radio";r.name="five-ai-"+v.id;r.value=x.id;r.checked=!x.id;r.onchange=()=>{if(!r.checked)return;chosen=variants.find(z=>z.id===x.id)||null;note.textContent=chosen?"המקור בתיאור: "+chosen.evidence+". בדקו את השימוש לפני התחייבות.":"לא נבחר שימוש ב-AI.";};const text=el("span",undefined,l);el("strong",x.label,text);if(x.plan)el("span",x.plan,text,"small");}}else{let label=el("label","בחרו שימוש אפשרי ב-AI (לא חובה)",variantArea);
   let select=el("select",undefined,variantArea);select.id="ai-method-"+v.id;label.htmlFor=select.id;
   let none=el("option","בלי בחירה כרגע",select);none.value="";
   for(const x of variants){let opt=el("option",x.label+" — "+x.plan,select);opt.value=x.id;}
   let note=el("p","האפשרויות מבוססות על אזכור או למידה שדיווחתם. הן אינן הוכחת יכולת.",variantArea,"small");
   select.onchange=()=>{chosen=variants.find(x=>x.id===select.value)||null;note.textContent=chosen?"המקור בתיאור: "+chosen.evidence+". בדקו את השימוש לפני התחייבות.":"לא נבחר שימוש ב-AI."};}
  }
  refreshDirection();
  let judgment=null;
  if(kind!=="example"||v.inference==="resume"){
   const probe=el("details",undefined,card,"judgment-probe");if(v.inference==="resume")probe.open=true;
   el("summary","איך החלטתם מה לעשות במקרה הזה? (לא חובה)",probe);
   const question=v.judgmentPrompt||judgmentQuestion(v.id);
   let label=el("label",question,probe);label.htmlFor="judgment-"+v.id;
   judgment=el("textarea",undefined,probe);judgment.id="judgment-"+v.id;judgment.maxLength=500;
   judgment.placeholder="מקרה אחד, במילים שלכם. אפשר גם לומר שאינכם יודעים.";
   el("p","מה שבדקתם או הבחנתם בו בפועל, בלי שמות או מידע חסוי. התשובה תצורף לכיוון שתבחרו כקריטריון אפשרי לבדיקה, לא כיכולת מוכחת.",probe,"small");
  }
  let row=el("div","",card,"row");
  const ownNext=button("זה מתאים לי, לבדוק הצעה",()=>{const selected=selectedTransfer?transferCandidate(v)||v:v;J=valueSeed(selected,selectedTransfer?null:context);if(judgment?.value.trim()){J.judgmentQuestion=v.judgmentPrompt||judgmentQuestion(v.id);J.judgmentAnswer=judgment.value.trim().slice(0,500);}if(chosen&&!selectedTransfer){J.aiUse=chosen.plan;J.ai=chosen.label;}if(selectedTransfer)J.transferBoundary=selected.transferBoundary;commitOwnership(ownership,valid);show(journey)},row,"primary");
  if(ownership)ownership.bind(ownNext);
  let d=el("details",undefined,card,"value-explanation-toggle");el("summary","איך הגענו לזה?",d);renderValueExplanation(v,d);
  button("זה לא מתאר את מה שעשיתי",()=>{researchEvent("ownership","reject");rejectedValue.push(v.id);show(context?openFromCase:results)},card,"text-action");
 }
 const resumeItems=valid.filter(v=>v.inference==="resume");
 if(resumeItems.length||uxPilot()){
  // One active proposal. The complete candidate set remains available on request.
  // Display order is not a business ranking and inspection never commits a choice.
  wrap.classList.add("quiet-discovery");p.dataset.designView="resume";
  const stage=el("section",undefined,wrap,"quiet-stage"),nav=el("details",undefined,wrap,"quiet-alternatives");
  const summary=el("summary","לראות עוד כיוונים ("+(valid.length-1)+")",nav);
  const list=el("div",undefined,nav,"quiet-alternative-list");
  let current=uxPilot()?valid[0]:resumeItems[0],drafts=new Map();
  function render(v,focus=false){
   current=v;stage.replaceChildren();stage.dataset.candidate=v.id;const trace=uxPilot()?captureInferenceTrace(v):null;
   const top=el("p","כיוון אפשרי מתוך הניסיון שלכם",stage,"quiet-eyebrow");
   const source=el("div",undefined,stage,"quiet-source");if(uxPilot()){source.id="ux-discovery-source";uxCue(source,"מתוך מה שסיפרתם · דיווח עצמי","evidence","source");}
   if(uxPilot())el("p",trace.evidence||"לא זוהה קטע מקור מפורש.",source,"ux-source-text");else fact("מקור בתיאור שלכם (דיווח עצמי)",v.evidence?.join(" · ")||v.span,source);
    const visibleBridge=!uxPilot()&&(fiveWins()||new URLSearchParams(location.search).get("bridge")==="1") && Boolean(v.mechanism);
    if(visibleBridge){const bridge=el("div",undefined,source,"quiet-bridge");fact("דרך עבודה אפשרית",v.mechanism,bridge);}
   const ownPanel=uxPilot()?el("details",undefined,stage,"quiet-correction"):source;if(uxPilot())el("summary","לדייק את ההבחנה במילים שלי",ownPanel);
   const ownership=ownershipEnabled()?ownershipControl(ownPanel,v):null;
   const reveal=el("div",undefined,stage,"quiet-reveal");if(uxPilot())uxCue(reveal,"היכולת שזוהתה כאפשרית","direction","direction");
   const h=el("h3",v.title,reveal,"quiet-title");h.tabIndex=-1;
   if(uxPilot()){const transition=el("div",undefined,reveal,"ux-capability-to-offer");uxIcon(transition,"direction");el("span","מהיכולת לתוצר אפשרי",transition);}el("p",v.deliverable,reveal,"quiet-offer");
   el("p",(uxPilot()?"למי זה עשוי לעזור: ":"למי אפשר לבדוק: ")+v.buyer,reveal,"quiet-buyer");
   el("p","השערה לבדיקה, לא ביקוש או יכולת שאומתו.",reveal,"quiet-boundary");
   if(uxPilot()){stage.insertBefore(reveal,source);source.dataset.connected="true";const jump=el("a","על סמך מה הצענו את הכיוון?",reveal,"ux-source-jump");jump.href="#ux-discovery-source";jump.onclick=e=>{e.preventDefault();source.tabIndex=-1;source.focus({preventScroll:true});source.scrollIntoView({block:"nearest"});};stage.append(ownPanel);renderInferenceBridge(source,trace);}
   const probe=el(uxPilot()?"details":"div",undefined,stage,"quiet-question");if(uxPilot())el("summary","שאלה נוספת שיכולה לדייק את הכיוון (לא חובה)",probe);
   const question=v.judgmentPrompt||judgmentQuestion(v.id);
   let l=el("label",question,probe);l.htmlFor="quiet-answer";
   const t=el("textarea",undefined,probe);t.id="quiet-answer";t.maxLength=500;t.value=drafts.get(v.id)?.answer||"";t.placeholder="אפשר לענות בקצרה או להמשיך בלי תשובה.";t.rows=3;
   t.oninput=()=>{const d=drafts.get(v.id)||{};d.answer=t.value;drafts.set(v.id,d);};
   const row=el("div",undefined,stage,"quiet-actions");if(uxPilot())stage.insertBefore(row,ownPanel);
   const next=button(uxPilot()?"לסכם את הכיוון":"לבדוק את הכיוון הזה",()=>{J=valueSeed(v,uxPilot()?context:null);if(uxPilot())J.uxProvenance=kind==="example"?"example":context?"local":modelFor(input)?"model":"local";const d=drafts.get(v.id)||{};if(t.value.trim()){J.judgmentQuestion=question;J.judgmentAnswer=t.value.trim().slice(0,500);}if(d.ai){J.aiUse=d.ai.plan;J.ai=d.ai.label;}const provenance=J.uxProvenance;commitOwnership(ownership,valid);if(uxPilot()){J.uxProvenance=J.ownershipStatus==="reframed"?"revised":provenance;J.uxTrace=J.ownershipStatus==="reframed"?null:trace;}openDecision()},row,"primary");
   if(ownership)ownership.bind(next);
   const more=el("details",undefined,stage,"quiet-evidence");
   el("summary",uxPilot()?"איך AI יכול לעזור ומה עוד כדאי לבדוק?":"למה הצענו את זה, ואיך AI יכול לעזור?",more);
   if(v.mechanism&&!visibleBridge&&!uxPilot())fact("דרך עבודה אפשרית",v.mechanism,more);
   if(v.lexicon)fact("הבחנה מקצועית",v.lexicon,more);
   if(v.lexicalBoundary)el("p",v.lexicalBoundary,more,"small");
   if(v.aiHypothesis){fact("שימוש אפשרי ב-AI",v.aiHypothesis,more);el("p","לא זוהתה מכאן יכולת AI. אין להשתמש במידע אישי או רפואי.",more,"small");}
   if(v.assessment.variants.length){
    if(fiveWins()&&v.assessment.variants.length<=3){const group=el("fieldset",undefined,more,"five-ai");el("legend","שימוש אפשרי ב-AI (לא חובה)",group);for(const x of [...v.assessment.variants,{id:"",label:"בלי בחירה",plan:""}]){const l=el("label",undefined,group,"five-ai-choice");const r=el("input",undefined,l);r.type="radio";r.name="five-ai";r.value=x.id;r.checked=(drafts.get(v.id)?.ai?.id||"")===x.id;r.onchange=()=>{if(!r.checked)return;const d=drafts.get(v.id)||{};d.ai=v.assessment.variants.find(z=>z.id===x.id)||null;drafts.set(v.id,d);};const text=el("span",undefined,l);el("strong",x.label,text);if(x.plan)el("span",x.plan,text,"small");}}else{const label=el("label","שימוש אפשרי ב-AI (לא חובה)",more),select=el("select",undefined,more);select.id="quiet-ai";label.htmlFor=select.id;
    el("option","בלי בחירה",select).value="";
    for(const x of v.assessment.variants)el("option",x.label+" · "+x.plan,select).value=x.id;
    select.value=drafts.get(v.id)?.ai?.id||"";
    select.onchange=()=>{const d=drafts.get(v.id)||{};d.ai=v.assessment.variants.find(x=>x.id===select.value)||null;drafts.set(v.id,d);};}
   }
   fact("מה לבדוק לפני בנייה",v.firstTest||"בררו אם המצב חוזר אצל אדם אחד מהקהל.",more);
   if(uxPilot()){const transfer=transferHypothesis(v);if(transfer){const extra=el("details",undefined,stage,"quiet-evidence");el("summary","לבדוק את אותה יכולת בהקשר נוסף",extra);fact("תוצר אפשרי",transfer.deliverable,extra);fact("קהל אפשרי",transfer.buyer,extra);fact("מה צריך לברר",transfer.boundary,extra);button("לבחון את ההקשר הנוסף",()=>{const candidate=transferCandidate(v);if(!candidate)return;J=valueSeed(candidate);J.transferBoundary=candidate.transferBoundary;J.uxProvenance=kind==="example"?"example":"local";J.uxTrace=captureInferenceTrace(candidate);openDecision()},extra,"secondary");}}
   if(v.metric)fact("מדד אפשרי",v.metric,more);
   button("זה לא מתאר את מה שעשיתי",()=>{researchEvent("ownership","reject");rejectedValue.push(v.id);show(context?openFromCase:results)},stage,"text-action quiet-reject");
   list.replaceChildren();
   for(const other of valid.filter(x=>x.id!==v.id))button(other.title,()=>{nav.open=false;render(other,true)},list,"text-action");
   nav.hidden=valid.length<2;
   if(focus){h.focus({preventScroll:true});stage.scrollIntoView({block:"start"});}
  }
  render(current);
  const unmapped=context?"":unresolvedResumeAction(raw,items);
  if(unmapped){const d=el("details",undefined,wrap,"quiet-evidence");el("summary","לדייק פעולה נוספת מהניסיון",d);fact("פעולה שעדיין לא קיבלה כיוון",unmapped,d);el("p","איזו החלטה קיבלתם בעצמכם בפעולה הזאת, ועל סמך מה?",d);button("לתאר מקרה אחד",()=>show(guidedCase),d,"text-action");}
  return true;
 }
 add(valid[0],wrap,true);
 if(!context&&!recallUsed&&kind!=="example"&&valid.length&&transferHypothesis(valid[0])){const d=el("details",undefined,wrap,"recall-more");el("summary","נזכרתם בעוד משהו שעשיתם?",d);el("p",transferHypothesis(valid[0]).recall,d);let lab=el("label","מקרה נוסף, אם עולה לכם (לא חובה, ללא פרטים מזהים)",d);lab.htmlFor="recall-extra";let t=el("textarea",undefined,d);t.id="recall-extra";t.maxLength=500;let note=el("p","",d,"small");note.setAttribute("aria-live","polite");button("לבדוק אם זה מוסיף כיוון",()=>{const extra=t.value.trim();const gains=recallGain(input,extra);if(!gains.length){note.textContent="לא זוהתה יכולת נוספת מהתיאור הזה. אפשר להמשיך בכיוון הקיים או לתאר מקרה אחר.";return;}recallAnchor=valid[0].id;input+="\n"+extra;recallUsed=true;hits=[...extract(input,G),...graphExtract(input,true)];ah=extract(input,A,true);s=hits.filter(x=>x.status!=="unknown").map(x=>x.id);a=ah.filter(x=>x.status==="mentioned"&&x.strength>=3).map(x=>x.id);show(results);},d,"secondary");}
 if(valid.length>1){let more=el("details",undefined,wrap,"additional-directions");el("summary","עוד כיוונים לבדיקה ("+(valid.length-1)+")",more);for(const v of valid.slice(1))add(v,more);}
 const unmapped=!context?unresolvedResumeAction(raw,items):"";
 if(unmapped){const d=el("details",undefined,wrap,"clarity-secondary");el("summary","פעולה נוספת שעוד לא קיבלה כיוון",d);fact("מה מופיע בתיאור",unmapped,d);el("p","איזו החלטה קיבלתם בעצמכם בפעולה הזאת, ועל סמך מה? תיאור של מקרה אחד יכול לעזור להבחין בין יכולות שונות.",d);button("לתאר מקרה מהפעולה",()=>show(guidedCase),d,"secondary");}
 if(all.some(v=>v.assessment.status==="excluded"))el("p","כיוונים ללא עיגון מספיק לא הוצגו. אפשר לתאר מקרה נוסף.",wrap,"small");
 return true;
};const valueProbe=function valueProbe(q,j){
 let d=el("details",undefined,q,"value-probe");el("summary","לחדד את הערך העסקי (לא חובה)",d);
 el("p","לפני שמעריכים מחיר, כדאי להבין מי סופג את המחיר של הבעיה ומה השתנה בעבודה שלכם.",d);
 const fields=[["lossOwner","מי מאבד זמן, כסף או משאבים כשהבעיה לא מטופלת?"],["alternative","איך הם פותרים את זה היום? מה עשוי להשתנות עם התוצר שלכם?"],["valueEvidence","מה ראיתם בפועל? אפשר לציין תוצאה, זמן או כמות, אם ידועים."]];
 for(const [key,label] of fields){let l=el("label",label,d);l.htmlFor="value-"+key;let t=el("textarea",undefined,d);t.id="value-"+key;t.maxLength=600;t.value=j[key]||"";t.oninput=()=>{j[key]=t.value;j.outreach=null;};}
 if(j.valueMetric)el("p","מדד אפשרי לבדיקה: "+j.valueMetric+". אין צורך להמציא מספר.",d,"small");
 if(j.combination){
 el("h3","האם החיבור באמת נותן יתרון?",d);el("p",j.combination,d);
 for(const [k,lbl] of [["alternativeA","מי שמכיר רק את התחום הראשון: מה הוא היה מתקשה לספק?"],["alternativeB","מי שמכיר רק את התחום השני: מה הוא היה מתקשה לספק?"]]){let l=el("label",lbl,d);l.htmlFor="value-"+k;let t=el("textarea",undefined,d);t.id="value-"+k;t.maxLength=600;t.value=j[k]||"";t.oninput=()=>j[k]=t.value;}
 el("p","גם אם נמצאו שני הבדלים, עדיין צריך לבדוק ביקוש משלם לפני שקוראים לזה בידול.",d,"small");
 }
};const OUTCOMES=[{"id":"choose","label":"עזרתי למישהו לבחור אפשרות מתאימה","cue":"בחיר|לבחור|מתאי[םמ]|בירו[ר]|מברר|מוצא|מוצאת|העדפ|תקציב|אפשרוי|אילוצ|סגנון"},{"id":"balance","label":"התאמתי כמויות או משאבים כדי לצמצם חוסרים ובזבוז","cue":"כמוי|מלאי|רכש|להזמין|מדפים|נשאר|עודפ|בזבוז|חוסר|לזרוק|קנו|הזמנות"},{"id":"prepare","label":"הכנתי אנשים מראש או עדכנתי אותם כדי שידעו מה לעשות","cue":"הכנה|לפני|עדכונ|הודע|סטטוס|הקלט|להביא|הגיע|מחכה|שאלות מקדימות|מרואיינ"},{"id":"monitor","label":"זיהיתי טעויות, פערים או דברים שדרשו טיפול","cue":"חריג|פער|ליקוי|ליקויים|כפילות|רשימ|דחוף|טעות|בדק|מסמנ|סימנ"},{"id":"knowledge","label":"ארגנתי ידע או תשובות שאנשים היו צריכים שוב ושוב","cue":"תשובות|מדריך|ידע|שאלות|וותיק|מומח|מסמך"},{"id":"practice","label":"בניתי תרגול שעזר לאנשים ללמוד לבצע משהו","cue":"תרגיל|תרגול|תרחיש|הדרכ|סימולצי"},{"id":"explain","label":"הפכתי דבר מורכב למובן יותר","cue":"הסבר|תמונ|דוגמא|נוהל|להבין|הבינו|מורכב|שרטוט"},{"id":"coordinate","label":"תיאמתי בין אנשים או משימות כדי שהעבודה תתקדם","cue":"תיאמ|תיאום|גורמ|קבלן|צוות|שלב|אחריות|עיכוב|משימות"}];let clarifySkipped=false;const ownershipConcern=function ownershipConcern(raw){
 const t=String(raw||"");
 return !!explicitSpeechRepair(t)||!!illustrativeSpeech(t)||/(?:חבר(?:ה)?|שות[ףפ](?:ה)?|מנהל(?:ת)?|מדרי[ךכ](?:ה)?|עמית(?:ה)?|אחראי(?:ת)?)\s+שלי|(?:ראיתי|צפיתי)\s+(?:איך|את|כיצד)|(?:רוצה|מתכוונ[תן]?)\s+(?:להגיד|לכתוב|לטעון)|(?:לא|טרם|עוד לא|עדיין לא)\s+(?:עשיתי|בניתי|הכנתי|ניסיתי|ביצעתי|יצרתי|הפקתי|התנסיתי|משהו שעשיתי)|(?:בעצם|למעשה)\s+(?:זה|הוא|היא)|(?:הוא|היא)\s+(?:עשה|עשתה|בנה|בנתה|כתב|כתבה|הכין|הכינה)|(?:רק הייתי|רק צפיתי|רק ראיתי)|(?:איך|כיצד)\s+(?:המדרי[ךכ](?:ה)?|המנהל(?:ת)?|השות[ףפ](?:ה)?)/.test(t);
};
// Explicit retractions are ambiguous until repaired by the person. A marker
// alone (including כלומר/כאילו) is never evidence of agency or its absence.
function explicitSpeechRepair(raw){
 const t=String(raw||"");
 return /(?:^|[\s,.!?;])(?:בעצם|למעשה|סליחה|רגע)\s*[,：:\-–]*\s*לא(?=\s*(?:[.!?;,]|$)|\s+(?:אני|עשיתי|בניתי|הכנתי|כתבתי|אספתי|הפכתי|ביצעתי|הדרכתי|ניהלתי|הובלתי|יצרתי|פיתחתי|הסברתי|בדקתי|תיאמתי)(?=[\s,.!?;]|$))/.exec(t);
}
// An illustrative frame can describe either a real or imagined episode.
// Abstain from treating it as performed experience until the user confirms.
function illustrativeSpeech(raw){
 return /(?:^|[\s,.!?;])(?:לצורך העניין|בוא(?:י)? נגיד|נניח)(?=[\s,.:!?;]|$)/.exec(String(raw||""));
}
// Exact-source draft for one explicitly ordered episode, never a new inference.
// Keep punctuation/newlines in each source span, and avoid guessing references.
function structuredSpokenCase(raw){
 const t=String(raw||"");
 if(ownershipConcern(t))return null;
 const pieces=(t.match(/[^.!?;\n]+[.!?]?/g)||[]).map(x=>x.trim()).filter(Boolean);
 if(pieces.length!==3||pieces.some(x=>x.length>1500||/[?"״]/.test(x)))return null;
 const [before,action,after]=pieces;
 if(!/^(?:לפני כן|לפני זה|בהתחלה|המצב לפני כן|המצב לפני)(?=[\s,:]|$)/.test(before)||!/^(?:אחר כך|לאחר מכן|בעקבות זאת|בעקבות זה|בסוף המקרה)(?=[\s,:]|$)/.test(after))return null;
 if(!/^(?:אני\s+)?(?:אספתי|ריכזתי|הכנתי|כתבתי|בניתי|יצרתי|הדרכתי|ניהלתי|הובלתי|פיתחתי|תיאמתי|הסברתי|בדקתי|השוויתי|שלחתי|עזרתי|התאמתי|הפכתי|זיהיתי|הטמעתי|ליוויתי|שקלתי|מדדתי|שייפתי|חתכתי|תיקנתי)(?=[\s,.!?;]|$)/.test(action)||!everydayEpisode(action,[]))return null;
 return {before,action,after};
}
function spokenReview(raw){
 const t=String(raw||"");
 const repair=explicitSpeechRepair(t);
 if(repair){
  const from=Math.max(0,repair.index-260),to=Math.min(t.length,repair.index+repair[0].length+160);
  return {kind:"repair",excerpt:t.slice(from,to),clipped:from>0||to<t.length,action:""};
 }
 const example=illustrativeSpeech(t);
 if(example){
  const from=Math.max(0,example.index-100),to=Math.min(t.length,example.index+260);
  return {kind:"example",excerpt:t.slice(from,to),clipped:from>0||to<t.length,action:""};
 }
 if(!ownershipConcern(t)){
  const draft=structuredSpokenCase(t);
  return draft?{kind:"case",excerpt:t,clipped:false,action:draft.action,draft}:null;
 }
 // A separately stated action can be selected as a draft for clarification,
 // not automatically promoted to an inferred capability. Do not pick among
 // multiple candidates or infer the referent of a correction.
 const sentences=(t.match(/[^.!?;\n]+[.!?]?/g)||[]).map(x=>x.trim());
 const candidates=sentences.filter(x=>x.length<=1500&&/^(?:אני\s+)?(?:אספתי|ריכזתי|הכנתי|כתבתי|בניתי|יצרתי|הדרכתי|ניהלתי|הובלתי|פיתחתי|תיאמתי|הסברתי|בדקתי|השוויתי|שלחתי|עזרתי|התאמתי|הפכתי|זיהיתי|הטמעתי|ליוויתי)(?=[\s,.!?;]|$)/.test(x)&&everydayEpisode(x,[])&&!/(?:בעצם|למעשה|סליחה|רגע|אבל לא|לא אני)/.test(x));
 if(candidates.length!==1)return null;
 return {kind:"mixed",excerpt:candidates[0],clipped:false,action:candidates[0]};
}
const discoveryRoute=function discoveryRoute(raw){
 const m=modelFor(raw);if(m)return m.items.length?"direct":"clarify";
 return !ownershipConcern(raw)&&deriveValue(raw).length?"direct":"clarify";
};const questionOptions=function questionOptions(raw){
 const t=String(raw||"");
 return OUTCOMES.map((o,i)=>({o,i,score:(t.match(new RegExp(o.cue,"g"))||[]).length})).sort((a,b)=>b.score-a.score||a.i-b.i).map(x=>x.o);
};const selectedValue=function selectedValue(id,raw){
 const m=VREL.find(x=>x.id===id),o=OUTCOMES.find(x=>x.id===id);if(!m||!o)return null;
 const domain=VDOM.find(x=>new RegExp(x.cue).test(raw));
 return {id:m.id,title:m.label,span:"בחירה מפורשת של המשתמש: "+o.label,buyer:domain?.buyer||m.buyer,pain:m.pain,deliverable:m.output+(domain?" בהקשר של "+domain.name:""),metric:m.metric,loss:m.loss,context:domain?.name||"",type:"single",evidence:[],reported:true};
};const explicitSeed=function explicitSeed(v){
 let j=valueSeed(v);j.origin="confirmed";j.source=v.span;j.valueEvidence="בחירה עצמית של סוג הפעולה; טרם תואר מקרה או תוצאה.";return j;
};const clarification=function clarification(){
 intro.hidden=true;p.classList.add("results");p.replaceChildren();
 el("p","שאלה אחת כדי לדייק",p,"kicker");
 el("h2","איזו פעולה כבר עשיתם בעצמכם?");clarityLens("clarify");if(modelUnavailable)el("p",modelCancelled?"בחרתם להמשיך מקומית. נבדוק את התיאור לפי כללים בדפדפן.":"Claude לא זמין כרגע. נמשיך לפי כללים מקומיים, בלי להציג את התוצאה כאילו התקבלה מהמודל.",p,"small");
 el("p",modelFor(input)?.reason?modelFor(input).reason:ownershipConcern(input)?"בתיאור שלכם ייתכן שחלק מהפעולות שייכות למישהו אחר או שנלמדו בקורס. בחרו רק פעולה שביצעתם בעצמכם.":"עוד לא זיהינו מספיק בבירור מה השתנה בזכות העבודה שלכם. בחרו פעולה אחת שאתם מזהים מתוך הניסיון שלכם.");
 const review=spokenReview(input);
 if(review){
  const d=el("section",undefined,p,"spoken-review next");
  el("h3",review.kind==="repair"?"נדמה שתיקנתם חלק מהתיאור":review.kind==="example"?"האם זה קרה בפועל?":review.kind==="case"?"כבר תיארתם מקרה שלם":"ייתכן שתיארתם גם פעולה שלכם",d);
  fact(review.clipped?"קטע מהתיאור המקורי":"מתוך התיאור שלכם",review.excerpt,d);
  el("p",review.kind==="repair"?"מה עשיתם בעצמכם אחרי התיקון? נשתמש רק במה שתאשרו, בלי להסיק מהאמירה הקודמת.":review.kind==="example"?"ייתכן שזו דוגמה להמחשה. אם זה מקרה אמיתי, דייקו מה עשיתם בעצמכם.":review.kind==="case"?"אפשר להעביר את שלושת המשפטים כמו שהם, לבדוק ולתקן אותם במקום לכתוב שוב.":"האם זו פעולה שביצעתם בעצמכם? אפשר להשתמש במשפט כנקודת התחלה ולתקן אותו.",d);
  button(review.kind==="repair"?"לדייק את הפעולה שלי":review.kind==="example"?"לתאר מה קרה בפועל":review.kind==="case"?"להמשיך מהמקרה שכבר תיארתי":"להשתמש במשפט כטיוטה למקרה",()=>{if(review.draft){if(!caseDraft(caseData).complete||caseData.action!==review.action)Object.assign(caseData,{...review.draft,buyer:"",own:""});}else if(caseData.action!==review.action)Object.assign(caseData,{before:"",action:review.action,after:"",buyer:"",own:""});show(guidedCase)},d,"primary");
  el("p","עדיין לא הסקנו מכך יכולת, תוצאה או ביקוש.",d,"small");
 }
 const unresolved=unresolvedResumeAction(input,[]);if(unresolved&&!review){const d=el("section",undefined,p,"resume-ai");fact("פעולה שדורשת בירור",unresolved,d);el("p","איזו החלטה קיבלתם בעצמכם בפעולה הזאת, ועל סמך מה?",d);button("לתאר מקרה אחד מהפעולה",()=>show(guidedCase),d,"secondary");}
 const opts=questionOptions(input);
 let first=el("section","",p,"clarify-options");
 function add(o,par){button(o.label,()=>{let v=selectedValue(o.id,input);if(v){show(()=>confirmedDirection(v))}},par,"secondary");}
 if(!review)for(const o of opts.slice(0,3))add(o,first);
 let more=el("details",undefined,p,"optional-help");el("summary","אפשרויות נוספות",more);let rest=el("div","",more,"clarify-options");for(const o of (review?opts:opts.slice(3)))add(o,rest);
 let actions=el("div","",p,"row");button("אף אחת לא מתאימה, אתאר מקרה אחד",()=>{clarifySkipped=true;show(guidedCase)},actions,"text-action");
 button("אין לי עדיין מקרה או ניסיון כזה",()=>show(noExperience),actions,"text-action");
 let original=el("details",undefined,p,"original-text");el("summary","הטקסט שסיפרתם",original);el("p",input,original,"quote");
 button("לחזור לעריכת התיאור",()=>show(start),p,"text-action");renderFieldReport(p,"offer",{fieldStatus:""});optionalHelp();foldRest("הטקסט שסיפרתם ועזרה");
};const confirmedDirection=function confirmedDirection(v){
 intro.hidden=true;p.classList.add("results");p.replaceChildren();
 el("p","כיוון לפי הבחירה שלכם",p,"kicker");el("h2",v.title);clarityLens("confirmed");
 el("p","בחרתם פעולה שעשיתם בעצמכם. הנה כיוון לבדיקה, לא קביעה שהיכולת הוכחה או שקיים ביקוש.");
 let c=el("section","",p,"journey-summary");fact("מה אפשר להציע",v.deliverable,c);fact("למי לבדוק",v.buyer,c);fact("מה עשוי להיות הערך",v.loss,c);fact("מה אפשר למדוד",v.metric,c);
 let row=el("div","",p,"row");button("להמשיך עם הכיוון הזה",()=>{J=explicitSeed(v);openDecision()},row,"primary");button("לבחור פעולה אחרת",()=>show(clarification),row,"text-action");
 button("לדייק עם מקרה אמיתי",()=>{clarifySkipped=true;show(guidedCase)},p,"text-action");optionalHelp();
};const noExperience=function noExperience(){
 intro.hidden=true;p.classList.add("results");p.replaceChildren();el("p","אפשר להתחיל גם בלי ניסיון ב-AI",p,"kicker");el("h2","הצעד הבא הוא למצוא מקרה קטן שאפשר לבדוק");clarityLens("noExperience");
 el("p","לא נמליץ על שירות כאילו כבר ביצעתם אותו. חשבו על משימה מעבודה קודמת, התנדבות או לימודים שביצעתם בעצמכם. גם משימה קטנה מספיקה.");
 button("לתאר משימה אחת שעשיתי",()=>{clarifySkipped=true;show(guidedCase)},p,"primary");button("לחזור לבחירה",()=>show(clarification),p,"text-action");renderFieldReport(p,"offer",{fieldStatus:""});optionalHelp();foldRest("עזרה");
};const p=document.querySelector('#panel'),intro=document.querySelector('#intro');let input='',kind='description',hits=[],ah=[],s=[],a=[],chosen=null,answer=null,skip=[],goal='';function el(t,v,par=p,c=''){let e=document.createElement(t);e.className=c;if(v!==undefined)e.textContent=v;par.append(e);return e}function button(t,f,par=p,c=''){let b=el('button',t,par,c);b.type='button';b.onclick=f;return b}function link(t,url,par=p){let l=el('a',t,par);l.href=url;l.target='_blank';l.rel='noopener noreferrer';return l}// Clarity Lens: navigational state, never a score or estimate of business success.
let previousClaritySlot=null,previousClarityView="";
const clarityLabels=["ניסיון","שירות","קהל","צעד הבא"];
const clarityCopy={
 input:[0,"תארו משימה אחת",""],direction:[0,"כתבו מה אתם רוצים להציע",""],case:[0,"חברו מצב, פעולה ותוצאה",""],clarify:[0,"בחרו פעולה שביצעתם",""],noExperience:[0,"מצאו משימה אחת",""],caseResult:[1,"בדקו איפה עוד הניסיון יכול לעזור",""],results:[1,"בחרו כיוון שתרצו לבדוק",""],confirmed:[1,"בדקו אם הכיוון מתאים לכם",""],
 offer:[1,"הגדירו תוצר ומצב שהוא ישפר",""],support:[1,"בחרו על מה תוכלו להסתמך",""],buyer:[2,"בחרו אדם או סוג עסק",""],access:[2,"בדקו אם יש דרך להגיע אליו",""],demand:[2,"בחרו מה קרה בפועל",""],ability:[2,"בדקו מה תוכלו לספק",""]
};
function claritySnapshot(view,j=null){
 const base=[["unknown","טרם תואר"],["unknown","טרם נבחר"],["unknown","טרם הוגדר"],["unknown","טרם נקבע"]];
 let slot=clarityCopy[view]?.[0]??3,focus=clarityCopy[view]?.[1]||"הצעד הבא שלכם";
 if(!j){
  if(["results","confirmed","caseResult"].includes(view)){base[0]=["reported","תיאור או בחירה"];if(view!=="caseResult")base[1]=["candidate","כיוון לבדיקה"];}
  if(view==="input"&&input.trim())base[0]=["reported","תיאור הוזן"];
 }else{
  if(supportBasis(j))base[0]=["reported","סיפרתם על ניסיון"];
  else if(j.supportMode==="explore")base[0]=["bypass","בירור לפני הצעה"];
  else if(j.supportMode==="practice")base[0]=["candidate","בדיקה נדרשת"];
  if(j.confirmed&&view!=="offer")base[1]=["reported","נבחר לבדיקה"];
  else if(j.deliverable.trim())base[1]=["candidate",j.pain.trim()?"טיוטה לבדיקה":"תוצר בלבד"];
  if(j.supportMode==="practice")base[2]=["bypass","לא נדרש כעת"];
  else if(buyerSpecified(j)){base[2]=j.access==="none"?["candidate","אין קשר נגיש"]:j.access==="intro"?["reported","קשר מתווך"]:j.access==="direct"?["reported","קשר מדווח"]:["candidate","קהל אפשרי"];}
  if(view==="ready"){const o=journeyOutput(j);base[3]=["candidate",({practice:"בדיקת תוצר",locate:"איתור קשר",intro:"בקשת היכרות",discovery:"בירור צורך",pilot:"בדיקת פיילוט"})[o.mode]||"צעד לבדיקה"];focus=o.review?"בדקו מה קרה בפנייה":o.mode==="practice"?"הכינו דוגמה קטנה":o.mode==="locate"?"מצאו אדם מתאים":o.mode==="intro"?"בקשו היכרות בהסכמה":o.mode==="pilot"?"בדקו מה כלול ומתי זה גמור":"בררו צורך אמיתי";}
 }
 if(view==="offer"&&j?.purpose==="offer"&&j.deliverable.trim()&&j.pain.trim())focus="אפשר לשמור טיוטת שירות";
 return {slot,focus,base};
}
const lensLine=state=>uxPilot()?"עכשיו: "+state.focus:"שלב "+(state.slot+1)+" מתוך "+clarityLabels.length;
function clarityLens(view,j=null,after=null){
 const state=claritySnapshot(view,j);
 const lens=el("section",undefined,p,"clarity-lens");p.dataset.designView=view;lens.dataset.view=view;lens.dataset.slot=String(state.slot);
 lens.setAttribute("aria-label","מפת ההתמצאות: מה ידוע ומה בודקים");
 const line=el("div",undefined,lens,"clarity-caption");el("span",lensLine(state),line,"clarity-now");
 const compact=uxPilot();
 const context=el(compact?"details":"div",undefined,lens,"clarity-context");
 if(compact)el("summary","מה כבר ידוע?",context);
 const rail=el("ol",undefined,context,"clarity-track");
 const marker=el("span",undefined,context,"clarity-cursor");marker.setAttribute("aria-hidden","true");
 for(let i=0;i<state.base.length;i++){const [status,label]=state.base[i],node=el("li",undefined,rail,"clarity-node");node.dataset.status=status;if(i===state.slot)node.setAttribute("aria-current","step");el("span",clarityLabels[i],node,"clarity-name");el("span",label,node,"clarity-state");}
 if(previousClarityView!==view&&new URLSearchParams(location.search).get("atlas")!=="static"){
  lens.classList.add("clarity-shift");lens.dataset.from=String(previousClaritySlot??state.slot);
 }
 previousClaritySlot=state.slot;previousClarityView=view;
 if(!uxPilot()&&!j&&["results","case","caseResult","confirmed","clarify","noExperience","resume"].includes(view)){
  button("חזרה",()=>show(view==="caseResult"?guidedCase:view==="confirmed"?clarification:start),lens,"text-action p0-back");
 }
 if(!uxPilot())p.prepend(lens);else if(after)after.after(lens);
 return lens;
}
function refreshJourneyLens(view,j){const lens=p.querySelector(".clarity-lens");if(!lens)return;const state=claritySnapshot(view,j);lens.querySelector(".clarity-now").textContent=lensLine(state);[...lens.querySelectorAll(".clarity-node")].forEach((node,i)=>{const [status,label]=state.base[i];node.dataset.status=status;node.querySelector(".clarity-state").textContent=label;});}
// Inspection is UI-only: pointer/focus/tap never writes to a journey or chooses a direction.
function bindInspection(target,onInspect,onClear,spotlight=false){
 let hover=false,focus=false,frame=0,last=null;
 const clear=()=>{if(!hover&&!focus)onClear()};
 target.addEventListener("pointerenter",e=>{if(e.pointerType!=="mouse")return;hover=true;onInspect()});
 target.addEventListener("pointerleave",()=>{hover=false;clear()});
 target.addEventListener("focusin",()=>{focus=true;onInspect()});
 target.addEventListener("focusout",e=>{if(target.contains(e.relatedTarget))return;focus=false;clear()});
 target.addEventListener("keydown",e=>{if(e.key==="Escape"){hover=false;focus=false;onClear()}});
 if(spotlight&&matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)").matches&&new URLSearchParams(location.search).get("atlas")!=="static"){
  target.classList.add("pointer-surface");
  target.addEventListener("pointermove",e=>{if(e.pointerType!=="mouse")return;last=[e.clientX,e.clientY];if(frame)return;frame=requestAnimationFrame(()=>{frame=0;if(!target.isConnected||!last)return;const r=target.getBoundingClientRect();target.style.setProperty("--pointer-x",Math.max(0,Math.min(100,(last[0]-r.left)/Math.max(r.width,1)*100))+"%");target.style.setProperty("--pointer-y",Math.max(0,Math.min(100,(last[1]-r.top)/Math.max(r.height,1)*100))+"%");});});
  target.addEventListener("pointerleave",()=>{last=null;if(frame){cancelAnimationFrame(frame);frame=0;}});
 }
}
function inspectJourneyChoice(target,key,val,j,also={}){
 const lens=p.querySelector(".clarity-lens");if(!lens)return;
 // Same transition rules as the real choice, applied only to a disposable copy.
 const hypothetical={...j};chooseAnswer(hypothetical,key,val,also);
 const next=nextGap(hypothetical),snapshot=claritySnapshot(next,hypothetical);
 const consequence=snapshot.focus;
 el("p","בהמשך: "+consequence,target,"choice-consequence");
 const clear=()=>{delete lens.dataset.inspect;target.classList.remove("is-inspecting")};
 bindInspection(target,()=>{lens.dataset.inspect=String(snapshot.slot);target.classList.add("is-inspecting")},clear);
}
function bindEntryInspection(){
 const hero=document.querySelector("#intro");if(hero.dataset.inspectionBound)return;hero.dataset.inspectionBound="true";
 for(const [id,mode] of [["route-discover","discover"],["route-existing","existing"]]){
  const target=document.getElementById(id);
  bindInspection(target,()=>{hero.dataset.inspect=mode},()=>{if(hero.dataset.inspect===mode)delete hero.dataset.inspect},true);
 }
}
function resetClarity(){previousClaritySlot=null;previousClarityView="";delete intro.dataset.inspect;}
function markInputReady(lens,value){const node=lens.querySelector(".clarity-node");const has=!!value.trim();node.dataset.status=has?"reported":"unknown";node.querySelector(".clarity-state").textContent=has?"תיאור הוזן":"טרם תואר";}
function show(f){p.hidden=false;if(uxPilot()){delete p.dataset.designView;delete p.dataset.decisionComplete;}f();if(uxPilot()&&!p.hidden)renderJourneyShell();if(!p.hidden&&researchEnabled()){researchEvent("screen",f===journey&&J?nextGap(J):f===results?"results":f===start?"input":"other");researchPanel();}if(p.hidden){delete p.dataset.designView;document.querySelector('#hero-title')?.focus();document.querySelector('#main-content').scrollIntoView({block:'start'});}else{const heading=uxPilot()?(p.querySelector(".quiet-title")||p.querySelector("h2")||p.querySelector(".entry-label")):p.querySelector("h2,.entry-heading");if(heading){if(!uxPilot()&&heading.tagName==="H2"){heading.setAttribute("role","heading");heading.setAttribute("aria-level","1");}heading.tabIndex=-1;heading.focus({preventScroll:true});}else p.focus({preventScroll:true});p.scrollIntoView({block:'start'});}}function fact(k,v,par){let b=el('div','',par,'fact');el('strong',k,b);el('span',v,b)}function toggle(arr,id){let i=arr.indexOf(id);i===-1?arr.push(id):arr.splice(i,1);results(true)}function chip(t,id,arr,par){let b=button(t,()=>toggle(arr,id),par,'chip');b.setAttribute('aria-pressed',String(arr.includes(id)));return b}
const modelPilot=()=>new URLSearchParams(location.search).get("model")!=="0";
const uxPilot=()=>new URLSearchParams(location.search).get("ux")==="1";
let uxRoute="discover";
let modelCancelled=false;
function returnToRoutes(){
 if(uxPilot()&&(input.trim()||J?.deliverable||J?.supportEvidence||Object.values(caseData).some(Boolean))){if(!window.confirm("לחזור לבחירת מסלול? התיאור והטיוטה הנוכחיים יימחקו מההפעלה הזאת. אפשר לשמור את ההכרעה לפני שמתחילים מחדש."))return;input="";J=null;kind="description";Object.assign(caseData,{before:"",action:"",after:"",buyer:"",own:""});}
 show(()=>start(true));
}
function editCurrentDirection(){if(!J)return;J.confirmed=false;J.uxFollowup=false;J.uxEditing=true;show(journey)}
function drawJourneyRail(parent,state){const rail=el("ol",undefined,parent,"journey-stations");rail.setAttribute("aria-label","ארבע תחנות במסע");journeyStations.forEach((label,i)=>{const li=el("li",undefined,rail);li.dataset.position=state.phase===i?"current":state.phase>i?"earlier":"later";if(state.phase===i)li.setAttribute("aria-current","step");el("span",String(i+1),li,"journey-station-number");el("span",label,li,"journey-station-label");});return rail;}
function landingJourney(){const host=intro.querySelector(".hero-copy");if(host.querySelector(".journey-overview"))return;const overview=el("section",undefined,host,"journey-overview");el("p","איך זה עובד?",overview,"journey-overview-title");drawJourneyRail(overview,{phase:-1});el("p","מתחילים מניסיון או מרעיון. מסיימים עם כיוון, בסיס להכרעה ומה עדיין חסר. המשך לבדיקת מציאות הוא לבחירתכם.",overview,"journey-overview-note");host.insertBefore(overview,host.querySelector(".author-credit"));}
function renderJourneyShell(){
 if(!uxPilot()||p.hidden)return;
 const previous=p.querySelector(":scope > .journey-shell");const view=p.dataset.designView||"other";const preserveOpen=previous?.dataset.view===view&&previous.querySelector(".journey-transition")?.open;previous?.remove();const j=J;
 const state=journeyOrientation(view,{existing:uxRoute==="existing",editing:!!j?.uxEditing,followup:!!j?.uxFollowup,decision:!!j?.uxDecision,saved:!!j?.uxSaved,completed:!!j?.uxCompleted});
 const shell=el("section",undefined,p,"journey-shell");shell.dataset.phase=String(state.phase);shell.dataset.view=view;shell.setAttribute("aria-label","איפה אתם בתהליך");p.prepend(shell);
 const top=el("div",undefined,shell,"journey-shell-top");el("span",uxRoute==="existing"?"בחינת כיוון קיים":"גילוי כיוון מהניסיון",top,"journey-route");if(state.optional)el("span","המשך אופציונלי",top,"journey-extra");
 drawJourneyRail(shell,state);
 const note=el("details",undefined,shell,"journey-transition");el("summary",state.next,note,"journey-context");el("p",state.context,note,"journey-next");note.open=!!preserveOpen;
 let label="",back=null;
 if(view==="privacy"||view==="waiting"){/* Consent and cancellation controls remain inside their screen. */}
 else if(view==="input"||(view==="offer"&&uxRoute==="existing"&&!j?.uxEditing&&!j?.uxFollowup)){label="לבחירת מסלול";back=returnToRoutes;}
 else if(view==="decision"){label="חזרה לעריכת הכיוון";back=editCurrentDirection;}
 else if(state.optional&&j?.deliverable){label="חזרה לסיכום ההכרעה";back=openDecision;}
 else if(view==="caseResult"||(view==="resume"&&p.querySelector(".facts"))){label="חזרה לעריכת המקרה";back=()=>show(guidedCase);}
 else if(view==="case"||view==="clarify"||view==="noExperience"||view==="results"||view==="resume"||view==="confirmed"){label="חזרה לעריכת התיאור";back=()=>show(start);}
 else if(j?.deliverable&&view!=="offer"){label="חזרה לעריכת הכיוון";back=editCurrentDirection;}
 else if(view==="offer"){label="לבחירת מסלול";back=returnToRoutes;}
 if(back)button(label,back,top,"text-action journey-back");
 const core=p.querySelector(":scope > h2")||p.querySelector(".entry-label");if(core)core.classList.add("ux-core-heading");
}

function uxIcon(parent,name){const ns="http://www.w3.org/2000/svg";const svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("width","20");svg.setAttribute("height","20");svg.setAttribute("aria-hidden","true");svg.setAttribute("focusable","false");svg.classList.add("ux-icon");const paths={source:"M4 6h16M4 11h12M4 16h9",direction:"M4 12h14M13 7l5 5-5 5",gap:"M12 3l9 17H3L12 3zm0 6v4m0 3v.1",external:"M13 4h7v7m0-7l-9 9M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"};const path=document.createElementNS(ns,"path");path.setAttribute("d",paths[name]||paths.source);path.setAttribute("fill","none");path.setAttribute("stroke","currentColor");path.setAttribute("stroke-width","1.8");path.setAttribute("stroke-linecap","round");path.setAttribute("stroke-linejoin","round");svg.append(path);parent.append(svg);return svg;}
function uxCue(parent,label,role,icon){const row=el("div",undefined,parent,"ux-cue");row.dataset.role=role;uxIcon(row,icon);el("span",label,row);return row;}
function organizePilotFooter(){
 const footer=document.querySelector("footer");if(!footer||footer.classList.contains("ux-footer"))return;
 const wrap=footer.querySelector(".wrap"),notice=wrap.querySelector("p"),nav=wrap.querySelector(".footer-links");const links=[...nav.querySelectorAll("a")];
 footer.classList.add("ux-footer");notice.className="ux-footer-notice";notice.textContent=modelPilot()?"כלי ניסיוני. עיבוד מקומי, או ניתוח Claude לאחר אישור מפורש. הכיוונים אינם אימות ביקוש או הבטחת הכנסה.":"כלי ניסיוני. התיאור מעובד בדפדפן. הכיוונים אינם אימות ביקוש או הבטחת הכנסה.";
 const group=el("div",undefined,wrap,"ux-footer-main");group.append(nav);nav.setAttribute("aria-label","מידע וזכויות");nav.classList.add("ux-footer-legal");nav.replaceChildren();
 const legal=links.filter(x=>["/privacy.html","/accessibility.html","/terms.html"].includes(x.getAttribute("href")));
 for(const x of legal){x.target="_blank";x.rel="noopener noreferrer";x.setAttribute("aria-label",x.textContent+" (נפתח בלשונית חדשה)");nav.append(x);}
 const help=links.find(x=>x.getAttribute("href")===LINKS.whatsapp);if(help){help.textContent="עזרה ויצירת קשר";help.target="_blank";help.rel="noopener noreferrer";group.append(help);}
 const extra=el("details",undefined,wrap,"ux-footer-more");el("summary","עוד על COR-SYS וכלי המשך",extra);
 const toolUrls=[LINKS.proof,LINKS.pain,LINKS.contact,LINKS.read];
 for(const [title,items] of [["כלי המשך",links.filter(x=>toolUrls.includes(x.getAttribute("href")))],["מידע נוסף",links.filter(x=>!legal.includes(x)&&x!==help&&!toolUrls.includes(x.getAttribute("href")))]]){const section=el("section",undefined,extra,"ux-footer-group");el("h2",title,section);for(const x of items){x.target="_blank";x.rel="noopener noreferrer";section.append(x);}}
}
function uxTool(parent,snapshot,j){
 const suggested=toolForGap(snapshot);const ids=[...new Set([...(suggested?[suggested.id]:[]),...snapshot.findings.map(x=>x.id)])];
 for(const id of ids){const prior=snapshot.findings.find(x=>x.id===id);const isProof=id==="proof";const name=isProof?"ProofMiner":"מפת הכאב";const detail=el("details",undefined,parent,"ux-gap-tool ux-return-tool");detail.dataset.tool=id;el("summary",prior?"ממצא שחזר מ-"+name:isProof?"להוסיף מקרה מהניסיון":"איך לברר את הצורך?",detail);
 if(prior){const result=el("div",undefined,detail,"ux-return-result");el("p","ממצא מדווח · "+findingLabels[prior.relation],result,"ux-role-label");el("p",prior.text,result,"ux-source-text");if(prior.source)link("למקור שהוספתם",prior.source,result);el("p","המצפן לא אימת את הממצא.",result,"small");button("להסיר את הממצא",()=>{delete j.uxToolFindings[id];resetDecision(j);show(decisionCheckpoint)},result,"text-action");}
 if(!prior&&isProof&&!snapshot.evidence){const local=el("div",undefined,detail,"ux-local-finding");const label=el("label","אם אתם זוכרים מקרה, אפשר להוסיף אותו כאן.",local);const field=el("textarea",undefined,local);field.id="ux-local-evidence";field.maxLength=500;label.htmlFor=field.id;field.placeholder="מה עשיתם בעצמכם? בלי פרטים מזהים.";const apply=button("להוסיף את המקרה",()=>{const value=field.value.trim();if(value.length<12)return;j.supportEvidence=value;j.uxTrace=null;resetDecision(j);show(decisionCheckpoint)},local,"secondary");apply.disabled=true;field.oninput=()=>apply.disabled=field.value.trim().length<12;el("p","לא הצלחתם להיזכר? אפשר להיעזר בכלי הבא.",local,"small");}else if(!prior&&!isProof){el("p","אם אתם מכירים אדם מהקהל, עדיף להתחיל בשאלה המוצגת למעלה. אם אין לכם למי לפנות, אפשר לחפש מקור ציבורי.",detail,"small");}
 const row=el("div",undefined,detail,"ux-tool-row");uxIcon(row,"external");link("פתיחת "+name+" בלשונית נפרדת",LINKS[id],row);el("p",isProof?"חפשו מקרה אחד שבו ביצעתם פעולה בעצמכם. הציון של הכלי אינו ראיה ליכולת אספקה.":"בחרו ציטוט אחד שמתייחס לקהל ולבעיה שלכם. ממצא ברשת אינו ביקוש לשירות.",detail,"small");el("p","לא מועבר מידע מהמצפן. חזרו ללשונית הזאת עם ממצא אחד בלבד.",detail,"small");
 const form=el("div",undefined,detail,"ux-return-form");el("h3","מה גיליתם?",form);const label=el("label",isProof?"פעולה שעשיתם בעצמכם (בלי פרטים מזהים)":"ממצא או ציטוט מהמקור הציבורי",form);const entry=el("textarea",undefined,form);entry.id="return-text-"+id;entry.maxLength=500;entry.value=prior?.text||"";label.htmlFor=entry.id;const sourceLabel=el("label",isProof?"קישור ציבורי למקור (לא חובה)":"קישור למקור הציבורי",form);const source=el("input",undefined,form);source.id="return-source-"+id;source.type="url";source.maxLength=1000;source.value=prior?.source||"";sourceLabel.htmlFor=source.id;const relationLabel=el("label","מה המשמעות מבחינת הכיוון?",form);const relation=el("select",undefined,form);relation.id="return-relation-"+id;relationLabel.htmlFor=relation.id;el("option","בחרו",relation).value="";for(const [k,v] of Object.entries(findingLabels))el("option",v,relation).value=k;relation.value=prior?.relation||"";
 const msg=el("p","",form,"ux-input-feedback");msg.id="return-feedback-"+id;msg.setAttribute("role","status");const apply=button("לעדכן את הבסיס להכרעה",()=>{const result=prepareFinding(j,id,{text:entry.value,relation:relation.value,source:source.value});if(!result.ok){msg.textContent=result.error;return;}j.uxToolFindings={...j.uxToolFindings,[id]:result.finding};resetDecision(j);show(decisionCheckpoint);const status=p.querySelector("#ux-return-status");status?.focus({preventScroll:true});status?.scrollIntoView({block:"nearest"});},form,"secondary");const validate=()=>{const x=prepareFinding(j,id,{text:entry.value,relation:relation.value,source:source.value});apply.disabled=!x.ok;msg.textContent=x.ok?"הממצא יישאר בלשונית הזאת. ההכרעה הקודמת תיפתח מחדש.":x.error;};for(const field of [entry,source,relation])field.addEventListener("input",validate);validate();
 }
}
function inputFeedback(parent,field,id){const note=el("p","",parent,"ux-input-feedback");note.id=id;note.setAttribute("role","status");field.setAttribute("aria-describedby",[field.getAttribute("aria-describedby"),id].filter(Boolean).join(" "));return message=>{if(note.textContent!==message)note.textContent=message;};}
function renderInferenceBridge(parent,trace){if(!trace?.mechanism)return null;const detail=el("details",undefined,parent,"ux-inference-bridge");el("summary","איך היכולת הופכת לתוצר?",detail);el("p",trace.mechanism,detail,"ux-mechanism-text");el("p","דרך עבודה אפשרית שהוצעה בניתוח. טרם נבדקה בהקשר החדש.",detail,"small");return detail;}
function openDecision(){if(!uxPilot()||!J||!J.deliverable.trim()){show(journey);return;}if(!J.uxProvenance)J.uxProvenance=J.origin==="existing"?"self":J.origin==="confirmed"?"selection":J.origin==="case"?"local":kind==="example"?"example":"local";J.uxFollowup=false;J.uxEditing=false;show(decisionCheckpoint)}
function decisionCheckpoint(){
 intro.hidden=true;p.hidden=false;p.classList.add("results");p.replaceChildren();p.dataset.designView="decision";
 const j=J;let selection=j.uxDecision||"";const trace=activeInferenceTrace(j);const snapshot=decisionSnapshot(j,String(j.supportEvidence||"").trim()||trace?.evidence||supportBasis(j)||(j.origin==="resume"&&!j.uxNeedsEvidenceReview?j.source:""),buyerSpecified(j));
 el("p","הכיוון שלכם",p,"kicker");const title=el("h2",snapshot.direction,p,"decision-title");const originNote=el("p",snapshot.provenance+(j.origin==="existing"?" · סיכום מידע":" · כיוון אפשרי"),p,"ux-origin-note");
 if(j.ownCapability)fact("היכולת במילים שלכם",j.ownCapability,p);else if(j.title&&j.title!==snapshot.direction)fact("יכולת אפשרית מתוך התיאור",j.title,p);
 if(snapshot.buyer||snapshot.pain){const context=el("div",undefined,p,"decision-context ux-hypotheses");context.setAttribute("aria-label","השערות על קהל וערך אפשריים");if(snapshot.buyer)fact("קהל אפשרי",snapshot.buyer,context);if(snapshot.pain)fact("ערך אפשרי",snapshot.pain,context);}const basis=el("section",undefined,p,"decision-basis");basis.id="ux-decision-source";basis.dataset.hasEvidence=String(!!snapshot.evidence);uxCue(basis,snapshot.evidence?"מה תיארתם שעשיתם · דיווח עצמי":"אין עדיין מקרה מהניסיון",snapshot.evidence?"evidence":"gap",snapshot.evidence?"source":"gap");el("p",snapshot.evidence||"לא תואר מקרה רלוונטי.",basis,"ux-source-text");if(snapshot.proofUsed)el("p","מקרה שתיארתם לאחר שימוש ב-ProofMiner; דיווח עצמי, לא אימות.",basis,"small");renderInferenceBridge(basis,trace);
 const limit=el("section",undefined,p,"decision-limit");const gapHeading=uxCue(limit,"מה עדיין צריך לברר","gap","gap");gapHeading.setAttribute("role","heading");gapHeading.setAttribute("aria-level","3");el("p",snapshot.nextQuestion,limit,"ux-next-question");el("p",snapshot.limit,limit,"ux-gap-explanation");el("p","אין כאן אימות ביקוש, יכולת אספקה או הכנסה.",limit,"small decision-boundary");if(snapshot.findings.length){const status=el("p","הבסיס עודכן בממצא מדווח. בחנו שוב את ההכרעה.",limit,"ux-return-status");status.id="ux-return-status";status.tabIndex=-1;status.setAttribute("role","status");}uxTool(limit,snapshot,j);
 const fieldset=el("fieldset",undefined,p,"decision-choices");el("legend","מה נכון לכם כרגע?",fieldset);
 for(const [id,label] of Object.entries(decisionChoices)){const l=el("label",undefined,fieldset,"decision-choice");const r=el("input",undefined,l);r.type="radio";r.name="ux-decision";r.value=id;r.checked=selection===id;el("span",label,l);r.onchange=()=>{if(r.checked){selection=id;j.uxDecision=id;j.uxSaved=false;j.uxCompleted=false;refresh();renderJourneyShell();}};}
 const actions=el("div",undefined,p,"decision-actions");const feedback=el("p","",actions,"ux-input-feedback");feedback.setAttribute("role","status");const saved=el("p","",actions,"small");saved.id="decision-completion";saved.setAttribute("role","status");const save=button("לסיים עם ההכרעה",()=>{j.uxCompleted=true;refresh();renderJourneyShell();saved.focus({preventScroll:true});saved.scrollIntoView({block:"nearest"});},actions,"primary");saved.tabIndex=-1;actions.insertBefore(save,saved);const download=button("להוריד עותק של ההכרעה",()=>{saveLocalText(decisionText(snapshot,selection),"הכיוון-שלי.txt");j.uxSaved=true;saved.textContent="סיימתם. ההכרעה שלכם: "+decisionChoices[selection]+". הוכן עותק להורדה. אפשר לסגור את הדף.";renderJourneyShell();},actions,"text-action");
 const next=button("להמשיך לבדיקה מעשית",()=>{j.confirmed=Boolean(j.deliverable.trim()&&j.pain.trim());j.uxFollowup=true;j.uxEditing=false;show(journey)},actions,"secondary");
 const edit=button("לדייק את הכיוון",editCurrentDirection,actions,"text-action");
 const restart=button("להתחיל מחדש",returnToRoutes,actions,"text-action");
 const reviewNodes=[...p.children].filter(node=>node!==title&&node!==originNote&&node!==actions&&!node.classList.contains("kicker"));let recap=null;
 function layoutCompletion(){const completed=!!j.uxCompleted;p.dataset.decisionComplete=String(completed);if(completed&&!recap){recap=el("details",undefined,p,"ux-completed-recap");el("summary","בסיס ההכרעה ואפשרות לשנות אותה",recap);for(const node of reviewNodes)recap.append(node);p.insertBefore(actions,recap);}else if(!completed&&recap){for(const node of reviewNodes)p.insertBefore(node,actions);recap.remove();recap=null;}}
 function refresh(){save.disabled=!selection;save.textContent=selection?"לסיים עם ההכרעה":"בחרו מה נכון לכם כדי לסיים";save.hidden=!!j.uxCompleted;download.hidden=!j.uxCompleted;restart.hidden=!j.uxCompleted;const message=j.uxCompleted?"":decisionFeedback(selection,!!j.pain.trim());if(feedback.textContent!==message)feedback.textContent=message;saved.textContent=j.uxCompleted?"סיימתם. ההכרעה שלכם: "+decisionChoices[selection]+". אפשר להוריד עותק או לסגור את הדף.":"";const missingPain=!j.pain.trim();next.hidden=selection!=="check"||missingPain;edit.hidden=selection!=="revise"&&!(selection==="check"&&missingPain);edit.textContent=selection==="check"&&missingPain?"להשלים מה הכיוון עשוי לשפר":"לדייק את הכיוון";layoutCompletion();}refresh();
}

function privacyReview(audit,to={send:text=>{input=text;runDiscovery(false,true)},local:text=>{input=text;runDiscovery(true)},back:()=>show(start)}){
 if(uxPilot())p.dataset.designView="privacy";p.replaceChildren();el("h2","לפני ששולחים את התיאור");el("p",audit.findings.length?"מצאנו פרטים שעשויים לזהות אדם או מפתח גישה. הסרנו אותם בעותק שלפניכם.":"בדקו את התיאור לפני שליחה. הסירו שמות, פרטי קשר, מידע רגיש ומידע חסוי.",p);el("p","הבדיקה האוטומטית אינה מזהה כל שם או פרט חסוי.",p,"small");el("p","אין חובה לשלוח. אם תאשרו, התיאור הערוך יישלח ל-Claude דרך Vercel וייתכן שיעובד מחוץ לישראל. אפשר להמשיך מקומית.",p,"small");link("מדיניות פרטיות","/privacy.html",p);p.focus();
 let l=el("label","בדקו וערכו את הטקסט שיישלח",p);l.htmlFor="review-text";let x=el("textarea",undefined,p);x.id="review-text";x.maxLength=INPUT_LIMIT;x.value=audit.cleaned;
 const sendReview=button("אישור ושליחה ל-Claude",()=>{const next=inspectText(x.value);if(next.findings.length){privacyReview(next,to);return;}to.send(next.cleaned)},p,"primary");
 const localReview=button("להמשיך מקומית בלי שליחה",()=>to.local(x.value),p,"secondary");
 if(uxPilot()){const notice=el("p","",p,"ux-input-feedback");notice.id="review-feedback";notice.setAttribute("role","status");x.setAttribute("aria-describedby",notice.id);const validate=()=>{const state=inputReadiness(x.value,INPUT_LIMIT);sendReview.disabled=!state.ready;localReview.disabled=!state.ready;if(notice.textContent!==state.message)notice.textContent=state.message;};x.addEventListener("input",validate);validate();}
 button("חזרה לעריכה",()=>{if(uxPilot())input=x.value;to.back()},p,"text-action");
 if(uxPilot()){renderJourneyShell();const heading=p.querySelector("h2");heading.tabIndex=-1;heading.focus({preventScroll:true});}
}
function marketContextCard(j,q){
 let c=el("section","",q,"journey-summary");el("h3","מה ידוע על השוק, ומה עדיין לא",c);
 const m=j.marketContext;
 if(m){fact("הקשר ענפי משוער לפי הכיוון",m.label,c);fact("שימוש ב-AI בסקר הלמ״ס",m.current+"% במרץ 2026, לעומת "+m.previous+"% ביוני 2025",c);el("p",m.scope+". "+m.limit,c,"small");link("מקור: הלמ״ס, פרסום 28.4.2026",m.url,c);}
 else el("p","עדיין אין מקור ענפי ספציפי שניתן לקשור לכיוון הזה.",c);
 fact("ראיה לביקוש לשירות שלכם","טרם אומתה. אימוץ כלי AI, דיווח על כאב ותשלום על שירות הם דברים שונים.",c);
 if(j.painMap){let d=el("details",undefined,c);el("summary","מפת כאב קיימת שעשויה להתאים לקהל שלכם",d);let m=j.painMap;fact("הקהל שנבדק",m.audience,d);el("p","בדקו אם זה באמת הקהל שלכם. הריצה נשמרה ב-3.12.2026; ייתכן שהעמודים עצמם ישנים יותר.",d,"small");for(const topic of m.topics)el("p",topic,d);fact("מגבלת הראיות",m.limit,d);link("מפת הכאב השמורה עם מקורות",m.url,d);link("פתיחת כלי מפת הכאב",LINKS.pain,d);el("p","אלה נושאים שאותרו במדגם מוגבל, לא שכיחות, מחיר או נכונות לשלם.",d,"small");}
 if(j.firstTest){fact("בדיקה מוצעת לכיוון המקורי",j.firstTest,c);if(j.testSignal)fact("מה לחפש",j.testSignal,c);}
 el("p","אפשר לבדוק ביטויי כאב במפת הכאב. הזינו שם רק תיאור כללי של השירות והקהל, ללא פרטים מזהים. לא מועבר מידע מהמצפן.",c,"small");link("לבדוק מה הקהל כותב ברשת",LINKS.pain,c);
}
const HUMAN_HELP={
 offer:["לחדד מה בדיוק אני מציע/ה","לגבש תוצר אחד ברור מתוך הניסיון שלכם"],
 buyer:["לבחור קהל וקונה","להכריע למי השירות רלוונטי ואיך לבדוק צורך"],
 pricing:["להגדיר היקף ומחיר","לבדוק מה כלול בשירות ואיך לגשת לתמחור"],
 outreach:["להתכונן לפנייה ראשונה","לבחור אדם מתאים ולנסח פנייה"],
 technical:["לתרגל יכולת טכנית","כדאי לבנות דוגמה קטנה או לפנות למדריך בתחום"],
 none:["אני יודע/ת איך להמשיך","אפשר להמשיך עצמאית"]
};
function handoffChoice(j,parent){
 let c=el("section","",parent,"intervention section");el("h3","מה עוד תרצו לפתור?",c);
 el("p","ארז טל-שיר, מייסד COR-SYS, מלווה עצמאים ומומחים בגיבוש שירות, מחיר ופנייה ראשונה. אפשר להיעזר בו רק אם זה רלוונטי לכם.",c);
 const keys=["offer","buyer","pricing","outreach","technical","none"];
 if(keys.includes(j.helpFocus)&&!["none","technical"].includes(j.helpFocus))el("p","כיוון שהמודל מציע לבדוק: "+HUMAN_HELP[j.helpFocus][0]+". זו הצעה בלבד.",c,"small");
 let out=el("div","",c,"row");out.setAttribute("aria-live","polite");
 for(const k of keys)button(HUMAN_HELP[k][0],()=>{out.replaceChildren();el("p",HUMAN_HELP[k][1],out);if(k!=="none"&&k!=="technical"){const msg="היי ארז, הגעתי דרך מצפן הבוגרים. אשמח לבדוק יחד איך "+HUMAN_HELP[k][1]+".";let contact=link("לדבר עם ארז על ההכרעה הזאת",LINKS.whatsapp+"?text="+encodeURIComponent(msg),out);contact.className="contact-button";link("לקרוא על הליווי",LINKS.home,out);}else if(k==="technical"){el("p","אין צורך לפנות לארז לשם כך.",out,"small");}},c,"text-action");
 el("p","הפנייה אינה שולחת את התיאור או התשובות. אתם מחליטים מה לשתף בהמשך.",c,"small");
}

async function askModel(text){if(uxPilot())p.dataset.designView="waiting";p.replaceChildren();let w=el("div","",p,"model-wait");if(!uxPilot())w.setAttribute("role","status");p.focus();const waitMessage=el("p","קוראים את מה שכתבתם ומחפשים כיוונים. ייתכן שהבדיקה תימשך עד כדקה.",w);if(uxPilot())waitMessage.setAttribute("role","status");const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),55000);if(uxPilot()){el("p","אם תפסיקו להמתין, נעבור לניתוח מקומי. ייתכן שהעיבוד שכבר אישרתם אצל ספק המודל יימשך.",w,"small");const cancel=button("להפסיק להמתין ולהמשיך מקומית",()=>{if(modelCancelled)return;modelCancelled=true;cancel.disabled=true;waitMessage.textContent="מפסיקים להמתין. עוברים לניתוח מקומי.";ctl.abort()},w,"secondary");renderJourneyShell();}try{const r=await fetch("/api/value",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text,consent:true}),signal:ctl.signal});if(!r.ok){modelUnavailable=true;return;}const d=await r.json();if(uxPilot()&&modelCancelled){modelUnavailable=true;return;}if(d&&Array.isArray(d.items))MODEL={input:text,items:d.items,reason:typeof d.reason==="string"?d.reason:""};else modelUnavailable=true;}catch{modelUnavailable=true;}finally{clearTimeout(timer)}}async function runDiscovery(localOnly=true,consented=false){if(input.trim().length<12||busy||input.length>INPUT_LIMIT)return;localOnly=localOnly||!modelPilot()||kind!=="description";if(!localOnly){const audit=inspectText(input);if(!consented||audit.findings.length){privacyReview(audit);return;}input=audit.cleaned;}captureDiscoveryBaseline();researchEvent("discovery",kind==="example"?"example":"personal");hits=[...extract(input,G),...graphExtract(input,true)];ah=extract(input,A,true);s=hits.filter(x=>x.status!=="unknown").map(x=>x.id);a=ah.filter(x=>x.status==="mentioned"&&x.strength>=3).map(x=>x.id);skip=[];goal="";J=null;atlasMotionPlayed=false;rejectedValue=[];recallUsed=false;recallAnchor="";clarifySkipped=false;Object.assign(caseData,{before:"",action:"",after:"",buyer:"",own:""});modelUnavailable=false;modelCancelled=false;MODEL={input:null,items:null,reason:""};if(kind!=="example"&&!localOnly){busy=true;try{await askModel(input)}finally{busy=false}}show(results)}let busy=false;
let discoveryBaseline=null,discoveryBaselineDraft="";function captureDiscoveryBaseline(){if(discoveryBaseline===null)discoveryBaseline=kind==="example"?"":discoveryBaselineDraft.trim().slice(0,500);}function startExisting(){cameBack=false;if(uxPilot())uxRoute="existing";resetClarity();discoveryBaseline=null;discoveryBaselineDraft="";kind="description";input="";if(directionOn()){J=null;show(directionEntry);return;}J=journeyState({origin:"existing"});show(journey)}
// A person who already has a service in mind writes it the way they would tell a friend. Claude words the deliverable, the buyer and the need, and quotes what they already did. Everything stays editable, and the form can be filled in without sending anything.
const direction={text:"",note:"",journey:null};
const directionOn=()=>modelPilot()&&!uxPilot();
const fromDirection=()=>!!direction.journey&&direction.journey===J;
const startsWithVerb=x=>/^\s*(?:(?:הלקוחות|הלקוחה|הלקוח|הם|הוא|היא)(?![א-ת])|(?:יידע|יידעו|ידע(?=\s+(?:ל|איך|מה|כיצד))|ידעו|יוכל|יוכלו|תוכל|תוכלו|ילמד|ילמדו|יקבל|יקבלו|יבין|יבינו|יהיה|לדעת|ללמוד|להשתמש|להבין|לקבל|לעזור|לתת|ללמד)(?![א-ת]))/.test(String(x||""));
function directionEntry(note=""){
 intro.hidden=true;p.classList.remove("results");p.replaceChildren();button("לבחירת מסלול",returnToRoutes,p,"text-action back-route");
 if(fromDirection()){
  const oldText=direction.original;
  const resume=button("חזרה לטיוטה הקיימת",()=>navigate(J,"offer"),p,"text-action");
  resume.hidden=direction.text!==oldText;
  resume.dataset.resumeDraft="true";
 }
 const lens=clarityLens("direction"),l=el("label","מה אתם רוצים למכור, ולמי?",el("h1",undefined,p,"entry-heading"),"entry-label");l.htmlFor="direction-text";
 const hint=el("p","שתיים או שלוש שורות, כמו שהייתם מספרים לחבר. אם כבר עשיתם את זה פעם למישהו, ספרו מה עשיתם. בלי שמות, פרטי קשר או מידע חסוי.",p,"small");hint.id="direction-hint";
 if(note)el("p",note,p,"direction-note").setAttribute("role","status");
 const t=el("textarea",undefined,p);t.id="direction-text";t.maxLength=INPUT_LIMIT;t.value=direction.text;t.setAttribute("aria-describedby","direction-hint direction-privacy");t.placeholder="למשל: אני רוצה לעזור לקליניקות קטנות לסדר את התורים. כבר בניתי למרפאה אחת יומן עם תזכורות, והביטולים ירדו.";
 const r=el("div","",p,"entry-actions"),missing=el("p","כתבו משפט אחד, והכפתור ייפתח.",r,"small");
 const send=button("לשלוח ל-Claude ולקבל ניסוח",()=>runDirection(),r,"primary");
 const notice=el("p","מה שכתבתם יישלח ל-Claude דרך Vercel, וייתכן שיעובד מחוץ לישראל. אנחנו לא שומרים אותו. ",r,"small");notice.id="direction-privacy";link("מדיניות פרטיות","/privacy.html",notice);
 button("למלא לבד, בלי לשלוח",()=>directionForm(),r,"secondary");el("p","במילוי עצמאי תנסחו את השירות בעצמכם. התיאור נשאר בדפדפן.",r,"small");
 const update=()=>{const short=direction.text.trim().length<12;missing.hidden=!short;send.disabled=short;};update();markInputReady(lens,direction.text);
 t.oninput=()=>{direction.text=t.value;const resume=p.querySelector("[data-resume-draft]");if(resume)resume.hidden=direction.text!==direction.original;markInputReady(lens,direction.text);update();};
}
function directionForm(note=""){J=journeyState({origin:"existing"});direction.journey=J;direction.original=direction.text;direction.note=note;show(journey)}
async function runDirection(){
 if(busy||direction.text.trim().length<12)return;const audit=inspectText(direction.text);if(audit.findings.length){privacyReview(audit,directionReview);return;}
 const text=direction.text=audit.cleaned;busy=true;let d=null;
 show(()=>{p.replaceChildren();const w=el("div","",p,"model-wait");w.setAttribute("role","status");el("p","Claude קורא את מה שכתבתם ומנסח טיוטה. בדרך כלל זה לוקח כעשר שניות.",w);});
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),55000);
 try{const r=await fetch("/api/value",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text,consent:true,kind:"direction"}),signal:ctl.signal});if(r.ok)d=await r.json();}catch{}finally{clearTimeout(timer);busy=false;}
 if(d?.route==="clarify"&&typeof d.reason==="string"){show(()=>directionEntry("כדי לנסח חסר דבר אחד. "+d.reason));return;}
 const x=d?.route==="draft"&&d.draft,ok=x&&["deliverable","buyer","pain"].every(k=>typeof x[k]==="string"&&x[k].trim());
 if(!ok){directionForm("Claude לא זמין כרגע. אפשר למלא כאן לבד, ומה שכתבתם שמור למטה.");return;}
 const quote=typeof x.quote==="string"?x.quote:"";J=journeyState({origin:"value",deliverable:x.deliverable,buyer:x.buyer,pain:x.pain,action:quote,source:quote});direction.journey=J;direction.original=direction.text;direction.note="";show(journey);
}
// The same check before sending as in the discovery route, with this route's own three ways out.
const directionReview={send:text=>{direction.text=text;runDirection();},local:text=>{direction.text=text;directionForm();},back:()=>show(directionEntry)};
const RESUME_DEMO="EXPERIENCE\nHealthcare service coordinator\nIdentified service gaps in an administrative referral workflow.\nEstablished service centers for administrative support.\nLed implementation of a new nonclinical onboarding workflow across service departments.\nTrained staff on approved onboarding materials.\nDelivered lectures for professional forums.\nDeveloped professional speakers for internal learning events.\nManaged regional awareness campaigns.\nSKILLS\nCommunication and teamwork.";
const fiveWins=()=>new URLSearchParams(location.search).get("aarrr")==="1";
function copySmallWin(parent,label,value,success,cls){const row=el("div",undefined,parent,cls);const note=el("p","",row,"small");note.setAttribute("role","status");const b=button(label,async()=>{try{await navigator.clipboard.writeText(value);note.textContent=success;}catch{note.textContent="אפשר לסמן ולהעתיק את הטקסט.";if(!row.querySelector("textarea")){const t=el("textarea",undefined,row);t.readOnly=true;t.value=value;t.setAttribute("aria-label",label);t.select();}}},row,"secondary");row.insertBefore(b,note);return row;}
const actionContextEnabled=()=>new URLSearchParams(location.search).get("history")==="1";
// What happened after a reported contact is part of the default journey on the action screen; ?history=0 turns it off.
const priorOutcomeEnabled=()=>new URLSearchParams(location.search).get("history")!=="0";
// True after a continuation link or file was opened, until the page is loaded again.
let cameBack=false;
// People who quote every project separately have no number to type; the first part of the work does have one.
function renderCallScript(parent,j){
 const c=callScript(j),box=el("details",undefined,parent,"call-script");
 el("summary","מה לשאול בשיחה עצמה?",box);
 el("p",c.ask,box,"quote");el("p",c.say,box,"quote").id="call-say";
 copyLine(box,"העתקת המשפטים לשיחה",()=>callText(callScript(j)),"המשפטים הועתקו.");
}
function copyLine(parent,label,value,done){const note=document.createElement("p");note.className="small";note.setAttribute("role","status");button(label,async()=>{const text=await value();try{await navigator.clipboard.writeText(text);note.textContent=done;}catch{note.textContent="אפשר לסמן ולהעתיק:";let t=parent.querySelector("textarea.copy-fallback");if(!t){t=el("textarea",undefined,parent,"copy-fallback");t.readOnly=true;t.setAttribute("aria-label",label);}t.value=text;t.focus();t.select();}},parent,"secondary");parent.append(note);return note;}
// A reminder file for the person's own calendar, at 10:00 local time, two days ahead of now or of the time they set for sending. It is written in the browser and holds the same link; nothing is sent.
const reminderFile=(url,now=new Date(),from=now)=>calendarFile({at:new Date(from.getFullYear(),from.getMonth(),from.getDate()+2,10),summary:"מה קרה עם הפנייה? לחזור למצפן",alarm:"מה קרה עם הפנייה?",text:"מה קרה עם ההודעה ששלחתם? פתחו את הקישור ועדכנו, והמצפן יציע מה לעשות עכשיו.\nהקישור ארוך כי מה שכתבתם שמור בתוכו, ולא אצלנו.\n\n",link:url,now});
const calendarFile=({at,summary,alarm=summary,text,link,now})=>{
 const two=n=>String(n).padStart(2,"0"),local=x=>x.getFullYear()+two(x.getMonth()+1)+two(x.getDate())+"T"+two(x.getHours())+two(x.getMinutes())+"00";
 const esc=x=>x.replace(/\r/g,"").replace(/[\\,;]/g,"\\$&").replace(/\n/g,"\\n");
 const fold=l=>{let out="",n=0;for(const ch of l){const b=new TextEncoder().encode(ch).length;if(n+b>73){out+="\r\n ";n=1;}out+=ch;n+=b;}return out;};
 return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//COR-SYS//compass//HE","BEGIN:VEVENT","UID:"+now.getTime()+"@compass","DTSTAMP:"+now.toISOString().replace(/[-:]|\.\d+/g,""),"DTSTART:"+local(at),"DTEND:"+local(new Date(at.getTime()+600000)),"SUMMARY:"+esc(summary),"DESCRIPTION:"+esc(text)+link,"URL:"+link,"BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+esc(alarm),"TRIGGER:PT0M","END:VALARM","END:VEVENT","END:VCALENDAR",""].map(fold).join("\r\n");
};
// The time the person set for the next step, only while it is still ahead.
const plannedAt=(j,now=new Date())=>{const d=/^\d{4}-\d\d-\d\d$/.test(j.planDay)&&/^\d\d:\d\d/.test(j.planTime)?new Date(j.planDay+"T"+j.planTime):null;return d&&d>now?d:null;};
// The entry in the calendar says what the person said they would do, and holds the message. A message too long for a link is written there as text only.
const planFile=(j,url,now=new Date())=>{
 const at=plannedAt(j,now);if(!at)return null;
 const o=journeyOutput(j),send=!!o.msg&&buyerSpecified(j),who=String(j.planWho||"").trim().slice(0,40),wa="https://wa.me/?text="+encodeURIComponent(o.msg),open=send&&wa.length<=3000;
 return calendarFile({at,summary:send?"אמרתם שתכתבו היום"+(who?(/^[א-ת]/.test(who)?" ל":" ל-")+who:""):"אמרתם שתעשו היום את הצעד הבא",text:(send?o.msg:o.next)+"\n\n"+(open?"לפתוח את ההודעה בוואטסאפ:":"לחזור למצפן:")+"\n",link:open?wa:url,now});
};
const resumeUrl=async j=>location.origin+location.pathname+location.search+await encodeJourney(j);
const reminderWords=j=>plannedAt(j)?["יומיים אחרי המועד שקבעתם היומן ישאל אתכם מה קרה, ויחזיר אתכם למסך הזה עם מה שכתבתם.","תזכורת ליומן, יומיים אחרי המועד"]:["בעוד יומיים היומן ישאל אתכם מה קרה, ויחזיר אתכם למסך הזה עם מה שכתבתם.","תזכורת ליומן, בעוד יומיים"];
// Who and when, for a person who does not send right now. The name stays in this page and in the calendar file: it is not in the link, in the saved file or in any request.
function renderPlan(parent,j,o){
 if(!fiveWins()&&(uxPilot()||kind==="example"))return;
 const send=!!o.msg&&buyerSpecified(j),box=el("section",undefined,parent,"five-plan");el("h3",send?"לא שולחים עכשיו? קבעו למי ומתי":"מתי תעשו את הצעד הזה?",box);
 const fields=el("div",undefined,box,"five-plan-fields"),field=(key,id,label,type)=>{const l=el("label",label,fields);l.htmlFor=id;const x=el("input",undefined,fields);x.id=id;x.type=type;x.value=j[key]||"";x.oninput=()=>{j[key]=x.value;refresh();};return x;};
 if(send){const who=field("planWho","five-who","למי","text");who.maxLength=40;who.autocomplete="off";who.placeholder="שם פרטי או כינוי";}
 const now=new Date(),day=field("planDay","five-day","יום","date");day.min=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");field("planTime","five-time","שעה","time");
 const save=button("לשמור ביומן",async()=>{const file=planFile(j,await resumeUrl(j));if(!file){refresh();return;}saveLocalText(file,"מצפן-מועד.ics","text/calendar;charset=utf-8");note.textContent="קובץ היומן ירד. פתחו אותו כדי להוסיף את המועד"+(send?", וההודעה תחכה לכם בפנים.":".");},box,"secondary");
 const note=el("p","",box,"small");note.setAttribute("role","status");
 if(send)el("p","השם נשאר במסך הזה ובקובץ היומן בלבד. אנחנו לא מקבלים אותו.",box,"small");
 function refresh(){const ahead=plannedAt(j);save.disabled=!ahead;note.textContent=!ahead&&j.planDay&&j.planTime?"המועד הזה כבר עבר. בחרו מועד מאוחר יותר.":"";const [text,label]=reminderWords(j),when=document.getElementById("resume-when"),remind=document.getElementById("resume-remind");if(when)when.textContent=text;if(remind)remind.textContent=label;}
 refresh();
}
function renderResumeLink(parent,j){
 const box=el("section",undefined,parent,"resume-link");el("h3","לחזור לכאן אחרי שתקבלו תשובה",box);
 if(uxPilot())el("p","הקישור פותח את המסך הזה עם מה שכתבתם. מי שמקבל אותו יכול לקרוא אותו, ולכן שלחו אותו רק לעצמכם.",box);
 else el("p",reminderWords(j)[0],box).id="resume-when";
 // The link carries everything the person wrote, so it is long. Outside the ?ux=1 comparison it stays folded behind the reminder, which holds it out of sight.
 const more=uxPilot()?box:el("details",undefined,box,"resume-more");if(more!==box){el("summary","לשמור קישור או קובץ במקום תזכורת",more);el("p","הקישור ארוך, כי מה שכתבתם שמור בתוכו ולא אצלנו. מי שמקבל אותו יכול לקרוא הכול, ולכן שלחו אותו רק לעצמכם.",more,"small");}
 const note=copyLine(more,"העתקת קישור להמשך",()=>resumeUrl(j),"הקישור הועתק. הדביקו אותו בהודעה לעצמכם.");
 if(typeof navigator.share==="function"){const b=button("שליחת הקישור לעצמי",async()=>{try{await navigator.share({title:"המשך במצפן",url:await resumeUrl(j)});note.textContent="הקישור נמסר לאפליקציה שבחרתם.";}catch(e){if(e?.name!=="AbortError")note.textContent="השליחה לא נפתחה. אפשר להעתיק את הקישור.";}},more,"secondary"),copy=more.querySelector("button");copy.className="text-action";more.insertBefore(b,copy);}
 const remind=button(reminderWords(j)[1],async()=>{const now=new Date();saveLocalText(reminderFile(await resumeUrl(j),now,plannedAt(j,now)||now),"מצפן-תזכורת.ics","text/calendar;charset=utf-8");note.textContent="קובץ התזכורת ירד. פתחו אותו כדי להוסיף ליומן, והקישור מחכה בפנים.";},box,uxPilot()?"text-action":"secondary");remind.id="resume-remind";
 if(more!==box){box.insertBefore(remind,more);box.insertBefore(note,more);}
 const file=uxPilot()?el("details",undefined,box,"resume-file"):more;if(uxPilot())el("summary","לשמור קובץ במקום קישור",file);
 button("שמירת קובץ להמשך מאותה נקודה",()=>saveLocalText(JSON.stringify({...j,planWho:""},null,1),"מצפן-המשך.json"),file,"text-action");
 el("p","הקובץ נשמר רק אצלכם. כדי לטעון אותו: בעמוד הפתיחה בוחרים «עדיין לא יודע מה למכור», ואז «חזרה למסע ששמרתם».",file,"small");
}
async function openResumeLink(){
 if(!location.hash.startsWith("#c="))return;const saved=await decodeJourney(location.hash);
 history.replaceState(history.state,"",location.pathname+location.search);
 const r=saved&&restoreJourney(JSON.stringify({buyer:"",access:null,...saved}));
 if(!r){document.querySelector(".resume-failed")?.remove();const n=document.createElement("p");n.className="resume-failed";n.textContent="הקישור להמשך לא נקרא במלואו. העתיקו אותו שוב מההודעה ששלחתם, או התחילו מכאן.";n.setAttribute("role","alert");document.querySelector("#hero-title").after(n);return;}
 J=r;kind="description";cameBack=true;show(journey);
}
function renderPriorAction(parent,j){
 const active=j.priorAction?priorActionPlan(j):null;
 const d=el("details",undefined,parent,"prior-action clarity-secondary");d.open=Boolean(active)||cameBack;el("summary",cameBack&&!active?"חזרתם. מה קרה עם הפנייה מאז?":"כבר פניתם לאדם מהקהל הזה לגבי ההצעה הזאת? (לא חובה)",d);
 el("p","אם הפנייה כבר יצאה בפועל לגבי הכיוון הנוכחי, נשתמש במה שקרה. טיוטה, כוונה או פנייה להצעה אחרת אינן נחשבות כאן. אין צורך למסור שמות או טקסט מהפנייה.",d,"small");
 function choice(id,label,values,current,placeholder){const l=el("label",label,d);l.htmlFor=id;const select=el("select",undefined,d);select.id=id;if(placeholder)el("option",placeholder,select).value="";for(const [key,value] of Object.entries(values))el("option",value,select).value=key;select.value=current||"";return select;}
 const purpose=choice("prior-purpose","לשם מה פניתם?",priorPurposes,active?.purpose||(cameBack?(commercialReady(j)?"offer":"need"):""),"בחרו מטרה");
 const response=choice("prior-response","מה קרה בעקבות הפנייה?",priorResponses,active?.response||"unknown");
 const save=button("לעדכן לפי הפנייה שכבר ביצעתי",()=>{const a=capturePriorAction(j,purpose.value,response.value);if(!a)return;j.priorAction=a;j.fieldStatus="";j.outreach=null;j.planWho="";j.planDay="";j.planTime="";researchEvent("prior_purpose",a.purpose);researchEvent("prior_response",a.response);show(journey)},d,"secondary");save.disabled=!purpose.value;purpose.onchange=()=>save.disabled=!purpose.value;
 if(active)button("לבטל את הדיווח ולחזור לבדיקה הרגילה",()=>{j.priorAction=null;j.planWho="";j.planDay="";j.planTime="";researchEvent("prior_action","cleared");show(journey)},d,"text-action");
}
const remapEnabled=()=>uxPilot()||new URLSearchParams(location.search).get("remap")==="1";
const earlyAccessEnabled=()=>new URLSearchParams(location.search).get("access")==="1";
const ownershipEnabled=()=>uxPilot()||new URLSearchParams(location.search).get("ownership")==="1";
const researchEnabled=()=>new URLSearchParams(location.search).get("research")==="1";
const researchLog=createResearchLog();
function researchEvent(event,value){if(researchEnabled())researchLog.record(event,value);}
document.addEventListener("visibilitychange",()=>researchLog.setVisible(!document.hidden));
function researchPanel(){
 if(!researchEnabled()||p.hidden||p.querySelector(".local-research"))return;
 const panel=el("details",undefined,p,"local-research clarity-secondary");
 el("summary","מחקר שימוש מקומי (לא חובה)",panel);
 el("p","רק בהסכמתכם: נרשמים סוגי פעולות וזמן משוער בדפדפן. בלי טקסטים, שמות, מזהים או שליחה. אפשר לעצור ולמחוק בכל רגע. הקובץ מיועד לבדיקה שלכם; אל תשתפו אם אינכם רוצים.",panel,"small");
 const label=el("label",undefined,panel),check=el("input",undefined,label);check.type="checkbox";check.checked=researchLog.enabled;el("span","אני מסכים/ה לתיעוד מקומי של הפעולות",label);
 const note=el("p","",panel,"small");note.setAttribute("role","status");
 const save=button("להוריד יומן מחקר מקומי",()=>saveLocalText(JSON.stringify({...researchLog.snapshot(),variant:ownershipEnabled()?"ownership":"baseline",remap:remapEnabled(),earlyAccess:earlyAccessEnabled(),actionContext:actionContextEnabled(),actionGate:new URLSearchParams(location.search).get("gate")==="1"},null,2),"compass-research.json"),panel,"secondary");
 function refresh(){save.disabled=!researchLog.enabled;note.textContent=researchLog.enabled?"התיעוד פעיל בזיכרון הדף בלבד. רענון הדף מוחק אותו.":"התיעוד כבוי והיומן ריק.";}
 check.onchange=()=>{if(check.checked){researchLog.enable();researchLog.setVisible(!document.hidden);researchEvent("screen",p.querySelector("[data-gap]")?.dataset.gap|| (p.querySelector(".value-discovery")?"results":p.querySelector("#input")?"input":"other"));}else researchLog.disable();refresh();};refresh();
}
function ownershipControl(parent,v){
 const box=el("section",undefined,parent,"ownership-control");
 const l=el("label","איך הייתם מתארים את היכולת הזאת במילים שלכם? (לא חובה)",box);
 const t=el("textarea",undefined,box);t.id="own-capability-"+v.id;l.htmlFor=t.id;t.maxLength=500;t.rows=2;t.placeholder=v.title;
 const hint=el("p","אפשר להמשיך עם הכיוון המוצע, או לדייק את המשמעות. ההגדרה שלכם אינה הוכחה ליכולת.",box,"small");
 const choices=el("fieldset",undefined,box);el("legend","מה השתנה?",choices);choices.hidden=true;
 let choice="",cta=null;
 for(const [id,name] of [["same","אותה משמעות, במילים מדויקות יותר"],["reframe","המשמעות השתנתה – לבדוק כיוון מחדש"]]){
  const lab=el("label",undefined,choices,"five-ai-choice");const radio=el("input",undefined,lab);radio.type="radio";radio.name="own-choice-"+v.id;radio.value=id;el("span",name,lab);radio.onchange=()=>{if(radio.checked){choice=id;refresh();}};
 }
 function refresh(){const edited=Boolean(t.value.trim());choices.hidden=!edited;if(cta){cta.disabled=edited&&!choice;cta.textContent=edited&&choice==="reframe"?"להגדיר כיוון לפי ההבחנה שלי":cta.dataset.originalLabel;}hint.textContent=edited&&choice==="reframe"?"נשמור את התיאור המקורי ואת ההבחנה שלכם. לא נעביר את ההצעה הישנה לכיוון החדש בלי בדיקה.":"אפשר להמשיך בלי לערוך. אם שיניתם את המשמעות, נבדוק מחדש את הכיוון.";}
 t.oninput=()=>{choice="";for(const r of choices.querySelectorAll("input"))r.checked=false;refresh();};
 return {plan:()=>ownershipPlan(v.title,t.value,choice),bind:b=>{cta=b;cta.dataset.originalLabel=b.textContent;refresh();}};
}
// A continuation file is the journey the person saved on the action screen. Only fields whose type matches are taken back.
function restoreJourney(text){let d;try{d=JSON.parse(text)}catch{return null}if(!d||typeof d!=="object"||Array.isArray(d)||typeof d.deliverable!=="string"||typeof d.buyer!=="string"||!Object.hasOwn(d,"access")||!Object.hasOwn(d,"confirmed"))return null;const base=journeyState({});for(const [k,v] of Object.entries(d)){if(k==="__proto__"||k==="constructor"||k==="prototype")continue;if(Object.hasOwn(base,k)&&base[k]!==null&&v!==null&&typeof base[k]!==typeof v)continue;base[k]=v;}return base;}
function commitOwnership(control,candidates=[]){
 if(!control)return;
 const plan=control.plan();researchEvent("ownership",plan.kind);
 if(plan.kind==="reframe"){const prior=J;const updated=applyOwnership(J,plan);J=journeyState(updated);J.ownCapability=updated.ownCapability;J.ownershipStatus=updated.ownershipStatus;if(remapEnabled())J.remapOptions=remapOptions(plan.wording,candidates,VREL,prior.family,prior.deliverable); }
 else if(plan.kind==="same"){J.ownCapability=plan.wording;J.ownershipStatus="same_meaning";}
}
function start(landing=false){if(landing&&fiveWins()&&!document.querySelector(".example-try")){const example=document.querySelector(".example-sheet");button("לנסות את הדוגמה",()=>{input="אספתי תשובות של עובדים ותיקים ובעזרת ChatGPT הפכתי אותן למדריך לנציגים חדשים. למדתי ChatGPT בקורס AI.";kind="example";discoveryBaseline=null;discoveryBaselineDraft="";runDiscovery(true)},example,"example-try secondary");}if(landing){discoveryBaseline=null;discoveryBaselineDraft="";atlasMotionPlayed=false;resetClarity();if(modelPilot()){document.documentElement.dataset.modelOn="1";intro.querySelector(".kicker").textContent="לבעלי ניסיון מקצועי ויכולות AI מעשיות";intro.querySelector("#hero-title").textContent="למדתם AI. איזה שירות תוכלו להציע?";intro.querySelector(".lead").textContent="ספרו על משימה שעשיתם או על רעיון לשירות.";if(!uxPilot()||!document.querySelector("footer.ux-footer"))document.querySelector("footer p").textContent="כלי ניסיוני. הטקסט שלכם נשלח ל-Claude רק אחרי שאישרתם אותו. אין הבטחה לביקוש או להכנסה."}if(uxPilot()){intro.querySelector(".kicker").textContent="לבעלי ניסיון מקצועי ויכולות AI מעשיות";intro.querySelector("#hero-title").textContent="מה אפשר להציע מתוך הניסיון שלכם?";intro.querySelector(".lead").textContent="גלו כיוון אפשרי להכנסה או בררו מה מבסס כיוון שכבר חשבתם עליו ומה עוד חסר.";intro.querySelector(".outcome-intro").textContent="בסיום תוכלו להבין:";const li=intro.querySelectorAll(".outcome-list li");["איזה כיוון אפשר לבחון","על מה הוא מבוסס","מה עדיין צריך לברר"].forEach((s,i)=>li[i].textContent=s);intro.querySelector(".entry-time").textContent="חינם, ללא הרשמה.";intro.querySelector("#route-existing .route-copy strong").textContent="יש לי כיוון";intro.querySelector("#route-existing .route-copy span").textContent="להבין על מה הוא נשען ומה עדיין חסר";intro.querySelector("#route-discover .route-copy strong").textContent="עדיין אין לי כיוון";intro.querySelector("#route-discover .route-copy span").textContent="לזהות מה אוכל להציע מתוך הניסיון";const routeBox=intro.querySelector(".entry-routes");routeBox.prepend(intro.querySelector("#route-existing"));document.title="מצפן | מה אפשר להציע מתוך הניסיון שלכם?";landingJourney();const example=intro.querySelector(".example-sheet");example.querySelector("h2").textContent="כך נראית תוצאה אפשרית";const exampleRows=example.querySelectorAll(".example-output div");[["כיוון לבדיקה","ערכת קליטה לנציגים חדשים"],["על מה הוא מבוסס","ניסיון בהפיכת תשובות של עובדים ותיקים למדריך שימושי"],["מה עדיין חסר","האם מנהלי צוותים זקוקים לערכה כזאת היום"]].forEach(([k,v],i)=>{exampleRows[i].querySelector("dt").textContent=k;exampleRows[i].querySelector("dd").textContent=v;});intro.querySelector(".outcome-intro").textContent="בסיום תוכלו להבין:";}}intro.hidden=!landing;p.hidden=landing;document.querySelector("#route-discover").onclick=()=>{if(uxPilot())uxRoute="discover";show(start)};document.querySelector("#route-existing").onclick=startExisting;bindEntryInspection();p.classList.remove("results");p.replaceChildren();button("לבחירת מסלול",returnToRoutes,p,"text-action back-route");if(uxPilot())el("p","מקרה אחד מהניסיון",p,"kicker");let lens=clarityLens("input");if(landing)resetClarity();let l=el("label",uxPilot()?"מתי בפעם האחרונה מישהו נעזר בניסיון שלכם?":modelPilot()?"מתי בפעם האחרונה מישהו נעזר בכם כדי לעשות משהו שהיה לו קשה לעשות בעצמו?":"מה עשיתם בפועל בעבודה או במסגרת אחרת?",uxPilot()?p:el("h1",undefined,p,"entry-heading"),"entry-label");l.htmlFor="input";let hint=el("p","היזכרו במשימה מסוימת: מה היה המצב, מה עשיתם בעצמכם ומה קרה אחר כך, אם ידוע. אפשר לתאר גם משימה שגרתית או ניסיון שקדם ללימודי AI. אפשר גם להדביק קטע מניסיון מקצועי או מקורות חיים בעברית או באנגלית, ללא שמות, פרטי קשר, מידע רפואי, פרטי לקוחות או מידע חסוי. אם למדתם כלי AI, ציינו אותו.",p,"small");hint.id="input-hint";if(modelPilot()&&!uxPilot())hint.textContent="מקרה אחד מספיק: מה היה המצב, מה עשיתם בעצמכם ומה קרה אחר כך. אם השתמשתם בכלי AI, ציינו אותו. בלי שמות, פרטי קשר או מידע חסוי.";if(uxPilot())hint.textContent="תארו מקרה אחד: מה עשיתם בעצמכם ומה השתנה, אם ידוע. ציינו שימוש ב-AI אם רלוונטי. בלי שמות, פרטי קשר או מידע חסוי.";let t=el("textarea");t.id="input";t.setAttribute("aria-describedby","input-hint privacy-notice");t.maxLength=INPUT_LIMIT;t.value=input;t.placeholder="למשל: הדרכתי עובדים חדשים, הכנתי מדריכים וטיפלתי בפניות מורכבות. למדתי ChatGPT בקורס.";if(uxPilot())t.placeholder="למשל: הכנתי מדריך לעובדים חדשים כדי שיוכלו למצוא תשובות בלי לפנות לעובדים ותיקים.";if(discoveryBaseline===null){let pre=el("details",undefined,p,"entry-more");el("summary","מה כבר שקלתם להציע? (לא חובה)",pre);let lab=el("label","אילו שירותים אתם חושבים שאתם יכולים להציע כרגע? אפשר גם לציין שאין לכם כיוון.",pre);lab.htmlFor="discovery-before";let bt=el("textarea",undefined,pre);bt.id="discovery-before";bt.maxLength=500;bt.value=discoveryBaselineDraft;bt.oninput=()=>discoveryBaselineDraft=bt.value;el("p","בלי פרטים מזהים. תוכלו להשוות לעצמכם אחרי השימוש. התשובה אינה משמשת לבחירת הכיוונים.",pre,"small");}let r=el("div","",p,"entry-actions");let notice=el("p","חינם, בלי הרשמה. אין חובה למסור מידע. בגרסת הניסוי הזאת הכיוונים מחולצים לפי כללים בדפדפן, ללא שליחת התיאור למודל. התוצאה היא כיוון לבדיקה, ולא אימות ביקוש.",r,"small");notice.id="privacy-notice";if(modelPilot())notice.textContent="הטקסט נשלח ל-Claude רק אחרי שתראו אותו ותאשרו. אפשר גם לנתח בלי לשלוח. התוצאות הן השערות לבדיקה.";let b=button(modelPilot()?"לנתח מקומית, ללא שליחה":"לגלות כיוונים מהניסיון שלי",()=>runDiscovery(true),r,modelPilot()?"secondary":"primary");let modelButton=null;if(modelPilot()){modelButton=button(uxPilot()?"לנתח עם Claude":"לבדוק את הערך שכבר יצרתי בעזרת Claude",()=>runDiscovery(false),r,"primary");modelButton.disabled=kind!=="description"||input.trim().length<12;r.insertBefore(modelButton,b);}let privacyMore=el("details",undefined,r,"clarity-secondary");el("summary","פרטיות ומידע על התיאור",privacyMore);link("מדיניות פרטיות וזכויות עיון ותיקון","/privacy.html",privacyMore);el("p","עד 6,000 תווים. זיהוי הפרטים המזהים חלקי בלבד. בדקו שאין שמות, פרטי קשר, מידע רפואי, מידע על לקוחות או סודות עסקיים.",privacyMore,"small");const feedback=uxPilot()?inputFeedback(r,t,"input-feedback"):null;if(feedback)r.insertBefore(r.querySelector("#input-feedback"),modelButton||b);const missing=uxPilot()?null:el("p","כתבו מקרה אחד, אפילו בשורה אחת, והכפתורים ייפתחו.",r,"small");if(missing){missing.id="input-missing";r.insertBefore(missing,modelButton||b);}const update=()=>{const state=inputReadiness(input,INPUT_LIMIT);if(missing)missing.hidden=input.trim().length>=12;b.disabled=uxPilot()?!state.ready:input.trim().length<12;if(modelButton)modelButton.disabled=kind!=="description"||(uxPilot()?!state.ready:input.trim().length<12);if(feedback)feedback(state.message||(modelButton&&kind==="document"?"תיאור מקובץ מנותח מקומית בלבד.":""));};update();t.oninput=()=>{input=t.value;markInputReady(lens,input);if(kind==="example")kind="description";update();};let secondary=el("div","",p,"entry-secondary");button("לנסות עם דוגמה",()=>{input="אספתי תשובות של עובדים ותיקים ובעזרת ChatGPT הפכתי אותן למדריך לנציגים חדשים. למדתי ChatGPT בקורס AI.";kind="example";discoveryBaseline=null;discoveryBaselineDraft="";runDiscovery()},secondary,"text-action");button("לנסות דוגמת ניסיון מקצועי",()=>{input=RESUME_DEMO;kind="example";discoveryBaseline=null;discoveryBaselineDraft="";runDiscovery(true)},uxPilot()?secondary:p,"text-action fold-later");button("קשה להיזכר? תארו מקרה אחד",()=>show(guidedCase),secondary,"text-action");let more=el("details",undefined,p,"entry-more");el("summary","קורות חיים או ניסיון נוסף (לא חובה, TXT)",more);let f=el("input",undefined,more,"upload");f.type="file";f.accept=".txt,text/plain";f.setAttribute("aria-label","טעינת קובץ טקסט");let status=el("p","אפשר להעלות קטע מקורות חיים כקובץ TXT ללא שמות, פרטי קשר או מידע חסוי. הקובץ מחליף את התיאור ונקרא רק בדפדפן.",more,"small");f.onchange=async()=>{let x=f.files[0];if(!x)return;if(x.size>96000){status.textContent="הקובץ גדול מדי. הדביקו קטע קצר יותר.";return}try{let text=await x.text();if(text.length>INPUT_LIMIT){status.textContent="הקובץ ארוך מדי. בחרו קטע עד 6,000 תווים.";return}input=text;kind="document";start()}catch{status.textContent="לא ניתן לקרוא את הקובץ."}};let back=el("details",undefined,p,"entry-more");el("summary","חזרה למסע ששמרתם (קובץ המשך)",back);let bf=el("input",undefined,back,"upload");bf.type="file";bf.accept=".json,application/json";bf.setAttribute("aria-label","טעינת קובץ המשך");let bs=el("p","הקובץ שהורדתם במסך הפעולה. הוא נקרא רק בדפדפן ולא נשלח.",back,"small");bs.setAttribute("role","status");bf.onchange=async()=>{let x=bf.files[0];if(!x)return;if(x.size>400000){bs.textContent="הקובץ גדול מדי לקובץ המשך.";return}try{const r=restoreJourney(await x.text());if(!r){bs.textContent="זה לא קובץ המשך של המצפן.";return}J=r;cameBack=true;show(journey)}catch{bs.textContent="לא ניתן לקרוא את הקובץ."}};let other=el("details",undefined,p,"entry-more");el("summary","כלים נוספים לגילוי ניסיון",other);link("ProofMiner",LINKS.proof,other);el("p","כלי נפרד לארגון ראיות לניסיון מקצועי.",other,"small");researchBasis();foldRest("קורות חיים, חזרה למסע ששמרתם ועוד");if(uxPilot()&&!landing)renderJourneyShell()}
function results(keep=false){captureDiscoveryBaseline();if(discoveryRoute(input)==='clarify'){clarification();return;}intro.hidden=true;p.classList.add('results');p.replaceChildren();el('p',kind==='example'?'דוגמה להמחשה בלבד':modelFor(input)?'כיוונים שהציע המודל':'כיוונים לפי כללים מקומיים',p,uxPilot()?'kicker ux-provenance':'kicker');let heading=el('h2',modelPilot()?'מה אפשר להציע מהניסיון שלכם?':'מה אפשר לבנות מהניסיון שלכם?');if(modelUnavailable)el('p',modelCancelled?'בחרתם להמשיך מקומית. הכיוונים מבוססים על כללים בדפדפן.':'Claude לא זמין כרגע. אלה כיוונים לפי כללים מקומיים בדפדפן.',p,'small');let valueShown=valueSection(input);if(fiveWins()&&kind==='example'&&valueShown){const tryOwn=el('div',undefined,p,'five-own');el('p','עכשיו אפשר לבדוק מה מסתתר בניסיון שלכם.',tryOwn);button('לנסות עם הניסיון שלי',()=>{input='';kind='description';discoveryBaseline=null;discoveryBaselineDraft='';resetClarity();show(start)},tryOwn,'secondary');}if(p.querySelector('.quiet-discovery')){heading.textContent=uxPilot()?'כיוון אפשרי מהניסיון שלכם':'מה אפשר לבנות מהניסיון שלכם?';if(uxPilot())heading.classList.add("ux-context-heading");p.dataset.designView='resume';}else clarityLens(valueShown?"results":"clarify",null,heading);if(!valueShown&&routing(hits,s,skip.length>0)!=='candidate')caseNudge();if(!valueShown){el('p','אפשר לבחור פעולה אחרת או לתאר מקרה אחד, בלי להסתמך על כיוון שלא התאים.');button('לבחור פעולה אחרת',()=>show(clarification),p,'primary');}if(!valueShown&&routing(hits,s,skip.length>0)==='candidate')caseNudge();const quiet=p.querySelector(".quiet-discovery");const before=new Set(p.children);renderFieldReport(p,"offer",{fieldStatus:""});optionalHelp();let r=el('div','',p,'row');button('לבחור פעולה אחרת שעשיתי',()=>show(clarification),r,'text-action');button('לחזור ולערוך את התיאור',()=>show(start),r,'text-action');related('results');if(quiet){const extras=[...p.children].filter(x=>!before.has(x));const footer=el('details',undefined,p,'quiet-evidence quiet-footer');el('summary','עזרה או חזרה לעריכה',footer);extras.forEach(x=>footer.append(x));}foldRest('עזרה וכלים נוספים');if(uxPilot())renderJourneyShell();}
function detail(){intro.hidden=true;p.classList.add('results');p.replaceChildren();let o=O[chosen];el('p','כיוון שבחרתם לבדוק',p,'kicker');el('h2',o[2]);let f=el('div','',p,'facts');fact('מה תציעו',o[5],f);fact('למי',o[3],f);el('p','הבעיה שאפשר לבדוק: '+o[4]);if(o[9]){el('p','הקשר לניסיון שלכם: '+o[9]);el('p','זו השערת העברה בין הקשרים. המקורות הם אותות שוק; התאמת הידע לענף ויכולת האספקה עדיין דורשות בדיקה.',p,'small');}let draft=el('section','',p,'next');el('p','טיוטה לבדיקה, לא הצעה סופית',draft,'kicker');el('h3','כך אפשר להסביר את השירות',draft);el('p',offerDraft(o),draft);marketEvidence(o,p);el('h3','לפני שבונים משהו');el('p','שאלה אחת שתעזור לבחור צעד שמתאים למצב שלכם:');let rr=el('div','',p,'row');let opts=['עדיין לא דיברתי עם לקוח על זה','אני מכיר אנשים שנתקלים בבעיה','כבר ביקשו ממני עזרה בנושא'];opts.forEach((t,i)=>{let b=button(t,()=>{answer=i;detail()},rr,'chip');b.setAttribute('aria-pressed',String(answer===i))});let action=planFor(o,answer,a.includes(o[1]));let n=el('section','',p,'next');el('h3','מה לעשות עכשיו',n);el('p',action,n);el('p','שאלה לשיחה: '+o[6],n);let msg='היי, אני בוחן/ת אפשרות לשפר תהליך בעזרת AI. אשמח לשמוע על מקרה אמיתי מהעבודה שלכם. '+o[6]+' אפשר לדבר עשר דקות?';el('div',msg,n,'quote');let d=el('details',undefined,p);el('summary','מה ידוע על הביקוש?',d);el('p','יש אותות כלליים לשימוש עסקי ב-AI, אבל עדיין לא בדקנו אם הקונה המסוים ירצה לשלם על ההצעה שלכם.',d);link('דוחות הסוכנות לעסקים קטנים ובינוניים בישראל','https://www.sba.org.il/hb/PolicyAndInformation/Researches/Pages/default.aspx',d);el('p','השאלה החשובה היא אם הבעיה קיימת אצל הקונה ובאיזו תדירות, לא כמה פופולרי AI באופן כללי.',d,'small');let g=el('div','',p,'section');el('label','איך הייתם מתארים במילים שלכם את מה שתרצו להציע? (לא חובה)',g);let t=el('textarea',undefined,g);t.value=goal;t.maxLength=1000;t.placeholder='אפשר להשאיר ריק. זו הבחירה שלכם.';t.oninput=()=>goal=t.value;let r=el('div','',p,'row');button('לשמור את הכיוון שלי',()=>{let out=[o[2],'טיוטה: '+offerDraft(o),'מה אפשר להציע: '+o[5],'למי: '+o[3],'הבעיה לבדיקה: '+o[4],'הצעד הבא: '+action,'שאלת בדיקה: '+o[6],'פתיחה לשיחה: '+msg,MARKET[o[0].replace(/^struct_/, '')]?.[1]||'',goal?'במילים שלי: '+goal:'','השערה לבדיקה. אין אימות ביקוש או יכולת אספקה.'].filter(Boolean).join('\n\n');let u=URL.createObjectURL(new Blob([out],{type:'text/plain;charset=utf-8'}));let a=document.createElement('a');a.href=u;a.download='הכיוון-העסקי-שלי.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),500)},r,'primary');button('לחזור לכיוונים האחרים',()=>show(results),r,'secondary');contactBlock('detail');related('detail')}if(uxPilot())document.documentElement.dataset.uxPilot="1";start(true);if(uxPilot())organizePilotFooter();openResumeLink();addEventListener("hashchange",openResumeLink);if(new URLSearchParams(location.search).get("demo")==="resume"){input=RESUME_DEMO;kind="example";runDiscovery(true);}