# Technical Design: Catalog Info Pages

## Architecture / Data

- No schema change. Info pages read `IngredientCatalogItem` and `EquipmentItem` entries from `EditorDatabase`.
- `src/lib/useEditorDatabase.ts` exposes the browser database with loading state and reloads on `kochcraft:database-changed`.
- `src/lib/catalogInfo.ts` provides:
  - `catalogInfoKindLabel(kind)` with German labels `Zutat` and `Gerät`.
  - `catalogInfoPath(kind, id)` producing `/zutat/:id` and `/geraet/:id` routes.
  - `ingredientCatalogSearchText(item)` and `equipmentCatalogSearchText(item)` containing only identity fields (name, id, category and ingredient tags) so recipe terms and incidental description mentions never match.
  - `searchCatalogInfo(database, query, activeFlags?)` returning normalized hits with kind, id, name, category, preview, tags and path. Query tokens must all match the entry's own search text; active dietary flags filter ingredient entries strictly.
- `public/data/equipment.json` entries gain German `description` and `usage`; `public/data/editor/version.json` seed version bumps to trigger the merge.

## Helpers and Components

- `src/pages/CatalogInfoPage.tsx` renders both info page variants:
  - Ingredient variant with `DietBadges` and a definition grid for preparation, storage, stock, freshness, cooling, nutrition, allergies, background, default unit and tags.
  - Equipment variant with description, usage, notes, heat-up time and hygiene sections.
  - Loading, not-found and ready states.
- `src/components/CatalogInfoCard.tsx` renders a search result link with a type pill (`Zutat` or `Gerät`), category and preview text.
- `src/components/Icons.tsx` gains an info icon for per-item buttons.

## Screens and Interactions

- Home search computes info hits only when a query is active and the editor database is loaded. The recipe grid stays unchanged; a separate `Zutaten & Geräte` section below it lists matching info cards with its own page-size expansion. The result summary counts recipes and info pages.
- Ingredient check-in resolves each ingredient row to a catalog entry by `catalogId` or exact normalized name and shows an `Info` link to the info page.
- Equipment selection shows an `Info` link per tool row to `/geraet/:id`.
- Info pages offer a back link to the home screen.
- Routes `/zutat/:id` and `/geraet/:id` are registered in `App.tsx`.

## Persistence

- No new IndexedDB store. Equipment seed enrichments flow through the existing seed merge on `ensureEditorDatabase`.

## Styling

- New classes in `src/styles/global.css` for info result cards, distinct ingredient/equipment pills, info page definition grids and per-item info links; all colors derive from existing theme variables so bright and dark themes work.
