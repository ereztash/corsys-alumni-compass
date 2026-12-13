import test from "node:test";
import assert from "node:assert/strict";
import { groundedQuote, toItems } from "../api/_lib/engine.js";

// Constructed contrasts; regression fixtures, not independent generalization evidence.
const cases = [
  [
    "example",
    "למדתי בקורס. כתבתי מדריך קליטה זה רק משפט לדוגמה שהמורה ביקשה שנכתוב.",
    "כתבתי מדריך קליטה",
    false
  ],
  [
    "retraction",
    "כתבתי מדריך קליטה לנציגים. בהמשך הבנתי שלא אני כתבתי אותו, רק קראתי אותו.",
    "כתבתי מדריך קליטה לנציגים",
    false
  ],
  [
    "conditional",
    "אם הייתי כותבת מדריך קליטה לנציגים הייתי חוסכת זמן.",
    "כותבת מדריך קליטה לנציגים",
    false
  ],
  [
    "rehearsal",
    "הכנתי מדריך לנציגים רק בתרגיל בקורס, לא בעבודה אמיתית.",
    "הכנתי מדריך לנציגים",
    false
  ],
  [
    "reported",
    "הלקוחה אמרה לי: כתבתי מדריך קליטה לנציגים.",
    "כתבתי מדריך קליטה לנציגים",
    false
  ],
  [
    "request",
    "המנהלת ביקשה ממני להכין מדריך קליטה. כתבתי מדריך קליטה לנציגים.",
    "כתבתי מדריך קליטה לנציגים",
    true
  ],
  [
    "absence",
    "לא היה מדריך ולכן כתבתי מדריך קליטה לנציגים.",
    "כתבתי מדריך קליטה לנציגים",
    true
  ],
  [
    "prevention",
    "כתבתי מדריך קליטה לנציגים כדי למנוע טעויות.",
    "כתבתי מדריך קליטה לנציגים",
    true
  ],
  [
    "teaching",
    "הכנתי מדריך לנציגים במסגרת התפקיד שלי. אחר כך לימדתי אותו בקורס.",
    "הכנתי מדריך לנציגים במסגרת התפקיד שלי",
    true
  ],
  [
    "speech_after",
    "כתבתי מדריך קליטה לנציגים, המנהלת אמרה לי: זה עזר.",
    "כתבתי מדריך קליטה לנציגים",
    true
  ],
  [
    "conditional_alt",
    "אילו הייתי מכינה דוח ללקוחות, הייתי יכולה לבדוק את הנתונים.",
    "מכינה דוח ללקוחות",
    false
  ],
  [
    "retraction_alt",
    "אספתי נתונים בשביל הצוות. אחרי בדיקה הבנתי שלא אני אספתי אותם.",
    "אספתי נתונים בשביל הצוות",
    false
  ],
  [
    "course_real",
    "אני מרצה בקורס מקצועי. כתבתי מדריך לתלמידים בקורס.",
    "כתבתי מדריך לתלמידים בקורס",
    true
  ],
  [
    "second_party",
    "המנהל שלי כתב לי: הכנתי דוח לשירות.",
    "הכנתי דוח לשירות",
    false
  ]
];
for (const [id,text,quote,expected] of cases) {
  test("context evidence: "+id,()=>{
    assert.equal(Boolean(groundedQuote(quote,text)),expected);
    const direction={title:"כיוון",quotes:[quote],deliverable:"דוגמה",buyer:"קונה אפשרי",pain:"בעיה",loss:"זמן",metric:"זמן",relation:"השערה"};
    const r=toItems({route:"direct",directions:[direction]},text);
    assert.equal(r.route,expected?"direct":"clarify");
    assert.equal(r.items.length,expected?1:0);
  });
}

test("combined guard preserves real multi-sentence source but rejects attributed or retracted spans",()=>{
 const actual="כתבתי מדריך קליטה לנציגים. אחר כך בדקתי אותו עם העובדים החדשים.";
 assert.equal(groundedQuote(actual,actual),actual);
 const attributed="המנהל שלי כתב לי: הכנתי מדריך קליטה לנציגים. אחר כך בדקתי אותו עם העובדים החדשים.";
 assert.equal(groundedQuote("הכנתי מדריך קליטה לנציגים. אחר כך בדקתי אותו עם העובדים החדשים.",attributed),null);
 const retracted="כתבתי מדריך קליטה לנציגים. בדקתי אותו עם העובדים. בהמשך הבנתי שלא אני כתבתי אותו.";
 assert.equal(groundedQuote("כתבתי מדריך קליטה לנציגים. בדקתי אותו עם העובדים.",retracted),null);
});
