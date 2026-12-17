// Finds the thing a person says they did, inside their own text.
// Every span returned is an exact substring of that text, or null. Nothing is rewritten, scored or filled in,
// and nothing leaves the browser. When the text has no deed, or the deed is taken back, it says so and stops.

const set=s=>new Set(s.trim().split(/\s+/));
const map=s=>new Map(s.trim().split(/\s+/).map(x=>x.split(":")));
export const MAX_WORDS=22;

// Words that end like a first-person verb and are not one.
const NOUNS=set("ביתי אמיתי איתי אשתי חברתי כיתתי קבוצתי משפחתי מחלקתי שנתי עונתי עבודתי דעתי עומתי יצירתי מערכתי ממשלתי תזונתי נקודתי שכבתי הדרגתי תרופתי עובדתי סביבתי בעייתי חווייתי תעשייתי תכליתי תדמיתי תקופתי תנועתי מידתי עדתי שיטתי נשמתי דירתי סבתי דודתי כלתי מכונתי תוכניתי חשיבתי ראייתי חקלאתי קהילתי תקשורתי מסורתי שגרתי ממלכתי אבטחתי תבניתי השוואתי אווירתי תודעתי תוצאתי יחידתי הנהלתי ביקורתי נישתי בחינתי מטרתי כוונתי תפיסתי תחושתי ידיעתי גישתי שפתי תלמידתי לקוחתי משמרתי מנהלתי עמיתתי שכנתי נכדתי גיסתי מסעדתי ומתי ממתי");
// First-person verbs that are not something a person made, changed or gave.
const NOT_DOING=set("הייתי רציתי חשבתי למדתי סיימתי עבדתי ישבתי שמעתי קיבלתי ראיתי צפיתי ידעתי הבנתי הרגשתי נהניתי אהבתי קיוויתי קוויתי הגעתי עברתי הלכתי באתי חזרתי החלטתי קניתי רכשתי שילמתי השתתפתי חיפשתי ניסיתי שאלתי אמרתי דיברתי סיפרתי עניתי פניתי הצעתי ביקשתי גיליתי מצאתי חסכתי יכולתי הספקתי קראתי עזבתי פרשתי יצאתי ילדתי חליתי חיכיתי פחדתי גרתי גדלתי שכחתי זכרתי האמנתי זכיתי הפסדתי הרווחתי הסכמתי סירבתי פגשתי הכרתי הקשבתי השקעתי טסתי טיילתי שירתתי עסקתי שהיתי חוויתי חוותי חששתי סבלתי שנאתי העדפתי בחרתי הופעתי הפסקתי פספסתי איבדתי הבטחתי שקלתי חלמתי תהיתי צברתי הוכשרתי הוסמכתי קודמתי מוניתי פוטרתי שובצתי השתמשתי השתכנעתי שמחתי כעסתי בכיתי צחקתי ישנתי שתיתי אכלתי רצתי טעיתי קוויתי היססתי דאגתי לקחתי עמדתי טענתי");
// These count only with an action after them: "התחלתי לרשום".
const STARTERS=set("התחלתי הצלחתי המשכתי");
// A deed, but a thin one when little is said after it, or a role and not an act.
const THIN=set("עזרתי סייעתי תמכתי טיפלתי עשיתי נתתי");
const ROLE=set("ניהלתי הובלתי ריכזתי תפעלתי");
const PASSIVE_OK=set("התקנתי התאמתי נתתי נהגתי נעלתי נטעתי");
// Verbs whose first letter is the root letter ש, so it is not "that I".
const SH_ROOT=set("שיניתי שלחתי שמתי שכנעתי שיכנעתי שיפרתי שיפצתי שרטטתי שירטטתי שידרגתי שדרגתי שמרתי שילבתי שאלתי שחזרתי שיחזרתי שכפלתי שיכפלתי שיתפתי שיווקתי שירתתי שמעתי שתלתי שילמתי שיבצתי שקלתי שברתי שרתי שטפתי שזרתי שיקפתי שרדתי שהיתי שכחתי שכרתי שיחקתי שוחחתי שיחררתי שחררתי שינעתי שמחתי שתיתי שנאתי שיקמתי שיננתי");
// Infinitives the spelling rules below do not reach.
const INFINITIVE=map("בניתי:לבנות בנתי:לבנות עשיתי:לעשות הכנתי:להכין הקמתי:להקים התקנתי:להתקין התאמתי:להתאים הפקתי:להפיק הובלתי:להוביל הצגתי:להציג הגשתי:להגיש השקתי:להשיק הבאתי:להביא הפכתי:להפוך הנחיתי:להנחות הרציתי:להרצות השוויתי:להשוות השוותי:להשוות ליוויתי:ללוות ליוותי:ללוות הוספתי:להוסיף הורדתי:להוריד הצלתי:להציל הסרתי:להסיר העליתי:להעלות הראיתי:להראות יצרתי:ליצור ייעצתי:לייעץ יעצתי:לייעץ ייצרתי:לייצר ייבאתי:לייבא תכננתי:לתכנן תכנתתי:לתכנת תרגמתי:לתרגם תפעלתי:לתפעל תחזקתי:לתחזק תמללתי:לתמלל שדרגתי:לשדרג פרסמתי:לפרסם ארגנתי:לארגן אירגנתי:לארגן איירתי:לאייר תיאמתי:לתאם גישרתי:לגשר נתתי:לתת שמתי:לשים ציירתי:לצייר צילמתי:לצלם קידדתי:לקודד קצצתי:לקצץ שכנעתי:לשכנע סייעתי:לסייע גייסתי:לגייס כיוונתי:לכוון כיילתי:לכייל מיינתי:למיין ניגנתי:לנגן ראיינתי:לראיין טיילתי:לטייל שוחחתי:לשוחח סרקתי:לסרוק שמרתי:לשמור");
// What "we did" looks like, only for verbs that are clearly deeds.
const WE=map("בנינו:לבנות כתבנו:לכתוב יצרנו:ליצור עיצבנו:לעצב פיתחנו:לפתח הקמנו:להקים סידרנו:לסדר שינינו:לשנות שיפרנו:לשפר לימדנו:ללמד הדרכנו:להדריך הסברנו:להסביר העברנו:להעביר ניסחנו:לנסח תרגמנו:לתרגם ערכנו:לערוך צילמנו:לצלם הפקנו:להפיק ניהלנו:לנהל ריכזנו:לרכז תיאמנו:לתאם בדקנו:לבדוק השווינו:להשוות מיפינו:למפות אספנו:לאסוף סיכמנו:לסכם רשמנו:לרשום הגדרנו:להגדיר הטמענו:להטמיע חיברנו:לחבר הפעלנו:להפעיל שיפצנו:לשפץ החלפנו:להחליף חילקנו:לחלק איחדנו:לאחד פרסמנו:לפרסם הכשרנו:להכשיר הוספנו:להוסיף קיצרנו:לקצר צמצמנו:לצמצם פתחנו:לפתוח השקנו:להשיק עשינו:לעשות");
// What a person does now. The second list is also a job title, so it needs an object with "את".
const NOW=map("עוזר:לעזור עוזרת:לעזור מכין:להכין מכינה:להכין מתקן:לתקן מתקנת:לתקן מלמד:ללמד מלמדת:ללמד בונה:לבנות כותב:לכתוב כותבת:לכתוב מסדר:לסדר מסדרת:לסדר מארגן:לארגן מארגנת:לארגן מסביר:להסביר מסבירה:להסביר שולח:לשלוח שולחת:לשלוח מעדכן:לעדכן מעדכנת:לעדכן משווה:להשוות מראה:להראות מקריא:להקריא מקריאה:להקריא מבשל:לבשל מבשלת:לבשל אופה:לאפות תופר:לתפור תופרת:לתפור מצלם:לצלם מצלמת:לצלם מקליט:להקליט מקליטה:להקליט מעביר:להעביר מעבירה:להעביר מתאם:לתאם מתאמת:לתאם בודק:לבדוק בודקת:לבדוק מזמין:להזמין מזמינה:להזמין מתחזק:לתחזק מתחזקת:לתחזק מתקין:להתקין מתקינה:להתקין אוסף:לאסוף אוספת:לאסוף ממיין:למיין ממיינת:למיין מסכם:לסכם מסכמת:לסכם מנסח:לנסח מנסחת:לנסח מגדל:לגדל מגדלת:לגדל מחליף:להחליף מחליפה:להחליף מוביל:להוביל מובילה:להוביל מפעיל:להפעיל מפעילה:להפעיל מייעץ:לייעץ מייעצת:לייעץ מלווה:ללוות מקליד:להקליד מקלידה:להקליד מנקה:לנקות מצייר:לצייר מציירת:לצייר מפרסם:לפרסם מפרסמת:לפרסם מסיע:להסיע מסיעה:להסיע משפץ:לשפץ משפצת:לשפץ מרכיב:להרכיב מרכיבה:להרכיב מסייע:לסייע מסייעת:לסייע יוצר:ליצור יוצרת:ליצור רושם:לרשום רושמת:לרשום עושה:לעשות מגהץ:לגהץ מגהצת:לגהץ סורג:לסרוג סורגת:לסרוג רוקמת:לרקום צובע:לצבוע צובעת:לצבוע מאפר:לאפר מאפרת:לאפר מתמלל:לתמלל מתמללת:לתמלל מחבר:לחבר מחברת:לחבר מחלק:לחלק מחלקת:לחלק משחזר:לשחזר משחזרת:לשחזר מפעילה:להפעיל מגיה:להגיה עונה:לענות מטפח:לטפח מטפחת:לטפח גוזם:לגזום שוזר:לשזור שוזרת:לשזור מקשר:לקשר מקשרת:לקשר מתעד:לתעד מתעדת:לתעד");
const JOB=map("מנהל:לנהל מנהלת:לנהל מפתח:לפתח מפתחת:לפתח מעצב:לעצב מעצבת:לעצב מתרגם:לתרגם מתרגמת:לתרגם עורך:לערוך עורכת:לערוך מדריך:להדריך מדריכה:להדריך מרכז:לרכז מרכזת:לרכז מגייס:לגייס מגייסת:לגייס מאמן:לאמן מאמנת:לאמן מטפל:לטפל מטפלת:לטפל מפיק:להפיק מפיקה:להפיק מתכנן:לתכנן מתכננת:לתכנן מתפעל:לתפעל מתפעלת:לתפעל");
// Also a noun (a notebook, a department, a season), so it counts only after "אני".
const ALSO_NOUN=set("מחברת מכינה מחלקת מגדל עונה");
const BETWEEN=set("גם פשוט בעיקר כרגע עדיין בדרך כלל כל יום שבוע בוקר ערב זה זו זאת מי היחיד היחידה תמיד לפעמים היום כבר רק עכשיו");
const ENGLISH=map("made:make built:build wrote:write taught:teach led:lead ran:run set:set drew:draw created:create designed:design organized:organize organised:organise helped:help trained:train automated:automate translated:translate edited:edit fixed:fix launched:launch managed:manage planned:plan prepared:prepare developed:develop improved:improve reduced:reduce opened:open mapped:map recorded:record documented:document coached:coach sewed:sew painted:paint repaired:repair replaced:replace simplified:simplify collected:collect compared:compare");
const ENGLISH_NOT=set("worked learned learnt wanted finished studied attended tried used needed liked loved enjoyed moved joined graduated completed watched asked talked applied lived started decided received watched hoped planned-to listened called");
const COURSE=/^[הבל]?(?:קורס(?:ים)?|תואר|הסבה|צבא|שירות|התמחות|הכשרה|לימודים|סטאז'?|דוקטורט|מילואים|השתלמות|בגרות|מכינה|טיול|קניות|ספורט|כושר|דיאטה|הפסקה|טעות|טעויות|סדנה|סדנת|וובינר)$/;
const LIFE=new Map([["שיניתי",/^(?:קריירה|מקצוע|כיוון|תחום|עבודה|דירה|דעה)$/],["החלפתי",/^(?:קריירה|מקצוע|תחום|עבודה|עבודות|דירה)$/],["גידלתי",/^(?:ילדים|ילד|ילדה|בנים|בנות|משפחה|שלושה|ארבעה|שני|שתי)$/],["הקמתי",/^(?:עסק|משפחה|בית)$/],["פתחתי",/^(?:עסק|חברה)$/]]);
const PRONOUN=set("את זה זאת אותו אותה אותם אותן כזה כזאת גם פעם");
const BACK=/^ו?(?:אותו|אותה|אותם|אותן|בו|בה|בהם|בהן|לפיו|לפיה|ממנו|ממנה|איתו|איתה|עליו|עליה|בעזרתו|בעזרתה)$/;
const AFTER=/^(?:אחריו|אחריה|אחריהם|אחריהן)$/;
const FILLER=set("כבר איזה פעם בערך גם ממש פשוט");
const NEGATION=set("לא ולא שלא טרם מעולם בלי");
const OPENERS=set("מאז עכשיו בסוף כך ככה לכן היום אז פתאום זה זהו הם הן הוא היא כולם כולן אנשים כבר אף אני חסכתי חסכנו הפסקתי הפסקנו הרווחתי הרווחנו קיבלנו");
const RESULT=/^[וש]{0,2}(?:מאז|ירד(?:ה|ו)?|עלתה|עלו|התקצר(?:ה|ו)?|קטנו|גדלו|נגמר(?:ה|ו)?|הפסיק(?:ה|ו)?|הפסק(?:נו|תי)|חסכ(?:ה|ו|תי|נו)|חסך|פחות|יותר|לבד|הוכפל(?:ה|ו)?|השתפר(?:ה|ו)?|נעלמ(?:ה|ו)|נעלם|נפתר(?:ה|ו)?|הצליח(?:ה|ו)?|ביקש(?:ה|ו)?|[\p{L}-]*\d+%)$/u;
// What somebody else did next. After "ו" it opens a new part of the sentence: "ו-זמן ההמתנה ירד".
const NEXT=/^(?:ירד(?:ה|ו)?|עלה|עלתה|עלו|העל(?:ה|תה|ו)|התקצר(?:ה|ו)?|נגמר(?:ה|ו)?|הפסיק(?:ה|ו)?|התחיל(?:ה|ו)|הצליח(?:ה|ו)?|קיבל(?:ה|ו|נו)|אמר(?:ה|ו)|ביקש(?:ה|ו)?|משתמש(?:ת|ים|ות)|השתמש(?:ה|ו)|הוכפל(?:ה|ו)?|השתפר(?:ה|ו)?|נעלמ(?:ה|ו)|נעלם|נפתר(?:ה|ו)?|מצא(?:ה|ו)|חסכ(?:ה|ו)|חזר(?:ה|ו)|עבר(?:ה|ו)|סיימ(?:ה|ו)|הזמינ(?:ה|ו)|מזמינ(?:ים|ות|ה)|מדווח(?:ת|ים|ות)|קנ(?:תה|ו)|שילמ(?:ה|ו)|uses|use|dropped|stopped|started|saved|got)$/;
const WISH=/^[וש]?(?:רוצה|מחפשת?|מקווה|אשמח|חולמת?|מתלבטת?|אולי)$/;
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
 let m=b.match(/^([א-ת])י([א-ת])י$/);if(m)return "ל"+m[1]+m[2]+"ות";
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
// A first-person past verb, with the letters joined before it. Null when the word is something else.
function pastVerb(word){
 let w=plain(word),lead=0,inner=false;
 if(!/תי$/.test(w))return null;
 if(w[0]==="ו"&&w.length>4){w=w.slice(1);lead=1;}
 if(/^כש/.test(w)){w=w.slice(2);inner=true;}
 else if(w[0]==="ש"&&!SH_ROOT.has(w)){w=w.slice(1);inner=true;}
 if(!/^[א-ת]{2,}תי$/.test(w)||/(?:^|[^ו])ותי$/.test(w))return null;
 // "בהדרכתי", "להבנתי": a joined letter before ה makes it a noun.
 if(isNoun(plain(word))||/^[בלמכ]ה[א-ת]{2,}תי$/.test(w))return null;
 return {verb:w,lead,inner};
}
function isDeed(verb){
 if(NOT_DOING.has(verb))return false;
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
   if(!drop)cur.list.push(t);
  });
 });
 return out.filter(c=>c.list.length);
}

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
function deeds(c){
 const out=[],list=c.list;
 list.forEach((t,k)=>{
  const v=pastVerb(t.w),next=list[k+1]?.w||"";
  if(v){
   if(negated(list,k))return;
   if(STARTERS.has(v.verb)){if(/^ל[א-ת]{3,}/.test(next))out.push({k,kind:"past",verb:v.verb,lead:v.lead,inner:v.inner,starter:true});return;}
   if(!isDeed(v.verb)||(v.verb==="שמתי"&&next==="לב"))return;
   if(LIFE.get(v.verb)?.test(next))return;
   if(v.verb==="עשיתי"&&list.slice(k+1,k+4).some(x=>COURSE.test(x.w)||/^ה?עבודה$/.test(x.w)))return;
   out.push({k,kind:"past",verb:v.verb,lead:v.lead,inner:v.inner});return;
  }
  const w=plain(t.w),joined=/^ו/.test(w)&&WE.has(w.slice(1));
  if(WE.has(w)||joined){if(!negated(list,k))out.push({k,kind:"group",verb:joined?w.slice(1):w,lead:joined?1:0});return;}
  const that=/^ש/.test(w)&&(NOW.has(w.slice(1))||JOB.has(w.slice(1))),and=/^ו/.test(w)&&NOW.has(w.slice(1))&&list.slice(0,k).some(x=>/^ו?אני$/.test(x.w)),now=that||and?w.slice(1):w;
  if(NOW.has(now)||JOB.has(now)){
   let a=k-1;while(a>=0&&k-a<=3&&BETWEEN.has(list[a].w))a--;
   const me=a>=0&&/^[ו]?אני$/.test(list[a].w),first=k===0&&!that&&!ALSO_NOUN.has(now);
   if(!me&&!and&&!(first&&(c.opening||c.me)))return;
   if(now==="עושה"&&list.slice(k+1,k+4).some(x=>COURSE.test(x.w)||/^(?:ה?עבודה|זה|זאת|חיים|כיף)$/.test(x.w)))return;
   if(JOB.has(now)&&!list.slice(k+1,k+5).some(x=>x.w==="את"))return;
   out.push({k,kind:"now",verb:now,lead:and?1:0,from:me?a:k,inner:that});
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
  }
 }
 return null;
}

function span(text,all,ci,d){
 const c=all[ci],list=c.list;let start=d.from??d.k,end=d.k;
 for(let n=d.k+1;n<list.length&&n-d.k<MAX_WORDS;n++){
  const v=pastVerb(list[n].w);
  if(v&&!v.inner)break;
  if(/^ו/.test(list[n].w)&&(WE.has(plain(list[n].w).slice(1))||d.kind==="now"&&NOW.has(plain(list[n].w).slice(1))))break;
  end=n;
 }
 let last=list[end],count=end-d.k,next=ci+1;
 while(count<2&&end===list.length-1&&all[next]&&all[next].s===c.s&&!/^ו/.test(all[next].list[0].w)&&!deeds(all[next]).length){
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

function isChange(c,same){
 const list=c.list,first=list[0].w;
 if(list.some(t=>WISH.test(t.w)))return false;
 const verbs=list.map(t=>pastVerb(t.w)).filter(v=>v&&!v.inner);
 const own=verbs.some(v=>isDeed(v.verb)&&!STARTERS.has(v.verb));
 const since=list.some(t=>/^[וש]{0,2}מאז$/.test(t.w));
 if(own&&!since)return false;
 if(list.some((t,k)=>RESULT.test(t.w)&&!(/^(?:יותר|פחות)$/.test(t.w)&&/^מ-?\d/.test(list[k+1]?.w||""))))return true;
 if(list.some((t,k)=>/^[ו]?(?:חצי|שליש|רבע|פי)$/.test(t.w)&&!TIME.test(list[k+1]?.w||"")))return true;
 if(list.some((t,k)=>t.w==="כבר"&&list[k+1]?.w==="לא"))return true;
 if(list.some((t,k)=>t.w==="בזמן"&&!/^ש/.test(list[k+1]?.w||"")))return true;
 if(/^ו?(?:עכשיו|היום|בסוף)$/.test(first)&&!/^אני$/.test(list[1]?.w||"")&&list.length>2)return true;
 if(/^(?:now|since|fewer|less)$/i.test(first)||list.some(t=>/^(?:dropped|stopped|saved|fewer|faster|doubled)$/i.test(t.w)))return true;
 if(same&&!verbs.length&&list.length>1&&(NEXT.test(list[1].w)||/^ו/.test(first)&&list.slice(1,5).some(t=>NEXT.test(t.w))))return true;
 return same&&/^ו/.test(first)&&list.length>1&&!verbs.length&&!/^ו?אני$/.test(first)&&list[1]?.w!=="אני";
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

// A draft of the same deed as something to offer. The person edits it; an unknown verb gives an empty draft.
function draftOf(text,c,d,s){
 if(s.onlyPronoun)return "";
 const words=s.rest.map(t=>t);
 const after=s.rest.length?text.slice(s.rest[0].i,s.to):"";
 if(d.starter)return after;
 const inf=d.english?ENGLISH.get(d.verb)||"":d.kind==="now"?NOW.get(d.verb)||JOB.get(d.verb):d.kind==="group"?WE.get(d.verb):infinitive(d.verb);
 if(!inf)return "";
 if(s.objectFirst)return [inf,text.slice(s.from,c.list[d.k].i).trim(),after].filter(Boolean).join(" ");
 let k=0;while(k<words.length&&FILLER.has(words[k].w))k++;
 return [inf,words[k]?text.slice(words[k].i,s.to):""].filter(Boolean).join(" ");
}
const PERSONAL=/^(?:שלי|שלנו|לעצמי|עצמי|אצלי|אצלנו|לי|לנו|לו|לה|להם|להן|אליי|אלי|איתי|my|our|[לבמ]?(?:אחותי|אחי|אשתי|בעלי|אמי|אבי|חברתי|חברי))$/;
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
 if(/[\s,.!?;]ו?לא (?:מחפשת?|רוצה|מעוניינת?|צריכה?)\s+(?:לעבוד|להרוויח|כסף|למכור|מזה כסף|מזה הכנסה)(?=[\s,.!?;])/.test(t))return "optout";
 return "";
}
const CORRECTED=/(?:^|[\s,])(?:בעצם|סליחה|ליתר דיוק|יותר נכון)\s*,?\s*(?:לא|זה לא|ליתר|הכנתי|בניתי|עשיתי)/;

export function readOwnCase(raw){
 const text=String(raw??""),none=reason=>({did:null,change:null,draft:"",group:false,others:[],reason});
 const stop=stopped(text);if(stop)return none(stop);
 const all=clauses(text);
 all.forEach((c,k)=>{c.opening=!all[k-1]||all[k-1].s!==c.s;c.me=c.opening?false:all[k-1].me||all[k-1].list.some(t=>/^ו?אני$/.test(t.w));});
 const quoted=reported(text),theirs=i=>quoted.some(([a,b])=>i>=a&&i<b);
 const corrected=sentences(text).findIndex(([a,b],k)=>k>0&&CORRECTED.test(text.slice(a,b)));
 const found=[];
 all.forEach((c,ci)=>deeds(c).forEach(d=>{
  if(theirs(c.list[d.k].i))return;
  const s=span(text,all,ci,d);if(!s)return;
  const change=changeAfter(text,all,ci,s);
  let rank=change?2:0;
  if(d.kind==="now")rank-=2;
  if(d.kind==="group")rank-=6;
  if(d.inner&&d.kind==="past")rank-=1;
  if(ROLE.has(d.verb))rank-=1;
  if(THIN.has(d.verb)&&s.count<3)rank-=3;
  if(corrected>0&&c.s<corrected)rank-=4;
  found.push({did:text.slice(s.from,s.to),change,draft:draftOf(text,c,d,s),group:d.kind==="group",rank});
 }));
 if(!found.length)for(const [ci,c] of all.entries()){
  const d=englishDeed(c);if(!d||theirs(c.list[d.k].i))continue;
  const s=span(text,all,ci,d);if(!s)continue;
  found.push({did:text.slice(s.from,s.to),change:changeAfter(text,all,ci,s),draft:draftOf(text,c,d,s),group:false,rank:0});
 }
 if(!found.length)return none("nothing");
 const best=found.reduce((a,b)=>b.rank>a.rank?b:a);
 const others=found.filter(x=>x!==best&&x.did!==best.did);
 const {did,change,draft,group}=best;
 return {did,change,draft,group,others:others.slice(0,3).map(({did,change,draft,group})=>({did,change,draft,group})),reason:""};
}

// Money and time the person wrote about themselves. Two different numbers, a range, a salary, a price or
// time saved are not read: an empty field is better than a wrong number in somebody's plan.
const DIGITS="(?:\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?)";
const THOUSANDS=map("שלושת:3 ארבעת:4 חמשת:5 ששת:6 שבעת:7 שמונת:8 תשעת:9 עשרת:10");
const TENS=map("עשרים:20 שלושים:30 ארבעים:40 חמישים:50 שישים:60 שבעים:70 שמונים:80 מאה:100 חמישה-עשר:15 שנים-עשר:12");
const AMOUNT="(?:("+DIGITS+")\\s*(אלף|אלפים|[kK](?![a-zA-Z]))?|(אלפיים)|("+[...THOUSANDS.keys()].join("|")+")\\s+אלפים|(עשרים|שלושים|ארבעים|חמישים|שישים|שבעים|שמונים|מאה|חמישה[- ]עשר|שנים[- ]עשר)\\s+אלף)";
const SHEKEL="(?:\\s*(?:ש[\"״'׳]{0,2}ח|שקלים|שקל|₪|NIS|ILS|shekels))?(?:\\s+(?:נטו|ברוטו|נוספים|לפחות|בערך))?";
const MONTH="(?:\\s*/\\s*חודש|\\s+(?:בחודש|לחודש|כל חודש|מדי חודש|חודשי(?:ים)?|a month|per month|monthly))";
const WANT=/(?:^|[\s,.;:(])(?:[וש]?(?:רוצה|רוצים|מחפשת?|צריכה?|חולמת?|שואפת?|מעוניינת?|אשמח|מקווה)|ה?(?:מטרה|יעד)(?: שלי)?|want|need|would like|looking|hope|goal|aim|target)(?=[\s,:])/gi;
const NOT_GOAL=/לחסוך|לקוח|תלמיד|מנוי|משתתפ|ישלמ|לשלם|לגבות|משכורת|שכר|לקחת|להשקיע|להוציא|לתרום|הלוואה|שכירות|salary|client|customer|save|charge|דולר|יורו|[$€]/;
const amountOf=m=>m[1]?Number(m[1].replace(/,/g,""))*(m[2]?1000:1):m[3]?2000:m[4]?Number(THOUSANDS.get(m[4]))*1000:Number(TENS.get(m[5].replace(" ","-")))*1000;

export function readGoal(raw){
 const text=String(raw??""),found=[];
 for(const [a,b] of sentences(text)){
  const part=text.slice(a,b),wishes=[...part.matchAll(WANT)].map(m=>m.index);
  if(!wishes.length)continue;
  const forms=[new RegExp(AMOUNT+SHEKEL+MONTH,"g"),new RegExp("(?:הכנסה|תוספת|רווח)\\s+חודשית?\\s+של\\s+"+AMOUNT+SHEKEL,"g"),new RegExp("(?:להרוויח|להכניס|להגיע)\\s+(?:כל חודש|בחודש|לחודש)\\s+(?:ל-?|עוד\\s+|לפחות\\s+)?"+AMOUNT+SHEKEL,"g")];
  for(const form of forms)for(const m of part.matchAll(form)){
   const wish=wishes.filter(i=>i<m.index+1).pop();if(wish===undefined)continue;
   const before=part.slice(wish,m.index),after=part.slice(m.index+m[0].length);
   const otherNumber=/\d/.test(before.replace(/\d+(?:\.\d+)?\s*(?:שעות|שעה|ימים|חודשים|שנים|שבועות|hours|months)/g,""))||/(?:אלף|אלפים)/.test(before)||new RegExp("(?:^|\\s)(?:או|עד|ואולי|אולי)\\s+(?:ל-?)?"+DIGITS).test(after);
   const value=amountOf(m);
   if(otherNumber||NOT_GOAL.test(before)||/(?:^|\s)(?:יותר מ-?|עד ?|מעל)$/.test(before.trimEnd()+" ".repeat(0))||/^\s*(?:מכל|לכל|ללקוח|לאדם|למשתתף|per client|from each)/.test(after)||/^\s*(?:דולר|יורו|[$€])/.test(after))return null;
   if(value<100||value>1000000)continue;
   found.push({value,quote:part.slice(m.index,m.index+m[0].length).trim()});
  }
 }
 return found.length&&new Set(found.map(x=>x.value)).size===1?found[0]:null;
}

const HOUR_WORDS=map("שלוש:3 ארבע:4 חמש:5 שש:6 שבע:7 שמונה:8 תשע:9 עשר:10 עשרים:20 שלושים:30");
export function readHours(raw){
 const text=String(raw??""),found=[];let unclear=[];
 const form=/(?:(\d{1,3}(?:\.\d+)?)\s*(?:שעות|hours)|(שלוש|ארבע|חמש|שש|שבע|שמונה|תשע|עשר|עשרים|שלושים)\s+שעות|(שעתיים)(\s+וחצי)?|(שעה)(\s+וחצי)?)((?:\s+[\p{L}'"-]+){0,4}?)\s+(?:בשבוע|לשבוע|שבועיות|כל שבוע|a week|per week|weekly)/gu;
 for(const [a,b] of sentences(text)){
  const part=text.slice(a,b);let from=0;
  for(const m of part.matchAll(form)){
   const before=part.slice(from,m.index),middle=m[7]||"";from=m.index+m[0].length;
   const value=m[1]?Number(m[1]):m[2]?Number(HOUR_WORDS.get(m[2])):m[3]?(m[4]?2.5:2):m[6]?1.5:1;
   const range=/(?:\d|שעה|שעתיים)\s*(?:[-–]|או|עד|ל-?)\s*$/.test(before)||/(?:^|\s)בין\s/.test(before);
   if(range){unclear.push(-1);continue;}
   const job=/(?:^|[\s,])[וש]?(?:עובדת?|עבדתי|משמרות?|חסכ\S*|חוסכת?|לוק(?:ח|חת)|לקח(?:ה|ו)?|מבזבזת?|work|worked|saved|saves|takes)(?=[\s,])/.test(before+" ");
   const free=/(?:יש לי|פנוי|נשאר(?:ו|ות)? לי|להשקיע|להקדיש|לתת|לפנות|זמן|רוצה לעבוד|יכולה? לעבוד|I have|I can|available|free|spend)/.test(before+middle);
   if(free&&!(job&&!/יש לי|רוצה לעבוד|יכולה? לעבוד/.test(before)))found.push({value,quote:part.slice(m.index,m.index+m[0].length).trim()});
   else if(!job)unclear.push(value);
  }
 }
 const values=new Set(found.map(x=>x.value));
 if(values.size!==1||unclear.some(v=>!values.has(v)))return null;
 return found[0].value>0&&found[0].value<=100?found[0]:null;
}
