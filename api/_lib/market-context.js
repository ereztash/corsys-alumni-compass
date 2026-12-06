// Public market context, not evidence of willingness to pay for a particular service.
export const MARKET_SOURCE={url:"https://www.cbs.gov.il/he/mediarelease/DocLib/2026/125/31_26_125e.pdf",published:"2026-04-28",updated:"2026-05-11",observed:"2026-03",scope:"עסקים בישראל עם לפחות 10 משרות; לא מדגם של עצמאים יחידים",kind:"sector_ai_adoption",limit:"שיעור אימוץ AI אינו הוכחת ביקוש לשירות המוצע או נכונות לשלם."};
export const MARKET_NODES=[
  {
    "id": "manufacturing",
    "label": "תעשייה ללא הייטק, כולל חשמל ומים",
    "previous": 20,
    "current": 26
  },
  {
    "id": "construction",
    "label": "בנייה",
    "previous": 6,
    "current": 21
  },
  {
    "id": "trade",
    "label": "מסחר",
    "previous": 17,
    "current": 31
  },
  {
    "id": "services",
    "label": "שירותים ואירוח ללא הייטק",
    "previous": 31,
    "current": 43
  },
  {
    "id": "tech_finance",
    "label": "הייטק ופיננסים",
    "previous": 61,
    "current": 65
  },
  {
    "id": "all",
    "label": "כלל אוכלוסיית הסקר",
    "previous": 28,
    "current": 39
  }
];
export const PROVIDER_CONTEXT="ארז טל-שיר, COR-SYS, עובד סוציאלי טכנולוגי ומלווה עצמאים ומומחים. הליווי מתמקד בחילוץ ערך מניסיון, גיבוש שירות מוגדר, מחיר, ובחירת אנשים ופנייה ראשונה. אין להבטיח תוצאה, לקוחות, רווח או התאמה. אין להפנות אליו כאשר הצורך הוא הכשרה טכנית, טיפול מקצועי או צורך שאינו קשור לגיבוש והצעת שירות. עזרה אופציונלית; אפשר להמשיך לבד.";
export const HELP_FOCI=["none","offer","buyer","pricing","outreach","technical"];
export function sectorObservation(id){const n=MARKET_NODES.find(x=>x.id===id);return n&&id!=="all"?{...n,...MARKET_SOURCE}:null;}
export function focus(value){return HELP_FOCI.includes(value)?value:"none";}

// math-tutor intentionally excluded: respondents were students, not target parents.
export const PAIN_MAPS=[
  {
    "id": "career-coach",
    "label": "אימון קריירה",
    "audience": "שכירים בני 30–45 ששוקלים שינוי מקצועי",
    "topics": [
      "קושי לבחור מקצוע חדש",
      "חשש להשקיע שנים או לאבד שכר",
      "חיפוש דרך לבדוק התאמה לפני שינוי"
    ],
    "state": "limited",
    "sources": 6,
    "limit": "מעט כותבים, חלק מהמקורות יועצים; לא נמצא תשלום או נכונות לשלם.",
    "observed": "2026-12-03",
    "kind": "saved_public_pain_map",
    "url": "https://corsys-pain-map.vercel.app/examples/career-coach.json",
    "sourcePath": "ereztash/pain-intelligence/public/examples/career-coach.json"
  },
  {
    "id": "bookkeeping",
    "label": "הנהלת חשבונות לעצמאים",
    "audience": "עצמאים חדשים, בעיקר עוסקים פטורים",
    "topics": [
      "אי-בהירות לגבי דיווחים שנתיים",
      "קושי לחשב מקדמות",
      "הנחיות סותרות לגבי דיווח"
    ],
    "state": "limited",
    "sources": 5,
    "limit": "רוב התשובות מאנשי מקצוע; אין עדויות על תשלום, עלות הבעיה או עוסקים מורשים חדשים.",
    "observed": "2026-12-03",
    "kind": "saved_public_pain_map",
    "url": "https://corsys-pain-map.vercel.app/examples/bookkeeping.json",
    "sourcePath": "ereztash/pain-intelligence/public/examples/bookkeeping.json"
  },
  {
    "id": "web-design",
    "label": "בניית אתרים לעסקים",
    "audience": "בעלי עסקים קטנים ששוקלים אתר",
    "topics": [
      "חשש מעלות ומשך הבנייה",
      "צורך בתמיכה אחרי העלייה לאוויר",
      "בירור דרישות לפני בחירת ספק"
    ],
    "state": "limited",
    "sources": 4,
    "limit": "רק מקור אחד עוסק ישירות בבניית אתרים, בעיקר חוות דעת חיוביות; אין טווח מחירים מאומת.",
    "observed": "2026-12-03",
    "kind": "saved_public_pain_map",
    "url": "https://corsys-pain-map.vercel.app/examples/web-design.json",
    "sourcePath": "ereztash/pain-intelligence/public/examples/web-design.json"
  },
  {
    "id": "expert-freelancers",
    "label": "ליווי עסקי לעצמאים",
    "audience": "עצמאים מוכרי מומחיות שמתקשים בהצעה, מחיר ופנייה",
    "topics": [
      "קושי בהגעה ללקוח ראשון",
      "פערי תמחור",
      "אמון והסבר ברור"
    ],
    "state": "thin",
    "sources": 3,
    "limit": "לא נמצא עצמאי פעיל שמתאר קושי לקבוע מחיר; רוב הראיות מצד לקוחות או מחו״ל. אין עדות לרכישת ליווי.",
    "observed": "2026-12-03",
    "kind": "saved_public_pain_map",
    "url": "https://corsys-pain-map.vercel.app/examples/expert-freelancers.json",
    "sourcePath": "ereztash/pain-intelligence/public/examples/expert-freelancers.json"
  },
  {
    "id": "small-biz-marketing",
    "label": "ייעוץ שיווקי",
    "audience": "בעלי עסקים קטנים המפרסמים תוכן ולא מקבלים פניות",
    "topics": [
      "זמן ליצירת תוכן",
      "פרסום ללא פניות",
      "מעורבות נמוכה"
    ],
    "state": "thin",
    "sources": 3,
    "limit": "בעיקר דיווחים מיד שנייה של נותני שירות, לא מקורות ישראליים; אין עדות לתשלום.",
    "observed": "2026-12-03",
    "kind": "saved_public_pain_map",
    "url": "https://corsys-pain-map.vercel.app/examples/small-biz-marketing.json",
    "sourcePath": "ereztash/pain-intelligence/public/examples/small-biz-marketing.json"
  }
];
export function painMapObservation(id){return PAIN_MAPS.find(x=>x.id===id)||null;}
