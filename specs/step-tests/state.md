# State: Step Tests

Status: implemented
Approval: pending user approval

## Current State

- Step tests are modeled as optional `tests` arrays on cooking steps, step variants, preparation tasks and preparation subtasks with kind, label, description, target value and unit.
- Common templates for consistency, toothpick, core temperature, visual doneness, volume, stiff peaks and custom checks live in `src/lib/stepTests.ts`.
- Cooking mode shows an interactive `Prüfungen` checklist and gates step confirmation until all tests are confirmed; confirmed ids persist and reset on advance and restart.
- Preparation mode, assistant role views and menu role views show tests on task cards.
- Recipe Editor forms for steps, variants and preparation tasks/subtasks author tests with a template picker.
- Validation, import normalization, compiler/sub-recipe propagation and assistant/menu task payloads carry tests.
- Seed recipes include applicable common tests across cooking and preparation steps.
- Type check, all tests and production build pass.

## Open Questions

- None blocking.

## Next Steps

- Review and approve the Step Tests feature and refine seed tests or common templates based on user feedback.
