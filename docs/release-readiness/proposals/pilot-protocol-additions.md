# הצעה לתוספת בפרוטוקול הפיילוט | 17.12.2026

**מה זה:** טקסט מוכן להדבקה ב-`pilot-protocol.md`, באנגלית כמו שאר הקובץ, עם התסריטים בעברית. הוא לא הוכנס. תנאי המעבר של שער C (7, 5 ו-3 מתוך 10) לא משתנים.

**למה צריך שטח:** המבחן של 17.12 היה על תשובות שנכתבו בידי מודל. הוא מראה ש-Claude קורא תשובות כאלה טוב מהכלל. הוא לא מראה אם אנשים ירצו לשלוח, כמה יחכו, ואם התשובות שלהם נראות כך.

**מתי זה רלוונטי:** רק אם הבעלים אישר את `reading-offer.patch`, והמודל מחובר ב-Preview שעליו רץ הפיילוט.

---

## Reading offer: what to watch (only on a build that has it)

The offer is one block under an answer that the local rules could not read: «לא הצלחנו לקרוא את זה מקומית. לשלוח ל-Claude?». Nothing is sent before a click. The local path continues either way.

For each time the offer appears, the host writes one line in the private field-coding file, without names and without what the person typed:

| Field | Values |
|---|---|
| question | deliverable / buyer / before / action / after / direction |
| choice | sent / continued without sending / did not notice the offer |
| waiting | finished / clicked «להמשיך בלי לחכות» / asked what is happening |
| result | used as is / chose one of several / went back to the question / ignored it |
| fits | the person says the reading is what they meant: yes / partly / no |
| language | Hebrew / English / mixed |

The five questions this answers:

1. Do people agree to send one answer at that moment?
2. Do they wait for it? In the test the median reading took 4.1 seconds.
3. Is the reading what they meant? Ask only after they acted, with the script below.
4. Was the offer needed? Count the times the offer appeared on an answer that the host judges clear.
5. Was it missing? Count the times the page misread an answer and no offer appeared.

Script for question 3 (Hebrew, the host reads it once, after the first reading):

> הכלי הציג עכשיו איך הוא קרא את מה שכתבת. זה מה שהתכוונת אליו?

## Goal and limit (only on a build that has stated-limit.patch)

When the page shows «כך Claude קרא את מה שכתבתם:», note whether the person agreed, or clicked «לא לזה התכוונתי, להראות כיוונים».

## Market panel

Note the process that was selected in advance, and whether the person changed it. A change is the person's own label. It is the first real data against which any automatic choice can be checked.

## How to read it

- Report counts ("sent in 4 of 6"), not percentages. Ten people cannot show that the reading works in general.
- **Proposed stop rule, for the owner to approve before the first session:** two participants who say that the reading put words in their mouth. Turn the offer off and continue on the local path.
- These counts do not enter the Gate C decision.
