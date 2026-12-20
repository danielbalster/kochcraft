# User Story: Dietary Filters

## US-1: Persisted global dietary filter

As a home cook with dietary preferences, I want to enable vegan, vegetarian, halal and kosher criteria globally so that recipes and ingredients are filtered consistently across the app.

Acceptance criteria:
- The global settings overlay, opened from the header button next to the editor, offers toggle chips for Vegan, Vegetarisch, Halal and Kosher.
- An `Ernährungsfilter` checkbox switches the filter on or off; it is on by default.
- While switched off, no dietary tags are shown anywhere and no results are filtered.
- Multiple criteria can be active at once and combine with AND logic.
- The enabled state and selection persist after reload and offline and reset with one action.
- Search, category counts, category browsing, daily suggestion and discovery all respect the active filter.

## US-2: Ingredient flags and badges

As a home cook, I want to see which dietary criteria an ingredient or recipe satisfies so that I can judge compatibility at a glance.

Acceptance criteria:
- Recipe cards and the recipe detail screen show dietary badges derived from the ingredients while the filter is enabled.
- Ingredient check-in rows show dietary badges and mark unverified ingredients.
- The recipe detail screen notes when the recipe does not fulfill active criteria.
- Filtered check-in lists state how many ingredients are hidden and compute progress on visible rows.

## US-3: Strict filtering and compiler compatibility

As a home cook, I want unverified or incompatible items excluded while a filter is active so that filtered results are trustworthy.

Acceptance criteria:
- Ingredients with a missing or false flag do not match an active criterion.
- Incompatible compiler options and presets are disabled and incompatible stored selections are dropped.
- Required slots without a compatible choice show the existing compiler completeness notice.

## US-4: Editable flags and kitchen hygiene guidance

As a recipe author, I want to maintain dietary flags and tool hygiene notes in the editor so that data stays complete; as a cook, I want hygiene best practices visible when choosing tools.

Acceptance criteria:
- Editor ingredient forms and database manager edit vegan, vegetarian, halal and kosher with unverified, yes and no.
- Selecting a catalog ingredient or sub-recipe copies its flags into the recipe ingredient.
- Database manager filters ingredient entries by active dietary filters.
- The equipment selection screen shows general hygiene rules and a hygiene note for every relevant tool.
- The machine interface supports `filters.get/set/clear` and `dietary` filters for recipes and database ingredients.
