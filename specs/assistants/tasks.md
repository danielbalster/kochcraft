# Tasks: Assistants

## Specification

- [x] Run questionnaire and record decisions.
- [x] Write all six feature documents.
- [x] Register the feature in `specs/README.md` and `HANDOVER.md`.

## Implementation

- [x] Extend types with assistant plan, payload, session and `RecipeState.assistantCount`.
- [x] Implement `src/lib/assistants.ts` plan derivation, role naming, timeline offsets and handoffs.
- [x] Implement `src/lib/assistantPayload.ts` versioned encode/decode and validation.
- [x] Implement `src/lib/qr.ts` self-contained QR encoder and SVG renderer with tests.
- [x] Add `assistantSessions` store and helpers in `src/lib/db.ts` and session hook.
- [x] Implement `src/lib/assistantScanner.ts` native camera scanner lifecycle.
- [x] Build `AssistantsPage` setup with count stepper, role preview and per-role QR display.
- [x] Build `AssistantJoinPage` with scanner, manual fallback and payload role view.
- [x] Build shared `AssistantRoleView` with START, task list, timeline, timers and `Geliefert`.
- [x] Wire routes and entry points in `App.tsx`, recipe detail and app navigation.
- [x] Add German styles for setup, QR, join screen, role view and timeline in both themes.
- [x] Add targeted tests for plan determinism, handoffs, payload codec and QR encoder.
- [x] Run type check, tests and production build; update state and request user review.
