# User Story: Step Tests

## US-1: Follow and confirm tests while cooking
As a cook, I want to see the required tests on the current step and confirm them, so that I know the step is actually done before continuing.

Acceptance criteria:
- Steps with tests show a `Prüfungen` checklist with labels, target badges such as `≥ 60 °C` or `2 ×` and descriptions.
- Each test can be confirmed and unchecked.
- The step confirmation button stays disabled until all tests are confirmed and explains why.
- Confirmed tests persist on reload and reset when advancing to the next step or restarting.

## US-2: See tests during preparation and in role views
As a cook or assistant, I want preparation tasks and delegated role tasks to show their tests, so that the same doneness checks are visible away from the main cooking screen.

Acceptance criteria:
- Preparation cards show a `Prüfungen` checklist when the task has tests.
- Assistant and menu role task cards show the tests of their cooking step or preparation task, including variant overrides.
- Tests on preparation and role views are informational and do not block check-off.

## US-3: Author tests in the Recipe Editor
As a recipe author, I want to add and modify tests on steps, variants and preparation tasks, so that recipes can require the right checks.

Acceptance criteria:
- Steps, variants, preparation tasks and preparation subtasks have a `Prüfungen` section in the editor.
- A template picker adds common tests for consistency, toothpick, core temperature, visual doneness, volume, stiff peaks and custom checks.
- Every test's kind, label, target value, unit and description can be edited and the test can be removed.
- Variant tests override step tests and inherit them when left empty.

## US-4: Validate and exchange tests
As a recipe author, I want validation and import/export to handle tests, so that invalid or imported recipes stay reliable.

Acceptance criteria:
- Validation reports missing labels, missing ids, duplicate ids and negative target values in German.
- JSON import normalizes tests on steps, variants, preparation tasks, subtasks and compiler options.
- Exported JSON and the `window.kochcraft` interface preserve tests.
- Compiler compilation and sub-recipe resolution keep tests in the resolved flow.

## US-5: Cook recipes with common tests already in place
As a cook, I want common tests already attached to applicable recipes, so that I get practical doneness checks without authoring them first.

Acceptance criteria:
- Meat, poultry and fish cooking steps carry core temperature tests with appropriate targets (beef, lamb, game and fish 60 °C, pork and minced meat 70 °C, poultry 75 °C).
- Yeast dough proofing steps carry the volume-doubled test, baked goods carry the toothpick test, browning steps carry a visual check and batters and sauces carry consistency checks.
- Whipped egg whites and cream carry the stiff-peak test.
- All seed recipes remain valid and load in the app.
