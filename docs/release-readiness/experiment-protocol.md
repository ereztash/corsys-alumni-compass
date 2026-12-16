# Experiment protocol: does demand discovery add to action? (prepared only)

Prepared, not run. No invitation is sent, no user is contacted, and no result is announced until it is measured.

## Question

Does showing a real candidate contact, a demand indication and a fit explanation raise the share of people who take a relevant external business action within 72 hours, compared with the compass alone?

## Variants

| | A: compass | B: compass plus demand |
|---|---|---|
| Offer, audience, draft | yes | yes |
| A real candidate to contact | no | yes: a public procurement notice from a named issuer, with its deadline and a link to the issuer, from the demand-source pilot (#47, `demand-sources.js`, snapshot checked 2026-12-16) |
| Demand indication | what the person reported | plus the notice itself: an organization is buying this kind of service now |
| Fit explanation | no | why this candidate fits the offer, as a hypothesis |
| Build | release Preview, default flags, model route | same commit, plus the demand-source pilot flag |

Everything else stays the same: commit, introduction script, host, session length, feedback form, follow-up.

## Assignment

- Alternate by order of booking (A, B, A, B...). Do not let the host choose. The host knows the arm, so the introduction is read from the script word for word.
- Minimum before reading: 10 per arm. With 10 per arm only a large difference is visible. Treat the result as direction for the next build, not as proof.

## Measures

Primary: relevant external business action within 72 hours, coded as in `pilot-protocol.md`. Copying, clicking and completing do not count.

Secondary, per person:

- time to output (`results_t` and active seconds at `screen:ready`, if measurement is on)
- completion (`screen:ready` reached)
- sense of fit (feedback question 1)
- can explain the choice (feedback question 2)
- buyer response within 7 days, meeting within 14 days, revenue within 30 days (follow-up, self-report)
- cost of the recommendation: model spend per session from the daily cost record, plus the demand-source lookup cost in arm B

## What would change the plan

- B higher by 3 or more actions out of 10: invest in demand sources before other features.
- No difference: the compass's own output is the bottleneck. Work on Q01 and Q12 on the local route comes first.
- B lower: the candidate distracts or pressures. Check the fit explanation and the handover first.

## Risks

- The candidates are organizations from public notices, not private people. The snapshot is local to the page and sends no typed text (`demand-sources.js`). Notices expire; the snapshot date must be re-checked at the issuer before each arm-B session.
- Arm B only covers offers that match one of the snapshot's five topics. A person whose offer matches none gets arm A's screen, which breaks the comparison; record it and assign the next booking to B.
- A tender is a formal process, not a warm lead. The introduction must say it is a sign that someone buys this kind of service, to check, not a buyer waiting for the person.
- Owner network participants are not the public. The result says nothing about an unmoderated link.
