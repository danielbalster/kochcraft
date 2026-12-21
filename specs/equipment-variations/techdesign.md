# Technical Design: Equipment Variations

## Architecture / Data

New optional fields in `src/lib/types.ts`:

- `EquipmentVariationAxis`: `{ id: string; label: string; options: string[]; defaultOption?: string; notes?: Record<string, string> }`.
- `EquipmentItem.type?: string` and `EquipmentItem.variations?: EquipmentVariationAxis[]`.
- `RecipeState.equipmentVariations?: Record<string, Record<string, string>>`.

The `Behälter` seed entry lives in `public/data/equipment.json` with axes `class`, `size` and `material` plus notes for classes, GN footprints, depths and materials. The existing `topf` and `pfanne` entries keep their ids and gain `type` plus `form`, `size`, `material` and `coating` axes with defaults and usage notes.

## Helpers and Components

Add `src/lib/equipmentVariations.ts`:

- `normalizeVariationAxes(value)` trims, deduplicates and drops invalid axes, options, defaults and notes; generates stable ids when missing.
- `variationOptionNote(axis, option)` resolves exact, base and suffix notes and joins them.
- `resolveVariationSelection(item, stored)` applies stored values, then `defaultOption`, then the first option, and ignores unknown stored options.
- `equipmentVariationSummary(item, stored)` joins selected values with ` · `.

`src/lib/editorDatabase.ts` normalizes `type` and `variations` on equipment import and seed parsing. `src/lib/catalogInfo.ts` includes type, axis labels, options and notes in equipment search text.

`src/pages/CatalogInfoPage.tsx` shows a `Typ` row and a `Variationen` section with chips and note lists.

`src/pages/EquipmentPage.tsx` renders one select per axis for active equipment with variations, shows the selected option note, persists changes to `RecipeState.equipmentVariations` and displays the variation summary next to the equipment name.

`src/components/DatabaseManager.tsx` edits the equipment type and variation axes with label, comma-separated options, default option and `key: note` note lines.

## Screens and Interactions

- Equipment info page: variations appear after the information grid, before relation links.
- Equipment selection: variation pickers appear under a checked, non-superseded equipment row; changing a select saves immediately through the existing recipe state update path.
- Recipe Editor: variation axes are edited in the equipment form with add and remove controls.

## Persistence

- `RecipeState` persists through `putRecipeState` in IndexedDB; variation selections remain part of the recipe state object.
- Database export, import and merge preserve equipment `type` and `variations` through item serialization and normalization.
- `public/data/editor/version.json` advances `seedVersion` so existing browser databases merge the new Behälter entry.

## Tests

`tests/equipmentVariations.test.ts` covers axis normalization, note resolution, default selection and summary helpers, seed Behälter content, catalog search by variation terms and database import round-trip.
