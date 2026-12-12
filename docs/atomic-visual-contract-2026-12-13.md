# Atomic visual calibration — unified UX pilot
Parent 18e633fec8c181d7e196906ee7044dd2f516dca5; PR #36; opt-in ux=1; no change to app.js, engine, consent or public production. Replace the four accumulated pilot CSS blocks with a single visual contract, leaving all legacy/base CSS byte-for-byte unchanged.
## Roles and dependencies
- Display: Frank Ruhl Libre 30–44px, primary insight or product headline only.
- Active question: Heebo 22–28px; section heading 20px; body and control 17px; supporting copy 15px; source labels and orientation 13px.
- Evidence and inference use the same readable body scale; evidence gets a teal rule, uncertainty gets a neutral separator, not a second evidence mark.
- Four-pixel spacing grid, 8px radius, 44px minimum interactive target for primary choice/expand controls, 48px standard controls, 52px primary. Neutral borders are visibly differentiated; focus and selected states use the existing teal. Disabled controls remain readable.
- Same surface across discovery and other states; remove duplicate abstract route icons (text and arrow suffice). Keep brand and footer.
- Scope includes landing, input, guided case, clarify, result, existing offer, privacy, waiting, decision and optional validation. Legacy component-specific styles may still override some properties. Runtime inventory is sampled, not exhaustive. No claim of full WCAG conformance or optimal human behavior.
## Evidence and tests
{
  "baseUnchanged": true,
  "priorPilotChars": 13940,
  "newPilotChars": 14532,
  "priorPilotFontSizeExpressions": 16,
  "newPilotFontSizeExpressions": 4,
  "priorPilotImportant": 3,
  "newPilotImportant": 2
}
Browser checks: both paths; 320,390,1280px; route label size, icons hidden, field radius/type, choice target heights, consistent background and evidence size. Capture actual screenshots and compare previous viewport metrics. The CSS contract is not a user study. Remaining: inventory every reachable rendered state including errors, field followup, alternative and remapping, long strings, focus traversal; review all legacy CSS only after baseline retirement.