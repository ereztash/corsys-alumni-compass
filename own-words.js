// Finds the thing a person says they did, inside their own text.
// Every span returned is an exact substring of that text, or null. Nothing is rewritten, scored or filled in,
// and nothing leaves the browser. When the text has no deed, or the deed is taken back, it says so and stops.

const set=s=>new Set(s.trim().split(/\s+/));
const map=s=>new Map(s.trim().split(/\s+/).map(x=>x.split(":")));
export const MAX_WORDS=22;
const SHORT_ACT=5;

// Words that end like a first-person verb and are not one.
const NOUNS=set("ביתי אמיתי איתי אשתי חברתי כיתתי קבוצתי משפחתי מחלקתי שנתי עונתי עבודתי דעתי עומתי יצירתי מערכתי ממשלתי תזונתי נקודתי שכבתי הדרגתי תרופתי עובדתי סביבתי בעייתי חווייתי תעשייתי תכליתי תדמיתי תקופתי תנועתי מידתי עדתי שיטתי נשמתי דירתי סבתי דודתי כלתי מכונתי תוכניתי חשיבתי ראייתי חקלאתי קהילתי תקשורתי מסורתי שגרתי ממלכתי אבטחתי תבניתי השוואתי אווירתי תודעתי תוצאתי יחידתי הנהלתי ביקורתי נישתי בחינתי מטרתי כוונתי תפיסתי תחושתי ידיעתי גישתי שפתי תלמידתי לקוחתי משמרתי מנהלתי עמיתתי שכנתי נכדתי גיסתי מסעדתי ומתי ממתי אגדתי אזרחתי בחירתי בקשתי גברתי גינתי דלקתי דוגמתי דרישתי הסבתי ועדתי זוגתי חופשתי חובתי חוקתי חגיגתי חרדתי חידתי יוזמתי כניסתי מגמתי מחברתי מחשבתי מטפלתי מיטתי מילתי מכירתי מלאכתי מלחמתי מסגרתי מעבדתי מפלגתי מרפאתי משימתי משמעתי משרתי סדנתי סיבתי עוצמתי פגישתי פעולתי צוותי רפואתי רשתי שיחתי שכונתי שליטתי שעתי תוספתי תורשתי תחבורתי תחזוקתי תחתי תמיכתי תעסוקתי תשתיתי בעזרתי לעזרתי");
// First-person verbs that are not something a person made, changed or gave.
const NOT_DOING=set("הייתי רציתי חשבתי למדתי סיימתי עבדתי ישבתי שמעתי קיבלתי ראיתי צפיתי ידעתי הבנתי הרגשתי נהניתי אהבתי קיוויתי קוויתי הגעתי עברתי הלכתי באתי חזרתי החלטתי קניתי רכשתי שילמתי השתתפתי חיפשתי ניסיתי שאלתי אמרתי דיברתי סיפרתי עניתי פניתי הצעתי ביקשתי גיליתי מצאתי חסכתי יכולתי הספקתי קראתי עזבתי פרשתי יצאתי ילדתי חליתי חיכיתי פחדתי גרתי גדלתי שכחתי זכרתי האמנתי זכיתי הפסדתי הרווחתי הסכמתי סירבתי פגשתי הכרתי הקשבתי השקעתי טסתי טיילתי שירתתי עסקתי שהיתי חוויתי חוותי חששתי סבלתי שנאתי העדפתי בחרתי הופעתי הפסקתי פספסתי איבדתי הבטחתי שקלתי חלמתי תהיתי צברתי הוכשרתי הוסמכתי קודמתי מוניתי פוטרתי שובצתי השתמשתי השתכנעתי שמחתי כעסתי בכיתי צחקתי ישנתי שתיתי אכלתי רצתי טעיתי קוויתי היססתי דאגתי לקחתי עמדתי טענתי קברתי פיטרתי התגרשתי התאלמנתי נפצעתי התמוטטתי הפלתי ירדתי עליתי נכנסתי קפצתי חתמתי תרמתי חגגתי עצרתי דחיתי ויתרתי יתרתי פרנסתי הזדקנתי נסעתי שרדתי קמתי");
// These count only with an action after them: "התחלתי לרשום".
const STARTERS=set("התחלתי הצלחתי המשכתי");
// A deed, but a thin one when little is said after it, or a role and not an act.
const THIN=set("עזרתי סייעתי תמכתי טיפלתי עשיתי נתתי");
const ROLE=set("ניהלתי הובלתי ריכזתי תפעלתי");
// A private care story, or a death in the family, is not turned into something to sell. The person is asked instead.
const CARE=set("טיפלתי סעדתי");
const FAMILY=/^[ושבלמכה]{0,2}(?:אמא|אבא|אמי|אבי|אחי|אחותי|אשתי|בעלי|בני|בתי|סבא|סבתא|סבי|סבתי|דודי|דודתי|הורי|הוריי|הורים|חמותי|חמי|נכדי|נכדתי|mother|father|mom|dad|brother|sister|wife|husband|parents)$/i;
const LOSS=/^[וש]?(?:נפטר(?:ה|ו)?|נהרג(?:ה|ו)?|נרצח(?:ה|ו)?|מתה?|מתו|died|passed)$/;
// "Almost", "as if", "I dreamt that": the verb that follows did not happen.
const UNREAL=set("אילו אילולא כאילו הלוואי חלמתי דמיינתי");
const PASSIVE_OK=set("התקנתי התאמתי נתתי נהגתי נעלתי נטעתי");
// Verbs whose first letter is the root letter ש, so it is not "that I".
const SH_ROOT=set("שיניתי שלחתי שמתי שכנעתי שיכנעתי שיפרתי שיפצתי שרטטתי שירטטתי שידרגתי שדרגתי שמרתי שילבתי שאלתי שחזרתי שיחזרתי שכפלתי שיכפלתי שיתפתי שיווקתי שירתתי שמעתי שתלתי שילמתי שיבצתי שקלתי שברתי שרתי שטפתי שזרתי שיקפתי שרדתי שהיתי שכחתי שכרתי שיחקתי שוחחתי שיחררתי שחררתי שינעתי שמחתי שתיתי שנאתי שיקמתי שיננתי");
// Infinitives the spelling rules below do not reach.
const INFINITIVE=map("בניתי:לבנות בנתי:לבנות עשיתי:לעשות הכנתי:להכין הקמתי:להקים התקנתי:להתקין התאמתי:להתאים הפקתי:להפיק הובלתי:להוביל הצגתי:להציג הגשתי:להגיש השקתי:להשיק הבאתי:להביא הפכתי:להפוך הנחיתי:להנחות הרציתי:להרצות השוויתי:להשוות השוותי:להשוות ליוויתי:ללוות ליוותי:ללוות הוספתי:להוסיף הורדתי:להוריד הצלתי:להציל הסרתי:להסיר העליתי:להעלות הראיתי:להראות יצרתי:ליצור ייעצתי:לייעץ יעצתי:לייעץ ייצרתי:לייצר ייבאתי:לייבא תכננתי:לתכנן תכנתתי:לתכנת תרגמתי:לתרגם תפעלתי:לתפעל תחזקתי:לתחזק תמללתי:לתמלל שדרגתי:לשדרג פרסמתי:לפרסם ארגנתי:לארגן אירגנתי:לארגן איירתי:לאייר תיאמתי:לתאם גישרתי:לגשר נתתי:לתת שמתי:לשים ציירתי:לצייר צילמתי:לצלם קידדתי:לקודד קצצתי:לקצץ שכנעתי:לשכנע סייעתי:לסייע גייסתי:לגייס כיוונתי:לכוון כיילתי:לכייל מיינתי:למיין ניגנתי:לנגן ראיינתי:לראיין טיילתי:לטייל שוחחתי:לשוחח סרקתי:לסרוק שמרתי:לשמור עודדתי:לעודד חוללתי:לחולל יזמתי:ליזום דובבתי:לדובב קריינתי:לקריין אפיינתי:לאפיין איפיינתי:לאפיין וידאתי:לוודא ווידאתי:לוודא ויסתתי:לווסת וויסתתי:לווסת הכוונתי:להכווין אינדקסתי:לאנדקס כיולתי:לכייל הקצתי:להקצות הקלתי:להקל הגנתי:להגן הסבתי:להסב סדרתי:לסדר גבשתי:לגבש עצבתי:לעצב תקנתי:לתקן בצעתי:לבצע תאמתי:לתאם תעדתי:לתעד שפרתי:לשפר שלבתי:לשלב שתפתי:לשתף צלמתי:לצלם בשלתי:לבשל טפלתי:לטפל קדמתי:לקדם ספקתי:לספק רכזתי:לרכז בקרתי:לבקר אמנתי:לאמן מקדתי:למקד ישמתי:ליישם יעלתי:לייעל יצגתי:לייצג יסדתי:לייסד יבאתי:לייבא");
// Verbs whose first letter is the root letter ה: "הרסתי" is "להרוס", where "הרצתי" is "להריץ".
const H_ROOT=set("הרס הרג הדפ הלכ הפכ הדר הגר");
// What "we did" looks like, only for verbs that are clearly deeds.
const WE=map("בנינו:לבנות כתבנו:לכתוב יצרנו:ליצור עיצבנו:לעצב פיתחנו:לפתח הקמנו:להקים סידרנו:לסדר שינינו:לשנות שיפרנו:לשפר לימדנו:ללמד הדרכנו:להדריך הסברנו:להסביר העברנו:להעביר ניסחנו:לנסח תרגמנו:לתרגם ערכנו:לערוך צילמנו:לצלם הפקנו:להפיק ניהלנו:לנהל ריכזנו:לרכז תיאמנו:לתאם בדקנו:לבדוק השווינו:להשוות מיפינו:למפות אספנו:לאסוף סיכמנו:לסכם רשמנו:לרשום הגדרנו:להגדיר הטמענו:להטמיע חיברנו:לחבר הפעלנו:להפעיל שיפצנו:לשפץ החלפנו:להחליף חילקנו:לחלק איחדנו:לאחד פרסמנו:לפרסם הכשרנו:להכשיר הוספנו:להוסיף קיצרנו:לקצר צמצמנו:לצמצם פתחנו:לפתוח השקנו:להשיק עשינו:לעשות");
// What a person does now. The second list is also a job title, so it needs an object with "את".
const NOW=map("עוזר:לעזור עוזרת:לעזור מכין:להכין מכינה:להכין מתקן:לתקן מתקנת:לתקן מלמד:ללמד מלמדת:ללמד בונה:לבנות כותב:לכתוב כותבת:לכתוב מסדר:לסדר מסדרת:לסדר מארגן:לארגן מארגנת:לארגן מסביר:להסביר מסבירה:להסביר שולח:לשלוח שולחת:לשלוח מעדכן:לעדכן מעדכנת:לעדכן משווה:להשוות מראה:להראות מקריא:להקריא מקריאה:להקריא מבשל:לבשל מבשלת:לבשל אופה:לאפות תופר:לתפור תופרת:לתפור מצלם:לצלם מצלמת:לצלם מקליט:להקליט מקליטה:להקליט מעביר:להעביר מעבירה:להעביר מתאם:לתאם מתאמת:לתאם בודק:לבדוק בודקת:לבדוק מזמין:להזמין מזמינה:להזמין מתחזק:לתחזק מתחזקת:לתחזק מתקין:להתקין מתקינה:להתקין אוסף:לאסוף אוספת:לאסוף ממיין:למיין ממיינת:למיין מסכם:לסכם מסכמת:לסכם מנסח:לנסח מנסחת:לנסח מגדל:לגדל מגדלת:לגדל מחליף:להחליף מחליפה:להחליף מוביל:להוביל מובילה:להוביל מפעיל:להפעיל מפעילה:להפעיל מייעץ:לייעץ מייעצת:לייעץ מלווה:ללוות מקליד:להקליד מקלידה:להקליד מנקה:לנקות מצייר:לצייר מציירת:לצייר מפרסם:לפרסם מפרסמת:לפרסם מסיע:להסיע מסיעה:להסיע משפץ:לשפץ משפצת:לשפץ מרכיב:להרכיב מרכיבה:להרכיב מסייע:לסייע מסייעת:לסייע יוצר:ליצור יוצרת:ליצור רושם:לרשום רושמת:לרשום עושה:לעשות מגהץ:לגהץ מגהצת:לגהץ סורג:לסרוג סורגת:לסרוג רוקמת:לרקום צובע:לצבוע צובעת:לצבוע מאפר:לאפר מאפרת:לאפר מתמלל:לתמלל מתמללת:לתמלל מחבר:לחבר מחברת:לחבר מחלק:לחלק מחלקת:לחלק משחזר:לשחזר משחזרת:לשחזר מפעילה:להפעיל מגיה:להגיה עונה:לענות מטפח:לטפח מטפחת:לטפח גוזם:לגזום שוזר:לשזור שוזרת:לשזור מקשר:לקשר מקשרת:לקשר מתעד:לתעד מתעדת:לתעד");
const JOB=map("מנהל:לנהל מנהלת:לנהל מפתח:לפתח מפתחת:לפתח מעצב:לעצב מעצבת:לעצב מתרגם:לתרגם מתרגמת:לתרגם עורך:לערוך עורכת:לערוך מדריך:להדריך מדריכה:להדריך מרכז:לרכז מרכזת:לרכז מגייס:לגייס מגייסת:לגייס מאמן:לאמן מאמנת:לאמן מטפל:לטפל מטפלת:לטפל מפיק:להפיק מפיקה:להפיק מתכנן:לתכנן מתכננת:לתכנן מתפעל:לתפעל מתפעלת:לתפעל");
// Also a noun (a notebook, a department, a season), so it counts only after "אני".
const ALSO_NOUN=set("מחברת מכינה מחלקת מגדל עונה");
const BETWEEN=set("גם פשוט בעיקר כרגע עדיין בדרך כלל כל יום שבוע בוקר ערב זה זו זאת מי היחיד היחידה תמיד לפעמים היום כבר רק עכשיו");
const ENGLISH=map("made:make built:build wrote:write taught:teach led:lead ran:run set:set drew:draw created:create designed:design organized:organize organised:organise helped:help trained:train automated:automate translated:translate edited:edit fixed:fix launched:launch managed:manage planned:plan prepared:prepare developed:develop improved:improve reduced:reduce opened:open mapped:map recorded:record documented:document coached:coach sewed:sew painted:paint repaired:repair replaced:replace simplified:simplify collected:collect compared:compare");
const ENGLISH_NOW=set([...ENGLISH.values()].filter(w=>!/^(?:run|set|open|launch|improve|reduce|compare)$/.test(w)).join(" "));
const OFTEN=/^(?:also|usually|often|still|now|mostly|always|currently|regularly|mainly|sometimes)$/;
const ENGLISH_NOT=set("worked learned learnt wanted finished studied attended tried used needed liked loved enjoyed moved joined graduated completed watched asked talked applied lived started decided received watched hoped planned-to listened called");
const COURSE=/^[הבל]?(?:קורס(?:ים)?|תואר|הסבה|צבא|שירות|התמחות|הכשרה|לימודים|סטאז'?|דוקטורט|מילואים|השתלמות|בגרות|מכינה|טיול|קניות|ספורט|כושר|דיאטה|הפסקה|טעות|טעויות|סדנה|סדנת|וובינר)$/;
// The same verb is a deed or a step in one's own life, by the words after it: "סגרתי פערים במלאי", "סגרתי את העסק".
const WORK="ה?(?:קריירה|מקצוע|כיוון|תחום|עבודה|עבודות|דירה|דעה|תפקיד|מקום(?: עבודה)?)";
const STUDY="ה?(?:תואר|קורס(?:ים)?|לימודים|הסבה|בגרות|בגרויות|תיכון|צבא|שירות|התמחות|הכשרה|דוקטורט|סטאז'?|שעות)";
const HOME="ה?(?:דירה|בית|רכב|אוטו|מכונית)";
const LIFE=new Map(Object.entries({
 "שיניתי החלפתי":WORK,
 "גידלתי":"(?:ילדים|ילד|ילדה|בנים|בנות|משפחה|שלושה|ארבעה|שני|שתי)",
 "הקמתי":"(?:עסק|משפחה|בית)",
 "פתחתי":"ה?(?:עסק|חברה|עוסק|תיק(?: במס| עוסק| עצמאי|$)|חשבון(?: בנק| במס|$))",
 "סגרתי":"ה?(?:עסק|חנות|סטודיו|קליניקה|חברה|עוסק|תיק|חשבון|דלת|שנה)",
 "השלמתי גמרתי":STUDY,
 "עשיתי":"שינוי(?: קריירה| כיוון| בחיים|$)",
 "שכרתי השכרתי מכרתי":HOME,
 "שלחתי הגשתי הפצתי":"(?:הרבה |המון |מלא |עשרות |מאות )?(?:קורות|קו[\"״]?ח|מועמדות|מועמדויות)",
 "מילאתי":"(?:טופס|שאלון)$",
 "קבעתי":"תור$",
 "צמצמתי הקטנתי הגדלתי קיצצתי":"(?:ב?ה?משרה|היקף ה?משרה|היקף$)",
 "החזרתי":"(?:חובות|חוב|הלוואה|הלוואות|כסף)",
 "הוצאתי":"(?:הרבה |המון )?(?:כסף|רישיון|דרכון)",
 "הפקדתי מימשתי משכתי":"(?:לקרן|קרן|לפנסיה|פנסיה|פיצויים|כסף)",
 "חקרתי":"ה?נושא$"
}).flatMap(([verbs,rest])=>verbs.split(" ").map(v=>[v,new RegExp("^(?:את )?"+rest+"(?: |$)")])));
const PRONOUN=set("את זה זאת אותו אותה אותם אותן כזה כזאת גם פעם");
const BACK=/^ו?(?:אותו|אותה|אותם|אותן|בו|בה|בהם|בהן|לפיו|לפיה|ממנו|ממנה|איתו|איתה|עליו|עליה|בעזרתו|בעזרתה)$/;
const AFTER=/^(?:אחריו|אחריה|אחריהם|אחריהן)$/;
const FILLER=set("כבר איזה פעם בערך גם ממש פשוט");
const NEGATION=set("לא ולא שלא טרם מעולם בלי");
const OPENERS=set("מאז עכשיו בסוף כך ככה לכן היום אז פתאום זה זהו הם הן הוא היא כולם כולן אנשים כבר אף אני חסכתי חסכנו הפסקתי הפסקנו הרווחתי הרווחנו קיבלנו רוצה מחפש מחפשת מקווה אשמח מתלבט מתלבטת מעוניין מעוניינת חולם חולמת צריך צריכה מנסה");
const RESULT=/^[וש]{0,2}(?:מאז|ירד(?:ה|ו)?|עלתה|עלו|התקצר(?:ה|ו)?|קטנו|גדלו|נגמר(?:ה|ו)?|הפסיק(?:ה|ו)?|הפסק(?:נו|תי)|חסכ(?:ה|ו|תי|נו)|חסך|פחות|יותר|לבד|הוכפל(?:ה|ו)?|השתפר(?:ה|ו)?|נעלמ(?:ה|ו)|נעלם|נפתר(?:ה|ו)?|הצליח(?:ה|ו)?|ביקש(?:ה|ו)?|[\p{L}-]*\d+%)$/u;
// What somebody else did next. After "ו" it opens a new part of the sentence: "ו-זמן ההמתנה ירד".
const NEXT=/^(?:ירד(?:ה|ו)?|עלה|עלתה|עלו|העל(?:ה|תה|ו)|התקצר(?:ה|ו)?|נגמר(?:ה|ו)?|הפסיק(?:ה|ו)?|התחיל(?:ה|ו)|הצליח(?:ה|ו)?|קיבל(?:ה|ו|נו)|אמר(?:ה|ו)|ביקש(?:ה|ו)?|משתמש(?:ת|ים|ות)|השתמש(?:ה|ו)|הוכפל(?:ה|ו)?|השתפר(?:ה|ו)?|נעלמ(?:ה|ו)|נעלם|נפתר(?:ה|ו)?|מצא(?:ה|ו)|חסכ(?:ה|ו)|חזר(?:ה|ו)|עבר(?:ה|ו)|סיימ(?:ה|ו)|הזמינ(?:ה|ו)|מזמינ(?:ים|ות|ה)|מדווח(?:ת|ים|ות)|קנ(?:תה|ו)|שילמ(?:ה|ו)|uses|use|dropped|stopped|started|saved|got)$/;
const WISH=/^[וש]?(?:רוצה|מחפשת?|מקווה|אשמח|חולם|חולמת|מתלבטת?|אולי)$/;
const TIME=/^(?:שנה|שעה|יום|חודש|שבוע|דקה)$/;

const plain=w=>w.replace(/["'׳״’]/g,"");
const END=new Map([["כ","ך"],["מ","ם"],["נ","ן"],["פ","ף"],["צ","ץ"]]);
const closed=w=>w.slice(0,-1)+(END.get(w.at(-1))||w.at(-1));

// The usual spelling patterns of the past tense, turned into "to do". Returns "" when no pattern fits.
export function infinitive(verb){
 const w=plain(verb);
 if(INFINITIVE.has(w))return INFINITIVE.get(w);
 const b=w.replace(/תי$/,"");
 if(b===w)return "";
 let m;
 if(/^[א-ת]?יי[א-ת]{1,2}$/.test(b))return "ל"+closed(b);
 m=b.match(/^ה([^יו][א-ת])י$/);if(m)return "לה"+m[1]+"ות";
 m=b.match(/^ה([^יו])([^יו])$/);if(m&&!H_ROOT.has(b))return "לה"+m[1]+"י"+closed(m[2]);
 m=b.match(/^([א-ת])י([א-ת])י$/);if(m)return "ל"+m[1]+m[2]+"ות";
 m=b.match(/^([א-ת])([א-ת])י$/);if(m)return "ל"+m[1]+m[2]+"ות";
 m=b.match(/^([א-ת])י([א-ת]{2,3})$/);if(m)return "ל"+closed(m[1]+m[2]);
 m=b.match(/^ה([א-ת]{2})([א-ת])$/);if(m)return "לה"+m[1]+"י"+closed(m[2]);
 m=b.match(/^([^יוהנ][^יו]{3,4})$/);if(m)return "ל"+closed(m[1]);
 m=b.match(/^([^יו])([^יו])([א-ת])$/);if(m)return "ל"+m[1]+m[2]+"ו"+closed(m[3]);
 return "";
}

// The same noun with up to three joined letters: "השנתי", "ובכיתתי".
function isNoun(word){
 for(let k=0;k<=3;k++){if(NOUNS.has(word.slice(k)))return true;if(!/[ושהבלמכ]/.test(word[k]||""))return false;}
 return false;
}
// "עוצמתי" and "בשתי" end like a verb and fit no verb's spelling. What fits none is not taken for one.
const looksLikeVerb=w=>NOT_DOING.has(w)||STARTERS.has(w)||/^(?:הת|הו|נ)/.test(w)||!!infinitive(w);
// A first-person past verb, with the letters joined before it. Null when the word is something else.
function pastVerb(word){
 let w=plain(word),lead=0,inner=false,cut=0;
 if(!/תי$/.test(w))return null;
 if(w[0]==="ו"&&w.length>4&&!INFINITIVE.has(w)&&!NOT_DOING.has(w)){w=w.slice(1);lead=1;}
 if(/^כש/.test(w)){w=w.slice(2);inner=true;cut=2;}
 else if(w[0]==="ש"&&!SH_ROOT.has(w)){w=w.slice(1);inner=true;cut=1;}
 if(!/^[א-ת]{2,}תי$/.test(w)||/(?:^|[^ו])ותי$/.test(w))return null;
 // "בהדרכתי", "להבנתי": a joined letter before ה makes it a noun.
 if(isNoun(plain(word))||!looksLikeVerb(w)||/^[בלמכ]ה[א-ת]{2,}תי$/.test(w))return null;
 return {verb:w,lead,inner,cut};
}
function isDeed(verb){
 if(NOT_DOING.has(verb)||!infinitive(verb))return false;
 if(/^הת/.test(verb)&&!PASSIVE_OK.has(verb))return false;
 return !(/^נ[^י]/.test(verb)&&!PASSIVE_OK.has(verb));
}

function sentences(text){
 const out=[],stop=/[.!?…]+(?=\s|$)|\n+|;/g;let from=0,m;
 while((m=stop.exec(text))){out.push([from,m.index]);from=m.index+m[0].length;}
 out.push([from,text.length]);
 return out.filter(([a,b])=>/\p{L}/u.test(text.slice(a,b)));
}
function tokens(text,from,to){
 const out=[];
 for(const m of text.slice(from,to).matchAll(/[\p{L}\p{N}"'׳״’%₪-]+/gu)){
  let w=m[0],i=from+m.index;
  const head=w.match(/^["'׳״’-]+/);if(head){i+=head[0].length;w=w.slice(head[0].length);}
  const tail=w.match(/["״’-]+$/);if(tail)w=w.slice(0,-tail[0].length);
  if(/[\p{L}\p{N}]/u.test(w))out.push({w,i,j:i+w.length});
 }
 return out;
}
function clauses(text){
 const out=[];
 sentences(text).forEach(([from,to],s)=>{
  const list=tokens(text,from,to);let cur=null;
  list.forEach((t,k)=>{
   const gap=k?text.slice(list[k-1].j,t.i+1):"",next=list[k+1]?.w||"";
   const near=list.slice(k+1,k+5),cut=near.findIndex((x,n)=>/[,:()–—]/.test(text.slice(n?near[n-1].j:t.j,x.i))||pastVerb(x.w)||/^[שוכ]/.test(x.w));
   const others=/^ו[א-ת]{2}/.test(t.w)&&!pastVerb(t.w)&&!NOW.has(t.w.slice(1))&&(cut<0?near:near.slice(0,cut)).some(x=>NEXT.test(x.w));
   const opens=t.w==="מאז"||(/^ו/.test(t.w)&&OPENERS.has(t.w.slice(1)))||others;
   const drop=/^(?:אבל|אך|but)$/i.test(t.w)||(/^(?:and|so)$/i.test(t.w)&&/^(?:now|since|then|they|it|he|she|we|I|people|everyone|the|my|our|his|her|their|most|nobody)$/i.test(next));
   if(!cur||/,(?!\d)|:(?!\d)|[()–—]|\s-\s/.test(gap)||opens||drop){cur={s,list:[]};out.push(cur);}
   if(drop&&/^(?:אבל|אך|but)$/i.test(t.w)||k&&!cur.list.length&&t.w==="רק"&&/^ש/.test(next))cur.but=t.i;
   if(!drop)cur.list.push(t);
  });
 });
 return out.filter(c=>c.list.length);
}

// Handed in for a course is not work for anybody: "הגשתי את כל התרגילים".
const HANDED_IN=set("הגשתי עשיתי פתרתי השלמתי ביצעתי עברתי");
const COURSEWORK=/(?:^|\s)ה?(?:תרגיל|תרגילים|מטלה|מטלות|מטלת|שיעורי\s+ה?בית|עבודת\s+ה?(?:גמר|סיום)|פרויקט\s+ה?(?:גמר|סיום)|מבחן|מבחנים|בחינה|בחינות)(?=\s|$)/;
const SAYS=/^[וש]?(?:אומר(?:ים|ות|ת)?|אמר(?:ו|ה)?|מספר(?:ים|ות|ת)|סיפר(?:ו|ה)?|כותב(?:ים|ות|ת)|כתב(?:ו|ה)|מדווח(?:ים|ות|ת)|דיווח(?:ו|ה))$/;
const PRAISE=/^(?:טוב|טובה|יפה|מעולה|מצוין|מצוינת|ברור|נהדר|הכי)$/;

// Words somebody else said or wrote: after "כתב לי:" to the end of that sentence, or inside quotation marks.
function reported(text){
 const out=[];
 for(const m of text.matchAll(/(?:^|[\s,.])(?:כתב|כתבה|כתבו|אמר|אמרה|אמרו|סיפר|סיפרה|ענה|ענתה|שלח|שלחה|הסביר|הסבירה|said|wrote|told)(?:\s+[\p{L}]+){0,2}\s*:\s*/gu)){
  const from=m.index+m[0].length,rest=text.slice(from),end=rest.search(/[.!?](?=\s|$)|\n/);
  out.push([from,end<0?text.length:from+end]);
 }
 for(const m of text.matchAll(/(?:^|[\s(:,])["“”„«]([^"“”„«»]{6,}?)["“”»](?=$|[\s.,!?;:)])/g))out.push([m.index,m.index+m[0].length]);
 return out;
}

function negated(list,k){
 const a=list[k-1]?.w,b=list[k-2]?.w;
 if(a==="רק"&&b==="לא")return false;
 return NEGATION.has(a)||NEGATION.has(b);
}
// Every place in one clause where the person says they did or do something.
const DAYPART=/^(?:ב?(?:ערב|ערבים|בוקר|בקרים|לילות|צהריים|סופי|סופ["״]שים|שבוע|שבועות|שישי|שבת|חופשים|זמן|פנוי|מקביל|הפנוי)|לפעמים|גם|היום|עכשיו|ב?אחר|הצהריים)$/;
function deeds(c){
 const out=[],list=c.list;
 list.forEach((t,k)=>{
  const v=pastVerb(t.w),next=list[k+1]?.w||"";
  if(v){
   if(negated(list,k))return;
   if(STARTERS.has(v.verb)){if(/^ל[א-ת]{3,}/.test(next))out.push({k,kind:"past",verb:v.verb,lead:v.lead,inner:v.inner,starter:true});return;}
   if(!isDeed(v.verb)||(v.verb==="שמתי"&&next==="לב"))return;
   const after=list.slice(k+1,k+5).map(x=>plain(x.w)).join(" ");
   if(LIFE.get(v.verb)?.test(after)||/^את עצמ/.test(after))return;
   if(HANDED_IN.has(v.verb)&&COURSEWORK.test(after)&&!/(?:^|\s)(?:עם|ל(?!קורס|תואר|לימודים|מבחן|בחינה|תעודה|סיום)[א-ת]{3,})(?=\s|$)/.test(after))return;
   if(v.verb==="עשיתי"&&list.slice(k+1,k+4).some(x=>COURSE.test(x.w)||/^ה?עבודה$/.test(x.w)))return;
   // "הדוח שבניתי": the thing made stands before the verb, so the words start there.
   const made=v.inner&&v.cut===1&&!v.lead&&/^[ובלמכ]?ה[א-ת]{2,}$/.test(list[k-1]?.w||"");
   out.push({k,kind:"past",verb:v.verb,lead:v.lead+(made?0:v.cut),inner:v.inner,...(made&&{from:k-1,made})});return;
  }
  const w=plain(t.w),joined=/^ו/.test(w)&&WE.has(w.slice(1));
  if(WE.has(w)||joined){if(!negated(list,k))out.push({k,kind:"group",verb:joined?w.slice(1):w,lead:joined?1:0});return;}
  const that=/^ש/.test(w)&&(NOW.has(w.slice(1))||JOB.has(w.slice(1))),and=/^ו/.test(w)&&(NOW.has(w.slice(1))||JOB.has(w.slice(1)))&&(c.me||list.slice(0,k).some(x=>/^ו?אני$/.test(x.w))),now=that||and?w.slice(1):w;
  if(NOW.has(now)||JOB.has(now)){
   let a=k-1;while(a>=0&&k-a<=3&&BETWEEN.has(list[a].w))a--;
   const that1=a>=0&&list[a].w==="שאני";
   if(that1&&(list.slice(Math.max(0,a-4),a).some(x=>SAYS.test(x.w)||/^(?:חושבים|חושבות|חשבו|יודעים|רוצים|ביקשו|רצו)$/.test(x.w))||PRAISE.test(next)))return;
   // "התחביב שאני עושה", "משהו שאני עושה": the thing is named before the verb, so what follows the verb is something else.
   if(that1&&a>0&&/^ה?[א-ת]{3,}$/.test(list[a-1].w)&&!/^[ו]?(?:זה|הוא|היא|זאת|הם|הן|כך|ככה|כיוון|בגלל|למרות|אחרי|לפני|מאז)$/.test(list[a-1].w))return;
   const me=a>=0&&/^[וש]?אני$/.test(list[a].w),first=k===0&&!that&&!ALSO_NOUN.has(now);
   // "אני עובדת בספרייה ובערבים מלמדת אנגלית": the same speaker goes on, with a time between the "and" and the verb.
   let b=k-1;while(b>=0&&DAYPART.test(list[b].w))b--;
   const when=!me&&!and&&!that&&b>=0&&/^ו/.test(list[b].w)&&DAYPART.test(list[b].w.slice(1))&&(c.me||list.slice(0,b).some(x=>/^ו?אני$/.test(x.w)));
   if(!me&&!and&&!when&&!(first&&(c.opening||c.me)))return;
   if(now==="עושה"&&list.slice(k+1,k+4).some(x=>COURSE.test(x.w)||/^(?:ה?עבודה|זה|זאת|חיים|כיף)$/.test(x.w)))return;
   if(/^מכינה?$/.test(now)&&/^ארוח(?:ת|ות)$/.test(next)&&!list.slice(k+1).some(x=>/^ל[א-ת]{3,}$/.test(x.w)))return;
   // "אני עושה כמה דברים במקביל" opens a list and names nothing.
   if(now==="עושה"&&list.slice(k+1,k+4).some((x,n,r)=>/^(?:דברים|הכול|הכל)$/.test(x.w)&&(x.w!=="דברים"||/^(?:כמה|הרבה|המון|מלא|מיני)$/.test(r[n-1]?.w||""))))return;
   // "אני מנהלת חנות" and "אני מעצבת פנים" are titles. "אני מעצבת הזמנות לחתונות" names what is made, and so does anything with "את".
   if(JOB.has(now)&&!list.slice(k+1,k+5).some(x=>x.w==="את")&&!(!/^(?:מנהלת?|מרכזת?)$/.test(now)&&/^[א-ת]{2,}(?:ים|ות)$/.test(next)&&!/^(?:פנים|גנים|נופים|מוצרים|חינוכית|להיות|כבר)$/.test(next)&&!/^[בכלמ]ה/.test(next)))return;
   out.push({k,kind:"now",verb:now,lead:and?1:0,from:me&&!that1?a:k,inner:that});
  }
 });
 return out;
}
function englishDeed(c){
 for(let k=0;k<c.list.length-1;k++){
  if(c.list[k].w!=="I"&&!/^I['’]ve$/.test(c.list[k].w))continue;
  for(let n=k+1;n<Math.min(k+4,c.list.length);n++){
   const w=c.list[n].w.toLowerCase();
   if(/^(?:never|not|didn't|don't|haven't)$/.test(w))break;
   if(ENGLISH.has(w)||(/^[a-z]{3,}ed$/.test(w)&&!ENGLISH_NOT.has(w)))return {k:n,kind:"past",verb:w,lead:0,from:k,english:true};
   if(ENGLISH_NOW.has(w)&&c.list.slice(k+1,n).every(x=>OFTEN.test(x.w.toLowerCase()))&&c.list[n+1])return {k:n,kind:"now",verb:w,lead:0,from:k,english:true};
  }
 }
 return null;
}

const HANGING=/^(?:כי|בגלל|מפני|משום|כדי|ואז|אז|או|ואחר|because)$/;
function span(text,all,ci,d){
 const c=all[ci],list=c.list;let start=d.from??d.k,end=d.k;
 for(let n=d.k+1;n<list.length&&n-d.k<MAX_WORDS;n++){
  const v=pastVerb(list[n].w);
  if(v&&!v.inner)break;
  if(/^ו/.test(list[n].w)&&(WE.has(plain(list[n].w).slice(1))||d.kind==="now"&&NOW.has(plain(list[n].w).slice(1))))break;
  end=n;
 }
 while(end>d.k+1&&HANGING.test(list[end].w))end--;
 let last=list[end],count=end-d.k,next=ci+1;
 while(count<2&&end===list.length-1&&all[next]&&all[next].s===c.s&&all[next].but===undefined&&!/^ו/.test(all[next].list[0].w)&&!deeds(all[next]).length){
  const more=all[next].list.slice(0,MAX_WORDS-count-1);last=more.at(-1);count+=more.length;next++;
 }
 const objectFirst=d.k>0&&/^ו?את$/.test(list[0].w);
 const rest=list.slice(d.k+1,end+1);
 if(rest.length&&rest.every(t=>AFTER.test(t.w)))return null;
 const onlyPronoun=rest.length>0&&rest.every(t=>PRONOUN.has(t.w));
 if(!rest.length&&count<1&&!objectFirst)return null;
 if(objectFirst||onlyPronoun)start=Math.max(0,d.k-(MAX_WORDS-count-1));
 const head=list[start],skip=start===d.k?d.lead||0:/^ו(?:את|אני)$/.test(head.w)?1:0;
 return {from:head.i+skip,to:last.j,count,objectFirst,onlyPronoun,nextClause:Math.max(next,ci+1),rest};
}

// People also write how they are now: "עכשיו קצת שקט", "מאז אני מובטלת", "היום אני גר לבד". That is their own situation, and never what their work brought about.
const MY_DAYS=new RegExp("^ו?(?:(?:עכשיו|היום|כרגע|מאז|כיום|בינתיים|לאחרונה|בסוף)\\s+)?(?:(?:אני|אצלי|לי|זה|די|קצת|ממש|מאוד|יותר|שוב|כבר|עדיין|הרבה)\\s+)*(?:שקטה?|רגועה?|פנויה?|בבית|לבד|עצמאית?|שכירה?|(?:אין|יש|פחות|מעט|קצת|בלי)(?:\\s+לי)?\\s+(?:זמן|עבודה|לקוחות|אירועים|פרויקטים|הזמנות|הכנסה|הכנסות|כסף))(?:\\s+(?:אצלי|לי|כרגע|לאחרונה|עכשיו|בעסק|בתחום|יותר|מאוד))*$");
const MY_STATUS=/(?:^|\s)(?:[ושב]{0,2}(?:פנסיה|פנסיונרית?|גמלאית?|מובטלת?|אבטלה|חל["״']?ד|חופשת לידה)|בין עבודות|ו?ש?(?:פוטרתי|התפטרתי|פרשתי|עזבתי)|עברתי דירה|(?:מחפשת?|חיפשתי|מצאתי) (?:עבודה|כיוון)|אני (?:כבר )?(?:לא עובדת?$|בבית|(?:עובדת?|גרה?|לומדת?) (?:ב[א-ת]+|לבד|מהבית|תואר|לתואר)))(?=\s|$)/;
// Somebody besides the writer, or a word that points back at what was made.
const ABOUT_IT=/^ו?(?:כולם|כולן|הם|הן|הוא|היא|אנשים|דרכו|דרכה|בזכותו|בזכותה)$/;
const ownDays=(c,same)=>{const text=c.list.map(t=>t.w).join(" ");return MY_STATUS.test(text)||MY_DAYS.test(text)&&(!same||/(?:^|\s)(?:אני|אצלי|לי)(?=\s|$)/.test(text));};

const IS_NOW=/^(?:מתחיל|נגמר|עובד|רץ|חוזר|מגיע|נשאר|יוצא|מוצא|יודע|מבין|מזמינ|קונ|ממשיכ|אוהב|מרוצ|שמח|פתוח|מסודר|מוכן|נקי|קצר|קל|עכשיו|היום|כבר)(?:ה|ת|ים|ות)?$/;

const DOES=/^(?:חוסך|מקצר|מונע|מוריד|מפחית|מאפשר|עוזר|עובד|לוקח|מכניס|מביא|עזר|הצליח|עבד)$/;

function isChange(c,same){
 const list=c.list,first=list[0].w;
 // "אולי פעמיים בשנה" is an estimate and no wish.
 if(list.some((t,k)=>WISH.test(t.w)&&!(t.w==="אולי"&&/^(?:\d.*|פעם|פעמיים|שלוש|ארבע|חצי|שעה|שעתיים|יום|יומיים|דקה)$/.test(list[k+1]?.w||"")))||ownDays(c,same))return false;
 const verbs=list.map(t=>pastVerb(t.w)).filter(v=>v&&!v.inner);
 const own=verbs.some(v=>isDeed(v.verb)&&!STARTERS.has(v.verb));
 const since=list.some(t=>/^[וש]{0,2}מאז$/.test(t.w));
 if(own&&!since)return false;
 if(list.some((t,k)=>RESULT.test(t.w)&&!(/^(?:יותר|פחות)$/.test(t.w)&&/^מ-?\d/.test(list[k+1]?.w||""))))return true;
 // "חצי משרה" is how much somebody works, and "שנה וחצי" is how long.
 if(list.some((t,k)=>/^[ו]?(?:חצי|שליש|רבע|פי)$/.test(t.w)&&!TIME.test(list[k+1]?.w||"")&&!/^משרה$/.test(list[k+1]?.w||"")&&!(/^ו/.test(t.w)&&TIME.test(list[k-1]?.w||""))))return true;
 if(list.some((t,k)=>t.w==="כבר"&&list[k+1]?.w==="לא"))return true;
 if(list.some((t,k)=>t.w==="בזמן"&&!/^ש/.test(list[k+1]?.w||"")))return true;
 // After "אני עובדת במשרד" in a later sentence, a bare "ועכשיו" goes on about the writer.
 if(/^ו?(?:עכשיו|היום|בסוף)$/.test(first)&&!/^אני$/.test(list[1]?.w||"")&&list.length>2&&(same||!c.me||list.some(t=>BACK.test(t.w)||ABOUT_IT.test(t.w))))return true;
 if(/^(?:now|since|fewer|less)$/i.test(first)||list.some(t=>/^(?:dropped|stopped|saved|fewer|faster|doubled)$/i.test(t.w)))return true;
 if(same&&!verbs.length&&list.length>1&&(NEXT.test(list[1].w)||/^ו/.test(first)&&list.slice(1,5).some(t=>NEXT.test(t.w))))return true;
 // In the same sentence, after the deed: what somebody or something else did or is now. "ושאלון קצר" and "ובבקרים עובדת" go on with the writer's own list.
 if(!same||!/^ו/.test(first)||list.length<2||verbs.length)return false;
 const second=list[1].w;
 if(/^ו(?:הם|הן|הוא|היא|כולם|כולן)$/.test(first))return !/^(?:היה|הייתה|היו)$/.test(second)||IS_NOW.test(list[2]?.w||"");
 if(first==="וזה")return DOES.test(second);
 if(/^מה[םן]$/.test(second))return list.length>2;
 return /^וה[א-ת]{2,}$/.test(first)&&(list.slice(1,3).some(t=>IS_NOW.test(t.w))||/^[א-ת]{2,}ו$/.test(second)&&!/^(?:שלו|אצלו|כולו|אלו|היו)$/.test(second));
}
// The first thing the text says happened afterwards. Another deed in between ends the search,
// unless it clearly speaks about the same thing, so a result is not credited to the wrong story.
function changeAfter(text,all,ci,s){
 for(let n=s.nextClause;n<all.length&&all[n].s<=all[ci].s+2;n++){
  const c=all[n],same=c.s===all[ci].s;
  if(isChange(c,same)){
   const a=c.list[0],z=c.list.at(-1);
   const join=/^ו/.test(a.w)&&a.w.length>2&&!/^(?:ועד|ועדה|ועדת|ותק|ורד|וידאו|ויזה|וואטסאפ|ווטסאפ|וובינר|וטרינר|וילון)/.test(a.w)?1:0;
   return text.slice(a.i+join,z.j);
  }
  if(deeds(c).some(d=>d.kind!=="group")&&!c.list.some(t=>BACK.test(t.w)))return null;
 }
 return null;
}

// "לקוחות אומרות לי שפתאום הן מוצאות דברים": the result in the words of the people who got it. An opinion about the writer is not a result.
const PEOPLE=/^[וש]?ה?(?:אנשים|לקוחות|לקוחה|לקוח|הורים|תלמידים|תלמידות|שכנים|שכנות|חברים|חברות|עובדים|עובדות|מטופלים|מטופלות|מתאמנים|מתאמנות|דיירים|נהגים|כולם|כולן|רובם|חלקם|הם|הן)$/;
const NOT_THAT=/^(?:שלום|שבוע|שבת|שוב|שנה|שעה|שלי|שלהם|שלהן|שם|שקט|שמחים|שמחות|שלוש|שאני|שכדאי|שצריך|שצריכה|שיש|שזה|שאין)$/;
function toldEffect(text,all){
 for(const c of all){
  const list=c.list,k=list.findIndex((x,n)=>SAYS.test(x.w)&&list.slice(Math.max(0,n-3),n).some(y=>PEOPLE.test(y.w)));if(k<0)continue;
  let n=k+1;while(/^(?:לי|לנו)$/.test(list[n]?.w||""))n++;
  if(!/^ש[א-ת]{2,}$/.test(list[n]?.w||"")||NOT_THAT.test(list[n].w))continue;
  let from=list[n].i+1;if(/^ש(?:מאז|פתאום|עכשיו|היום)$/.test(list[n].w)){n++;if(!list[n])continue;from=list[n].i;}
  let z=n;while(z+1<list.length&&z-n<MAX_WORDS-1&&!/^ו?(?:אני|אבל)$/.test(list[z+1].w)&&!(/^ו?יש$/.test(list[z+1].w)&&/^(?:לי|לנו)$/.test(list[z+2]?.w||"")))z++;
  // "שמאז שאני עושה את זה יש פחות החלפות": the time belongs to the sentence, so it stays.
  if(/^ש/.test(list[n].w))from=list[n-1].i+1;
  if(z-n>=1)return {at:list[k].i,text:text.slice(from,list[z].j)};
 }
 return null;
}

// What the person wrote against it: "אבל אף אחד לא השתמש בו". Shown beside the deed, never put into the offer.
function againstIt(text,all,ci,s,change){
 for(let n=s.nextClause;n<all.length&&all[n].s<=all[ci].s+1;n++){
  const c=all[n];
  if(c.but!==undefined){
   if(c.list.slice(0,3).some(t=>WISH.test(t.w))||deeds(c).length)return null;
   let z=c.list.at(-1),words=c.list.length;
   for(let m=n+1;m<all.length&&all[m].s===c.s&&all[m].but===undefined&&!deeds(all[m]).length&&words+all[m].list.length<=MAX_WORDS;m++){z=all[m].list.at(-1);words+=all[m].list.length;}
   const part=text.slice(c.but,z.j);
   return change&&part.includes(change)?null:part;
  }
  if(deeds(c).some(d=>d.kind!=="group"))return null;
 }
 return null;
}
// Not something to offer: caring for a relative, a story with a death in the family, or a deed that never happened.
function notAnOffer(all,ci,d){
 const c=all[ci],before=c.list.slice(0,d.k).map(t=>t.w);
 if(before.some(w=>UNREAL.has(w))||/^[וש]?כמעט$/.test(before.at(-1)||""))return true;
 const whole=all.filter(x=>x.s===c.s).flatMap(x=>x.list.map(t=>t.w)).join(" ");
 if(c.list.slice(d.k).some(t=>/^(?:לעצמי|בשבילי)$/.test(t.w))&&/(?:^|\s)[וש]{0,2}(?:אף אחד (?:אחר )?לא|רק אני משתמשת?|לא השתמש(?:ו|תי) בה?ם?)(?=\s|$)/.test(whole))return true;
 const near=all.filter(x=>Math.abs(x.s-c.s)<=1).flatMap(x=>x.list.map(t=>t.w)),same=all.filter(x=>x.s===c.s).flatMap(x=>x.list.map(t=>t.w));
 return CARE.has(d.verb)&&same.some(w=>FAMILY.test(w))||near.some(w=>FAMILY.test(w))&&near.some(w=>LOSS.test(w));
}

// What somebody paid once is not a price for the next person, so the sum stays in the person's own text and never enters an offer or a message.
const COIN="\\s*(?:ש[\"״'׳]{0,2}ח|שקלים|שקל|₪|NIS|ILS|shekels|דולר|יורו|[$€])(?=[\\s,.;:!?)]|$)";
const A_FEW="(?:\\s+[\\p{L}'\"-]+){0,4}?";
const lessHard=/(?:חסכ|הורדתי|הוריד|ירד|צמצמ|קיצצ|הקטנ|הפחת|קטן|קטנ|זול)/;
export function priceFree(raw){
 const text=String(raw??""),SUM="(?:₪\\s*"+DIGITS+"|"+AMOUNT+"(?:"+COIN+"|(?=\\s*(?:[.,;!?)]|$))))",START="(^|[\\s,(])";
 const out=text
  .replace(new RegExp(START+"([וש]{0,2}(?:שילם|שילמה|שילמו|שולם|שולמו)"+A_FEW+")\\s+(?:ב-?|על סך\\s+(?:של\\s+)?|סך\\s+(?:של\\s+)?)?"+SUM,"gu"),"$1$2")
  .replace(new RegExp(START+"([וש]{0,2}(?:קיבלתי|גביתי|לקחתי|תמורת|בתמורה ל-?)"+A_FEW+")\\s*(?:"+DIGITS+"|"+AMOUNT+")"+COIN,"gu"),(all,start,lead)=>start+lead.trimEnd()+(/ל-?$/.test(lead)?"תשלום":" תשלום"))
  .replace(new RegExp(START+"במחיר\\s+(?:של\\s+)?"+SUM,"gu"),"$1בתשלום")
  .replace(new RegExp("\\s+ב-?\\s?"+AMOUNT+COIN,"gu"),(all,...rest)=>{const at=rest.findIndex(x=>typeof x==="number"),before=text.slice(0,rest[at]);return lessHard.test(before.split(/[.!?]/).pop())?all:"";});
 return out===text?text:out.replace(/\s+([.,;!?])/g,"$1").replace(/ {2,}/g," ").trimEnd();
}
// "אצלנו" and the reason ("כי כל אחת כתבה אחרת") belong to the story. They stay in the deed, and what is offered goes without them.
const WHY=/\s+(?:כי|בגלל|מפני|משום|because)\s+(.+)$/;
const WITH_IT=/^((?:\S+)\s+)(?:איתו|איתה|איתם|איתן|בעזרתו|בעזרתה|באמצעותו|באמצעותה)\s+(?=\S)/;
function offered(x){
 const short=priceFree(x).replace(WHY,"").replace(WITH_IT,"$1").replace(/(^|\s)(?:אצלנו|אצלי)(?:\s+(?:בעבודה|במשרד|במחלקה|בצוות|בחברה|בארגון))?(?=\s|$)/g,"$1").replace(/\s+/g," ").trim();
 return short.split(" ").length>1?short:x;
}
// The reason inside the deed, when it speaks of the situation and not of the person's own motive.
const MOTIVE=/^(?:ו?אני|רציתי|אהבתי|חשבתי|הרגשתי|היה לי|הייתי|ביקשו|הבוס|המנהל|היה חשוב|זה חשוב|בא לי|צריך|צריכה|מישהו|מישהי)(?=\s|$)/;
const becauseOf=did=>{const m=String(did||"").match(WHY);return m&&m[1].split(" ").length>1&&!MOTIVE.test(m[1])?m[1].replace(/^ש(?=[א-ת]{2,})/,""):"";};
// The deed without its reason, when the hardship says the same thing and is told on its own. A different hardship leaves the sentence whole.
export function toldOnce(did,hardship){
 const why=becauseOf(did),set=x=>new Set(String(x||"").replace(/[^א-תa-zA-Z0-9\s]/g," ").split(/\s+/).filter(Boolean)),a=set(why),b=set(hardship);
 if(!a.size||!b.size||[...b].filter(x=>a.has(x)).length<.6*Math.min(a.size,b.size))return String(did||"");
 return String(did).replace(WHY,"").trim();
}
// A draft of the same deed as something to offer. The person edits it; an unknown verb gives an empty draft.
function draftOf(text,c,d,s){return offered(wordingOf(text,c,d,s));}
function wordingOf(text,c,d,s){
 if(s.onlyPronoun||d.made)return "";
 const words=s.rest.map(t=>t);
 const after=s.rest.length?text.slice(s.rest[0].i,s.to):"";
 if(d.starter)return after;
 const inf=d.english?ENGLISH.get(d.verb)||(ENGLISH_NOW.has(d.verb)?d.verb:""):d.kind==="now"?NOW.get(d.verb)||JOB.get(d.verb):d.kind==="group"?WE.get(d.verb):infinitive(d.verb);
 if(!inf)return "";
 if(s.objectFirst)return [inf,text.slice(s.from,c.list[d.k].i).trim(),after].filter(Boolean).join(" ");
 let k=0;while(k<words.length&&FILLER.has(words[k].w))k++;
 return [inf,words[k]?text.slice(words[k].i,s.to):""].filter(Boolean).join(" ");
}
const PERSONAL=/^(?:ו?ש?אני|שלי|שלנו|לעצמי|עצמי|אצלי|אצלנו|לי|לנו|לו|לה|להם|להן|אליי|אלי|איתי|my|our|[לבמ]?(?:אחותי|אחי|אשתי|בעלי|אמי|אבי|חברתי|חברי))$/;
export function personalWords(draft){
 const list=tokens(String(draft||""),0,String(draft||"").length);
 return [...new Set(list.filter(t=>PERSONAL.test(t.w)||!!pastVerb(t.w)?.inner).map(t=>t.w))];
}

// The same short retraction app.js listens for: "בעצם לא.", "רגע, לא אני". A test keeps the two in agreement.
const TAKEN_BACK=/[\s,.!?;](?:בעצם|למעשה|סליחה|רגע)\s*[,:–-]*\s*לא(?=\s*(?:[.!?;,]|$)|\s+(?:אני|עשיתי|בניתי|הכנתי|כתבתי|אספתי|הפכתי|ביצעתי|הדרכתי|ניהלתי|הובלתי|יצרתי|פיתחתי|הסברתי|בדקתי|תיאמתי)(?=[\s,.!?;]|$))/;
// The person takes the deed back, gives it to someone else, speaks of an example, or says they do not want this.
function stopped(text){
 const t=" "+text+" ";
 if(/[\s,.!?;](?:לצורך העניין|בואי? נגיד|נניח)[\s,.:!?;]/.test(t))return "hypothetical";
 if(TAKEN_BACK.test(t)||/[\s,.!?;](?:בעצם|למעשה|סליחה|האמת)\s*,?\s*(?:ש)?(?:לא|זה לא)\s+אני(?=[\s,.!?;])/.test(t)||/[\s,.!?;](?:לא אני (?:בניתי|עשיתי|כתבתי|הכנתי|הקמתי)|לא עשיתי את זה)(?=[\s,.!?;])/.test(t)||/[\s,.!?;](?:בעצם|למעשה|האמת)\s*,?\s*(?:ש)?מי ש[א-ת]+/.test(t))return "credit";
 if(/[\s,.!?;]ו?לא (?:מחפשת?|רוצה|מעוניין|מעוניינת|צריך|צריכה)\s+(?:לעבוד|להרוויח|כסף|למכור|מזה כסף|מזה הכנסה)(?=[\s,.!?;])/.test(t))return "optout";
 return "";
}
const CORRECTED=/(?:^|[\s,])(?:בעצם|סליחה|ליתר דיוק|יותר נכון)\s*,?\s*(?:לא|זה לא|ליתר|הכנתי|בניתי|עשיתי)/;

// "שכן ביקש שאבוא איתו לראות רכב … ושילם לי": the work is told through the request of whoever paid for it, with no verb of the writer's own.
const WILL=map("אבוא:לבוא אעזור:לעזור אעשה:לעשות אכין:להכין אסדר:לסדר אארגן:לארגן אבנה:לבנות אכתוב:לכתוב אתקן:לתקן אלמד:ללמד אצלם:לצלם אערוך:לערוך אבדוק:לבדוק אסביר:להסביר אתרגם:לתרגם אעצב:לעצב אקים:להקים אטפל:לטפל אבשל:לבשל אאפה:לאפות אתפור:לתפור אצבע:לצבוע אתקין:להתקין אשפץ:לשפץ אלווה:ללוות אדריך:להדריך אחבר:לחבר אמיין:למיין אנקה:לנקות אשמור:לשמור אאמן:לאמן אייעץ:לייעץ אנהל:לנהל אקריא:להקריא אספר:לספר אארוז:לארוז אוביל:להוביל אגזום:לגזום");
const ASKED_ME=/^[וש]?(?:ביקש(?:ה|ו)?|הזמינ(?:ה|ו)|הזמין)$/;
const AT_WORK=/^[ושלמהכ]{0,3}(?:בוס(?:ית)?|מנהלת?|מנהלים|מנכ["״]?לית?|מעסיקה?|מפקדת?|מורה|מרצה|ראש)$/;
const NOT_WORK=/^(?:לעזוב|לצאת|לחכות|להפסיק|לשלם|לחתום|להגיע|להישאר|לדבר|לפגוש|לשמוע|לדעת|לשאול|לקבל|לקחת|לבטל|להחזיר|לוותר|ללכת|להיות|להצטרף|לבוא)$/;
const WHEN=/^(?:(?:לפני\s+(?:כמה\s+|\d+\s+)?[א-ת]+(?:\s+(?:שנים|חודשים|שבועות|ימים)(?=\s))?|פעם(?:\s+אחת)?|השנה|אתמול|השבוע|החודש|לאחרונה|ב(?:שבוע|חודש|שנה|קיץ|חורף)\s+שעבר(?:ה)?)\s+)/;
const PAID_ME=/(?:^|[\s,])[וש]{0,2}(?:שילם|שילמה|שילמו)(?:\s+[\p{L}'"-]+){0,2}?\s+(?:לי|עליי|עבורי)(?=[\s,.;!?]|$)/u;
const ONLY_PAID=/^ו?(?:(?:הוא|היא|הם|הן)\s+)?ו?(?:שילם|שילמה|שילמו)(?=\s|$)/;
function paidRequest(text,all,theirs){
 for(const [ci,c] of all.entries()){
  const at=c.list.findIndex(t=>ASKED_ME.test(t.w));
  if(at<1||theirs(c.list[at].i)||negated(c.list,at)||c.list.slice(0,at).some(t=>AT_WORK.test(t.w)))continue;
  const k=c.list.findIndex((t,n)=>n>at&&n<=at+4&&(/^ש/.test(t.w)&&WILL.has(t.w.slice(1))||/^ל[א-ת]{3,}$/.test(t.w)&&!NOT_WORK.test(t.w)&&c.list.slice(at+1,n).some(x=>x.w==="ממני")));
  if(k<0||k===c.list.length-1)continue;
  const last=all.filter(x=>x.s<=c.s+1).at(-1).list.at(-1).j,paid=text.slice(c.list[k].j,last).match(PAID_ME);
  if(!paid||DENIED.test(text.slice(c.list[k].j,c.list[k].j+paid.index).trimEnd()))continue;
  // The payment has its own place, so the work is quoted up to it.
  const pays=c.list.findIndex((t,n)=>n>k+1&&/^ו(?:שילם|שילמה|שילמו)$/.test(t.w)),verb=c.list[k].w,end=c.list[Math.min(pays>0?pays:c.list.length,k+MAX_WORDS-4)-1].j,told=text.slice(c.list[0].i,end).replace(WHEN,"").replace(/^ו(?=[א-ת]{3})/,"");
  const s={nextClause:ci+1},after=changeAfter(text,all,ci,s),change=ONLY_PAID.test(after||"")?null:after;
  return {did:told,change,but:againstIt(text,all,ci,s,change),draft:offered([/^ש/.test(verb)?WILL.get(verb.slice(1)):verb,text.slice(c.list[k+1].i,end)].join(" ").replace(/^(\S+\s+)(?:לו|לה|להם|להן)\s+(?=\S)/,"$1")),group:false};
 }
 return null;
}

// "צילמתי כל פריט והדבקתי תמונה על המדף וסידרתי את הדף": three acts in a row with one written result are one piece of work.
// Offering only the first would sell photographs to somebody who needs fewer mistakes. Handing it over is not part of the work.
const HANDED_OVER=/^(?:שלחתי|הצגתי|נתתי|העברתי|הראיתי|סיפרתי|הגשתי|הסברתי|אמרתי|דיברתי|קיבלתי|חזרתי|סיימתי|התחלתי|המשכתי)$/;
function oneWork(text,top,found){
 if(!top.past||!top.change||!top.draft||top.did.split(/\s+/).length>SHORT_ACT)return top;
 const row=[top];
 for(const next of found.filter(x=>x.from>=top.to).sort((a,b)=>a.from-b.from)){
  const last=row.at(-1),whole=text.slice(top.from,next.to);
  if(!/^[\s,]*ו?$/.test(text.slice(last.to,next.from))||!next.past||next.change!==top.change||!next.draft||HANDED_OVER.test(next.verb)||whole.split(/\s+/).length>MAX_WORDS)break;
  row.push(next);
 }
 if(row.length<2)return top;
 const steps=row.map(x=>x.draft);
 return {...top,did:text.slice(top.from,row.at(-1).to),draft:steps.slice(0,-1).join(", ")+" ו"+steps.at(-1)};
}

// "מלמדת ציור, מעצבת הזמנות ועובדת בהנהלת חשבונות. בהזמנות כבר...": of several trades in one sentence, the one the person goes on to speak about.
function goesOn(text,top,found){
 if(top.past!==false||top.group)return top;
 const row=found.filter(x=>x.past===false&&!x.group&&x.s===top.s&&x.rank>=top.rank-2);if(row.length<2)return top;
 const later=text.slice(Math.max(...row.map(x=>x.to))),back=row.filter(x=>x.did.split(/[\s,.]+/).slice(1).map(w=>w.replace(/^[ולבהמכש](?=[א-ת]{4,})/,"")).some(w=>w.length>3&&later.includes(w)));
 return back.length===1?back[0]:top;
}

export function readOwnCase(raw){
 const text=String(raw??""),none=reason=>({did:null,change:null,but:null,draft:"",group:false,others:[],reason});
 const stop=stopped(text);if(stop)return none(stop);
 const all=clauses(text);
 all.forEach((c,k)=>{c.opening=!all[k-1]||all[k-1].s!==c.s;c.me=c.opening?false:all[k-1].me||all[k-1].list.some(t=>/^ו?אני$/.test(t.w));});
 const quoted=reported(text),theirs=i=>quoted.some(([a,b])=>i>=a&&i<b);
 const corrected=sentences(text).findIndex(([a,b],k)=>k>0&&CORRECTED.test(text.slice(a,b)));
 const found=[];
 all.forEach((c,ci)=>deeds(c).forEach(d=>{
  if(theirs(c.list[d.k].i)||notAnOffer(all,ci,d))return;
  const s=span(text,all,ci,d);if(!s)return;
  const change=changeAfter(text,all,ci,s);
  let rank=change?2:0;
  if(d.kind==="now")rank-=2;
  if(d.kind==="group")rank-=6;
  if(d.inner&&d.kind==="past")rank-=1;
  if(ROLE.has(d.verb))rank-=1;
  if(THIN.has(d.verb)&&s.count<3)rank-=3;
  const pointing=/^(?:את (?:זה|זאת|אלה)|זה|זאת|אותו|אותה|אותם|אותן)(?:\s|$)/.test(s.rest.slice(0,2).map(t=>t.w).join(" "))||/^(?:עשיתי|עושה|הכנתי|מכינה?)$/.test(d.verb)&&/^ל(?:-?\d|$|(?:שני|שתי|שלוש|ארבע|חמש|חמיש|שש|שיש|שבע|שמונ|תשע|עשר|כמה$|הרבה$))/.test(s.rest.find(t=>!FILLER.has(t.w))?.w||"");if(pointing)rank-=5;
  if(corrected>0&&c.s<corrected)rank-=4;
  found.push({did:text.slice(s.from,s.to),change,but:againstIt(text,all,ci,s,change),draft:draftOf(text,c,d,s),group:d.kind==="group",rank,from:s.from,to:s.to,past:d.kind==="past",verb:d.verb,s:c.s,pointing});
 }));
 const told=toldEffect(text,all),owner=told&&found.filter(x=>x.from<told.at&&!x.pointing).pop();
 if(owner&&!owner.but&&(!owner.change||owner.change.includes(told.text))){if(!owner.change)owner.rank+=2;owner.change=told.text;}
 if(!found.length)for(const [ci,c] of all.entries()){
  const d=englishDeed(c);if(!d||theirs(c.list[d.k].i)||notAnOffer(all,ci,d))continue;
  const s=span(text,all,ci,d);if(!s)continue;
  const change=changeAfter(text,all,ci,s);
  found.push({did:text.slice(s.from,s.to),change,but:againstIt(text,all,ci,s,change),draft:draftOf(text,c,d,s),group:false,rank:0});
 }
 if(!found.length){const told=paidRequest(text,all,theirs);return told?{...told,requested:true,because:"",others:[],reason:""}:none("nothing");}
 const top=found.reduce((a,b)=>b.rank>a.rank?b:a),best=oneWork(text,goesOn(text,top,found),found);
 const others=found.filter(x=>x!==best&&x.did!==best.did);
 const {did,change,but,draft,group}=best;
 return {did,change,but,draft,group,because:becauseOf(did),others:others.slice(0,3).map(({did,change,but,draft,group})=>({did,change,but,draft,group})),reason:""};
}

const SOME="(?:(?:עוד|גם|כבר|היו|יש)\\s+)*(?:\\d{1,3}|שניים|שתיים|שני|שתי|שלושה|שלוש|ארבעה|ארבע|חמישה|חמש|שישה|שש|שבעה|שבע|שמונה|עשרה|עשר|כמה|הרבה|אחרים|אחרות|אנשים|נשים|חברים|חברות|שכנים|שכנות|הורים|אימהות|לקוחות|מכרים|קולגות|בעלי עסקים|כולם|מישהו|מישהי)(?:\\s+(?!לא(?:\\s|$))[\\p{L}'\"-]+){0,4}?";
const FOR_THEM="(?:ממני\\s+(?:(?:את\\s+)?אותו\\s+דבר|את\\s+זה|עזרה|עצה|כזה|כזאת|דבר\\s+דומה|משהו\\s+דומה|ל[א-ת]{3,}|ש(?:"+[...WILL.keys()].join("|")+"))|(?:אותי\\s+)?אם\\s+(?:אני\\s+(?:יכולה?|עושה|מוכנה?)|אוכל|אפשר|"+[...WILL.keys()].join("|")+")|ש(?:"+[...WILL.keys()].join("|")+")|(?:אליי|אלי)(?:\\s+(?:על|בשביל|כדי|עם|לגבי|ב[א-ת]+|באותו))?|אותי\\s+(?:על\\s+(?:זה|כך)|לגבי\\s+זה))";
/**
 * Others who already asked for the same thing, quoted as written: "עוד שלושה ביקשו ממני אותו דבר", "חברים שואלים אם אעשה גם להם".
 * They are the first people to go back to. "About this" counts only after "another": "עוד מישהי שאלה אותי על זה".
 * Not read: a boss, a request nobody made, or a question that is not about doing something for them.
 * @returns {string} the quote, or ""
 */
export function readRequests(raw){
 const text=String(raw??""),form=new RegExp("(?<=^|[\\s,(])[וש]?("+SOME+"\\s+ש?(?:ביקשו?|ביקשה|מבקשים|מבקשות|שואלים|שואלות|שאלו|שאל|שאלה|פונים|פונות|פנו|פנה|פנתה|מתקשרים|מתקשרות|התקשרו)\\s+"+FOR_THEM+"(?:\\s+[\\p{L}\\d'\"-]+){0,6})","gu"),quoted=reported(text);
 for(const [a,b] of sentences(text)){
  const part=text.slice(a,b);
  for(const m of part.matchAll(form)){
   // Two managers who ask are work; parents who want help with a teacher are not.
   const at=a+m.index,quote=m[1].trim(),words=quote.split(/\s+/),who=words.slice(0,words.findIndex(w=>/^ש?(?:ביק|מבק|שוא|שאל|פונ|פנ|מתק|התק)/.test(w))),will=words.slice(words.indexOf("ממני")+1).find(w=>/^ל[א-ת]{3,}$/.test(w));
   if(quoted.some(([x,y])=>at>=x&&at<y)||/\sאותי\s+(?:על|לגבי)\s/.test(quote)&&words[0]!=="עוד"||who.some(w=>AT_WORK.test(w))||words.some(w=>/^(?:לא|אף)$/.test(w))||/אף אחד\s*$/.test(part.slice(0,m.index))||will&&NOT_WORK.test(will))continue;
   return quote.replace(/\s+(?:אבל|אך|כי|אז|ואז|ואני|(?<!אם )אני|רוצה|ועכשיו)(?:\s.*)?$/,"");
  }
 }
 return "";
}

// The answer to "what do people ask you for again and again". Kept as written; only a wording that can stand as an offer is proposed.
const HELP=/^(?:עזרה|עצה|הסבר|הסברים|ייעוץ|הדרכה|ליווי|הכנה|תיקון|תיקונים|שיעור|שיעורים|בדיקה|עריכה|כתיבה|תרגום|עיצוב|תכנון|סידור|הגהה|צילום|איפור)(?=[\s,]|$)/;
const NOT_A_VERB=/^(?:לא|לפעמים|לפני|לכל|לקוח|לקוחות|להם|להן|לרוב|לאחרונה|למשל|למה|לגבי|לנו|לי|ליד|לבד|לבית|לעבודה|לילדים)(?=[\s,]|$)/;
// "חברות שולחות לי תלוש" already says who comes to whom, so nothing is put before it.
const TO_ME=/(?:^|[\s,])(?:לי|אותי|ממני|אליי|אלי|אצלי|איתי|עליי|עלי|אני)(?=[\s,]|$)/;
const A_QUESTION=/^(?:איך|מה|למה|איפה|כמה|אם|האם|מתי|איזה|איזו|מי|שאלה|שאלות)(?=\s)/;
const NOTHING_ASKED=/^(?:אין(?:\s|$)|כלום|שום דבר|אף אחד|לא יודעת?(?:\s|$)|לא מבקשים|לא פונים|לא כל כך)/;
export function readAsked(raw){
 const text=String(raw??"").replace(/\s+/g," ").trim().split(/(?<=[.!?])\s/)[0].replace(/[.!?,;:\s]+$/,"");
 if(!text||NOTHING_ASKED.test(text))return null;
 const asks=text.match(/(?:^|[\s,])(?:מבקש(?:ים|ות|ת)?|ביקשו)\s+ממני\s+(?:(?:כל הזמן|שוב ושוב|תמיד|הרבה)\s+)?/);
 const comes=/(?:^|[\s,])(?:פונ(?:ים|ות|ה)|פנו|באים|באות|מתקשר(?:ים|ות)|שואל(?:ים|ות|ת)?|מתייעצ(?:ים|ות))\s+(?:אליי|אלי|אותי|איתי)(?=[\s,]|$)/.test(text);
 const what=asks?text.slice(asks.index+asks[0].length):text;
 const fits=!comes&&(HELP.test(what)||/^ל[א-ת]{2,}/.test(what)&&!NOT_A_VERB.test(what));
 const whole=asks||comes||TO_ME.test(text),lead=whole?"":A_QUESTION.test(text)?"שואלים אותי שוב ושוב ":"מבקשים ממני שוב ושוב ";
 return {asked:text,story:lead+text,draft:fits?what.split(" ").slice(0,MAX_WORDS).join(" "):""};
}

const DIGITS="(?:\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?)";
const THOUSANDS=map("שלושת:3 ארבעת:4 חמשת:5 ששת:6 שבעת:7 שמונת:8 תשעת:9 עשרת:10");
const UNITS=map("שלושה:3 ארבעה:4 חמישה:5 שישה:6 שבעה:7 שמונה:8 תשעה:9 עשרה:10");
const TENS=map("עשרים:20 שלושים:30 ארבעים:40 חמישים:50 שישים:60 שבעים:70 שמונים:80 מאה:100 חמישה-עשר:15 שנים-עשר:12");
const AMOUNT="(?:("+DIGITS+")\\s*(אלף|אלפים|[kK](?![a-zA-Z]))?|(אלפיים)|("+[...THOUSANDS.keys()].join("|")+")\\s+אלפים|(עשרים|שלושים|ארבעים|חמישים|שישים|שבעים|שמונים|מאה|חמישה[- ]עשר|שנים[- ]עשר)\\s+אלף|("+[...UNITS.keys()].join("|")+")\\s+אלף)";
const SHEKEL="(?:\\s*(?:ש[\"״'׳]{0,2}ח|שקלים|שקל|₪|NIS|ILS|shekels))?(?:\\s+(?:נטו|ברוטו|נוספים|לפחות|בערך))?";
const MONTH="(?:\\s*/\\s*חודש|\\s+(?:בחודש|לחודש|כל חודש|מדי חודש|חודשי(?:ים)?|a month|per month|monthly))";
const WANT=/(?:^|[\s,.;:(])(?:[וש]?(?:רוצה|רוצים|מחפשת?|צריך|צריכה|חולם|חולמת|שואף|שואפת|מעוניין|מעוניינת|אשמח|מקווה)|הייתי שמחה?|בא לי|ה?(?:מטרה|יעד)(?: שלי)?|want|need|would like|looking|hope|goal|aim|target)(?=[\s,:])/gi;
const NOT_GOAL=/לחסוך|לקוח|תלמיד|מנוי|משתתפ|ישלמ|לשלם|לגבות|משכורת|שכר|לקחת|להשקיע|להוציא|לתרום|הלוואה|שכירות|salary|client|customer|save|charge|דולר|יורו|[$€]/;
const amountOf=m=>m[1]?Number(m[1].replace(/,/g,""))*(m[2]?1000:1):m[3]?2000:m[4]?Number(THOUSANDS.get(m[4]))*1000:m[6]?Number(UNITS.get(m[6]))*1000:Number(TENS.get(m[5].replace(" ","-")))*1000;
// A wish counts only when it is the person's own. "לא רוצה" is none, and "הבוס רוצה" is somebody else's.
const DENIED=/(?:^|[\s,])(?:ו?ש?לא|אינני|איני|not|don['’]t|never)$/i;
// Money and time the person wrote about themselves. Two different numbers, a range, a salary, a price or
// time saved are not read: an empty field is better than a wrong number in somebody's plan.
const SOMEBODY="(?:ה?(?:בוס(?:ית)?|מנהלת?|מנכ[\"״]?לית?|לקוחה?|לקוחות|שותף|שותפה|חברה?|חברים|חברות|ארגון|עסק|צוות|מעסיקה?|קונה|בנק)|בעלי|אשתי|אחי|אחותי|אמי|אבי|אמא|אבא|הורים|ההורים|בני|בתי|בן זוגי|בת זוגי|הוא|היא|הם|הן|מישהו|מישהי)(?:\\s+(?:שלי|שלנו|שלו|שלה))?";
const THEIR_WISH=new RegExp("(?:^|[\\s,])[וש]{0,2}"+SOMEBODY+"$");
function ownWish(part,at){
 const lead=part.slice(0,at).trimEnd(),word=part.slice(at).match(/[\p{L}]+/u)?.[0]||"";
 if(DENIED.test(lead))return false;
 // "אני עובדת עם לקוחות ורוצה…" is still the person speaking.
 return !THEIR_WISH.test(lead)||/^ו/.test(word)&&/(?:^|[\s,])ו?אני(?=[\s,])/.test(lead);
}
// A sum that is spent, earned today or given up is not the sum the person wants to add.
const OTHER_SUM=/(?:^|[\s,])[ושהכ]{0,2}(?:לשכור|לקנות|לרכוש|לממן|לעזוב|לוותר|עולה|עולים|עולות|עלות|מקבלת?|מרוויחה?|משתכרת?|מכניסה?)(?=[\s,]|$)/;

/**
 * What somebody already paid this person for a piece of work, with the words it was taken from. It is the only price in the text that came from a buyer.
 * Nothing when it is a salary, a rate, a price for one unit, a sum they paid themselves, somebody else's words, or when two sums differ.
 */
const NOT_A_FEE=/(?:משכורת|שכר|קצב|מלג|הלווא|מענק|פיצוי|החזר|דמי |בונוס|מתנ|ירוש|קנס|מס |פיקדון|salary|loan|refund)/;
const A_RATE=/^\s*(?:[/]|(?:ב|ל|כל )(?:חודש|שעה|יום|שבוע|שנה|שיעור|פגישה|מפגש|טיפול|יחידה|ראש|אדם|משתתף|תלמיד|לקוח|אחד|אחת)(?=[\s,.;!?]|$)|לכל |חודשי|שעתי|an hour|per |a month)/;
export function readPaid(raw){
 const text=String(raw??""),found=[],START="(?<=^|[\\s,(])";
 const coin=COIN.replace("|דולר|יורו|[$€]",""),SUM="(?:₪\\s*("+DIGITS+")|"+AMOUNT+"(?:"+coin+"|(?=\\s*(?:[.,;!?)]|$))))",WITH_COIN="(?:₪\\s*("+DIGITS+")|"+AMOUNT+coin+")";
 const forms=[START+"[וש]{0,2}(?:שילם|שילמה|שילמו|שולם|שולמו)(?:\\s+[\\p{L}'\"-]+){0,2}?\\s+(?:לי|עליי|עבורי)"+A_FEW+"\\s+(?:ב-?|על סך\\s+(?:של\\s+)?|סך\\s+(?:של\\s+)?)?"+SUM,
  START+"[וש]{0,2}(?:גביתי|קיבלתי|לקחתי)"+A_FEW+"\\s*"+WITH_COIN,START+"[וש]{0,2}מכרתי"+A_FEW+"\\s+ב-?\\s?"+WITH_COIN];
 for(const [a,b] of sentences(text)){
  const part=text.slice(a,b),deed=/(?:^|[\s,])[וש]?(?!שילמתי|קניתי|רציתי|חשבתי)[א-ת]{2,}תי(?=[\s,.]|$)/.test(part),all=deed?[...forms,START+"(?:תמורת|במחיר(?:\\s+של)?)\\s*"+WITH_COIN]:forms;
  for(const form of all)for(const m of part.matchAll(new RegExp(form,"gu"))){
   const at=a+m.index;if(DENIED.test(text.slice(a,at).trimEnd())||reported(text).some(([x,y])=>at>=x&&at<y))continue;
   if(NOT_A_FEE.test(part)||A_RATE.test(part.slice(m.index+m[0].length))||/(?:דולר|יורו|[$€])/.test(part))return null;
   const value=m[1]?Number(m[1].replace(/,/g,"")):amountOf(["",...m.slice(2)]);
   if(value>=10&&value<=1000000)found.push({value,quote:m[0].trim().replace(/^ו(?=שיל)/,"")});
  }
 }
 return found.length&&new Set(found.map(x=>x.value)).size===1?found[0]:null;
}

export function readGoal(raw){
 const text=String(raw??""),found=[];
 for(const [a,b] of sentences(text)){
  const part=text.slice(a,b),wishes=[...part.matchAll(WANT)].map(m=>m.index);
  if(!wishes.length)continue;
  const forms=[new RegExp(AMOUNT+SHEKEL+MONTH,"g"),new RegExp("(?:הכנסה|תוספת|רווח)\\s+חודשית?\\s+של\\s+"+AMOUNT+SHEKEL,"g"),new RegExp("(?:להרוויח|להכניס|להגיע)\\s+(?:כל חודש|בחודש|לחודש)\\s+(?:ל-?|עוד\\s+|לפחות\\s+)?"+AMOUNT+SHEKEL,"g")];
  for(const form of forms)for(const m of part.matchAll(form)){
   const wish=wishes.filter(i=>i<m.index+1).pop();if(wish===undefined||!ownWish(part,wish))continue;
   const before=part.slice(wish,m.index),after=part.slice(m.index+m[0].length);
   const otherNumber=/\d/.test(before.replace(/\d+(?:\.\d+)?\s*(?:שעות|שעה|ימים|חודשים|שנים|שבועות|hours|months)/g,""))||/(?:אלף|אלפים)/.test(before)||new RegExp("(?:^|\\s)(?:או|עד|ואולי|אולי)\\s+(?:ל-?)?"+DIGITS).test(after);
   const value=amountOf(m);
   if(OTHER_SUM.test(before))continue;
   if(otherNumber||NOT_GOAL.test(before)||/(?:^|\s)(?:יותר מ-?|עד ?|מעל)$/.test(before.trimEnd()+" ".repeat(0))||/^\s*(?:מכל|לכל|ללקוח|לאדם|למשתתף|per client|from each)/.test(after)||/^\s*(?:דולר|יורו|[$€])/.test(after))return null;
   if(value<100||value>1000000)continue;
   found.push({value,quote:part.slice(m.index,m.index+m[0].length).trim()});
  }
 }
 return found.length&&new Set(found.map(x=>x.value)).size===1?found[0]:null;
}

const HOUR_WORDS=map("שלוש:3 ארבע:4 חמש:5 שש:6 שבע:7 שמונה:8 תשע:9 עשר:10 עשרים:20 שלושים:30");
const NO_TIME=/(?:^|[\s,])ו?(?:אין|לא נשאר(?:ו|ות)?|לא היו|לא יהיו|הפסקתי|בלי)(?:\s+לי)?((?:\s+[\p{L}'"-]+){0,3})\s*$/u;
const THEIR_TIME=/(?<!(?:עם|של|את|על|מול|בשביל|עבור|אצל|בין)\s+)(?<=^|[\s,])[וש]?ל?ה?(?:בעלי|אשתי|אחי|אחותי|אמא|אבא|בוס(?:ית)?|מנהלת?|לקוחה?|לקוחות|תהליך|מערכת|כלי|צוות|עובדים|עובדת|יש להם|יש להן|יש לה|יש לו)(?=[\s,]|$)/g;
const MY_TIME=/(?:^|[\s,])(?:[וש]?(?:אני|אוכל|יש לי|נשאר(?:ו|ות)? לי|לי)|ו(?:יכולה?|רוצה|מוכן|מוכנה))(?=[\s,]|$)/g;
const lastAt=(text,form)=>[...text.matchAll(form)].pop()?.index??-1;
export function readHours(raw){
 const text=String(raw??""),found=[];let unclear=[];
 const form=/(?:(\d{1,3}(?:\.\d+)?)\s*(?:שעות|hours)|(שלוש|ארבע|חמש|שש|שבע|שמונה|תשע|עשר|עשרים|שלושים)\s+שעות|(שעתיים)(\s+וחצי)?|(שעה)(\s+וחצי)?)((?:\s+[\p{L}'"-]+){0,4}?)\s+(?:בשבוע|לשבוע|שבועיות|כל שבוע|a week|per week|weekly)/gu;
 for(const [a,b] of sentences(text)){
  const part=text.slice(a,b);let from=0;
  for(const m of part.matchAll(form)){
   const before=part.slice(from,m.index),middle=m[7]||"";from=m.index+m[0].length;
   const value=m[1]?Number(m[1]):m[2]?Number(HOUR_WORDS.get(m[2])):m[3]?(m[4]?2.5:2):m[6]?1.5:1;
   const range=/(?:\d|שעה|שעתיים)\s*(?:[-–]|או|עד|ל-?)\s*$/.test(before)||/(?:^|\s)בין\s/.test(before)||/(?:^|\s)(?:שלוש|ארבע|חמש|שש|שבע|שמונה|תשע|עשר|עשרים|שלושים|ארבעים)\s+ו?$/.test(before);
   if(range){unclear.push(-1);continue;}
   const missing=before.match(NO_TIME);
   if(missing&&!/(?:^|\s)ו?ש?יש(?=\s|$)|פנוי/.test(missing[1])||lastAt(before,THEIR_TIME)>lastAt(before,MY_TIME))continue;
   const job=/(?:^|[\s,])[וש]?(?:עובדת?|עבדתי|משמרות?|חסכ\S*|חוסך|חוסכ\S*|מלמדת?|מטפלת?|לוק(?:ח|חת)|לקח(?:ה|ו)?|מבזבזת?|work|worked|saved|saves|takes)(?=[\s,])/.test(before+" ");
   const free=/(?:יש לי|פנוי|נשאר(?:ו|ות)? לי|להשקיע|להקדיש|לתת|לפנות|זמן|רוצה לעבוד|יכולה? לעבוד|I have|I can|available|free|spend)/.test(before+middle);
   if(free&&!(job&&!/יש לי|רוצה לעבוד|יכולה? לעבוד/.test(before)))found.push({value,quote:part.slice(m.index,m.index+m[0].length).trim()});
   else if(!job)unclear.push(value);
  }
 }
 const values=new Set(found.map(x=>x.value));
 if(values.size!==1||unclear.some(v=>!values.has(v)))return null;
 return found[0].value>0&&found[0].value<=100?found[0]:null;
}
