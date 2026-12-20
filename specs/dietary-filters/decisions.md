# Decisions: Dietary Filters

## D-001: Store flat boolean dietary flags on ingredient data

Status: Accepted

Decision: `Ingredient` and `IngredientCatalogItem` carry optional flat boolean fields `vegan`, `vegetarian`, `halal` and `kosher`. Seed catalog entries and all recipe and compiler ingredients store explicit values. Undefined means unverified.

Consequences: Filtering needs no database lookup, recipe JSON stays self-contained and editor merge signatures include the flags automatically.

## D-002: Strict matching with unverified treated as not matching

Status: Accepted

Decision: An active criterion requires the flag to be explicitly `true`. Missing, unverified or false values exclude the ingredient and therefore the recipe. Ingredients without any flags show the German badge `Ungeprüft`.

Consequences: Filters are conservative and predictable. Newly authored ingredients must be flagged before they pass an active filter.

## D-003: Global persisted multi-select filter

Status: Accepted

Decision: The user toggles any combination of Vegan, Vegetarisch, Halal and Kosher in a shared filter bar. The active set persists in the IndexedDB `settings` store under `dietaryFilters` with a localStorage cache for fast startup, and is shared through a small external store hook.

Consequences: Every screen using the hook reacts immediately, including the editor database list, while the selection remains offline-capable.

## D-004: Filter compiler options through compatible selections

Status: Accepted

Decision: Recipe-level badges and catalog matching use the base recipe ingredients. Compiler options and presets are filtered separately; stored selections drop incompatible options and fall back to compatible defaults. Missing required selections surface the existing compiler notice.

Consequences: A vegetarian base recipe remains visible while meat or fish options are disabled under a vegetarian or vegan filter.

## D-005: Conservative classification policy for animal products and religious rules

Status: Accepted

Decision: Plant foods are vegan, vegetarian, halal and kosher. Meat and meat broths are not vegetarian, halal or kosher because meat is not certified halal or kosher. Pork, shellfish and alcohol-containing ingredients are not halal or kosher. Wine-derived vinegars are treated as not kosher. Fish without shells is halal and kosher; processed fish products without certification are marked not kosher. Hard cheeses with typical animal rennet (Parmesan, Pecorino Romano, Bergkäse, Ricotta salata) remain vegetarian to match the recipe diet tags but are not halal or kosher. Soft and generic cheeses remain vegetarian, halal and kosher under common German retail assumptions. Combined `oder` ingredients use the strictest relevant component where animal products are possible.

Consequences: Filtered results are conservative and clearly explainable. Individual ingredient classifications can be refined through the editor or database import.

## D-006: Equipment hygiene notes and general hygiene rules

Status: Accepted

Decision: Every equipment catalog item carries a German `hygiene` note covering cleaning, cross-contamination and care. The equipment catalog also carries a top-level `hygieneRules` list of general kitchen hygiene best practices. Both are editable in the editor database, part of the seed database and shown on the equipment selection screen.

Consequences: Hygiene guidance is available where tools are chosen, stays data-driven, and ships through the existing seed merge.


## D-007: Dietary filter on/off switch in local settings

Status: Accepted

Decision: The dietary filter controls move from the home and check-in pages into the shared local settings overlay. An `Ernährungsfilter` checkbox switches the whole feature on or off, persisted separately from the criteria. When off, `useDietaryFilters()` exposes no active flags, `DietBadges` renders nothing, and all filtering paths behave as if no criteria were selected.

Consequences: Users who do not need dietary filtering see a clean interface without dietary pills or hidden results. Existing stored criteria remain saved while the switch is off and return when it is switched on again.
