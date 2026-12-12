# Consented model pilot (2026-12-12)

## Decision
Owner requested restoring model capability and a strengths-based entry. The six stacked draft PRs (#29–#35) explicitly exclude provider changes, so this is an isolated candidate built from the current production commit.
- No merge. No new telemetry. The default route is local.
- The Preview UI is opt-in with `?model=1`. That only controls the UI and is not security.
- The server requires `VERCEL_ENV=preview` and `COMPASS_MODEL_PILOT=1`.
- Instance limits (`limits.js`) are per instance, not global.
- Safeguards: consent, the exact reviewed text, obvious-identifier checks, no transmission of uploaded files, same-origin CSP, and a local fallback.
- No claim of full anonymization or of product effect.

## State on 2026-12-12 (model active on this branch's Preview only)

### Access
- Vercel Authentication is on for Preview deployments (`ssoProtection: preview`). Production is unaffected and still returns 200.
- Participants open the branch alias through a Vercel Shareable Link (`_vercel_share`). The TTL is 21 days, so the link expires around 2027-01-02.
- The secret is not stored in the repo.
- To revoke: `patch_url_protection_bypass` with `revoke`, or in the dashboard under Deployment Protection, Shareable Links.
- Without the link: pages return 302 to Vercel login, and `POST /api/value` returns 401.

### Flag
- `COMPASS_MODEL_PILOT=1` is a plain Preview variable, scoped to the branch `experiment/consented-model-pilot-2026-12-12`.
- To turn the model off: delete the variable and redeploy. The app then falls back to local with the existing notice.

### Spend ceiling (Anthropic console, checked 2026-12-12)
- Purchased credits are $0 and auto-reload is off.
- The only balance is a promotional grant: $198.24 of $200, expiring 2026-12-21.
- There is no workspace limit. The org limit ($200k) is not a ceiling.
- So the real hard ceiling is the promotional balance, and real-money exposure is $0.
- **If credits are bought or auto-reload is turned on, set a workspace monthly limit first.**
- After the grant expires, requests fail and the UI falls back to local, unless a new grant arrives. Earlier grants arrived on the 18th of each month.

## Checks run on the real Preview (synthetic text only)
- **Desktop (Chrome):** 0 requests before consent. Identifiers are masked and screened again after editing. The sent body equals the approved text, with `consent:true`. The response was 200: server 19.2 s, $0.0497.
- **Examples:** no model call.
- **Uploaded file:** the Claude button is disabled, and stays disabled after editing.
- **Provider failure (502):** a clear local-fallback notice is shown.
- **What the screens say:** directions are labelled as hypotheses; the buyer is shown separately from the beneficiary; nothing is sent automatically, the only action is copy.
- **Phone (iPhone 13 viewport):**
  - share link works; 0 calls before consent; focus moves to the panel;
  - no horizontal overflow and no small touch targets;
  - the sent text equals the approved text;
  - after the fixes below: 15.0 s end to end; server 14.1 s, $0.0471.
- **Tests:** `npm test` gives 107 pass, 0 fail, 1 skipped. CI passes.

## Fixes made during the pilot check
1. **The AI line on model directions** (`app.js`). Model directions always read "no relevant AI tool identified", even when the text named Claude or ChatGPT, because model ids have no local method mapping. Now they state the named AI use without inventing a method. Verified on the Preview, on the phone.
2. **Quotes that span sentences** (`engine.js`). A verbatim quote across two sentences was always rejected. That dropped a grounded direction and asked the visitor to describe an action they had already described. Each sentence must now pass the existing checks on its own. Re-applied to 10 saved answers: one direction recovered, the other nine unchanged.

## Inference quality (§7)
- **Setup:** 10 fixed synthetic cases. Six are from the 12-09 study, four were written before the run. Three arms: A = local, B = the same model with a general prompt, C = this prompt.
- **Machine checks, C vs B:**
  - directions on course-only cases: 0 vs 6;
  - directions with a number not in the input: 0/12 vs 26/30;
  - marked as a hypothesis or something to check: 12/12 vs 7/30;
  - selling words: 2/12 (both benign) vs 20/30.
- **Stated preference not to sell:** respected by both B and C.
- **Conclusion:** the prompt was not changed. This is a software test, not user benefit.
- **Details:** in the private analysis folder (`compass_pilot_readiness_2026-12-12/RESULT.md`).

## PRs #29–#35
- All seven are opt-in features, or research candidates, behind flags.
- None is a fix the pilot needs. None was merged.
- #31 (reject hypothetical, rehearsal or retracted evidence) is the only one that touches correctness. It was not taken: it is tested only on constructed contrasts, and C already returned clarify on these cases.

## Field measurement (manual, with consent, no new analytics)
- **Recruitment:** in the WhatsApp group, Erez asks for 5–10 volunteers. The link goes privately, together with the "before" questions.
- **Before** (in WhatsApp, before opening the link):
  1. what you think you can offer;
  2. what it is based on (what you did, for whom, what happened);
  3. what stops you.
- **After** (right after use):
  1. a new resource or use you hadn't thought of;
  2. in your own words, why someone would want it and what it saves or changes for them;
  3. the chosen next action;
  4. whether you sent the text to Claude or stayed local.
- **Day 7:**
  1. was the action done;
  2. what happened;
  3. new evidence (a reply, question, request or refusal);
  4. if not done, what stopped it.
- **Storage:** answers go into a private table, by code (`field_local.csv`), never into this repo.
- **Not measured:** screens, dwell time, or confidence on its own.

### What we need to learn (read after at least 5 participants reach day 7)
- **They can explain a buyer's reason in their own words but did not act:** the gap is after the screen. Do not touch the inference.
- **They cannot explain it, or say the direction does not sound like them:** inference or ownership is the failure. Review those outputs, with consent.
- **Most stayed local:** the model route is not what matters. Look at the local route instead.
- **About half or more acted and got new evidence:** discuss the release gate.

## Stop condition
- No further development or PRs until at least 5 participants reach day 7.
- Exception: a field failure that blocks use, or a privacy issue.
- No merge to Production without the release gate and the owner's approval.
