# Technical Design: Step Tests

## Architecture / Data

### Types (`src/lib/types.ts`)

- `StepTestKind = 'consistency' | 'temperature' | 'toothpick' | 'visual' | 'volume' | 'peaks' | 'custom'`.
- New interface `StepTest { id: string; kind: StepTestKind; label: string; description?: string; targetValue?: number; unit?: string }`.
- `CookingStep`, `StepVariant`, `PreparationTask` and `PreparationSubtask` gain `tests?: StepTest[]`.
- `CookingProgress` gains `checkedTestIds?: string[]` for the current step.
- `AssistantTask` and `MenuTask` gain `tests?: StepTest[]`.

### Helpers (`src/lib/stepTests.ts`)

- `STEP_TEST_KIND_ORDER` and `STEP_TEST_KIND_LABELS` describe the supported kinds in German.
- `COMMON_STEP_TESTS` holds the built-in templates for consistency, toothpick, core temperature, visual doneness, volume, stiff peaks and custom tests.
- `createStepTestFromTemplate(template, id)` copies a template into a fresh editable test.
- `stepTestTargetLabel(test)` formats a target badge such as `≥ 60 °C` for temperatures or `2 ×` otherwise.

### Resolution and propagation

- `resolveStep(step, equipmentIds)` in `src/lib/recipes.ts` uses `variant.tests ?? step.tests` when a variant applies.
- `splitPreparationTask` and `buildTasks` in `src/lib/assistants.ts` copy tests from preparation tasks, explicit subtasks and resolved steps into `AssistantTask.tests`. A single explicit subtask inherits task tests when it has none of its own.
- `buildEntryBundle` in `src/lib/menus.ts` copies `task.tests` into `MenuTask.tests`.
- `compileRecipe` in `src/lib/foodCompiler.ts` and `resolveNode` in `src/lib/subRecipes.ts` clone tests on steps, variants, preparation tasks and subtasks.
- `normalizeImportedRecipe` in `src/lib/recipeEditor.ts` normalizes `tests` on steps, variants, preparation tasks, subtasks and compiler option steps and preparation tasks; invalid kinds become `custom`, missing ids are generated and entries without a label are dropped.

## Helpers and Components

- `StepTestChecklist` (`src/components/StepTestChecklist.tsx`) renders a `Prüfungen` block with label, target badge, description and check box. With `interactive`, tests use a styled checkbox and `onToggle`; otherwise they render as a static checklist. It returns nothing when no tests exist.
- `TestListEditor` in `src/components/RecipeEditorForms.tsx` edits the test array with kind select, label, target value, unit, description, remove and a template picker to add common tests.
- `StepListEditor` embeds `TestListEditor` in each step and each appliance variant (with an inheritance hint on variants).
- `PreparationListEditor` embeds `TestListEditor` in each preparation task and subtask.

## Screens and Interactions

- `CookingPage`: shows `StepTestChecklist` interactively below the instruction; `toggleTest` toggles `checkedTestIds` in cooking progress; `confirmCurrentStep` is disabled and guarded while any current test is unchecked; advancing and restarting clear `checkedTestIds`.
- `PreparationPage`: renders tests on preparation task cards.
- `AssistantRoleView` and `MenuRoleView`: render tests on task cards below the instruction.
- `RecipeEditorForms`: test authoring stays inside collapsible `Prüfungen` details blocks so steps and preparation cards remain compact.
- Styling lives in `src/styles/global.css` using existing surface, primary and muted color tokens for both themes.

## Persistence

- Confirmed test ids are stored in `RecipeState.cooking.checkedTestIds` through the existing recipe state persistence and survive reloads; they reset on advance, finish and restart.
- Recipe drafts, exported recipe JSON, import normalization and database-free recipe payloads carry `tests` as plain JSON. No new IndexedDB store or schema migration is needed.

## Validation and Seed Data

- `recipeValidation.ts` gains `validateStepTests` and applies it to recipe steps, step variants, preparation tasks, preparation subtasks, compiler option steps/variants and compiler preparation tasks/subtasks.
- Messages are German and report duplicate test ids, missing ids, missing labels and negative or non-finite target values in the owning section.
- Seed recipe JSON files carry generated tests with stable ids (`pruefung-*`) and German descriptions for common checks; `tests/stepTests.test.ts` asserts the templates, resolution, validation, normalization, plan propagation and representative seed recipes.
