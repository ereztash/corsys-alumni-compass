# החוזה בין שלוש השכבות | 17.12.2026

**Claude קורא, הקוד מחליט.** הטקסט של המשתמש מגיע ל-Claude בשני מקומות: הטקסט הפותח, ותשובה קצרה שהכלל לא קרא. בשניהם חוזרים שדות עם ציטוט, ולעולם לא «מה השלב הבא». כל השאר קוד, וכשהמודל לא זמין כל המסלול עובד בלעדיו.

המסמך מתאר מה עובר בין השכבות. ההכרעות עצמן, עם הסיבה והמבחן, נמצאות ב-`claude-decision-map.md`.

## המעברים

| | המעבר | מי מכריע | מה עובר | כשהמודל לא זמין | מצב היום |
|---|---|---|---|---|---|
| 1 | הטקסט הפותח ← כיוונים | Claude חי, אחרי הסכמה | `Direction[]`, עד שלושה, כל אחד עם ציטוט שנבדק | הכללים המקומיים ב-`app.js` | פועל, רק ב-Preview |
| 2 | הטקסט הפותח ← מטרה ומגבלה | הכללים קודם. Claude ממלא רק מה שהם השאירו פתוח | `StatedLimit` ל-`Profile`, ומשם `contextMode` | `readProfile` לבדו | הכללים פועלים עם `profile=1`. השדה של Claude מוצע ב-`stated-limit.patch` |
| 3 | תשובה קצרה ← קריאה | `readingSignal` (קוד) מחליט מתי להציע, המשתמש לוחץ, Claude קורא | `Reading` | התשובה נשארת כמו שנכתבה, עם הכלל המקומי | השרת והמסך בענף (`reading-offer.js`), עם `model=1`. קריאה חוזרת רק ב-Preview שהמודל מחובר בו |
| 4 | קריאה ← הצעד במסך | `routeReading`, קוד | `Step` | `{step:"local"}` | פועל עם `model=1` |
| 5 | מודעות דרושים ← תמונת מצב | קוד, לא בזמן שימוש | `hiringCounts`, עם תאריך | לא קשור למודל | פועל ידנית. הרענון מוצע וכבוי |
| 6 | תוצר ← משפחת ביקוש | `matchFamily`, קוד. המשתמש יכול לשנות | `FamilyKey`, או ריק | לא קשור למודל | פועל עם `demand=1`, תוקן ב-17.12 |
| 7 | משפחה ← מודעות, נושא ← מכרזים | `hiringFor` ו-`shortlist`, קוד | `HiringRow[]`, `Notice[]` | לא קשור למודל | פועל עם `demand=1` |
| 8 | כיוונים ← המלצה אחת | `compareOpportunities`, קוד | `Comparison` | אותו קוד, על כיוונים מקומיים | פועל עם `compare=1` |
| 9 | כל השדות ← הפעולה הבאה | `selectIntervention`, קוד | `Intervention` | אותו קוד | פועל עם `intervention=1`. בלי הדגל, `nextGap` ב-`app.js` מחליט |

הדגלים הם פרמטרים בכתובת, והם נשענים זה על זה: `ux` ← `profile` ← `intervention` ← `assets`, ו-`demand` ו-`compare` מעליהם.

מעברים 1 עד 4 הם מיפוי המשתמש. 5 הוא מיפוי השוק. 6 עד 8 הם החיבור, ו-9 הוא הפעולה בעולם.

## הכללים שכל מעבר שומר

1. **ציטוט או כלום.** שדה שהגיע מ-Claude נכנס רק אם הציטוט שלו נמצא בטקסט של המשתמש. ב-`Reading`, ציטוט אחד שלא נמצא פוסל את כל הקריאה.
2. **ציטוט מוכיח מאיפה המילים, לא שהן נכונות.** לכן המשתמש רואה את הקריאה ומאשר לפני ששדה משתנה.
3. **Claude לא מחזיר צעד.** ב-`Reading` אין שדה כזה, ו-`routeReading` לא שואל את המודל.
4. **הטקסט יוצא רק בלחיצה.** `consent:true` הוא תנאי בשרת, ולא רק במסך. נשלחת התשובה האחת, ולא שאר הטקסט.
5. **השוק לא רואה את המשתמש.** מעברים 5 עד 7 רצים בדפדפן או מראש. שום טקסט של משתמש לא נשלח לאתר הדרושים או לאתרי המכרזים.
6. **לא ידוע נשאר לא ידוע.** שדה ריק לא מתמלא בניחוש. `matchFamily` מחזיר ריק, `contextMode` מחזיר `clarify`, ו-`routeReading` מחזיר `ask`.

## כשהמודל לא זמין

| מה קרה | מה השרת מחזיר | מה המשתמש רואה |
|---|---|---|
| Production, או הדגל כבוי | 503 `local_only` | המסלול המקומי |
| אין מפתח | 503 `not_connected` | המסלול המקומי |
| התקציב היומי נגמר | 503 `budget` | המסלול המקומי |
| יותר מ-5 קריאות פתיחה או 20 תשובות למבקר ביום | 429 `rate_limited` | המסלול המקומי |
| פרטים מזהים בטקסט | 400 `remove_identifiers` | הטקסט לא נשלח ל-Claude |
| המודל נכשל, סירב, או החזיר ציטוט שלא קיים | 502 `model` | המסלול המקומי |

התקציב היומי (3 דולר) משותף לשני הנתיבים. מגבלת המבקר נפרדת לכל נתיב. שתיהן נשמרות בזיכרון של השרת שרץ, ולכן הן בלם ולא קיר. הגבול הקשיח הוא מגבלת ההוצאה בחשבון של המפתח.

## הטיפוסים

```js
// ---------- מיפוי המשתמש ----------

/**
 * כיוון אחד. POST /api/value מחזיר {route:"direct"|"clarify", items:Direction[], reason:string}.
 * @typedef {object} Direction
 * @property {string} id            "m1" עד "m3"
 * @property {"model"} family       המשפחה של הכללים המקומיים. לא משפחת הביקוש
 * @property {string} title
 * @property {string} span          הציטוט הראשון
 * @property {string} buyer
 * @property {string} pain
 * @property {string} deliverable
 * @property {string} metric
 * @property {string} loss
 * @property {string} context
 * @property {"single"} type
 * @property {string[]} evidence    ציטוט אחד או שניים, כולם נמצאו בטקסט
 * @property {string} relation
 * @property {"model"} source
 * @property {string} mechanism
 * @property {string} firstTest
 * @property {string} testSignal
 * @property {object|null} marketContext
 * @property {object|null} helpFocus
 * @property {object|null} painMap
 */

/** @typedef {"deliverable"|"buyer"|"before"|"action"|"after"} Field */
/** @typedef {Field|"direction"} Question   "direction" שואל על buyer, before ו-deliverable יחד */

/**
 * למה להציע קריאה. ריק: נשארים מקומית, בלי הצעה.
 * readingSignal(question, text, {parts}) → ReadingSignal
 * @typedef {""|"unsure"|"language"|"several"|"other"|"parts"} ReadingSignal
 */

/**
 * מה ש-Claude קרא בתשובה אחת. POST /api/read, הגוף: {question:Question, text:string, consent:true}.
 * one: ענה, דבר אחד. several: כמה דברים נפרדים. other: ענה על שאלה אחרת. none: אין תשובה.
 * @typedef {object} Reading
 * @property {"one"|"several"|"other"|"none"} status
 * @property {{field:Field, quote:string}[]} pieces   ריק רק ב-none
 */

/**
 * מה המסך עושה. routeReading(reading, question) → Step. reading=null כשאין קריאה.
 * @typedef {{step:"local"}
 *   | {step:"use", values:Partial<Record<Field,string>>}
 *   | {step:"choose", options:string[]}
 *   | {step:"move", field:Field, quote:string}
 *   | {step:"ask"}} Step
 */

/**
 * @typedef {object} Reported
 * @property {"unknown"|"reported"|"unclear"} status
 * @property {string|string[]|null} value     מערך רק ב-constraints
 * @property {string} source                  המילים של המשתמש
 * @property {"unmapped"|"conflict"} [reason] רק ב-unclear
 */

/**
 * readProfile(text) → Profile
 * @typedef {object} Profile
 * @property {Reported} goal          extra, independent, business, work, practice, explore
 * @property {Reported} role
 * @property {Reported} ai
 * @property {Reported} constraints
 * @property {Reported} execution     self, delegate
 * @property {Reported} availability  pause
 * @property {Reported} contact       blocked
 */

/** contextMode(profile). @typedef {"pause"|"clarify"|"internal"|"no-contact"|"delegate"|"commercial"} ContextMode */

/**
 * מוצע, עוד לא בקוד: שדה נוסף, limit, בתשובה של /api/value.
 * @typedef {{mode:"internal"|"pause"|"delegate"|"no-contact", quote:string}|null} StatedLimit
 */

// ---------- מיפוי השוק ----------

/** @typedef {"appointments"|"service"|"recruiting"|"bookkeeping"|"operations"|"reports"|"sales"|"training"|"ai"} FamilyKey */

/**
 * שורה בתמונת המצב: [כותרת החיפוש, מודעות מתאימות, האם העמוד היה מלא, טווח השעות].
 * hiringCounts: Record<FamilyKey, HiringCount[]>, ו-hiringChecked הוא תאריך הבדיקה.
 * @typedef {[string, number, boolean, number|null]} HiringCount
 */

/**
 * @typedef {object} Notice
 * @property {"ai"|"digital"|"web"|"impact"|"survey"} topic
 * @property {string} org
 * @property {string} scope
 * @property {string} end      YYYY-MM-DD. ביום הזה המודעה כבר לא מוצגת
 * @property {string} url
 * @property {string} note
 * @property {string} [start]
 */

// ---------- החיבור ----------

/** matchFamily(deliverable) → FamilyKey|"". ריק: המשתמש בוחר מהרשימה. */

/**
 * hiringFor(key) → HiringRow[]
 * @typedef {object} HiringRow
 * @property {string} q
 * @property {string} url
 * @property {number|null} fit     null: לא נבדק. 0: נבדק ולא נמצא
 * @property {boolean} capped      true: «לפחות», העמוד היה מלא
 * @property {number|null} hours
 */

/**
 * @typedef {object} Option
 * @property {object} v            הכיוון
 * @property {boolean} transfer    הקשר חדש, לא מהניסיון
 * @property {object|null} base
 * @property {string} key
 * @property {string} proximity
 * @property {string} test
 * @property {string} unknown
 * @property {boolean} matchedBuyer
 */

/**
 * compareOpportunities(directions, profile, {reportedBuyer, transferFor, preferredId}) → Comparison
 * @typedef {object} Comparison
 * @property {Option|null} recommended
 * @property {Option[]} options    עד שלוש
 * @property {object[]} remaining
 * @property {{hour:boolean, noBuild:boolean, noContact:boolean}} constraints
 * @property {string} reason
 */

// ---------- הפעולה בעולם ----------

/**
 * selectIntervention(journey, {phase, evidence, hasBuyer, profile}) → Intervention
 * @typedef {object} Intervention
 * @property {"offer"|"internal"|"ready"|"support"|"buyer"|"access"|"demand"|"ability"} screen
 * @property {string} gapKind
 * @property {string} nextQuestion
 * @property {string} reason
 * @property {"question"|"action"} kind
 * @property {"pause"|"delegate"|"internal"|"review"|"practice"|"locate"|"intro"|"pilot"|"discovery"} [mode]   רק ב-action
 * @property {"practice"|"explore"} [proposedSupport]
 */
```

## שינוי בחוזה

- **שדה חדש מ-Claude** נכנס רק עם ציטוט, ורק אחרי מבחן לפי `reading-preregistration.md`.
- **מודל אחר** ב-`/api/read` עובר קודם את אותו מבחן.
- **ערך חדש** ב-`ContextMode` או ב-`screen` דורש ענף ב-`selectIntervention` ובדיקה.
