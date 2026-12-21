# User Story: Favorites

## US-1: Mark a recipe as a favorite

As a user, I want to mark a recipe as a favorite with a single click on its heart symbol so that I can find it again later.

Acceptance criteria:
- Every recipe card shows a heart at the top right of the cover image.
- Clicking the heart marks the recipe as a favorite without opening the recipe page; clicking it again removes the favorite.
- The heart appears filled and highlighted while active and outlined while inactive.
- The recipe detail screen offers the same heart toggle next to the recipe title.
- The button label and pressed state are announced in German.

## US-2: See all favorites from the landing page

As a user, I want a `Favoriten` button on the landing page so that I can see all my favorited recipes at once.

Acceptance criteria:
- A `Favoriten` chip with heart icon and count appears next to `Alle Rezepte` in the home page category navigation.
- Pressing it shows only favorited recipes in the grid and hides the daily suggestion and discovery carousel.
- Pressing it again, `Alle Rezepte`, or a category chip leaves the favorites view.
- The favorites view respects active dietary filters and combines with search.
- An empty favorites list shows a German hint explaining how to add favorites.

## US-3: Keep favorites on the device

As a user, I want my favorites stored locally so that they remain available after reloads and offline.

Acceptance criteria:
- Favorites persist in IndexedDB with a localStorage startup cache.
- Favorites survive reloads, navigation, offline use and app updates.
- Removed or hidden recipes do not appear in the favorites list.
