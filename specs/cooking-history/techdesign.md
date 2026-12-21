# Technical Design: Cooking History

## Architecture / Data

- `CookingHistoryEntry` in `src/lib/types.ts` holds `id`, `kind` (`recipe` or `menu`), `title`, `completedAt`, optional `recipeId` and `menuId`, and ordered `items`. Each item holds `id`, `recipeId`, `title`, optional `courseTitle` and `rating` from 0 to 5.
- `CookingProgress` and `MenuRoleSession` carry an optional `historyEntryId` that links an active completion to its history entry and prevents duplicates.
- `src/lib/db.ts` adds the `cookingHistory` object store, a memory fallback map, and `listCookingHistory`, `getCookingHistoryEntry` and `putCookingHistoryEntry`; listing sorts entries by completion time descending.

## Helpers and Components

- `src/lib/cookingHistory.ts` provides rating clamping, id generation, entry factories for recipes and menus, immutable rating updates, date formatting and a shared external store.
- `useCookingHistory()` exposes `entries`, `loaded`, `recordEntry(entry)` and `setRating(entryId, itemId, rating)` with `useSyncExternalStore` and IndexedDB persistence.
- `latestRecipeRatings(entries)` derives the newest positive rating per recipe across recipe and menu entries; `useRecipeRatings()` subscribes to the shared store and returns that map.
- `StarRating` in `src/components/StarRating.tsx` renders five stars with an interactive button mode (`aria-pressed`, German labels, click active star to clear) and a read-only image mode.
- `RecipeCard` reads `useRecipeRatings()` and renders `StarRating` inside a translucent `.recipe-rating-badge` over the preview image only when the recipe has a rating.
- `StarIcon` and `HistoryIcon` live in `src/components/Icons.tsx`.

## Screens and Interactions

- `CookingPage` creates the recipe history entry when the final step is confirmed, stores its id in cooking progress, records legacy finished sessions once via an effect, and renders the rating section on the completion screen.
- `MenuRoleView` computes `menuComplete` from `allDone` and all `servedEntryIds`, records a menu entry once through a ref guard and session id, and renders a menu completion card with one rating per menu dish.
- `HistoryPage` at `/verlauf` lists entries newest first with links, timestamps and editable ratings through `StarRating`.
- `App.tsx` registers the route, `AppShell` adds a header icon link and `HomePage` adds a callout link to the history view.

## Persistence

- History writes go through `putCookingHistoryEntry`; rating changes update the in-memory store and persist the full entry.
- The shared store merges persisted entries with any entries recorded before the initial load completes.

## Styles

- Global styles add star rating controls, recipe preview rating badge, completion rating card, history list and menu completion rating rows with mobile wrapping.

## Verification

- Covered by `tests/cookingHistory.test.ts`, TypeScript checking and the production build.
