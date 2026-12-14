# Measured pilot build, 2026-12-14

Branch `experiment/measured-pilot-2026-12-14`, based on the pilot commit e74987a. Owner decision 14.12: alternative A, minimal instrumentation. GoatCounter can compute the metrics, but it needs a new account and keys from the owner, and its script is blocked by the CSP (`script-src 'self'`, `connect-src 'self'`). This build therefore writes to a private Vercel Blob store in the same project, through a same-origin function.

## Separation from the pilot

- The pilot branch `experiment/consented-model-pilot-2026-12-12` is not touched. Nothing here is merged into it, into main or into Production.
- `app.js` and `api/_lib/engine.js` are byte-identical to the pilot. `index.html` gains exactly one tag, `<script type="module" src="/measure.js"></script>`, before `app.js`. `docs/design-copy-lock.json` records the pilot index hash under `measuredPilot.parentIndex`, and a test checks that removing the tag restores it.
- The model route stays off: `COMPASS_MODEL_PILOT` is not set for this branch.

## When anything is sent

All three must hold:

1. The page was opened with `?measure=1` (source `real`) or `?measure=test` (source `synthetic`). Without the flag `measure.js` does nothing and the page is identical to the pilot (checked step by step in Chromium).
2. The person ticked the consent box on the landing page. Unticking stops sending and drops the unsent buffer.
3. The server has `COMPASS_MEASURE=1` and `VERCEL_ENV` is not `production`. Otherwise `/api/event` answers 204 with `x-measure: off` and stores nothing.

## What is sent and stored

- Request body keys: `j` (random 12-hex id made at page load, memory only, never stored in the browser), `s` (real or synthetic), `f` (URL flags from a closed list), `q` (batch number), `e` (triples of family, value, active seconds rounded down to 5).
- Families and values: the closed list in `measure-codes.js`. The server rejects anything else (`validatePayload`).
- Stored record keys: `schema, j, s, f, q, e, v` (commit sha7), `b` (branch), `r` (minute, UTC). No IP, no user agent, no free text.
- Never read or sent: the description, the price amount (only `price_typed:yes`), names, contact details, cookies, storage.
- Path: `events/<source>/<sha7>/<date>/<id>-<batch>.json`, private, no overwrite.

## Three kinds, never mixed

- Observed: what the page saw the person do (screens, buttons).
- Reported: what the person said about the world (`access`, `demand`, `field`, prior outreach, grounded support). `kindOf` in `measure-codes.js`.
- Verified: an outcome checked outside the tool. The tool never produces it. It is coded only in `field_coding_local.csv` in the private analysis folder.

## Failure isolation

- Every observer path is in try and catch. Sending uses the original fetch with `keepalive` and a swallowed error.
- Checked in Chromium: with `/api/event` aborted, and separately with `measure.js` itself aborted, the full journey completes on the same screens with no page error.

## Known gaps

- Ownership `proposed`, `same` and `reframe` are not visible in the DOM, so they are not recorded.
- The ability screen has no answer family yet.
- `route:model` is untested end to end, because the model is off in this build.
- The consent line is on the landing page only. A journey that starts from a deep link without the landing page sends nothing.
- `copy:next` was added beyond the plan: copying the next-step text.

## Reading the data

```
vercel env pull .env.measure.local --environment=preview   # never print this file
node scripts/funnel.mjs --blob --env .env.measure.local --source real --out report.md --json report.json
node scripts/funnel.mjs --blob --env .env.measure.local --source synthetic --save <private folder>
```

Per version and flag set: how many saw each screen, how many got at least that far, where each journey stopped, reported answers apart from observed steps, and lost batches.

## Tests

- `npm test` includes `test/measure.test.mjs`.
- `python -X utf8 scripts/measure_e2e.py local --out <folder>`: pilot against measured in Chromium, zero requests before consent, failure isolation, body shape, invented personal details never stored, and 13 planned synthetic journeys compared with the funnel.
- `python -X utf8 scripts/measure_e2e.py preview --base <deployment url> --share-file <file> --out <folder>`: the same against the deployed Preview.
- Then `node scripts/funnel.mjs --blob --source synthetic --save <folder>/store_preview --json <folder>/funnel_preview.json` and `python -X utf8 scripts/measure_e2e.py compare --out <folder>`: planned journey against what the private store holds.
- First run, 14.12, commit d569b97: 13 of 13 journeys matched locally and on the Preview; zero requests before consent; cross-origin 403, free text and unknown values 400.

## Removing it

- Delete the env var `COMPASS_MEASURE` (Preview, this branch) to stop storing at once.
- Delete the Blob store from the project's Storage tab in Vercel to remove all records and the injected token.
- Delete the branch. The pilot branch is unaffected by all three.
