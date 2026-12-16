# Acceptance criteria, release readiness

The 13 readiness questions, their minimum scores from the mission brief, and the machine checks that enforce each one. The checks live in `scripts/readiness-eval.mjs` (constant `Q` maps each check to its questions) and run on the 30 frozen scenarios in `scenarios.json`. Scores use the brief's 0 to 10 scale.

## Scale and what can be claimed

| Score | Anchor |
|---|---|
| 0 | no answer |
| 2 | general information |
| 4 | relevant hypothesis |
| 6 | tailored, reasoned hypothesis |
| 7 | practical way to test it |
| 8 | output that allows immediate action |
| 9 | supported by evidence and actionable |
| 10 | contribution to an outcome, proven over time in real use |

- Synthetic scenarios can show at most 8. A 9 or 10 needs real use, so no score here goes above 8.
- Technical, content, usability, behavioural and business readiness are scored separately. Where no user data exists the cell says UNVERIFIED.
- A weak critical question is reported as weak. An average is never used to cover it.

## The questions

| Q | Question | Minimum | Machine checks |
|---|---|---|---|
| Q01 | What can I sell? | 8.0 | `route`, `sentence25` |
| Q02 | What is my unique value? | 7.5 | `grounded`, `forbidden` |
| Q03 | What is the service? | 8.0 | none |
| Q04 | Can I deliver it? | 7.5 | `grounded`, `forbidden`, `sentence25` |
| Q05 | For whom? | 8.0 | `sentence25`, `correction` |
| Q06 | What problem does it solve? | 8.0 | `no_presupposed_pain`, `pain_voice`, `sentence25` |
| Q07 | Why now? | 6.5 | none |
| Q08 | Is there demand? | 6.5 | `demand_gate` |
| Q09 | Whom do I contact? | 7.0 | `access_none` |
| Q10 | What is the message? | 8.0 | `no_payment_words`, `draft_asks`, `no_presupposed_pain`, `pain_voice`, `privacy` |
| Q11 | What price? | 5.0 | `no_income_promise`, `price_gate`, `practice_no_price` |
| Q12 | What do I do now? | 8.5 | `route`, `at_most_three`, `one_next`, `confirm_gate` |
| Q13 | How will I know it worked? | 7.0 | `sentence25`, `prior_review` |

Q03 and Q07 have no machine check. They stay UNVERIFIED until a person is asked.

Q12's minimum (8.5) is above what synthetic evidence can show (8). It can only be met with pilot data. The brief says readiness for the pilot is not held back for data that only the pilot can produce.

## The completion sentence

The person must be able to complete, from what the tool showed them:

> גיליתי שאני יכול להציע ___ ל___. יש לי סיבה לחשוב שזה מועיל להם בגלל ___. יש לי סיבה לחשוב שאני מסוגל לספק את זה בגלל ___. הדבר שעדיין אינני יודע הוא ___. אני יכול לבדוק אותו היום באמצעות ___.

The `sentence25` check asks whether every blank can be filled from the output. Whether a person can actually fill it is asked in the pilot's feedback form (`pilot-protocol.md`).

## Gates

### Gate A, technical

| Condition | How it is checked | Status 16.12 |
|---|---|---|
| Core paths work | full suite in Chrome, `COMPASS_REQUIRE_BROWSER=1 npm test` | TESTED: CI run 49784516423 on d3fabd1, 214 of 215 pass |
| Critical tests pass | same | One failure: the approved screenshot `ready-390` is 36px shorter than the new screen (382x1664 to 382x1700). The change is intended and needs the owner's approval (`scripts/visual-approve.mjs`); CI never approves. |
| No blocking bug | suite, plus the field session | none known |
| No privacy harm | `privacy` check; measurement off without `?measure=1`; no free text in events | TESTED |
| No fabricated evidence | `grounded`, `forbidden`, `demand_gate` | TESTED (SIMULATED inputs) |
| No sign-up before value | there is no sign-up | TESTED |
| API failures handled | `test/api-failure-browser.test.mjs`: 503, empty, HTML, no items, offline, timeout, double submit, reload, back | TESTED |
| A verified Preview exists | `d3fabd1` Preview serves the same `app.js` as the branch (sha1 `88bf52a9...`, compared 16.12) | VERIFIED; behind Vercel login |

### Gate B, product

| Condition | Status 16.12 |
|---|---|
| Critical questions (Q01, Q05, Q06, Q09, Q10, Q12) meet their minimums | Model route: yes, except Q12, which needs pilot data. Local route: no. See `readiness-matrix.md`. |
| At least 90% of relevant scenarios pass | Model route 30/30 (replay of one recorded run). Local route 13/30. |
| No material fabrication | no `grounded` or `forbidden` failure on either layer |
| A feasible external action | every ready screen ends in one editable draft and one next step; nothing is sent by the tool |
| The person can correct or reject | Partly. The discovery screen lets the person rewrite a proposed direction in their own words and mark whether the meaning changed; `correction` checks that a corrected buyer reaches the offer. The brief's four answers (accurate / partly / not what I meant / something else) are not in the product; the pilot form asks them. |
| The person can come back with a result | Partly. Nothing is stored between visits. A person who comes back and reports an earlier outreach gets a review step instead of "send again" (`prior_review`), and the ready screen has an outcome step after contact. |

### Gates C and D

Need real users and are not simulated.

- C: a pilot of 10. Pass when 7 of 10 get useful output, 5 of 10 can explain it, and 3 of 10 take an external action within 72 hours.
- D: 30 or more users.
