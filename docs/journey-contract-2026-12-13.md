# Journey contract
Owner-requested UX iteration on PR #36. Parent 2fc584d185945d835284fb3bb3250171b3338332. Opt-in ux=1, no production release, no changes to inference, API, provider budget, privacy or telemetry. Four stations are visible across the core journey, not a claim that all stations have been completed or all questions answered. Existing idea route uses the supplied direction; evaluation is a summary of evidence and unknowns, not independent market validation.
| State | Entry / purpose | Exit / next | Back |
| --- | --- | --- | --- |
| landing | understand scope and two routes | choose one | new session only after explicit confirmation if draft exists |
| input / guided case / clarification | collect one concrete reported event | source or unknown | edit draft; new analysis resets downstream hypotheses |
| privacy | see exact text and destination | consent or local alternative | preserve edited text; no sending |
| waiting | consented request in flight | model result or local fallback | stop waiting and continue local; remote may already be processing |
| results / case result / confirmed | inspect candidate, source and uncertainty | candidate selected or rejected | edit source; rerun if changed |
| existing offer | report direction and optional supporting case | summarize current information | retain fields until actual change or explicit reset |
| decision | review basis, gaps and possible outcomes | user chooses check/revise/hold/stop; optional export | edit direction, actual changes invalidate dependent evidence |
| followup | user explicitly chooses practical validation | existing demand/access/ability gates | return to decision without reset |
The prior Clarity Lens stays in DOM for existing mechanics but is visually hidden in pilot; one shared orientation replaces it. No persistence after refresh; no storage of private input or automatic outreach. New browser test waits for exact navigated URL and document readiness (previous failure was null documentElement during navigation). Test both routes and 320/390/1280, scope/phase, preservation, consent editing. Field UX still unproven.