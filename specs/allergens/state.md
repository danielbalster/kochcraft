# State: Allergens

Status: implemented
Approval: pending user approval

## Current State

- The browser allergen database holds fourteen seeded allergens with name, description and note in the `allergens` collection.
- Catalog ingredients and all recipe and compiler option ingredients carry allergen tags where applicable; sub-recipe references include combined base-recipe allergens.
- Recipe pages show a quiet combined allergen section when allergen display is enabled; ingredient check-in rows and catalog info pages show subtle allergen tags.
- The local settings overlay contains the `Allergene` switch (off by default) and per-allergen selection (all visible by default).
- The Recipe Editor database manager manages allergens and edits ingredient allergen tags; recipe ingredient forms copy and edit tags.
- The machine interface accepts the `allergens` collection and ingredient `allergenIds`.
- Type check, tests and production build pass.

## Open Questions

- Review individual ingredient allergen classifications on request.

## Next Steps

- Review and approve the Allergens feature.
- Refine allergen classifications or additional allergen details on request.
