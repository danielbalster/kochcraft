# Tasks: Menu

## Specification

- [x] Run questionnaire and record decisions.
- [x] Write all six feature documents.
- [x] Register the feature in `specs/README.md` and `HANDOVER.md`.

## Implementation

- [ ] Extend types with menu, course, entry, global task, handoff, lane wait, role plan, payload and role session types.
- [ ] Add `menus` and `menuRoleSessions` stores, helpers and hooks in `src/lib/db.ts`, `src/lib/useMenus.ts` and `src/lib/useMenuRoleSession.ts`.
- [ ] Implement `src/lib/menus.ts` entry resolution, task collection, global role derivation, backward scheduling with lane and equipment constraints, waits, handoffs and role plan application.
- [ ] Implement `src/lib/menuPayload.ts` versioned encode/decode and validation.
- [ ] Build `MenusPage` with menu list, create, rename, duplicate and delete.
- [ ] Build `MenuPage` with serving time, course and entry management, catalog picker, per-entry configuration, assistant count stepper, global timeline and task assignment list.
- [ ] Build `MenuPlanTimeline` with negative serving offsets, drag-and-drop and selector assignment, busy/wait/holding bars and delivery markers.
- [ ] Build `MenuAssistantsPage` with role previews, per-role QR cards and large display.
- [ ] Build `MenuJoinPage` with scanner, manual fallback, payload errors and shared role view.
- [ ] Build `MenuRoleView` with START, course/recipe grouped tasks, scaled ingredients, timeline, timers, alerts, wake lock, `Geliefert` and session resume.
- [ ] Wire routes `/menue`, `/menue/:id`, `/menue/:id/assistenz` and `/menue/assistenz` in `App.tsx`.
- [ ] Add navigation and home entry points and the `Zum Menü hinzufügen` action on recipe pages.
- [ ] Add German styles for menu list, editor, global timeline, QR setup, join screen and role view in both themes.
- [ ] Add targeted tests for backward scheduling, lane and equipment constraints, role assignment and overrides, payload codec and solo coverage.
- [ ] Run type check, tests and production build; update state and request user review.
