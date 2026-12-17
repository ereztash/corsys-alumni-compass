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

# Baseline, 2026-12-17

The starting point of `opt/early-value-2026-12-17`, taken before any screen changed. Same 30 frozen scenarios (`scenarios.json`, sha256 `bf6ae2d3...`), same evaluator, self-test 15 of 15 on every run. Label: SIMULATED.

| | Version | Commit | Local rules | Model layer (replay of the 16.12 recording) | Counterfactuals |
|---|---|---|---|---|---|
| A | Public site | `main` `a2890de`, deployment `dpl_EA6YsX2bRGFJVLK4nN2y6ger2HgJ`, `app.js` blob `b998a9b5...` (the served file is the same blob) | 11/30 (dev 7/20, holdout 4/10) | 6/30 (dev 2/20, holdout 4/10) | local 1/7, model 6/7 |
| B | Most advanced pushed branch | `opt/three-layers-2026-12-17` `945c4dc`, `app.js` blob `af98de19...` | 13/30 (dev 9/20, holdout 4/10) | 30/30 | local 1/7, model 6/7 |
| B' | Release branch of PR #49 | `release/readiness-2026-12-16` `ff29801` | 13/30 | 30/30 | local 1/7, model 6/7 |
| C | With a live model | not running anywhere on 17.12. `/api/status` on the public site answers `connected:false`; `COMPASS_MODEL_PILOT` in Vercel is tied to older experiment branches | | only the replay above | |
| D | Without a model | what every visitor gets, on A and on B | 11/30 and 13/30 | | |

PR #49 is no longer the front: its branch is behind `opt/three-layers-2026-12-17` (PR #51), and nothing newer was on the remote at 12:55 on 17.12.

## What a person meets without a model

- 28 of the 30 frozen texts get the clarifying question. In 14 of them no cue word matched at all. Only p10 and p13 get a direction. The result is the same on `main` and on `945c4dc`, and turning on every existing flag does not change it.
- For a text about a manager whose change reduced the number of employees leaving, the screen answers that it did not yet identify what changed, and offers three unrelated options.
- No screen on any path holds an amount, hours, costs or a number of customers. Q14 to Q17 of the new mandate have no mechanism and no check.

## E. Built, and not connected to the path

| What | Why a visitor does not reach it |
|---|---|
| Evidence of who already pays for the process (`ai-demand.js`, 9 processes, counted 16.12) and 7 public procurement notices (`demand-sources.js`) | Needs five flags, sits inside a closed tool on the decision screen, and only when the person has no access to the audience and reported no need. Two of the seven notices close on 17.12. |
| The "meeting set" and "price said" outcomes (`transition-ownership.js`) | Live in one of two separate outcome mechanisms; the other one (`action-outcome.js`) does not know them |
| The answers "who loses", "what do they do today", "what is the evidence", "alternative A and B" | Asked, shown in the map and in the saved file, and change no direction, order or next step |
| The calendar file | Only with `aarrr=1`, and the file it saves is broken: the source holds doubled backslashes, so the file is one line with the letters `\r\n` in it |

## F. Flags (all off by default)

`ux` opens `profile`, which opens `intervention`, `assets` and `outcome` in that order; `compare` needs `profile`; `biz`, `transition`, `traceview` need `ux`; `demand` is read only inside the decision screen's tool. `model=1` shows the consent screen; `measure=1` the measurement consent. There is no single link for a pilot participant.

## Screens and times

Heights in pixels, public-flag path at width 390: landing 1,369, input 1,667, results 2,478, offer 2,018, action screen 2,679. The action screen shows 7 buttons at once and holds 16 counting its closed rows (corrected 17.12: an earlier version of this line said 21, a count that included closed rows on another path). Pictures: `screens-2026-12-17/`.

Server times on the public site, 17.12: page 0.25 s, `app.js` 0.70 s. These are system times. How long a person thinks on each screen was never measured.

## Tests

CI run 50014194666 on `945c4dc`: 237 tests, 236 pass, 1 fails (`ready-390`, 382x1664 against 382x1700, waiting for the owner's approval). No person has used this version.
