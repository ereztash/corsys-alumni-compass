# Color Attention Contract
Parent 1179b57a5bc9d33eb25a3e29e93947d5ac34396e, previous 125/125. Owner requested color differentiation by attention, not just semantic role. CSS-only opt-in change. No change to application logic, model, policies, links or production.
## Role and priority
- Strong fill: primary action (teal). The active station uses ring + text, no filled dot or label. Utilities use neutral underlined text, including header/footer/back.
- Landing: two equally styled route controls, no default recommendation. Input/offer: required field highlighted with white surface and teal border; optional fields remain neutral.
- Discovery: capability/deliverable in pale teal with a directional stripe, evidence in neutral surface with blue stripe and icon, source jump stays blue. Primary CTA is the only strong fill.
- Decision before choice: amber gap fill prioritizes understanding uncertainty; hypotheses/evidence use thin colored stripes on neutral background. Four choices equally styled. After choice: neutral selected radio and outline; amber becomes stripe/text only unless user opens the gap tool. Completion receives pale teal.
- Privacy and model/local alternatives: equally weighted outlined controls, no color bias toward sending text. Waiting: status emphasis; cancel remains secondary.
- Focus and explicit labels preserved; contrast pairs tested, not full WCAG certification. 4px spacing unchanged. Color does not mark verified market demand, success or recommendations.
## Validation
Chromium checks at 320/390/1280 for computed colors, conditional gap fill, route equality, source stripe, neutral footer/back, privacy action parity and completion. Existing geometry and functional checks preserved. Images from synthetic fixtures, not eye-tracking or human comprehension. Other reachable variants require expanded inspection.
Follow-up after screenshot review: equal color alone left consent choices at different widths and the policy link adjacent to the text label. Both choices now have equal full-width geometry; policy and label have separate lines. Browser assertion checks equal computed width.
