import {renderDemand,renderWhoPays} from "./demand-sources.js";
import {inspectText,INPUT_LIMIT} from "./privacy.js";
import {readProfile,journeyProfile,profileRows,contextMode,internalTest,reportedCues} from "./journey-profile.js";
import {selectIntervention} from "./next-intervention.js";
import {compareOpportunities,boundFirstTest} from "./opportunity-comparison.js";
import {reuseProof,assetNeed,researchBrief,contactStep} from "./asset-assistance.js";
import {outcomeOptions,outcomePlan,applyOutcome} from "./action-outcome.js";
import {existingBusinessSuggestion,applyBusinessSuggestion,clearBusinessSuggestion,businessSuggestionActive} from "./business-responsibility.js";
import {decisionSnapshot,decisionText,decisionChoices,decisionProvenance,resetDecision,resetBuyerContext,toldBasis} from "./decision-ux.js";
import {journeyStations,journeyOrientation} from "./journey-shell.js";
import {transitionFeedback} from "./transition-feedback.js";
import {inputReadiness,decisionFeedback,toolForGap} from "./interaction-ux.js";
import {captureInferenceTrace,activeInferenceTrace} from "./inference-trace.js";
import {findingLabels,prepareFinding} from "./tool-return.js";
import {readingOffer} from "./reading-offer.js";
import {ownershipPlan,applyOwnership,createResearchLog,actionTest,remapOptions,useRemap,ownParts,priorPurposes,priorResponses,capturePriorAction,priorActionPlan} from "./transition-ownership.js";
import {pilotSearch} from "./pilot-link.js";
import {readOwnCase,readAsked,readGoal,readHours,readPaid,readRequests} from "./own-words.js";
import {freshPlan,readPlan,basePhrase,applyWay,planText} from "./economic-scenario.js";
import {renderOwnWords,renderWays,renderPlan,renderWayQuestion,renderHardBefore,renderAsk,renderOtherNeed,renderStopNote,renderLikePlaces,firstTest,whyChange,priceReminder} from "./early-value-view.js";
import {calendarFile} from "./calendar-file.js";
import {renderPayerSearch,PAYER_STEP,buyerStep,stepLabel,knownPerson} from "./payer-search.js";
import {messageFor,draftNotes,madeAtWork} from "./first-message.js";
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
 for(const k of ["before","action","after"])if(offerReading(p,k,d[k],{again:()=>{show(guidedCase);document.querySelector("#case-"+k)?.focus()}}))break;
 let next=el("section","",p,"next");el("h3","איפה עוד שינוי כזה יכול להיות שימושי?",next);
 el("p","נסו לחשוב על אדם או עסק שנתקל במצב דומה היום. אין צורך להחליף מקצוע; אפשר לבדוק קודם את אותו סוג בעיה בהקשר חדש.",next);
 let label=el("label","למי הייתם רוצים לבדוק את זה? (לא חובה)",next);label.htmlFor="case-buyer";let b=el("input",undefined,next);b.id="case-buyer";b.type="text";b.maxLength=1500;b.value=caseData.buyer;b.placeholder="אדם, עסק או מצב שאתם מכירים";b.oninput=()=>{caseData.buyer=b.value;q.textContent=caseDraft(caseData).question};
 let q=el("p",d.question,next,"quote");
 let ownHost=next;if(uxPilot()){ownHost=el("details",undefined,next,"clarity-secondary case-own-optional");el("summary","כבר יש לכם הצעה במילים שלכם? (לא חובה)",ownHost);ownHost.open=!!d.own;}else el("h3","איך הייתם מתארים את מה שאפשר להציע?",next);let lab=el("label","הצעה ראשונית במילים שלכם (לא חובה)",ownHost);lab.htmlFor="case-own";let t=el("textarea",undefined,ownHost);t.id="case-own";t.maxLength=1500;t.value=caseData.own;t.placeholder="אני יכול/ה לעזור ל... במצב של... באמצעות...";t.oninput=()=>caseData.own=t.value;
 el("p",d.test,next);
 el("p","זהו מבנה של ניסיון מדווח, לא הוכחה לבידול או לביקוש. עדיין לא ידוע האם אדם אחר ישלם על המענה, או האם AI יוכל לשפר אותו.",p,"small");
 let row=el("div","",p,"row");button("לגבש הצעה מהניסיון הזה",()=>show(openFromCase),row,"primary");button("לשמור את מפת ההזדמנות",()=>{let u=URL.createObjectURL(new Blob([caseExport(caseDraft(caseData))],{type:"text/plain;charset=utf-8"}));let a=document.createElement("a");a.href=u;a.download="מפת-הזדמנות-שלי.txt";a.click();setTimeout(()=>URL.revokeObjectURL(u),500)},row,uxPilot()?"secondary":"primary");if(uxPilot()){const nav=el("details",undefined,p,"clarity-secondary case-navigation");el("summary","לתקן את המקרה או לחזור לכיוונים נוספים",nav);button("לתקן את התיאור",()=>show(guidedCase),nav,"secondary");button("לחזור לכיוונים נוספים",()=>show(results),nav,"secondary");const help=el("details",undefined,p,"clarity-secondary case-help");el("summary","עזרה וכלים להמשך (לא חובה)",help);contactBlock("detail",help);related("detail",help);}else{button("לתקן את התיאור",()=>show(guidedCase),row,"secondary");button("לחזור לכיוונים נוספים",()=>show(results),row,"secondary");contactBlock("detail");related("detail");}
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
 return {origin:seed.origin||"graph",title:seed.title||"",source:seed.source||"",before:seed.before||"",action:seed.action||"",after:seed.after||"",buyer:seed.buyer||"",pain:seed.pain||"",deliverable:seed.deliverable||"",family:seed.family||"",market:seed.market||null,ai:seed.ai||"",confirmed:false,purpose:seed.purpose||"",judgmentQuestion:"",judgmentAnswer:"",supportMode:null,supportEvidence:"",ownDiscovery:"",discoveryStatus:"",discoveryLimit:"",beforeDiscovery:seed.origin==="existing"||typeof kind==="undefined"||kind==="example"||typeof discoveryBaseline==="undefined"?"":(discoveryBaseline??""),transferBoundary:seed.transferBoundary||"",demand:null,ability:null,access:null,aiUse:seed.aiUse||"",fieldStatus:"",price:"",priceMode:"",outreach:null,valueMetric:seed.valueMetric||"",valueLoss:seed.valueLoss||"",combination:seed.combination||"",lossOwner:"",alternative:"",valueEvidence:"",alternativeA:"",alternativeB:"",mechanism:seed.mechanism||"",firstTest:seed.firstTest||"",testSignal:seed.testSignal||"",marketContext:seed.marketContext||null,helpFocus:seed.helpFocus||"none",painMap:seed.painMap||null};
};const nextGap=function nextGap(j){
 if(typeof newPath==="function"&&newPath()&&j.confirmed&&j.supportLater&&j.supportMode==="explore"&&["asked","paid"].includes(j.demand)&&!j.actionOutcome&&!(j.priorAction&&priorActionPlan(j)))return "support";
 if(typeof interventionPilot==="function"&&interventionPilot()){const plan=selectIntervention(j,{evidence:supportBasis(j),hasBuyer:buyerSpecified(j),profile:j.profile});return plan.screen==="internal"?"ready":plan.screen;}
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
function originalSupportBasis(j){return String(j.supportEvidence||"").trim()||(!j.uxNeedsEvidenceReview&&(j.origin==="value"||j.origin==="case")?String(j.action||j.source||"").trim():"");}
function supportBasis(j){const basis=originalSupportBasis(j);return typeof assetPilot==="function"&&assetPilot()?reuseProof(j,basis,reportedProofEligible):basis;}
function reportedProofEligible(value){return !!String(value||"").trim()&&!ownershipConcern(value)&&!/(?:^|[\s,])(?:אם|אילו|לו)\s/.test(value);}
function supportPlan(j){
 const evidence=supportBasis(j);
 return {basis:evidence,claim:(j.supportMode==="grounded"||typeof newPath==="function"&&newPath()&&j.supportMode!=="practice")&&evidence?"אפשר לתאר את הניסיון שדיווחתם ולבדוק אם הוא רלוונטי ללקוח.":j.supportMode==="practice"?"עדיין לא נציע תוצר בתשלום.":"אפשר לברר צורך בלי להציג ניסיון או יכולת שלא הוכחו.",limit:"לא מבטיחים תוצאה, ביקוש או תוצר שלא נוסה.",test:smallPartStep(j.smallPart||j.deliverable)+" הכינו דוגמה על מידע מדומה או לא חסוי, ובדקו אם היא עובדת לפי תנאי קבלה שתבחרו."};
}
// A deliverable written as a paragraph or as several offers is not "a small part"; echoing it back verbatim read as no reading at all (field test, 16.12). Short single deliverables are still named.
function backFromReady(){J.actionOutcome=null;J.supportMode=null;J.fieldStatus="";J.demand=null;J.ability=null;J.access=buyerSpecified(J)?null:"none";J.outreach=null;J.price="";J.priorAction=null;if(newPath()&&J.uxProvenance==="own"){J.supportMode="explore";J.supportLater=true;}show(journey)}
function smallPartStep(d){const t=String(d||"").trim().replace(/[.\s]+$/,"");if(!t)return "בחרו חלק קטן מתוך תוצר אחד.";const several=t.length>90||/[.!?;]\s+\S/.test(t)||/\s(?:or|או)\s/i.test(t);return several?"התוצר שתיארתם כולל כמה דברים. בחרו אחד מהם, וממנו חלק קטן.":"בחרו חלק קטן מתוך התוצר: "+t+"."}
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
function saveLocalText(text,name){
 const u=URL.createObjectURL(new Blob([text],{type:"text/plain;charset=utf-8"}));const a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),500);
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
 for(const key of ["title","ai","aiUse","supportEvidence","judgmentQuestion","judgmentAnswer","ownDiscovery","discoveryStatus","discoveryLimit","transferBoundary","fieldStatus","valueMetric","valueLoss","combination","mechanism","firstTest","testSignal","lossOwner","alternative","valueEvidence","alternativeA","alternativeB","price","remapSource","smallPart"])j[key]="";
 for(const key of ["market","marketContext","painMap","supportMode","demand","ability","access","outreach"])j[key]=null;
 j.helpFocus="none";j.priorAction=null;j.actionOutcome=null;
}
const commercialReady=function commercialReady(j){return j.confirmed&&j.supportMode==="grounded"&&!!supportBasis(j)&&buyerSpecified(j)&&!!j.pain.trim()&&!!j.deliverable.trim()&&["asked","paid"].includes(j.demand)&&j.ability==="tested"&&j.access==="direct";};
// The price field opens once a buyer is named and a need was reported (asked or paid). Before that the next step is discovery, not pricing; never in practice.
const priceStepOpen=j=>buyerSpecified(j)&&j.supportMode!=="practice"&&["asked","paid"].includes(j.demand);
const journeyOutput=function journeyOutput(j){
 let ready=commercialReady(j);
 // The pain is written in the buyer's voice ("we keep..."). Spliced into the sender's sentence it reads as the sender's own claim, so every draft quotes it as how the situation may sound and asks whether it is familiar.
 const sounds="«"+String(j.pain||"").trim().replace(/[.\s]+$/,"")+"»";
 const offer="טיוטת שירות לבדיקה: "+j.deliverable+" עבור "+(j.buyer||"קהל שטרם נבחר")+". המצב שנרצה לשפר: "+j.pain+".";
 const review=j.priorAction?priorActionPlan(j):null;
 if(review)return {offer,next:review.next,mode:"review",msg:"",ready:false,review};
 let next,mode,msg;
 if(j.supportMode==="practice"){mode="practice";next=supportPlan(j).test;msg="";}
 else if(!buyerSpecified(j)){mode="locate";next="בחרו אדם אחד שכבר נעזר בכם בעבר. בדקו מי עוד נמצא היום במצב דומה, לפני שמנסחים פנייה לקהל.";msg="";}
 else if(j.access==="none"){mode="locate";next="בחרו אדם אחד שמכיר את הקהל, ובקשו היכרות. אין צורך לבנות מוצר כדי להתחיל.";msg="היי, אני בוחן/ת כיוון לשירות עבור "+j.buyer+". עולה לך אדם שמכיר מצב שנשמע כך: "+sounds+"? אם כן, אשמח שתבדוק/י איתו אם מתאים לו להכיר.";}
 else if(j.access==="intro"){mode="intro";next="בקשו מהמכר לבדוק אם אדם מתאים מעוניין בהיכרות. אל תשלחו פנייה לאדם שלא הסכים לקבל אותה.";msg="היי, אני בוחן/ת מענה למצב שנשמע כך: "+sounds+". עולה לך מישהו מ"+j.buyer+" שזה רלוונטי עבורו? אם מתאים, אפשר לבדוק איתו אם ירצה שנכיר.";}
 else if(ready){mode="pilot";const price=String(j.price||"").trim();next=price?"בדקו עם הקונה מקרה אחד, תוצר, תנאי קבלה ולוח זמנים, ואמרו את המחיר שבחרתם: "+price+".":"בדקו עם הקונה מקרה אחד, תוצר, תנאי קבלה ולוח זמנים. בחרו מחיר ראשוני משלכם ואמרו אותו בשיחה, במקום לבקש מהקונה לנקוב בו.";msg="היי, אני בוחן/ת פיילוט קטן: "+j.deliverable+". הוא מיועד למצב שנשמע כך: "+sounds+"."+(price?" המחיר לפיילוט כזה: "+price+".":"")+" מתאים לדבר על מקרה אחד כדי לבדוק אם זה רלוונטי אצלכם, מה יהיה שימושי ומה כלול?";}
 else {mode="discovery";next=j.ability==="tested"?"בררו תחילה מה קורה אצל הקונה בפועל ומה מחיר הבעיה, לפני הצעת מחיר.":"בררו צורך אמיתי בשיחה; אם יש התאמה, התנסו בתוצר מצומצם על מידע לא חסוי לפני התחייבות.";msg="היי, אני בודק/ת אם המצב הזה מוכר לך: "+sounds+". אם כן, אשמח להבין איך מתמודדים היום ומה עדיין לא עובד. מתאים לדבר עשר דקות?";}
 if(typeof newPath==="function"&&newPath()&&["discovery","intro","pilot"].includes(mode)){const first=messageFor(j,{basis:originalSupportBasis(j),mode,older:msg});msg=first.msg;if(first.next)next=first.next;}
 if(j.outreach!==null&&buyerSpecified(j)&&mode!=="practice")msg=j.outreach;
 if(typeof assetPilot==="function"&&assetPilot()){const step=contactStep(j,{hasBuyer:buyerSpecified(j),mode});if(step){({next,msg,mode,ready}=step);}}
 if(typeof newPath==="function"&&newPath()&&mode==="locate")next=buyerSpecified(j)?PAYER_STEP:buyerStep(j);
 if(typeof comparisonPilot==="function"&&comparisonPilot())next=boundFirstTest(next,j.profile);
 if(typeof outcomePilot==="function"&&outcomePilot()){const outcome=outcomePlan(j,mode);if(outcome)return {offer,next:outcome.next,mode:"review",msg:"",ready:false,outcome,outcomeMode:mode,review:outcome};}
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
 d.open=g==="ready";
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
    ["מה ידוע ומה עדיין נבדק",["אות שוק","צורך בפועל","יכולת אספקה","הגעה לקונה","ערך כלכלי","מי סופג את ההפסד"]],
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
 ["אות שוק",j.market?"קישור קשור שנאסף מראש; לבדוק מקור":"אין מקור ממוקד"],
 ["צורך בפועל",j.demand===null?"טרם נשאל":({unknown:"אין עדות",known:"בעיה מוכרת למשתמש",asked:"בקשת עזרה מדווחת",paid:"תשלום קודם מדווח"})[j.demand]],
 ["יכולת אספקה",j.ability===null?"טרם נשאלה":({learned:"למידה בלבד",untested:"טרם נוסה",tested:"תוצר דומה נוסה לפי המשתמש"})[j.ability]],
 ["הגעה לקונה",j.access===null?"טרם נבדקה":({direct:"אדם נגיש",intro:"קשר מתווך",none:"טרם זוהה אדם"})[j.access]],
 ["ערך כלכלי",j.valueEvidence?"מידע שסיפק המשתמש: "+j.valueEvidence:j.valueMetric?"מדד לבדיקה: "+j.valueMetric:"טרם כומת"],["מי סופג את ההפסד",j.lossOwner||"טרם ידוע"],["הפעלה",j.priorAction&&priorActionPlan(j)?"פנייה שבוצעה לפי דיווח; בודקים תגובה לפני פנייה נוספת":nextGap(j)==="ready"?(j.supportMode==="practice"?"נבחרה בדיקת יכולת; אין טיוטת פנייה":buyerSpecified(j)?(typeof assetPilot==="function"&&assetPilot()&&j.access==="none"?"טרם זוהה אדם מתאים; אין טיוטת פנייה":"טיוטת פנייה מוכנה לבדיקה; לא נשלחה"):"קהל חסר; טרם גובשה פנייה"):"טרם גובשה"]
 ];
};const exportJourney=function exportJourney(j){
 let o=journeyOutput(j);
 return ["מפת הזדמנות עסקית | COR-SYS",j.source?"ניסיון מדווח: "+j.source:"",j.askedFor?"מה מבקשים מכם: "+j.askedFor:"",j.asks?"מי עוד פנה אליכם: "+j.asks:"",j.before?"מצב קודם: "+j.before:"",j.action?"פעולה: "+j.action:"",j.after?"שינוי מדווח: "+j.after:"",o.offer,"בסיס לפנייה: "+supportPlan(j).claim,supportBasis(j)?"מקרה מדווח: "+supportBasis(j):"",supportPlan(j).limit,j.transferBoundary?"גבול ההעברה לבדיקה: "+j.transferBoundary:"",...discoveryReflection(j),j.ownCapability?"הבחנה מקצועית שנוסחה על ידכם (לא ראיה): "+j.ownCapability:"",j.remapSource?"מקור נוסף שנבחר לבדיקה (דיווח עצמי, לא ראיה להתאמה): "+j.remapSource:"",...judgmentLines(j),j.aiUse?"שימוש מוצע ב-AI לפי התיאור שלכם: "+j.aiUse:"",j.family?"שאלה להעברה למשימת AI: "+explainValue({id:j.family}).question:"",...knowledgeMap(j).map(x=>x.join(": ")),j.market?"מקור לבדיקה: "+j.market[1]:"",j.alternative?"חלופה קיימת לפי המשתמש: "+j.alternative:"",j.combination?"השערת חיבור: "+j.combination:"",j.alternativeA?"בדיקת הצטלבות ראשונה: "+j.alternativeA:"",j.alternativeB?"בדיקת הצטלבות שנייה: "+j.alternativeB:"",j.mechanism?"השערת מנגנון מהכיוון המקורי: "+j.mechanism:"",j.firstTest?"בדיקה מוצעת לכיוון המקורי (יש להתאים אם נערך): "+j.firstTest:"",j.testSignal?"אות להמשך לבדיקה, לא תוצאה שנמדדה: "+j.testSignal:"",j.marketContext?"הקשר ענפי (לא ביקוש): "+j.marketContext.label+"; "+j.marketContext.current+"% במרץ 2026; "+j.marketContext.scope+"; "+j.marketContext.url:"",j.painMap?"מפת כאב אפשרית: "+j.painMap.audience+"; "+j.painMap.limit+"; "+j.painMap.url:"",j.price&&priceStepOpen(j)?"מחיר ראשוני שהמשתמש בחר לבדוק: "+j.price:"",o.review?o.review.summary:"",o.review?o.review.boundary:"", "הצעד הבא: "+o.next,o.msg?"טיוטת פנייה: "+o.msg:o.review?"לא הוכנה פנייה נוספת במסגרת בירור התגובה.":o.mode==="practice"?"נבחרה בדיקת יכולת לפני פנייה.":"טרם נוסחה פנייה לקהל ממוקד.","הצעת שירות ונכונות לשלם אינן מאומתות. הכלי לא שולח פניות.",...(j.fieldStatus&&typeof kind!=="undefined"?[fieldReport(nextGap(j),j,j.fieldStatus,kind==="example")]:[]),...(o.outcome&&typeof newPath==="function"&&newPath()?["מה זה מלמד: "+o.outcome.learned,"מה לקחת לפעם הבאה: "+o.outcome.carry]:[])].filter(Boolean).join("\n\n")+(typeof planBlock==="function"?planBlock(j):"");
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
};const journey=function journey(){
 if(!J){show(results);return}
 if(profilePilot()){J.profile=journeyProfile(J,input,{example:kind==="example"});if(J.confirmed&&contextMode(J.profile)!=="commercial"){renderInternalProfile(J.profile,J);return;}}
 intro.hidden=true;p.classList.add("results");p.replaceChildren();
 const g=nextGap(J);el("p",g==="ready"?"פעולה לבדיקה":"בירור ממוקד",p,"kicker");
 let stage={offer:uxPilot()&&J.origin==="existing"?"איזה כיוון כבר שקלתם?":"בדקו שהכיוון מתאים לכם",support:"מה תוכלו לספר ללקוח על מה שכבר עשיתם?",buyer:"למי אפשר להציע את זה?",demand:"מה ידוע לכם על הצורך?",ability:"מה כבר תוכלו לספק?",access:"למי אפשר לפנות?",ready:J.supportMode==="practice"?"בדיקה קטנה לפני פנייה":"הכיוון שלכם מוכן לבדיקה"};
 el("h2",stage[g]);
 clarityLens(g,J);
 let summary=el("details","",p,"journey-summary clarity-secondary");el("summary",g==="offer"?"מקור הכיוון שאתם בודקים":"השירות שאתם בודקים",summary);bidiText(el("strong","",summary),J.title||J.deliverable||"שירות שאתם מגדירים בעצמכם");if(g!=="offer"){fact("תוצר לבדיקה",J.deliverable,summary);if(J.buyer)fact("קהל אפשרי",J.buyer,summary);fact("מצב שהשירות אמור לשפר",J.pain,summary);}
 if(J.source){let d=el("details",undefined,summary);el("summary","מה מקור הכיוון?",d);el("p",J.source,d,"quote");el("p","ניסיון מדווח או בחירה שלכם. לא אימות עצמאי.",d,"small");}
 let q=el("section","",p,"journey-question");p.insertBefore(q,summary);q.dataset.gap=g;
 if(J.ownCapability){fact("ההבחנה שניסחתם בתחילת הדרך",J.ownCapability,q);if(J.remapSource){const d=el("details",undefined,q);el("summary","מקור נוסף שנבחר לבדיקה",d);el("p",J.remapSource,d,"quote");el("p","דיווח עצמי, לא אימות של ההתאמה להצעה.",d,"small");}if(J.ownershipStatus==="reframed"&&g==="offer")el("p","הכיוון הקודם לא הועבר. הגדירו תוצר ומצב לבדיקה לפי ההבחנה החדשה; אין עדיין ראיה שהיא מתאימה לקונה.",q,"small");}
 if(g==="offer"&&J.ownershipStatus==="case_own")offerReading(q,"direction",J.ownCapability,{local:{parts:!!ownParts(J.ownCapability).audience},pick:v=>{J.ownCapability=v;show(journey)},fields:[...(String(caseData.buyer||"").trim()?[]:["buyer"]),"before",...(J.deliverable.trim()?[]:["deliverable"])],use:v=>{if(v.buyer)J.buyer=v.buyer;if(v.before)J.pain=v.before;if(v.deliverable)J.deliverable=v.deliverable;show(journey)},again:()=>{show(caseResult);const own=document.querySelector("#case-own");own?.closest("details")?.setAttribute("open","");own?.focus()}});
 if(g!=="ready"){let reason=el("details",undefined,q,"stage-reason stage-focus clarity-reason");el("summary","למה השאלה הזאת?",reason);el("p",stageReason(g,J),reason);}
 function field(k,label,max=500,host=q){let l=el("label",label,host);l.htmlFor="j-"+k;let t=el("textarea",undefined,host);t.id="j-"+k;t.maxLength=max;t.value=J[k];t.oninput=()=>{if(bizPilot()&&J[k]!==t.value&&["deliverable","buyer","pain"].includes(k)&&clearBusinessSuggestion(J,k)){for(const key of ["buyer","pain"]){const f=document.querySelector("#j-"+key);if(f&&key!==k)f.value=J[key];}}if(J[k]!==t.value&&["deliverable","buyer","pain"].includes(k)&&g!=="buyer"){const selfReport=uxPilot()&&J.origin==="existing"?evidenceField?.value:null;invalidateOfferContext(J);if(uxPilot()){J.uxNeedsEvidenceReview=true;if(selfReport!==null&&selfReport!==undefined)J.supportEvidence=selfReport;}}if(uxPilot()&&k==="buyer"&&g==="buyer"&&J[k]!==t.value)resetBuyerContext(J);J[k]=t.value;if(g==="offer"){ok.disabled=offerIncomplete();if(offerFeedback)offerFeedback(J.deliverable.trim()?"":"כתבו את הכיוון כדי להמשיך. אפשר להשאיר את המידע הנוסף ריק.");if(draftOnly)draftOnly.disabled=!J.pain.trim()||!J.deliverable.trim();if(!J.judgmentAnswer)q.querySelector(".judgment-review")?.remove();}if(g==="buyer")ok.disabled=!J.buyer.trim();refreshJourneyLens(g,J);if(earlyAccessRefresh)earlyAccessRefresh();};return t;}
 function opts(items,key){for(const [val,label,desc] of items){let c=el("div","",q,"journey-choice");let b=button(label,()=>{J[key]=val;J.outreach=null;J.fieldStatus="";show(journey)},c,"secondary");b.setAttribute("aria-pressed",String(J[key]===val));if(desc)el("p",desc,c,"small");inspectJourneyChoice(c,key,val,J);}}
 let ok,draftOnly,earlyAccessRefresh,evidenceField,offerFeedback;
 const existingUx=uxPilot()&&J.origin==="existing";const offerIncomplete=()=>!J.deliverable.trim()||(!existingUx&&!(newPath()&&!J.uxFollowup)&&!J.pain.trim());
 if(g==="offer"){
 el("p",J.origin==="existing"?(existingUx?"גם רעיון ראשוני מספיק.":"כתבו את הכיוון שכבר יש לכם, גם אם עוד אינו שירות מוגדר. אין צורך לעבור שוב גילוי ניסיון."):"הטיוטה היא נקודת התחלה. שנו אותה אם היא לא מתארת את מה שתרצו לבדוק.",q);
 let purposeHint=null;
 if(J.origin==="existing"){
  const purposeHost=existingUx?el("details",undefined,q,"ux-optional-purpose"):q;if(existingUx)el("summary","מטרה נוספת להמשך (לא חובה)",purposeHost);
  let lab=el("label","מה תרצו להשיג כרגע? (לא חובה)",purposeHost);lab.htmlFor="j-purpose";
  let ps=el("select",undefined,purposeHost);ps.id="j-purpose";el("option","בלי בחירה, להמשיך במסלול הרגיל",ps).value="";
  for(const [key,label] of Object.entries(PURPOSE_OPTIONS))el("option",label,ps).value=key;
  ps.value=J.purpose;purposeHint=el("p",PURPOSE_HINTS[J.purpose]||"",purposeHost,"small");purposeHint.setAttribute("aria-live","polite");
  ps.onchange=()=>{J.purpose=ps.value;purposeHint.textContent=PURPOSE_HINTS[J.purpose]||"";draftOnly.hidden=J.purpose!=="offer";refreshJourneyLens(g,J);};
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
 const directionField=field("deliverable",existingUx?"הכיוון שלכם":"מה הלקוח יקבל?");if(existingUx)directionField.placeholder="למשל: הכנת מדריכי קליטה לעובדים חדשים";
 if(existingUx){const l=el("label","איזה מקרה מהניסיון שלכם קשור לכיוון? (אם יש)",q);l.htmlFor="ux-existing-evidence";evidenceField=el("textarea",undefined,q);evidenceField.id="ux-existing-evidence";evidenceField.maxLength=500;evidenceField.value=J.supportEvidence;evidenceField.placeholder="מה עשיתם בעצמכם ולמי זה עזר? אפשר לציין מטרה או אילוץ. בלי פרטים מזהים.";evidenceField.oninput=()=>{if(bizPilot()&&J.supportEvidence!==evidenceField.value&&clearBusinessSuggestion(J)){for(const key of ["buyer","pain"]){const f=document.querySelector("#j-"+key);if(f)f.value=J[key];}resetBuyerContext(J);}J.supportEvidence=evidenceField.value;resetDecision(J);J.supportMode=null;J.ability=null;J.outreach=null;};}
 const extraOffer=existingUx?el("details",undefined,q,"ux-optional-offer"):q;if(existingUx){el("summary","קהל וערך אפשרי (אם כבר ידועים)",extraOffer);extraOffer.open=!!(J.pain||J.buyer||J.uxEditing);}
 field("pain",existingUx?"מה זה עשוי לשפר עבור מישהו? (אם ידוע)":"באיזה מצב זה יכול לעזור?",500,extraOffer);field("buyer","למי זה עשוי להתאים? (אפשר להשאיר ריק ולבחור בהמשך)",500,extraOffer);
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
 const aiHost=uxPilot()?el("details",undefined,q,"ux-optional-ai"):q;if(uxPilot())el("summary","שימוש אפשרי ב-AI (לא חובה)",aiHost);let aiField=field("aiUse","איך תשתמשו ביכולת AI שכבר רכשתם כדי להפיק את התוצר? (לא חובה)",400,aiHost);aiField.placeholder="כלי שאתם יודעים להפעיל, מה הוא יעשה ומה תבדקו בעצמכם";el("p","כתבו רק מה שאתם יודעים לעשות או רוצים לבדוק. אין צורך לבנות דבר לפני שיחה עם קונה.",aiHost,"small");
 ok=button(existingUx?"לסכם מה ידוע על הכיוון":"זה כיוון שאני רוצה לבדוק",()=>{if(existingUx){J.supportEvidence=evidenceField.value.trim();resetDecision(J);openDecision();return;}J.confirmed=true;researchEvent("gate","confirmed");if(uxPilot()&&!J.uxFollowup){openDecision();return;}show(journey)},q,"primary");ok.disabled=offerIncomplete();
 if(existingUx){q.insertBefore(ok,extraOffer);offerFeedback=inputFeedback(q,directionField,"offer-feedback");offerFeedback(J.deliverable.trim()?"":"כתבו את הכיוון כדי להמשיך. אפשר להשאיר את המידע הנוסף ריק.");q.insertBefore(q.querySelector("#offer-feedback"),ok);const purpose=q.querySelector(".ux-optional-purpose");if(purpose)q.append(purpose);}
 if(J.origin==="existing"){
  draftOnly=button("לשמור טיוטת שירות ולעצור כאן",()=>saveLocalText(["טיוטת שירות, לא הצעה מאומתת",journeyOutput(J).offer,J.aiUse?"שימוש מוצע ב-AI: "+J.aiUse:"","טרם נבדקו צורך, יכולת אספקה או גישה לקונה."].filter(Boolean).join("\n\n"),"טיוטת-שירות.txt"),q,"secondary");
  draftOnly.hidden=J.purpose!=="offer";draftOnly.disabled=!J.pain.trim()||!J.deliverable.trim();
 if(existingUx)q.querySelector(".ux-optional-purpose")?.append(draftOnly);
 }
 if(!existingUx)button("לא מתאים, לחזור לגילוי",()=>{if(uxPilot()&&J.origin==="existing"){returnToRoutes();return;}show(J.uxProvenance==="own"?results:J.origin==="existing"?start:J.origin==="confirmed"?clarification:J.origin==="case"||J.origin==="value"&&J.before?openFromCase:results)},q,"secondary");
 }else if(g==="support"){
 const basis=supportBasis(J);let card=el("section",undefined,q,"support-basis");if(J.purpose==="practice")el("p","בחרתם לבדוק יכולת אספקה. אפשר להתחיל בדוגמה קטנה ללא פנייה לקונה; הבחירה עדיין בידיכם.",card,"small");else if(J.purpose==="buyer")el("p","בחרתם להתקדם ללקוח. אפשר לבחור שיחת בירור גם בלי להבטיח תוצר.",card,"small");
 el("p","חשבו מה הייתם יכולים לספר לאדם שמתעניין בשירות הזה.",card);
 if(basis){fact("משהו שסיפרתם שעשיתם",basis,card);el("p","האם זה ניסיון שתרצו להזכיר בשיחה על השירות? עדיין לא ידוע אם הלקוח צריך אותו.",card,"small");}
 else{el("p","אפשר להיזכר במישהו שכבר נעזר בכם או במשימה שהשלמתם. אם אין מקרה מתאים, אפשר להתחיל בשיחת בירור.",card,"small");}
 let l=el("label",basis?"להוסיף מקרה רלוונטי (לא חובה)":"מקרה אחד שכבר עשיתם בעצמכם (לא חובה)",card);l.htmlFor="j-supportEvidence";let t=el("textarea",undefined,card);t.id="j-supportEvidence";t.maxLength=500;t.value=J.supportEvidence;t.placeholder="מה עשיתם, ומה השתנה או מי נעזר בכם? ללא פרטים מזהים.";
 el("p","אפשר להתחיל גם בלי לדעת מראש מה יהיה הפתרון.",card,"small");
 const select=mode=>{if(uxPilot()&&J.supportEvidence!==t.value.trim())resetDecision(J);J.supportEvidence=t.value.trim();J.supportMode=mode;J.supportLater=false;J.outreach=null;J.fieldStatus="";researchEvent("gate","support_"+mode);show(journey)};
 const choices=el("div",undefined,card,"support-options");
 function supportChoice(label,mode){const c=el("div",undefined,choices,"journey-choice");const b=button(label,()=>select(mode),c,"secondary");inspectJourneyChoice(c,"supportMode",mode,J);return b;}
 let b=supportChoice("כן, יש לי ניסיון רלוונטי שאוכל לספר עליו","grounded");b.disabled=!supportBasis(J);t.oninput=()=>{if(uxPilot()&&J.supportEvidence!==t.value.trim())resetDecision(J);J.supportEvidence=t.value.trim();b.disabled=!supportBasis(J);refreshJourneyLens(g,J)};
 supportChoice("אני רוצה קודם להבין מה הלקוח צריך","explore");
 const practiceButton=supportChoice("אני רוצה קודם לנסות להכין דוגמה","practice");if(J.purpose==="practice")choices.insertBefore(practiceButton.parentElement,b.parentElement);
 }else if(g==="buyer"){
 el("p","חשבו על מי שנמצא היום במצב שתיארתם. מספיק אדם או סוג עסק אחד. אין צורך להגדיר שוק שלם.",q);field("buyer","אדם או סוג עסק");
 ok=button("להמשיך",()=>show(journey),q,"primary");ok.disabled=!J.buyer.trim();
 button("אין לי עדיין קהל",()=>{if(uxPilot())resetBuyerContext(J);J.buyer=UNSPECIFIED_BUYER;J.access="none";J.demand=null;J.ability=null;J.outreach=null;J.price="";J.fieldStatus="";show(journey)},q,"secondary");
 if(newPath())renderLikePlaces(q,{text:[J.source,J.action,J.askedFor,input].filter(Boolean).join(" "),told:J.paid?"paid":J.askedFor?"asked":"",asks:J.asks||"",onUse:who=>{const f=q.querySelector("#j-buyer");f.value=who;f.dispatchEvent(new Event("input",{bubbles:true}));f.focus();}});
 if(newPath()&&new URLSearchParams(location.search).get("demand")==="1")renderWhoPays(q,[J.deliverable,J.source,J.action]);
 }else if(g==="demand"){
 if(actionContextEnabled())renderPriorAction(q,J);
 el("p","העניין שלנו הוא מה קרה בפועל, לא האם הרעיון נשמע מעניין.",q);if(uxPilot()){const ex=el("details",undefined,q,"clarity-secondary demand-example");el("summary","דוגמה: מה נחשב סימן לצורך או לתשלום?",ex);fact("צורך מדווח","מנהל מספר שעובדים שואלים שוב ושוב את אותן שאלות.",ex);fact("בקשת עזרה","המנהל מבקש שתכינו מדריך. עדיין לא סוכם מחיר.",ex);fact("תשלום קודם","המנהל שילם על מדריך דומה. עדיין לא ידוע אם ירכוש את ההצעה החדשה.",ex);el("p","אלה דוגמאות להמחשה בלבד. בחרו לפי מה שקרה אצלכם.",ex,"small");}
 opts([["unknown","עדיין אין לי עדות שהבעיה קיימת אצל קונה","נתחיל בשיחת בדיקה."],["known","אני מכיר/ה אנשים שחווים את הבעיה","טרם ידוע אם ירצו לשלם."],["asked","כבר ביקשו ממני עזרה בעניין","בקשת עזרה אינה תשלום."],["paid","מישהו כבר שילם לי על עבודה דומה","עדיין צריך לבדוק התאמה להצעה החדשה."]],"demand");
 if(profilePilot()&&(stateAidCues(J).includes("method")||stateAidCues(J).includes("practical"))){const prior=q.querySelector(".prior-action");if(prior)prior.open=true;}
 const extra=el("details",undefined,q,"clarity-secondary");el("summary","מקורות שוק וערך עסקי (לא חובה)",extra);marketContextCard(J,extra);valueProbe(extra,J);if(J.market){el("p",J.market[2],extra,"small");link("מקור שוק קשור לבדיקה",J.market[1],extra);el("p","מקור שנאסף מראש, אינו אימות לקונה שלכם.",extra,"small")}
 }else if(g==="ability"){
 el("p","גם אם הבעיה קיימת, חשוב לדעת מה תוכלו להפיק בעצמכם. "+(J.ai?"יכולת רלוונטית לבדיקה: "+J.ai+".":""),q);
 opts([["learned","למדתי כלי AI, אבל עוד לא הפקתי תוצר דומה","אפשר לברר צורך, בלי להבטיח אספקה."],["untested","יש לי ניסיון מקצועי, אך התוצר החדש עוד לא נוסה","בדקו דוגמה מצומצמת."],["tested","כבר הפקתי תוצר דומה בעצמי","דיווח עצמי; עדיין יש להגדיר תנאי קבלה."]],"ability");
 }else if(g==="access"){
 offerReading(q,"buyer",J.buyer,{pick:v=>{J.buyer=v;show(journey)},again:()=>{J.buyer="";show(journey)}});
 el("p","נבדוק קודם אם יש אדם שאפשר לפנות אליו. אם אין, אין צורך לברר עדיין מחיר או יכולת אספקה.",q);
 opts([["direct","אני מכיר/ה אדם מהקהל שיכול לדבר איתי","אפשר להציע שיחת בדיקה."],["intro","אני מכיר/ה מישהו שיכול לחבר אותי","נכין בקשת היכרות."],["none","עדיין אין לי אדם מתאים","נבחר צעד לאיתור קשר, בלי לשלוח דבר."]],"access");
 }else{
 let o=journeyOutput(J);
 // The way back sat below a long page; a participant looked for it above and could not find it (field test, 16.12). The ux path already has its top link.
 if(!uxPilot())button("חזרה לשלב הקודם",backFromReady,q,"text-action journey-back");
 let focus=el("section",undefined,q,"stage-focus next-focus");el("p",o.review?"בירור תוצאה לפני פנייה נוספת":o.mode==="practice"?"בדיקת יכולת לפני פנייה":o.ready?"פיילוט לבדיקה מול קונה":newPath()&&stepLabel(o.next)||"שיחת בירור או היכרות לפני מכירה",focus,"focus-label");el("h3","הצעד הבא שלכם",focus);if(o.review){el("p",o.review.summary,focus,"small");el("p",o.review.boundary,focus,"small");}bidiText(el("p","",focus),o.next);if(o.mode==="practice"&&!J.smallPart)offerReading(focus,"deliverable",J.deliverable,{pick:v=>{J.smallPart=v;show(journey)},use:v=>{J.smallPart=v.deliverable;show(journey)},again:()=>{J.confirmed=false;show(journey)}});if(profilePilot()&&J.profile?.constraints?.value?.some(x=>/לא רוצה (?:לפרסם (?:בלינקדאין|בפומבי)|לצלם סרטונים)/.test(x)))el("p","ציינתם שאינכם רוצים לפרסם בפומבי או לצלם סרטונים. הבדיקה אינה מחייבת פרסום; בחרו דרך שמתאימה לגבולות שלכם.",focus,"small");if(o.mode==="practice"&&J.judgmentAnswer){fact("תנאי אפשרי לבדיקה, לפי מה שסיפרתם",J.judgmentAnswer,focus);el("p","הגדירו מראש איך תבדקו אם התנאי מתקיים בתוצר החדש. אפשר לבחור תנאי אחר.",focus,"small");}
 const compactReason=uxPilot()&&!o.review&&!o.outcome;let reason=el(compactReason?"details":"div",undefined,focus,"stage-reason");el(compactReason?"summary":"strong","למה זה הצעד הבא?",reason);el("p",o.outcome?o.outcome.reason:stageReason(g,J),reason);if(o.outcome&&newPath()){fact("מה זה מלמד",o.outcome.learned,reason);fact("מה לקחת לפעם הבאה",o.outcome.carry,reason);}
 if(new URLSearchParams(location.search).get("gate")==="1"){const t=actionTest(o.mode);if(t){const d=el("details",undefined,focus,"action-gate");el("summary","איך תדעו אם להמשיך?",d);fact("מה בודקים",t.action,d);fact("אם זה קורה – המשיכו",t.go,d);fact("אם זה קורה – שנו או עצרו",t.noGo,d);el("p",t.revise,d,"small");fact("אם עדיין לא ברור",t.hold,d);el("p",t.boundary,d,"small");}}
 if(newPath()&&o.mode==="locate"&&!o.review)renderPayerSearch(focus,{direction:J.deliverable,open:true});
 if(newPath()&&o.outcome)renderAfterOutcome(focus,J,o);
 if(fiveWins()||newPath()){const plan=el("div",undefined,focus,"five-plan");el("strong","מתי תוכלו לעשות את הצעד הזה?",plan);const fields=el("div",undefined,plan,"five-plan-fields");const dayLabel=el("label","יום",fields);dayLabel.htmlFor="five-day";const day=el("input",undefined,fields);day.type="date";day.id="five-day";const timeLabel=el("label","שעה",fields);timeLabel.htmlFor="five-time";const time=el("input",undefined,fields);time.type="time";time.id="five-time";day.value=J.planDay||"";time.value=J.planTime||"";const note=el("p","",plan,"small");note.setAttribute("role","status");const save=button("לשמור מועד ביומן",()=>{const dt=new Date(day.value+"T"+time.value);if(!Number.isFinite(dt.getTime())||dt<=new Date())return;const event=calendarFile({start:dt,title:"בדיקת הצעד הבא שלי",description:"פתחו את מפת ההזדמנות ששמרתם ובצעו את הצעד שבחרתם.",uid:crypto.randomUUID()+"@corsys.co.il"});const u=URL.createObjectURL(new Blob([event],{type:"text/calendar;charset=utf-8"}));const a=document.createElement("a");a.href=u;a.download="cor-sys-next-step.ics";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);note.textContent="נוצר קובץ ליומן. פתחו אותו כדי להוסיף את המועד.";},plan,"secondary");function refresh(){J.planDay=day.value;J.planTime=time.value;const dt=new Date(day.value+"T"+time.value);save.disabled=!Number.isFinite(dt.getTime())||dt<=new Date();}day.oninput=time.oninput=refresh;refresh();copySmallWin(focus,"להעתיק את הצעד הבא",o.next,"הצעד הועתק. אפשר לשמור אותו ביומן או ברשימת משימות.","five-next");}
 if(econPilot()&&o.mode==="discovery"&&!o.review)renderWayQuestion(focus,readPlan(J.econ));
 if(outcomePilot()&&kind!=="example"&&(!o.review||o.outcome))renderActionOutcome(q,J,o);
 let footing=el("details",undefined,q,"support-basis clarity-secondary");el("summary",o.mode==="practice"?"הבסיס לבדיקה ומה עדיין חסר":"מה תוכלו להביא לשיחה ומה עדיין חסר",footing);const support=supportPlan(J);if(support.basis)fact("ניסיון לפי התיאור שלכם",support.basis,footing);fact("מה אפשר לומר כרגע",support.claim,footing);if(J.supportMode==="grounded")el("p","בחרו פרט אחד מהניסיון הזה שנכון לכם להזכיר, אם הוא רלוונטי. אפשר לערוך את הפנייה לפני שליחה.",footing,"small");el("p",support.limit,footing,"small");if(J.transferBoundary)fact("מה עדיין צריך לבדוק בהקשר החדש",J.transferBoundary,footing);if(J.judgmentAnswer){let jd=el("details",undefined,footing,"judgment-review");el("summary","דרך השיפוט שתיארתם",jd);fact(J.judgmentQuestion,J.judgmentAnswer,jd);el("p","השתמשו בזה כתנאי אפשרי לבדיקה של התוצר. בדקו אם הוא רלוונטי גם בהקשר החדש; זו אינה ראיה לביקוש או לאיכות מוכחת.",jd,"small");}if(kind!=="example"){let reflection=el("details",undefined,footing,"discovery-reflection");el("summary","האם משהו השתנה בדרך שבה אתם רואים את הניסיון שלכם? (לא חובה)",reflection);if(J.beforeDiscovery)fact("מה כתבתם לפני שהוצגו הכיוונים",J.beforeDiscovery,reflection);else el("p","לא נשמר תיאור של מה ששקלתם לפני ההצעות. אפשר עדיין לתאר מה אתם חושבים עכשיו.",reflection,"small");let sl=el("label","איך הייתם מתארים את הכיוון הזה?",reflection);sl.htmlFor="discovery-status";let sel=el("select",undefined,reflection);sel.id="discovery-status";el("option","בלי בחירה כרגע",sel).value="";for(const [key,label] of Object.entries(DISCOVERY_STATUSES)){el("option",label,sel).value=key;}sel.value=J.discoveryStatus;sel.onchange=()=>J.discoveryStatus=sel.value;for(const [key,id,label] of [["ownDiscovery","own-discovery","מה גורם לכם לחשוב שהכיוון מתאים או לא מתאים? איזה מקרה מהניסיון שלכם מסביר זאת?"],["discoveryLimit","discovery-limit","מה עדיין חסר, או באיזה מצב הכיוון הזה לא יתאים?"]]){let l=el("label",label,reflection);l.htmlFor=id;let t=el("textarea",undefined,reflection);t.id=id;t.maxLength=500;t.placeholder="במילים שלכם, ללא פרטים מזהים";t.value=J[key];t.oninput=()=>J[key]=t.value;}el("p","אין תשובה נכונה. השדות נשארים בדפדפן ומצורפים למפה רק אם בחרתם לשמור אותה. הם אינם משפיעים על ההצעה או על ההמלצה לפעולה.",reflection,"small");}bidiText(el("p","",footing,"quote"),o.offer);if(J.aiUse.trim())fact("השימוש ב-AI שאתם מציעים לבדוק",J.aiUse,uxPilot()?footing:q);
 let priceHost=null;if(priceStepOpen(J)){priceHost=uxPilot()?el("details",undefined,q,"clarity-secondary ready-price"):q;if(uxPilot())el("summary","מחיר ראשוני לבדיקה (לא חובה)",priceHost);if(newPath()&&o.outcome?.id==="price_asked")priceHost.open=true;let l=el("label","מחיר ראשוני שאתם רוצים לבדוק (לא חובה)",priceHost);l.htmlFor="j-price";let x=el("input",undefined,priceHost);x.id="j-price";x.type="text";x.maxLength=100;x.value=J.price;x.oninput=()=>{J.price=x.value;const t=document.getElementById("j-outreach");if(t&&J.outreach===null)t.value=journeyOutput(J).msg;};el("p",o.ready?"המחיר ייכנס לטיוטת הפנייה. לא נחשב מחיר עבורכם: הגדירו היקף, זמן ועלויות.":"המחיר נשמר במפה שלכם, ולא נכנס לפנייה בשלב הזה. לא נחשב מחיר עבורכם.",priceHost,"small");const own=econPilot()?priceReminder(readPlan(J.econ)):"";if(own)el("p",own,priceHost,"small");}
 if(o.msg&&buyerSpecified(J)){if(newPath())fact("למי הטיוטה",o.mode==="intro"?"אדם שאתם מכירים ויכול לחבר אתכם. מחפשים: "+J.buyer:J.buyer,q);let l=el("label","טיוטת פנייה שאפשר לערוך",q);l.htmlFor="j-outreach";let t=el("textarea",undefined,q);t.id="j-outreach";t.maxLength=2500;t.value=o.msg;t.oninput=()=>{J.outreach=t.value;};
 button("העתקת טיוטה",async()=>{try{await navigator.clipboard.writeText(t.value);status.textContent="הטיוטה הועתקה."}catch{t.select();status.textContent="סמנו והעתיקו את הטקסט ידנית."}},q,"primary");let status=el("p","לא תישלח הודעה באופן אוטומטי.",q,"small");status.setAttribute("aria-live","polite");if(newPath())for(const note of draftNotes(messageFor(J,{basis:originalSupportBasis(J),mode:o.mode}).story,[input,J.source,J.action].join(" ")))el("p",note,q,"small draft-note");if(newPath())q.append(...q.querySelectorAll(":scope > .next-focus > .five-plan,:scope > .next-focus > .five-next,:scope > .next-focus > .early-question,:scope > .action-outcome"));}else el("p",o.outcome?"לא נציע שוב את הפעולה שכבר דיווחתם שביצעתם. אפשר לעדכן את התוצאה או לשנות את הכיוון.":o.review?"לא נציע פנייה חוזרת לפני שנבין מה קרה בפנייה שכבר ביצעתם.":o.mode==="practice"?"בחרתם לתרגל קודם. אין צורך לשלוח הודעה כדי להשלים את השלב הזה.":assetPilot()&&o.mode==="locate"?newPath()&&knownPerson(o.next)||"לא נכין פנייה לפני שיש אדם מתאים. אפשר לשמור את הכיוון ולחזור כשיש קשר.":"לא נכין פנייה לקהל שטרם הוגדר. אפשר לשמור את המפה ולחזור לעדכן את הכיוון.",q,"small");
 if(assetPilot()&&o.mode==="locate"){const snapshot=decisionSnapshot(J,supportBasis(J),buyerSpecified(J));if(assetNeed(J,snapshot)==="pain"||snapshot.findings.length)uxTool(q,snapshot,J);}
 button(o.msg?"שמירת מפת ההזדמנות והפנייה":"שמירת מפת ההזדמנות",()=>{let u=URL.createObjectURL(new Blob([exportJourney(J)],{type:"text/plain;charset=utf-8"}));let a=document.createElement("a");a.href=u;a.download="הצעה-ופנייה-ראשונה.txt";a.click();setTimeout(()=>URL.revokeObjectURL(u),500)},q,o.msg?"secondary":"primary");button("שמירת קובץ להמשך מאותה נקודה",()=>saveLocalText(JSON.stringify(J,null,1),"מצפן-המשך.json"),q,"text-action");el("p","הקובץ נשמר רק אצלכם. כדי להמשיך, טוענים אותו בעמוד הפתיחה.",q,"small");
 // What happened after a reported contact comes after the next step and the draft, so the first thing on the action screen is the action.
 if(priorOutcomeEnabled()&&J.access==="direct"&&buyerSpecified(J)&&J.supportMode!=="practice"&&(!outcomePilot()||o.review&&!o.outcome))renderPriorAction(q,J);
 if(uxPilot()&&priceHost)q.append(priceHost);q.append(footing);
 }
 if(g!=="ready"){const why=q.querySelector(".clarity-reason");if(why)q.append(why);}
 if(uxPilot()&&g!=="offer"&&J.deliverable.trim())button("לסכם את הכיוון ולעצור כאן",()=>openDecision(),q,"text-action");
 if(!(g==="ready"&&J.priorAction&&priorActionPlan(J))){if(outcomePilot()&&g==="ready"){const d=el("details",undefined,p,"outcome-community");el("summary","שיתוף סטטוס בקהילה (לא חובה)",d);renderFieldReport(d,g,J);d.querySelector(".field-report").open=false;}else renderFieldReport(p,g,J);}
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
 if(g!=="offer"){button("לערוך את הכיוון",()=>{if(uxPilot()){editCurrentDirection();return;}J.confirmed=false;J.supportMode=null;J.supportEvidence="";J.fieldStatus="";J.lossOwner="";J.alternative="";J.valueEvidence="";J.alternativeA="";J.alternativeB="";J.demand=null;J.ability=null;J.access=null;J.outreach=null;J.price="";J.priorAction=null;show(journey)},row,"secondary")}
 if(g==="ready")button(outcomePilot()?"להתחיל בדיקה אחרת":"לעדכן את מצב הבדיקה",backFromReady,row,"secondary");
 button("לחזור לאפשרויות אחרות",()=>{if(uxPilot()&&J.origin==="existing"){returnToRoutes();return;}show(J.uxProvenance==="own"?results:J.origin==="existing"?start:J.origin==="case"?openFromCase:results)},row,"secondary");
 if(g==="ready"){if(fiveWins()){const share=el("section",undefined,p,"five-share");el("h3","מכירים מישהו שהכלי יכול לעזור לו?",share);el("p","הודעה מוכנה עם קישור לכלי, בלי התשובות שלכם.",share,"small");el("p","חשבתי שזה יכול לעניין אותך: כלי חינמי לבדיקת מה אפשר להציע ללקוחות על בסיס ניסיון מקצועי וידע ב-AI.",share,"five-share-preview");copySmallWin(share,"להעתיק הודעה לחבר או לעמית","חשבתי שזה יכול לעניין אותך: כלי חינמי לבדיקת מה אפשר להציע ללקוחות על בסיס ניסיון מקצועי וידע ב-AI. https://corsys-alumni-compass.vercel.app/?utm_source=compass&utm_medium=referral&utm_campaign=peer_share","ההודעה הועתקה. אתם מחליטים אם ולמי לשלוח.","five-share-action");if(J.helpFocus!=="technical"&&!explicitSelfBudget(J)){const hand=el("section",undefined,p,"five-handoff");const n=nextIntervention(J,false);const h=J.supportMode==="practice"?{title:"לבדוק יחד מה כדאי לתרגל",why:"אם קשה להגדיר דוגמה שתאפשר לבדוק את השירות, אפשר לברר יחד מה כדאי להכין ואיך לדעת אם זה מספיק.",msg:"היי ארז, הגעתי דרך הכלי. אשמח לבדוק איך להגדיר דוגמה קטנה שתאפשר לבחון את השירות."}:n.msg?n:nextIntervention(J,true);el("h3",h.title,hand);bidiText(el("p","",hand,"small"),h.why);const c=link("לבדוק את זה עם ארז",LINKS.whatsapp+"?text="+encodeURIComponent(h.msg),hand);c.className="five-contact";el("p","לא חובה. התיאור והתשובות שלכם אינם נשלחים.",hand,"small");}}let help=el("details",undefined,p,"optional-help");el("summary",uxPilot()?helpSummary(J):"עזרה בהמשך הדרך (לא חובה)",help);if(explicitSelfBudget(J)){el("p","אפשר להמשיך עצמאית עם הצעד ומפת ההזדמנות שכבר הכנתם, בלי לרכוש ליווי.",help);}else{if(J.helpFocus!=="technical")interventionCard(J,false,help);handoffChoice(J,help);}let more=el("details",undefined,p,"optional-help");el("summary","כלים נוספים להמשך עצמאי",more);for(const key of ["pain","contact","read","proof"])link(names[key][0],LINKS[key],more);researchBasis();}else optionalHelp();
 if(uxPilot()&&g!=="ready"){
  // The rail owns orientation; the current question owns its explanation.
  // Keep the editable fields directly accessible; only secondary AI detail nests.
  const extra=q.querySelector(".ux-optional-offer"),ai=q.querySelector(".ux-optional-ai");
  if(extra&&ai){extra.querySelector(":scope > summary").textContent="מידע נוסף: קהל, ערך ושימוש ב-AI (לא חובה)";extra.append(ai);}
  if(g==="offer"&&J.origin==="existing"){const why=q.querySelector(".clarity-reason");const primary=q.querySelector("button.primary");if(why&&primary)primary.after(why);}
  summary.querySelector(":scope > summary").textContent=g==="offer"?"בסיס הכיוון ומה עדיין חסר":"השירות, הבסיס ומה עדיין חסר";
  summary.append(m);
 }
 if(uxPilot()&&g==="ready"){const basis=q.querySelector(".support-basis");if(basis){basis.querySelector(":scope > summary").textContent="בסיס הכיוון, הראיות ומה עדיין חסר";basis.append(summary,m);}const nav=el("details",undefined,p,"clarity-secondary ready-navigation");el("summary","לשנות את הכיוון או להתחיל בדיקה אחרת",nav);row.before(nav);nav.append(row);}
 if(newPath()&&g==="ready"){const rest=p.querySelectorAll(":scope > .outcome-community,:scope > .optional-help,:scope > .research-basis");if(rest.length){const fold=el("details",undefined,p,"clarity-secondary early-rest");el("summary","עזרה, כלים נוספים ועל מה הכלי מבוסס (לא חובה)",fold);fold.append(...rest);}}
};function helpSummary(j){const o=journeyOutput(j);return ({practice:"עזרה בהגדרת בדיקת יכולת",locate:"עזרה במציאת אדם מתאים",intro:"עזרה בהכנת בקשת היכרות",discovery:"עזרה בבדיקת צורך אצל קונה",pilot:"עזרה בהגדרת פיילוט, היקף ומחיר",review:"עזרה בהבנת תוצאת הבדיקה"})[o.mode]+" (לא חובה)";}
const nextIntervention=function nextIntervention(j,help=false){
 if(help)return {kind:"human",title:"לבדוק את הכיוון יחד",why:"אם קשה לבחור, אפשר להביא את מפת ההזדמנות לשיחה ולבחון התאמה לניסיון ולקונה.",cta:"לבדוק כיוון עם ארז",msg:"היי ארז, השתמשתי בכלי ואני רוצה לבדוק איזה כיוון עסקי מתאים לי."};
 if(!j||nextGap(j)!=="ready")return {kind:"self",title:"להמשיך בקצב שלכם"};
 const review=j.priorAction?priorActionPlan(j):null;if(review)return {kind:"self",title:"לברר מה קרה בפנייה שכבר ביצעתם",why:review.next};
 if(outcomePilot()){const o=journeyOutput(j);if(o.outcome)return {kind:"self",title:"להמשיך לפי תוצאת הבדיקה",why:o.next};}
 if(j.supportMode==="practice")return {kind:"self",title:"לבדוק דוגמה קטנה",why:supportPlan(j).test};
 if(!buyerSpecified(j)||j.access==="none"||j.access==="intro")return {kind:"tool",title:"למצוא את האדם הראשון לפנייה",why:"כבר יש כיוון שאפשר לבדוק. כרגע חסרה דרך להגיע לאדם מתאים.",tool:"contact",cta:"למי לפנות קודם?",msg:"היי ארז, גיבשתי כיוון עסקי בכלי ואני רוצה עזרה בבחירת האנשים הראשונים לפנייה."};
 if(uxPilot()&&journeyOutput(j).mode==="discovery")return {kind:"tool",title:"לברר צורך והתאמה אצל הקונה",why:["asked","paid"].includes(j.demand)?"בקשת עזרה או תשלום על עבודה קודמת אינם אימות ביקוש להצעה החדשה. בררו מה הקונה צריך כיום לפני התחייבות.":"עדיין אין ראיה מספקת לביקוש להצעה. בררו מקרה אמיתי לפני התחייבות לתוצר או מחיר.",tool:"pain",cta:"לפתוח את מפת הכאב",msg:"היי ארז, גיבשתי כיוון ואני רוצה לבדוק למי יש צורך בשירות הזה."};
 if(j.demand==="unknown"||j.demand==="known"||(uxPilot()&&j.demand===null))return {kind:"tool",title:"לבדוק מה מעסיק את הקהל",why:"עדיין אין ראיה מספקת לביקוש להצעה. התחילו בשיחת בירור; מפת הכאב מציגה דוגמאות מתחומים שכבר מופו.",tool:"pain",cta:"לפתוח את מפת הכאב",msg:"היי ארז, גיבשתי כיוון ואני רוצה לבדוק למי יש צורך בשירות הזה."};
 if(j.ability!=="tested")return {kind:"self",title:"לנסות תוצר קטן",why:"קיים סימן לצורך, אבל עדיין צריך לברר אם תוכלו לספק את התוצר. בדקו דוגמה לא חסויה לפני התחייבות.",msg:"היי ארז, יש כיוון ועניין אפשרי בשירות, ואני רוצה לבדוק איך להגדיר פיילוט שאוכל לספק."};
 if(!commercialReady(j))return {kind:"self",title:"לברר התאמה לפני התחייבות",why:"אפשר להמשיך בשיחת בירור בלי להתחייב למחיר או לתוצר."};
 return {kind:"human",title:"לגבש פיילוט, היקף ומחיר",why:"לפי מה שסיפרתם יש ניסיון רלוונטי, בקשת עזרה או תשלום קודם ואדם נגיש. אפשר להמשיך לבד, או לבדוק יחד מה להציע, מה כלול ואיך לדבר על מחיר.",cta:"לגבש את הפיילוט עם ארז",msg:"היי ארז, השתמשתי בכלי ויש לי כיוון וקונה אפשרי. אשמח לבדוק איך לגבש פיילוט, היקף ומחיר."};
};const interventionCard=function interventionCard(j,help=false,parent=p){
 const n=nextIntervention(j,help);let c=el("section","",parent,"intervention section");el("p","הצעד הבא לפי מה שסיפרתם",c,"kicker");el("h3",n.title,c);if(n.why)bidiText(el("p","",c),n.why);
 let row=el("div","",c,"row");if(n.tool)link(n.cta+"",LINKS[n.tool],row);
 if(n.msg&&!explicitSelfBudget(j)){let l=link(n.kind==="human"?n.cta:"אם תרצו עזרה, לדבר עם ארז",LINKS.whatsapp+"?text="+encodeURIComponent(n.msg),row);if(n.kind==="human")l.className="contact-button";}
 link("להכיר את דרך העבודה באתר",LINKS.home,row);
 el("p","אפשר להמשיך בעצמכם. אם תבחרו לפנות, תוכלו לשתף את המפה בעצמכם. שום פרט מהתשובות לא מועבר אוטומטית.",c,"small");
};const optionalHelp=function optionalHelp(parent=p){
 let d=el("details",undefined,parent,"optional-help");el("summary",uxPilot()?"עזרה אם תרצו לבדוק את הכיוון יחד (לא חובה)":"רוצים לבדוק כיוון יחד עם ארז? (לא חובה)",d);
 if(explicitSelfBudget(uxRoute==="existing"?J:null)){el("p","אפשר להמשיך עצמאית ולשמור את התוצאה ללא תשלום. אין צורך לפנות לשירות בתשלום.",d);}else interventionCard(null,true,d);
};const researchBasis=function researchBasis(parent=p){
 let d=el("details",undefined,parent,"research-basis");el("summary","על מה הכלי מבוסס?",d);
 el("p","הכלי פותח מתוך המתודולוגיה של COR-SYS לליווי עסקי של עצמאים ומומחים, ולא מתוך רשימת רעיונות כללית.",d);
 for(const x of [["ניתוח שיחות","מחקר פנימי שכלל קריאה וקידוד של 72 תמלולי שיחות, ובחן מה אנשים מבקשים ומה ניתן להם בפועל."],["מטריצת מהלכים","מיפוי של 34 כללים מקצועיים לפי מצב וסימן, לרבות חילוץ ניסיון, בעלות על ניסוח ובדיקת שוק. רק חלקם הוטמעו בכלי."],["העברה אנלוגית","ספרות מקצועית על הבחנה בין דמיון שטחי לדמיון מבני והעברת ידע בין הקשרים."],["ProofMiner","עקרון חילוץ ראיה מתוך תיאור ניסיון לפני ניסוח טענה מקצועית."]]){fact(x[0],x[1],d);}
 fact("מודל שפה","בגרסת הניסוי הזאת הכיוונים מחולצים בדפדפן לפי כללים קבועים. מסלול Claude אינו פעיל. התאמת הכיוון לניסיון היא השערה שאתם יכולים לבדוק ולערוך.",d);fact("CampaignCraft","עקרונות חילוץ דרך עבודה, אילוצים, הפחתת סיכון וחיבור יכולות. ההצעה והבדיקה הן השערות, לא בידול מוכח.",d);fact("חילוץ ערך והצטלבות יכולות","משפחת F06 בקודבוק COR-SYS ומבחן H14: תרגום פעולה לערך עסקי, שאלות על החלופה ועל מי שסופג הפסד, ושילוב מהלכים רק כשיש תיאור נפרד. אלה השערות לבדיקה.",d);el("p","המחקרים הנחו את התכנון. הם אינם תיקוף של האפליקציה או הבטחה להכנסה. אין תמלולי לקוחות או ציטוטים פרטיים בקוד המוצר.",d,"small");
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
  if(j.access==="none")return newPath()?"יש כיוון לבדיקה, אך אין עדיין אדם נגיש. לכן מתחילים במי שכבר מוציא כסף או שעות על הבעיה הזאת.":"יש כיוון לבדיקה, אך אין עדיין אדם נגיש. לכן מתחילים באיתור קשר.";
  if(j.access==="intro")return "יש קשר מתווך, אך לא גישה ישירה לקונה. לכן מבקשים היכרות בהסכמה.";
  if(typeof newPath==="function"&&newPath()&&commercialReady(j))return (j.demand==="paid"?"סיפרתם שמישהו כבר שילם לכם על עבודה דומה":"סיפרתם שכבר ביקשו מכם עזרה בעניין")+", שכבר הפקתם תוצר דומה ושאתם מכירים אדם מתאים. לכן אפשר לברר היקף של פיילוט. עוד לא ידוע אם מישהו רוצה את ההצעה הזאת.";
  if(commercialReady(j))return "לפי מה שסיפרתם, כבר ביקשו עזרה או שילמו על עבודה דומה, יש ניסיון בתוצר ואדם נגיש. לכן אפשר לברר היקף של פיילוט; ביקוש להצעה החדשה עדיין לא אומת.";
  if(j.supportMode!=="grounded"||!supportBasis(j))return "אפשר לבדוק צורך בלי להתחייב לתוצר שעדיין אינכם רוצים להציע. ההכרעה נשארת אצלכם.";
  if(j.demand==="unknown"||j.demand==="known"||j.demand===null)return "טרם דווחה בקשת עזרה או רכישה. לכן בודקים צורך בשיחה לפני שמציעים מחיר.";
  return "דווח סימן לצורך, אבל התוצר עדיין לא נוסה. לכן בודקים התאמה ויכולת אספקה לפני התחייבות.";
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
 return {status,reason:combined?"החיבור בין הפעולות דורש בדיקת התאמה משותפת.":!variants.length?(named?"ציינתם שימוש ב-AI. איך לשלב אותו בכיוון הזה עוד לא נקבע, ואפשר לבחור בעצמכם.":"טרם זוהה כלי AI רלוונטי שתיארתם; אפשר לבחור בעצמכם."):"יש מקור בתיאור ושימוש אפשרי ביכולת AI שציינתם. הביקוש והאספקה עדיין לא אומתו.",variants,priority:(combined?0:2)+(variants.length?2:0)+(v.context?1:0)};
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
   el("summary","לחדד את דרך השיפוט שלי (לא חובה)",probe);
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
  const comparison=comparisonPilot()?compareOpportunities(valid,readProfile(input,{example:kind==="example"}),{reportedBuyer:context?.buyer||"",transferFor:transferCandidate,preferredId:!context?recallAnchor:""}):null;
  let current=comparison?.recommended?.v||(uxPilot()?valid[0]:resumeItems[0]),drafts=new Map();
  function chooseTransfer(v){const candidate=transferCandidate(v);if(!candidate)return;J=valueSeed(candidate);J.transferBoundary=candidate.transferBoundary;J.uxProvenance=kind==="example"?"example":"local";J.uxTrace=captureInferenceTrace(candidate);openDecision();}
  function compareDirections(active){
   const choices=comparison.options;
   nav.hidden=choices.length<2&&comparison.remaining.length===0;
   summary.textContent="להשוות כיוונים אפשריים ("+choices.length+")";
   list.replaceChildren();
   if(nav.hidden)return;
    el("p",comparison.reason+" עוד לא ידוע איזה כיוון יכניס יותר כסף.",list,"small comparison-reason");
    const tests=new Map();
    const commonUnknown=choices.length>1&&choices.every(o=>o.unknown===choices[0].unknown);
    if(commonUnknown)fact("מה עדיין צריך לברר בכל הכיוונים",choices[0].unknown,list);
    for(const [i,o] of choices.entries()){
     const selected=!o.transfer&&o.v.id===active.id;
     const row=el("article",undefined,list,"comparison-option");row.dataset.selected=String(selected);
     el("p",(i+1)+". "+(selected?"הכיוון המוצג כעת · ":"")+o.proximity,row,"comparison-label");
     el("strong",o.v.deliverable,row);fact("למי ובאיזה מצב",o.v.buyer+" · "+o.v.pain,row);if(o.matchedBuyer)el("p","תואם לקהל שציינתם",row,"small");
     if(!commonUnknown)fact("מה עדיין צריך לברר",o.unknown,row);
     const limits=[comparison.constraints.hour?"עד שעה לניסוי הראשון":"",comparison.constraints.noBuild?"בלי לבנות מוצר חדש":"",comparison.constraints.noContact?"בלי פנייה לקונים":""].filter(Boolean);if(limits.length)fact("אילוצים לבדיקה",limits.join(" · "),row);
     if(!tests.has(o.test))tests.set(o.test,[]);tests.get(o.test).push(i+1);
     if(!selected)button(o.transfer?"לעבור לסיכום ההקשר הנוסף":"להציג את הכיוון הזה",()=>{nav.open=false;if(o.transfer){chooseTransfer(o.base);return;}render(o.v,true)},row,"secondary");
    }
    const testGroup=el("details",undefined,list,"clarity-secondary comparison-tests");
    el("summary","איך לבדוק את הכיוונים? (הבדיקה הראשונה)",testGroup);
    for(const [test,indices] of tests)fact(indices.length===choices.length?"כל הכיוונים":indices.length===1?"כיוון "+indices[0]:"כיוונים "+indices.join(", "),test,testGroup);
   if(comparison.remaining.length){const extra=el("details",undefined,list,"comparison-remaining");el("summary","כיוונים נוספים ("+comparison.remaining.length+")",extra);for(const v of comparison.remaining)if(v.id!==active.id)button(v.title,()=>{nav.open=false;render(v,true)},extra,"text-action");}
  }
  function render(v,focus=false){
   const fresh=stage.dataset.candidate!==v.id;current=v;stage.replaceChildren();stage.dataset.candidate=v.id;const trace=uxPilot()?captureInferenceTrace(v):null;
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
   if(uxPilot()){stage.insertBefore(reveal,source);source.dataset.connected="true";const jump=el("a","על סמך מה הצענו את הכיוון?",reveal,"ux-source-jump");jump.href="#ux-discovery-source";jump.onclick=e=>{e.preventDefault();source.tabIndex=-1;source.focus({preventScroll:true});source.scrollIntoView({block:"nearest"});};stage.append(ownPanel);renderInferenceBridge(source,trace);
    if(traceViewPilot()&&trace.evidence){const group=el("section",undefined,stage,"trace-linked");group.setAttribute("aria-label","הכיוון האפשרי והמקור שממנו נגזר");stage.insertBefore(group,reveal);group.append(reveal,source);const proposal=el("div",undefined,reveal,"trace-proposal");const step=reveal.querySelector(".ux-capability-to-offer");reveal.insertBefore(proposal,step);proposal.append(step,reveal.querySelector(".quiet-offer"),reveal.querySelector(".quiet-buyer"));if(fresh)proposal.classList.add("trace-arrive");}
   }
   const probe=el(uxPilot()?"details":"div",undefined,stage,"quiet-question");if(uxPilot())el("summary","שאלה נוספת שיכולה לדייק את הכיוון (לא חובה)",probe);
   const question=v.judgmentPrompt||judgmentQuestion(v.id);
   let l=el("label",question,probe);l.htmlFor="quiet-answer";
   const t=el("textarea",undefined,probe);t.id="quiet-answer";t.maxLength=500;t.value=drafts.get(v.id)?.answer||"";t.placeholder="אפשר לענות בקצרה או להמשיך בלי תשובה.";t.rows=3;
   t.oninput=()=>{const d=drafts.get(v.id)||{};d.answer=t.value;drafts.set(v.id,d);};
   const row=el("div",undefined,stage,"quiet-actions");if(uxPilot())stage.insertBefore(row,ownPanel);
   const next=button(uxPilot()?"לסכם את הכיוון":"לבדוק את הכיוון הזה",()=>sharedDecisionTransition(next,()=>{J=valueSeed(v,uxPilot()?context:null);if(uxPilot())J.uxProvenance=kind==="example"?"example":context?"local":modelFor(input)?"model":"local";const d=drafts.get(v.id)||{};if(t.value.trim()){J.judgmentQuestion=question;J.judgmentAnswer=t.value.trim().slice(0,500);}if(d.ai){J.aiUse=d.ai.plan;J.ai=d.ai.label;}const provenance=J.uxProvenance;commitOwnership(ownership,valid);if(uxPilot()){J.uxProvenance=J.ownershipStatus==="reframed"?"revised":provenance;J.uxTrace=J.ownershipStatus==="reframed"?null:trace;}openDecision()},{offer:v.deliverable,source:trace?.evidence,eligible:traceViewPilot()&&!!trace?.evidence&&ownership?.plan()?.kind!=="reframe"}),row,"primary");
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
   const compared=comparison?.options.find(o=>!o.transfer&&o.v.id===v.id);
   fact("מה לבדוק לפני בנייה",compared?.test||v.firstTest||"בררו אם המצב חוזר אצל אדם אחד מהקהל.",more);
   if(uxPilot()){const transfer=transferHypothesis(v);if(transfer&&!comparison?.options.some(o=>o.transfer&&o.base?.id===v.id)){const extra=el("details",undefined,stage,"quiet-evidence");el("summary","לבדוק את אותה יכולת בהקשר נוסף",extra);fact("תוצר אפשרי",transfer.deliverable,extra);fact("קהל אפשרי",transfer.buyer,extra);fact("מה צריך לברר",transfer.boundary,extra);button("לבחון את ההקשר הנוסף",()=>chooseTransfer(v),extra,"secondary");}}
   if(v.metric)fact("מדד אפשרי",v.metric,more);
   button("זה לא מתאר את מה שעשיתי",()=>{researchEvent("ownership","reject");rejectedValue.push(v.id);show(context?openFromCase:results)},stage,"text-action quiet-reject");
   if(comparison)compareDirections(v);else{list.replaceChildren();
   for(const other of valid.filter(x=>x.id!==v.id))button(other.title,()=>{nav.open=false;render(other,true)},list,"text-action");
   nav.hidden=valid.length<2;}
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
 if(profilePilot())renderStateAid(p,"clarify");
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
 let original=el("details",undefined,p);el("summary","הטקסט שסיפרתם",original);el("p",input,original,"quote");
 button("לחזור לעריכת התיאור",()=>show(start),p,"text-action");renderFieldReport(p,"offer",{fieldStatus:""});optionalHelp();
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
 button("לתאר משימה אחת שעשיתי",()=>{clarifySkipped=true;show(guidedCase)},p,"primary");button("לחזור לבחירה",()=>show(clarification),p,"text-action");renderFieldReport(p,"offer",{fieldStatus:""});optionalHelp();
};const p=document.querySelector('#panel'),intro=document.querySelector('#intro');let input='',kind='description',hits=[],ah=[],s=[],a=[],chosen=null,answer=null,skip=[],goal='';function el(t,v,par=p,c=''){let e=document.createElement(t);e.className=c;if(v!==undefined)e.textContent=v;par.append(e);return e}function button(t,f,par=p,c=''){let b=el('button',t,par,c);b.type='button';b.onclick=f;return b}function link(t,url,par=p){let l=el('a',t,par);l.href=url;l.target='_blank';l.rel='noopener noreferrer';return l}// Clarity Lens: navigational state, never a score or estimate of business success.
let previousClaritySlot=null,previousClarityView="";
const clarityLabels=["ניסיון","שירות","קהל","צעד הבא"];
const clarityCopy={
 input:[0,"תארו משימה אחת",""],case:[0,"חברו מצב, פעולה ותוצאה",""],clarify:[0,"בחרו פעולה שביצעתם",""],noExperience:[0,"מצאו משימה אחת",""],caseResult:[1,"בדקו איפה עוד הניסיון יכול לעזור",""],results:[1,"בחרו כיוון שתרצו לבדוק",""],confirmed:[1,"בדקו אם הכיוון מתאים לכם",""],
 offer:[1,"הגדירו תוצר ומצב שהוא ישפר",""],support:[0,"בחרו על מה תוכלו להסתמך",""],buyer:[2,"בחרו אדם או סוג עסק",""],access:[2,"בדקו אם יש דרך להגיע אליו",""],demand:[2,"בחרו מה קרה בפועל",""],ability:[1,"בדקו מה תוכלו לספק",""]
};
function claritySnapshot(view,j=null){
 const base=[["unknown","טרם תואר"],["unknown","טרם נבחר"],["unknown","טרם הוגדר"],["unknown","טרם נקבע"]];
 let slot=clarityCopy[view]?.[0]??3,focus=clarityCopy[view]?.[1]||"הצעד הבא שלכם";
 if(!j){
  if(["results","confirmed","caseResult"].includes(view)){base[0]=["reported","תיאור או בחירה"];if(view!=="caseResult")base[1]=["candidate","כיוון לבדיקה"];}
  if(view==="input"&&input.trim())base[0]=["reported","תיאור הוזן"];
 }else{
  if(supportBasis(j))base[0]=["reported","ניסיון מדווח"];
  else if(j.supportMode==="explore")base[0]=["bypass","בירור לפני הצעה"];
  else if(j.supportMode==="practice")base[0]=["candidate","בדיקה נדרשת"];
  if(j.confirmed&&view!=="offer")base[1]=["reported","נבחר לבדיקה"];
  else if(j.deliverable.trim())base[1]=["candidate",j.pain.trim()?"טיוטה לבדיקה":"תוצר בלבד"];
  if(j.supportMode==="practice")base[2]=["bypass","לא נדרש כעת"];
  else if(buyerSpecified(j)){base[2]=j.access==="none"?["candidate","אין קשר נגיש"]:j.access==="intro"?["reported","קשר מתווך"]:j.access==="direct"?["reported","קשר מדווח"]:["candidate","קהל משוער"];}
  if(view==="ready"){const o=journeyOutput(j);base[3]=["candidate",({practice:"בדיקת תוצר",locate:"איתור קשר",intro:"בקשת היכרות",discovery:"בירור צורך",pilot:"בדיקת פיילוט"})[o.mode]||"צעד לבדיקה"];focus=o.review?"בדקו מה קרה בפנייה":o.mode==="practice"?"הכינו דוגמה קטנה":o.mode==="locate"?"מצאו אדם מתאים":o.mode==="intro"?"בקשו היכרות בהסכמה":o.mode==="pilot"?"בדקו היקף ותנאי קבלה":"בררו צורך אמיתי";}
 }
 if(view==="offer"&&j?.purpose==="offer"&&j.deliverable.trim()&&j.pain.trim())focus="אפשר לשמור טיוטת שירות";
 return {slot,focus,base};
}
function clarityLens(view,j=null,after=null){
 const state=claritySnapshot(view,j);
 const lens=el("section",undefined,p,"clarity-lens");p.dataset.designView=view;lens.dataset.view=view;lens.dataset.slot=String(state.slot);
 lens.setAttribute("aria-label","מפת ההתמצאות: מה ידוע ומה בודקים");
 const line=el("div",undefined,lens,"clarity-caption");el("span","עכשיו: "+state.focus,line,"clarity-now");
 const compact=uxPilot()||["input","case","clarify","noExperience","results","confirmed","caseResult","ready"].includes(view);
 const context=el(compact?"details":"div",undefined,lens,"clarity-context");
 if(compact)el("summary","מה כבר ידוע?",context);
 const rail=el("ol",undefined,context,"clarity-track");
 const marker=el("span",undefined,context,"clarity-cursor");marker.setAttribute("aria-hidden","true");
 for(let i=0;i<state.base.length;i++){const [status,label]=state.base[i],node=el("li",undefined,rail,"clarity-node");node.dataset.status=status;if(i===state.slot)node.setAttribute("aria-current","step");el("span",clarityLabels[i],node,"clarity-name");el("span",label,node,"clarity-state");}
 if(previousClarityView!==view&&new URLSearchParams(location.search).get("atlas")!=="static"){
  lens.classList.add("clarity-shift");lens.dataset.from=String(previousClaritySlot??state.slot);
 }
 previousClaritySlot=state.slot;previousClarityView=view;
 if(after)after.after(lens);
 return lens;
}
function refreshJourneyLens(view,j){const lens=p.querySelector(".clarity-lens");if(!lens)return;const state=claritySnapshot(view,j);lens.querySelector(".clarity-now").textContent="עכשיו: "+state.focus;[...lens.querySelectorAll(".clarity-node")].forEach((node,i)=>{const [status,label]=state.base[i];node.dataset.status=status;node.querySelector(".clarity-state").textContent=label;});}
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
function inspectJourneyChoice(target,key,val,j){
 const lens=p.querySelector(".clarity-lens");if(!lens)return;
 // Same transition rules as the real choice, applied only to a disposable copy.
 const hypothetical={...j,[key]:val,outreach:null,fieldStatus:""};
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
// Coherent workspace motion: synchronous DOM commit; no click interception or waiting.
let pageMotionGeneration=0,pageMotionAnimations=[];
const pageMotionPilot=()=>uxPilot()&&new URLSearchParams(location.search).get("pageflow")==="1";
const profilePilot=()=>uxPilot()&&new URLSearchParams(location.search).get("profile")==="1";
function interventionPilot(){return profilePilot()&&new URLSearchParams(location.search).get("intervention")==="1";}
function comparisonPilot(){return profilePilot()&&new URLSearchParams(location.search).get("compare")==="1";}
function assetPilot(){return interventionPilot()&&new URLSearchParams(location.search).get("assets")==="1";}
function outcomePilot(){return assetPilot()&&new URLSearchParams(location.search).get("outcome")==="1";}

function stateAidRaw(j=null){return j?.origin==="existing"?String(j.supportEvidence||""):input;}
function stateAidCues(j=null){return profilePilot()?reportedCues(stateAidRaw(j),{example:kind==="example"}):[];}
function renderStateAid(parent,stage,j=null){
 const cues=stateAidCues(j);if(!cues.length)return;
 const has=id=>cues.includes(id);let title="",body="",next="",act=null,selected="";
 if(has("price")){selected="price";title="מה העלות?";body="השימוש במצפן חינם. מחיר של שירות שתציעו תלוי בתוצר, בהיקף ובעלויות. לא נקבע כאן מחיר לליווי מקצועי או לשירות שלא הוגדר.";next="אפשר להמשיך לבדיקה ללא תשלום. אם תרצו סיוע בתשלום, בררו קודם מהו התוצר ומה המחיר בפועל.";}
 else if(has("selfBudget")){selected="selfBudget";title="אפשר להתקדם בלי לרכוש ליווי";body="בחרו בדיקה אחת שאפשר לבצע במשאבים שכבר יש לכם. אין צורך לפרוס תשלום או להתחייב לקנייה כדי לבחון את הכיוון.";next="השתמשו בתוצר הקיים ובבדיקה העצמית של המצפן; אין הנחה לגבי התקציב או נכונותכם לשלם.";}
 else if(has("evidence")){selected="evidence";title="מה מבסס את הכיוון?";body="המצפן משתמש בתיאור הניסיון שלכם ובכללים מקומיים שמקשרים פעולה, תוצר וקהל אפשרי. הכיוונים הם השערות, לא אימות עצמאי.";next="בדקו אם הפעולה והתוצר אכן נתמכים בתיאור שלכם. אם לא, תקנו או דחו את הכיוון. דוגמה להמחשה איננה עדות לתוצאה.";}
 else if(has("expert")&&!has("example")&&(stage==="discovery"||stage==="clarify")){selected="expert";title="בדקו אם יש ערך בפעולה שנראית לכם שגרתית";body="חשבו על מקרה אחד מהחודש האחרון שבו כלי, תהליך או אדם אחר נתקע או טעה, ואתם זיהיתם מה לשנות. מה שמתם לב אליו? מה עשיתם?";next="למשל: טיוטה שנראתה תקינה הכילה תשובה שגויה; בדקתם את המקור ותיקנתם אותה. זו דוגמה מומצאת, לא הוכחת בידול.";act=()=>show(guidedCase);}
 else if(has("example")){selected="example";title="דוגמה לפני הניסוח";body="לפני: עובד חדש חיפש תשובות. פעולה: ריכזתי תשובות מאושרות במדריך. אחרי: הוא השתמש במדריך. גם אם אינכם יודעים מה השתנה, אפשר לציין זאת.";next="בחרו משימה דומה מהניסיון שלכם, או משימה קטנה שאפשר לנסות. אין צורך להמציא הישג.";if(stage==="discovery"||stage==="clarify")act=()=>show(guidedCase);}
 else if(has("method")){selected="method";title="להמשיך ממה שכבר עובד";body="איזה תהליך או ערוץ כבר שימש אתכם בפועל, ומה לא התאים לכם בעבר? השתמשו בזה כבסיס לבדיקה, במקום להחליף שיטה שעובדת.";next="אם יש פנייה קודמת לגבי ההצעה הזאת, עדכנו מה קרה בעקבותיה. ניסיון שלילי קודם אינו הוכחה שהשיטה החדשה מתאימה או אינה מתאימה.";}
 else if(has("practical")||has("start")){selected=has("start")?"start":"practical";title="לצאת מההסבר לבדיקה אחת";body=has("start")?"אפשר להתחיל מהפעולה שכבר מוצעת לכם, או לבחור כיוון לבדיקה.":"מה קרה בפעם האחרונה שבדקתם הצעה מוגדרת מול אדם מתאים? אם טרם בדקתם, בחרו שיחת בירור אחת לפני בנייה.";next="אם כבר פניתם ולא קיבלתם עניין, בדקו קהל, ערוץ, מסר, תזמון והתאמה לבעיה לפני הסקת מסקנה על ביקוש.";}
 else if(has("scope")){selected="scope";title="עזרה נקודתית, אם בכלל";body="אפשר להגדיר תוצר אחד שתרצו לקבל, למשל ניסוח הצעה או בדיקת קהל, בלי לבחור תהליך ליווי.";next="אין מחיר או התחייבות עד שיוגדרו התוצר ותנאיו. אפשר גם להמשיך עצמאית.";}
 if(!title)return;
 const d=el("section",undefined,parent,"next state-aid");d.dataset.aid=selected;d.dataset.cues=cues.join(",");el("h3",title,d);el("p",body,d);el("p",next,d,"small");if(has("selfBudget")&&selected!=="selfBudget")el("p","ציינתם מגבלת תקציב. אפשר להשלים את הבדיקה בעצמכם ללא רכישת ליווי.",d,"small");if(act)button("לתאר מקרה אחד מהניסיון",act,d,"secondary");
}
function explicitSelfBudget(j=null){return stateAidCues(j).includes("selfBudget");}

function renderReportedProfile(profile,parent){
 const rows=profileRows(profile);if(!rows.length)return;
 const d=el("details",undefined,parent,"entry-more profile-context");el("summary","מה כבר ידוע על המטרה והאילוצים שלכם",d);for(const [key,value] of rows)fact(key,value,d);
 el("p","מתוך המידע שכתבתם במפורש. מידע שלא נמסר נשאר פתוח; אפשר לתקן את התיאור.",d,"small");
}
function renderInternalProfile(profile,j=null){
 intro.hidden=true;p.hidden=false;p.classList.add("results");p.replaceChildren();p.dataset.designView="internal";
 // Reuse current evidence extraction, never treat a goal, role or course as an accomplished action.
 const raw=j?.origin==="existing"?String(j.supportEvidence||""):input;
 const trace=j?activeInferenceTrace(j):null;
 const candidate=!ownershipConcern(raw)?rankCandidates(deriveValue(raw),raw).find(v=>v.assessment.status!=="excluded"):null;
 const source=trace?.evidence&&raw.includes(trace.evidence)?trace.evidence:candidate?.span||"";
 const plan=internalTest(profile,{candidate,direction:j?.deliverable||"",evidence:source});if(comparisonPilot()&&plan.source&&["internal","no-contact"].includes(plan.mode))plan.next=boundFirstTest(plan.next,profile);
 el("p","בדיקה בהתאם למה שציינתם",p,"kicker");
 el("h2",({internal:"מה אפשר לשפר בעבודה שלכם?","no-contact":"מה אפשר לבדוק בעצמכם לפני שפונים?",delegate:"מה תרצו שאדם אחר יבצע עבורכם?",pause:"אפשר לעצור כאן",clarify:"איזו מטרה מתאימה לכם כרגע?"})[plan.mode],p);
 if(plan.subject)fact("הכיוון שבחרתם לבדוק",plan.subject,p);
 if(plan.capability)fact("יכולת אפשרית מתוך התיאור",plan.capability,p);
 if(plan.source){const b=el("section",undefined,p,"decision-basis");uxCue(b,"המקור מהניסיון · דיווח עצמי","evidence","source");el("p",plan.source,b,"ux-source-text");}
 const card=el("section",undefined,p,"next");card.dataset.contextMode=plan.mode;el("h3",plan.mode==="delegate"?"להגדיר משימה לאדם אחר":plan.mode==="pause"?"מה לשמור להמשך":plan.question?"מה עדיין חסר":"ניסוי קטן בהקשר שלכם",card);el("p",plan.next,card);if(plan.signal)el("p",plan.signal,card,"small");
 renderReportedProfile(profile,p);
 el("p",plan.mode==="delegate"?"לא נשלחת פנייה ולא נקבע ספק. אפשר להגדיר את המשימה בלי להתחייב לרכישה.":plan.mode==="pause"?"אפשר להוריד סיכום טקסט מקומי. אין שחזור אוטומטי של המסע לאחר סגירת הלשונית.":plan.mode==="clarify"?"אפשר לשנות את התיאור. לא צריך לבחור קונה או להתחייב להמשך.":"אין צורך לבחור קונה, להציע מחיר או לפנות לאדם כדי להשלים את הבדיקה הזאת. זו הצעה לבדיקה, לא תוצאה שאומתה.",p,"small");
 const canSave=!!plan.source||["pause","delegate"].includes(plan.mode);
 if(canSave)button(plan.mode==="pause"?"לשמור סיכום להמשך":plan.mode==="delegate"?"לשמור בסיס להגדרת המשימה":"לשמור את הבדיקה שלי",()=>saveLocalText([plan.subject,plan.capability,plan.source,plan.mode==="pause"?raw:"",...profileRows(profile).map(([k,v])=>k+": "+v),plan.next,plan.signal,"לא אומתה תוצאה."].filter(Boolean).join("\n\n"),"בדיקה-מהניסיון.txt"),p,"primary");
 button("לחזור ולדייק את התיאור",()=>{if(j){editCurrentDirection();}else show(start)},p,canSave?"secondary":"primary");
 button("לסיים כאן",returnToRoutes,p,"text-action");
}
function beginPageMotion(){
 if(!pageMotionPilot()||matchMedia("(prefers-reduced-motion: reduce)").matches||document.visibilityState!=="visible"||sharedDecisionPending)return null;
 for(const animation of pageMotionAnimations)animation.cancel();pageMotionAnimations=[];
 const rail=p.querySelector(".journey-shell .journey-stations");
 const rect=rail?.getBoundingClientRect();
 return {generation:++pageMotionGeneration,view:p.hidden?"landing":p.dataset.designView||"other",phase:Number(p.querySelector(".journey-shell")?.dataset.phase??-1),railTop:!p.hidden&&rect?.height&&rect.top>=0&&rect.bottom<=innerHeight?rect.top:null};
}
function finishPageMotion(before){
 if(!before||before.generation!==pageMotionGeneration)return;
 const view=p.hidden?"landing":p.dataset.designView||"other";if(view===before.view)return;
 const shell=p.querySelector(".journey-shell"),phase=p.hidden?-1:Number(shell?.dataset.phase??0);
 const direction=phase<before.phase?-1:1;
 const host=p.hidden?intro:p;
 const nodes=p.hidden?[...intro.querySelectorAll(".hero-copy,.example-sheet")]:[...p.children].filter(e=>e!==shell);
 // All new workspace content moves as one plane. The orientation rail does not fade.
 const options={duration:230,easing:"cubic-bezier(.2,.7,.2,1)",fill:"none"};
 const animate=(node,frames,opts=options)=>{if(typeof node?.animate!=="function"||!node.getClientRects().length)return;const anim=node.animate(frames,opts);pageMotionAnimations.push(anim);};
 for(const node of nodes){
  if(node.hidden||getComputedStyle(node).display==="none")continue;
  const opacity=Number(getComputedStyle(node).opacity);
  animate(node,[{opacity:opacity*.36,translate:"0 "+(16*direction)+"px"},{opacity,translate:"0 0px"}]);
 }
 if(!p.hidden&&shell){
  const rail=shell.querySelector(".journey-stations"),rect=rail?.getBoundingClientRect();
  if(before.railTop!==null&&rect?.height){const dy=before.railTop-rect.top;if(Math.abs(dy)>1&&Math.abs(dy)<=32)animate(rail,[{translate:"0 "+dy+"px"},{translate:"0 0px"}]);}
  else if(before.view==="landing")animate(shell,[{opacity:.6,translate:"0 6px"},{opacity:1,translate:"0 0px"}]);
 }
}
function show(f){const pageBefore=beginPageMotion();if(transitionPilot()&&p.hidden)lastTransitionKey="";p.hidden=false;if(uxPilot()){delete p.dataset.designView;delete p.dataset.decisionComplete;}f();if(uxPilot()&&!p.hidden)renderJourneyShell();if(!p.hidden&&researchEnabled()){researchEvent("screen",f===journey&&J?nextGap(J):f===results?"results":f===start?"input":"other");researchPanel();}if(p.hidden){delete p.dataset.designView;document.querySelector('#hero-title')?.focus();document.querySelector('#main-content').scrollIntoView({block:'start'});}else{const heading=uxPilot()?(p.querySelector(".quiet-title")||p.querySelector("h2")||p.querySelector(".entry-label")):p.querySelector("h2");if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}else p.focus({preventScroll:true});p.scrollIntoView({block:'start',...(pageMotionPilot()?{behavior:'instant'}:{})});}finishPageMotion(pageBefore);}function fact(k,v,par){let b=el('div','',par,'fact');bidiText(el('strong','',b),k);bidiText(el('span','',b),v)}
// Typed English inside a Hebrew sentence: each Latin run sits in its own <bdi>, and a value with no Hebrew follows its own direction, so periods stay where the writer put them (field test, 16.12). textContent stays the same string.
function bidiText(node,text){const s=String(text??"");if(!/[A-Za-z]/.test(s)){node.textContent=s;return node}if(!/[\u0590-\u05FF]/.test(s)){node.dir="auto";node.textContent=s;return node}const re=/[A-Za-z][^\u0590-\u05FF]*[A-Za-z0-9)\]]|[A-Za-z]/g;let last=0,m;while((m=re.exec(s))){if(m.index>last)node.append(s.slice(last,m.index));el("bdi",m[0],node);last=m.index+m[0].length}if(last<s.length)node.append(s.slice(last));return node}function toggle(arr,id){let i=arr.indexOf(id);i===-1?arr.push(id):arr.splice(i,1);results(true)}function chip(t,id,arr,par){let b=button(t,()=>toggle(arr,id),par,'chip');b.setAttribute('aria-pressed',String(arr.includes(id)));return b}
const modelPilot=()=>new URLSearchParams(location.search).get("model")==="1";
// One answer the local rules could not read. Claude reads it only after a click; the local path stays as it is.
const offerReading=(host,question,text,on)=>modelPilot()&&kind!=="example"&&readingOffer(host,{question,text,...on});
const uxPilot=()=>new URLSearchParams(location.search).get("ux")==="1";
const bizPilot=()=>uxPilot()&&new URLSearchParams(location.search).get("biz")==="1";
const transitionPilot=()=>uxPilot()&&new URLSearchParams(location.search).get("transition")==="1";
const traceViewPilot=()=>uxPilot()&&new URLSearchParams(location.search).get("traceview")==="1";
const ownWordsPilot=()=>uxPilot()&&kind!=="example"&&new URLSearchParams(location.search).get("own")==="1";
const econPilot=()=>uxPilot()&&kind!=="example"&&["b","c"].includes(new URLSearchParams(location.search).get("econ"));
const econHours=()=>new URLSearchParams(location.search).get("econ")!=="b";
const newPath=()=>ownWordsPilot()||econPilot();
const PUT_ASIDE=["hold","stop"];
const planBlock=j=>{const t=econPilot()?planText(readPlan(j.econ),econHours()):"";return t?"\n\n"+t:"";};
let lastTransitionKey="";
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
 const note=el("details",undefined,shell,"journey-transition");const summary=el("summary",state.next,note,"journey-context");el("p",state.context,note,"journey-next");note.open=!!preserveOpen;
 if(transitionPilot()){
  const feedback=transitionFeedback(view,{existing:uxRoute==="existing",editing:!!j?.uxEditing,followup:!!j?.uxFollowup,decision:!!j?.uxDecision,saved:!!j?.uxSaved,completed:!!j?.uxCompleted,cancelled:modelCancelled,unavailable:modelUnavailable,model:!!modelFor(input)});
  if(feedback){const key=view+"|"+state.phase+"|"+feedback.label;const changed=key!==lastTransitionKey;lastTransitionKey=key;shell.dataset.transitionKind=feedback.kind;summary.replaceChildren();const cue=el("span",undefined,summary,"transition-cue");cue.dataset.kind=feedback.kind;uxIcon(cue,({processing:"processing",transform:"direction",complete:"complete",choice:"complete",review:"review",navigate:"direction"})[feedback.kind]);const copy=el("span",undefined,cue,"transition-copy");el("span",feedback.label,copy,"transition-label");el("span",state.next,copy,"transition-next-visible");if(changed)cue.classList.add("transition-arrive");}
 }
 let label="",back=null;
 if(view==="privacy"||view==="waiting"){/* Consent and cancellation controls remain inside their screen. */}
 else if(view==="input"||(view==="offer"&&uxRoute==="existing"&&!j?.uxEditing&&!j?.uxFollowup)){label="לבחירת מסלול";back=returnToRoutes;}
 else if(view==="decision"){label="חזרה לעריכת הכיוון";back=editCurrentDirection;}
 else if(state.optional&&j?.deliverable){label="חזרה לסיכום ההכרעה";back=openDecision;}
 else if(view==="caseResult"||(view==="resume"&&p.querySelector(".facts"))){label="חזרה לעריכת המקרה";back=()=>show(guidedCase);}
 else if(view==="case"||view==="clarify"||view==="ownWords"||view==="ownAsked"||view==="askOne"||view==="noExperience"||view==="results"||view==="resume"||view==="confirmed"){label="חזרה לעריכת התיאור";back=()=>show(start);}
 else if(j?.deliverable&&view!=="offer"){label="חזרה לעריכת הכיוון";back=editCurrentDirection;}
 else if(view==="offer"){label="לבחירת מסלול";back=returnToRoutes;}
 if(back)button(label,back,top,"text-action journey-back");
 const core=p.querySelector(":scope > h2")||p.querySelector(".entry-label");if(core)core.classList.add("ux-core-heading");
}

function uxIcon(parent,name){const ns="http://www.w3.org/2000/svg";const svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("width","20");svg.setAttribute("height","20");svg.setAttribute("aria-hidden","true");svg.setAttribute("focusable","false");svg.classList.add("ux-icon");const paths={processing:"M12 3a9 9 0 1 1-9 9M12 3v4",complete:"M5 12l4 4L19 6",review:"M4 5h16v14H4zM8 10h8M8 14h5",source:"M4 6h16M4 11h12M4 16h9",direction:"M4 12h14M13 7l5 5-5 5",gap:"M12 3l9 17H3L12 3zm0 6v4m0 3v.1",external:"M13 4h7v7m0-7l-9 9M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"};const path=document.createElementNS(ns,"path");path.setAttribute("d",paths[name]||paths.source);path.setAttribute("fill","none");path.setAttribute("stroke","currentColor");path.setAttribute("stroke-width","1.8");path.setAttribute("stroke-linecap","round");path.setAttribute("stroke-linejoin","round");svg.append(path);parent.append(svg);return svg;}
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
 const suggested=assetPilot()?assetNeed(j,snapshot):toolForGap(snapshot)?.id;const ids=[...new Set([...(suggested?[suggested]:[]),...snapshot.findings.map(x=>x.id)])];
 for(const id of ids){const prior=snapshot.findings.find(x=>x.id===id);const isProof=id==="proof";const name=isProof?"ProofMiner":"מפת הכאב";const detail=el("details",undefined,parent,"ux-gap-tool ux-return-tool");detail.dataset.tool=id;el("summary",prior?"ממצא שחזר מ-"+name:isProof?"להוסיף מקרה מהניסיון":"איך לברר את הצורך?",detail);
 if(prior){const result=el("div",undefined,detail,"ux-return-result");el("p","ממצא מדווח · "+findingLabels[prior.relation],result,"ux-role-label");el("p",prior.text,result,"ux-source-text");if(prior.source)link("למקור שהוספתם",prior.source,result);el("p","המצפן לא אימת את הממצא.",result,"small");button("להסיר את הממצא",()=>{delete j.uxToolFindings[id];resetDecision(j);show(decisionCheckpoint)},result,"text-action");}
 if(!prior&&isProof&&!snapshot.evidence){const local=el("div",undefined,detail,"ux-local-finding");const label=el("label","אם אתם זוכרים מקרה, אפשר להוסיף אותו כאן.",local);const field=el("textarea",undefined,local);field.id="ux-local-evidence";field.maxLength=500;label.htmlFor=field.id;field.placeholder="מה עשיתם בעצמכם? בלי פרטים מזהים.";const apply=button("להוסיף את המקרה",()=>{const value=field.value.trim();if(value.length<12||(assetPilot()&&!reportedProofEligible(value)))return;j.supportEvidence=value;j.uxTrace=null;resetDecision(j);show(decisionCheckpoint)},local,"secondary");apply.disabled=true;const warning=assetPilot()?el("p","",local,"ux-input-feedback"):null;if(warning)warning.setAttribute("role","status");field.oninput=()=>{const v=field.value.trim(),ambiguous=assetPilot()&&v.length>=12&&!reportedProofEligible(v);apply.disabled=v.length<12||ambiguous;if(warning)warning.textContent=ambiguous?"כדאי להפריד בין מה שעשיתם בעצמכם לבין דוגמה, כוונה או פעולה של מישהו אחר.":"";};el("p","לא הצלחתם להיזכר? אפשר להיעזר בכלי הבא.",local,"small");}else if(!prior&&!isProof){el("p","אם אתם מכירים אדם מהקהל, עדיף להתחיל בשאלה המוצגת למעלה. אם אין לכם למי לפנות, אפשר לחפש מקור ציבורי.",detail,"small");}
 if(assetPilot()&&!prior&&!isProof){const brief=researchBrief(j,snapshot);if(brief){if(new URLSearchParams(location.search).get("demand")==="1" && kind!=="example")renderDemand(detail,j.deliverable,url=>{
   const field=detail.querySelector("#return-source-pain");
   if(!field)return;
   if(field.value.trim()&&field.value!==url){field.focus();field.setCustomValidity("יש כאן קישור. כדי להחליף אותו מחקו אותו תחילה.");field.reportValidity();field.setCustomValidity("");return;}
   field.value=url;
   field.dispatchEvent(new Event("input",{bubbles:true}));
   detail.querySelector("#return-text-pain")?.focus();
  });const d=el("details",undefined,detail,"asset-research-brief");el("summary","הנחיה מוכנה לבדיקה במקור ציבורי",d);el("p","הקהל והמצב כבר הוזנו. אפשר לערוך ולהעתיק את ההנחיה; לא תישלח מכאן בקשה לכלי אחר.",d,"small");const field=el("textarea",undefined,d);field.id="asset-research-brief";field.value=brief;field.rows=6;field.setAttribute("aria-label","הנחיה לעריכה לפני העתקה");const status=el("p","",d,"small");status.setAttribute("role","status");button("להעתיק את ההנחיה",async()=>{try{await navigator.clipboard.writeText(field.value);status.textContent="ההנחיה הועתקה."}catch{field.focus();field.select();status.textContent="אפשר להעתיק את הטקסט המסומן."}},d,"secondary");}}
 const row=el("div",undefined,detail,"ux-tool-row");uxIcon(row,"external");link("פתיחת "+name+" בלשונית נפרדת",LINKS[id],row);el("p",isProof?"חפשו מקרה אחד שבו ביצעתם פעולה בעצמכם. הציון של הכלי אינו ראיה ליכולת אספקה.":"בחרו ציטוט אחד שמתייחס לקהל ולבעיה שלכם. ממצא ברשת אינו ביקוש לשירות.",detail,"small");el("p","לא מועבר מידע מהמצפן. חזרו ללשונית הזאת עם ממצא אחד בלבד.",detail,"small");
 const form=el("div",undefined,detail,"ux-return-form");el("h3","מה גיליתם?",form);const label=el("label",isProof?"פעולה שעשיתם בעצמכם (בלי פרטים מזהים)":"ממצא או ציטוט מהמקור הציבורי",form);const entry=el("textarea",undefined,form);entry.id="return-text-"+id;entry.maxLength=500;entry.value=prior?.text||"";label.htmlFor=entry.id;const sourceLabel=el("label",isProof?"קישור ציבורי למקור (לא חובה)":"קישור למקור הציבורי",form);const source=el("input",undefined,form);source.id="return-source-"+id;source.type="url";source.maxLength=1000;source.value=prior?.source||"";sourceLabel.htmlFor=source.id;const relationLabel=el("label","מה המשמעות מבחינת הכיוון?",form);const relation=el("select",undefined,form);relation.id="return-relation-"+id;relationLabel.htmlFor=relation.id;el("option","בחרו",relation).value="";for(const [k,v] of Object.entries(findingLabels))el("option",v,relation).value=k;relation.value=prior?.relation||"";
 const msg=el("p","",form,"ux-input-feedback");msg.id="return-feedback-"+id;msg.setAttribute("role","status");const apply=button("לעדכן את הבסיס להכרעה",()=>{const result=prepareFinding(j,id,{text:entry.value,relation:relation.value,source:source.value});if(assetPilot()&&isProof&&relation.value==="relevant"&&!reportedProofEligible(entry.value))return;if(!result.ok){msg.textContent=result.error;return;}j.uxToolFindings={...j.uxToolFindings,[id]:result.finding};resetDecision(j);show(decisionCheckpoint);const status=p.querySelector("#ux-return-status");status?.focus({preventScroll:true});status?.scrollIntoView({block:"nearest"});},form,"secondary");const validate=()=>{const x=prepareFinding(j,id,{text:entry.value,relation:relation.value,source:source.value});const ambiguous=assetPilot()&&isProof&&relation.value==="relevant"&&!reportedProofEligible(entry.value);apply.disabled=!x.ok||ambiguous;msg.textContent=ambiguous?"ציינו פעולה שעשיתם בעצמכם, או בחרו שהמשמעות עדיין לא ברורה.":x.ok?"הממצא יישאר בלשונית הזאת. ההכרעה הקודמת תיפתח מחדש.":x.error;};for(const field of [entry,source,relation])field.addEventListener("input",validate);validate();
 }
}
function inputFeedback(parent,field,id){const note=el("p","",parent,"ux-input-feedback");note.id=id;note.setAttribute("role","status");field.setAttribute("aria-describedby",[field.getAttribute("aria-describedby"),id].filter(Boolean).join(" "));return message=>{if(note.textContent!==message)note.textContent=message;};}
function renderInferenceBridge(parent,trace){if(!trace?.mechanism)return null;const detail=el("details",undefined,parent,"ux-inference-bridge");el("summary","איך היכולת הופכת לתוצר?",detail);el("p",trace.mechanism,detail,"ux-mechanism-text");el("p","דרך עבודה אפשרית שהוצעה בניתוח. טרם נבדקה בהקשר החדש.",detail,"small");return detail;}
// Share only visible, unchanged content during an explicit discovery-to-decision action.
let sharedDecisionPending=false;
function sharedDecisionTransition(trigger,commit,{offer,source,eligible}){
 if(sharedDecisionPending)return;
 if(!uxPilot()||new URLSearchParams(location.search).get("shared")!=="1"||!eligible||typeof document.startViewTransition!=="function"||document.visibilityState!=="visible"||matchMedia("(prefers-reduced-motion: reduce)").matches)return commit();
 const visible=e=>{if(!e)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0;};
 const oldRail=p.querySelector(".journey-shell .journey-stations"),oldOffer=p.querySelector(".quiet-offer"),oldSource=p.querySelector(".quiet-source .ux-source-text");
 if(oldOffer?.textContent!==offer||!visible(oldOffer)||!visible(oldRail))return commit();
 const named=[];const mark=(e,key)=>{if(!e)return;e.dataset.sharedElement=key;named.push(e);};
 mark(oldRail,"rail");mark(oldOffer,"offer");const shareSource=oldSource?.textContent===source&&!!source&&visible(oldSource);if(shareSource)mark(oldSource,"source");
 sharedDecisionPending=true;let invoked=false;
 const update=()=>{if(invoked)return;invoked=true;if(!trigger.isConnected||trigger.disabled)return;commit();const title=p.querySelector(".decision-title"),basis=p.querySelector(".trace-decision .ux-source-text");if(title?.textContent===offer){mark(title,"offer");mark(p.querySelector(".journey-shell .journey-stations"),"rail");if(shareSource&&basis?.textContent===source)mark(basis,"source");}};
 const clean=()=>{for(const e of named)delete e.dataset.sharedElement;sharedDecisionPending=false;};
 try{const vt=document.startViewTransition(update);vt.ready.catch(()=>{});vt.updateCallbackDone.catch(()=>{});vt.finished.then(clean,clean);}catch(error){clean();if(!invoked)update();}
}
function openDecision(){if(profilePilot()&&J){J.profile=journeyProfile(J,input,{example:kind==="example"});if(contextMode(J.profile)!=="commercial"){show(()=>renderInternalProfile(J.profile,J));return;}}if(!uxPilot()||!J||!J.deliverable.trim()){show(journey);return;}if(!J.uxProvenance)J.uxProvenance=J.origin==="existing"?"self":J.origin==="confirmed"?"selection":J.origin==="case"?"local":kind==="example"?"example":"local";J.uxFollowup=false;J.uxEditing=false;show(econPilot()&&J.econFor!==basePhrase(J.deliverable)?waysScreen:decisionCheckpoint)}
function renderBusinessSuggestion(j,parent){
 if(!bizPilot()||j.origin!=="existing"||j.uxCompleted)return;
 const raw=String(j.supportEvidence||"").trim();
 if(!raw||j.buyer.trim()||j.pain.trim())return;
 const candidates=rankCandidates([...deriveResumeValues(raw),...deriveValueRules(raw).filter(v=>!deriveResumeValues(raw).some(r=>r.id===v.id))],raw);
 const s=existingBusinessSuggestion(j,candidates);if(!s)return;
 const box=el("section",undefined,parent,"biz-suggestion");
 el("h3","השערה עסקית מתוך מה שסיפרתם",box);
 fact("קהל אפשרי",s.buyer,box);fact("מצב שאפשר לשפר",s.pain,box);
 if(s.method){const d=el("details",undefined,box);el("summary","איך אפשר להיעזר ב-AI?",d);el("p",s.method,d);el("p","דרך אפשרית לבדיקה, לא יכולת אספקה שאומתה.",d,"small");}
 const d=el("details",undefined,box);el("summary","על מה ההשערה נשענת?",d);el("p",s.source,d,"quote");el("p","דיווח עצמי וקישור לפי כללים מקומיים. הכיוון שלכם נשאר כפי שהגדרתם.",d,"small");
 el("p","זו השערה, לא ראיה לביקוש. אפשר להשתמש בה לבדיקה או להמשיך בלעדיה.",box,"small");
 const accept=button("להשתמש בהשערה לבדיקה",()=>{if(!applyBusinessSuggestion(j,s))return;resetBuyerContext(j);show(decisionCheckpoint)},box,"secondary");accept.id="biz-accept";
 button("להמשיך בלי ההשערה",()=>{j.bizDismissed=JSON.stringify([s.direction,s.evidence]);show(decisionCheckpoint)},box,"text-action");
}
function discoveryNotice(){
 const m=modelFor(input);return modelUnavailable?(modelCancelled?"בחרתם להמשיך מקומית. נבדוק את התיאור לפי כללים בדפדפן.":"Claude לא זמין כרגע. נמשיך לפי כללים מקומיים, בלי להציג את התוצאה כאילו התקבלה מהמודל."):m?"Claude קרא את התיאור ולא הציע כיוון."+(m.reason?" "+m.reason:""):"";
}
function ownWordsScreen(found){
 intro.hidden=true;p.hidden=false;p.classList.add("results");p.replaceChildren();p.dataset.designView=found.asked?"ownAsked":"ownWords";
 // Where the rules have a direction of their own it stays one click away. What people ask for is kept apart from what was done.
 const direct=discoveryRoute(input)==="direct";
 const asks=found.asks||readRequests(input);
 renderOwnWords(p,{found,asks,notice:discoveryNotice(),econ:econPilot(),regular:direct?"tool":"question",onOther:x=>show(()=>ownWordsScreen(x)),onRegular:()=>show(direct?()=>results(false,true):clarification),onUse:x=>{J=fromCase({before:x.pain,action:found.asked?"":x.did,after:x.change,buyer:""},{label:"",output:x.offer,id:"own_words"});J.uxProvenance="own";if(found.asked){J.askedFor=found.story;J.source="";}const paid=found.paid||readPaid(input);if(paid)J.paid=paid;if(asks)J.asks=asks;openDecision();}});
}
// No single deed in the text: one question instead of the older choice list, which stays one click away.
function askScreen(){
 intro.hidden=true;p.hidden=false;p.classList.add("results");p.replaceChildren();p.dataset.designView="askOne";
 renderAsk(p,{notice:discoveryNotice(),paid:readPaid(input),asks:readRequests(input),onRegular:()=>show(clarification),onAnswer:text=>{const own=readOwnCase(text),asked=own.did?null:readAsked(text),paid=readPaid(text);
  show(own.did?()=>ownWordsScreen({...own,paid}):asked?()=>ownWordsScreen({paid,did:asked.asked,asked:true,story:asked.story,change:null,but:null,draft:asked.draft,group:false,others:[]}):clarification);}});
}
function waysScreen(){
 intro.hidden=true;p.hidden=false;p.classList.add("results");p.replaceChildren();p.dataset.designView="ways";
 const j=J,base=basePhrase(j.deliverable),goal=readGoal(input),time=readHours(input),kept=readPlan(j.econ);
 const plan=kept||freshPlan({goal:goal?goal.value:null,goalQuote:goal?goal.quote:"",available:time?time.value:null,hoursQuote:time?time.quote:"",paid:j.paid?.value??null,paidQuote:j.paid?.quote||""});
 renderWays(p,{plan,offer:base,hours:econHours(),note:kept&&j.econFor&&j.econFor!==base?"שיניתם את הכיוון. המספרים שכתבתם קודם נשמרו, כדאי לבדוק שהם עדיין נכונים.":"",onChange:()=>{j.econ=plan;},onDone:()=>{applyWay(j,plan,base);show(decisionCheckpoint);}});
}
function decisionCheckpoint(){
 intro.hidden=true;p.hidden=false;p.classList.add("results");p.replaceChildren();p.dataset.designView="decision";
 const j=J;if(profilePilot())j.profile=journeyProfile(j,input,{example:kind==="example"});let selection=j.uxDecision||"";const trace=activeInferenceTrace(j);const snapshot=decisionSnapshot(j,String(j.supportEvidence||"").trim()||trace?.evidence||originalSupportBasis(j)||(j.origin==="resume"&&!j.uxNeedsEvidenceReview?j.source:""),buyerSpecified(j));
 const intervention=interventionPilot()?selectIntervention(j,{phase:"summary",evidence:snapshot.evidence,hasBuyer:buyerSpecified(j),profile:j.profile}):null;
 // Tool-return evidence that contradicts a proposal still needs review; do not overwrite its question.
 if(intervention&&!snapshot.findings.length){snapshot.gapKind=intervention.gapKind;if(!snapshot.told)snapshot.nextQuestion=intervention.nextQuestion;}
 if(outcomePilot()&&j.actionOutcome&&j.confirmed){const o=journeyOutput(j);if(o.outcome){snapshot.nextQuestion=o.next;snapshot.limit=o.outcome.summary+" · "+o.outcome.boundary;snapshot.gapKind="review";}}
 const contested=snapshot.findings.some(f=>f.relation==="contrary"||f.relation==="unclear"),needFirst=newPath()&&j.uxProvenance==="own"&&!j.supportMode&&!contested;
 const suggestedMode=needFirst?"explore":intervention?.proposedSupport&&!contested?intervention.proposedSupport:null;
 el("p","הכיוון שלכם",p,"kicker");const title=el("h2",snapshot.direction,p,"decision-title");const originNote=el("p",snapshot.provenance+(j.origin==="existing"?" · סיכום מידע":" · כיוון אפשרי"),p,"ux-origin-note");
 if(j.ownCapability)fact("היכולת במילים שלכם",j.ownCapability,p);else if(j.title&&j.title!==snapshot.direction)fact("יכולת אפשרית מתוך התיאור",j.title,p);
 if(snapshot.buyer||snapshot.pain){const context=el("div",undefined,p,"decision-context ux-hypotheses");context.setAttribute("aria-label",j.uxProvenance==="own"?"הקושי שתיארתם וקהל אפשרי":"השערות על קהל וערך אפשריים");if(snapshot.buyer)fact("קהל אפשרי",snapshot.buyer,context);if(snapshot.pain)fact(j.heard&&j.pain===j.heard?"מה ששמעתם מאדם אחד":j.uxProvenance==="own"?"הקושי שתיארתם":"ערך אפשרי",snapshot.pain,context);}if(newPath()&&j.askedFor)fact("מה מבקשים מכם",j.askedFor,p);const basis=el("section",undefined,p,"decision-basis");basis.id="ux-decision-source";basis.dataset.hasEvidence=String(!!snapshot.evidence);uxCue(basis,snapshot.evidence?"מה תיארתם שעשיתם · דיווח עצמי":newPath()&&toldBasis(j)?"מה כבר קרה, לפי מה שכתבתם":"אין עדיין מקרה מהניסיון",snapshot.evidence?"evidence":"gap",snapshot.evidence?"source":"gap");el("p",snapshot.evidence||newPath()&&toldBasis(j)||"לא תואר מקרה רלוונטי.",basis,"ux-source-text");if(snapshot.proofUsed)el("p","מקרה שתיארתם לאחר שימוש ב-ProofMiner; דיווח עצמי, לא אימות.",basis,"small");renderInferenceBridge(basis,trace);
 if(traceViewPilot()&&trace?.evidence&&snapshot.evidence===trace.evidence){const group=el("section",undefined,p,"trace-decision");group.setAttribute("aria-label","ההשערה העסקית והמקור שלה");const first=originNote.nextElementSibling;const nodes=[];for(let n=first;n;n=n.nextElementSibling){nodes.push(n);if(n===basis)break;}p.insertBefore(group,first);group.append(...nodes);}
 if(bizPilot()&&businessSuggestionActive(j)){el("p","הקהל והערך נוסחו לפי הניסיון שלכם ונבחרו על ידיכם כהשערה לבדיקה.",p,"small biz-provenance");}
 renderBusinessSuggestion(j,p);
 if(profilePilot()){renderReportedProfile(j.profile,p);renderStateAid(p,"decision",j);}
 const limit=el("section",undefined,p,"decision-limit");const gapHeading=uxCue(limit,"מה עדיין צריך לברר","gap","gap");gapHeading.setAttribute("role","heading");gapHeading.setAttribute("aria-level","3");el("p",snapshot.nextQuestion,limit,"ux-next-question");el("p",snapshot.limit,limit,"ux-gap-explanation");if(newPath()&&madeAtWork([input,j.source].join(" ")))el("p","אם עשיתם את זה במקום העבודה, בדקו בחוזה שמותר לכם להציע את זה לאחרים.",limit,"early-employer");el("p","אין כאן אימות ביקוש, יכולת אספקה או הכנסה.",limit,"small decision-boundary");if(snapshot.findings.length){const status=el("p","הבסיס עודכן בממצא מדווח. בחנו שוב את ההכרעה.",limit,"ux-return-status");status.id="ux-return-status";status.tabIndex=-1;status.setAttribute("role","status");}uxTool(limit,snapshot,j);
 if(econPilot())renderPlan(p,{plan:readPlan(j.econ),hours:econHours(),onOpen:()=>show(waysScreen)});
 if(newPath()&&new URLSearchParams(location.search).get("demand")==="1")renderWhoPays(p,[j.deliverable,j.source,j.action]);
 const fieldset=el("fieldset",undefined,p,"decision-choices");el("legend","מה נכון לכם כרגע?",fieldset);
 for(const [id,label] of Object.entries(decisionChoices)){const l=el("label",undefined,fieldset,"decision-choice");const r=el("input",undefined,l);r.type="radio";r.name="ux-decision";r.value=id;r.checked=selection===id;el("span",label,l);r.onchange=()=>{if(r.checked){selection=id;j.uxDecision=id;j.uxSaved=false;j.uxCompleted=false;refresh();renderJourneyShell();}};}
 const actions=el("div",undefined,p,"decision-actions");const feedback=el("p","",actions,"ux-input-feedback");feedback.setAttribute("role","status");const saved=el("p","",actions,"small");saved.id="decision-completion";saved.setAttribute("role","status");const save=button("לסיים עם ההכרעה",()=>{j.uxCompleted=true;refresh();renderJourneyShell();saved.focus({preventScroll:true});saved.scrollIntoView({block:"nearest"});},actions,"primary");saved.tabIndex=-1;actions.insertBefore(save,saved);const download=button("להוריד עותק של ההכרעה",()=>{saveLocalText(decisionText(snapshot,selection)+(bizPilot()&&businessSuggestionActive(j)?"\n\nקהל וערך: השערה שהוצעה לפי כללים מקומיים ונבחרה לבדיקה.":"")+planBlock(j)+(stopNote&&PUT_ASIDE.includes(selection)&&j.stopNote?.trim()?"\n\nמה היה צריך להשתנות כדי שאחזור לזה: "+j.stopNote.trim():""),"הכיוון-שלי.txt");j.uxSaved=true;saved.textContent="סיימתם. ההכרעה שלכם: "+decisionChoices[selection]+". הוכן עותק להורדה. אפשר לסגור את הדף.";renderJourneyShell();},actions,"text-action");
 const proceed=(mode=null)=>{if(profilePilot()&&contextMode(j.profile)!=="commercial"){show(()=>renderInternalProfile(j.profile,j));return;}if(mode&&!j.supportMode){j.supportMode=mode;if(needFirst)j.supportLater=true;}j.confirmed=Boolean(j.deliverable.trim()&&j.pain.trim());j.uxFollowup=true;j.uxEditing=false;show(journey)};
 const next=button(needFirst?"לבדוק אם מישהו צריך את זה":suggestedMode==="explore"?"להכין בדיקת צורך בלי להתחייב לאספקה":suggestedMode==="practice"?"להכין בדיקת יכולת קטנה":"להמשיך לבדיקה מעשית",()=>proceed(suggestedMode),actions,"secondary");
 const alternativeSupport=suggestedMode?button("לבחור דרך אחרת לבדיקה",()=>proceed(),actions,"text-action"):null;
 const edit=button("לדייק את הכיוון",editCurrentDirection,actions,"text-action");
 const restart=button("להתחיל מחדש",returnToRoutes,actions,"text-action");
 const hardBefore=newPath()&&!j.pain.trim()&&!buyerSpecified(j)?renderHardBefore(actions,v=>{j.pain=v.trim();if(j.uxProvenance==="own")j.before=j.pain;const again=decisionSnapshot(j,snapshot.evidence,false),step=interventionPilot()?selectIntervention(j,{phase:"summary",evidence:snapshot.evidence,hasBuyer:false,profile:j.profile}):null;Object.assign(snapshot,{pain:again.pain,limit:again.limit,gapKind:step?step.gapKind:again.gapKind,nextQuestion:step&&!again.told?step.nextQuestion:again.nextQuestion});limit.querySelector(".ux-next-question").textContent=snapshot.nextQuestion;limit.querySelector(".ux-gap-explanation").textContent=snapshot.limit;j.uxSaved=false;refresh();},{asked:!!j.askedFor&&!j.action}):null;if(hardBefore)actions.prepend(hardBefore);
 const stopNote=newPath()?renderStopNote(actions,{value:j.stopNote||"",onInput:v=>{j.stopNote=v;j.uxSaved=false;}}):null;if(stopNote)actions.insertBefore(stopNote,save);
 const reviewNodes=[...p.children].filter(node=>node!==title&&node!==originNote&&node!==actions&&!node.classList.contains("kicker"));let recap=null;
 function layoutCompletion(){const completed=!!j.uxCompleted;p.dataset.decisionComplete=String(completed);if(completed&&!recap){recap=el("details",undefined,p,"ux-completed-recap");el("summary","בסיס ההכרעה ואפשרות לשנות אותה",recap);for(const node of reviewNodes)recap.append(node);p.insertBefore(actions,recap);}else if(!completed&&recap){for(const node of reviewNodes)p.insertBefore(node,actions);recap.remove();recap=null;}}
 function refresh(){save.disabled=!selection;save.textContent=selection?"לסיים עם ההכרעה":"בחרו מה נכון לכם כדי לסיים";save.hidden=!!j.uxCompleted;download.hidden=!j.uxCompleted;restart.hidden=!j.uxCompleted;const message=j.uxCompleted?"":decisionFeedback(selection,!!j.pain.trim());if(feedback.textContent!==message)feedback.textContent=message;saved.textContent=j.uxCompleted?"סיימתם. ההכרעה שלכם: "+decisionChoices[selection]+". "+(econPilot()?selection==="check"?firstTest(readPlan(j.econ)):selection==="revise"?whyChange(readPlan(j.econ),econHours()):"":"")+"אפשר להוריד עותק או לסגור את הדף.":"";const missingPain=!j.pain.trim();next.hidden=selection!=="check"||missingPain;if(newPath()){const go=!next.hidden;next.className=go?"primary":"secondary";save.className=go?"secondary":"primary";if(go&&save.previousElementSibling!==next)actions.insertBefore(next,save);}if(alternativeSupport)alternativeSupport.hidden=next.hidden;if(hardBefore)hardBefore.hidden=selection!=="check";if(stopNote)stopNote.hidden=!PUT_ASIDE.includes(selection);edit.hidden=selection!=="revise"&&!(selection==="check"&&missingPain&&!hardBefore);edit.textContent=selection==="check"&&missingPain?"להשלים מה הכיוון עשוי לשפר":"לדייק את הכיוון";layoutCompletion();}refresh();
}

function privacyReview(audit){
 const pageBefore=beginPageMotion();if(uxPilot())p.dataset.designView="privacy";p.replaceChildren();el("h2","לפני ששולחים את התיאור");el("p",audit.findings.length?"מצאנו פרטים שעשויים לזהות אדם או מפתח גישה. הסרנו אותם בעותק שלפניכם.":"בדקו את התיאור לפני שליחה. הסירו שמות, פרטי קשר, מידע רגיש ומידע חסוי.",p);el("p","הבדיקה האוטומטית אינה מזהה כל שם או פרט חסוי.",p,"small");el("p","אין חובה לשלוח. אם תאשרו, התיאור הערוך יישלח ל-Claude דרך Vercel וייתכן שיעובד מחוץ לישראל. אפשר להמשיך מקומית.",p,"small");link("מדיניות פרטיות","/privacy.html",p);p.focus();
 let l=el("label","בדקו וערכו את הטקסט שיישלח",p);l.htmlFor="review-text";let x=el("textarea",undefined,p);x.id="review-text";x.maxLength=INPUT_LIMIT;x.value=audit.cleaned;
 const sendReview=button("אישור ושליחה ל-Claude",()=>{input=x.value;const next=inspectText(input);if(next.findings.length){privacyReview(next);return;}input=next.cleaned;runDiscovery(false,true)},p,"primary");
 const localReview=button("להמשיך מקומית בלי שליחה",()=>{input=x.value;runDiscovery(true)},p,"secondary");
 if(uxPilot()){const notice=el("p","",p,"ux-input-feedback");notice.id="review-feedback";notice.setAttribute("role","status");x.setAttribute("aria-describedby",notice.id);const validate=()=>{const state=inputReadiness(x.value,INPUT_LIMIT);sendReview.disabled=!state.ready;localReview.disabled=!state.ready;if(notice.textContent!==state.message)notice.textContent=state.message;};x.addEventListener("input",validate);validate();}
 button("חזרה לעריכה",()=>{if(uxPilot())input=x.value;show(start)},p,"text-action");
 if(uxPilot()){renderJourneyShell();const heading=p.querySelector("h2");heading.tabIndex=-1;heading.focus({preventScroll:true});}if(pageBefore){p.scrollIntoView({block:"start",behavior:"instant"});finishPageMotion(pageBefore);}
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
 el("p","אם תרצו סיוע, בחרו תוצר או הכרעה אחת שהייתם רוצים לברר עם ארז. אין התחייבות לפגישה או לתשלום; היקף ומחיר ייקבעו רק אם תבחרו להמשיך.",c);
 const keys=["offer","buyer","pricing","outreach","technical","none"];
 if(keys.includes(j.helpFocus)&&!["none","technical"].includes(j.helpFocus))el("p","אפשרות לבדיקה: "+HUMAN_HELP[j.helpFocus][0]+". זו הצעה בלבד.",c,"small");
 let out=el("div","",c,"row");out.setAttribute("aria-live","polite");
 for(const k of keys)button(HUMAN_HELP[k][0],()=>{out.replaceChildren();el("p",HUMAN_HELP[k][1],out);if(k!=="none"&&k!=="technical"){const msg="היי ארז, הגעתי דרך מצפן הבוגרים. אני רוצה לבדוק את האפשרות הבאה: "+HUMAN_HELP[k][1]+". מה התוצר, ההיקף והמחיר אם זה מתאים?";let contact=link("לברר תוצר, היקף ומחיר עם ארז",LINKS.whatsapp+"?text="+encodeURIComponent(msg),out);contact.className="contact-button";link("לקרוא על הליווי",LINKS.home,out);}else if(k==="technical"){el("p","אין צורך לפנות לארז לשם כך.",out,"small");}},c,"text-action");
 el("p","הפנייה אינה שולחת את התיאור או התשובות. אתם מחליטים מה לשתף בהמשך.",c,"small");
}

async function askModel(text){const pageBefore=beginPageMotion();if(uxPilot())p.dataset.designView="waiting";p.replaceChildren();let w=el("div","",p,"model-wait");if(!uxPilot())w.setAttribute("role","status");p.focus();const waitMessage=el("p","קוראים את מה שכתבתם ומחפשים כיוונים. ייתכן שהבדיקה תימשך עד כדקה.",w);if(uxPilot())waitMessage.setAttribute("role","status");if(transitionPilot()){w.dataset.processing="true";}const ctl=new AbortController();const timer=setTimeout(()=>ctl.abort(),55000);if(uxPilot()){el("p","אם תפסיקו להמתין, נעבור לניתוח מקומי. ייתכן שהעיבוד שכבר אישרתם אצל ספק המודל יימשך.",w,"small");const cancel=button("להפסיק להמתין ולהמשיך מקומית",()=>{if(modelCancelled)return;modelCancelled=true;cancel.disabled=true;waitMessage.textContent="מפסיקים להמתין. עוברים לניתוח מקומי.";if(transitionPilot()){w.dataset.processing="false";renderJourneyShell();}ctl.abort()},w,"secondary");renderJourneyShell();}if(pageBefore){p.scrollIntoView({block:"start",behavior:"instant"});finishPageMotion(pageBefore);}try{const r=await fetch("/api/value",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text,consent:true}),signal:ctl.signal});if(!r.ok){modelUnavailable=true;return;}const d=await r.json();if(uxPilot()&&modelCancelled){modelUnavailable=true;return;}if(d&&Array.isArray(d.items))MODEL={input:text,items:d.items,reason:typeof d.reason==="string"?d.reason:""};else modelUnavailable=true;}catch{modelUnavailable=true;}finally{clearTimeout(timer);if(transitionPilot()){w.dataset.processing="false";}}}async function runDiscovery(localOnly=true,consented=false){if(input.trim().length<12||busy||input.length>INPUT_LIMIT)return;localOnly=localOnly||!modelPilot()||kind!=="description";if(!localOnly){const audit=inspectText(input);if(!consented||audit.findings.length){privacyReview(audit);return;}input=audit.cleaned;}captureDiscoveryBaseline();researchEvent("discovery",kind==="example"?"example":"personal");hits=[...extract(input,G),...graphExtract(input,true)];ah=extract(input,A,true);s=hits.filter(x=>x.status!=="unknown").map(x=>x.id);a=ah.filter(x=>x.status==="mentioned"&&x.strength>=3).map(x=>x.id);skip=[];goal="";J=null;atlasMotionPlayed=false;rejectedValue=[];recallUsed=false;recallAnchor="";clarifySkipped=false;Object.assign(caseData,{before:"",action:"",after:"",buyer:"",own:""});modelUnavailable=false;modelCancelled=false;MODEL={input:null,items:null,reason:""};if(kind!=="example"&&!localOnly){busy=true;try{await askModel(input)}finally{busy=false}}show(results)}let busy=false;
let discoveryBaseline=null,discoveryBaselineDraft="";function captureDiscoveryBaseline(){if(discoveryBaseline===null)discoveryBaseline=kind==="example"?"":discoveryBaselineDraft.trim().slice(0,500);}function startExisting(){if(uxPilot())uxRoute="existing";resetClarity();discoveryBaseline=null;discoveryBaselineDraft="";kind="description";input="";J=journeyState({origin:"existing"});show(journey)}
const RESUME_DEMO="EXPERIENCE\nHealthcare service coordinator\nIdentified service gaps in an administrative referral workflow.\nEstablished service centers for administrative support.\nLed implementation of a new nonclinical onboarding workflow across service departments.\nTrained staff on approved onboarding materials.\nDelivered lectures for professional forums.\nDeveloped professional speakers for internal learning events.\nManaged regional awareness campaigns.\nSKILLS\nCommunication and teamwork.";
const fiveWins=()=>new URLSearchParams(location.search).get("aarrr")==="1";
function copySmallWin(parent,label,value,success,cls){const row=el("div",undefined,parent,cls);const note=el("p","",row,"small");note.setAttribute("role","status");const b=button(label,async()=>{try{await navigator.clipboard.writeText(value);note.textContent=success;}catch{note.textContent="אפשר לסמן ולהעתיק את הטקסט.";if(!row.querySelector("textarea")){const t=el("textarea",undefined,row);t.readOnly=true;t.value=value;t.setAttribute("aria-label",label);t.select();}}},row,"secondary");row.insertBefore(b,note);return row;}
const actionContextEnabled=()=>new URLSearchParams(location.search).get("history")==="1"||interventionPilot();
// Two outcomes ask for something that had no place on the screen: the other person's words, and the price to say.
function renderAfterOutcome(host,j,o){
 if(o.outcome.id==="other_need")renderOtherNeed(host,words=>{j.heard=words;j.pain=words;j.demand=null;j.outreach=null;j.actionOutcome=null;resetDecision(j);openDecision();});
 // With a reported need the price panel is on the screen and opens by itself; without one, only the person's own calculation is recalled.
 if(o.outcome.id==="price_asked"&&econPilot()&&!priceStepOpen(j)){const own=priceReminder(readPlan(j.econ));if(own)el("p",own,host,"small");}
}
function renderActionOutcome(parent,j,o){
 const mode=o.outcomeMode||o.mode,options=outcomeOptions(mode,newPath());if(!options.length)return;
 const d=el("details",undefined,parent,"action-outcome clarity-secondary"+(newPath()?" early-outcome":""));d.open=Boolean(o.outcome);el("summary",o.outcome?"לעדכן את תוצאת הבדיקה":"כבר ביצעתם את הצעד? (לא חובה)",d);
 el("p","בחרו מה קרה בפועל. נשתמש בתשובה כדי לעדכן את הצעד הבא, בלי לחזור על כל השאלות. המידע נשאר בלשונית הזו; אפשר לשמור עותק, אבל אין שחזור אוטומטי לאחר סגירה.",d,"small");
 let group="";for(const option of options){if(option.group!==group){group=option.group;el("p",group,d,"small");}const b=button(option.label,()=>{if(!applyOutcome(j,mode,option.id,{example:kind==="example"}))return;show(journey)},d,"secondary");b.setAttribute("aria-pressed",String(o.outcome?.id===option.id));}
 if(o.outcome){button("לבטל את דיווח התוצאה",()=>{j.actionOutcome=null;show(journey)},d,"text-action");
 if(mode==="locate"&&o.outcome.id==="found")button("לעדכן רק את הדרך להגיע לקונה",()=>{j.actionOutcome=null;j.access=null;j.outreach=null;show(journey)},d,"secondary");}
}
// What happened after a reported contact is part of the default journey on the action screen; ?history=0 turns it off.
const priorOutcomeEnabled=()=>new URLSearchParams(location.search).get("history")!=="0";
function renderPriorAction(parent,j){
 const active=j.priorAction?priorActionPlan(j):null;
 const d=el("details",undefined,parent,"prior-action clarity-secondary");d.open=Boolean(active);el("summary","כבר פניתם לאדם מהקהל הזה לגבי ההצעה הזאת? (לא חובה)",d);
 el("p","אם הפנייה כבר יצאה בפועל לגבי הכיוון הנוכחי, נשתמש במה שקרה. טיוטה, כוונה או פנייה להצעה אחרת אינן נחשבות כאן. אין צורך למסור שמות או טקסט מהפנייה.",d,"small");
 function choice(id,label,values,current,placeholder){const l=el("label",label,d);l.htmlFor=id;const select=el("select",undefined,d);select.id=id;if(placeholder)el("option",placeholder,select).value="";for(const [key,value] of Object.entries(values))el("option",value,select).value=key;select.value=current||"";return select;}
 const purpose=choice("prior-purpose","לשם מה פניתם?",priorPurposes,active?.purpose,"בחרו מטרה");
 const response=choice("prior-response","מה קרה בעקבות הפנייה?",priorResponses,active?.response||"unknown");
 const save=button("לעדכן לפי הפנייה שכבר ביצעתי",()=>{const a=capturePriorAction(j,purpose.value,response.value);if(!a)return;j.priorAction=a;j.fieldStatus="";j.outreach=null;j.planDay="";j.planTime="";researchEvent("prior_purpose",a.purpose);researchEvent("prior_response",a.response);show(journey)},d,"secondary");save.disabled=!purpose.value;purpose.onchange=()=>save.disabled=!purpose.value;
 if(active)button("לבטל את הדיווח ולחזור לבדיקה הרגילה",()=>{j.priorAction=null;j.planDay="";j.planTime="";researchEvent("prior_action","cleared");show(journey)},d,"text-action");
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
function start(landing=false){if(landing&&fiveWins()&&!document.querySelector(".example-try")){const example=document.querySelector(".example-sheet");button("לנסות את הדוגמה",()=>{input="אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים. למדתי ChatGPT בקורס AI.";kind="example";discoveryBaseline=null;discoveryBaselineDraft="";runDiscovery(true)},example,"example-try secondary");}if(landing){discoveryBaseline=null;discoveryBaselineDraft="";atlasMotionPlayed=false;resetClarity();if(modelPilot()){intro.querySelector(".kicker").textContent="לבעלי ניסיון מקצועי ויכולות AI מעשיות";intro.querySelector("#hero-title").textContent="יודעים להשתמש ב-AI, אבל עדיין לא יודעים איך להרוויח מזה?";intro.querySelector(".lead").textContent="נזהה מה כבר הצלחתם לעשות עבור אחרים ואיך אפשר לבדוק את הערך הזה מול קונה. לא צריך ללמוד כלי נוסף כדי להתחיל.";if(!uxPilot()||!document.querySelector("footer.ux-footer"))document.querySelector("footer p").textContent="כלי ניסיוני. המסלול המקומי מעבד את התיאור בדפדפן. בפיילוט, אפשר לבקש ניתוח Claude בהסכמה מפורשת לאחר עריכת התיאור; אין הבטחת ביקוש או הכנסה."}if(uxPilot()){intro.querySelector(".kicker").textContent="לבעלי ניסיון מקצועי ויכולות AI מעשיות";intro.querySelector("#hero-title").textContent="מה אפשר להציע מתוך הניסיון שלכם?";intro.querySelector(".lead").textContent="גלו כיוון אפשרי להכנסה או בררו מה מבסס כיוון שכבר חשבתם עליו ומה עוד חסר.";intro.querySelector(".outcome-intro").textContent="בסיום תוכלו להבין:";const li=intro.querySelectorAll(".outcome-list li");["איזה כיוון אפשר לבחון","על מה הוא מבוסס","מה עדיין צריך לברר"].forEach((s,i)=>li[i].textContent=s);intro.querySelector(".entry-time").textContent="חינם, ללא הרשמה.";intro.querySelector("#route-existing .route-copy strong").textContent="יש לי כיוון";intro.querySelector("#route-existing .route-copy span").textContent="להבין על מה הוא נשען ומה עדיין חסר";intro.querySelector("#route-discover .route-copy strong").textContent="עדיין אין לי כיוון";intro.querySelector("#route-discover .route-copy span").textContent="לזהות מה אוכל להציע מתוך הניסיון";const routeBox=intro.querySelector(".entry-routes");routeBox.prepend(intro.querySelector("#route-existing"));document.title="מצפן | מה אפשר להציע מתוך הניסיון שלכם?";landingJourney();const example=intro.querySelector(".example-sheet");example.querySelector("h2").textContent="כך נראית תוצאה אפשרית";const exampleRows=example.querySelectorAll(".example-output div");[["כיוון לבדיקה","ערכת קליטה לנציגים חדשים"],["על מה הוא מבוסס","ניסיון בהפיכת תשובות של עובדים ותיקים למדריך שימושי"],["מה עדיין חסר","האם מנהלי צוותים זקוקים לערכה כזאת היום"]].forEach(([k,v],i)=>{exampleRows[i].querySelector("dt").textContent=k;exampleRows[i].querySelector("dd").textContent=v;});intro.querySelector(".outcome-intro").textContent="בסיום תוכלו להבין:";}}intro.hidden=!landing;p.hidden=landing;document.querySelector("#route-discover").onclick=()=>{if(uxPilot())uxRoute="discover";show(start)};document.querySelector("#route-existing").onclick=startExisting;bindEntryInspection();p.classList.remove("results");p.replaceChildren();button("לבחירת מסלול",returnToRoutes,p,"text-action back-route");el("p",uxPilot()?"מקרה אחד מהניסיון":"שלב 1 / מה למכור",p,"kicker");let lens=clarityLens("input");if(landing)resetClarity();let l=el("label",uxPilot()?"מתי בפעם האחרונה מישהו נעזר בניסיון שלכם?":modelPilot()?"מתי בפעם האחרונה מישהו נעזר בכם כדי לעשות משהו שהיה לו קשה לעשות בעצמו?":"מה עשיתם בפועל בעבודה או במסגרת אחרת?",p,"entry-label");l.htmlFor="input";let hint=el("p","היזכרו במשימה מסוימת: מה היה המצב, מה עשיתם בעצמכם ומה קרה אחר כך, אם ידוע. אפשר לתאר גם משימה שגרתית או ניסיון שקדם ללימודי AI. אפשר גם להדביק קטע מניסיון מקצועי או מקורות חיים בעברית או באנגלית, ללא שמות, פרטי קשר, מידע רפואי, פרטי לקוחות או מידע חסוי. אם למדתם כלי AI, ציינו אותו.",p,"small");hint.id="input-hint";if(uxPilot())hint.textContent="תארו מקרה אחד: מה עשיתם בעצמכם ומה השתנה, אם ידוע. ציינו שימוש ב-AI אם רלוונטי, וגם מה תרצו להשיג או מה אינכם רוצים לעשות. בלי שמות, פרטי קשר או מידע חסוי.";let t=el("textarea");t.id="input";t.setAttribute("aria-describedby","input-hint privacy-notice");t.maxLength=INPUT_LIMIT;t.value=input;t.placeholder="למשל: הדרכתי עובדים חדשים, הכנתי מדריכים וטיפלתי בפניות מורכבות. למדתי ChatGPT בקורס.";if(uxPilot())t.placeholder="למשל: הכנתי מדריך לעובדים חדשים כדי שיוכלו למצוא תשובות בלי לפנות לעובדים ותיקים.";if(discoveryBaseline===null){let pre=el("details",undefined,p,"entry-more");el("summary","מה כבר שקלתם להציע? (לא חובה)",pre);let lab=el("label","אילו שירותים אתם חושבים שאתם יכולים להציע כרגע? אפשר גם לציין שאין לכם כיוון.",pre);lab.htmlFor="discovery-before";let bt=el("textarea",undefined,pre);bt.id="discovery-before";bt.maxLength=500;bt.value=discoveryBaselineDraft;bt.oninput=()=>discoveryBaselineDraft=bt.value;el("p","בלי פרטים מזהים. תוכלו להשוות לעצמכם אחרי השימוש. התשובה אינה משמשת לבחירת הכיוונים.",pre,"small");}let r=el("div","",p,"entry-actions");let notice=el("p","חינם, בלי הרשמה. אין חובה למסור מידע. בגרסת הניסוי הזאת הכיוונים מחולצים לפי כללים בדפדפן, ללא שליחת התיאור למודל. התוצאה היא כיוון לבדיקה, ולא אימות ביקוש.",r,"small");notice.id="privacy-notice";if(modelPilot())notice.textContent="אין חובה למסור מידע. אפשר לנתח מקומית ללא שליחת התיאור למודל, או לבחור בניתוח Claude ולעבור על הטקסט לפני אישור. התוצאות הן השערות לבדיקה.";let b=button(modelPilot()?"לנתח מקומית, ללא שליחה":"לגלות כיוונים מהניסיון שלי",()=>runDiscovery(true),r,modelPilot()?"secondary":"primary");let modelButton=null;if(modelPilot()){modelButton=button(uxPilot()?"לנתח עם Claude":"לבדוק את הערך שכבר יצרתי בעזרת Claude",()=>runDiscovery(false),r,"primary");modelButton.disabled=kind!=="description"||input.trim().length<12;r.insertBefore(modelButton,b);}let privacyMore=el("details",undefined,r,"clarity-secondary");el("summary","פרטיות ומידע על התיאור",privacyMore);link("מדיניות פרטיות וזכויות עיון ותיקון","/privacy.html",privacyMore);el("p","עד 6,000 תווים. זיהוי הפרטים המזהים חלקי בלבד. בדקו שאין שמות, פרטי קשר, מידע רפואי, מידע על לקוחות או סודות עסקיים.",privacyMore,"small");const feedback=uxPilot()?inputFeedback(r,t,"input-feedback"):null;if(feedback)r.insertBefore(r.querySelector("#input-feedback"),modelButton||b);const update=()=>{const state=inputReadiness(input,INPUT_LIMIT);b.disabled=uxPilot()?!state.ready:input.trim().length<12;if(modelButton)modelButton.disabled=kind!=="description"||(uxPilot()?!state.ready:input.trim().length<12);if(feedback)feedback(state.message||(modelButton&&kind==="document"?"תיאור מקובץ מנותח מקומית בלבד.":""));};update();t.oninput=()=>{input=t.value;markInputReady(lens,input);if(kind==="example")kind="description";update();};let secondary=el("div","",p,"entry-secondary");button("לנסות עם דוגמה",()=>{input="אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים. למדתי ChatGPT בקורס AI.";kind="example";discoveryBaseline=null;discoveryBaselineDraft="";runDiscovery()},secondary,"text-action");button("לנסות דוגמת ניסיון מקצועי",()=>{input=RESUME_DEMO;kind="example";discoveryBaseline=null;discoveryBaselineDraft="";runDiscovery(true)},secondary,"text-action");button("קשה להיזכר? תארו מקרה אחד",()=>show(guidedCase),secondary,"text-action");let more=el("details",undefined,p,"entry-more");el("summary","קורות חיים או ניסיון נוסף (לא חובה, TXT)",more);let f=el("input",undefined,more,"upload");f.type="file";f.accept=".txt,text/plain";f.setAttribute("aria-label","טעינת קובץ טקסט");let status=el("p","אפשר להעלות קטע מקורות חיים כקובץ TXT ללא שמות, פרטי קשר או מידע חסוי. הקובץ מחליף את התיאור ונקרא רק בדפדפן.",more,"small");f.onchange=async()=>{let x=f.files[0];if(!x)return;if(x.size>96000){status.textContent="הקובץ גדול מדי. הדביקו קטע קצר יותר.";return}try{let text=await x.text();if(text.length>INPUT_LIMIT){status.textContent="הקובץ ארוך מדי. בחרו קטע עד 6,000 תווים.";return}input=text;kind="document";start()}catch{status.textContent="לא ניתן לקרוא את הקובץ."}};let back=el("details",undefined,p,"entry-more");el("summary","חזרה למסע ששמרתם (קובץ המשך)",back);let bf=el("input",undefined,back,"upload");bf.type="file";bf.accept=".json,application/json";bf.setAttribute("aria-label","טעינת קובץ המשך");let bs=el("p","הקובץ שהורדתם במסך הפעולה. הוא נקרא רק בדפדפן ולא נשלח.",back,"small");bs.setAttribute("role","status");bf.onchange=async()=>{let x=bf.files[0];if(!x)return;if(x.size>400000){bs.textContent="הקובץ גדול מדי לקובץ המשך.";return}try{const r=restoreJourney(await x.text());if(!r){bs.textContent="זה לא קובץ המשך של המצפן.";return}J=r;show(journey)}catch{bs.textContent="לא ניתן לקרוא את הקובץ."}};let other=el("details",undefined,p,"entry-more");el("summary","כלים נוספים לגילוי ניסיון",other);link("ProofMiner",LINKS.proof,other);el("p","כלי נפרד לארגון ראיות לניסיון מקצועי.",other,"small");researchBasis();if(uxPilot()&&!landing)renderJourneyShell()}
function results(keep=false,regular=false){captureDiscoveryBaseline();if(profilePilot()&&kind!=="example"&&contextMode(readProfile(input))!=="commercial"){renderInternalProfile(readProfile(input));return;}const own=ownWordsPilot()&&!regular&&!modelFor(input)?.items?.length?readOwnCase(input):null;if(own?.did){ownWordsScreen(own);return;}if(discoveryRoute(input)==='clarify'){if(own?.reason==="nothing"&&!spokenReview(input)){askScreen();return;}clarification();return;}intro.hidden=true;p.classList.add('results');p.replaceChildren();el('p',kind==='example'?'דוגמה להמחשה בלבד':modelFor(input)?'כיוונים שהציע המודל':'כיוונים לפי כללים מקומיים',p,uxPilot()?'kicker ux-provenance':'kicker');let heading=el('h2',modelPilot()?'איזה ערך אפשר להעביר מהניסיון שלכם?':'מה אפשר לבנות מהניסיון שלכם?');if(modelUnavailable)el('p',modelCancelled?'בחרתם להמשיך מקומית. הכיוונים מבוססים על כללים בדפדפן.':'Claude לא זמין כרגע. אלה כיוונים לפי כללים מקומיים בדפדפן.',p,'small');let valueShown=valueSection(input);if(profilePilot())renderStateAid(p,"discovery");if(fiveWins()&&kind==='example'&&valueShown){const tryOwn=el('div',undefined,p,'five-own');el('p','עכשיו אפשר לבדוק מה מסתתר בניסיון שלכם.',tryOwn);button('לנסות עם הניסיון שלי',()=>{input='';kind='description';discoveryBaseline=null;discoveryBaselineDraft='';resetClarity();show(start)},tryOwn,'secondary');}if(p.querySelector('.quiet-discovery')){heading.textContent=uxPilot()?'כיוון אפשרי מהניסיון שלכם':'מה אפשר לבנות מהניסיון שלכם?';if(uxPilot())heading.classList.add("ux-context-heading");p.dataset.designView='resume';}else clarityLens(valueShown?"results":"clarify",null,heading);if(!valueShown&&routing(hits,s,skip.length>0)!=='candidate')caseNudge();if(!valueShown){el('p','אפשר לבחור פעולה אחרת או לתאר מקרה אחד, בלי להסתמך על כיוון שלא התאים.');button('לבחור פעולה אחרת',()=>show(clarification),p,'primary');}if(!valueShown&&routing(hits,s,skip.length>0)==='candidate')caseNudge();const quiet=p.querySelector(".quiet-discovery");const before=new Set(p.children);renderFieldReport(p,"offer",{fieldStatus:""});optionalHelp();let r=el('div','',p,'row');button('לבחור פעולה אחרת שעשיתי',()=>show(clarification),r,'text-action');button('לחזור ולערוך את התיאור',()=>show(start),r,'text-action');related('results');if(quiet){const extras=[...p.children].filter(x=>!before.has(x));const footer=el('details',undefined,p,'quiet-evidence quiet-footer');el('summary','עזרה או חזרה לעריכה',footer);extras.forEach(x=>footer.append(x));}if(uxPilot())renderJourneyShell();}
function detail(){intro.hidden=true;p.classList.add('results');p.replaceChildren();let o=O[chosen];el('p','כיוון שבחרתם לבדוק',p,'kicker');el('h2',o[2]);let f=el('div','',p,'facts');fact('מה תציעו',o[5],f);fact('למי',o[3],f);el('p','הבעיה שאפשר לבדוק: '+o[4]);if(o[9]){el('p','הקשר לניסיון שלכם: '+o[9]);el('p','זו השערת העברה בין הקשרים. המקורות הם אותות שוק; התאמת הידע לענף ויכולת האספקה עדיין דורשות בדיקה.',p,'small');}let draft=el('section','',p,'next');el('p','טיוטה לבדיקה, לא הצעה סופית',draft,'kicker');el('h3','כך אפשר להסביר את השירות',draft);el('p',offerDraft(o),draft);marketEvidence(o,p);el('h3','לפני שבונים משהו');el('p','שאלה אחת שתעזור לבחור צעד שמתאים למצב שלכם:');let rr=el('div','',p,'row');let opts=['עדיין לא דיברתי עם לקוח על זה','אני מכיר אנשים שנתקלים בבעיה','כבר ביקשו ממני עזרה בנושא'];opts.forEach((t,i)=>{let b=button(t,()=>{answer=i;detail()},rr,'chip');b.setAttribute('aria-pressed',String(answer===i))});let action=planFor(o,answer,a.includes(o[1]));let n=el('section','',p,'next');el('h3','מה לעשות עכשיו',n);el('p',action,n);el('p','שאלה לשיחה: '+o[6],n);let msg='היי, אני בוחן/ת אפשרות לשפר תהליך בעזרת AI. אשמח לשמוע על מקרה אמיתי מהעבודה שלכם. '+o[6]+' אפשר לדבר עשר דקות?';el('div',msg,n,'quote');let d=el('details',undefined,p);el('summary','מה ידוע על הביקוש?',d);el('p','יש אותות כלליים לשימוש עסקי ב-AI, אבל עדיין לא בדקנו אם הקונה המסוים ירצה לשלם על ההצעה שלכם.',d);link('דוחות הסוכנות לעסקים קטנים ובינוניים בישראל','https://www.sba.org.il/hb/PolicyAndInformation/Researches/Pages/default.aspx',d);el('p','השאלה החשובה היא אם הבעיה קיימת אצל הקונה ובאיזו תדירות, לא כמה פופולרי AI באופן כללי.',d,'small');let g=el('div','',p,'section');el('label','איך הייתם מתארים במילים שלכם את מה שתרצו להציע? (לא חובה)',g);let t=el('textarea',undefined,g);t.value=goal;t.maxLength=1000;t.placeholder='אפשר להשאיר ריק. זו הבחירה שלכם.';t.oninput=()=>goal=t.value;let r=el('div','',p,'row');button('לשמור את הכיוון שלי',()=>{let out=[o[2],'טיוטה: '+offerDraft(o),'מה אפשר להציע: '+o[5],'למי: '+o[3],'הבעיה לבדיקה: '+o[4],'הצעד הבא: '+action,'שאלת בדיקה: '+o[6],'פתיחה לשיחה: '+msg,MARKET[o[0].replace(/^struct_/, '')]?.[1]||'',goal?'במילים שלי: '+goal:'','השערה לבדיקה. אין אימות ביקוש או יכולת אספקה.'].filter(Boolean).join('\n\n');let u=URL.createObjectURL(new Blob([out],{type:'text/plain;charset=utf-8'}));let a=document.createElement('a');a.href=u;a.download='הכיוון-העסקי-שלי.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),500)},r,'primary');button('לחזור לכיוונים האחרים',()=>show(results),r,'secondary');contactBlock('detail');related('detail')}if(uxPilot()){document.documentElement.dataset.uxPilot="1";if(new URLSearchParams(location.search).get("motion")==="1")document.documentElement.dataset.motionPilot="1";if(pageMotionPilot())document.documentElement.dataset.pageflow="1";}start(true);if(uxPilot())organizePilotFooter();if(new URLSearchParams(location.search).get("demo")==="resume"){input=RESUME_DEMO;kind="example";runDiscovery(true);}