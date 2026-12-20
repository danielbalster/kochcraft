# Technical Design: Dietary Filters

## Data

Ingredient types extend `DietFlags`:

```ts
type DietFlagKey = 'vegan' | 'vegetarian' | 'halal' | 'kosher';
interface DietFlags {
  vegan?: boolean;
  vegetarian?: boolean;
  halal?: boolean;
  kosher?: boolean;
}
```

- `public/data/editor/ingredients.json` stores flags on every seed ingredient.
- Every recipe JSON stores flags on each recipe ingredient and each compiler option ingredient; sub-recipe references derive flags from the referenced base recipe ingredients.
- `public/data/recipes/index.json` stays unchanged.
- `public/data/editor/version.json` advances `seedVersion` so existing editor databases merge the flags.
- Equipment entries in `public/data/equipment.json` carry `hygiene`; the catalog root carries `hygieneRules: string[]`.

## Helpers

`src/lib/dietary.ts` provides pure helpers:

- `DIET_FLAG_ORDER`, `dietFlagLabels`, `normalizeDietFlags()` for stable ordering and validation.
- `effectiveDietaryFlags(enabled, flags)` returns no criteria while the filter is switched off.
- `ingredientMatchesDiet(ingredient, activeFlags)` and `combineDietFlags()` implement strict matching.
- `recipeDietFlags(recipe)` and `recipeMatchesDiet(recipe, activeFlags)` combine all recipe ingredients.
- `filterRecipesByDiet(recipes, activeFlags)` filters recipe lists.
- `compilerOptionMatchesDiet(option, activeFlags)`, `compilerPresetMatchesDiet(recipe, preset, activeFlags)` and `filterCompilerSelectionByDiet(recipe, selection, activeFlags)` filter compiler choices and stored selections.
- `ingredientDietBadges(flags)` returns visible badges, omitting the vegetarian badge when vegan is true.

## Persistence and State

- `src/lib/useDietaryFilters.ts` holds a module-level external store with subscribers.
- `getSetting('dietaryFilters', [])` and `setSetting()` persist the selected criteria; `getSetting('dietaryFilterEnabled', true)` persists the on/off switch, both in the IndexedDB `settings` store.
- A localStorage cache provides the initial snapshot before IndexedDB resolves.
- `loadStoredDietaryFilters()` and `storeDietaryFilters()` expose the stored criteria to the machine interface.
- `useDietaryFilters()` returns `activeFlags` (empty while disabled), `selectedFlags`, `enabled`, `hasActiveFilters`, `toggleFlag`, `clearFlags`, `setFlags` and `setEnabled`.

## Screens

- `DietaryFilterBar` renders the `Ernährungsfilter` on/off checkbox, German chip toggles for Vegan, Vegetarisch, Halal and Kosher, a reset action and hints. It lives inside the local settings overlay.
- `DietBadges` renders positive pills and an optional `Ungeprüft` marker, and renders nothing while the dietary filter is switched off.
- The filter bar is no longer rendered on the home page or ingredient check-in page.
- `HomePage` computes `filteredRecipes` first and derives search, category counts, category results, daily suggestion, seasonal count and discovery carousel from it.
- `RecipeCard` and `RecipePage` show recipe-level badges derived from the resolved recipe ingredients; `RecipePage` shows an info box with reset when the recipe does not match active filters.
- `IngredientCheckinPage` filters visible ingredients, counters and sub-recipe references and renders badges per row.
- `CompilerPanel` disables incompatible options and presets; `useFlowRecipe()` filters resolved selections through `filterCompilerSelectionByDiet()` before readiness and compilation.
- `DatabaseManager` filters ingredient rows strictly when active flags exist and provides tri-state flag selectors in the ingredient form.
- `RecipeEditorForms` provides tri-state flag selectors on recipe ingredients and copies flags from catalog entries and sub-recipes.
- `EquipmentPage` renders general hygiene rules and collapsible per-equipment hygiene notes; `loadEquipmentCatalog()` and `useEquipmentCatalog()` expose the full catalog including rules.

## Machine Interface

- `RecipeSearchFilter` gains `dietary?: DietFlagKey[]`.
- `database.list(collection, options?)` accepts `dietary`; for `ingredients` it applies `ingredientMatchesDiet()`.
- `filters.get()`, `filters.set(flags)` and `filters.clear()` wrap the persisted store.
- `parseImportedDatabase()` normalizes ingredient flags and equipment `hygiene`; export includes them automatically.

## Verification

- `tests/dietary.test.ts` checks flag completeness across catalog and recipe data, strict helper behavior, disabled-filter suppression, compiler option filtering and hygiene data.
