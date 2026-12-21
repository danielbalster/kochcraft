# State: Favorites

Status: implemented
Approval: pending user approval

## Current State

- Recipe cards show a heart toggle at the top right of the cover image and toggle the favorite state in one click without navigating.
- The recipe detail screen shows the same heart toggle next to the title.
- The home page shows a `Favoriten` chip with count next to `Alle Rezepte`; it filters the grid to favorited recipes and combines with search and dietary filters while hiding the daily suggestion and discovery carousel.
- Favorites persist in the IndexedDB `settings` store under `favorites` with a localStorage cache and work offline.
- Type check, tests and production build pass.

## Open Questions

- None.

## Next Steps

- Review and approve the Favorites feature.
