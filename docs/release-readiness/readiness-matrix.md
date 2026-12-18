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

# The optimization mandate, 2026-12-17

Everything above belongs to 16.12 and stays as it was written. This part scores the mandate's six criteria and 25 questions with the rubric in `acceptance-criteria.md`. The author of the code gave none of the scores below.

## What was read

| Name here | What it is | Can a visitor open it today |
|---|---|---|
| Production | `main`, a2890de | yes |
| Advanced branch | 945c4dc with its flags on, rules only. The model is off there | only with a Vercel login |
| First candidate | the new path as it was before the first reading | no |
| Final candidate | the new path after the fixes of that day: the approved `app.js` with `proposals/early-value.patch` applied | no, see decision 10 in `owner-decisions.md` |
| One page | the same questions on one sheet, without logic. The simple alternative the mandate asks for | no |
| Plain chat | the answer of a strong general model to the same text | anybody has one |

Status of every content score: **SIMULATED**. The people are written, the readers are models of the same family as the author, and each reader wrote the plain chat's answers itself. That is not an independent validation. What people understand and do: **UNVERIFIED**.

## First reading: four people, before the fixes

| | Weight | Floor | Production | Advanced branch | First candidate | One page | Plain chat |
|---|---|---|---|---|---|---|---|
| E1 perceived value | 20% | 8.5 | 2 | 2 | 5 | 4.5 | 6 |
| E2 resources and abilities | 20% | 8.0 | 4 | 2.5 | 3 | 4 | 6 |
| E3 demand | 20% | 7.5 | 3 | 2.5 | 3 | 2.5 | 5.5 |
| E4 matching and feasibility | 20% | 8.5 | 2 | 3 | 6 | 5 | 5.5 |
| E5 actionability | 10% | none | 3.5 | 3 | 3.5 | 4 | 6.5 |
| E6 learning | 10% | none | 2 | 3 | 4 | 3.5 | 5 |
| **Weighted** | | **8.0** | **2.75** | **2.6** | **4.15** | **3.95** | **5.75** |
| Hard thresholds broken | | 0 | 0 | 2 | 1 | 3 | 3 |

The lowest of the four people sets each score. The reader found that this rule is severe and kept it. The broken threshold of the first candidate was truthfulness: it presented a family event as work that was done. That is fixed, and `remaining-risks.md` row 29 says what is left of it.

## Second reading: four other people, after the first round of fixes

A new reader, four people it invented itself, and a stricter line. It wrote the plain chat's answers after reading the criteria, so it calls that column a best case and guesses that it is 1 to 1.5 points too high. The weighted row is computed here from the reader's six scores.

| | Weight | Floor | Advanced branch | Second candidate | One page | Plain chat |
|---|---|---|---|---|---|---|
| E1 perceived value | 20% | 8.5 | 2 | 4 | 3.5 | 6.5 |
| E2 resources and abilities | 20% | 8.0 | 2 | 4 | 3 | 6.5 |
| E3 demand | 20% | 7.5 | 2 | 3.5 | 2.5 | 5.5 |
| E4 matching and feasibility | 20% | 8.5 | 1 | 6 | 4 | 5 |
| E5 actionability | 10% | none | 2 | 3 | 4.5 | 7 |
| E6 learning | 10% | none | 1 | 2 | 4.5 | 5 |
| **Weighted** | | **8.0** | **1.7** | **4.0** | **3.5** | **5.9** |
| Average of all 24 scores, not only the lowest | | | 2.1 | 5.0 | 4.3 | 6.5 |
| Hard thresholds broken | | 0 | 3 | 2 | 3 | 3 |

The two readings must not be compared level with level: other people, another reader, a stricter line. Within the second one, the reader says that the gap between the candidate and the one page is smaller than its own uncertainty.

**What went in and what came out, for each score of the second candidate.** The score is that of the weakest of the four people.

| | Score | Person | What they wrote | What the screen said | After the fixes |
|---|---|---|---|---|---|
| E1 | 4 | a car mechanic | a neighbour paid 250 ₪ for a check, and three more asked | «לא מצאנו בטקסט דבר אחד מסוים שכבר עשיתם.» | fixed: the paid check opens the screen, in their words |
| E2 | 4 | the same | the same | «לא תואר מקרה רלוונטי.» | fixed |
| E3 | 3.5 | a speech therapist | what parents ask for between sessions | «הורה יוצא», as words to search for | fixed: the field stays empty when nothing in the text fits |
| E4 | 6 | the mechanic | 10,000 ₪ a month with 3 hours a week | «לקוח אחד צריך לשלם 10,000 ₪ על שעתיים עבודה שלכם, 5,000 ₪ לשעה.» | true, and kept. The price really paid now stands above it |
| E5, E6 | 3 and 2 | the mechanic | chose to change the direction | «אפשר להוריד עותק או לסגור את הדף.» | partly: the screen now says which number does not fit, and the step sends them to one of those who asked |

**The broken thresholds of the second candidate: truthfulness and evidence integrity.** Two of the four people read something untrue about themselves: the mechanic above, and an events producer whose «עכשיו קצת שקט» was shown as the result of their project and written into the message. Both are fixed and have tests that fail when the fix is taken out. **Nobody has read the candidate since.** The scores stay those of the version that was read, and no higher score is claimed.

**The reader's answer to "where would you send these people":** the plain chat, for all four. If it has to be a tool, the candidate, and only after the two faults above are fixed. What it found and is still open is in section 7 of `release-report-2026-12-17.md`.

## The 25 questions

The first reader answered them for every version. Yes means that all four people got an answer that is right and can be acted on, no means that none did. Nobody read the final candidate against this list, so the last column says only what changed in the code and which test holds it. It gives no score.

| Q | Question | Production | Advanced | First candidate | One page | Chat | Changed since that reading, and what holds it |
|---|---|---|---|---|---|---|---|
| Q01 | What I can already do that can be sold | yes | partly | partly | yes | partly | a life event is no longer taken for work, 2 of 101 against 52 of 101. `own-words.test.mjs` |
| Q02 | What is special about my value | no | no | no | no | partly | nothing. The tool calls nothing unique and compares with nobody |
| Q03 | Which service | yes | yes | partly | yes | yes | the offer is worded from the person's sentence and stays editable. `own-words.test.mjs` |
| Q04 | Can I deliver it | partly | no | partly | partly | partly | one line about the contract for work done at an employer. `_told-facts.mjs` |
| Q05 | To whom | partly | partly | partly | partly | yes | who already paid or asked comes first. `_told-facts.mjs` |
| Q06 | Which problem | partly | partly | partly | partly | partly | what was hard is told as the person's own case and never as the buyer's. `first-message.test.mjs` |
| Q07 | Why now | no | no | no | no | no | nothing. Only dated notices speak about time |
| Q08 | Evidence of demand | partly | no | partly | no | partly | asked and paid are two different facts. `_told-facts.mjs` |
| Q09 | Whom to approach | partly | partly | partly | partly | yes | an idea next to an empty field, marked as an idea. `_told-facts.mjs` |
| Q10 | What to say | no | partly | partly | partly | yes | nothing is told twice, no price, no word the person did not write as theirs. `first-message.test.mjs` |
| Q11 | Which price to test | no | no | partly | partly | partly | the sum somebody already paid is set against the hours. `economic-scenario.test.mjs` |
| Q12 | Next action | partly | partly | yes | partly | yes | |
| Q13 | How will I know | no | partly | partly | yes | yes | every reported result has a lesson and a next step. `early-value.test.mjs` |
| Q14 | Income in scenarios | no | no | partly | partly | partly | what is needed is said after the expenses. `economic-scenario.test.mjs` |
| Q15 | Time and effort | no | no | yes | partly | partly | |
| Q16 | Income per hour | no | no | yes | no | partly | |
| Q17 | Shortest way to a first income | no | no | partly | no | partly | who already paid comes first |
| Q18 | What the buyer already pays for | partly | partly | partly | partly | partly | a short search with the person's own words. `payer-search.test.mjs` |
| Q19 | Cost of doing nothing for the buyer | partly | partly | no | partly | partly | nothing. The tool has no source for it and says none |
| Q20 | Why me | partly | no | partly | partly | partly | the draft opens with the deed and its result |
| Q21 | Resources usable now | partly | partly | partly | partly | yes | |
| Q22 | What can be sold without building more | partly | partly | partly | partly | yes | «ready-made» is one of the three ways |
| Q23 | Which alternative suits my goals | no | no | partly | no | partly | the three ways stand next to each other with the same numbers |
| Q24 | Which information would change the decision | partly | no | yes | yes | yes | |
| Q25 | What I can do now that I could not before | partly | no | partly | partly | partly | |
| | **Yes / partly / no** | 2 / 13 / 10 | 1 / 11 / 13 | 4 / 18 / 3 | 4 / 15 / 6 | 9 / 15 / 1 | |

For the 13 questions of 16.12 the local scores above (4 to 8) stay valid for the default path, which did not change. They were given by the author and the new ones by a reader who looked for faults, so the two columns must not be subtracted from each other.

## Machine evidence

| What | Result | Pass condition, written before the code |
|---|---|---|
| Development set: deed found | 1 (48 of 48) | 0.9 |
| Development set: abstains when there is no deed | 1 | 0.9 |
| Development set: result found | 1 | 0.8 |
| Development set: a result that is not there | 0 | 0.1 at most |
| Goal and hours read wrongly | 0 | 0 |
| Quotes that are not in the text | 0 | 0 |
| Frozen calculations | 1 | 1 |
| Missing or contradictory inputs | 1 | 1 |
| One changed fact at a time, 18 cases | 1 | 1 |
| First closed set, 26 texts and 14 calculations, run once at 21:15, before the last round on the reading | deed 0.667 **missed**, abstains 0.75 **missed**, result 0.455 **missed**, false result 0.143, goal or hours wrong 0, goal and hours found 0.727, calculations 1, foreign quotes 0 | 0.75 deed, 0.8 abstain, 0.65 result, 0.15 false result at most, 0 wrong goal or hours, 0.7 goal and hours found, 1 calculations, 0 foreign quotes |
| Second closed set, 40 texts by another model, run once at 21:36 on the final reading code | deed 0.846, abstains 0.929, result 0.688, false result 0.3 **missed**, goal or hours wrong 0, goal and hours found 0.667 **missed**, foreign quotes 0 | the same lines, set before the first run |
| Own sentence on the first screen, where the approved version asks a question first | 24 of 30 and 21 of 26 development texts, 24 of 40 in the second closed set | none was set |
| The older set, rules only | 13 of 30, as before | not lower than 13 |
| The older set, recorded model run | 30 of 30, as before | not lower than 30 |
| One changed fact at a time, older set, rules only | 1 of 7, as before | none was set |
| Screens of today's links, with and without the change | 432 of 432 the same text and fields | the same |

## Hard thresholds, final candidate

| Threshold | Status | What was checked | What could still break it |
|---|---|---|---|
| Truthfulness | TESTED, with a known gap | every quote is copied from the text, in the new set, in both closed sets and in 211 more written answers. In 3 of 10 new texts without a result one of the person's sentences was still given as what came of the deed; one click takes it out | the person does not notice, and sends the draft as it is |
| Privacy | TESTED | no request leaves the page on this path before a click; a search link carries only the words in the visible field | a person types a name into the field and presses search |
| Evidence integrity | TESTED | every number names where it came from, and the name changes when the person types over it | |
| User authorization | TESTED | nothing is sent or booked; every draft is copied by hand | |
| Critical accessibility | TESTED, not with a screen reader | keyboard, names, contrast and overflow from 320 to 1920; axe-core 4.14.1 on 17 screens at 390 and 1280 has no WCAG finding and one piece of advice, inner screens without a first-level heading, the same in today's version | reading order in a real screen reader |
| Financial representation | TESTED | no promise words; a sum a person needs is never called a market price | a person reads «what you need» as «what you will get» |
| No fabricated buyers | TESTED | an idea whom to approach comes only from words in the text and is called an idea | |
| No fabricated market evidence | TESTED | every notice has a date and a link, and a notice for a job is not called a budget for a service | a notice closes between two updates |

## Gates

**Gate 0, engineering integrity: met for the candidate, with one limit.**

| Condition | Status | Evidence |
|---|---|---|
| Critical tests pass | TESTED | 366 tests on the development machine, 364 pass and 0 are skipped. Two fail. `ready-390` waits for the owner's approval. The Back test of 16.12 passes alone, and it fails for the approved version too when the machine is short of memory (decision-log D24). The tests of the new path run on the proposal, not on this branch's `app.js`. On GitHub (run 50262882666): 369 tests, 368 pass, and only `ready-390` fails |
| No critical regression | TESTED | 432 screens of today's links carry the same text and fields; the older set is at 13 of 30 by rules and 30 of 30 on the recorded model run, as before |
| No sensitive information, no invented evidence, no false economic claim | TESTED | the table of hard thresholds above, with the known gap in its first row |
| Model failures are handled | TESTED | 503, empty answer, HTML, no items, offline and timeout all reach the person's own sentence, with a notice |
| Nobody is blocked by accident | PARTLY | Production opens for everybody; a Preview asks for a Vercel sign-in, so an invited person could not open it |
| Rollback | TESTED | without `pilot=1` the page is today's page; `git apply -R` gives back the approved `app.js` byte for byte |

**Gate 1, ready for a moderated pilot: not met.**

| Condition | Threshold | Second outside reading | Met |
|---|---|---|---|
| Weighted score | 8.0 | 4.0 (4.15 in the first reading) | no |
| Early value and motivation | 8.5 | 4 | no |
| User diagnosis | 8.0 | 4 | no |
| Demand discovery | 7.5 | 3.5 | no |
| Matching and execution | 8.5 | 6 | no |
| Truthfulness and evidence integrity | 9.0 | broken in the reading; fixed since and not read again; the second closed set still has 3 false results in 10 | no |
| Economic calculation | 10 | every frozen calculation is right, and the reader recomputed every number on the screens | yes |
| Critical factual or privacy failures | 0 | factual: 2 people of 4 in the reading, fixed since and not read again; privacy: 0 | no |
| Relevant functional scenarios | 95% | development set 100%; first closed set 14 of 26 texts without any fault and 14 of 14 calculations; second closed set 26 of 40 texts without any fault | no |

No version that was read reaches 7 in a weighted sum. The plain chat has 5.75 in the first reading and 5.9 in the second.

*A fault in a threshold, reported and not used.* 8.5 for early value and for matching cannot be reached before real people use the tool, because the earlier brief caps simulated evidence at 8 (`acceptance-criteria.md`). The proposal is 8.0 for these two in this gate. By the original thresholds and by the proposed ones the result is the same: not met.

**Gate 2, community release, and Gate 3, broad release: not run.** Both need real people, at least 10 for Gate 2. The owner's own gate of 14.12 stands beside Gate 2 in `pilot-protocol.md`: a conversation with a possible buyer in which a price was said, within 30 days.

## Coverage

| Layer | What was covered | What was not |
|---|---|---|
| Technical | unit, browser, frozen sets, deliberate breaks, the approved and the proposed `app.js` | a slow connection, an older phone, a screen reader, the model switched on |
| Product quality | two readings of four written people each, five full journeys, 211 more written answers | texts from real graduates |
| Behaviour | nothing | everything: what people understand, choose and do |
| Commercial | nothing | everything |
