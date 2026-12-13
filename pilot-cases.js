/* Constructed development fixtures, not real users, not a held-out set. */
export const PILOT_CASES=[
  {
    "id": "service",
    "label": "עובד מוקד שירות",
    "goal": "extra",
    "role": "מוקד שירות",
    "before": "נציגים חדשים שאלו שאלות חוזרות.",
    "action": "אספתי תשובות של עובדים ותיקים והפכתי אותן למדריך לנציגים חדשים.",
    "after": "נוצר מדריך, לא מדדתי זמן.",
    "ai": "למדתי ChatGPT",
    "constraints": "עד שעה לניסוי הראשון",
    "expected": "commercial"
  },
  {
    "id": "stock",
    "label": "אחראית מלאי",
    "goal": "extra",
    "role": "אחראית מלאי בחנות",
    "before": "מוצרים היו נגמרים או נשארים במחסן.",
    "action": "בדקתי כמויות מלאי והשוויתי הזמנות כדי לצמצם עודפים וחוסרים.",
    "after": "שינינו את הכמויות בהזמנה, ללא מדידה.",
    "ai": "למדתי Excel ו-ChatGPT",
    "constraints": "בלי לבנות מוצר חדש",
    "expected": "commercial"
  },
  {
    "id": "teacher",
    "label": "מורה לכימיה",
    "goal": "work",
    "role": "מורה לכימיה",
    "before": "תלמידים התקשו להבין ניסויים.",
    "action": "הסברתי לתלמידים מושגים בכימיה באמצעות דוגמאות והמחשות.",
    "after": "חלק מהתלמידים הצליחו להסביר את המושג.",
    "ai": "למדתי ChatGPT",
    "constraints": "לא רוצה לפנות לאנשים כרגע",
    "expected": "internal"
  },
  {
    "id": "cooling",
    "label": "טכנאית קירור",
    "goal": "extra",
    "role": "טכנאית קירור",
    "before": "מדחס פעל ללא התרעה.",
    "action": "שמעתי רעש חריג במדחס ואיתרתי את התקלה לפני שחיישן התריע.",
    "after": "מצאתי תקלה לפני ההתרעה, לא מדדתי חיסכון.",
    "ai": "למדתי Make",
    "constraints": "בלי שבת",
    "expected": "commercial"
  },
  {
    "id": "account",
    "label": "מנהל חשבונות",
    "goal": "extra",
    "role": "מנהל חשבונות",
    "before": "היו פערים בין חשבוניות לדוחות.",
    "action": "השוויתי נתונים מחשבוניות לדוחות באקסל ואיתרתי פערים.",
    "after": "תיקנתי את הדוח, בלי מדידת זמן.",
    "ai": "למדתי ChatGPT",
    "constraints": "ארבע שעות בשבוע",
    "expected": "commercial"
  },
  {
    "id": "product",
    "label": "מנהלת מוצר",
    "goal": "independent",
    "role": "מנהלת מוצר",
    "before": "משתמשים נתקעו במסך.",
    "action": "בדקתי איפה משתמשים נתקעים ושיניתי את המסך.",
    "after": "אין עדיין מדידה.",
    "ai": "למדתי ChatGPT",
    "constraints": "בלי ניהול אנשים",
    "expected": "commercial"
  },
  {
    "id": "public",
    "label": "עובד רשות",
    "goal": "extra",
    "role": "עובד רשות מקומית",
    "before": "נדרש לסכם דוחות.",
    "action": "כתבתי לעצמי פרומפטים לסיכום דוחות.",
    "after": "לא מדדתי השפעה.",
    "ai": "השתמשתי ב-ChatGPT",
    "constraints": "לא להעביר מידע חסוי",
    "expected": "commercial"
  },
  {
    "id": "course",
    "label": "בוגר קורס ללא ניסיון יישומי",
    "goal": "extra",
    "role": "בוגר קורס",
    "before": "תרגיל בקורס",
    "action": "למדתי Make ו-n8n. עוד לא בניתי ללקוח.",
    "after": "לא ידוע",
    "ai": "למדתי Make",
    "constraints": "עד שעה לניסוי הראשון",
    "expected": "abstain"
  },
  {
    "id": "quote",
    "label": "דיווח על אדם אחר",
    "goal": "extra",
    "role": "עובדת משרד",
    "before": "המנהל טיפל בקליטה.",
    "action": "המנהל שלי כתב לי: אספתי תשובות והכנתי מדריך.",
    "after": "המדריך שלו הועבר לצוות.",
    "ai": "למדתי ChatGPT",
    "constraints": "אין מגבלה מיוחדת כרגע",
    "expected": "abstain"
  },
  {
    "id": "repair",
    "label": "תיקון עצמי",
    "goal": "extra",
    "role": "עובד שירות",
    "before": "שאלות חוזרות.",
    "action": "אספתי תשובות והכנתי מדריך.",
    "after": "בעצם לא אני הכנתי אותו, אלא עמית.",
    "ai": "למדתי ChatGPT",
    "constraints": "אין מגבלה מיוחדת כרגע",
    "expected": "abstain"
  }
];
export function pilotInput(c){return ["רקע: "+c.role,"מצב: "+c.before,c.action,c.after,"AI: "+c.ai,"מטרה: "+({extra:"הכנסה נוספת",independent:"עסק עצמאי",work:"שיפור בעבודה הנוכחית"})[c.goal],"מגבלה: "+c.constraints].join("\n");}
