# Analytics specification, release readiness

No new collection is added in this branch. It reuses the measured-pilot layer as built and approved in `docs/measurement-2026-12-14.md`. That document covers consent, withdrawal, what is sent and stored, the quotas, and deletion. This page maps the brief's events and metrics onto that layer and names the gaps.

## Off unless all of these hold

- The link carries `?measure=1` (real) or `?measure=test` (synthetic). Without it, `measure.js` does nothing.
- The person ticked the consent box and has not stopped.
- The server runs with `COMPASS_MEASURE=1`, outside Production, before `COLLECTION.endsAt` (2027-01-31T22:00Z).
- Every stored record is deleted by 2027-02-07 with `scripts/measure-delete.mjs`.

On the release Preview measurement is off: `vercel env ls preview` (names and branches only, 16.12) shows `COMPASS_MEASURE` and `BLOB_READ_WRITE_TOKEN` scoped to `experiment/measured-pilot-2026-12-14` only. Turning it on for the release branch is an owner decision (`owner-decisions.md`).

## Brief events mapped to the closed codes

Codes are `family:value` from `measure-codes.js`. Kind follows `kindOf`: observed is what the page saw, reported is what the person said about the world. Verified outcomes are never produced by the tool.

| Brief event | Existing code | Kind | Note |
|---|---|---|---|
| eligible_entry | `arrive:new` with source `real` and consent | observed | denominator for every rate below |
| journey_started | `start:discover` or `start:existing` | observed | |
| entry_route_selected | same as above | observed | |
| first_input_completed | `screen:results` | observed | input is complete when results render |
| first_personal_value_rendered | `screen:results` with `discovery:personal` | observed | |
| value_confirmed | `ownership:proposed` or `ownership:same` | observed | |
| value_corrected | `ownership:reframe` | observed | |
| value_rejected | `ownership:reject` | observed | |
| direction_selected | `screen:offer` | observed | |
| capability_checked | `screen:ability` | observed | |
| demand_evidence_viewed | `screen:demand`; `demand:*` | observed; reported | the `demand` value is what the person reports |
| buyer_candidate_selected | `screen:buyer`; `access:*` | observed; reported | a kind of buyer, never a person |
| outreach_draft_generated | `screen:ready` with `action:*` | observed | |
| outreach_draft_edited | not collected | | the draft text is never read |
| outreach_draft_copied | `copy:draft` | observed | does not count as an external action |
| external_action_reported | `field:intro_sent`, `field:sent`, `field:contact_found` | reported | |
| buyer_response_reported | `prior_response:received`, `declined`, `no_reply` | reported | only when the person returns |
| meeting_reported | `prior_response:meeting` | reported | |
| payment_reported | not collected | | no code exists; `prior_response:price_said` is the nearest |
| followup_completed | `prior_action:cleared` | observed | |
| support_requested | `gate:support_*` | observed or reported | `support_grounded` is reported |

Adding a code for an uncollected event changes what is collected. That needs the owner's decision and must sit behind an off flag. It is listed in `owner-decisions.md` and not built.

## Metrics

All rates use eligible entries with source `real` as the denominator, unless stated. Synthetic journeys are never mixed in.

| Metric | Numerator | Window | Missing data |
|---|---|---|---|
| Activation rate | journeys with `screen:results` | the visit | journeys with only `arrive` count as not activated |
| Time to first personal value | the `results_t` bucket (minutes: 0-2, 2-5, 5-10, 10+, active time) | the visit | a bucket, not an exact time |
| Time to actionable output | active seconds at the first `screen:ready` (5-second resolution) | the visit | |
| Completion rate | journeys with `screen:ready` | the visit | |
| Relevant external action within 72h | journeys with a 72h follow-up answer of contact made, introduction asked or draft sent to a real person, checked by the host (`pilot-protocol.md`) | 72 hours from the session | no answer counts as no action, and is reported separately |
| Buyer response within 7 days | follow-up answer: a reply from the buyer | 7 days | self-report; the host does not see the reply |
| Meeting within 14 days | follow-up answer: a meeting set or held | 14 days | self-report |
| Revenue within 30 days | follow-up answer: payment received | 30 days | self-report; amounts are not recorded |
| Self-authorship | `ownership:same` or `reframe`, plus the feedback-form answer "I could explain it in my own words" | the visit | |
| Transfer of learning | the person can fill the completion sentence for a second direction without the tool (feedback form) | the session | asked, not observed |
| Qualified support request | `gate:support_*` that follows a reported blockage (`field:blocked`) | the visit | |

The 72h, 7-day, 14-day and 30-day answers come from the host's follow-up and live in the private field-coding file outside the repository. They are the verified kind, never produced by the tool.

## Known biases

- Self-report inflates actions. Every external action is checked once with the person ("what did you send, to whom, without names").
- Participants come from the owner's network and a moderated session. Rates will not transfer to an unmoderated public link.
- A session with a host present raises completion. Completion is not counted as a success, and copying is not counted as an external action.
- With 10 people, one person moves a rate by 10 points. Rates are reported as counts ("3 of 10").

---

# Addendum, 2026-12-17: the 22 events of the optimization mandate

**Nothing new is collected.** This branch adds no code, no family and no request. The table says what each event means, where it would come from, and what is missing. Turning any of it on needs an owner decision and its own consent text.

Five kinds, never mixed in one count:

- **Observed:** the page saw the person do it.
- **Self-reported:** the person said it about the world.
- **Externally verified:** somebody checked it outside the tool. The tool never produces this kind.
- **Inferred:** concluded from other events. Never reported as a fact.
- **Unknown:** no answer. Never counted as "no".

| Event | Definition | Kind | Exists today | Missing |
|---|---|---|---|---|
| qualified_entry | a real person who agreed to measurement, with a text of their own | observed | `arrive:new`, `start:*` | nothing |
| starting_point_identified | the first result screen after the text | observed | `screen:results` on the older path | on the new path the first result is `screen:other` |
| first_personal_value | the person's own sentence, or a direction that quotes it, is on screen | observed | `discovery:personal` for directions | the new own-words screen has no code of its own |
| first_economic_insight | the calculation shows a number that came from the person's goal | observed | none | a yes/no code. Never the sum |
| economic_assumption_edited | the person changed one field after the first calculation | observed | none | the name of the field. Never its value |
| economic_scenario_understood | the person says in their own words that the number is a condition and not a forecast | self-reported, read by the host | feedback form only | cannot be collected by the page. A click is not understanding |
| direction_confirmed | approved as written | observed | `ownership:proposed`, `ownership:same`, `decision:check` | nothing |
| direction_corrected | the person edited it | observed | `ownership:reframe`, `decision:revise` | nothing |
| direction_rejected | the person refused it | observed | `ownership:reject` | nothing |
| comparison_opened | the person opened the comparison of directions, or a second way to sell | observed | none | a yes/no code |
| decision_criterion_changed | the person changed what matters most | observed | none | a yes/no code |
| recommendation_changed | the next step changed after an edit | inferred | two different `action:*` codes in one journey | nothing. Must be reported as inferred |
| buyer_evidence_viewed | the person opened who already pays for this process | observed | none for the panel | a yes/no code |
| buyer_selected | the person wrote who to ask | observed | `screen:access` (reached only after that field) | nothing. The text is never read |
| action_prepared | the ready screen with a step | observed | `screen:ready` with `action:*` | nothing |
| action_reported | the person says the step was done | self-reported | `field:sent`, `field:intro_sent`, `field:contact_found` | nothing |
| response_reported | the person says what came back | self-reported | `prior_response:*` | the new results (other need, price asked, proof asked, stopped, not worth it) have no code |
| meeting_reported | a call was set | self-reported | `prior_response:meeting` | nothing |
| payment_reported | money was received | self-reported | none | a yes/no code. Never the amount |
| justified_stop | the person stopped and the stop has a reason | observed | `decision:stop` | the reason is free text and stays in the browser |
| followup_completed | the person came back and answered | observed | `prior_action:cleared` | nothing |
| support_requested | the person asked for a human | observed | `gate:support_*` | nothing |

## What the new screens do when measurement is on

The new screens (the person's own sentence, the one question, the calculation, and the search step) are not in the closed list, so they are reported as `screen:other`, like any screen the list does not know. They exist only when proposal 5 is applied. Two consequences for whoever reads the counts: a journey on the new path may show no `screen:results`, and `results_t` is then missing, so activation and time to first value cannot be read from these codes on the new path. Sums, hours, prices, customer counts, the way chosen and the hardship are never read by `measure.js`. `test/measure.test.mjs` keeps the closed list.

The older local research log (`research=1`, stored only on the person's device) is different: it writes `results` when the person's own sentence is drawn in place of the list of directions. Whoever reads that log should count the two together.

## If the owner wants it measured

Five yes/no codes are enough for the experiment in `experiment-protocol.md`: insight shown, assumption edited, way chosen, evidence opened, payment reported. How to turn them on:

1. Add the codes to `measure-codes.js`, in one family named `econ`, with values only from a closed list.
2. Extend the consent text on the landing page by one sentence that says whether a calculation was opened is counted, and the sums are not.
3. Keep the end date (2027-01-31) and the deletion date (2027-02-07).
4. Run `test/measure.test.mjs`. It fails if a value that is not in the list can be sent.

Not built, because the pilot of ten is moderated and the host sees all five directly.
