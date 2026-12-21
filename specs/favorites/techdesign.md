# Technical Design: Favorites

## Architecture / Data

- `src/lib/favorites.ts` owns the favorites store: a `string[]` of recipe ids backed by the IndexedDB `settings` key `favorites`, a localStorage cache under `kochcraft-favorites`, and a `useSyncExternalStore` subscription shared across screens.
- `useFavorites()` exposes `favorites`, `isFavorite(recipeId)` and `toggleFavorite(recipeId)`.
- Stored values are normalized to unique non-empty strings on load and on update.

## Helpers and Components

- `HeartIcon` in `src/components/Icons.tsx` renders an outlined heart and fills it with `currentColor` when `filled` is set.
- `FavoriteButton` in `src/components/FavoriteButton.tsx` renders a button with `aria-pressed` and German labels, calls `useFavorites()` and stops link navigation before toggling.
- `RecipeCard` renders the card as a container with the navigation link and an overlaid `FavoriteButton` on the cover image so the button is not nested inside the link.

## Screens and Interactions

- `HomePage` adds a `favoritesOnly` state. The category navigation renders `Alle Rezepte` and the `Favoriten` chip with `HeartIcon` and count in every search state, and renders category chips while not searching.
- When `favoritesOnly` is active, the recipe grid draws from diet-filtered favorited recipes, search filters that favorites list, the daily suggestion and discovery carousel are hidden, and the grid heading reads `Favoriten` or `Favoriten – Suchergebnisse`.
- Selecting a category or `Alle Rezepte` leaves the favorites view. Favorite count and results respect active dietary filters, and unknown favorite ids are ignored.
- `RecipePage` wraps the title and `FavoriteButton` in a title row.

## Persistence

- Every toggle writes the new list to the localStorage cache immediately and persists it through `setSetting('favorites', ids)`.
- On first hook use the store loads the persisted list from IndexedDB and updates subscribers.

## Styles

- Global styles add `.favorite-button` with a card overlay variant (`.favorite-button-card`), an active highlight, and `.recipe-card-link` for the card navigation area, plus `.recipe-title-row` for the detail title.

## Verification

- Covered by type checking, the test suite and the production build.
