# User Story: Recipe Catalog

## US-1: Search for a recipe

As a home cook, I want to search by dish or ingredient so that I can cook with what I have in mind.

Acceptance criteria:
- Typing part of a title, tag, ingredient or alternative filters the collection immediately.
- Matching ignores case and accents.
- Results appear as cards with image, title, description, time and portions.
- Clearing the search field restores the full collection.

## US-2: Get a seasonal daily suggestion

As a home cook, I want a suggestion that fits the season so that I do not have to decide from scratch.

Acceptance criteria:
- The home screen highlights one suggestion matching the current season.
- The suggestion stays the same when the app is reopened on the same day.
- I can request another suggestion from the seasonal selection.
- All-year recipes remain eligible in every season.

## US-3: Review a recipe before cooking

As a home cook, I want to see images, description and time requirements before starting so that I know what to expect.

Acceptance criteria:
- The detail screen shows the recipe media, title, description, tags, total time, lead time and seasons.
- Recipes with long advance preparation show a lead-time hint.
- I can choose the number of portions and the value is remembered.
- I can enter any stage of the cooking flow from the recipe detail screen.

## US-5: Browse recipes by category

As a home cook, I want to browse recipes by category so that I can quickly find a cuisine or bread recipes.

Acceptance criteria:
- The home screen shows category filters with recipe counts.
- Selecting a category updates the heading, description and recipe grid.
- A dedicated `Brot backen` section lists bread recipes.
- Searching across the whole collection still works from any category.

## US-6: Discover recipes without a fixed long list

As a home cook, I want the home page to suggest varied recipes instead of one long fixed list so that I see something new.

Acceptance criteria:
- The home screen shows a discovery carousel with a random selection and previous/next controls.
- A reshuffle button changes the selection and the order of the browse grid.
- The browse grid shows recipes in finite batches with a load-more button, not infinite scrolling.
- Search results stay in search order.
- The discovery carousel is hidden while searching.

## US-4: Work with German content

As a German-speaking home cook, I want the interface and recipe content in German so that the app reads naturally.

Acceptance criteria:
- Titles, descriptions, tags, season names, labels and buttons are German.
- Durations and amounts use German formatting.

## US-7: Find recipes by appliance or preparation style

As a home cook, I want to filter recipes for my kitchen machine, air fryer or cold kitchen so that I can cook with the equipment and style I have in mind.

Acceptance criteria:
- The home screen offers the search categories `Küchenmaschine (mit Kochfunktion)`, `Heißluft (Heißluftfritteuse)` and `Kalte Küche` with recipe counts.
- Each category shows suitable recipes across cuisines, while those recipes remain in their cuisine category.
- `Kalte Küche` lists dishes without hot equipment or cooking steps.
