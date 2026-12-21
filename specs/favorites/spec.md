# Spec: Favorites

## Purpose

Favorites let the user mark recipes they like and quickly reach them again from the landing page, stored only on the current device.

## Goals

- Let the user mark and unmark any recipe as a favorite with one click.
- Show the favorite state on recipe cards and on the recipe detail screen.
- Offer a `Favoriten` button on the landing page that shows all favorited recipes.
- Persist favorites locally and keep them available offline and across reloads.

## Scope

In scope: an IndexedDB-persisted local favorites list of recipe ids, a heart toggle on recipe cards and on the recipe detail page, a `Favoriten` filter chip with count on the home page, combination with search and dietary filters, German labels and responsive styling.

Out of scope: accounts, cross-device sync, favorites in user-content export/import or menus, ranking or recommendation features, and favorite markers on catalog ingredient or equipment pages.

## Functional Requirements

### Marking favorites

- Every recipe card shows a heart symbol at the top right of the image.
- Pressing the heart toggles the favorite state immediately without navigating to the recipe page.
- Pressing the heart again removes the favorite.
- The favorite state is visually distinct: an outlined heart when inactive and a filled, highlighted heart when active.
- The recipe detail screen shows a heart toggle next to the recipe title with the same behavior.
- The toggle announces its state to assistive technology (`aria-pressed`) and carries German labels (`Zu Favoriten hinzufügen`, `Aus Favoriten entfernen`).

### Landing page favorites view

- The home page category navigation shows a `Favoriten` chip with the current favorite count next to `Alle Rezepte`.
- Pressing `Favoriten` shows only favorited recipes in the recipe grid; pressing it again or pressing `Alle Rezepte` or a category chip leaves the favorites view.
- While the favorites view is active, the daily suggestion and discovery carousel are hidden and the recipe grid heading reads `Favoriten`.
- The favorites view respects active dietary filters and combines with the search field, so searching filters the favorites list.
- Removing the last favorite while the favorites view is open shows an informative empty state in German.
- Favorite ids that no longer resolve to an available recipe are ignored.

### Persistence

- Favorites are stored as a list of recipe ids in the IndexedDB `settings` store under the key `favorites` with a localStorage startup cache.
- Favorites survive reloads, navigation, offline use and app updates.
- Favorites are local device data and are not part of the user-content export or `Meine Änderungen`.

## Success Criteria

- A single click on the heart marks or unmarks a recipe on any recipe card and on the recipe page.
- The `Favoriten` chip on the landing page shows the count and lists exactly the favorited recipes.
- Favorites, search and dietary filters combine correctly on the home page.
- Favorites persist after reloading the app and remain available offline.
