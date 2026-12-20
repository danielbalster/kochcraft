# Technical Design: Allergens

## Data Model

- `AllergenItem { id, name, description?, note? }`; stored items extend `DatabaseItemMeta`.
- `EditorCollection` adds `'allergens'`; `EditorDatabase` adds `allergens: StoredAllergen[]`.
- `IngredientCatalogItem` and `Ingredient` add optional `allergenIds?: string[]`.
- Seed file `public/data/editor/allergens.json` holds the fourteen default allergens.
- `public/data/editor/version.json` advances `seedVersion` and `schemaVersion` so existing browser databases merge the new collection and tags.
- Seed catalog ingredients and every recipe and compiler option ingredient carry `allergenIds`; sub-recipe references receive the union of their base recipe ingredients.

## Editor Database

- `editorDatabase.ts` loads and merges the `allergens` collection, normalizes imported allergen entries and ingredient `allergenIds`, exports them with the database payload and generates `allergen` IDs for new entries.
- `DatabaseManager` adds an `Allergene` tab with name, description and note fields, and an allergen picker on ingredient entries.
- `RecipeEditorForms` copies catalog and sub-recipe `allergenIds`, lets ingredient forms edit them and shows catalog allergen tags in the knowledge block.

## Helpers and Components

- `src/lib/allergens.ts` provides `normalizeAllergenIds()`, `recipeAllergenIds()`, `orderAllergenIds()`, `visibleAllergenIds()`, `allergenNames()` and `summarizeAllergens()`.
- `src/lib/useAllergenSettings.ts` holds a persisted external store with `enabled` (default false) and `excludedIds` (default empty), stored in IndexedDB settings under `allergensEnabled` and `allergenExclusions` with localStorage caches.
- `src/components/AllergenSummary.tsx` provides `RecipeAllergens` for the combined recipe section and `AllergenTags` for ingredient rows and catalog info pages; both render nothing while disabled or when every matching allergen is excluded.
- `src/components/SettingsDialog.tsx` hosts the allergen switch, per-allergen checkboxes, descriptions and notes.

## Machine Interface

- `database.list('allergens')`, `database.upsert('allergens', item)`, `database.remove('allergens', id)` and database import/export work through the shared collection handling.
- Ingredient upsert accepts `allergenIds`.

## Verification

- `tests/allergens.test.ts` checks the fourteen seed entries, valid allergen references across catalog and recipe data, key catalog mappings and combined list helpers.
