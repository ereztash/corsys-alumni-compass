# Pain Intelligence integration decision — 2026-12-13
## Decision
Do not integrate the entire engine into Compass by default. Current local assistance and manual optional handoff remain. A narrower live evidence capability may be justified only after a prospective comparison with an equal-budget search + deterministic source-check alternative.
## Evidence
Source: ereztash/pain-intelligence, docs/BENCHMARK.md, docs/BENCHMARK-PREREG.md, docs/ARCHITECTURE.md, docs/COST.md, docs/LIMITS-AND-PRIVACY.md, bench/summary.json, six run archives from 2026-12-03, recorded commit c064760. Replayed each arm's archived output to find a single candidate useful to the next decision, not a complete map. This is a retrospective qualitative comparison, not a blinded or pre-registered test. Original page text not included in the archived runs; verification flags are historical, not reverified today.
| Metric | Generic model + search (B) | Full engine (C) |
|---|---:|---:|
| Verified quotes | 74/88 | 30/30 |
| Total recorded seconds | 742 | 226 |
| Total CLI-reported USD | 2.7292 | 0.9992 |
| Cases with explicit or plausible directly relevant selected finding (analyst judgment) | 3/3 | 1/3 |
The engine has another adjacent relevant case (website delivery experience, not directly choosing a supplier) and one abstention (parents vs learners). Engine's own fit labels: 12/30 quotes in fits topics; 10/30 also first_person. Topic labels are model-assigned, not independent ground truth. Some fits-topic quotes are partial even under our stricter task rubric. See replay JSON for exact indices, scope, blob IDs and reasoning. Including adjacent evidence would give 2/3, not 1/3. Neither arm proves demand or user outcomes. The original arms had unequal effort, page counts and output caps.
## Why not port it now?
A full map costs more than a one-evidence step requires. The 3 Dec live engine call was 44s/$0.54 (one sample). Per-run cap $1.50 and daily $8 were documented; budget counters non-atomic. Avoid copying this exposure into a free app without a controlled live benefit. Current Compass no-access path offers research only when relevant. The pain-map endpoint enforces same-origin, not a supported cross-app service. No bypass, no automatic data transfer, no public or provider config change.
## Next experiment gate
Freeze 6 new audience/problem pairs not used for tuning; compare equal model/effort, same search/fetch cap (e.g. 3 searches, 3 pages), same time and dollar ceiling, identical requested output (at most one exact quote and source, audience/role match or explicit abstention, one next check). Verify retrieved source independently and evaluate fit separately. Blind review of usefulness to chosen action; record severe false attribution and privacy/cost errors, useful findings per case, latency and cost. Require no severe grounding or consent failure; advance only if live research materially reduces user operations and improves action-relevant evidence vs current manual brief. Reuse only tested source verification and minimal extraction; retain optional manual route. No production changes without explicit release authorization.
