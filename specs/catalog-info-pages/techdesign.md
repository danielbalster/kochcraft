# Technical Design: Catalog Info Pages

## Architecture / Data

- `IngredientCatalogItem` and `EquipmentItem` gain optional `image` and `imagePrompt` fields; normalization in `src/lib/editorDatabase.ts` preserves both fields through import/export. Info pages read entries from `EditorDatabase`.
- `src/lib/useEditorDatabase.ts` exposes the browser database with loading state and reloads on `kochcraft:database-changed`.
- `src/lib/catalogInfo.ts` provides:
  - `catalogInfoKindLabel(kind)` with German labels `Zutat` and `Gerät`.
  - `catalogInfoPath(kind, id)` producing `/zutat/:id` and `/geraet/:id` routes.
  - `ingredientCatalogSearchText(item)` and `equipmentCatalogSearchText(item)` containing only identity fields (name, id, category and ingredient tags) so recipe terms and incidental description mentions never match.
  - `searchCatalogInfo(database, query, activeFlags?)` returning normalized hits with kind, id, name, category, preview, image, tags and path. Query tokens must all match the entry's own search text; active dietary flags filter ingredient entries strictly.
- `public/data/equipment.json` entries gain German `description` and `usage`; every ingredient and equipment seed entry carries an English cookbook-style `imagePrompt` and `image` reference. `public/data/editor/version.json` seed version bumps to trigger the merge.
- `scripts/generate-catalog-images.mjs` (`npm run catalog-images`) reads the seed JSON, selects entries by `--kind`, `--only`, `--filter` and `--limit`, renders each `imagePrompt` with local ComfyUI Z-Image-Turbo int8 (8 steps, cfg 1, AuraFlow shift 3, 768x576, deterministic per-entry seed), converts with `sharp` to 768x576 WebP quality 80 under `public/media/ingredients/` or `public/media/equipment/`, and updates the seed JSON `image` field. Existing files are skipped unless `--force`; `--dry-run` prints prompts without contacting ComfyUI.

## Helpers and Components

- `src/pages/CatalogInfoPage.tsx` renders both info page variants with a responsive image and information layout when an image exists:
  - Ingredient variant with `DietBadges` and a definition grid for preparation, storage, stock, freshness, cooling, nutrition, allergies, background, default unit and tags.
  - Equipment variant with description, usage, notes, heat-up time and hygiene sections.
  - Loading, not-found and ready states.
- `src/components/CatalogInfoCard.tsx` renders a search result link with a type pill (`Zutat` or `Gerät`), thumbnail, category and preview text.
- `src/components/CatalogRef.tsx` provides a `CatalogRefProvider` around the routes that resolves ingredient and equipment images by id, `catalogId` or normalized name from the editor database. Shared `RefIcon`, `IngredientRef`, `EquipmentRef`, `IngredientTag` and `EquipmentTag` components render compact inline icons (18x14, 16x12 inside pills) next to referenced names in recipe flow, preparation, cooking, time plan, assistants, menu and catalog relation views.
- `RefIcon` renders a portaled floating tooltip on hover with a 200x150 image and optional label, positioned from the icon rect, clamped to the viewport edges, flipped below when near the top and dismissed on scroll or resize.
- `src/components/Icons.tsx` gains an info icon for per-item buttons.

## Screens and Interactions

- Home search computes info hits only when a query is active and the editor database is loaded. The recipe grid stays unchanged; a separate `Zutaten & Geräte` section below it lists matching info cards with its own page-size expansion. The result summary counts recipes and info pages.
- Ingredient check-in resolves each ingredient row to a catalog entry by `catalogId` or exact normalized name, shows its thumbnail when available and an `Info` link to the info page.
- Equipment selection shows a tool thumbnail when available and an `Info` link per tool row to `/geraet/:id`.
- The Recipe Editor database manager edits ingredient and equipment images through the shared `ImagePickerField` with preview, file picker, replacement and removal, alongside the editable `Bild-Prompt` field.
- Info pages offer a back link to the home screen.
- Routes `/zutat/:id` and `/geraet/:id` are registered in `App.tsx`.

## Persistence

- No new IndexedDB store. Equipment seed enrichments flow through the existing seed merge on `ensureEditorDatabase`.

## Styling

- New classes in `src/styles/global.css` for info result cards with thumbnails, distinct ingredient/equipment pills, the responsive info image layout, catalog row thumbnails, definition grids and per-item info links, plus compact `.ref-icon`, `.ref-inline` and `.tag-ref` inline reference styles; all colors derive from existing theme variables so bright and dark themes work.
