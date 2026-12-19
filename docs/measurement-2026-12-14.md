# Measured pilot build, 2026-12-14

Branch `experiment/measured-pilot-2026-12-14`, based on the pilot commit e74987a. Owner decision 14.12: alternative A, minimal instrumentation. GoatCounter can compute the metrics, but it needs a new account and keys from the owner, and its script is blocked by the CSP (`script-src 'self'`, `connect-src 'self'`). This build therefore writes to a private Vercel Blob store in the same project, through a same-origin function.

Second round, same day: the owner approved the layer and the consent text in principle, subject to nine fixes before any link goes out. Each fix is listed under "Release conditions" with where it lives and how it is checked.

## Separation from the pilot

- The pilot branch `experiment/consented-model-pilot-2026-12-12` is not touched. Nothing here is merged into it, into main or into Production.
- `app.js` and `api/_lib/engine.js` are byte-identical to the pilot. `index.html` gains exactly one tag, `<script type="module" src="/measure.js"></script>`, before `app.js`. `docs/design-copy-lock.json` records the pilot index hash under `measuredPilot.parentIndex`, and a test checks that removing the tag restores it.
- The model route is on for this branch only (`COMPASS_MODEL_PILOT=1`, Preview, this branch), under the limits already in the code: `COMPASS_DAILY_USD` (default 3 USD a day) and the per-visitor limit in `api/_lib/limits.js`. The API credit is the existing one; nothing was bought.

## When anything is sent

All three must hold:

1. The page was opened with `?measure=1` (source `real`) or `?measure=test` (source `synthetic`). Without the flag `measure.js` does nothing and the page is identical to the pilot (checked step by step in Chromium).
2. The person ticked the consent box on the landing page, and has not stopped since. While measurement is on, a bar at the bottom of every screen says so and has a "stop measuring" button. Stopping (there, or by unticking the box) drops the unsent buffer, and from then on nothing is kept or sent until the box is ticked again.
3. The server has `COMPASS_MEASURE=1`, `VERCEL_ENV` is not `production`, and the time is before `COLLECTION.endsAt` (2027-01-31T22:00Z, midnight Israel time). Otherwise `/api/event` answers 204 with `x-measure: off` or `ended` and stores nothing.

## What is sent and stored

- Request body keys: `j` (random 12-hex id made at page load, memory only, never stored in the browser), `s` (real or synthetic), `f` (URL flags from a closed list), `q` (batch number, 0 to 29), `e` (triples of family, value, active seconds rounded down to 5).
- Families and values: the closed list in `measure-codes.js`. The server rejects anything else (`validatePayload`). `exit:hidden` means the page was hidden or closed; it is sent once until something else happens.
- Stored record keys (schema 2): `schema, j, s, f, q, e, v` (commit sha7), `d` (Vercel deployment id), `b` (branch), `r` (minute, UTC). No IP, no user agent, no free text. Schema 1 records, from before this round, have no `d`.
- Never read or sent: the description, the price amount (only `price_typed:yes`), names, contact details, cookies, storage.
- Path: `events/<source>/<sha7>/<date>/<id>-<batch>.json`, private, no overwrite.

## Three kinds, never mixed

- Observed: what the page saw the person do (screens, buttons, page hidden).
- Reported: what the person said about the world (`access`, `demand`, `field`, prior outreach, grounded support, and from 20.12 `stopper`: with `stopper=1`, which of seven fixed answers the person chose for what stopped a buyer). `kindOf` in `measure-codes.js`.
- Verified: an outcome checked outside the tool. The tool never produces it. It is coded only in `field_coding_local.csv` in the private analysis folder.

## Release conditions (owner, 14.12)

1. Quotas and cost. The account is on Vercel Hobby: no usage is billed; past a limit, Blob is blocked for 30 days (rolling window). Blob limits there: 1 GB storage, 10,000 simple and 2,000 advanced operations, 10 GB transfer, per 30 days, shared by every project in the account (the pain map store uses the same allowance). Each stored batch is one advanced operation; deletes are free. Usage on 14.12 over the last 30 days: 47 advanced and 93 simple operations, 9.18 kB stored. Limits that stop uncontrolled use: Vercel Authentication on every Preview (only holders of the share link reach `/api/event`), a WAF rate-limit rule on `/api/event` (30 requests per IP per 10 minutes, rule `compass-measure-event-rate`; production has no `/api/event`), at most 30 batches per journey, the collection end date, and the model's existing daily cap. Not covered: a global cap across all visitors; the worst case is Blob locked for 30 days, not a charge.
2. Withdrawal at any step: the bottom bar described above. Checked in Chromium: a journey that stops halfway sends no request after the stop, and its stored record ends at the stop.
3. Deletion: collection ends 2027-01-31; every record is deleted by 2027-02-07 with `scripts/measure-delete.mjs`, run by hand. It lists, deletes in groups of 100, lists again, writes a receipt with counts only, and exits 1 if anything is left. Nothing deletes automatically and the privacy page does not promise it.
4. Privacy page: the journey id leaves the browser on close or reload, but records already sent stay in the private store until deletion; stopping is possible at any step; the dates and the manual deletion are stated.
5. Endings: the report names "the last station measured" and never infers that anyone got stuck. Each journey ends as one of: task done (copied a draft, status or step), left after getting directions or an evaluation, left before getting directions, or unknown (no end signal). "Left" is only the page being hidden or closed.
6. External access: real users get the immutable deployment URL with a share token. Checked in a browser with no cookies: the link loads with its flags kept, and the same URL without the token is refused. Vercel Authentication stays on for every other deployment and project.
7. Model route: tested end to end on the deployment with one invented description. The report keeps local, model and mixed journeys in separate tables and never adds or compares them.
8. Fixed deployment: the link names one deployment, not the branch alias, so later pushes do not change what participants see. Every record carries commit and deployment id, and every report prints commit, deployment, and the last commits that touched the engine, interface and measurement file sets (`VERSION_SETS` in `scripts/funnel.mjs`).
9. Metrics: each report ends with what was measured (family, events, journeys), what is defined but did not appear, and a fixed list of what this version cannot measure.

## Failure isolation

- Every observer path is in try and catch. Sending uses the original fetch with `keepalive` and a swallowed error.
- Checked in Chromium: with `/api/event` aborted, and separately with `measure.js` itself aborted, the full journey completes on the same screens with no page error.

## Known gaps

- Ownership `proposed`, `same` and `reframe` are not visible in the DOM, so they are not recorded.
- The ability screen has no answer family.
- The consent line is on the landing page only. A journey that starts from a deep link without the landing page sends nothing.
- `copy:next` was added beyond the plan: copying the next-step text.
- The model credit expires 21.12; after that the model route falls back to local, and the report shows those journeys as local.
- A journey that reaches 30 batches stops sending; what happens after that is not stored. The report counts such journeys on their own line, and their ending reads unknown unless the last stored event was leaving the page.

## Reading the data

```
vercel env pull .env.measure.local --environment=preview --git-branch=experiment/measured-pilot-2026-12-14   # never print this file
node scripts/funnel.mjs --blob --env .env.measure.local --source real --out report.md --json report.json
node scripts/funnel.mjs --blob --env .env.measure.local --source synthetic --save <private folder>
```

Time to value (added 20.12, no new event): every event already carries active visible seconds in 5-second buckets, so the report prints, per version, the time to the directions (first value), and per route the time to the next step (full value) and to a copy (value used). Each is the first event at or past that stage, the same rule as "reached at least this far". It is the median with the fastest and slowest, a journey that never got there is counted and given no time, and a journey with a lost batch or at the batch cap is left out of the times. Hidden-page time is not counted, so this is not clock time.

## Deleting the records

```
node scripts/measure-delete.mjs --source all --dry-run                    # count only
node scripts/measure-delete.mjs --source all --receipt <private folder>/delete_receipt.json
```

## Tests

- `npm test` includes `test/measure.test.mjs` (closed list, batch cap, end date, deployment id, endings, routes, deletion with a fake store).
- `python -X utf8 scripts/measure_e2e.py local --out <folder>`: pilot against measured in Chromium, zero requests before consent, failure isolation, body shape, invented personal details never stored, and 15 planned synthetic journeys compared with the funnel, including one that stops measuring halfway and one under `model=1&ux=1`.
- `python -X utf8 scripts/measure_e2e.py preview --base <deployment url> --share-file <file> --out <folder>`: the same against the deployment, plus one journey on the model route.
- Then `node scripts/funnel.mjs --blob --source synthetic --save <folder>/store_preview --json <folder>/funnel_preview.json` and `python -X utf8 scripts/measure_e2e.py compare --out <folder>`.
- `python -X utf8 scripts/measure_e2e.py access --share-file <file> --out <folder>`: the real-user link in a browser with no cookies, and the same deployment without the token.

## Removing it

- Delete the env var `COMPASS_MEASURE` (Preview, this branch) to stop storing at once.
- Run the deletion above, then delete the Blob store from the project's Storage tab in Vercel.
- Remove the WAF rule `compass-measure-event-rate` (`vercel firewall rules`, then `vercel firewall publish`), the env var `COMPASS_MODEL_PILOT` for this branch, and revoke the share link (`patch_url_protection_bypass` with revoke).
- Delete the branch. The pilot branch is unaffected by all of these.
