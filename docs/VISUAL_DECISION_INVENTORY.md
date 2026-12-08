# Visual decision inventory: recursive pass 2026-12-08

Baseline PR #13 commit 2d04faac0bade0be68178b01e8e53222c1637088. Baseline browser evidence: [run 48044604226](https://github.com/ereztash/corsys-alumni-compass/actions/runs/48044604226). Synthetic 390px screenshots show the first opportunity below the fold, low-contrast example text, repeated dark panels and long per-answer previews. These are observed layout symptoms, not measured cognitive effects.

## Selection method
Representation before refinement. The 100 candidates below are mechanisms, not a quota of features. Each has a local applicability condition and competes with existing mechanisms. Remove redundant representation before adding one. For each screen, specify missing information, next action, evidence authority, input modality, alternatives, added visual area, interaction steps, runtime dependency, and falsifier. Retain mutually complementary mechanisms, reject dominated ones, and defer uncertain mechanisms requiring a human test. Do not sum arbitrary scores or claim a mathematically optimal count without estimated response functions. A mechanism may be useful on one screen and harmful elsewhere.

Candidate groups map to different user jobs: 1–10 orientation; 11–20 geometry; 21–30 epistemic boundaries; 31–40 elicitation; 41–50 discovery; 51–60 transitions; 61–70 exploration; 71–80 action; 81–90 identity; 91–100 implementation constraints. Delta = selected change this pass, retain = baseline mechanism worth preserving (not every variant verified), conditional = use only when a specific unmet need appears, defer = not justified now.

| ID | Family | Mechanism | Disposition |
|---|---|---|---|
| 001 | Hierarchy & attention | Task-specific heading | retain |
| 002 | Hierarchy & attention | Single dominant action | conditional |
| 003 | Hierarchy & attention | Asymmetric composition | conditional |
| 004 | Hierarchy & attention | Whitespace / proximity | conditional |
| 005 | Hierarchy & attention | Typographic scale | conditional |
| 006 | Hierarchy & attention | Reading contrast | delta |
| 007 | Hierarchy & attention | Semantic copper focal point | retain |
| 008 | Hierarchy & attention | Structure-only teal | retain |
| 009 | Hierarchy & attention | Full-width working surface | delta |
| 010 | Hierarchy & attention | Subordinate navigation | conditional |
| 011 | Spatial representation | State-specific screen geometry | delta |
| 012 | Spatial representation | Split workbench | conditional |
| 013 | Spatial representation | Compact status disclosure | delta |
| 014 | Spatial representation | Evidence-to-inference trace | retain |
| 015 | Spatial representation | Actual candidate fork | delta |
| 016 | Spatial representation | Parallel comparison matrix | defer |
| 017 | Spatial representation | Sequence timeline | conditional |
| 018 | Spatial representation | Spatial evidence map | defer |
| 019 | Spatial representation | Dependency graph | defer |
| 020 | Spatial representation | Canvas / zoomable workspace | defer |
| 021 | Evidence & epistemics | Verbatim source anchor | retain |
| 022 | Evidence & epistemics | Self-report / hypothesis labels | retain |
| 023 | Evidence & epistemics | Unknown-state symbol | conditional |
| 024 | Evidence & epistemics | Skipped-state symbol | conditional |
| 025 | Evidence & epistemics | Confidence bands | defer |
| 026 | Evidence & epistemics | Source-linked highlight | conditional |
| 027 | Evidence & epistemics | Counterexample disclosure | conditional |
| 028 | Evidence & epistemics | Evidence freshness marker | defer |
| 029 | Evidence & epistemics | Data provenance tooltip | defer |
| 030 | Evidence & epistemics | Observed-versus-inferred encoding | conditional |
| 031 | Input & question design | Field focus accent | conditional |
| 032 | Input & question design | Input completion marker | conditional |
| 033 | Input & question design | Before/action/after grouping | retain |
| 034 | Input & question design | Inline example | conditional |
| 035 | Input & question design | Optional rationale disclosure | retain |
| 036 | Input & question design | Conditional input reveal | conditional |
| 037 | Input & question design | Adaptive question order | defer |
| 038 | Input & question design | Single-field wizard | defer |
| 039 | Input & question design | Direct manipulation of constraints | defer |
| 040 | Input & question design | Voice input visualization | defer |
| 041 | Discovery & comparison | Selected candidate outline | retain |
| 042 | Discovery & comparison | Candidate count-derived branches | delta |
| 043 | Discovery & comparison | Shared ability emphasis | retain |
| 044 | Discovery & comparison | Branch inspection without selection | retain |
| 045 | Discovery & comparison | Explicit touch preview | retain |
| 046 | Discovery & comparison | Side-by-side comparison | defer |
| 047 | Discovery & comparison | Alternative rejection feedback | conditional |
| 048 | Discovery & comparison | Editable interpretation | conditional |
| 049 | Discovery & comparison | Reveal of new possibilities | defer |
| 050 | Discovery & comparison | Tradeoff matrix | defer |
| 051 | Motion & continuity | One-shot alignment | delta |
| 052 | Motion & continuity | Shared object continuity | defer |
| 053 | Motion & continuity | Connector reveal | retain |
| 054 | Motion & continuity | Focus travel | conditional |
| 055 | Motion & continuity | Motion on state change only | retain |
| 056 | Motion & continuity | Immediate nonblocking content | retain |
| 057 | Motion & continuity | Reduced-motion equivalent | retain |
| 058 | Motion & continuity | Animated error recovery | defer |
| 059 | Motion & continuity | Staggered content entrance | defer |
| 060 | Motion & continuity | Replayable explanation | defer |
| 061 | Pointer & touch | Hover feedback | retain |
| 062 | Pointer & touch | Focus-visible counterpart | retain |
| 063 | Pointer & touch | Pointer tracking light | conditional |
| 064 | Pointer & touch | Brushing and linking | retain |
| 065 | Pointer & touch | Tap inspection | retain |
| 066 | Pointer & touch | Escape dismissal | retain |
| 067 | Pointer & touch | Drag-to-compare | defer |
| 068 | Pointer & touch | Long press | defer |
| 069 | Pointer & touch | Scroll-linked reveal | defer |
| 070 | Pointer & touch | Device-dependent input modes | conditional |
| 071 | Action & feedback | Next action artifact | retain |
| 072 | Action & feedback | Action-first layout | delta |
| 073 | Action & feedback | Conditional next-step preview | delta |
| 074 | Action & feedback | Copy acknowledgement | conditional |
| 075 | Action & feedback | Local export feedback | conditional |
| 076 | Action & feedback | Inline error recovery | conditional |
| 077 | Action & feedback | Undo affordance | defer |
| 078 | Action & feedback | Resume position | defer |
| 079 | Action & feedback | Calendar action preview | defer |
| 080 | Action & feedback | Completion receipt | defer |
| 081 | Art & identity | Canonical brand mark | retain |
| 082 | Art & identity | COR/SYS contrast modes | delta |
| 083 | Art & identity | Actual user words as material | retain |
| 084 | Art & identity | Custom editorial illustration | defer |
| 085 | Art & identity | Human photography | defer |
| 086 | Art & identity | Handwritten annotation | defer |
| 087 | Art & identity | Procedural SVG metaphor | defer |
| 088 | Art & identity | Depth / material surface | defer |
| 089 | Art & identity | 3D geometry | defer |
| 090 | Art & identity | Generative image | defer |
| 091 | Technology & accessibility | Semantic HTML controls | retain |
| 092 | Technology & accessibility | RTL logical geometry | retain |
| 093 | Technology & accessibility | Responsive reflow | retain |
| 094 | Technology & accessibility | Keyboard traversal | retain |
| 095 | Technology & accessibility | Hit-area sizing | retain |
| 096 | Technology & accessibility | Screen reader status | retain |
| 097 | Technology & accessibility | No new external runtime | retain |
| 098 | Technology & accessibility | SVG vector connectors | delta |
| 099 | Technology & accessibility | Canvas rendering | defer |
| 100 | Technology & accessibility | WebGL rendering | defer |

## Local selection decisions
- Entry: retain the two truthful routes and real example, correct its contrast and make it light. Do not introduce a questionnaire, fabricated data, or a decorative hero image. Brand evidence from previous small site pilot motivates light but does not prove superiority here.
- Input/case/clarification: collapse detailed orientation into an accessible disclosure; foreground question and fields. Full map is optional, not a prerequisite. Preserve the baseline prompt and all privacy boundaries.
- Discovery: remove redundant wrapper headings, retain real source then inference then candidates, replace generic decorative connector with an SVG fork when exactly two actual candidates exist. On mobile reflow into stacked branches with a shared rail. Selection = copper dot and text; inspection = teal outline and highlighted connection. No visual confidence score. No hidden content delay.
- Decision: compact answer rows and next-step preview from the same nextGap/claritySnapshot rules. Explanation after options; still available. No change to answer order, decision logic, gates, or data collected.
- Ready: foreground next action and editable draft; move repeated offer summary into available supporting context. Retain no-send boundary and export.
- Technology: native CSS/SVG and existing JS, no additional dependency. WebGL, generative scenes, 3D and drag gestures do not currently encode a necessary relation. Reopen if real evidence requires exploring many simultaneous nodes or spatial constraints.
- Selection count is a working set, not an estimated optimum. Eleven candidate mechanisms changed this iteration; retained baseline mechanisms are not new features. Check source and runtime before claiming an implementation.

## Recursive audit / falsification
Product: can a new user explain the goal? Screen: is relevant value visible before scrolling? Region: does it earn its area? Component: does removing it impair the task? State: can the user distinguish preview from selection? Transition: does motion preserve meaning without blocking? Micro: contrast, actual hit test, text wrapping, focus, touch, reduced motion. Re-run at smaller resolution only if the decision could change. Preserve uncertainty and user authorship.

Sources: [cor-brand](https://docs.google.com/document/d/1Hb7XuPe2gJEpC2ck0ZPohtnC_j8i3V7u/edit), [brand.json](https://drive.google.com/file/d/17LrppXDtyT65XY5kZ4j4UR1XZH3IXr2k/view), [Recursive UX](https://docs.google.com/document/d/1K_IrcGnJ8Y4_M_mb-MylTXLj10P8ZN1C/edit), [Interaction Geometry](https://github.com/ereztash/decision-lab/blob/main/docs/INTERACTION_GEOMETRY.md), [Value Clarity](https://github.com/ereztash/decision-lab/blob/main/docs/VALUE_CLARITY.md), [Governed Decision](https://github.com/ereztash/COR-SYS-Graph/blob/main/_contracts/governed_decision_event.yaml).

Field gate: compare baseline and candidate with 5 consenting people on identical tasks, counterbalance order; ask first action, source of proposed ability, what is still unknown, and observe time to first useful result and errors. Note both abandonments and successes. Not powered for significance. Reopen any visual mechanism if users misunderstand evidence or cannot find action; do not add further visual features solely because tests pass.

## Observed recursive delta
- First candidate (f4c995b3b538e2c48545d9579d111948cf47c2ca), [run 48068342041](https://github.com/ereztash/corsys-alumni-compass/actions/runs/48068342041): actual Chromium screenshot, synthetic example, 390 x 820. First direction top 503 px; outreach draft top 537 px; 71 passed, 0 failed, 0 skipped. Baseline screenshot shows first direction below fold; no exact baseline coordinate was captured.
- Micro-pass (cc2b6e0eaf95c52540cefe27a0b0e5458132d71e), [run 48069017858](https://github.com/ereztash/corsys-alumni-compass/actions/runs/48069017858): native radio selection inside the actual candidate, separate question-preview button, smaller focus target, compact horizontal disclosure and directional signifier on answer buttons. First direction top 461 px, draft top 495 px (42 px earlier for each than preceding candidate); 71 passed, 0 failed, 0 skipped. Screenshot confirms both candidate titles and editable draft are visible; no measured human benefit. The 100-item dispositions above record the first selection pass, not counts of code changes.
- Why radio instead of checkbox: two mutually exclusive options, neither is an exception to a preferred path; one checked radio is explicit. The radio group preserves original default and boolean transitions. Preview remains independent and dismissible. No new algorithm or data contract.
- Why inline compact context: question-focused screens need orientation, not an always-open dashboard; make details accessible with native disclosure.
- Why a branch rather than another decorative card: two actual candidate contexts share one inferred ability. On wide screens the connector has two paths, on small screens it reflows into a shared rail. One path per actual branch; no invented confidence value. Motion never delays the result.
- Why no further visual additions now: screenshot and geometry are sufficient to detect local defects, but human interpretation, perceived distinctiveness, voluntary completion and actual action require field evidence. Further self-scored polish risks re-entering the local optimum.
