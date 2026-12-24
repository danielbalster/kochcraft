# Spec: Recipe Catalog

## Purpose

The recipe catalog provides the recipe database, search and seasonal discovery that start every cooking flow.

## Goals

- Help the user choose a recipe through free-text search or a seasonal daily suggestion.
- Show a clear recipe introduction with images, description, timing and portion selection before the flow begins.
- Let users browse recipes by cuisine category, including a dedicated bread baking section.
- Keep recipe data and media static so the app needs no backend.
- Offer a varied home page with a randomized discovery carousel and shuffled, paginated browsing instead of listing all recipes in one fixed order.

## Scope

In scope: static recipe files and media, recipe loading, search, category browsing, daily suggestion by season, recipe cards, and the recipe detail screen.

Out of scope: user-generated recipes (covered by Recipe Editor), ratings, accounts, and remote recipe feeds.

## Functional Requirements

### Recipe data

- Recipes are stored as individual JSON files listed in a recipe index.
- Recipe media is stored under the public media directory and referenced by relative path.
- A recipe defines identity, title, description, images, optional videos, base servings, seasons, tags, total time, lead time, buffer, ingredients, equipment, phases, preparation tasks and cooking steps.
- Seasons are spring, summer, autumn, winter, or all-year.

### Search

- The home screen offers a search field for recipe names, descriptions, tags, ingredients and ingredient alternatives.
- Search ignores letter case and accents and matches all query terms.
- Results update as the user types and appear as recipe cards.
- An empty query shows the shuffled, paginated collection and the discovery carousel.

### Categories

- Recipes carry a cuisine or content category tag, including a `Blitzschnell` section for quick microwave recipes and a `Brot backen` section.
- Cross-cutting search categories `Küchenmaschine (mit Kochfunktion)`, `Heißluft (Heißluftfritteuse)` and `Kalte Küche` group suitable recipes across cuisines without moving them out of their cuisine category.
- The home screen offers category filters with recipe counts and a short category description.
- Selecting a category filters the recipe grid to that section; a recipe appears in every category it is tagged for, while its primary category stays its cuisine; searching covers the whole collection.

### Dietary filters

- A persisted global multi-select filter for Vegan, Vegetarisch, Halal and Kosher filters the catalog strictly: an entry must explicitly confirm every active criterion.
- The filter applies to search results, category counts, category browsing, the daily suggestion and the discovery carousel.
- Recipe cards and the recipe detail screen show dietary badges and the detail screen notes when a recipe does not match active criteria.
- Related recipe cards are drawn from the catalog regardless of active dietary filters.

### Daily suggestion

- The home screen presents one daily suggestion chosen from recipes suitable for the current season.
- The current season is derived from the date using meteorological seasons.
- All-year recipes are eligible in every season.
- Selection is deterministic for the current date, so reloading the app shows the same suggestion.
- A button offers another suggestion from the eligible set.

### Home discovery and browsing

- The home screen shows a discovery carousel with a random selection of recipes, with previous/next controls and a reshuffle action.
- The recipe grid shows the selected category or search results in batches with a finite "load more" action instead of infinite scrolling.
- Unfiltered and category browsing use a seeded shuffle so the default order changes on reload and on reshuffle.
- Search results keep their token-search order so relevant matches stay together.
- The discovery carousel is hidden while a search is active.

### Recipe cards

- A card shows cover image, tags, title, description, total time and base portions.
- Cards link to the recipe detail screen.

### Recipe detail

- The detail screen shows description, images, optional video playback, tags, total time, lead time and season label.
- The user chooses the number of portions with a stepper; the selected value persists per recipe.
- A lead-time hint surfaces preparation tasks that require long advance work.
- The detail screen links into the cooking flow: ingredient check-in, time plan, equipment selection, preparation and cooking mode.
- The detail screen shows an `Ähnliche Rezepte` section with related recipe cards, preferring curated related recipe ids and falling back to deterministic suggestions based on category, tags and ingredients.

## Success Criteria

- Searching for a recipe or ingredient finds matching recipes and shows live results.
- The home page shows a random discovery carousel and shuffled, paginated recipe browsing with a reshuffle action.
- Category filters show the expected recipes and counts, including the bread baking section.
- The daily suggestion matches the current season and stays stable during a day.
- Requesting another suggestion cycles through other seasonal recipes.
- Opening a recipe shows its description and images, and portion changes persist.
- Every recipe card and flow link opens the expected screen.
- Recipe JSON and media load from the project base path in development, preview and production.
