# State: Catalog Relations

Status: implemented
Approval: pending user approval

## Current State

- Related recipes render on the recipe detail page as `Ähnliche Rezepte`, preferring curated `relatedRecipeIds` and falling back to deterministic suggestions.
- Ingredient info pages show linked similar, replacement and replaced-by ingredients.
- Equipment info pages show linked similar, replacement and replaced-by tools plus `Mögliche Verarbeitungen` tags from the processing database.
- The Recipe Editor authors recipe, ingredient and equipment relations with searchable multi-select pickers; validation, normalization, import/export and the machine interface cover the fields.
- Seed recipes, ingredients and equipment carry populated relations and the editor database seed version advances to merge them into existing browser databases.
- Targeted relation tests, type check, test suite and production build pass.

## Open Questions

- None.

## Next Steps

- Await user review and approval.
