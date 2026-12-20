# Decisions: Allergens

## D-001: Separate allergen database with stable IDs

Status: Accepted

Decision: Allergens live in their own `allergens` editor database collection seeded from `public/data/editor/allergens.json`, with `id`, `name`, `description` and `note`. Ingredient and recipe ingredient data reference allergens by ID through `allergenIds`.

Consequences: Allergen labels, descriptions and notes stay editable and portable through database export/import, while recipe and catalog data remain compact ID references. Branching and merge behavior follow the shared editor database rules.

## D-002: Tag ingredients in seed data

Status: Accepted

Decision: Catalog ingredients and all recipe and compiler option ingredients in seed data receive explicit `allergenIds` where applicable. Sub-recipe references receive the combined allergens of their base recipe. Empty tags stay omitted.

Consequences: Recipe allergen lists require no runtime database lookup to determine presence, and outdated or custom databases still render from built-in recipe data.

## D-003: Allergen display off by default

Status: Accepted

Decision: Allergen display is a separate local setting that is off by default. When enabled, all allergens are visible by default and the user can exclude individual allergens in the settings overlay.

Consequences: Users who do not need allergen information see no extra UI. Users who enable it get a quiet, filtered display across recipes and ingredients.

## D-004: Subtle combined recipe section

Status: Accepted

Decision: Recipe pages render a low-emphasis combined allergen section listing the allergen names from tagged ingredients, with descriptions and notes available as tooltips. Individual ingredient tags use small dashed pills.

Consequences: Allergen information is present without competing with the main recipe content, and details remain reachable in the settings list.
