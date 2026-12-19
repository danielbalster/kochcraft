# Technical Design: Sub-Recipes

## Architecture / Data

### Schema extensions

```ts
interface Ingredient {
  // existing fields
  subRecipeId?: string;
}

interface RecipeState {
  // existing fields
  includedSubRecipes?: string[];
}
```

- `Ingredient.subRecipeId` references a recipe id in `public/data/recipes/index.json`.
- `Ingredient.amount` and `Ingredient.unit` describe how much of the sub-recipe is needed. One unit corresponds to one base batch at the sub-recipe's `servings`. Missing amount means one batch.
- `RecipeState.includedSubRecipes` stores parent ingredient ids whose referenced sub-recipe is included in the parent flow.

### Recipe resolution pipeline

The shared flow hook resolves a recipe in two stages:

1. `compileRecipe(recipe, selection)` for compiler recipes (unchanged behavior).
2. `resolveSubRecipes(recipe, includedIngredientIds, recipeById)` for every recipe.

`resolveSubRecipes` returns a concrete `Recipe`:

- For each ingredient with `subRecipeId`:
  - If the parent ingredient id is not in the include list, keep the ingredient unchanged and add nothing else.
  - If included and the referenced recipe exists and does not create a cycle:
    - Compute `neededBatches = (ingredient.amount ?? 1) * (parentPortionsRef)`, where scaling is applied relative to the parent recipe's base servings via the existing `portions` state; the resolved recipe stores unscaled ingredient amounts and the existing `recipe.servings` scaling remains the single scaling step. To keep scaling correct, the resolved recipe's `servings` stays the parent `servings`, and each sub-recipe ingredient amount is multiplied by `ingredient.amount ?? 1` (for the parent's base servings). Portions scaling then applies uniformly to all resolved ingredients.
    - Replace the reference ingredient with cloned sub-recipe ingredients whose ids are prefixed with `<parentIngredientId>:` and whose amounts are multiplied by `ingredient.amount ?? 1`.
    - Merge sub-recipe equipment by id into the parent list, OR-ing `mandatory`.
    - Clone preparation tasks, phases and steps with prefixed ids and shift step `phaseId`, preparation `ingredientIds`/`equipmentIds`, step `ingredients[].id` and equipment ids accordingly. Ingredient references inside merged steps point to prefixed ingredient ids; equipment ids stay unprefixed.
    - Prefix merged phase names with the sub-recipe title (`<Titel>: <Phasenname>`).
    - Resolve nested sub-recipe ingredients recursively with the same include decision lookup (keyed by the prefixed ingredient id, or inherited from the parent inclusion). Nested references default to pre-made unless explicitly included by their own ingredient id.
    - Append the sub-recipe phases before the parent phases, offsetting by the cumulative sub-recipe duration. Offset all parent phases by the added duration.
    - Add the sub-recipe's resolved duration (`totalMinutes` or phase end) to `totalMinutes`; lead time takes the maximum with the sub-recipe lead time.
  - Missing references, self-references and cycles are skipped; validation reports them.

Compiler compilation runs before sub-recipe resolution so option-supplied sub-recipe ingredients participate in the same pass.

### Catalog category

- Add `recipeCategories` entry with id `base-recipes`, label `Basisrezepte`, tag `Basisrezepte`.
- Filter recipes tagged `Basisrezepte` out of `dailySuggestionRecipes` and the home discovery carousel; keep them in search and category browsing.

## Helpers and Components

- `src/lib/types.ts` — extend `Ingredient` and `RecipeState`.
- `src/lib/subRecipes.ts` — pure helpers: collect sub-recipe references, detect cycles/self-references, `resolveSubRecipes`, include-state normalization, effective sub-recipe list for UI.
- `src/lib/useFlowRecipe.ts` — resolve compiler selection, then sub-recipe inclusion from `state.includedSubRecipes`; expose sub-recipe UI data and an inclusion updater that persists state and resets derived flow state while keeping portions.
- `src/components/SubRecipePanel.tsx` — German list of referenced sub-recipes on the recipe detail page with links to `/rezept/:subRecipeId` and include toggles.
- `IngredientCheckinPage` — show sub-recipe ingredient lines, links and include toggles; merged ingredients appear when included.
- `RecipePage` — render `SubRecipePanel` for recipes with sub-recipe references; counts and metadata follow the resolved recipe.
- `src/lib/recipes.ts` — new category and exclusion of base recipes from daily suggestion/discovery.
- `src/lib/recipeValidation.ts` — accept recipe ids and validate sub-recipe references and cycles.
- `src/components/RecipeEditorForms.tsx` / `EditorPage.tsx` — sub-recipe picker on ingredient rows and inclusion of sub-recipe fields in drafts/export.
- `src/lib/machineInterface.ts` — recipe objects keep `subRecipeId`; no breaking change.

## Screens and Interactions

- Recipe detail page: sub-recipe section between metadata and flow links, showing each component with title, required amount, a link to open the sub-recipe, and a German `Selbst zubereiten` toggle. Default is off (pre-made/available).
- Ingredient check-in: sub-recipe ingredient shows its amount, pre-made status and the same include toggle; when included, its merged ingredients appear below with clear prefixes or grouping and scale with portions.
- Toggling inclusion persists and resets derived flow state (ingredient checks, equipment, preparation, cooking) while keeping portions, matching the compiler-selection reset behavior.
- Sub-recipe detail page behaves like any recipe page and can be cooked on its own.
- Catalog: `Basisrezepte` category appears in the category filter; daily suggestion and discovery exclude these recipes.

## Persistence

- Inclusion list stored in `RecipeState.includedSubRecipes` under the parent recipe id in the existing `recipeState` IndexedDB store.
- Optional field, no schema migration required.
- Sub-recipe recipes are static JSON files and use existing loading and offline caching.

## Seed Content and Refactoring

- Base recipes are recipe JSON files tagged `Basisrezepte` with German content, generated SVG media and servings suited to their use.
- Base recipe families cover pizza and bread doughs, pastry and flatbread doughs, pasta sauces and base sauces, salad dressings, marinades, spice pastes, tzatziki, béchamel, potato purée and apple sauce.
- Parent recipes replace duplicated component ingredients and steps with sub-recipe ingredient references; parent-specific composition steps remain in the parent.
- Food Compiler options reference the same base recipes for sauces and dressings, including the pasta, pizza, salad, bowl and curry compilers.
- Recipe validation receives all known recipes by id so editor and machine-interface checks report unknown references, self-references and cycles.

## Testing

Add targeted Node tests for:

- Resolution with no inclusion (pre-made unchanged).
- Full merge with prefixed ids, scaled amounts, merged equipment/preparation/steps and phase offsets/total time.
- Multiple and nested sub-recipes.
- Cycle and self-reference protection.
- Catalog category and exclusion from daily suggestion/discovery.
- Validation errors for unknown ids, self-references and cycles.
