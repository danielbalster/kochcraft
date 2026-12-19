# State: Menu

Status: specified
Approval: pending user approval

## Current State

- Questionnaire completed with confirmed direction: multiple named menus, standard and custom courses, any catalog recipe with per-entry configuration, backward scheduling from one serving anchor, team mode with QR handoff, solo Chef-only mode, dedicated route `/menue`.
- All six feature documents are written and registered in `specs/README.md` and `HANDOVER.md`.
- No implementation has started yet.

## Open Questions

- Confirm whether the specification is ready for implementation or needs refinement.

## Next Steps

- Start implementation after user confirmation.
- Extend types and IndexedDB with menus and menu role sessions.
- Implement the global backward scheduler with lane and equipment constraints.
- Build menu pages, shared menu role view, payload codec and QR setup.
- Add targeted tests and verify type check, tests and production build.
