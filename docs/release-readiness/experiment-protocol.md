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

---

# Second experiment: does an early calculation make people go on? (prepared only, 2026-12-17)

Prepared, not run. No real person sees any arm until the owner approves it.

## What is being tested

The owner's hypothesis: a person who sees early a personal, concrete and reachable opportunity will invest more in checking it. The ten competing explanations are in `objective-audit.md`, section 9. This experiment can separate only three of them: that the money matters (H1), that the person's own sentence is enough (H2, H8), and that hours and costs change the choice (H10).

## Arms

One commit, three links. Everything else is identical, including the person's own sentence on the first screen. The links differ only after proposal 5 is applied to `app.js`, and people can open them only on a page that asks for no Vercel sign-in (decisions 10 and 11 in `owner-decisions.md`).

| | Link | What the person sees after the first direction |
|---|---|---|
| A | `?pilot=1&econ=a` | no calculation |
| B | `?pilot=1&econ=b` | goal, customers and price |
| C | `?pilot=1` | the same, plus hours, costs, how far the number holds, and the kind of every number |

## Primary measure

**Went on after the first personal value:** the person chose who to ask and reached a step they can do, out of everyone who saw their own sentence or a direction. A person who stopped with a reason counts separately, never as a failure.

## Secondary measures

- an external action within 72 hours (the follow-up in `pilot-protocol.md`)
- an offer with a price said to a possible buyer within 30 days (the end the owner locked on 14.12)
- explains the choice in their own words
- changed an assumption, and whether that changed the choice
- minutes until a step they can do

## Guardrails. Any one of them stops the arm

- One person reads the number as income they will get, because of the wording on the screen. The screen comes down until the wording is fixed.
- Two people say to a buyer the price from the calculation before they know what the buyer needs.
- People in C stop without a reason more often than in A, by 3 or more out of 10.
- A complaint that the number felt like pressure.

## How many people

Assumptions, not findings: about half of the people in arm A go on. Two-sided test, 5% error, 80% power. The figures are my calculation from the standard formula for comparing two shares.

| Smallest difference worth finding | People per arm |
|---|---|
| 50% to 80% | about 39 |
| 50% to 70% | about 93 |
| 50% to 60% | about 388 |

Three arms multiply this by three, and comparing more than one pair needs a stricter error rate. The audience for the first round is ten people, so this design cannot be run as a test now. It is written so nobody reads ten sessions as if it had been.

## What can be learned with ten people

**Recommended: one arm (C), moderated, with three fixed questions.** The host asks before explaining anything:

1. מה המספר הזה אומר לך?
2. מה היה קורה אם הוא היה חצי?
3. מה גרם לך להמשיך, או לעצור, דווקא כאן?

This answers whether people understand the number, and what they say moved them. It does not answer whether the calculation raises continuation.

**If twenty people are available:** A against C, assigned by order of booking (A, C, A, C), read as a direction for the next build. With ten in each arm, only a gap such as 2 against 8 is worth acting on.

## What would change the plan

| What happens | What is done |
|---|---|
| People repeat their own sentence and ignore the number | move the calculation after the first step, or offer it only on request |
| People ask who pays before they ask how much | build the demand side first |
| People name the number and go on | keep C, and test it against A when there are enough people |
| People skip the screen | remove it. The sentence and the step stay |

## Off switch

Each arm is a link. Without it nothing changes. Removing `pilot=1` from the link removes all three arms.
