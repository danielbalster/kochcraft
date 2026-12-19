# Spec: Step Tests

## Purpose

Some preparation and cooking steps are only done when a sensory or measured test passes, such as a toothpick coming out clean, a core temperature reaching a target, dough doubling in volume, egg whites holding stiff peaks, a sauce reaching the right consistency or a crust turning light brown. Step Tests model these checks as first-class data on steps and preparation tasks, surface them where the step is executed and let recipe authors add, edit and reuse common tests in the Recipe Editor.

## Goals

- Let recipe authors attach optional tests with label, description, kind and optional target value to cooking steps, step variants, preparation tasks and preparation subtasks.
- Provide a built-in catalog of common tests for consistency, core temperature, toothpick, visual doneness, volume and stiff peaks, plus custom tests.
- Show tests prominently in cooking mode and require confirming them before completing the step.
- Show tests on preparation cards and on assistant and menu role tasks.
- Seed the existing recipe collection with applicable common tests without invalidating any recipe.
- Keep tests editable, importable, exportable and validated through the Recipe Editor and shared schema.

## Scope

In scope: `StepTest` data model on steps, variants and preparation tasks/subtasks, common test templates, cooking-mode test checklist and confirmation gate with progress persistence, preparation and role-view display, editor authoring, validation, import normalization, compiler/sub-recipe propagation, recipe seed content and tests.

Out of scope: automatic sensor or thermometer integration, timers derived from test targets, live temperature tracking, audio or notification alerts specific to tests, and a separate editor database collection for tests.

## Functional Requirements

### Test model

- A `StepTest` carries a generated `id`, a `kind`, a German `label`, an optional German `description`, and an optional numeric `targetValue` with an optional `unit`.
- Supported kinds are `consistency`, `temperature`, `toothpick`, `visual`, `volume`, `peaks` and `custom`.
- A cooking step, a step variant, a preparation task and a preparation subtask may each carry an optional list of tests.
- A step variant with its own tests overrides the step's tests when the variant is active; variants without tests inherit the step's tests.

### Common test catalog

- A built-in catalog provides templates for consistency (`Konsistenz prüfen`), toothpick (`Stäbchenprobe`), core temperature (`Kerntemperatur`, default `60 °C`), visual doneness (`Optische Prüfung`), volume (`Volumenprobe`, target `2 ×`), stiff peaks (`Steifprobe`) and a free custom test (`Eigene Prüfung`).
- The Recipe Editor offers the catalog when adding a test to a step or preparation task and copies the template into an editable test entry.
- Target values are displayed as a compact badge, for example `≥ 60 °C` or `2 ×`.

### Cooking mode

- The current step shows its resolved tests as a `Prüfungen` checklist with label, optional target badge and description.
- Each test can be confirmed and unchecked.
- While one or more tests are unconfirmed, the primary step confirmation action is disabled and a German note asks the user to confirm all tests first.
- Confirmed test ids persist in cooking progress and reset when advancing to the next step or restarting cooking mode.

### Preparation and role views

- Preparation tasks show their tests as a `Prüfungen` checklist on the task card.
- Assistant and menu role task cards show the tests carried by the task and its preparation or cooking source.
- Tests on preparation and role views are informational and do not block task completion.

### Editor

- The step form edits tests for each step in a `Prüfungen` section: kind, label, target value, unit and description, with remove and add-from-template actions.
- Appliance variants expose their own optional test override with a note that step tests apply when no variant tests are set.
- Preparation task and preparation subtask forms edit their tests in the same way.
- Compiler option steps and preparation tasks use the same editors and validation.
- Imported recipes and drafts normalize tests on steps, variants, preparation tasks, subtasks and compiler options.

### Validation and data propagation

- Recipe validation requires a non-empty test id and label, unique test ids within the owning step or task and non-negative finite target values, with German messages in the affected section.
- Compiler compilation and sub-recipe inclusion clone tests so resolved flows keep their checks.
- Assistant plans and menu plans carry tests from steps and preparation tasks into role task payloads.
- The `window.kochcraft` machine interface exposes tests through recipe and draft payloads and validates them.

### Seed content

- Recipe content includes common tests where the step instructions describe a corresponding check, including core temperature on meat, poultry and fish cooking steps, volume on yeast dough proofing, toothpick and visual tests on baked goods and browning steps, consistency on batters and sauces, and stiff-peak tests on whipped egg whites or cream.
- All seed recipes remain valid.

## Success Criteria

- A user cooking a recipe with tests sees a `Prüfungen` checklist on the step and cannot advance until all tests are confirmed.
- Reloading cooking mode keeps confirmed test state for the current step; advancing clears it for the next step.
- Chips such as `≥ 60 °C` or `2 ×` and the German descriptions appear on steps in cooking mode, preparation mode and assistant/menu role views.
- The Recipe Editor can add a common test from the catalog to a step or preparation task, modify its fields and remove it.
- Validation reports missing labels, duplicate test ids and negative target values before export.
- Seed recipes such as Steak mit Kartoffeln, Hefebrot Grundrezept, Käsekuchen, Soufflé au fromage and Apfel-Pfannkuchen carry matching common tests.
