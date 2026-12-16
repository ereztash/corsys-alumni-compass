# Baseline, 2026-12-16

What was true before the release-readiness branch changed anything. Every number below comes from a command that was run on 16.12; the command is named next to it.

## What is live

- Production: `origin/main` at `a5c3e3f`, deployment `dpl_53E61b9hEN95NagrE8x24n8gLCmP` (#28), https://corsys-alumni-compass.vercel.app/, when this baseline was taken. At 11:29 on 2026-12-16 #48 (the behavioural fixes; same tree as `fix/behavioral-2026-12-16`) was merged into `main` as `f9a8982`, and the site now serves its `app.js` (sha1 `ffc6211084ef…`, checked against the live file). The scenario check on that `app.js` gives the same result as the baseline below: local 7/20 dev and 4/10 holdout, model 2/20 dev and 4/10 holdout.
- Production serves the local rules only. The model route is on only when `VERCEL_ENV=preview` and `COMPASS_MODEL_PILOT=1` (`api/value.js`, `pilotEnabled`). No measurement runs in Production (`api/event.js` refuses when `VERCEL_ENV=production`).
- Previews are behind Vercel Authentication. A participant who gets a plain Preview link is asked to sign in.
- CI (`.github/workflows/compass-tests.yml`) runs the full suite on every push. The deploy job runs only on `main` and needs the `VERCEL_TOKEN` secret, which is not set.

## Scenario evaluation of Production

`node scripts/readiness-eval.mjs --app <origin/main app.js>`, default flags, 30 frozen scenarios (`scenarios.json`, sha256 `bf6ae2d3...`), 20 dev and 10 holdout. The model layer replays one recorded model run (claude-opus-5-5, 16.12, 1.6334 USD); it is not a live call. Label: SIMULATED.

| Layer | Dev | Holdout | All | Counterfactuals |
|---|---|---|---|---|
| Local rules (what Production serves) | 7/20 | 4/10 | 11/30 | 1/7 |
| Model route (Preview only) | 2/20 | 4/10 | 6/30 | 6/7 |

Why scenarios failed:

- Local: 17 scenarios ask a clarifying question where a direction was expected (`route clarify, expected direct`); 2 drafts splice the buyer's pain into the sender's sentence.
- Model: 24 drafts splice the buyer-voice pain into the sender's sentence (the draft claims the recipient has a problem they never stated); 1 draft presupposes it ("מתי נתקלתם בזה").
- The evaluator's self-test catches 15 of 15 planted defects.

Per question (checks passed / applicable, all scenarios):

| Q | Local | Model |
|---|---|---|
| Q01 | 7/24 | 47/47 |
| Q02 | 10/10 | 35/35 |
| Q03 | no check | no check |
| Q04 | 12/12 | 60/60 |
| Q05 | 2/2 | 26/26 |
| Q06 | 2/4 | 26/51 |
| Q07 | no check | no check |
| Q08 | 2/2 | 27/27 |
| Q09 | not reached | 1/1 |
| Q10 | 5/7 | 53/78 |
| Q11 | 32/32 | 58/58 |
| Q12 | 9/26 | 77/77 |
| Q13 | 2/2 | 27/27 |

## One recorded field session, 16.12

One participant, one moderated video session, default public flags, the route "I already have a direction". The recording and transcript stay outside the repository; nothing the participant wrote or said is copied here. What broke, in synthetic form (`scenarios-field-2026-12-16.json`):

1. The first link was a protected Preview that asked for a sign-in.
2. The participant chose to type in English. The practice step pasted the whole deliverable paragraph (several offers) back as "a small part", and the English ran in the wrong direction inside the Hebrew sentence.
3. On the action screen the participant looked for a way back at the top; the controls were about 1,480px down on an 820px screen.
4. The logo opened the business site in the same tab; the participant said it was no longer the app.
5. The spoken introduction promised things the default path does not do (reading a CV, checking demand).

This is one person. It shows where the interface can break; it is not evidence of what people in general understand or do.

## Behaviour and business

No user data exists for any of the 13 readiness questions. Behavioural and business readiness are UNVERIFIED at baseline.
