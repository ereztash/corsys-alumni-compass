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

---

# Addendum, 2026-12-17: the build with the early calculation

Not started. Nobody was invited and no link was sent. The owner invites and follows up.

## Two definitions of success, read side by side

Neither replaces the other, and neither was changed here.

| | From the mandate (Gate 2) | Locked by the owner on 14.12 |
|---|---|---|
| Who | at least 10 people | 10 graduates, at least 4 who do not know the owner |
| Near signal | 3 of 10 take an external action within 72 hours | 5 of 10 take a real step toward a buyer within 7 days |
| Useful | 7 of 10 get output they call useful | |
| Economic meaning | 7 of 10 understand what the number means, or why there is none | |
| Independence | 5 of 10 explain the choice in their own words | |
| The end that counts | | an offer with a price, said to a possible buyer, within 30 days of first use. 3 of 10 passes, 1 or fewer fails, 2 decides nothing |
| Must not happen | a scenario read as a promise, even once | a price said before there is a basis for an offer |

## Link

The Preview with `?pilot=1` at the end. It works only after proposal 5 is applied to `app.js` (decision 10 in `owner-decisions.md`); until then the same address shows the older path. How to see that the link is right: after the person writes and presses the button, the next screen says «מזה אפשר להתחיל» and quotes a sentence of their own. If the text had no deed of their own in it, one question opens instead: «מה מבקשים מכם שוב ושוב?». The calculation, the person's own sentence and the wider list of results appear only through this link.

A participant cannot open a Preview today: it asks for a Vercel sign-in (decision 11).

## What the host adds to the session

After the calculation screen, before explaining anything:

1. מה המספר הזה אומר לך? (Codes: a condition to check / income I will get / unclear.)
2. מה היה קורה אם הוא היה חצי?

On the last screen:

3. למה דווקא הכיוון הזה, במילים שלך?
4. אם האדם שתפנה אליו יגיד לא, מה תעשה?
5. בפעם הבאה שתחשוב על הצעה חדשה, מה תבדוק לבד, בלי הכלי?

Question 1 counts for «understands the economic value». Any answer coded «income I will get» stops the session type until the wording is fixed.
Question 5 is the only measure of what transfers. It is an intention, not a behaviour. The behaviour can only be seen when the person makes a second offer.

## Follow-up after 30 days (the owner sends it)

> היי, עבר חודש מאז שעבדנו על המצפן. יצא לך להגיד למישהו הצעה עם מחיר? אם כן, מה ענו לך? ואם לא, איפה זה נעצר?

Coding: an offer with a price said / a conversation without a price / no conversation / stopped with a reason. Silence is recorded as no answer. It is not counted as a failure of the direction.

## What the host must not say

- «המצפן אומר שתרוויח». The person wrote the sum, and the tool divided it.
- «יש ביקוש». A job notice for the process shows that someone pays a salary for it. It does not show that they will buy a service.

## Practical limits to say before the session

- Refreshing the page deletes the text. The file «שמירת קובץ להמשך מאותה נקודה» on the last screen brings everything back.
- The text stays in the browser on the local route. With the model route it goes to the provider after the person agrees on the screen.
