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

---

# The optimization mandate's rubric, 2026-12-17

The 13 questions above and their minimums stay as they were. This section adds the mandate's six weighted criteria, its separate hard thresholds and its gates. Where the two scales differ, both are reported. No threshold was changed after a result was seen.

| Difference | Earlier brief (16.12) | Mandate (17.12) | What is done |
|---|---|---|---|
| Ceiling without people | 8 for synthetic evidence | 8 means «concrete, executable, corrected by context» | both give 8 at most. No 9 or 10 is given on simulated evidence, except the two criteria that machines can settle: calculation and truthfulness |
| Q07, Q08, Q09, Q11 | 6.5, 6.5, 7.0, 5.0 | inside the criterion «demand discovery», 7.5 | both are shown |
| Level of a score | the worst failing output sets it | the same rule is kept | averages never hide a failure |

## Four layers that are never mixed

1. **Technical correctness:** tests and a real browser. Statuses IMPLEMENTED, TESTED, FAILED, BLOCKED.
2. **Quality of the product and the decision:** what the screen gives, judged on written examples. Status SIMULATED.
3. **What people understand and do:** UNVERIFIED until the pilot. No score.
4. **Commercial outcomes:** UNVERIFIED. No score.

## Anchors

| Score | What has to be true of the output |
|---|---|
| 0 | nothing |
| 2 | general information that fits anybody |
| 4 | relevant, without a hypothesis to check |
| 6 | fits this person, with a gap that matters |
| 7 | the person can check it in practice |
| 8 | concrete, can be done now, and changes when the person corrects it |
| 9 | the same, and it holds under hostile input and shows its sources |
| 10 | every condition is met, including independent tests |

## The six criteria

| | Criterion | Weight | Unit | Evidence used here | Gate 1 floor | What would make the score wrong |
|---|---|---|---|---|---|---|
| E1 | Perceived value and justified motivation | 20% | first two result screens of a journey | browser journeys, frozen texts, hostile reader | 8.5 (design only) | people skip the calculation, or read it as a promise |
| E2 | Discovery of resources and abilities | 20% | one free text | 56 development texts, 26 texts of a first closed set and 40 of a second, each run once | 8.0 | texts from real people are longer, messier or more modest than the written ones |
| E3 | Demand intelligence | 20% | one direction | process matching, dated notices, wording checks | 7.5 | a notice for the process does not lead to a person who answers |
| E4 | Matching and economic feasibility | 20% | one calculation and one choice of way | 30 economic cases, 13 missing inputs, 18 counterfactuals | 8.5, calculation 10 | the person's hours are far from what the work takes |
| E5 | Actionability | 10% | the ready screen | 30 frozen personas, five full journeys | inside the weighted 8.0 | the step is clear and nobody takes it |
| E6 | Learning and independent decisions | 10% | a reported result | every reported result has a lesson and a next step | inside the weighted 8.0 | the lesson is read and changes nothing next time |

How a score is given: find the highest anchor whose condition holds for **every** example in the unit. If one relevant example fails, the score is the level that example reaches, and the example is named beside it.

**Two floors that cannot be shown before real people.** The mandate asks 8.5 for E1 and for E4, and the earlier brief allows 8 at most on simulated evidence. Both rules are kept as written, so before a pilot these two floors stay open even if every example reaches 8. The mandate's own number is the one reported as the threshold. Two ways to settle it, both for the owner: read 8.5 as a floor for the first ten people, or accept 8 from a reader who did not build the version. Until one is chosen, Gate 1 is reported as not fully met, and the gap is named beside the score.

## Hard thresholds, outside the average

| Threshold | How it is checked | Passes when |
|---|---|---|
| Truthfulness | every quote is a substring of the person's text; every number carries its kind | 0 violations |
| Privacy | no request leaves the page on the local route; no sum or hour in any measured code; search for names in the diff | 0 violations |
| Evidence integrity | `known`, `reported`, `scenario` and `recommendation` use different words and marks, not colour alone | 0 violations |
| User authorization | nothing is sent or booked; the model reads only after the person approves | 0 violations |
| Critical accessibility | keyboard, labels, live regions, contrast, 320 px, reduced motion | no blocking failure |
| Financial representation | no «מובטח», «בטוח», «צפוי להרוויח»; no market price without a source; costs and hours named when missing | 0 violations |
| No fabricated buyers | names of people or companies never produced | 0 violations |
| No fabricated market evidence | every notice has a date and a link | 0 violations |

## Gates

| Gate | Condition from the mandate | Who can settle it |
|---|---|---|
| 0 Engineering | critical tests, no regression, no exposure of data, no invented evidence, no financial misstatement, model failure handled, rollback | machine |
| 1 Moderated pilot | weighted 8.0 or more, each floor above, truthfulness 9.0, calculation 10, no critical failure, at least 95% of the relevant frozen scenarios | machine and a hostile reader. Not the author alone |
| 2 Community | weighted 8.5 and ten people | people |
| 3 Broad release | 8.8 and more people | people |
