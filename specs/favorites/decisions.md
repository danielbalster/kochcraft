# Decisions: Favorites

## D-001: Favorites as a separate local settings list

Status: Accepted

Decision: Favorites are stored as a list of recipe ids in the existing IndexedDB `settings` store under the key `favorites`, with a localStorage startup cache and an in-memory store shared through `useSyncExternalStore`.

Consequences: No database schema migration is required, favorites resolve across project and user-content recipes, and every screen sees changes immediately. Favorite entries for removed or hidden recipes are ignored at display time.

## D-002: Heart toggle on cards and on the recipe detail screen

Status: Accepted

Decision: Recipe cards render the heart button as an overlay at the top right of the cover image, outside the navigation link, so one click toggles the favorite without opening the recipe. The recipe detail screen places the same toggle next to the title.

Consequences: Cards keep their single navigation target and the heart stays reachable on touch screens. Related recipe cards and discovery cards automatically carry the heart as well.

## D-003: Favorites as a home page filter chip

Status: Accepted

Decision: The home page category navigation contains a `Favoriten` chip with a heart icon and count next to `Alle Rezepte`. The chip toggles a favorites-only view that combines with search and active dietary filters, hides the daily suggestion and discovery carousel, and clears when a category or `Alle Rezepte` is selected.

Consequences: Only one filter chip is added and the catalog browsing model stays unchanged. The chip row stays visible during search so favorites and search can be combined.

## D-004: Favorites stay local

Status: Accepted

Decision: Favorites are device-local and are not included in the user-content JSON export, import or conflict handling.

Consequences: The feature stays small and independent of master-data reconciliation.
