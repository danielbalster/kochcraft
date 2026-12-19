# State: Assistants

Status: implemented
Approval: pending user approval

## Current State

- Recipe detail links to the assistants setup at `/rezept/:id/assistenz` and the header links to the join screen at `/assistenz`.
- The app derives deterministic typical roles (`Chef`, `Vorbereitung`, `Beilage`, `Ofen`, `Sauce`, fallback `Assistenz N`) and assigns every preparation task and cooking step exactly once.
- The setup shows the assistant count stepper, role preview, per-role QR cards with large display and per-role actions to open a role on the same device.
- A self-contained byte-mode QR encoder generates SVG codes for the full scenario payload with plan assignments, ingredient choices and alternatives; payloads stay compact across the seed recipes.
- The join screen offers an in-app camera scanner using `getUserMedia` and native `BarcodeDetector`, with German error guidance, manual link paste and phone camera fallback.
- The shared role view provides local START, role overview, relative timeline with task bars and delivery markers, task list with scaled ingredients and alternatives, check-offs, step and background timers, alerts, notifications, wake lock, `Geliefert` confirmations and local session persistence.
- Assistant session state stores payload scenario hash, role, start time, completed tasks, delivered handoffs, step timer and background timers in the `assistantSessions` IndexedDB store; assistant count saves in recipe state.
- Targeted tests cover plan determinism, role filling, handoffs, payload codec and QR matrix output.
- Type check, tests and production build pass.

## Open Questions

- None blocking. Collect user feedback on role naming, lane balancing and mobile scanner behavior after testing on real phones.

## Next Steps

- Ask the user to review and approve the Assistants feature.
- Test QR scanning and role sessions on Android Chrome and iOS Safari devices.
- Refine role classification or handoff heuristics based on recipe feedback.
