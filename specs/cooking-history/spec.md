# Spec: Cooking History

## Purpose

Cooking history records every completed dish and menu on the device and lets the user rate each recipe with zero to five stars at the completion screen and in the history view.

## Goals

- Keep a local chronological record of cooked recipes and completed menus.
- Let the user rate a recipe with 0 to 5 stars right after finishing it.
- Show the history with dates, ratings and links back to recipes and menus.
- Persist the history locally and keep it available offline and across reloads.

## Scope

In scope: local IndexedDB cooking history, automatic entry creation on recipe cooking completion and menu completion, a 0–5 star rating control on the recipe completion screen and on the menu completion card, a history page with editable ratings and entry links, navigation entry points, German labels and responsive styling.

Out of scope: accounts, cross-device sync, sharing ratings with other users, ratings in user-content export/import, social or recommendation features, and editing or deleting individual history entries.

## Functional Requirements

### Recording completions

- Completing the final step of a recipe in cooking mode records a history entry for that recipe once per cooking session.
- A previously finished cooking session reopened after the update receives a history entry once and stores its history reference in the saved cooking progress.
- Starting cooking mode again begins a new session and records a new entry when it finishes.
- A menu session records one menu history entry once for the session when the role's tasks are all done and every menu dish is marked as served.
- Restarting a menu session clears the session history reference so a newly completed run records a new entry.
- History entries store completion time, kind (`recipe` or `menu`), title, recipe or menu reference and ordered recipe items with course titles for menus.

### Rating on completion

- The recipe completion screen shows a rating section with five stars and a German prompt.
- Clicking a star sets the rating to that star count (1 to 5); clicking the active star again resets the rating to 0.
- The rating is saved immediately on the history entry and the completion screen shows the stored star count.
- The menu completion card shows the same five-star rating control for each menu dish so every recipe of the completed menu can be rated.
- The interactive control announces the star count and state in German and exposes a pressed state.

### History view

- The route `/verlauf` lists history entries newest first with date, kind badge `Rezept` or `Menü`, title, completion timestamp and recipe links.
- Recipe entries link to the recipe detail screen; menu entries link to the menu and list each dish with a link to the recipe page.
- Every listed recipe item shows its current rating and allows changing it with the same five-star control.
- An empty history shows a German hint explaining how to complete a recipe or menu.
- Header navigation and the home page offer entry points to the history view.

### Recipe preview ratings

- Recipe cards show a compact five-star badge overlaid on the preview image beside the favorite heart whenever a rating exists for the recipe.
- The badge uses the most recent positive rating for that recipe across history entries, including dishes rated in completed menus, and is hidden when no rating exists.
- Changing or clearing a rating updates the preview badge immediately through the shared history store.

### Persistence

- History entries persist in the IndexedDB `cookingHistory` store with in-memory fallback following the existing database pattern.
- Ratings are clamped to integers from 0 to 5 on load and update.
- History survives reloads, navigation, offline use and app updates.

## Success Criteria

- Finishing a recipe in cooking mode adds the recipe to the history and shows the star rating on the completion screen.
- Rating a recipe with any number of stars from 0 to 5 persists and appears in the history view.
- Completing and serving all dishes of a menu adds the menu with every dish to the history and offers a rating per dish.
- The history page shows newest entries first with reachable recipe and menu links and an informative empty state.
- Type check, tests and production build pass.
