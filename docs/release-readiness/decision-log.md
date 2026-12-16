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
