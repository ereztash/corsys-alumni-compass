# Semantic visual map pilot | 2026-12-06

Status: candidate, not field validated. Base: release-readiness PR #4, 8f566010cec5b3280fd54462dc851d7cb198ed16. Do not merge to production without owner approval and existing release gates.

## Purpose and scope
Reuse knowledgeMap(J) exactly. Add optional grouped visual representation at ready (questionnaire complete, not necessarily sales-ready). Existing list default, actions, text export, privacy/consent and commercialReady logic unchanged. No new project, renderer, API, dependency or data transmission. Group by role, not causal order or confidence; preserve all ten labels and values. Unknown schema falls back to list. No public sharing or visual export in this first increment; existing text export remains. Do not interpret the groups as verified market demand.

## Proposed cor-brand amendment (not canonical)
Extend rule 5 and LinkedIn Story Gate only for explanatory / decision assets. Before rendering, specify reader task, knowledge structure, semantic invariants, visual mapping, reconstruction test. Use spacing, grouping, labeled relations and explicit uncertainty; never encode a hypothesis as fact or a conditional as chronology. Preserve palette, existing fonts and contrast rules. Treat fixed 40% whitespace/off-center and dark LinkedIn background as experiment exceptions, not globally revoked rules. Use the existing brand_check and visual mobile check. Do not change the canonical local skill without owner/authorized writer review. DVE G3: route through this contract only where visual structure changes reader performance. No duplicate skill.

## First Read extension specification (reuse; not implemented)
Existing First Read records version, target, free answer and coding. Add pre-registered target relationships, task and critical invariants, free reconstruction and actual action-choice question; avoid hints; record each answer and score separately. Compare current list and grouped map with identical content, same device and time conditions, randomized first exposure across users; 5 per arm as cheap screening only, then extend if promising. Five-second value recognition is separate from timed task performance. Include unknown-demand and no-access cases, distinguish ready questionnaire from commercialReady. Predefine critical errors (inferred sale, verified demand, contact already sent, wrong next action). Any critical semantic/render failure blocks release. At least 80% task completion and 80% noncritical relation reconstruction, all critical relationships; versus strongest baseline +15 percentage points in task accuracy or >=20% less median time at no lower accuracy. Small n only screens; record raw denominators, no causal population claims. Test 320/390/1280, keyboard, mixed Hebrew/English and long labels; no clipping. If equivalent, keep current text view. AntV/Editorial remain comparison baselines for future general-purpose rendering, not installed for this simple structured UI.

## Sources
- Existing cor-brand https://docs.google.com/document/d/1Hb7XuPe2gJEpC2ck0ZPohtnC_j8i3V7u/edit
- DVE https://docs.google.com/document/d/15dQt5NLIFxp9k-lV0I6MWWDVwcAye24qOFmjAQhA_4I/edit
- Existing First Read https://corsys-first-read.vercel.app/
- Munzner nested model https://www.cs.ubc.ca/labs/imager/tr/2009/NestedModel/
- Prior research graph C01-C08, D05-D07; provisional thresholds, not validated.

## Run receipt
Read code and PR #4; no user data used. Chose semantic grouping over diagrams because source is categorical, not causal. Reversible optional view, no extra spend authorized. Checked pure grouping fixtures in orchestration; new Node tests prepared, CI/browser/field pending. No claimed effect, no production change. Existing launch privacy/runtime gates still apply. 
