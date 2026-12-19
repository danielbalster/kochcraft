# State: Install QR and Onboarding

Status: implemented
Approval: pending user approval

## Current State

- Static QR code SVG encodes the install page deep link with high error correction and quiet zone.
- Print-ready poster SVG includes brand header, embedded QR code, install URL, Android and iOS steps and offline note.
- Install page at `/installieren` shows installed state, native install button when supported, platform guidance, QR sharing, print template link and QR download link.
- Header QR shortcut links to the install page from every screen.
- Home screen includes an install callout with QR thumbnail and link.
- Browser install prompt event is captured at app startup and handled through a shared install state store.
- Platform detection highlights Android or iOS guidance.
- English engineering docs and German user-facing install content are in place.

## Open Questions

- None.

## Next Steps

- Collect user review and approval for the install QR feature.
- Optionally add an install hint on first mobile visit after user feedback.
