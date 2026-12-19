# Spec: Ingredient Check-in

## Purpose

Ingredient check-in turns the recipe ingredient list into a practical collection and shopping checklist before cooking begins.

## Goals

- Show ingredient amounts scaled to the chosen portions.
- Distinguish mandatory ingredients from optional ones.
- Offer alternatives directly in the checklist.
- Let the user tick what is available and see what is still missing.

## Scope

In scope: scaled ingredient checklist, mandatory/optional tags, alternative selection, availability ticks, progress summary and persistence per recipe.

Out of scope: automatic shopping-cart ordering, store integration, and automatic stock deduction.

## Functional Requirements

### Portion scaling

- Ingredient amounts are scaled from the recipe's base servings to the selected portion count.
- Ingredients without an amount show their unit or a German "as needed" label.
- Scaled amounts use German number formatting.

### Tags

- Mandatory ingredients are marked with a German mandatory badge.
- Optional ingredients are marked with a German optional badge.
- Tags are visible on every ingredient row.

### Alternatives

- Ingredients may list German alternatives such as smoked tofu for smoked bacon or a different oil.
- Alternatives appear as selectable chips under the ingredient.
- Selecting an alternative replaces the displayed ingredient name, marks the ingredient as available and shows an alternative badge.
- Selecting the active alternative again clears the selection.
- Ticking the main ingredient manually clears any active alternative.

### Availability checklist

- Each ingredient row has a checkbox that toggles availability.
- A checked row shows a filled checkbox and a highlighted background.
- A summary shows how many ingredients are available out of the total and how many mandatory ingredients are still missing.
- A progress bar reflects the checked share.

### Dietary filtering and badges

- The check-in screen shows the global persisted dietary filter bar and lists only ingredients that match all active criteria.
- A German hint states how many ingredients are hidden by active filters; progress and missing counts refer to visible ingredients.
- Ingredient rows show dietary badges and mark ingredients without flags as `Ungeprüft`.
- Sub-recipe references whose ingredient is filtered out are hidden as well.

### Persistence

- Ingredients checked and alternative choices persist per recipe in IndexedDB.
- Returning to the screen or reopening the recipe restores the check-in state.

### Navigation

- The screen links back to the recipe and forward to the time plan.

## Success Criteria

- Changing the portion count on the recipe screen changes the displayed amounts on the check-in screen.
- Mandatory and optional ingredients are clearly distinguishable.
- Selecting an alternative checks the ingredient, displays the alternative name and persists after reload.
- The progress summary and missing-mandatory count update immediately.
- The screen works offline and in both themes.
