# Tasks: Step Tests

## Specification

- [x] Write spec, decisions, state, techdesign, userstory and tasks documents.

## Data Model and Helpers

- [x] Extend `src/lib/types.ts` with `StepTest`, `StepTestKind`, test fields on steps, variants and preparation entities, assistant/menu tasks and cooking progress.
- [x] Add `src/lib/stepTests.ts` with common templates, template copying and target labels.
- [x] Resolve variant tests in `resolveStep`, retaining step tests as fallback.

## Integration

- [x] Propagate tests into assistant and menu tasks.
- [x] Clone tests in compiler compilation and sub-recipe resolution.
- [x] Normalize tests in imported recipes, drafts and compiler options.
- [x] Validate tests for steps, variants, preparation tasks, subtasks and compiler options.

## Screens

- [x] Add `StepTestChecklist` component and styles.
- [x] Show interactive test checklist and confirmation gate in cooking mode with persisted confirmed ids.
- [x] Show tests in preparation mode and assistant/menu role views.
- [x] Add `TestListEditor` and embed test authoring in step, variant and preparation forms.

## Content and Tests

- [x] Seed applicable common tests into cooking steps and preparation tasks across the recipe collection.
- [x] Add tests for templates, variant resolution, validation, normalization, plan propagation and seed recipes.
- [x] Run `npm run typecheck`, `npm test` and `npm run build`.

## Documentation

- [x] Update affected feature specs, `specs/README.md` and `HANDOVER.md`; request user approval.
