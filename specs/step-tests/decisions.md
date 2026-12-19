# Decisions: Step Tests

## D-001: Tests live on steps, variants and preparation tasks
Status: Accepted

Decision: A `StepTest` is an optional `tests` array on `CookingStep`, `StepVariant`, `PreparationTask` and `PreparationSubtask`. Each test stores `id`, `kind`, `label`, optional `description`, optional `targetValue` and optional `unit`. A variant with tests overrides the step tests; without tests it inherits them.

Consequences: Tests travel with the recipe data they describe, work in compiler options and sub-recipe expansion, and need no separate database or lookup. A step can carry one or several tests, including a custom test for unusual checks.

## D-002: Built-in common template catalog in code
Status: Accepted

Decision: Common tests are defined as German templates in `src/lib/stepTests.ts` and copied into editable test entries by the Recipe Editor and seed content. No separate editor database collection is introduced.

Consequences: Common checks are immediately available offline and versioned with the app; authors can still edit every field of a copied test per step. Extending the catalog is a code change rather than a database edit.

## D-003: Cooking mode gates step confirmation
Status: Accepted

Decision: Cooking mode displays tests as an interactive `Prüfungen` checklist. The step confirmation action stays disabled until every test of the current step is confirmed. Preparation, assistant and menu role views show tests as informational checklists.

Consequences: Tests are actually required where the cook finishes a step, while relaxed preparation work and delegated role views stay flexible. Confirmed ids persist in cooking progress and reset on step advance, finish and restart.

## D-004: Tests propagate into task models
Status: Accepted

Decision: `AssistantTask` and `MenuTask` carry `tests`, copied from the resolved cooking step or preparation task/subtask when plans are built. Compiler and sub-recipe resolution clone test arrays.

Consequences: Assistant and menu role views show the same checks as the main flow without re-resolving recipe content, and resolved flows never share mutable test arrays with their source recipe.

## D-005: Seed content uses common culinary cues
Status: Accepted

Decision: Existing recipe JSON files receive common tests where their step text describes the corresponding check: core temperatures on meat, poultry and fish cooking steps (60 °C beef, lamb, game and fish, 70 °C pork and minced meat, 75 °C poultry), volume on proofing steps, toothpick and visual checks on baked goods and browning steps, consistency on batters and sauces, and stiff-peak checks on whipped egg whites or cream.

Consequences: Most recipes gain useful checks without manual rewriting; authors can refine or remove individual tests in the Recipe Editor. Tests remain optional and validation accepts steps without tests.
