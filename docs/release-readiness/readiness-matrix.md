# Readiness matrix, 2026-12-16

Content scores for the 13 questions, before and after this branch, on the two routes a person can get. All content scores are SIMULATED: machine checks over 30 synthetic personas (`scenarios.json`) and one recorded model run, through `scripts/readiness-eval.mjs`. They say what the screen shows, not what a person understands or does.

## How a score is given

The anchors are from `acceptance-criteria.md`. To make a score repeatable, each one adds one condition to the one below it:

- 4: the output is a relevant hypothesis, or the route stops at a clarifying question.
- 6: tailored to the person's own words and gives a reason (the question's grounding checks pass).
- 7: also names a way to test it.
- 8: the test can be done today with what is on the screen (a draft, or a step with a concrete object), without anything the person lacks. 8 is the ceiling for synthetic evidence.
- A check that fails in any scenario sets the score to the failing output's level. Averages are not used.
- U: no machine check and no user data (UNVERIFIED).

The scores are my reading of the anchors against the evaluation output. The pass counts next to them are the machine's.

## Common to every row

- Source: `docs/release-readiness/evaluation-results.json` (branch) and the same script run with `--app` on Production's `app.js` (before).
- Scenarios: the 30 frozen personas (20 dev, 10 holdout); n is the number of check applications.
- Input: the persona's typed answers. Output: the ready screen (offer, step, draft).
- Default flags only. The model column replays one recorded run of claude-opus-5-5.

## Content: before and after

Local = the rules that run in Production today and on the branch with default flags. Model = the model route, which runs only on a Preview where the owner turns it on; it is off on the release Preview (`/api/status` returns `connected:false`).

| Q | Min | Local before | Local after | Model before | Model after | Met (model after) | Checks, model after | Confidence |
|---|---|---|---|---|---|---|---|---|
| Q01 sell | 8.0 | 4 | 4 | 8 | 8 | yes | 47/47 | medium |
| Q02 unique value | 7.5 | 6 | 6 | 6 | 6 | no | 35/35 | medium |
| Q03 service | 8.0 | U | U | U | U | unverified | none | n/a |
| Q04 ability | 7.5 | 8 | 8 | 8 | 8 | yes | 60/60 | medium |
| Q05 who | 8.0 | 8 | 8 | 8 | 8 | yes | 26/26 | low (local n=2) |
| Q06 problem | 8.0 | 4 | 8 | 4 | 8 | yes | 51/51 | medium |
| Q07 why now | 6.5 | U | U | U | U | unverified | none | n/a |
| Q08 demand | 6.5 | 7 | 7 | 7 | 7 | yes | 27/27 | low (local n=2) |
| Q09 whom to contact | 7.0 | U | U | 7 | 7 | yes | 1/1 | low (n=1) |
| Q10 message | 8.0 | 4 | 8 | 4 | 8 | yes | 78/78 | medium |
| Q11 price | 5.0 | 7 | 7 | 7 | 7 | yes | 58/58 | medium |
| Q12 what now | 8.5 | 4 | 4 | 8 | 8 | needs pilot data | 77/77 | medium |
| Q13 how will I know | 7.0 | 7 | 7 | 7 | 7 | yes | 27/27 | low (local n=2) |

Local pass counts (before, after): Q01 7/24, 7/24; Q02 10/10, 10/10; Q04 12/12, 12/12; Q05 2/2, 2/2; Q06 2/4, 4/4; Q08 2/2, 2/2; Q10 5/7, 7/7; Q11 32/32, 32/32; Q12 9/26, 9/26; Q13 2/2, 2/2. Q09 is never reached on the local route.

## Why each score

- Q01, Q12, local 4: in 17 of 30 scenarios the local rules ask a clarifying question where a direction was expected. A person on that route often gets a question, not an offer or a step.
- Q02, 6 everywhere: the reason is grounded in the person's words, but nothing checks that the value differs from what others offer. The unique part is not tested.
- Q04, 8: the reason is grounded, and the practice step (prepare a sample on mock or non-sensitive data) can be done today. Since d3fabd1 the step names one small part instead of pasting the deliverable back.
- Q06 and Q10, before 4: the drafts claimed the recipient had a problem they never stated (`pain_voice`, `no_presupposed_pain`). After b08c709 the pain is quoted as how the situation may sound, with a question whether it is familiar.
- Q08, 7: the tool states the demand level the person reported and invents none; the test is the conversation. External demand sources are a separate pilot, off by default.
- Q09, 7: the tool names a kind of buyer, not a person, and asks whether the person knows someone. With no access it gives a draft that asks an acquaintance for an introduction. A named real contact is what variant B in `experiment-protocol.md` would test.
- Q11, 7: no price before a reported need, no income promise; the person picks a first price and says it in the conversation.
- Q12, 8: one next step, at most three options, a confirmation before the step. 8.5 needs real use.
- Q13, 7: an outcome step after contact, and a review step for a person who reports an earlier outreach. Nothing is stored between visits.

## Possible failure, per question

| Q | What would make the score wrong |
|---|---|
| Q01 | A person cannot fill the first two blanks of the completion sentence from the offer. |
| Q02 | The value sentence is the same one a competitor would write. |
| Q04 | The practice step needs data or tools the person does not have. |
| Q05 | The buyer is too broad to pick one real person from. |
| Q06 | The quoted pain does not sound like the buyer at all. |
| Q08 | The person reads "reported demand" as validated demand. |
| Q09 | The person knows nobody in the audience and the introduction draft is not sent. |
| Q10 | The draft is edited until it sells, or is never sent. |
| Q11 | The person avoids saying a price in the conversation. |
| Q12 | The step is clear but not taken within 72 hours. |
| Q13 | The person does not come back after contact. |

## Other dimensions

| Dimension | Status | Basis |
|---|---|---|
| Technical | TESTED | CI run 49784516423 on d3fabd1: 214 of 215 pass; the one failure is the intended `ready-390` screenshot change waiting for the owner. Widths 320 to 1920 including 360, 390, 768, 1366 and 1920 (`test/layout-journey.test.mjs`). |
| Usability | Partly TESTED, not VERIFIED | One moderated field session found five breaks. Three were fixed and are enforced by a browser test (Q04 and Q12 screens: small-part step, typed English direction, way back on top; logo opens a new tab). None has been re-observed with a person. |
| Behavioural | UNVERIFIED | No user data. |
| Business | UNVERIFIED | No user data. |

## Summary

- Model route, after this branch: 9 of 13 questions meet their minimum on synthetic evidence. Q02 does not (6 against 7.5). Q12 needs pilot data. Q03 and Q07 have no check.
- Local route: Q01 and Q12, both on the path to an external action, stay at 4. The local route is not ready for an unmoderated public pilot.
