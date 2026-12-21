# Decision log, release readiness, 2026-12-16

Branch `release/readiness-2026-12-16`. Nothing here is merged into `main` or deployed to Production. Each change lists the alternatives that were weighed, the reason for the choice, and how to undo it. Preference order, from the mission brief: remove or simplify before adding; deterministic code before a model; no new infrastructure.

## D1. One release branch that carries the pilots (1c39822, 76f7e53)

- A. Start from `main` and re-apply only the field fixes.
- B. Start from the behavioural fix branch only.
- C. Merge the demand-source pilot (#47, draft), the measured pilot and the behavioural fix into one branch. Chosen.
- Why: a pilot runs the build that has the price-after-need fix and the consent-gated measurement; testing anything else would test a build nobody will use. Every pilot stays behind its own flag and is off with default flags.
- Cost: the diff against `main` is large (129 files). The PR is a draft for review, not for merging as is.
- Undo: delete the branch; `main` is untouched.

## D2. Freeze the scenarios before the first run (346a9cf)

- A. Write scenarios while looking at outputs.
- B. Freeze 30 personas and 7 counterfactuals first, split 20 dev and 10 holdout, record the sha256. Chosen.
- Disclosure: after the first holdout run, two checks were narrowed because they misfired on correct output: p18 (a negation was read as a claim) and p26 (a check applied to a scenario it did not fit). The scenarios themselves were not edited; the hash still matches (`bf6ae2d3...`). Holdout results are therefore weaker evidence than a clean holdout would be.

## D3. Outreach drafts quote the buyer's pain instead of claiming it (b08c709)

Problem: the pain field is written in the buyer's voice ("we keep..."). Every draft spliced it into the sender's sentence, so the draft claimed the recipient had a problem they never stated. Model layer 6/30 before.

- A. Quote the pain as how the situation may sound and ask whether it is familiar. Chosen. Deterministic, four string templates in `journeyOutput`.
- B. Ask the model to rewrite the pain in the third person. Rejected: a prompt change needs paid runs, varies between runs, and does nothing on the local path.
- C. Drop the pain from the draft. Rejected: the draft loses its only concrete hook.
- Result (`scripts/readiness-eval.mjs`): model layer 30/30 (holdout 10/10); local 11/30 to 13/30; the two local `pain_voice` failures are gone.
- Undo: revert b08c709.

## D4. Model failures tested through the real browser path (295c56e)

- A. Unit tests with a mocked `fetch`.
- B. A Chrome test that injects 503, empty, HTML, no-items, offline and timeout answers into the page's own `fetch`, plus a double submit, a reload and a back. Chosen: it exercises the abort, parse and fallback code the participant actually runs.
- Also added journey widths 768 and 1366; 360 and 1920 were already covered (`test/layout-journey.test.mjs`).

## D5. Field-session fixes (d3fabd1)

Each defect was planted back into the code once and the new browser test caught it (`test/field-2026-12-16-browser.test.mjs`); the code was restored after each plant.

### C1. Links that leave the tool
- A. Open every external link in a new tab, and say so in the logo's label. Chosen: two attributes per link, no text change.
- B. Remove the logo link. Rejected: the business site is the only way to know who made the tool.
- C. Ask before leaving (`beforeunload`). Rejected: a browser dialog on a logo click is more friction than the problem.

### C2. Way back on the action screen
- A. A quiet "back to the previous step" link at the top of the action screen, sharing one handler with the bottom control. Chosen. On the UX-pilot path the top link already existed and is not doubled.
- B. Move the bottom row up. Rejected: it would push the primary action below the fold.
- C. Make the progress rail clickable. Rejected: a larger change to a component that tests and the visual baselines lock.
- D. Push a history state so the browser Back button returns a step. Deferred: it changes navigation on every screen.

### C3. "A small part" pasted the whole deliverable back
- A. `smallPartStep()`: a short, single deliverable is still named; a long one, several sentences, or one joined by "or" gets "the deliverable you described includes several things; pick one, and a small part of it". Chosen: deterministic, no new field.
- B. Have the model rewrite the deliverable into one small part. Rejected: the model is off on the public path, and it adds cost.
- C. Ask for a single offer at the deliverable field. Rejected: adds friction at entry and works against the three-required-questions budget.

### C4. Typed English inside Hebrew sentences
- A. `bidiText()`: each Latin run goes into its own `<bdi>`; a value with no Hebrew gets `dir="auto"`. `textContent` is unchanged, so copied and saved text stays plain. Chosen.
- B. `dir="auto"` on the whole element. Rejected: it flips the Hebrew sentence when the first strong letter is Latin.
- C. Unicode isolate characters around the run. Rejected: they get copied into the saved and exported text.
- Scope: the action screen's render points (fact rows, next step, offer line, summary title, both intervention reasons). The opportunity map, export and drafts are not covered (see remaining risks).

### Not built, on purpose
- A strength reflection on the existing-direction route: the host did it by voice in the session; the route has no equivalent. Feature work is deferred by the owner's instruction to finish the deploy gate and the behavioural checks first.
- An English interface: an owner decision (see `owner-decisions.md`).

## D6. Configuration left as it is

- The model route on this Preview reports `connected:false` (`/api/status`, 16.12). Turning it on is an owner decision because it spends API credit (daily cap in `api/_lib/limits.js`, default 3 USD).
- No change to Vercel settings, environment variables, CRM, automations or Production. No message was sent to anyone.

## Cost of this round

- One recorded model run for the evaluation: 1.6334 USD (claude-opus-5-5). The evaluation replays it; re-running the evaluation costs nothing.
- No paid service was added.

---

# Round of 2026-12-17: own words first, and an early calculation

Branch `opt/early-value-2026-12-17`, on top of `opt/three-layers-2026-12-17` (945c4dc). Everything a visitor can see sits behind new flags. Nothing is merged and nothing is deployed to Production.

**Standing of the code and the copy.** `app.js` is a locked file. Only the send offer (945c4dc) was approved in it. Everything below that needs a change in `app.js` is therefore a proposal: `proposals/early-value.patch`, with the new wording in `proposals/early-value-wording.md`. The new modules are on this branch, and the approved `app.js` loads none of them. While it was being built, four commits on the author's machine carried the change inside `app.js`, with a re-pinned lock. No approval covered that. It was taken back before anything was pushed. This branch was rebuilt from 8315e4f, and every commit on it holds the approved file and the approved lock. The decisions below were made one at a time, and their code is together in 5491096.

## D7. Give the person's own sentence back before asking anything (3999d51, 5491096)

28 of the 30 frozen texts got a clarifying question on the route without a model, in many cases after the person had already written the answer.

- A. Leave it. No risk, and the first screen keeps giving nothing.
- B. Turn the model on. Probably the strongest reader. Costs money, sends the text out, and is the owner's decision.
- C. Add rules per profession. Rejected on 9.12 as fitting the examples.
- D. Show all of the person's sentences and let them pick. No misreading, no first proposal.
- E. Recognize a deed and a change by the structure of the sentence, quote it, and stay silent when there is none.

Chosen: E, with D kept inside the screen as a way out. Why: a quote cannot be an invention, and silence keeps the older question. Cost: a reader can be wrong about which sentence matters, so it is always editable. Result: 24 of those 28 now open with their own sentence. Undo: drop `own=1`.

## D8. One calculation screen, backwards from the person's goal (3999d51, 5491096)

- A. A price range for the service. Rejected: no source, and it would be read as advice.
- B. Ask what income the person expects. Rejected: they do not know, and it is a forecast.
- C. A weighted score between directions. Rejected: false precision.
- D. Ask for a wanted sum and free hours, and work out customers, price and hours for three ways to sell the same experience.

Chosen: D, optional, after the direction and before the decision. The person's numbers are marked as given, as an assumption or as a calculation. No way is chosen in advance. Undo: drop `econ`.

## D9. The scenario never becomes a price for a buyer (5491096)

- A. Copy the price from the calculation into the price field of the offer. Saves typing.
- B. Keep them apart, and open the price field only after a buyer is named and a need was reported, as before.

Chosen: B. Why: an early price anchors the conversation before the need is known (H5, H6). `test/walk-early-value-browser.test.mjs` fails if a number enters the draft, or if the price field is filled or opened before a need was reported.

## D10. Say what the customer is asked for, only when the hours fit (5491096)

A calculation that fits the person's week reads as good news. It says nothing about the buyer.

- A. Add a warning line to every answer. Already there, and easy to skip.
- B. When the hours fit, say the same result from the buyer's side: how much one customer pays for how many hours, and that it was not checked with anyone.

Chosen: B. Undo: take `buyer` out of what `verdict` gives back (`economic-scenario.js`).

## D11. Somebody who was already asked for help starts with that person (5491096)

- A. The same general step for everyone.
- B. When the person reported that somebody already asked, or already paid for similar work, the first step and the draft turn to that person, with no price in them.

Chosen: B, only on the new path. Undo: stop passing `askedFor` to the messages in `first-message.js`.

## D12. Two fixes that reach the older path

- The calendar file had no real line breaks, so a calendar program could refuse it. Fixed in `calendar-file.js`. Once the proposal is applied, it changes the file for anyone who already used `aarrr=1`; this is the one thing the proposal changes outside the new addresses. It was checked against the format in a test and was not opened in a calendar program.
- `measure.js` is untouched, and the two new screens are reported as `screen:other` if measurement is ever on.

## D13. A search step before a first conversation

Without a way to look for a buyer, the last screen asked a person to name an audience and to write to somebody they do not know.

- A. Names of companies or people. There is no source that may be used.
- B. Links to job boards for a fixed list of trades. Covers few kinds of work and goes out of date.
- C. One general search with the words in the visible field, opened only by a click, with the signs to look for and what they do not prove.

Chosen: C, in `payer-search.js`. It also opens when no audience was named. Only the words in the field leave the page. Undo: do not apply the proposal.

## D14. Two answers of the calculation that were read as good news

- **Only the work fits.** When the hours of the work fit the week and no time was written for finding customers, the answer now says so, and shows what is left for that.
- **The hours fit and the money does not.** When costs take part of the sum, the answer says how much is missing and which price or how many customers would close it.

The frozen specification keeps its three states. The two answers are wording on top of them, in `verdict()`.

## D15. A hostile review, and what was done with it

A separate reader (the same model family, so not an independent validation) walked the version of that hour as seven kinds of reader. It was given outputs and the code, without my scores. It reported 14 findings and said four of them block a pilot.

| | Finding | What was done |
|---|---|---|
| 1 | the screen said the work fits the week, and left out the hours it takes to find customers | D14 |
| 2 | an ordinary text was swapped for a ready-made offer, 4 of 12 | D16 |
| 3 | the first message did not say who, why me, or anything for the recipient | D17 |
| 4 | a person without a story met three old questions and a form | D16 |
| 5 | the tool asked whom to contact and gave no help | D13 |
| 6 | the price was said to come only from the person's numbers, while the number of customers was the tool's | every number carries its origin, and a customer count nobody changed is marked as an assumption |
| 7 | the monthly sum read as a forecast | it is written as a condition, with how many new customers it means in a year and «זה עוד לא נבדק מול קונה» |
| 8 | choosing a way added a promise to the person's sentence, in their name | the added words are short, such as «בליווי אישי», and the full new sentence is shown above the button |
| 9 | failures were dropped from the story, and grief was turned into an offer | reading rules, each with a row in `test/own-words.test.mjs` |
| 10 | a sum that belongs to somebody else was taken as the person's goal | reading rules, each with a row in `test/own-words.test.mjs` |
| 11 | the filled button was the one that ends | «לבדוק אם מישהו צריך את זה» is the filled one |
| 12 | the calculation screen was long, and many questions stood before the draft | limits are folded, and the question about support comes only after somebody asked or paid |
| 13 | nothing about duties to an employer | a note under the draft |
| 14 | a real answer from a person led nowhere | D18 |

The same reader preferred a plain chat in four journeys out of five, called one a tie, and liked three things better in the tool: the turning point worked out from the person's own hours, the origin beside every number, and what happens after a real answer. This is an opinion by a model, and the reader also wrote the chat side. It is reported and not argued with.

## D16. The person's words first, on every route

- A. Keep the ready-made direction first, and offer the person's sentence beside it.
- B. Show the person's own sentence first, and keep the ready-made direction one click away.
- C. Remove the ready-made directions.

Chosen: B. A person whose text holds no deed gets one question, «מה מבקשים מכם שוב ושוב?». An answer to it is kept as a request and never shown as something the person did.

## D17. A first message made of the person's sentences

`first-message.js` builds the draft from what the person did, what changed and what it was like before. For someone who already asked or paid it opens with that. It ends with a question that can be answered in one line. Three notes under it say what to check before sending: private details, duties to an employer, and a word whose meaning only the writer knows. No model writes any of it.

## D18. After a real answer

A person who heard about another problem writes it and goes on with it. A person who was asked for a price finds the price step open. Both had a sentence of advice and no place to act on it.

## D19. Test the proposal on a patched copy

- A. Keep the change in `app.js` until the owner answers. Not allowed.
- B. Leave the new path untested until the approval.
- C. Apply the patch to a copy of the approved file in a temporary folder, and run the tests on that copy.

Chosen: C, in `test/_proposal.mjs`. The repository file is read and never written. A patch that stops fitting fails the tests. The result is a claim about the proposal, and not about the branch's `app.js`.

The browser walks share one browser and clear its storage between journeys, because one browser per journey pushed an older test over its time limit (see also D24). No older test or limit was changed. The branch itself was compared once with the approved version (945c4dc) on 432 screens over 12 addresses: text and fields are the same in all of them.

## D20. The strongest case had the weakest message

Found while reading the five example journeys as the person who receives the message. Someone who already reported a need, has an example and knows the buyer got «יש לי הצעה לפיילוט קטן» followed by the offer. The story and the result, which every weaker case already had, were missing.

| Option | What it gives | What it costs |
|---|---|---|
| A. Leave it | nothing to test | the case closest to money reads like an advertisement |
| B. Put the story before the old sentence | the proof is there | the same thing is told twice, once as a deed and once as an offer |
| **C. The story, then a small offer of «something similar»** | the proof, one short offer, and a price only if the person wrote one | the offer is spelled out only when the person worded it differently from the deed, so the code has to compare the two |

Chosen: C, in `pilotMessage` (`first-message.js`). Without a deed in the text the older draft stays. Six deliberate breaks, none silent.

Walking the same journey to its end showed a second hole. The small offer names no price, so the likeliest answer is «שאלו אותי כמה זה עולה», and that answer was offered only after a first conversation, not after an offer. It is now in both lists (`action-outcome.js`), with the same next step: agree in writing what is included, then say one price. The price field opens and stays empty.

## D21. Read by somebody who did not build it, next to four other ways

The five example journeys were written and read by the author. So another reader got four new made-up persons (a payroll controller, a dental secretary, a tour guide, a ward nurse) and five outputs for each of them under shuffled letters. The reader saw the anchors in `acceptance-criteria.md` and not my scores. The lowest of the four persons decides every score.

| Version | E1 | E2 | E3 | E4 | E5 | E6 | Sum of 60 |
|---|---|---|---|---|---|---|---|
| Candidate, as it was before the changes below | 5 | 3 | 3 | 6 | 3.5 | 4 | 24.5 |
| Production | 2 | 4 | 3 | 2 | 3.5 | 2 | 16.5 |
| Advanced branch (945c4dc) | 2 | 2.5 | 2.5 | 3 | 3 | 3 | 16 |
| One page with the same questions | 4.5 | 4 | 2.5 | 5 | 4 | 3.5 | 23.5 |
| A plain chat | 6 | 6 | 5.5 | 5.5 | 6.5 | 5 | 34.5 |

What it says:

- The candidate is clearly better than both earlier versions, and no better than one page with the same questions.
- The plain chat was better on five criteria of six. The exception is the calculation (E4).
- None of the five reaches 7 on any criterion for all four persons, and none answers "why now".

How far it can be trusted: the reader is the same model family, so this is not an independent validation. It wrote the chat answers itself after it had written the persons, and it asks to discount the chat's lead for that reason. It read a copy of the candidate from before the changes below.

| Finding | What was done |
|---|---|
| A sum that somebody had already paid was ignored, and a lower price from the calculation stood in its place | the sum is a number of its own, marked «כתבתם»: what it gives in the hours there are, and again next to the question about the price. It enters no draft and no price field |
| Stopping was accepted without asking what would change it | one open question, kept on the page and in the copy |
| "To whom" was handed back to the person | whoever already paid or asked comes first. After that, an idea from a place the person named: two at most, on a button, marked as an idea |
| Nobody reminded employed people to check their contract | one line on the last screen, only when the text tells of work done for an employer |
| «כבר ביקשו עזרה או שילמו» put two different signs into one sentence | two sentences |
| The word «דוח» alone brought notices for data work | a report counts only when somebody keeps it up or gathers it |
| The calculation screen was heavy | from 340 words and 26 numbers to 271 and 19 for the secretary, and from 292 and 22 to 229 and 15 for the nurse |

Looking further in the same direction brought three more faults, all in my own code. The part that reads the text took 52 of 101 ordinary life events for a deed that can be offered («שכרתי דירה», «השתחררתי מהצבא»); now 2 of 101, and 1 of 35 real deeds is missed. Some masculine forms and some infinitives were wrong. And the price that «fits the hours» left out the expenses, so a person who charged it would not have reached their sum. No test had caught any of the three. Each now has a test and a deliberate break.

Not solved: "why now" needs information from outside the text, and what the tool says after an answer is a fixed line for each kind of answer. These four persons are known now, so they can no longer serve as a test.

## D22. A second reading, and why the loop stopped here

The fixes of D21 needed a reader who had not seen them, and people that I had not written. So another reader invented four: a warehouse man, a speech therapist, a car mechanic and an events producer. It read four versions without labels. The table is in `readiness-matrix.md`; by the mandate's weights the candidate has 4.0, the one page 3.5, the advanced branch 1.7 and a plain chat 5.9.

It also tried to break the candidate, and did. For two of the four people the screen said something untrue about their own story.

| Finding | State |
|---|---|
| **Blocking.** «עכשיו קצת שקט» (her business is slow) was shown as the result of her project, and went into the message | Fixed. A sentence about the writer's own days, income or wishes is never a result. Of 43 such sentences and their opposites written for the check, 13 were misread before and 0 after |
| **Blocking.** A man whom a neighbour had paid, and whom three more had asked, was told that his text holds no single thing he did and no relevant case. The three appeared on no screen | Fixed. A paid request opens the story, people who ask are quoted, the first step goes back to one of them, and «לא תואר מקרה רלוונטי» no longer shows to somebody who wrote about a payment or a request |
| Three acts in a row shrank to the first, so a whole method became «לצלם כל פריט» | Fixed: short acts in one sentence stay together |
| Words to search for were cut out of the offer and meant nothing («הורה יוצא») | Fixed: the field stays empty unless the text gives a place or a role |
| One client at the tool's default count gave an absurd price, and the true line about the 250 ₪ he was paid came last | The price really paid now stands first. The default count stays, marked as an assumption |
| After "I want to change the direction" the page did not say which number does not fit | Fixed: one line from the person's own calculation, next to that choice |
| A plain chat reaches a better first step in about 215 words than the tool in 827 and 1,242 | **Open.** Most of that length is in the locked screens |
| A closed section offers a man who sorts shelves a coordination board he never made | **Open**, older code |
| After "somebody is willing to meet", no hint what to ask them | **Open.** It needs wording for each kind of work |
| The job notices still show for work that is not one of the listed processes, and the last screen repeats the offer three times | **Open**, older code |

Three more faults came up while fixing, all mine. The last screen sent the person back to somebody who had asked, and said in the next line that a message has to wait until a suitable person appears. «הורים מבקשים ממני עזרה מול המורה» was not read as a request, because the word for a teacher made it look like a task from work; I found it because a deliberate break passed silently. And the line about an employment contract appeared to somebody who had built a form for a friend's business, because «חברה» is both a friend and a company.

**Why it stops here.** Two rounds of changes were read from outside, and the strict score stayed near 4, by two different readers. The scores give no reason to expect that a third round of wording would move it, and a third set of written people would again be written by a model. What is missing now is an owner's answer (decision 10, the screens are not connected) and real people. That is the mandate's stop rule B together with C. The candidate was not read again after these last fixes, so no higher score is claimed for it.

## D23. The closed set failed, and one more round on a set nobody had read

The closed set of commit 8a2ebc2 was run once, at 21:15, on code I had already called final. It missed three of its lines: the deed was found in 12 of 18 texts (0.667, the line is 0.75), the code stayed silent in 6 of 8 texts without a deed (0.75 against 0.8), and a result was found in 5 of 11 (0.455 against 0.65). All 14 calculations were right. On the development set the same code had 100%. That gap is the finding: rules written while looking at texts learn those texts.

| Way on | For | Against |
|---|---|---|
| a. Write it down and stop | honest and free | some of the faults are general and cheap to fix, such as a trade told in the present tense |
| b. One round on classes of faults, measured on a set nobody had read | a fresh measure, and an end that is set before it starts | 0.31 USD by the command line's own count |
| c. Add rules until the set passes | the numbers would pass | the closed set turns into a second development set |

**Chosen: b, exactly one round.** Another model (`claude-sonnet-5-5`) wrote a second set of 40 texts from a written instruction (`holdout-2-prompt.txt`), without the code and without the first set. It was frozen in a commit of its own (2058a00, written at 21:22) before any change to the code, and I read none of its texts before the run. Every new rule has a test with sentences of mine and a deliberate break. Of 21 breaks two were silent at first, because an older rule already caught the test sentence; the two sentences were replaced, and both breaks are caught now.

**Result, one run at 21:36 on the final code.** Five of the seven lines for texts pass and two are missed.

| | First set, the code before the round | Second set, the final code | Line |
|---|---|---|---|
| Deed found | 12 of 18, 0.667, missed | 22 of 26, 0.846 | 0.75 |
| Silent when there is no deed | 6 of 8, 0.75, missed | 13 of 14, 0.929 | 0.8 |
| Result found | 5 of 11, 0.455, missed | 11 of 16, 0.688 | 0.65 |
| A result that is not there | 1 of 7, 0.143 | 3 of 10, 0.3, **missed** | 0.15 at most |
| Goal and hours found | 8 of 11, 0.727 | 10 of 15, 0.667, **missed** | 0.7 |
| Goal or hours read wrongly | 0 | 0 | 0 |
| Words that are not in the text | 0 | 0 | 0 |

The two sets are different texts, so the distance between the columns is not a measured improvement on the same people. The first set is exposed since the round began. On it the final code finds 0.889 of the deeds and 0.818 of the results, which says only that the round reached what it was aimed at. The reading code was not changed after the second run.

**What a person would see in the 14 texts with a fault** (my own reading, after the run). In 5 of the 40 the first screen shows a sentence that does not fit: a bot for a brother's shop with «in the end nobody used it» as what came of it, a man who grows avocado whose daily work is given as the result of his daily work, a teacher whose last small act stands in for the main one, a fitness trainer whose next requests are given as a result, and an exercise from a course that is taken for work. In the other 9 a field stays empty, or a quote is a few words too long or too short.

**What was added after it, outside the reading.** A wrong first sentence could already be replaced in one click. The quoted result had no such control, and that is the line the second set missed. Now «זה לא מה שקרה אחר כך» takes the sentence out of the screen and of the first message, and one more click puts it back. This changes no number above.

**What follows.** The next gain in reading is not more rules. It is Claude reading with the person's consent: the offer exists, and turning the model on is an owner decision.

## D24. The browser walks of the new path wait for the older ones

With the new tests in the suite, the test of 16.12 for the Back button failed on the development machine in full runs, and passed alone. Chrome gave the reason itself: `CacheLimitPrunedOnCriticalMemoryPressure`, the page it keeps for Back was dropped for lack of memory. During a full run 200 MB of memory were left free, and Chrome used up to 5,885 MB, most of it for the older tests.

| Option | For | Against |
|---|---|---|
| a. Relax or retry the older test | quick | weakens a test that guards a real behaviour |
| b. Write it down as a fault of the machine | honest | the suite stays red for a reason that has nothing to do with the product |
| c. One browser at a time for all the new walks, in a file that sorts last | no older test changes | the new walks run one after the other |

**Chosen: c.** The walks of the new path are imported into `test/walk-early-value-browser.test.mjs`, and the comparison of the two versions of `app.js` walks one version after the other.

**What it gave.** It was not enough. In the next full run the same test failed again, before the first of the new walks had started. So the approved version's own suite was run as a control, in the same state of the machine. It had passed this test earlier the same evening. Now it failed it too, with 140 MB left free at the lowest point. The failure therefore also happens without any code of this branch. My first explanation, that the new walks cause it, was at most a part of the cause. Option c stays, because it keeps the share of the new walks small (Chrome at 722 MB at most when they run alone). GitHub runs the suite on a machine of its own, and that run decides. It ran on 18.12 (run 50262882666): the Back test passes there, and the only failure is `ready-390`.

**What it says about the product.** A person whose phone is short of memory can meet the same thing: they open another page, come back, the tool loads again, and what they wrote is gone. That is so today as well. It is in `remaining-risks.md`, row 38.

## D25. Demand experiment 01: dated outside evidence behind one flag

The question of 18.12: does a dated outside record change which business a person picks, whether they hold back, or which clarifying question they ask. Both arms of the comparison have to share the route, the questions, the local rules and the interface.

| Option | For | Against |
|---|---|---|
| a. Add the records to the market panel that already exists | least code | both arms would show them, so the comparison measures nothing |
| b. A screen written by hand for the test examples | quick to look good | it tests the hand that wrote it, and the mandate rules it out |
| c. One flag, `evidence=1`, off by default and read only on the new path; records enter from a signed export through a local import with a list of allowed fields | one difference between the arms; the public route is untouched | three lines in a locked file, so the wiring is a proposal |

**Chosen: c.** With the flag off, none of the new files is loaded. With it on, the buyer screen and the last screen get a slot that `demand-evidence-view.js` fills from `demand-snapshot.js`, which is empty in the repository.

**What the contract does in code** (`demand-evidence.js`). The use label decides the display: full evidence, a marked hypothesis, a clarifying question only, or blocked. A record under review, past its review date, with an unchecked source or an unknown label is held back. Two records from one independence group count once. A contradiction or a disqualification blocks the action it concerns. A missing critical fact leads to a question. An organisation is shown by name only when its record may be shown, the link is a safe public one, and the source was checked; this is how the log reads "public and verified". The code gives no deal probability, no numeric confidence and no market price, and an empty answer is a valid one.

**The locked file.** The wiring is three added lines in `app.js`. It is delivered as `proposals/demand-evidence.patch`, stacked on proposal 5, and tested on a temporary copy through `test/_proposal-evidence.mjs`, the way D19 did it. `app.js`, `index.html`, `api/_lib/engine.js` and the lock are byte for byte the same as the base.

**Two rules changed after walking the screens.** The offer sentence the person rewrote is the direction, ahead of the earlier answers. One shared word between the person's task and the record's task leads to a question; two are a fit.

**State on 18.12.** Three exports under the same name were written on that day (11:12, 11:27 and 12:00 UTC), each with its own checksum file. Their checksums, sizes and contents are in `demand-experiment-01.md`. The first holds nine records: eight wait for review, and one allows a clarifying question only, until 25.12. The two later ones hold one record that allows a clarifying question only, until 25.12, and they carry the use label on the opportunity. With any of the three the evidence arm therefore adds a note or a question and names no organisation. The full display was checked on labelled synthetic data only, which is not a verification of the connection. Which of the three is the canonical one from here on is the owner's call.

**Found after the first push (18.12 to 19.12).** PR 54 was opened on the same base outside this work and was seen only after the push. The list of open PRs should have been read before building and before pushing. A trial merge of the two branches is automatic, proposal 6 applies to PR 54's `app.js`, and the tests of this branch pass in the merged tree together with PR 54's two research test files after one fix: the flag-off test now compares the whole path of each loaded file, because PR 54 adds a file with the same base name in another folder. Reading the two later exports showed two defects. A record that carries no use label of its own was held by the import. It now takes the label of its opportunity, and the import report says so (`use_from_opportunity`). A task that the export lists with no record about it was answered on the screen with "there is outside evidence under review". It now gets the note that such a task does not yet appear in the evidence (`no_signals_for_task`). Each fix has a test and a deliberate break that fails it. The details are in `demand-experiment-01.md`.

**Tests.** 45 for the rules, the import and the locks, 41 in the browser (at 390 and 1280, one of them at 320), 10 for the batch runner; all 96 pass locally on 19.12. Deliberate breaks on a temporary copy, rerun after the last change: 88, 25 and 32. Every break failed at least one test, and every unit test, every batch test and every browser test at 390 and 320 was failed at least once (the browser tests at 1280 check the same rules and were not part of the break runs). The whole suite locally at the first commit (`d268c40`): 460 tests, 458 pass, and the 2 that fail are the two that failed before the change (`ready-390`, and the Back test of D24). In CI on `d268c40` (run 50396325352): 463 tests, 462 pass, and the one that fails is `ready-390`; the result for the follow-up commit is in PR 55's description.

**Not claimed.** That scores improved. The outside evaluation has not run, and the evaluator's cases were not opened.

**Cost.** No paid model runs. **Left to the owner:** the wording in the panel, the three lines in `app.js`, and whether records about real organisations enter the repository. Until then the real snapshot stays outside it.

**Undo.** Without `evidence=1` nothing changes. Without the patch the new code is never loaded. Deleting the branch `exp/demand-evidence-01` returns to the state of PR 52.

## D26. The founder is the first user (order of development, 18.12)

On 18.12 the owner changed the order of development. The tool first has to prove economic value for the founder of the business as its first user, and is generalised to other people afterwards. The wider aim of the tool stays.

| Option | For | Against |
|---|---|---|
| a. Keep building for a general graduate first | the public route keeps moving | value stays unproven with any one person |
| b. Write the founder's profile and habits into the rules | fast results for one person | the engine is fitted to one person, and private facts end up in code that is sent to the browser |
| c. One general engine; the founder's profile, private data and sources stay outside the repository and enter as input only | the same engine can be tested on another person later | every run on the founder is a local run |

**Chosen: c.** The order is the owner's decision. The separation is how this log reads the rule against turning one person's traits into general rules.

**What changed in the product code on this day.** The decision itself changed no product code. The batch runner of D25 is the tool for running the engine on one person's descriptions from a file kept outside the repository.

**First run, 18.12.** Four general descriptions of the founder's own work, both arms, the real export, through the batch runner, outside the repository: eight runs. The tool named no person, organisation or date in any of them. The evidence arm added one note, that the checked records hold no task like the one described. The first of the four success tests was therefore not met on this day.

**Second run, 19.12.** The same four descriptions, both arms, on the export that PR 54 reviewed (SHA-256 `587dc511a9c2…`), again through the batch runner and outside the repository: eight runs, all complete. In the evidence arm the buyer screen added the same note in all four: the outside evidence checked up to that day does not yet list a task like the one described. This run also named no person, organisation or dated event, so the first success test is still not met.

**Gaps the run showed.**

1. The "why now" that moves the founder's own work is a dated event with a specific person: a follow-up set in a call, an answer by mail, an interview in the calendar. The tool reads a public export only.
2. The tool was built for a person who has not sold yet. A stage for selling again what was already bought is missing: a service that was bought several times is still offered a pilot to test.
3. The draft opens with what the sender did. The founder's own rule is that a message opens with something of the recipient's.
4. Neither the tool nor the existing queue reads what a person answered after a proposal.
5. Names and call content stay out of code that is sent to the browser. A run on the founder's own list is therefore local only, or on codes. Which of the two is the owner's decision.

**The four success tests, kept apart.** One: the tool finds for the founder an opportunity they would have missed, or advances an existing one, up to income received. Two: the process can be repeated. Three: the mechanism moves to a person with other traits. Four: another person is willing to pay for it. Each is reported on its own.

**Not done without the owner.** Contact with any person, a change in the customer records or in a running automation, a merge, a production deployment.

**Undo.** This entry records an order of work. Reverting it is a new entry.

## D27. What stopped the buyer: one question after the demand answer (19.12)

The question of 19.12: the compass checks whether a need exists (procurement notices, hiring, a public case, and the ladder unknown, known, asked, paid). In 78 recorded calls of the owner, analysed outside the repository with one model reader, a speaker said why their own clients held back in 49 rows. Price against value came up in 13, trust in 13, and "not urgent or no need" in 7. On the owner's own buyers the order is the reverse, and "not urgent" leads. The compass asks only about the reason that came third.

| Option | For | Against |
|---|---|---|
| a. One question after the demand answer, behind `stopper=1`, whose answer adds a matching next step to the card, plus one line in the public-case brief | the demand ladder and the default path stay as they are; the flag is the only difference | five places in a locked file |
| b. Add the reasons to the demand ladder itself | one screen fewer | it changes the default path and the meaning of an answer that already exists |
| c. Keep it in the analysis only | no code | the compass keeps checking only the third reason |

**Chosen: a**, by the owner on 19.12, in a new branch behind a flag.

**What it does** (`demand-stopper.js`). With `stopper=1`, on the direct-access path, once one of the four demand answers is chosen, the same screen asks what stopped a buyer from this audience. There are seven answers: price against value, trust, not urgent or no need, risk, effort on their side, doing it alone, and "not seen yet". The answer is kept in the journey for the current audience, and a new audience is asked again. It adds one line to the visible next-step box at the top of the last screen, in smaller type: what was reported, and the step that answers it. The call sits in the next-step card, which is in a folded section, and the line moves up to the visible box, because the first walk showed it hidden in the folded section where a person would not see it. The title and the reason of the next step do not change. Without the flag the visible box is drawn as before; with it, two classes in `style.css` turn off the default frame of the question and set the size of the line. On the no-access path under the asset pilot, the public-case brief gets one line before its closing caution: look also for what the person said before buying or walking away, and keep the exact quote. Nothing is sent, and the answer stays on the device.

**The locked file.** Unlike D19 and D25, the wiring is in `app.js` itself and not in a proposal, because the owner authorized this logic change. There are five places: one import, one condition in `nextGap`, one call after the demand choices, one call on the next-step card, and one wrapper around `researchBrief`. The lock records the new `app.js` fingerprint, and the previous one under `demandStopper`. `index.html`, `api/_lib/engine.js` and Production are unchanged.

**Not covered.** The question is reached only on the direct-access path, because the demand step is. The brief line is reached only on the no-access path, so a person on one path sees only one of the two. The seven next steps were written from the call analysis, and no participant has seen them.

**Tests.** Seven new tests in `test/demand-stopper.test.mjs`: five for the rules (the flag, the seven answers, one question per audience, the brief line on a sample brief and on the real one) and two in the browser at 390 on the default journey, with and without the flag. Six deliberate breaks (the flag always on, the brief line after the caution, a new audience not asked again, `nextGap` not waiting for the answer, the line not drawn, the line drawn in the folded section) each failed at least one of them. The whole suite locally on 19.12: 469 tests, 468 pass, and the one that fails is `ready-390`, which failed the same way before the change. The wiring keeps `early-value.patch` and `demand-evidence.patch` applying: the import sits on line 6, outside their context, and `nextGap` checks the function with `typeof`, as the flow tests lift `nextGap` out of the file without its imports.

**Not claimed.** That the question helps anyone sell. No participant has answered it. The 49 rows mix the owner's offers and come from one reader.

**Cost.** No paid model runs in the product.

**Where it runs.** The branch was pushed on 19.12, on the owner's word, for a Vercel preview only. It is not merged, and Production is unchanged.

**Undo.** Without `stopper=1` nothing changes. Deleting the branch `exp/demand-stopper-2026-12-19` returns to `a6b36d4`.

## D28. One version to test: the stopper line, with `main`, measured (20.12)

The request of 20.12, from the owner: one version from the stopper, with measurement, with `main` merged into it, and an updated README. The branch is `release/compass-2026-12-20`.

**What is in it.** The stopper line (#49 → #51 → #52 → #55 → the stopper). `main` merged into it adds only the README, because the code of `main` is the behavioral fixes of #48, which the line already holds (10 files conflicted and were resolved to the stopper side; the diff against the stopper after the merge was `README.md` only). The open README update of 18.12 (#53) is merged too, so the README builds on it. Not in it: #54 (the early-value integration of 18.12) and #56 (the research-gap experiment, whose result was to stop).

**Measuring the stopper answer.** Before this, the measured version could not see the answer: the observer maps buttons by their text, and the stopper buttons were not in the map; and the version tag had no `stopper` flag, so stopper visits could not be told apart. Now a family `stopper` (the seven ids, kind "reported") is in `measure-codes.js`, the observer reads the button's `data-stopper`, and `stopper` is in the flag list. The server imports the same lists, so a value the page could not have produced is still rejected. The line under the question said the answer "stays on this device". With consent ticked that would be false, so only then it says that the page sends which answer was chosen, and nothing else. Without consent the line and the behaviour are as before. The privacy page already lists "which ready answer you marked" among what is sent, so it is unchanged.

**Checks on `ff0331d`.** In the browser at 390: with consent only `stopper:price` is sent and every batch carries the flag; without consent nothing is sent. Removing the capture line fails the first of these. The twelve behavioral checks of Gate A: 12 of 12, all valid. The 30 frozen scenarios: local rules 13/30 (counterfactuals 1/7), the recorded model run 30/30 (6/7), no hard failure on either, self-test 15/15. These are the same as on the stopper. The whole suite on the development machine: 475 tests, 474 pass, 0 skipped; the one failure is the `ready-390` screenshot (382x1664 to 382x1700), the same one waiting for the owner's approval since #51.

**Not claimed.** That anyone answers the question, or that the answer predicts a sale. The measured answer is what a person reported, not a verified outcome.

**Where it runs.** Pushed for a pull request to `main`, not merged; Production is unchanged and does not record measurement. Measurement and the model run only on previews of `experiment/measured-pilot-2026-12-14`, where the server settings are; that branch is moved to this version, which is a fast-forward. The participants' link points to a fixed deployment and does not change. Sending a link to anyone is the owner's decision.

**Undo.** Push `experiment/measured-pilot-2026-12-14` back to `a43e42b`. Closing the pull request leaves `main` as it was.

## D29. The fast road: from one sentence to a draft for one person, in three screens (20.12)

The question of 20.12, from the owner: the compass asks for too much before it returns anything, and the first thing it returns is not yet a step toward a conversation. The plan: keep the engine and the default path, and behind one flag show the shortest road from a sentence to a first conversation: one direction, one person, one next check.

**Chosen:** the owner asked on 20.12 for steps 2 and 3 in a new branch behind a flag, and then for step 1 as well. The branch is `exp/fast-road-2026-12-20`, from `release/compass-2026-12-20`.

**What it does** (`fast-road.js`). With `fast=1`:

1. **Directions.** The results screen shows at most three directions, each with what the client gets and the sentence it came from, and one button to choose it. "None of these" opens one field for a sentence in the person's own words, and the road goes on from it. When no direction fits, the field shows at once.
2. **Who to write to first.** Five ways the person knows someone: told me about such a difficulty, knows people who deal with it, knows my work, no one comes to mind, asked not to be contacted. Each gives one step and its reason, and the first three give a draft whose topic is filled from the direction (the state it would improve, else what the client gets) and can be changed. The steps, reasons and drafts are the ones on the public first-contact page, word for word. The draft is only copied by the person; nothing is sent.
3. **What is already known.** Five rungs, lowest first: done it before for someone, know who needs it, have one person to write to, someone described the difficulty in their own words, someone asked for help or paid for something similar. Each is marked "evidence", "first sign" or "unknown". The first rung without evidence sets the next check: what to do, and what counts as evidence. The choice on the previous screen marks the rungs it implies, and the screen says so.

Each screen has a way back: change the direction, or back to the draft with the topic kept.

**Measurement.** Three families in `measure-codes.js`: `fast` (pick, none, own), `relation` (the five ways) and `evidence` (rung and mark), the last two of kind "reported"; and `fast` in the flag list. The buttons carry `data-fast`, and `measure.js` sends only values from the closed lists. The typed topic and the person's own sentence are never sent. The two new screens report the screen codes of the nearest existing screens (`ready` and `demand`), so the funnel report places them, and it labels the version with `+fast`, so these visits are not mixed with the default path.

**The locked file.** As in D27, the wiring is in `app.js`, because the owner authorized it. It is one block of seven added lines just before `clarityLabels`, and no approved line is changed or removed. The block imports the fast road, and with `fast=1` only it replaces `results` (a function declaration) with the directions screen, whose choice opens the two new screens through the existing `show`. `journey` is a constant and is not touched. The place was chosen by the tests: a condition inside `results` or a line at the end of the file broke `early-value.patch`, whose last hunk changes `results` and ends on the last line of the file, and an import near the top broke its first hunks. Between `rankCandidates` and `valueSection` it broke a test that runs the stretch from `AI_METHODS` to `valueSection` outside a module. Where it is now, no hunk of `early-value.patch`, `demand-evidence.patch` or `reading-offer.patch` has context and no test cuts the file, and the first two patches still apply in order. The lock records the new `app.js` fingerprint, and the previous one under `fastRoad`. `index.html`, `api/_lib/engine.js` and Production are unchanged. `style.css` gets rules for the new classes only.

**Tests.** Eleven new tests in `test/fast-road.test.mjs`. Six check the rules and the measured codes: the flag, the five ways and their drafts (none says a word about money), the topic, the order of the rungs, the prefilled marks, and the closed lists. Five walk the browser: without the flag the results screen is as before; with it, the whole road from the example (a direction, a person, copy, a mark, the next check, back to the draft, change the direction); "none of these" with a sentence of one's own; a personal sentence; and a measured walk, in which every batch passes the server's check, carries the flag, and never holds the typed topic. Six deliberate breaks (the flag always on, the block in `app.js` ignoring the flag, the wrong rung first, the choice of a direction not measured, the draft ignoring the typed topic, no prefilled marks) each failed at least one of them. The whole suite on the development machine on 20.12: 484 tests, 483 pass, 0 skipped; the one failure is the `ready-390` screenshot (382x1664 to 382x1700), the same one waiting for the owner since #51.

**Not covered.** The topic is taken from the direction and can read oddly in a draft; the person can change it. The prefilled marks follow from the person's own choice, not from evidence. The bridge from the next check to a priced first case is one line, not a screen.

**Not claimed.** That the road shortens the time to a first conversation for anyone. No participant has walked it.

**Cost.** No paid model runs in the product. The model reading of the sentence is the same as before and runs only where it was already on.

**Where it runs.** The branch is pushed for a Vercel preview only. It is not merged, and Production is unchanged. Sending a link to anyone is the owner's decision.

**Undo.** Without `fast=1` nothing changes. Deleting the branch `exp/fast-road-2026-12-20` returns to `5cc6558`.

## D30. The pain entry: the landing asks what is stuck before anything else (21.12)

The question of 21.12, from the owner: should a question about the pain be the entry gate of the whole product, so the answer can be fitted to the specific problem? The owner's reasoning: people can say what hurts before they can say how they cope with it, so the product should start where the customer starts. The evidence behind the answers: in 78 recorded calls (16.11 to 17.12) customers raised these questions themselves, in their own words and in this order: clients, the product, the niche, the price, what is special. The private count and quotes stay outside the repo.

**Chosen:** a gate only, in a new branch behind a flag, with every answer logged. The branch is `exp/pain-entry-2026-12-21`, from `exp/fast-road-2026-12-20`. Fitting the rest of the road to the answer is left for later, and only for the answer people choose most.

**What it does** (`pain-entry.js`). With `pain=1`:

1. **The landing.** The two route buttons are hidden, and in their place: "What is most stuck for you now?" with six answers: not enough clients; not clear what exactly I sell; have not found my niche; not sure how much to ask; hard to explain what is special about me; something else or not sure. Below them, a quiet button: "I already have a direction I want to check", which opens the existing route.
2. **The first question is unchanged.** Each of the first five answers puts one line above it: what was chosen, and why the question is about what the person already did (for clients: before looking for clients, know what to offer them; for the price: the price rests on what the client receives, and comes after someone says they need it). "Something else" goes to the same question with no line.

The answer changes no direction, no engine output and no path. Back to the routes shows the question again, with the earlier answer cleared.

**Why a gate and not a new road.** The core of the compass is to start from what the person already has. A road that starts from "clients" and answers about clients would drop it. Two of the answers (price, what is special) have no step of their own in the compass; the price opens only after a reported need. The lines say so instead of promising.

**Measurement.** One family in `measure-codes.js`: `pain` (six ids), of kind "reported", and `pain` in the flag list. The buttons carry `data-pain`, and `measure.js` sends only ids from the closed list. A choice also presses the hidden discover route, so the funnel still counts `start:discover`, and the existing-route button presses the hidden existing route.

**The locked file.** As in D27 and D29, the wiring is in `app.js`, because the owner authorized it. It is one block of seven added lines right after the fast-road block, and no approved line is changed or removed. With `pain=1` only it replaces `start` (a function declaration, called at the end of the file after the block runs) with a wrapper that calls the original and then draws the gate on the landing, or the line above the first question. The lock records the new `app.js` fingerprint, and the previous one under `painEntry`. `index.html`, `api/_lib/engine.js` and Production are unchanged. `style.css` gets rules for the new classes only.

**Tests.** Seven new tests in `test/pain-entry.test.mjs`. Three check the rules: the flag, the six answers (every line leads back to what the person did, and none promises clients or money), and the closed lists. Four walk the browser: without the flag the landing and the first question are as before; with it, the gate, a choice, the line, back, "something else" with no line, and the existing route; the usual results screen after a choice; and a measured walk in which every batch passes the server's check and carries the flag. Two deliberate breaks (the flag always on, the line above the first question removed) each failed at least one of them. The whole suite on the development machine on 21.12: 494 tests, 493 pass, 0 skipped; the one failure is the `ready-390` screenshot (382x1664 to 382x1700), the same one recorded in D29.

**Not covered.** The answer is not used yet to fit anything after the first question. Six answers were chosen from the calls; a person whose pain is none of them has only "something else".

**Not claimed.** That the gate shortens the time to value for anyone. No participant has walked it.

**Cost.** No paid model runs in the product.

**Where it runs.** The branch is local only: not pushed, not merged, and Production is unchanged.

**Undo.** Without `pain=1` nothing changes. Deleting the branch `exp/pain-entry-2026-12-21` returns to `dd050b3`.

**Added the same day, after the owner read the replies of the chat model in his own early conversations.** Two changes, owner-approved, with `pain=1` only:

1. **The worth line.** Right after naming what hurts, the next doubt in those conversations was "is this worth anything at all?", and the replies answered it with large figures that did not settle it. One line now sits above every bridge: "Is this worth anything? Before checking whether it is special, we check what someone already needed from you." It answers the doubt with a real case, not with reassurance.
2. **The closing question.** In the one conversation about a real client, the reply ended by asking what the client would expect if it worked perfectly. The same question now closes the directions screen: "If it worked perfectly, what would the person you approach expect you to do for them?", with an optional box whose text stays in the page and is not saved, measured or sent.

The wiring adds one name to the import line and one line inside the pain block in `app.js`, which wraps `results` the way `start` is wrapped; the lock records the new fingerprint, and the previous one under `painWorthClosing`. One new rules test and new checks in three browser tests (the worth line above the bridge, the closing question once on the directions screen with the flag, none without it). Removing the worth line and the closing question failed two of them. The private counts and quotes stay outside the repo.

**Moved after a walk on the preview (21.12).** On the preview the closing question sat at the very bottom of the directions screen, under the button that picks a direction and under the follow-up tools, so a person who picks a direction never reaches it. It is now drawn right above that button's row, and a browser test checks that order; with the old place the test fails.

**Made lean, with a reading budget (21.12).** After the walk the owner said the flow was still poor and showed too many details, and asked for a measure that weighs the friction we build against what people get: people have a budget of words to read, and each stretch has to end in something they get, or they lose focus. Measured on a phone (390 by 844) with `test/_friction.mjs`: a stop is something the person gets or does (a line about their choice or their own words, something made for them, an answer to pick, the text box, the main button, a direction to choose); a stretch is the words read from one stop to the next. Before, with `pain=1`, the longest stretch was 79 words on the landing, 120 on the first question and 121 on the directions, longer than without the flag (70, 74 and 88). Changes, with `pain=1` only:

1. **The first question is asked for the pain.** Each of the first five answers now changes the question itself (for the price: what someone got from you last time, and what it saved them), under one line that echoes the choice. The bridge paragraph and the worth line are gone; the long hint is one line that keeps "the text stays in the browser"; the example in the box answers the new questions.
2. **Less to read.** Under `body.pain-lean` in `style.css`: on the landing, the list of outcomes, the lead, the time line and the example sheet; on the first question, the progress lens, the optional boxes, the long privacy notice (the privacy details stay), two of the three help links and the research basis; on the directions, the disclaimers under the trace, the comparison, the AI picker, the field report and the follow-up tools. The usual flow keeps all of them.
3. **The closing question** is a heading and a box, and for the price it asks what the person would pay for.

After: the longest stretch is 19, 19 and 25 words, the words to read in the first screenful that are neither a choice nor about the person are 34, 32 and 37, and the main button on the directions moved from 1764 to 1281 pixels down. The budget (25 in a row, 45 in the first screenful, 8 things to click) is a hypothesis, not a finding; the first-screenful rule was changed after the first measure to leave out the labels of choices and the person's own words, which are counted as choices and rewards. A new test holds the budget on the three screens of the pain road and checks that the usual road fails it, so the measure cannot pass everything; with the lean rules turned off it fails on the landing (70 words in a row).

**The box starts from buttons (21.12).** The owner asked whether answers should be open or closed. The answer taken: closed to start and to finish the sentence, open for the part only the person knows. Picking is easier than recalling, and the empty box was the heaviest step left. With `pain=1` only (`pain-entry.js`, `renderPainStarters`): above the box, three buttons for whom («בשביל לקוח», «בשביל מישהו בעבודה», «בשביל מישהו קרוב»), then three verbs («בניתי», «הסברתי», «סידרתי»); each writes the start of the sentence into the box through its own input event, and the rows step aside once the person types. The main button waits for two words of the person's own after a starter. The price question asked two things; it now asks one, and its second half («מה זה חסך לו?», with זמן, כסף, כאב ראש) appears after the person wrote and ends their sentence. The buttons carry no data mark: nothing about them is measured or sent. Writing cost, for the same case as the example in the box: 3 words typed instead of 14. The budget test now walks the road with the buttons too; on it the directions screen read 29 words in a row at the bottom, because one more optional link («נזכרתם בעוד משהו שעשיתם?») shows after typed text, so the lean page hides it. Seen, not fixed: the engine shows the first sentence as the person's words, so «זה חסך לו זמן» is in the description but not on the directions screen. Not merged, not deployed.

**Under the name: yes, or not exactly (21.12, owner-approved).** From the owner's own work: a name a person can correct brings more exact words than a name they can only accept. The tool gives a name too (the capability line of every direction), and until now a person could only take it, or open an optional box that showed with other flags. With `pain=1` only:

1. **Two buttons right under the name:** "yes, this describes me" and "not exactly". Nothing is chosen for the person. Only "not exactly" opens a box that asks how they would say it.
2. **The words go on with the person.** When they pick the direction with words in the box, the next screen opens with their wording, in the field the ownership step already fills (`ownCapability`, status `same_meaning`). The direction itself is not changed. A yes, or an empty box, carries nothing.
3. **Measurement.** One family in `measure-codes.js`: `name_fit` (`yes`, `inexact`, `words`), of kind "observed". The two buttons carry `data-fit`, and the button that picks the direction carries `data-fit="words"` while the box holds words. The words themselves are never measured, saved or sent; a test types a sentence and checks that no part of it is in any batch.

The wiring is one block of nine added lines in `app.js`, right after the pain block: it wraps `results` (to draw the buttons) and `show` (to put the words on the journey before the next screen is drawn). No approved line is changed; the lock records the new fingerprint, and the previous one under `painNameFit`. `index.html` and `api/_lib/engine.js` are unchanged. `style.css` gets rules for the new classes only. One new rules test and three new browser tests in `test/pain-entry.test.mjs` (the buttons and the wording on the next screen; a yes carries nothing; the measured walk), and one more check in the flag-off test. The directions screen stays inside the reading budget with the box open. Whole suite on this machine: 499 tests, 498 pass. The one that fails is the known `ready-390` screenshot, which fails the same way on the parent commit. One older walk in `test/walk-early-value-browser.test.mjs` filled a fixed day (21.12, 10:30) into the calendar step, and the page does not save a time that has passed, so it failed from that morning on, on the parent commit too; the test now fills a day a week ahead. Removing the line that hands the words on makes the new browser test fail.

**Not claimed.** That people correct the name, or that a corrected name is kept. No participant has walked it; the codes are there so the first walks can show it. The name is still the capability, not the source of the pain the person chose.

**Undo.** Without `pain=1` nothing changes. Reverting this commit returns the branch to `2d3f996`.

## D31. The tested prompt and Opus 5.6 on the model path (21.12)

**The question.** Whether the prompt written for Opus 5.6 (B2) replaces the one in `engine.js`, with the model.

**Decision.** Wired on the owner's word, for Preview only, on `claude/sweet-ramanujan-g2phsb`. The two rounds, their rules and every output are in `docs/prompt-opus-5-6-2026-12-21`.

**What the evidence supports.** B2 gives no direction to people who say they are not looking for one (4 of 4 new texts, against 2 of 4), and passes the 30 frozen scenarios with no hard failure (counterfactuals 6/7, as before). It is not shown to be better on ordinary descriptions: 5 blind wins to 3, one-sided p=0.363.

**The screen.** The clarify screen asked "which action have you already done?" above every model answer, also one that accepted "I am not looking for anything". With a model answer it now shows the model's sentence and offers one case or a stop. The model's answer does not say which of the two situations it is, so the wording fits both. A route value of its own would be sharper, and would need the prompt tested again.

**The locked files.** `app.js` and `api/_lib/engine.js` changed; the lock records both under `opus56Prompt`. `index.html`, `api/read.js` and Production are unchanged. The two waiting proposals (`early-value`, `demand-evidence`) still apply.

**Where it runs.** Only where `VERCEL_ENV=preview`, `COMPASS_MODEL_PILOT=1` and a key are set. A `COMPASS_MODEL` value set there overrides the default model.

**Undo.** Revert the commit. Setting `COMPASS_MODEL` alone keeps B2, which was not tested on Opus 5.5.

## D32. One version and one short road for a field test (21.12)

**The question.** The owner gave a narrow mandate: make the Compass ready as an entry to the paid guidance. One version, one short road, a comparison with a plain chat, the operational checks, and a test with five people.

**Chosen.** `exp/pain-entry-2026-12-21` (with the fast road inside it) is merged into `claude/sweet-ramanujan-g2phsb`, next to the tested prompt (D31). The road is `?pain=1&fast=1&model=1`: what is stuck, one case, consent, a direction, a person, a draft.

**What the first joint walk found.** The flags were built and tested apart. Together, on a phone, with recorded model answers:

1. Drafts were broken. The direction's situation is a whole sentence in the buyer's voice, and the draft put it after "our talk about". Every draft now quotes it, the rule the default path already has (`outreachVoice`). The field that holds it takes 140 characters, so none is cut.
2. A person who said they are not looking for anything was told their words fit no direction, and was asked to write again. They now see the model's sentence and may stop.
3. The first screen said the text stays in the browser while its main button leads to sending it to Claude. It now says the text is sent only after approval.
4. The person's own words were hidden on the direction card, and a closing question asked for an answer that went nowhere. The first is shown, the second is not drawn.

**Measured** with `test/_friction.mjs`: 466 words over six screens to a draft that can be copied, with six clicks. The path with `model=1` alone showed 718 words over five screens and had not reached a draft. The consent, person and evidence screens are over the reading budget of D30.

**Checked.** The whole suite on this machine: 509 tests, 508 pass, 0 skipped. The one failure is the approved screenshots, as before. When the model fails, the person is told and can go on from one sentence. Nothing is sent before the approval.

**Not checked.** A real model answer through this page. A screen reader. A link that opens without a Vercel login. That the API organization allows the 30-day retention the model needs.

**Open pull requests.** 17 of the 20 are inside this branch with nothing left out: 36 to 45, 47, 49, 51, 52, 53, 55 and 57. Proposed: close them, and keep the branches. #54 (2 commits) and #56 (3 commits) hold work that is not here; keep them until the five sessions are done. Nothing was closed.

**Next.** The locked comparison in `docs/chat-comparison-2026-12-21`, and `five-people-kit.md`.

**Undo.** Without the flags in the address nothing changes for a visitor.

## D33. The chat gives a better answer to a good question (21.12)

**The result.** The locked comparison ran on the owner's word: the chat was better in 11 of 11 texts, p=0.0005 (`docs/chat-comparison-2026-12-21`). It has one flaw that counts against the Compass, written there.

**Decision, by the rule locked before the run.** The five people get a ready question to paste into a chat. Development of the Compass stops until a person's behaviour says otherwise. The fixes of D32 stay on the draft branch.

**What is no longer needed.** Opening the model on another Vercel branch, a share link for the five, and the push to `experiment/measured-pilot-2026-12-14`.

**Corrected the same day by the owner.** The comparison gave the chat a ready question and a finished case, so it did not test the difficulty of knowing what to ask. "Development stops" is withdrawn as a conclusion. What holds: the answer screens of the Compass lose to a chat's answer. What is open: whether its value is in the questions that come before. Nothing is built until the five sessions show where people get stuck; they now start with the person asking alone.

**Undo.** A participant's behaviour, or the owner's word, reopens it.

## Not built, on purpose

| What | Why not |
|---|---|
| Names of companies or people to approach | no source that may be used, and the demand snapshot covers few processes |
| A market price, a chance of success, an income forecast | there is no data for any of them |
| A score that ranks directions | it would hide the one reason that decides |
| Accounts, a saved history, a payment | not needed to learn whether this helps |
| A merge of the three basis screens into one | a larger change, and there is no data on where people leave |
| A change in the order of directions | the order is set by fixed numbers in the code and is not explained on screen. Recorded as a risk |
| Turning on measurement or the model | owner decisions |

## Cost of this round

- Model spend by the product: none. The recorded runs were replayed. The total for the day stays 2.213347 USD out of a ceiling of 3 (the earlier work on reading answers).
- No service was added. Everything new runs in the browser.
- The search step opens an ordinary web search in a new tab. It costs nothing and sends nothing but the words in the field.
