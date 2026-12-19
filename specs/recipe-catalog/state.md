# State: Recipe Catalog

Status: implemented
Approval: pending user approval

## Current State

- Static recipe files and index live under `public/data/recipes/`.
- German recipes cover year-round, seasonal, advance-preparation and equipment-variant cases, plus eleven regional cuisine categories, a `Blitzschnell` section, a bread baking section and extended Food Compiler recipes.
- Recipe illustrations live under `public/media/recipes/`.
- Home screen offers normalized search, category filters with counts and descriptions, seasonal daily suggestion with alternative suggestions, and recipe cards.
- Home screen shows a randomized discovery carousel with previous/next and reshuffle controls, plus a shuffled, finite-paginated recipe grid with a load-more button instead of one fixed list. Search results keep search order.
- Recipe detail screen shows images, optional video support, description, metadata, dietary badges, lead-time hint, portion stepper and numbered flow entry points.
- The persisted global dietary filter filters search, category counts, browsing, daily suggestion and discovery; recipe cards and detail show dietary badges.
- Portion selection persists per recipe.

## Open Questions

- None.

## Next Steps

- Collect user review and approval for the recipe catalog specification and implementation, including dietary filtering.
- Replace generated recipe illustrations with photographs when available.
