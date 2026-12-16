# Remaining risks, 2026-12-16

Ordered by how much each one can damage the pilot or the public tool.

| # | Risk | Evidence | What limits it now | What would close it |
|---|---|---|---|---|
| 1 | The model route stops when the API credit expires on 21.12. After that, every Preview falls back to the local route. | Project record of 12.12: about 198 of 200 USD left, no auto top-up, expiry 21.12. | The fallback is tested (`test/api-failure-browser.test.mjs`). | Run the moderated sessions before 21.12, or the owner adds credit with a workspace spend limit. |
| 2 | The public default route (local rules) reaches a direction in 13 of 30 scenarios. Production serves only this route. | `evaluation-results.json`: 17 scenarios get a clarifying question where a direction was expected. | Nothing changes in Production. | Work on the local route's direct-route rules, measured against the same frozen set. Deferred: the owner set deploy gate and behavioural checks before features. |
| 3 | Model evidence is a replay of one recorded run. Real runs vary. | `model-run-2026-12-16.json`, one run. | All checks are deterministic over the recorded output. | A second recorded run on the holdout; pilot sessions. |
| 4 | The holdout is weaker than clean: two checks (p18, p26) were narrowed after seeing holdout output. | `decision-log.md`, D2. | Scenarios were not edited; hash unchanged. | A fresh holdout written before the next change. |
| 5 | Q02 (unique value) scores 6 against 7.5: nothing checks that the value differs from what others offer. | `readiness-matrix.md` | | A check, or a pilot question, on distinctness. |
| 6 | Q03 (service) and Q07 (why now) have no machine check. | `acceptance-criteria.md` | | Pilot feedback; then a check. |
| 7 | Typed English is laid out correctly only on the action screen's render points. The opportunity map, the export and the drafts are not covered. | `decision-log.md`, C4 | Copied text is unchanged. | Extend `bidiText()` to those render points, with the same browser test. |
| 8 | Field findings come from one person. | `baseline.md` | Each finding is a synthetic case with a test, not a claim about people. | The pilot. |
| 9 | No strength reflection on the "existing direction" route. In the field session the host reflected a strength by voice; the tool did not. | `scenarios-field-2026-12-16.json` notes | | A design decision after the pilot. |
| 10 | Hebrew only. A participant who types English gets Hebrew screens. | field session | Typed English shows in its own direction. | Owner decision on an English option. |
| 11 | Three of the brief's nine learning-loop states have no code: "no need", "a different need", "income". | `analytics-spec.md` | The host's 72h follow-up records all nine outside the tool. | Owner decision: new codes, behind an off flag. |
| 12 | Merging this branch into `main` also turns off Vercel's automatic deploy of `main` (`vercel.json`, `git.deploymentEnabled.main=false`). Production then deploys only from CI, which needs `VERCEL_TOKEN`, not set. | `vercel.json` diff; CI deploy job | The PR is a draft. | Set the secret before any merge, or Production stays frozen at its current deploy. |
| 13 | The approved screenshot `ready-390` no longer matches (382x1664 to 382x1700). CI is red on that one test until the owner approves the new screen. | CI run 49784516423 | The change is the intended outreach copy. | Owner reviews the diff and runs `scripts/visual-approve.mjs`. |
| 14 | Measurement collection ends on 2027-01-31. A pilot that runs past it collects nothing after that date. | `measure-codes.js`, `COLLECTION` | | Finish the pilot before then, or a new dated decision. |
| 15 | The Preview is behind Vercel login. A plain link asks a participant to sign in. | field session; Vercel protection | | A share link for the approved deployment (owner). |
