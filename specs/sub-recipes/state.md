# State: Sub-Recipes

Status: implemented
Approval: pending user approval

## Current State

- Specification direction confirmed with the user: first-class recipe JSONs, ingredient-based references, full merge on inclusion, sequential time, dedicated `Basisrezepte` category, full editor support and comprehensive refactoring where meaningful.
- Schema, resolution pipeline, flow integration, catalog category, discovery filtering, Food Compiler option support, editor picker and validation are implemented.
- Seed sub-recipes cover pizza and bread doughs, pastry and flatbread doughs, pasta sauces and base sauces, salad dressings, marinades, spice pastes, tzatziki, béchamel, potato purée and apple sauce.
- Existing recipes across the collection reference these base recipes as ingredients; duplicated inline components moved into the base recipes.
- Flow pages resolve included sub-recipes into one concrete recipe with scaled ingredients, merged equipment, preparation, phases, steps and sequential time.
- The `Basisrezepte` category is browsable and searchable; base recipes are excluded from daily suggestion and the discovery carousel.
- Recipe Editor ingredients can link and unlink base recipes; validation reports unknown references, self-references and cycles in German.
- Type check, targeted tests and production build pass.

## Open Questions

- None.

## Next Steps

- User reviews the implemented Sub-Recipes feature and the refactored recipes.
- Approve the feature or request changes.
