# Owner decisions, 2026-12-16

Only decisions that need the owner: money, access, privacy, what goes public, and taste. Ordered by the cost of waiting. Each has the options, what each one leads to, a recommendation and how to undo it. Nothing here has been done.

## 1. Run the pilot on the model route before the credit expires (21.12)

The release Preview runs the local route only (`/api/status`: `connected:false`). The model route passes 30 of 30 scenarios on a recorded run; the local route passes 13 of 30. The API credit (about 198 USD) expires on 21.12.

- A. Turn the model on for this branch: `vercel env add COMPASS_MODEL_PILOT preview release/readiness-2026-12-16` with value 1, redeploy, and create a share link for that deployment. Run sessions on 17 to 20.12. Cost: about 0.05 USD a request (measured 12.12), capped at the daily limit in `api/_lib/limits.js` (default 3 USD). Recommended.
- B. Use the measured-pilot deployment that already has a share link (code 8b2634a). It lacks the outreach-voice fix, the behavioural fix and the field fixes, so participants would see the defects this branch fixed.
- C. Wait past 21.12. The model route stops; a pilot would test the local route only, unless credit is bought (with a workspace spend limit first).
- Undo A: `vercel env rm COMPASS_MODEL_PILOT preview release/readiness-2026-12-16`, and revoke the share link.

## 2. Measurement on the release Preview

Measurement is off on this branch (`COMPASS_MEASURE` and the Blob token are scoped to the measured-pilot branch only).

- A. Keep it off. The host counts sessions and actions; time to output is not recorded.
- B. Scope the same two variables to this branch, under the rules the owner approved on 14.12 (consent box, stop bar, end 2027-01-31, deletion by 2027-02-07). Gives time to output and completion per person. Recommended, because the layer and its consent are already approved and only the branch changes.
- Undo B: remove the two variables for this branch.

## 3. Approve the new action screen at 390px

CI fails one test: the approved `ready-390` screenshot is 36px shorter than the screen now (382x1664 to 382x1700). The change is the outreach-voice text.

- A. Review the diff image from CI and run `scripts/visual-approve.mjs` with the owner flag. Recommended.
- B. Keep the old screenshot. CI stays red on that test.

## 4. Approve the two copy changes recorded in the copy lock

`docs/design-copy-lock.json` records each copy change and requires owner review before any merge.

- `outreachVoice` (b08c709): the drafts quote the pain as how the situation may sound, and ask whether it is familiar.
- `fieldCall` (d3fabd1): "pick one of them, and a small part of it"; the top link "back to the previous step"; links that leave the tool open in a new tab.
- `readingOffer` (17.12, branch `opt/three-layers-2026-12-17` only): already approved for that branch. With `model=1`, an answer the rule could not read gets an offer to send it to Claude. A merge still needs its own approval.
- Recommendation: approve both. Undo: revert the commit.

## 5. `VERCEL_TOKEN` before any merge into `main`

Merging this branch turns off Vercel's automatic deploy of `main`. Production then deploys only from CI after green tests, and that needs the secret.

- A. Create a project-scoped token and set it as the repository secret. Recommended before any merge.
- B. Merge without it. Production stays frozen at the current deploy.

## 6. Merge into `main` (Production)

- A. Not now. Production keeps today's local route until the pilot shows the model route helps. Recommended.
- B. Merge after decisions 3 to 5. The public local route gains the outreach-voice and field fixes (11/30 to 13/30). The model route stays off in Production (it runs only on Previews), and every pilot stays behind its flag. The diff is 129 files.

## 7. The earlier question: merge the behavioural fix into the measured-pilot branch

Asked before the release mission and not answered. The release branch now contains both. Recommendation: drop that merge and run the pilot from the release branch (decision 1). The measured-pilot deployment and its link stay as they are.

## 8. English

A field participant typed in English because typing Hebrew is slow for them.

- A. Not now; decide after the pilot. Recommended, because feature work waits for the deploy gate and behavioural checks.
- B. Route English input to the model only.
- C. An English interface.

## 9. Learning-loop codes

Three of the brief's nine states ("no need", "a different need", "income") have no code. Adding codes changes what is collected.

- A. No new code; the host's 72h follow-up records all nine outside the tool. Recommended for a pilot of 10.
- B. Add three codes behind an off flag.

# Added 2026-12-17

Ordered by what waits for what. 10 opens the way to 11, and 11 is the only one that can produce evidence that no further code can.

## 10. Apply the new path to `app.js`, or not

`app.js` is locked, so the new path is a proposal: `proposals/early-value.patch`. Its modules and tests are on the branch, and nothing on the branch's own page loads them. What it changes is listed in `proposals/README.md`, section 5, and every new string is in `proposals/early-value-wording.md`. Pictures: `screens-2026-12-17/proposal-*`.

What to know before choosing: an outside reader compared four versions and would send people to a plain chat first. If it has to be a tool, it would take this path, after two faults were fixed. Both are fixed since, and it was not read again. Its lead over a plain sheet of questions was smaller than the reader's own uncertainty.

- A. Apply it on this branch and re-pin the lock. Recommended, because only then can a real person try it. The links people use today do not change; the new path opens only with `pilot=1`. Production is not touched.
- B. Do not apply it. The modules stay unused, and the pilot (11) has nothing new to test.
- Undo A: `git apply -R` on the same file, and re-pin the lock.

## 11. Open the pilot: a link people can open, and the invitations

Depends on 10. A Preview asks for a Vercel sign-in, so nobody outside the account can open it.

- A. One share link for this one deployment, and five to ten people whom the owner invites, at least four who do not know the owner. Recommended. Cost: no money on the local route. About an hour of the owner per person (my estimate: 30 minutes together and the follow-ups).
- B. Wait for the model decision (1) and then open. The credit expires on 21.12.
- C. No pilot. Then none of the ten hypotheses about early money can be settled.
- Undo A: revoke the share link.

## 12. The wording on the new screens

Not approved line by line. The full list is in `proposals/early-value-wording.md`, the pictures are in `screens-2026-12-17/`, and five whole journeys are in `release-report-2026-12-17.md`.

- A. Approve, with corrections. Needed before a merge, not before a moderated pilot.
- B. Reject. Remove `pilot=1` from the link and nothing is left on screen.

## 13. Which end counts as success

Two definitions are open: an external action within 72 hours (the mandate), and an offer with a price said to a buyer within 30 days (locked by the owner on 14.12). Both are written in the pilot protocol. Nothing was changed.

- A. Keep both, and read the 30-day one as the one that decides. Recommended, because it was locked first and it is closer to income.
- B. Use only the mandate's gate.
