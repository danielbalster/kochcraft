# Tasks: Catalog Relations

## Specification

- [x] Run questionnaire and capture decisions.
- [x] Write `spec.md`, `decisions.md`, `state.md`, `techdesign.md`, `userstory.md` and `tasks.md`.
- [x] Update `specs/README.md` and `HANDOVER.md`.

## Implementation

- [x] Extend types with `relatedRecipeIds`, ingredient `similarIds`/`replacesIds` and equipment `similarIds`/`replacesIds`/`processingIds`.
- [x] Add `src/lib/relations.ts` helpers for related recipes, bidirectional similar relations, directional replacements and equipment processings.
- [x] Normalize relation fields in recipe and database import parsing, export, merge and machine interface documentation.
- [x] Add validation for recipe related recipe ids in `recipeValidation.ts`.
- [x] Render `Ähnliche Rezepte` on `RecipePage`.
- [x] Render linked relation sections and equipment processing tags on `CatalogInfoPage`.
- [x] Add searchable relation pickers to Recipe Editor basics and DatabaseManager.
- [x] Populate seed `relatedRecipeIds` across recipe JSON files.
- [x] Populate seed ingredient `similarIds`/`replacesIds`.
- [x] Populate seed equipment `similarIds`/`replacesIds`/`processingIds` and advance the editor database seed version.
- [x] Add styles for relation link sections and processing tags in both themes.
- [x] Add targeted relation tests and seed validation tests.
- [x] Run `npm run typecheck`, `npm test` and `npm run build`.
- [x] Set feature state to `implemented` with pending user approval.
