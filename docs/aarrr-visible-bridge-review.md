# AARRR intervention research and experiment — 2026-12-09

## Decision and review protocol
Question: which minimal change to the existing local discovery journey can improve comprehension, grounded self-insight and field action without increasing decision or social friction? Population: prospective independent experts/AI learners; adjacent evidence from adult career decisions, learning, HCI. Intervention: representation, choice support, reflection, planning or social action; comparator: unchanged journey. Outcomes: unaided explanation, novelty against pre-use baseline, appropriate rejection, time to value, task completion, seven-day field action. Search: public web indexed scholarly records (publisher, ERIC, PubMed) and official product docs; English, no start year, searched 2026-12-09. Queries grouped by spatial contiguity, signaling, diagrams, self-explanation, choice overload, XAI explanation, career counseling, implementation intentions, help seeking, progressive disclosure and skill comparison. Include peer-reviewed syntheses, seminal mechanisms and official functional docs; exclude unrelated interventions, duplicate publications and marketing conversion claims. This is a structured rapid review of reviews, not a completed PRISMA systematic review: no exhaustive database export, dual screening, full-text risk-of-bias assessment or pooled estimate. PRISMA: https://doi.org/10.1016/j.jclinepi.2021.03.001

## Evidence and boundary conditions
- Larkin & Simon 1987, https://doi.org/10.1111/j.1551-6708.1987.tb00863.x : spatial representation can reduce search/inference effort; not all diagrams help.
- Ginns 2006, https://doi.org/10.1016/j.learninstruc.2006.10.001 : 50 studies, contiguity matters particularly for complex learning.
- Spatial split-attention meta-analysis 2018, https://eric.ed.gov/?id=EJ1186641 : 58 comparisons, n=2426, g=.63. Learning, not conversion.
- Signaling relations meta-analysis https://www.sciencedirect.com/science/article/pii/S1747938X15000664 : comprehension/transfer r=.17, prior knowledge moderator.
- Cueing meta-analysis https://pubmed.ncbi.nlm.nih.gov/28854205/ : transfer d=.34, retention d=.27, cognitive load d=-.11.
- Bisra et al 2018 https://doi.org/10.1007/s10648-018-9434-x : g=.55, 69 effects, 64 reports; prompts support learning, not proof of discovery in this app.
- Scheibehenne et al 2010 https://doi.org/10.1086/651235 : near-zero mean choice overload, N=5036; Chernev et al 2015 https://doi.org/10.1016/j.jcps.2014.08.002 : complexity, task difficulty, preference uncertainty and goal moderate effects (99 observations, N=7202).
- Planning meta-analysis https://doi.org/10.1080/10463283.2024.2334563 : 642 tests, d=.27-.66; contingent plans and motivation matter.
- Flynn & Bohns https://pubmed.ncbi.nlm.nih.gov/18605856/ : requesters underestimate others' compliance; refusal has social cost; never use to pressure recipients.
- Career counseling 2025 https://doi.org/10.1002/joec.12239 : 35 samples, career g=.82, heterogeneous, written exercises/individual feedback and barrier work; counseling is not a self-service app.
- Human-centered XAI review https://pubmed.ncbi.nlm.nih.gov/37956008/ : 97 papers, measure understanding and performance separately from trust.
- XAI 2026 https://doi.org/10.1007/s10796-026-10716-4 : effects differ by context and explanation design.
- Diagrams review 2026 https://pubmed.ncbi.nlm.nih.gov/42419770/ : visual, learner and context factors.
- NN/g https://www.nngroup.com/articles/progressive-disclosure/ : core needs visible, secondary details available.
No effect sizes are pooled or interpreted as app conversion lifts; study overlap possible.

## Product comparators (official descriptions, not conversion evidence)
- My Next Move: https://www.onetonline.org/help/onet/mynextmove — guided entry, interest suggestions, optional deeper reports.
- mySkills myFuture: https://www.myskillsmyfuture.org/skillstransferability/targetoccupation/target-occupation-compare-skills-help.aspx — comparable prior and target occupation, shared skills and gaps explicitly distinguished.
- CareerExplorer: https://www.careerexplorer.com/faqs/careerexplorer-career-test/how-does-careerexplorer-career-test-work/ — recommendations update with new evidence; avoid importing unvalidated scores.
- GOV.UK: https://design-system.service.gov.uk/components/task-list/ — meaningful state and tasks, avoid checklist if tasks can be simplified or must be sequential.
These are documented patterns; no independent interaction test conducted.

## AARRR baseline and hypotheses
Structural rubric: five criteria per stage 0/5/10/15/20 (absent/indirect/partial/direct limited/direct structurally complete). Acquisition 70 (20,20,15,10,5); activation 70 (20,15,10,15,10); retention 50 (20,15,10,0,5); referral 30 (10,15,5,0,0); revenue 55 (20,15,10,10,0); mean 55. Not observed metrics. Source PR19 code. Priority is not lowest score: activation can affect downstream and bridge already computed, cheap to expose. Rival explanations: inadequate candidate extraction, poor input, distrust, insufficient intent, or action costs. Test before expansion.

## Implementation and test protocol
A: /?demo=resume (unchanged baseline); B: /?demo=resume&bridge=1 (existing mechanism moved from disclosure to before proposal, only when present; text unchanged; no new controls). Real input path: /?bridge=1. No new storage, data transmission, engine logic, commercial gates or copy. Separate draft branch; copy lock rebaselined explicitly for opt-in markup experiment, original blob retained in lock. No production merge.
Formative randomized order of A/B across matched fictional cases, 6–10 target users, avoid repeated case learning; later independent randomized sessions using personal input with consent. Before: document existing offers. After: unaided explain evidence→mechanism→offer; rate novelty vs baseline; identify what still needs checking; record time, abandonment, appropriate rejection; seven-day action check. Score unaided explanation 0–2, novelty 0–2, grounding 0–2; grounded and genuinely new insight required, not agreement alone. Measure primary action visibility, mobile overflow, keyboard and safe gates. Practical decision rule (provisional): advance B only if better unaided explanation in majority of matched sessions without more errors or meaningful time/abandonment regression; small sample is formative, not efficacy evidence. If no benefit, revert and investigate extraction/choice or field-action barrier. Never claim improved conversion before data.
Next if comprehension succeeds but action does not: test a voluntary if-then plan with a specific recipient/time; if choice fails, compare two options on common attributes; if referral fails, test privacy-preserving shareable output. Do not implement these together.
