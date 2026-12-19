# Technical Design: Catalog Relations

## Architecture / Data

New optional relation fields on existing types in `src/lib/types.ts`:

- `Recipe.relatedRecipeIds?: string[]` — curated related recipe ids.
- `IngredientCatalogItem.similarIds?: string[]` and `replacesIds?: string[]` — ingredient ids.
- `EquipmentItem.similarIds?: string[]`, `replacesIds?: string[]` and `processingIds?: string[]` — equipment ids and processing ids.

Relation arrays are trimmed, deduplicated and stored without empty entries. Existing recipes and database entries remain valid without the new fields.

## Helpers and Components

Add `src/lib/relations.ts`:

- `resolveRelatedRecipes(recipe, allRecipes, limit = 4)` resolves curated `relatedRecipeIds` first, otherwise derives deterministic fallback suggestions. Fallback scoring uses same category, shared non-category tags, shared catalog ingredient ids and sub-recipe references, with stable title/id ordering. Base recipes are excluded from fallback candidates for regular recipes; for base recipes, parent recipes rank first and other related base recipes may follow.
- `resolveCatalogRelations(item, items, kind)` resolves outgoing and incoming similar entries plus outgoing replacements and incoming replaced-by entries, ignoring self, duplicates and unknown ids.
- `resolveEquipmentProcessings(equipment, processing)` returns resolved processing entries in stored order, ignoring unknown ids and duplicates.

`RecipePage` renders an `Ähnliche Rezepte` section with existing `RecipeCard` components using all catalog recipes from `useRecipes()`.

`CatalogInfoPage` renders relation link sections after the information grid:

- Ingredient: `Ähnliche Zutaten`, `Ersetzt`, `Kann ersetzt werden durch`.
- Equipment: `Ähnliche Geräte`, `Ersetzt`, `Kann ersetzt werden durch`, `Mögliche Verarbeitungen` as processing tags.
- Relation links use `catalogInfoPath`; processing tags show name and action verb.

Editor components:

- `RecipeEditorForms` adds a searchable recipe relation picker backed by catalog recipes and drafts, excluding the current recipe.
- `DatabaseManager` adds searchable multi-select relation pickers for ingredient similar/replaces, equipment similar/replaces and equipment processings. Options exclude the edited item for self-referencing lists.
- A shared searchable id picker can reuse the existing picker styling.

## Screens and Interactions

- Recipe detail: related section below the cooking flow, omitted when empty; cards navigate to `/rezept/:id`.
- Ingredient info page: linked relation rows navigate to `/zutat/:id`.
- Equipment info page: linked relation rows navigate to `/geraet/:id`; processing tags are non-linked labels.
- Editor: selections save through existing autosave and database update paths.

## Persistence

- Recipe JSON stores `relatedRecipeIds`; `normalizeImportedRecipe` normalizes the list.
- Editor database seed files `public/data/editor/ingredients.json` and `public/data/equipment.json` store the new relation fields; `public/data/editor/version.json` advances the seed version.
- `parseImportedDatabase` normalizes ingredient and equipment relation arrays; merge and export keep them through item content serialization.
- `window.kochcraft` database upsert/merge continue to accept the fields; `help()` documents them.
- Recipe validation checks `relatedRecipeIds` for empty, duplicate, self and unknown ids when `recipesById` is provided.

## Seed Strategy

- Recipe relations are curated per recipe with category, cuisine, technique and shared ingredient affinity; base recipes link to parent dishes where meaningful.
- Ingredient relations cover interchangeable pantry items, grains, fats, dairy, cheeses, vegetables, herbs, spices, fish and meat replacements.
- Equipment relations cover interchangeable tools, appliance alternatives and complete processing capability lists matching the seeded processing vocabulary.
- A targeted test validates every seed relation id, every equipment processing id, absence of self-links and related recipe coverage.
