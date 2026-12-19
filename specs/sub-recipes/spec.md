# Spec: Sub-Recipes

## Purpose

Sub-recipes turn reusable components such as pizza dough, sauces, dressings, marinades, spice pastes and starters into first-class recipes. Parent recipes reference them as ingredients: by default the component is treated as available or pre-made, and the user can opt in to prepare it as part of the parent recipe. This keeps recipes modular, avoids duplicated instructions and lets the app expand a parent recipe into one complete preparation and cooking flow.

## Goals

- Represent reusable components as first-class recipes in the existing recipe catalog.
- Reference a sub-recipe from a parent recipe ingredient.
- Default to pre-made/available; let the user include the sub-recipe in the parent preparation and cooking flow.
- Merge an included sub-recipe's ingredients, equipment, preparation tasks, phases and steps into the parent flow with scaled amounts.
- Refactor existing recipes to use sub-recipes wherever a genuine reusable component exists.
- Make sub-recipes discoverable under their own category, editable in the Recipe Editor and validated.
- Support sub-recipe ingredients inside Food Compiler options.

## Scope

In scope:
- Recipe catalog sub-recipe category with dedicated browsing, search and direct links.
- Ingredient extension for referencing a sub-recipe and its required quantity.
- Per-recipe toggle to include or skip each referenced sub-recipe.
- Resolution of included sub-recipes into a complete recipe for the existing flow pages.
- Sub-recipe timing as a sequential block before the parent flow.
- Sub-recipe recipes and refactoring of existing recipes across the collection.
- Food Compiler option ingredients referencing sub-recipes.
- Recipe Editor support and validation for sub-recipe references.
- Targeted tests for resolution, scaling, timing, cycles and validation.

Out of scope:
- Editing sub-recipe state from inside the parent flow.
- Automatic conversion of arbitrary ingredient mentions into sub-recipes without a curated component recipe.
- Parallel time optimization for included sub-recipes.
- Remote or server-side recipe authoring.
- Saving named sub-recipe variants or per-use overrides.

## Functional Requirements

### Data model

- Sub-recipes are ordinary recipe JSON files in `public/data/recipes/` listed in `index.json`.
- Sub-recipes carry the tag `Basisrezepte` and appear under the `Basisrezepte` category in the catalog.
- A parent recipe references a sub-recipe through an ingredient with `subRecipeId` pointing to the sub-recipe recipe id.
- A sub-recipe ingredient has an optional `amount` and `unit` describing the required quantity, for example `1 Rezept Pizzateig` or `0,5 Rezept Tomatensauce`.
- One unit of a sub-recipe ingredient corresponds to one batch of the sub-recipe at its base servings.
- Sub-recipe ingredients keep normal ingredient fields such as `id`, `name`, `mandatory`, `note` and `alternatives`.

### Parent recipe behavior

- By default a referenced sub-recipe is treated as available or pre-made: it appears as a single ingredient line in check-in and adds no steps, equipment or preparation tasks to the parent recipe.
- The recipe detail page lists referenced sub-recipes with links to open each sub-recipe and a German toggle to include it in the parent recipe (`Selbst zubereiten`).
- The ingredient check-in shows the include toggle next to the sub-recipe ingredient so the decision is visible where ingredients are checked.
- Toggling inclusion persists per parent recipe and immediately updates all flow pages.
- Skipping an included sub-recipe removes its merged content from the parent flow.
- A recipe that only references sub-recipes as pre-made still works as a normal recipe.

### Inclusion and merging

- When a sub-recipe is included, the resolver expands the parent recipe:
  - the sub-recipe reference ingredient is replaced by the sub-recipe's ingredients,
  - sub-recipe ingredient amounts are scaled to the required quantity and the parent's selected portions,
  - the sub-recipe's equipment is merged by id, keeping mandatory when either side requires it,
  - preparation tasks, phases and steps are merged with ids prefixed per parent ingredient to avoid collisions,
  - step ingredient references are remapped to the prefixed ingredient ids,
  - the sub-recipe's phases form a labeled sequential block before the parent phases,
  - the parent phases are shifted by the included sub-recipe duration and `totalMinutes` includes it.
- Multiple included sub-recipes appear in parent ingredient order before the parent flow.
- Nested sub-recipes resolve recursively; cycles and self-references are ignored and reported by validation.
- Steps and phases keep German titles; included blocks are visibly attributable to their sub-recipe, for example through prefixed phase names.

### Timing

- Included sub-recipes run sequentially before the parent flow and add their duration to `totalMinutes`.
- The time plan, flow graph, equipment list, preparation checklist, ingredient check-in and cooking mode all consume the resolved recipe.
- Pre-made sub-recipes contribute no preparation or cooking time.

### Catalog and discovery

- Sub-recipes are browsable under the `Basisrezepte` category and findable through search.
- Sub-recipes are not mixed into daily suggestion or the default discovery carousel for main dishes.
- Sub-recipe detail pages open with the normal flow entry points so a user can prepare the component on its own.

### Food Compiler

- Compiler option ingredients may reference sub-recipes.
- Compilation resolves included sub-recipes after applying the compiler selection so option-supplied sub-recipes follow the same default and include rules.
- A preset or option can rely on sub-recipe ingredients without duplicating their base content.

### Seed and existing recipe content

- New sub-recipe recipes cover doughs, sauces, dressings, marinades, spice pastes, stocks and similar reusable components, including pizza dough, béchamel, tomato sauce, vinaigrette, pesto, curry pastes and starters.
- Existing recipes replace duplicated inline component content with sub-recipe ingredient references wherever a matching sub-recipe exists.
- Parent recipes keep only the ingredients and steps that belong to the parent composition; embedded component steps move into the sub-recipe.
- All new and changed recipe content is German and uses existing media conventions.

### Recipe Editor and validation

- The Recipe Editor ingredient form offers a sub-recipe picker and shows linked sub-recipes clearly.
- Validation reports unknown sub-recipe ids, self-references and sub-recipe cycles in German.
- Validation checks that a sub-recipe ingredient has a valid id and name like any other ingredient.
- Editor export and import preserve `subRecipeId` and included-recipe authoring fields.
- The editor keeps catalog recipes available for picking sub-recipes.

## Success Criteria

- A user opens a recipe with sub-recipes, sees each component as an ingredient and can open the component recipe directly.
- By default the component is treated as available/pre-made and the parent flow uses only the parent's own ingredients and steps.
- Ticking `Selbst zubereiten` adds the component's ingredients, equipment, preparation, phases, steps and time to the parent flow, scaled to the chosen portions.
- Unticking returns the parent flow to the pre-made view.
- Reloading keeps the include decisions per recipe.
- The catalog has a `Basisrezepte` category, and sub-recipes are excluded from daily suggestion and default discovery.
- Existing recipes across the collection use sub-recipes for their genuine components without losing content.
- Food Compiler options can reference sub-recipes and compile correctly.
- The Recipe Editor can link and unlink sub-recipes and validation reports invalid references and cycles in German.
- Type check, targeted tests and the production build pass.
