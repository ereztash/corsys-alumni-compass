# Pilot protocol, Gate C (prepared, not started)

A moderated pilot with 10 people. Nobody is invited by this branch. The owner chooses who to invite and sends every invitation and follow-up himself.

## Pass condition (Gate C, from the brief)

Out of 10 participants:

- 7 get output they call useful.
- 5 can explain it in their own words.
- 3 take a relevant external action within 72 hours.

Copying a draft, clicking or finishing the questionnaire does not count as an action.

## Which build

- The release Preview of the commit the owner approves, on the model route. On 16.12 the model route is off there (`/api/status`: `connected:false`). The local route passes 13 of 30 scenarios, so a pilot on it would mostly test the clarifying question (see `readiness-matrix.md`).
- The link carries `?measure=1` only if the owner approves measurement for this Preview. Without it, the session still runs and the follow-up still counts actions.

## Before each session (from the 16.12 field session)

1. Open the exact link in a private window. A protected Preview asks for a Vercel sign-in. The participant needs a share link, or the deployment must be reachable without a login. That is an owner decision.
2. Read the introduction from the script below. In the field session the spoken introduction promised reading a CV and checking demand. The tested path does neither by default.
3. Ask which language the person will type in. The interface is Hebrew only. If they will type English, say that the screens stay in Hebrew and that typed English is shown in its own direction.

## Introduction script (Hebrew, the host reads it)

> הכלי עוזר לך לנסח שירות אחד שאתה יכול להציע, למי, ומה הצעד הראשון לבדוק אותו. הוא עובד ממה שתכתוב בו, לא מקורות חיים ולא מחקר שוק. בסוף תקבל טיוטת פנייה שאתה עורך ושולח בעצמך, אם תרצה. שום דבר לא נשלח מהכלי.

## During the session

- The host does not explain the screens. When the person asks, the host writes down the question and answers only after the person tries once.
- The host notes, without names: where the person stopped, what they searched the screen for and asked about, and what they read aloud twice.
- No recording or transcript goes into the repository. Field findings enter it only as synthetic cases, like `scenarios-field-2026-12-16.json`.

## Feedback form, at the end of the session (5 questions, Hebrew)

1. מה שהכלי הציע לך הוא: מדויק / חלקית / לא מה שהתכוונתי / משהו אחר (מה?)
2. השלם במילים שלך: «גיליתי שאני יכול להציע ___ ל___. יש לי סיבה לחשוב שזה מועיל להם בגלל ___. יש לי סיבה לחשוב שאני מסוגל לספק את זה בגלל ___. הדבר שעדיין אינני יודע הוא ___. אני יכול לבדוק אותו היום באמצעות ___.»
3. איזה צעד אחד אתה מתכוון לעשות ב-72 השעות הקרובות, ומול מי (בלי שם, רק מי הוא)?
4. איפה נתקעת, או מה חיפשת על המסך?
5. מה היית מוריד מהמסך?

Coding:

- Question 1 gives "useful": accurate or partly.
- Question 2 gives "explains": the person filled every blank, and the blanks match the tool's output in meaning.
- The coding goes in the private field-coding file, never in the repository.

## Follow-up after 72 hours (the owner sends it)

> היי, רציתי לשאול מה קרה מאז שעבדנו על המצפן. יצא ממך משהו למישהו בעקבותיו? אם כן, למי בערך (בלי שם) ומה שלחת. ואם לא, מה עצר אותך?

Coding the answer:

- Action: contact made, an introduction asked, or a draft sent to a real person.
- Not an action: draft copied, "planning to", or a message to the host.
- Use the learning-loop states from the brief: not yet / no reply / declined / no need / a different need / interest / call set / price sent / income.
- No reply to a single message is not evidence of no demand. Interest is not willingness to pay.

## Stop rules

- Stop and fix before the next session if a participant meets a blocking defect (cannot finish, an error, a broken screen).
- Stop if a participant is upset by a claim the tool made about them or their buyer.
- After 10 sessions, read Gate C as counts ("3 of 10"), not percentages.
