# Tasks: Catalog Info Pages

## Specification

- [x] Run the questionnaire and agree on search behavior, data source and recipe entry points.
- [x] Write spec, decisions, state, techdesign, userstory and tasks documents.

## Data and Helpers

- [x] Add `src/lib/useEditorDatabase.ts` hook.
- [x] Add `src/lib/catalogInfo.ts` with search text, matching and path helpers.
- [x] Enrich `public/data/equipment.json` with German descriptions and usage notes.
- [x] Bump the editor database seed version.

## Screens

- [x] Add `CatalogInfoPage` with ingredient and equipment variants and routes.
- [x] Add `CatalogInfoCard` with distinct `Zutat` and `Gerät` labels.
- [x] Integrate info results into home search as a separate section with own pagination.
- [x] Add per-item `Info` links on the ingredient check-in page and equipment selection page.
- [x] Add styles for info cards, badges, definition grid, info links and catalog image thumbnails.

## Catalog Images

- [x] Add a representative cookbook-style `imagePrompt` and `image` path to every ingredient and equipment seed entry.
- [x] Add `scripts/generate-catalog-images.mjs` and the `catalog-images` npm command.
- [x] Preserve image fields in the editor database types, import normalization and database manager.
- [x] Edit ingredient and equipment images with a shared image picker field including preview.
- [x] Display catalog images on info pages, search result cards, ingredient check-in rows and equipment selection rows.
- [x] Generate all ingredient and equipment WebP images with local ComfyUI.
- [x] Add compact inline reference icons for ingredient and tool references across recipe flow, cooking, preparation, menu, assistants, catalog relations and editor database lists.
- [x] Add a larger hover tooltip preview with name label for inline reference icons.
- [x] Add tests for prompt presence and existing image files, bump the seed version and update docs.

## Verification and Documentation

- [x] Add targeted tests for catalog info search matching, identity-field-only matching and recipe non-pollution.
- [x] Run `npm run typecheck`, `npm test` and `npm run build`.
- [x] Update `specs/README.md`, `HANDOVER.md` and feature state; request user approval.
