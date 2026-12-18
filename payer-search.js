// Who already spends time or money on a problem like this one? A short search the person runs alone.
// The words are the person's own and can be edited. Nothing is searched, sent or kept until a link is pressed.
const STOP=/^(?:עם|כדי|עבור|לפי|לפני|אחרי|לאחר|מתוך|בלי|תוך|כולל|כך|ואז|אצל|מול|בתוך|במשך|שלי|שלנו|שלהם|משלו|משלה|משלהם|אשר|and|with|for)$/i;
// "כלי שלוקח את כל ההתכתבות": after the word that opens a description nothing names the thing any more.
const DESCRIBES=/^ש(?:כל|אפשר|אין|יש|לא|אני|הוא|היא|הם|הן|זה|לוקח|מוציא|עוזר|מראה|מסביר|מכין|בונה|עושה|שולח|מסדר|מחשב|נותן|אוסף|מרכז|מזכיר|בודק|עונה|כותב|מתאים|מאפשר|מציג|מלמד|קורא|מתרגם|מסכם|הופך|שומר|עובד)(?:ת|ה|ים|ות)?$/;
// A second light verb carries no subject: "לבוא לראות רכב" is about the car.
const LIGHT=/^ל(?:ראות|בדוק|עשות|תת|קבל|הכין|בחור|קנות|עזור|בנות|סדר|כתוב|הביא|מצוא|דעת|הבין)$/;
// Words nobody types into a search: somebody, something, or what a person does. With one of them inside, the field stays empty.
const NOT_A_NAME=/^(?:את|כל|אותו|אותה|אותם|אותן|איתו|איתה|איתם|איתן|להם|להן|לו|לה|זה|זאת|אני|הוא|היא|הם|הן|(?:יוצא|מקבל|יודע|לומד|מגיע|מרגיש|צריך|הולך|חוזר|לוקח|נותן|אומר|עובר|מתחיל|נשאר)(?:ת|ים|ות)?|(?:עוש|רוצ|רוא)(?:ה|ים|ות)|יכול(?:ה|ים|ות)?|צריכ(?:ה|ים|ות))$/;
const ANYTHING=/^(?:כלי|מערכת|דף|קובץ|משהו|דבר|דברים|מסמך|טבלה|תוכנה|אפליקציה|בוט|מדריך|פריט|פריטים|חומר|חומרים)$/;
// Nouns that only look like a verb or like "to somebody".
const WITH_L=/^ל(?:ימוד(?:י|ים)?|יווי|וגו|וחות|וחית|קוח(?:ות)?|חם|חמים|ינקדאין|בוש|בישה|ידים)$/;
const TO=w=>/^ל[א-ת]{3,}$/.test(w??"")&&!WITH_L.test(w);
// "המבוגרים" after "לשכנים" still says to whom. "הצעת מחיר" is a thing of its own.
const ABOUT_WHOM=w=>/^ה[א-ת]{2,}$/.test(w??"")&&!/^ה(?:צע|דרכ|רצא|סבר|כנ|גה|נחי|חזר|זמנ|תאמ|קלט|דפס|דמי|עבר|שווא|תקנ|ערכ|סכמ|סכם|פק|רשמ|קמ|פעל|טמע|תראו|דגמ)/.test(w);
const MAX=4;
// The step is also copied and downloaded, so it names the two searches and does not point at a place on the screen.
export const PAYER_STEP="חפשו רבע שעה מי כבר מוציא כסף על הבעיה הזאת: מי מוכר פתרון דומה, ומי מגייס עובד לזה. מצאתם סימן אחד? משם מתחילים. לא מצאתם? אפשר לעצור, או לשאול אדם אחד שמכיר את הקהל מה עושים היום.";
// Nobody was named yet. One person who was already helped knows more than a search, so the question comes first.
export const FIND_BUYER="שאלו אדם אחד שכבר נעזר בכם מי עוד נמצא במצב כזה. אין למי לפנות? חפשו רבע שעה מי כבר מוציא כסף על הבעיה הזאת: מי מוכר פתרון דומה, ומי מגייס עובד לזה. הלקוחות שמופיעים שם הם קהל אפשרי.";
const BACK_TO_ASKER="חזרו לאדם אחד שכבר ביקש מכם.";
const BACK_TO_PAYER="חזרו למי שכבר שילם לכם ושאלו אותו שני דברים: מה היה הכי שימושי, ומי עוד נמצא במצב כזה.";
/** The step while nobody is named: first whoever already asked or paid, by the person's own words, and only then a search. */
export function buyerStep(j){
 const asks=String(j?.asks??"").trim(),ask=" שאלו אותו מתי זה קורה לו בפעם הבאה ומה הוא צריך.";
 if(asks)return BACK_TO_ASKER+" כתבתם: «"+asks+"»."+ask;
 if(j?.paid?.quote)return BACK_TO_PAYER;
 // Somebody who was asked what people come to them for has an audience, also when they answer that they have none.
 return String(j?.askedFor??"").trim()?BACK_TO_ASKER+ask:FIND_BUYER;
}
/** What kind of step this is, or "" for a step that is not from here. The step may have a time limit written before it. */
const goesBack=next=>[BACK_TO_PAYER,BACK_TO_ASKER].some(t=>String(next??"").includes(t));
export const stepLabel=next=>{const t=String(next??"");return t.includes(PAYER_STEP)?"חיפוש קצר לבד, לפני פנייה":t.includes(FIND_BUYER)?"שאלה לאדם אחד, או חיפוש קצר לבד":goesBack(t)?"שיחה עם מי שכבר פנה אליכם":"";};
// The step names somebody who already came to them, so the screen does not say in the same breath that there is nobody to write to yet.
export const knownPerson=next=>goesBack(next)?"לא הכנו הודעה: זה אדם שכבר פנה אליכם. אפשר לשאול אותו את זה בטלפון או בהודעה, במילים שלכם.":"";
// Checked by hand on 17.12.2026: a job board searched with a person's own words answers with everything or with nothing,
// so the two links go to a general search. A request for help sits inside groups that no link can open.
export const SIGNS=[
 {id:"sell",name:"מי כבר מוכר פתרון דומה",add:"שירות לעסקים",means:"אם מופיעים שם לקוחות, מישהו כבר קונה. אלה האנשים שכדאי להבין מה חסר להם."},
 {id:"hire",name:"מי מגייס עובד לזה",add:"דרושים",means:"עסק מוציא על זה שכר. עוד לא ידוע אם יקנה שירות מבחוץ."},
];
export const ASKED="הסימן החזק ביותר: אדם שמבקש עזרה בזה בקבוצה מקצועית. חפשו שם את אותן מילים, וענו לו רק אם מותר בקבוצה.";
/** Up to four words that name the thing itself: no opening verb, nothing after the first joining word. Words nobody would search for give an empty field. */
export function searchWords(direction){
 const first=String(direction??"").split(/[,.;:\n]/)[0].replace(/[«»"“”()]/g," ").trim().split(/\s+/).filter(Boolean);
 if(first.length>1&&TO(first[0]))first.shift();
 if(first[0]==="את")first.shift();
 if(first.length>1&&LIGHT.test(first[0]))first.shift();
 // "להכין להורים ערכה", "לכתוב לכל לקוח מילון מונחים": for whom it is made does not name the thing.
 for(let left=3;left&&first.length>1&&(first[0]==="לכל"||TO(first[0]));left--){first.splice(0,first[0]==="לכל"?2:1);while(first.length>1&&ABOUT_WHOM(first[0]))first.shift();if(first[0]==="של")first.splice(0,2);}
 if(first.length>1&&/^(?:את|כל)$/.test(first[0]))first.shift();
 const out=[];
 for(const word of first){if(out.length===MAX||(out.length&&(STOP.test(word)||DESCRIBES.test(word))))break;out.push(word);}
 while(out.length>1&&/^(?:של|על|את|ה|ב|ל)$/.test(out.at(-1)))out.pop();
 return out.some(w=>NOT_A_NAME.test(w))||out.length===1&&ANYTHING.test(out[0])?"":out.join(" ");
}
/** @returns {string} an address for one sign, or "" when there are no words to look for */
export function searchLink(words,sign){
 const clean=String(words??"").replace(/\s+/g," ").trim().slice(0,80);
 return clean?"https://www.google.com/search?q="+encodeURIComponent(clean+" "+sign.add):"";
}
// A kind of place or work the person named, and who runs the same kind elsewhere. One word is a reason to ask there. It says nothing about demand.
const NAMES=w=>new RegExp("(?:^|[\\s,(\"«])[ושמכלבה]{0,3}("+w+")(?=[\\s,.:;)\"»]|$)");
const ELSEWHERE=[
 ["מרפאת שיניים","מי שמנהל מרפאת שיניים אחרת"],
 ["מרפאה|מרפאות","מי שמנהל מרפאה פרטית"],
 ["מחלקה פנימית|אחות בפנימית|אחות מוסמכת|אחות ראשית|בית חולים|בית החולים|העברת משמרת|העברת משמרות","מי שאחראי על הצוות בבית אבות או בדיור מוגן"],
 ["מוקד שירות|מוקד תמיכה|מוקד טלפוני|מנהל מוקד|מנהלת מוקד|נציגי שירות|נציגים|נציגות","מי שמנהל מוקד שירות אחר"],
 ["תלושים|תלושי שכר|חשבת שכר|חשב שכר|משכורות","בעל עסק קטן שמשלם משכורות"],
 ["עובדים חדשים|משאבי אנוש|קליטת עובדים","מי שקולט עובדים בעסק קטן"],
 ["קבלני משנה|קבלן שיפוצים|אתר בנייה|אתרי בנייה","קבלן שעובד עם כמה קבלני משנה"],
 ["מורה דרך|תיירים|סיורים מודרכים|סיור לקבוצה|סיורים לקבוצות|טיולים מאורגנים|מדריך טיולים|מדריכת טיולים","מי שמארגן טיולים לקבוצות"],
 ["תלמידים|בגרות|שיעורים פרטיים","הורים לתלמידים באותו גיל"],
 ["גן ילדים|גננת","מי שמנהל גן ילדים פרטי"],
 ["הנהלת חשבונות|חשבוניות","משרד הנהלת חשבונות קטן"],
 ["עורכי דין|עורכת דין|עורך דין","משרד עורכי דין קטן"],
 ["חנות|חנויות","בעל חנות"],
 ["מסעדה|בית קפה|קייטרינג","מי שמנהל מסעדה או בית קפה"],
 ["עמותה","מי שמנהל עמותה קטנה"],
 ["מלון|צימר","מי שמנהל צימר או מלון קטן"],
 ["חתונות|הפקת אירועים|מפיק אירועים|מפיקת אירועים|אולם אירועים","מי שמפיק אירועים קטנים"],
].map(([w,who])=>[NAMES(w),who]);
/** @returns {{word:string,who:string}[]} at most two, each with the person's own word it came from; the same place said twice counts once */
export function likePlaces(text){
 const t=String(text??""),out=[];
 for(const [word,who] of ELSEWHERE){const m=t.match(word);if(m&&out.length<2&&!out.some(x=>x.word.slice(0,4)===m[1].slice(0,4)))out.push({word:m[1],who});}
 return out;
}
let uid=0;
/** @param {{direction:string,open?:boolean}} options */
export function renderPayerSearch(parent,{direction,open=false}){
 const add=(tag,text,host,css="")=>{const node=document.createElement(tag);node.className=css;node.textContent=text;host.append(node);return node;};
 const panel=add("details","",parent,"clarity-secondary payer-search");panel.open=open;
 add("summary","איך מוצאים מי כבר משלם על זה?",panel);
 add("p","מחפשים סימן אחד: מישהו שכבר מוציא זמן או כסף על הבעיה. בלי סימן כזה, הכיוון נשאר השערה.",panel,"small");
 const id="payer-words-"+(++uid),label=add("label","מה לחפש? שתיים עד ארבע מילים",panel);label.htmlFor=id;
 const field=add("input","",panel);field.id=id;field.type="text";field.maxLength=80;field.value=searchWords(direction);
 const list=add("ul","",panel,"payer-signs"),links=[];
 for(const sign of SIGNS){
  const row=add("li","",list),a=add("a",sign.name+" ↗",row);a.target="_blank";a.rel="noopener noreferrer";a.referrerPolicy="no-referrer";
  add("span",sign.means,row,"small");links.push([a,sign]);
 }
 const note=add("p","",panel,"small");note.setAttribute("role","status");add("p",ASKED,panel);
 const refresh=()=>{for(const [a,sign] of links){const href=searchLink(field.value,sign);if(href)a.href=href;else a.removeAttribute("href");}const text=field.value.trim()?"כל קישור פותח חיפוש בגוגל, רק עם המילים שבשדה.":"כתבו מילה אחת לפחות כדי לפתוח חיפוש.";if(note.textContent!==text)note.textContent=text;};
 field.oninput=refresh;refresh();
 add("p","לא מצאתם? זה עוד לא אומר שאין צורך. נסו את המילים שהקהל עצמו משתמש בהן.",panel,"small");
 return panel;
}
