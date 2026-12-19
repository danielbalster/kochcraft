# Technical Design: Ingredient Check-in

## Data

Ingredient definition from recipe JSON:

- `id`, `name`
- optional `amount`, `unit`
- `mandatory`
- optional `alternatives` (German names)
- optional `note`

Persisted state in `recipeState[recipeId].ingredients`:

```ts
Record<string, { checked: boolean; alternative?: string }>
```

## Helpers

- `scaleAmount(ingredient, baseServings, portions)` multiplies the base amount by the portion ratio.
- `formatAmount()` formats values with German decimal separators and precision suitable for kitchen amounts.
- `ingredientAmountLabel()` produces the combined amount and unit label, returning `nach Bedarf` when no amount or unit is defined.

## Screen

`IngredientCheckinPage` at `/rezept/:id/zutaten`:

- Loads the recipe collection and per-recipe state.
- Reads the selected portions from state, falling back to the recipe's base servings.
- Renders a summary card with progress bar, available count, missing mandatory count and optional count.
- Renders one row per ingredient with a custom checkbox, scaled amount, note, mandatory/optional badge and alternative chips.
- Updates state through `useRecipeState` with functional updaters so rapid toggles remain consistent.

## Interaction Rules

- Toggle main checkbox: checked state flips; any active alternative is cleared.
- Select alternative: if already active, the row becomes unchecked; otherwise the row becomes checked and stores the alternative name.
- Visual state is derived from `entry.checked || entry.alternative`.
