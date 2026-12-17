// The first message to one person. Built only from sentences the user wrote about their own case.
// It says nothing about the person who will read it, names no price, promises nothing, and is never sent from here.
import {personalWords,priceFree,readOwnCase,readPaid,toldOnce} from "./own-words.js";
import {basePhrase} from "./economic-scenario.js";
const trim=x=>String(x??"").replace(/\s+/g," ").trim();
const closed=x=>{const t=trim(x).replace(/[,;:\s]+$/,"");return !t?"":/[.?!…]$/.test(t)?t:t+".";};
const bare=x=>trim(x).replace(/^[«"]+|[»"]+$/g,"").replace(/[.\s]+$/,"");
const quoted=x=>"«"+bare(x)+"»";
const hebrew=x=>/[א-ת]/.test(x);
// "מתקן מחשבים לשכנים" was cut from "אני ... ומתקן": alone in a message it needs its subject back.
const NO_SUBJECT=/^(?:עוזר|עוזרת|מכין|מכינה|מתקן|מתקנת|מלמד|מלמדת|מסדר|מסדרת|מארגן|מארגנת|מעצב|מעצבת|מתרגם|מתרגמת|מדריך|מדריכה|מצלם|מצלמת|מבשל|מבשלת|כותב|כותבת|בונה|עורך|עורכת|מנהל|מנהלת|מפתח|מפתחת)(?=\s)/;
const PAST_ME=/(?:^|\s)(?:אני|[א-ת]{2,}תי)(?=[\s,.]|$)/;
// People this user already helped or worked for are addressed by that, and not as strangers.
const WARM={
 asked:{who:"מי שכבר ביקש מכם עזרה",open:"היי, ביקשת ממני פעם עזרה, ורציתי לשאול איך זה אצלך היום.",ask:"זה עדיין קורה אצלך? אם כן, אשמח לשמוע מה כבר ניסית",like:"יש אצלך היום מצב כזה: "},
 paid:{who:"מי שכבר שילם לכם על עבודה דומה",open:"היי, עשיתי בשבילך פעם עבודה דומה, ורציתי לשאול איך זה היום.",ask:"קורה אצלך שוב משהו דומה? אם כן, אשמח לשמוע מה כבר ניסית",like:"יש אצלך שוב מצב כזה: "},
};
const COLD={open:"היי,",ask:"קורה אצלך משהו דומה? אם כן, אשמח לשמוע איך זה נראה היום",like:"מוכר לך מצב כזה: "};
// "הוא ירד מזה ושילם לי": that they were paid is for the writer to know. The next person is told what came of the work.
const PAID_BY="שיל(?:ם|מה|מו)\\s+(?:לי|לנו)(?:\\s+(?:על\\s+(?:זה|כך)|יפה|בזמן|מראש|במזומן))?[.]?$";
const ONLY_PAYMENT=new RegExp("^(?:[^\\s,]+\\s+){0,2}"+PAID_BY),AND_PAID=new RegExp(",?\\s+ו(?:(?:הוא|היא|הם|הן)\\s+)?"+PAID_BY);
const unpaid=x=>{const s=trim(x);return ONLY_PAYMENT.test(s)?"":s.replace(AND_PAID,"");};
const CLOSE=". מתאים לדבר עשר דקות, או לענות לי כאן בקצרה?";
// The deed with its change, or what people come for. Empty when neither was written in Hebrew.
function storyOf({did="",change="",askedFor="",told=""}){
 // A sum somebody once paid is not a price for the next person, and nobody opens a message with it.
 did=priceFree(toldOnce(did,told));change=unpaid(priceFree(change));askedFor=priceFree(askedFor);let deed=hebrew(trim(did))?trim(did):"";
 if(NO_SUBJECT.test(deed)&&!PAST_ME.test(deed))deed="אני "+deed;
 return {deed,story:deed?[closed(deed),hebrew(trim(change))?closed(change):""].filter(Boolean).join(" "):hebrew(trim(askedFor))?closed(askedFor):""};
}
// How it was before, as the writer's own past. "היא נלחצה ולא הספיקה" is already in the past and is told as people tell it.
// "תלמידים נלחצים" or a bare "חוסר סדר" would not read after "לפני כן", so those keep a frame and stay in quotation marks.
const IN_PAST=/(?:^|[\s,])(?:לא |ה|ש|ו|וש)?(?:היה|היו|הייתה|היתה|הייתי|היינו|ידע|ידעה|ידעו|ידענו|עזב|עזבה|עזבו|ענה|ענתה|ענו|חיכו|חיכתה|חיכה|שכח|שכחו|קלט|קלטה|קלטו|נעלמו|הגיע|הגיעו|הלך|הלכו|עשה|עשתה|עשו|כתבו|כתב|חיפשו|חיפש|התבלבלו|פספסו|פיספסו|איחרו|טעו|ביטלו|נפלו|נתקעו|נתקע|נלחצה|נלחצו|הספיקה|הספיקו|הספיק|הפסידו|התלוננו|בזבזו|ביזבזו|לקח|לקחה|לקחו|שאלו|קיבלו|הבינו|הצליחו|כתבה|כתבתי|קיבל|קיבלה|הבין|הבינה|הצליח|הצליחה|איחר|איחרה|שילמו|שילם|שילמה|ביטל|ביטלה|קרה|קרו|עבד|עבדה|עבדו|חזרו|חזר|יצא|יצאה|יצאו|נתן|נתנה|נתנו|רצה|רצתה|רצו|אמר|אמרה|אמרו|ניסה|ניסתה|ניסו|עמד|עמדה|עמדו|מצא|מצאה|מצאו|זכר|זכרה|זכרו|קנו|קנה|קנתה|כעסו|ויתרו|הפסיקו|הזמינו|הופיעו|נפל|נפלה|נשאר|נשארה|נגמר|נגמרה|הת[א-ת]{3,5}ו|נ[א-ת]{3}ו)(?=[\s,.]|$)/;
const ALREADY_BEFORE=/^(?:לפני (?:כן|זה)|קודם|עד אז|בעבר)(?=[\s,])/;
const wasLike=(deed,pain)=>{
 const s=bare(pain);if(!deed)return "זה נשמע בדרך כלל כך: «"+s+"». ";
 return IN_PAST.test(s)?(ALREADY_BEFORE.test(s)?"":"לפני כן ")+closed(s)+" ":"לפני כן המצב היה כזה: «"+s+"». ";
};
/**
 * @param {object} o
 * @param {string|null} [o.demand] what already happened with people from this audience: unknown, known, asked, paid
 * @param {string} [o.did] what the user did, in their words
 * @param {string} [o.change] what happened after it, in their words
 * @param {string} [o.askedFor] a whole sentence on what people come to the user for; used only when there is no deed
 * @param {string} o.pain the situation, as the user worded or confirmed it
 * @param {boolean} [o.own] the situation is what was hard in the user's own case, so it is told as theirs and never as the reader's
 * @returns {{next:string|null,msg:string,story:string}} story is the part that came from the user's own text
 */
export function firstMessage({demand=null,did="",change="",askedFor="",pain,own=false}){
 const way=Object.hasOwn(WARM,demand??"")?WARM[demand]:null,say=way||COLD,{deed,story:told}=storyOf({did,change,askedFor,told:own?pain:""});
 // Someone who already paid or asked knows what it was about. Telling it again would read as a message sent to many.
 const story=demand==="paid"||way&&!deed?"":told;
 const before=own&&!!story,[question,rest]=[say.ask.slice(0,say.ask.indexOf("?")+1),say.ask.slice(say.ask.indexOf("?")+1)];
 const middle=before?wasLike(deed,pain)+question:say.like+quoted(pain)+"?";
 return {
  next:way?"בררו צורך אמיתי בשיחה, קודם עם "+way.who+". הטיוטה כאן מנוסחת אליו. אם אתם פונים לאדם אחר, שנו את הפתיחה.":null,
  msg:[say.open,story,middle+rest+(deed&&story?", ולספר לך מה עשיתי":"")+CLOSE].filter(Boolean).join(" "),
  story,
 };
}

// The offer is spelled out only when the story does not already say it: there is no deed, or the person worded the offer differently.
const offerNotTold=(deed,offer)=>{const base=basePhrase(offer);return !base||(deed&&readOwnCase(closed(deed))?.draft===base)?"":base;};
/**
 * To someone who can introduce the user, and not to the buyer. Says who is looked for, and asks to check with them first.
 * @param {object} o as in firstMessage, and `buyer`: the audience in the user's words
 */
export function introMessage({did="",change="",askedFor="",pain,own=false,buyer="",offer=""}){
 const {deed,story}=storyOf({did,change,askedFor,told:own?pain:""}),spell=offerNotTold(deed,offer);
 return {next:null,story,msg:["היי,",story,own&&story?wasLike(deed,pain)+"עולה לך מישהו שזה קורה אצלו היום?":"עולה לך מישהו שמכיר מצב כזה: "+quoted(pain)+"?",
  spell?"מה שאני רוצה להציע: "+closed(spell):"",trim(buyer)?"חשבתי על: "+closed(buyer):"","אם כן, אפשר לשאול אותו קודם אם מתאים לו שנכיר."].filter(Boolean).join(" ")};
}
// A small first job for someone who reported the need. The way the user chose decides how it is put.
const TRY={for:"אשמח לעשות משהו דומה גם אצלך",with:"אשמח לעשות את זה גם אצלך, יחד איתך",ready:"אפשר לנסות אצלך גרסה מוכנה של זה"};
/**
 * The draft once the user can offer. Opens with the same story as the first message; the offer is spelled out only when the user worded it
 * differently from the deed. The price is there only if the user wrote one in the price field.
 * @param {object} o as in firstMessage, and `offer`: what is offered, `way`: for, with or ready, `price`: the user's own words
 */
export function pilotMessage({did="",change="",pain,own=false,offer="",way="",price=""}){
 const {deed,story}=storyOf({did,change,told:own?pain:""});if(!deed)return null;
 const spell=offerNotTold(deed,offer),small=Object.hasOwn(TRY,way)?TRY[way]:TRY.for;
 return {next:null,story,msg:["היי,",story,own?wasLike(deed,pain).trim():COLD.like+quoted(pain)+"?",
  spell?"ההצעה שלי: "+closed(spell)+" אפשר להתחיל בקטן.":small+", בקטן, כדי לראות אם זה עוזר.",
  trim(price)?"המחיר: "+closed(price):"","מתאים לדבר על מקרה אחד, ולסכם מה כלול?"].filter(Boolean).join(" ")};
}
// The sentence this person chose on the first screen, or one found in the case they reported. Never a sentence of ours.
function told(j,basis){
 if(j.uxProvenance==="own"&&trim(j.action))return {did:j.action,change:j.after};
 const read=trim(basis)?readOwnCase(basis):null;return {did:read?.did||"",change:read?.change||""};
}
/**
 * The draft for the step the journey chose.
 * @param {object} j journey state
 * @param {object} o `basis`: the case this person reported; `mode`: discovery, intro or pilot; `older`: the draft the journey already had
 */
export function messageFor(j,{basis="",mode="discovery",older=""}={}){
 const own=j.uxProvenance==="own",{did,change}=told(j,basis);
 const o={demand:j.demand,did,change,askedFor:own?j.askedFor:"",pain:j.pain,own:own&&!!trim(j.before)&&trim(j.before)===trim(j.pain)};
 if(mode==="pilot")return pilotMessage({...o,offer:j.deliverable,way:j.econ?.way,price:j.price})||{next:null,story:"",msg:older.replace("אני בוחן/ת פיילוט קטן","יש לי הצעה לפיילוט קטן")};
 return mode==="intro"?introMessage({...o,buyer:j.buyer,offer:j.deliverable}):firstMessage(o);
}
// Words that say the case happened at someone's workplace. The line they add is a condition, not a claim.
const AT_WORK=/(?:^|[\s,("«])[ושמ]?(?:ה?מעסיק(?:ה|ים)?|כשכיר(?:ה)?|שכיר(?:ה)?|בחבר(?:ה|ות|ת)|החברה|[בה]{0,2}(?:ארגון|משרד|צוות|מחלקה|מפעל|עמותה|עירייה|בנק|עבודה|רשת|מרפאה|מרפאת|קופת|מוקד|מלון|מסעדה|גן|מכללה|אוניברסיטה|משמרת|בית(?:\s|-)ה?ספר|בית(?:\s|-)ה?חולים)|אצלנו|משאבי אנוש|עובדים חדשים|לעובדים|חצי משרה|משרה (?:מלאה|חלקית)|הנהלה|ה(?:מנהל|בוס)(?:ת|ית)? שלי)(?=[\s,.:;)"»]|$)/;
// "בניתי להם טבלה": the person who reads the message was told nothing before it, so the word points at nobody.
const POINTS=/^(?:[^\s,.]+\s+){0,2}(להם|להן|לו|לה|אותם|אותן|אותו|אותה|איתם|איתן|איתו|איתה|אצלם|אצלן|אצלו|אצלה)(?=[\s,.:;]|$)/;
/**
 * What to check before sending, for the lines under the draft.
 * @param {string} story the part of the draft that came from the person's own text
 * @param {string} source everything they wrote
 */
// Words that mean the person who writes. In a message signed by them these are clear, so they are not given as an example of somebody else's details.
const WRITER=/^ו?ש?(?:אני|לי|שלי|אצלי|לעצמי|עצמי|אליי|אלי|איתי|לנו|שלנו|אצלנו)$/;
export const madeAtWork=text=>AT_WORK.test(String(text??""));
export function draftNotes(story,source=""){
 const own=story?personalWords(story).filter(w=>!WRITER.test(w)):[],paid=readPaid(source);
 return [...(story?["המשפטים הראשונים לקוחים מהטקסט שלכם. לפני ששולחים, בדקו שאין בהם שם או פרט של אדם אחר"+(own.length?", למשל "+own.map(w=>"«"+w+"»").join(", "):"")+"."]:[]),
  ...(POINTS.test(story)?["לא ברור למי או למה הכוונה במילה «"+story.match(POINTS)[1]+"». כדאי לכתוב במקומה תפקיד, סוג עסק או שם של כלי."]:[]),
  ...(paid&&story?["הסכום שכתבתם שקיבלתם לא נכנס לטיוטה. מחיר אומרים אחרי שברור מה צריך ובאיזה היקף."]:[]),
  ...(madeAtWork(source)?["אם בניתם את זה בעבודה, בדקו בחוזה שלכם שמותר לכם להציע את זה לאחרים, ואל תעבירו חומרים של המעסיק."]:[])];
}
