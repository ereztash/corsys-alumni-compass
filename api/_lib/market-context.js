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
