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
- [x] Add styles for info cards, badges, definition grid and info links.

## Verification and Documentation

- [x] Add targeted tests for catalog info search matching, identity-field-only matching and recipe non-pollution.
- [x] Run `npm run typecheck`, `npm test` and `npm run build`.
- [x] Update `specs/README.md`, `HANDOVER.md` and feature state; request user approval.
