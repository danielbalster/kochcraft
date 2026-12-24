# Technical Design: Recipe Catalog

## Data Files

- `public/data/recipes/index.json` — `{ "recipes": ["file.json", ...] }`
- `public/data/recipes/<file>.json` — one recipe object
- `public/media/recipes/` — recipe images and media referenced from recipe JSON

## Recipe Schema

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | Stable recipe identifier used in routes and state keys |
| `title` | string | German recipe title |
| `description` | string | German introduction |
| `images` | string[] | Relative media paths |
| `videos` | string[]? | Optional relative video paths |
| `servings` | number | Base portions for ingredient amounts |
| `seasons` | SeasonTag[] | `spring`, `summer`, `autumn`, `winter`, `all` |
| `tags` | string[] | German category labels |
| `totalMinutes` | number | Active cooking flow duration |
| `leadTimeMinutes` | number | Required advance time before cooking starts |
| `bufferMinutes` | number | Timing buffer |
| `ingredients` | Ingredient[] | Ingredient definitions |
| `equipment` | RecipeEquipment[] | Required and optional equipment ids |
| `phases` | Phase[] | Timeline entries for the flow graph |
| `preparation` | PreparationTask[] | Non-time-critical tasks with optional explicit subtasks and processing references |
| `steps` | CookingStep[] | Ordered cooking instructions |
| `compiler` | CompilerConfig? | Optional Food Compiler slots, presets and guidance; see the food compiler technical design |

Ingredient fields: `id`, `name`, optional `amount`, optional `unit`, `mandatory`, optional `alternatives`, optional `note` and the boolean dietary flags `vegan`, `vegetarian`, `halal` and `kosher`.

Preparation task fields: `id`, `title`, optional `description`, optional `durationMinutes`, optional `ingredientIds`, optional `equipmentIds` and optional `subtasks` with `id`, `title`, optional `description`, optional `durationMinutes`, optional `processings`, optional `ingredientIds` and optional `equipmentIds`.

Cooking step fields: `id`, `phaseId`, `title`, `instruction`, optional `durationMinutes`, optional `concurrent`, optional `backgroundTimer`, optional `equipmentIds`, optional `equipmentState`, optional `ingredients`, optional `variants`, optional `alertText`, optional `nextHint`.

## Loading

`src/lib/recipes.ts` loads the index once, fetches all recipe files in parallel and caches the resulting promise. `loadEquipment()` does the same for the equipment catalog. `assetUrl()` prefixes relative paths with `import.meta.env.BASE_URL`.

## Categories

- `recipeCategories` in `src/lib/recipes.ts` defines category ids, German labels, tags and descriptions.
- `recipeCategory(recipe)` maps a recipe to its primary category via tags in category order and falls back to `Weitere Rezepte`.
- `recipeMatchesCategory(recipe, categoryId)` returns whether a recipe belongs to a category by its tag and drives cross-cutting categories such as `Küchenmaschine`, `Heißluft` and `Kalte Küche`; `base-recipes` keeps the dedicated base-recipe rule.
- `HomePage` computes per-category counts with `recipeMatchesCategory()`, renders filter chips and filters the grid when a category is selected; search remains global, and the Recipe Editor picker and `window.kochcraft.recipes.list` use the same matching.

## Search

`normalizeText()` lowercases text, decomposes accents and strips combining marks. `searchRecipes()` splits the query into tokens and keeps recipes whose combined searchable text contains every token.

## Dietary Filtering

- `src/lib/dietary.ts` derives recipe flags from all recipe ingredients and applies strict matching; missing or false flags exclude an entry while a criterion is active.
- `HomePage` reads the persisted global filter through `useDietaryFilters()`, computes `filteredRecipes` first and derives search, category counts, category results, daily suggestion and discovery from it.
- `RecipeCard` and `RecipePage` render derived dietary badges through `DietBadges`; `RecipePage` shows an info box with a reset action when the recipe does not match the active criteria.

## Seasonal Suggestion

- `currentSeason()` maps months to meteorological seasons.
- `dailySuggestionRecipes()` filters recipes where `seasons` includes `all` or the current season.
- `pickDailySuggestion()` combines a date key hash with an offset and indexes into the eligible list.
- `HomePage` holds the offset state and increments it when the user requests another suggestion.

## Discovery and Pagination

- `seededShuffle(items, seed)` in `src/lib/recipes.ts` performs a deterministic Fisher-Yates shuffle with a seeded PRNG.
- `HomePage` keeps a random numeric `seed` per visit; `seededShuffle` drives the discovery carousel (first ten recipes excluding the daily suggestion) and unfiltered/category browsing.
- Search results bypass the shuffle and keep `searchRecipes()` order.
- The grid shows `PAGE_SIZE` (twelve) recipes with a "Weitere Rezepte anzeigen" button; the count resets when query, category or seed changes. No infinite scrolling is used.
- The discovery carousel uses horizontal scroll-snap slides with previous/next scroll buttons and a "Neu mischen" button; it is hidden while searching.

## Pages and Components

- `HomePage` — hero, search field, category filters, daily suggestion card, discovery carousel, shuffled paginated results grid, load-more button and loading/error notes.
- `RecipeCard` — image, tags, title, description and metadata.
- `RecipePage` — back link, media gallery, description, metadata, lead-time hint, portion stepper and numbered flow links.
- `formatMinutes()` renders German duration labels; `ingredientAmountLabel()` renders scaled amounts for check-in and cooking.
