# Spec: Dietary Filters

## Purpose

Dietary filters let users flag ingredients as vegan, vegetarian, halal and kosher and apply a persisted global selection of those criteria to recipe and ingredient browsing.

## Goals

- Give every catalog ingredient and every recipe or compiler ingredient explicit vegan, vegetarian, halal and kosher flags.
- Persist a global multi-select dietary filter so the user does not have to reapply it on every screen.
- Allow switching the dietary filter off completely so that neither tags nor filtering apply anywhere.
- Apply the filter consistently to recipe browsing, recipe cards, compiler options, ingredient check-in and the editor ingredient database.
- Show the dietary compatibility of recipes and ingredients through badges and German labels.
- Keep filtering strict: only confirmed matches pass an active criterion.

## Scope

In scope: dietary flags on ingredient data, persisted global filter state, an on/off switch, strict filtering of recipes and ingredients, badges, compiler option filtering, editor database filtering and editing, and machine interface support. The filter controls live in the local settings overlay.

Out of scope: certification, legal dietary guarantees, personal health advice, automatic rewriting of recipe tags, per-recipe filter overrides and filtering of cooking steps or preparation tasks.

## Functional Requirements

### Ingredient flags

- Every ingredient carries boolean `vegan`, `vegetarian`, `halal` and `kosher` flags.
- The ingredient reference database and every recipe ingredient, including compiler option ingredients, provide all four flags.
- Vegan implies vegetarian.
- Editing an ingredient in the Recipe Editor or reference database can set each flag to yes, no or unverified.
- Selecting a database ingredient or sub-recipe in the Recipe Editor fills its dietary flags.

### Global persisted filter

- The user can toggle any combination of Vegan, Vegetarisch, Halal and Kosher in the local settings overlay.
- An `Ernährungsfilter` checkbox switches the filter on or off; it is on by default.
- When switched off, no dietary tags are displayed anywhere and no results are filtered.
- The enabled state and the active criteria persist in IndexedDB settings and restore on reload and offline use.
- Active criteria combine with AND logic: an entry must confirm every active criterion.

### Strict matching

- An ingredient matches when each active criterion is explicitly true; false or unverified excludes it.
- A recipe matches when all of its base ingredients match every active criterion.
- Recipes authored without dietary flags remain unverified and are excluded while a filter is active.
- The filter bar explains that only confirmed entries are shown.

### Recipe filtering and badges

- The home screen applies the filter to search results, category counts, category browsing, daily suggestions and the discovery carousel.
- Recipe cards and the recipe detail screen show positive dietary badges while the filter is enabled; vegan replaces the vegetarian badge.
- No dietary badges or filter hints are shown while the filter is switched off.
- The recipe detail screen notes when the open recipe does not fulfill the active criteria and offers a reset.
- Empty filtered results show a German hint to adjust or reset the filter.

### Compiler filtering

- Compiler options with incompatible ingredients are disabled and marked in the configurator.
- Presets that select incompatible options are disabled.
- Stored selections drop incompatible options; if a required slot loses its selection, the configurator asks for a compatible choice.
- Compiled recipes reflect only compatible selected options.

### Ingredient check-in filtering

- The check-in page shows only ingredients that match the active filter while enabled and tells how many ingredients are hidden.
- Progress counts, missing mandatory counts and optional counts refer to the visible ingredients.
- Ingredient rows show dietary badges and mark ingredients without flags as `Ungeprüft`.
- Sub-recipe panels hide references whose ingredient is filtered out.

### Editor and machine interface

- The editor ingredient database list filters ingredients strictly by the active global filter.
- Editor ingredient forms edit the four flags with the options unverified, yes and no.
- `window.kochcraft.recipes.list()` accepts a `dietary` array filter.
- `window.kochcraft.database.list('ingredients', { dietary })` filters ingredients strictly.
- `window.kochcraft.filters.get()`, `set(flags)` and `clear()` read and update the persisted global filter.

## Success Criteria

- Every ingredient in the catalog and in recipes has all four flags.
- Toggling a dietary criterion filters the home catalog, search, daily suggestion, discovery, ingredient check-in and editor ingredient list immediately.
- Switching the filter off hides all dietary tags and stops all filtering everywhere.
- The enabled state and selection survive reload and work offline.
- An ingredient or recipe with a missing or false flag is excluded while that criterion is active.
- Compiler options, presets and selections never keep an incompatible option under an active filter.
- Badges on recipe cards, recipe detail and check-in rows match the stored flags.
