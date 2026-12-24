# Decisions: Recipe Catalog

## D-001: One JSON file per recipe with an index

Status: Accepted

Decision: Store each recipe in `public/data/recipes/<file>.json` and list all recipe files in `public/data/recipes/index.json`.

Consequences: Recipes are easy to author and review individually, the editor can emit one file per recipe, and the app can fetch the collection in parallel.

## D-002: Relative media paths in recipe data

Status: Accepted

Decision: Recipe JSON stores media paths relative to the public root; the app resolves them through the Vite base URL.

Consequences: Media references work in development, preview and GitHub Pages without editing recipe files.

## D-003: Client-side search over loaded recipes

Status: Accepted

Decision: Load the recipe collection into memory and filter it in the browser with normalized, token-based matching across title, description, tags, ingredients and alternatives.

Consequences: Search is immediate and works offline; the collection size remains appropriate for client-side filtering.

## D-004: Deterministic seasonal daily suggestion

Status: Accepted

Decision: Compute the current meteorological season, filter recipes by season or all-year, and select an index from a date-based hash. An offset lets the user request another suggestion.

Consequences: Suggestions are seasonal, stable for a given day and work without a server or network calls.

## D-005: Portions as part of recipe state

Status: Accepted

Decision: Store the chosen portion count in per-recipe IndexedDB state and scale ingredient amounts from the recipe's base servings.

Consequences: Portion choice persists across the flow and reloads, and the same scaled amounts are reused in check-in and cooking mode.

## D-006: Recipe detail as flow hub

Status: Accepted

Decision: Present the recipe introduction first and link to the individual flow screens from a numbered action list.

Consequences: Users can follow the full flow in order or jump directly to a screen such as ingredient check-in or cooking mode.

## D-007: German recipe content and labels

Status: Accepted

Decision: All recipe text, tags, season labels, timing labels and screen copy are German.

Consequences: Seed recipes demonstrate the production language and structure for future content.

## D-008: Category tags drive catalog sections

Status: Accepted

Decision: Store the category as the first recipe tag and map known tags to filterable sections on the home screen, with uncategorized recipes grouped under Weitere Rezepte.

Consequences: No schema change is needed, recipes remain searchable and editable, and new sections appear automatically when tagged.

## D-009: Discovery carousel and shuffled finite pagination

Status: Accepted

Decision: Present a randomized discovery carousel and a seeded-shuffle recipe grid loaded in finite batches of twelve with a load-more button and reshuffle action; avoid infinite scrolling.

Consequences: The home page does not dump every recipe in the same order on every visit, users keep control over loading more, and search results remain in relevance order.

## D-010: Cross-cutting appliance and preparation search categories

Status: Accepted

Decision: Add the search categories `Küchenmaschine (mit Kochfunktion)`, `Heißluft (Heißluftfritteuse)` and `Kalte Küche` as additional tags on suitable recipes instead of changing their primary category. Category filtering uses tag membership through `recipeMatchesCategory()`, while `recipeCategory()` keeps returning the cuisine category as the primary category for relation scoring, labels and fallback.

Consequences: Recipes stay in their regional cuisine sections and keep the three-quarter vegetarian balance, while users can browse all kitchen-machine, air-fryer and cold-kitchen recipes from dedicated filter chips; counts include recipes in every matching category. Category tags populate through recipe tags without schema changes.

Decision: Populate `Küchenmaschine` with the six mandatory kitchen-machine recipes and recipes with full kitchen-machine flow variants, `Heißluft` with recipes that require or explicitly offer the air fryer, and `Kalte Küche` with cold salads, dips, cold tapas, Brotzeit dishes and desserts without hot equipment or cooking steps.
