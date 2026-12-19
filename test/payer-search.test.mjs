import test from "node:test";
import assert from "node:assert/strict";
import {buyerStep,likePlaces,searchWords,searchLink,stepLabel,SIGNS,ASKED,PAYER_STEP,FIND_BUYER} from "../payer-search.js";

test("the words to look for are the thing itself: no opening verb, nothing after the first joining word, four at most",()=>{
 for(const [direction,words] of [
  ["לבנות תהליך קליטה לעובדים חדשים עם רשימת משימות ושיחת סוף שבוע ראשון, בליווי אישי עד שמסתדרים לבד","תהליך קליטה לעובדים חדשים"],
  ["לכתוב מאגר תשובות לשאלות החוזרות, כתבנית מוכנה לשימוש","מאגר תשובות לשאלות החוזרות"],
  ["לצמצם את זמן הטיפול בפניות של לקוחות","זמן הטיפול בפניות"],
  ["להכין","להכין"],["",""],[undefined,""],
  ["סדנה","סדנה"],
 ])assert.equal(searchWords(direction),words);
});
test("a link carries only the words in the field, and without words there is no link",()=>{
 for(const sign of SIGNS){
  const url=new URL(searchLink("  תהליך   קליטה ",sign));
  assert.equal(url.origin+url.pathname,"https://www.google.com/search");
  assert.deepEqual([...url.searchParams.keys()],["q"]);
  assert.equal(url.searchParams.get("q"),"תהליך קליטה "+sign.add);
  assert.equal(searchLink("   ",sign),"");
 }
 assert.ok(searchLink("א".repeat(400),SIGNS[0]).length<700,"a long paste is cut before it goes anywhere");
});
test("no sign is called demand or a budget for an outside service",()=>{
 const all=[...SIGNS.map(s=>s.means),ASKED,PAYER_STEP,FIND_BUYER].join(" ");
 assert.doesNotMatch(all,/מובטח|בטוח|יקנו מכם|יש ביקוש|צפוי/);
 assert.match(SIGNS.find(s=>s.id==="hire").means,/עוד לא ידוע אם יקנה שירות/);
 assert.match(PAYER_STEP,/אפשר לעצור/);
 // Without an audience the people who turn up in the search are a candidate, and not a customer.
 assert.match(FIND_BUYER,/קהל אפשרי/);
});
test("an idea whom to approach starts from a place the person named, two at most, and never claims a need",()=>{
 for(const [text,word] of [["אני אחות בפנימית 11 שנה","אחות בפנימית"],["אני מזכירה במרפאת שיניים","מרפאת שיניים"],["מורה דרך 9 שנים, מאז המלחמה אין תיירים","מורה דרך"],["בניתי לוח תיאום לקבלני משנה","קבלני משנה"],["אני מנהל מוקד שירות של 12 נציגים","מנהל מוקד"]]){
  const found=likePlaces(text);assert.ok(found.length>=1&&found.length<=2,text);assert.equal(found[0].word,word);
  for(const x of found){assert.ok(text.includes(x.word),"the word is the person's own");assert.ok(!/[A-Za-z0-9]|בע"מ|צריכ|ישלמ|מחפש/.test(x.who),x.who);}
 }
 for(const text of ["אחות שלי עזרה לי לכתוב","במוקד העבודה שלי היה הלקוח","תקשורת פנימית בארגון","היו לי אירועים קשים השנה","תיאום שיפוצים בוועד הבית","האפליקציה של קופת חולים","בניתי טבלה","",undefined])assert.deepEqual(likePlaces(text),[],String(text));
 assert.equal(likePlaces("עבדתי במסעדה, בחנות, במלון ובמרפאה").length,2);
 assert.deepEqual(likePlaces("אני מזכירה במרפאת שיניים. כתבתי למרפאה הודעות תזכורת").map(x=>x.word),["מרפאת שיניים"],"the same place named twice is one idea");
});
test("words nobody would type into a search leave the field empty, and for whom it was made is not the name of the thing",()=>{
 for(const text of ["הורה יוצא עם שלושה דברים פשוטים לעשות עם הילד","לבוא איתם לראות רכב יד 2 לפני קנייה","לבנות כלי שלוקח את כל ההתכתבות עם הלקוח","לצלם כל פריט, להדביק תמונה על המדף","לבנות דף","לעזור לו"])assert.equal(searchWords(text),"",text);
 for(const [text,words] of Object.entries({"לכתוב לכל לקוח מילון מונחים":"מילון מונחים","להכין להורים ערכה לשבת":"ערכה לשבת","לבדוק הצעת מחיר של קבלן":"הצעת מחיר של קבלן","להעביר הדרכת אקסל למשרד":"הדרכת אקסל למשרד","לכתוב לשכנים המבוגרים מדריך לאפליקציה של קופת חולים":"מדריך לאפליקציה של קופת"}))assert.equal(searchWords(text),words,text);
});
test("with nobody named, the first step goes to whoever asked or paid, and only then to a search",()=>{
 const asks="עוד שלושה ביקשו ממני אותו דבר",paid={quote:"שילם לי 250 שקל",value:250};
 assert.equal(buyerStep({}),FIND_BUYER);assert.equal(buyerStep(undefined),FIND_BUYER);assert.equal(buyerStep({asks:"  "}),FIND_BUYER);
 const back=buyerStep({asks,paid}),again=buyerStep({paid});
 assert.ok(back.includes("«"+asks+"»"));assert.match(back,/^חזרו לאדם אחד שכבר ביקש מכם\./);assert.match(again,/^חזרו למי שכבר שילם לכם/);
 // Asked what people come to them for, and answered: these people are the audience. The sentence is not theirs word for word, so it is not quoted.
 const askedFor="שואלים אותי שוב ושוב איך מכינים ילד לכיתה א",come=buyerStep({askedFor});
 assert.match(come,/^חזרו לאדם אחד שכבר ביקש מכם\. שאלו אותו/);assert.doesNotMatch(come,/«/);assert.equal(buyerStep({askedFor,paid}),again);assert.equal(buyerStep({askedFor,asks}),buyerStep({asks}));
 for(const step of [back,again,come])assert.doesNotMatch(step,/250|₪|מובטח|יקנו|[!—]/);
 // The label above the step says what kind of step it is, also when a time limit was put before it.
 for(const [step,label] of [[PAYER_STEP,"חיפוש קצר לבד, לפני פנייה"],[FIND_BUYER,"שאלה לאדם אחד, או חיפוש קצר לבד"],[back,"שיחה עם מי שכבר פנה אליכם"],[again,"שיחה עם מי שכבר פנה אליכם"],[come,"שיחה עם מי שכבר פנה אליכם"]])
  for(const before of ["","הגבילו את הבדיקה הראשונה לעד שעה. "])assert.equal(stepLabel(before+step),label);
 for(const other of ["כתבו למנהלת של רשת חנויות.","",undefined])assert.equal(stepLabel(other),"");
});
