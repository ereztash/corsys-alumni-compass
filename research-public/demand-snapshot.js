// Generated public subset. Do not edit; see scripts/import-demand-research.mjs.
export default {
  "schema_version": "compass-public-demand-v1",
  "as_of": "2026-12-18",
  "source_sha256": "587dc511a9c2d56ef0ffd8deb3f55476693fcb4c5a5f5b9c3b9a21d8615c10be",
  "rows": [
    {
      "signal_id": "S-ARCHIVE-GPA-04-2026-01",
      "opportunity_id": "CAND-ARCHIVE-GPA-04-2026",
      "evidence_id": "CAND-ARCHIVE-GPA-04-2026-E01",
      "task_key": "archive-index-quality",
      "task_label": "בדיקת איכות ומפתוח של מסמכים סרוקים",
      "match_groups": [
        [
          "סריק",
          "סרוק",
          "דיגיטצ",
          "OCR",
          "מפתוח"
        ],
        [
          "בקרת איכות",
          "איכות",
          "בדיקת",
          "בדיקה",
          "חריג",
          "שגיא",
          "שלמות",
          "דיוק"
        ]
      ],
      "level": "DISCOVERY_ONLY",
      "source_url": "https://mr.gov.il/ilgstorefront/he/p/4000625099",
      "source_type": "primary_rfp",
      "published_at": "2026-11-29",
      "checked_at": "2026-12-18",
      "review_by": "2026-12-25",
      "independence_group": "gpa-tender-04-2026",
      "observation": "פורסם מכרז ממשלתי 04-2026 לסריקה, מפתוח ודיגיטציה. הפרסום מלמד שקיים תהליך עבודה כזה.",
      "counter_evidence": "המכרז מבקש חבילת שירות בהיקף ובתנאי סף ניכרים. ייתכן שבקרת האיכות כבר כלולה אצל ספק כשיר. לא ידוע אם יש רכישה נפרדת של בקרת איכות או התאמה לבוגר יחיד.",
      "question": "האם אצל ספק סריקה יש שגיאות מפתוח חוזרות שגם הכלי הקיים לא מזהה? אפשר לבחון על מדגם סינתטי, ללא מסמכי לקוח.",
      "query": "(\"מפתוח מסמכים\" OR \"סריקת מסמכים\") (\"בקרת איכות\" OR \"בדיקת שלמות\" OR \"בדיקת מדגם\")"
    }
  ],
  "summary": {
    "source_opportunities": 7,
    "source_signals": 1,
    "eligible": 1,
    "blocked": 0,
    "expired": 0,
    "unapproved": 0
  }
};
