# Technical Design: Preparation Mode

## Data

Preparation task:

```ts
{
  id: string;
  title: string;
  description?: string;
  durationMinutes?: number;
  ingredientIds?: string[];
  equipmentIds?: string[];
}
```

Persisted state in `recipeState[recipeId].preparationDone`:

```ts
Record<string, boolean>
```

## Helpers and Data Access

- `formatMinutes()` renders duration hints in German, including hour-scale labels for overnight tasks.
- `getIngredient(recipe, id)` resolves ingredient names.
- `equipmentName(catalog, id)` resolves equipment names.
- `useRecipeState` loads and stores completion state.

## Screen

`PreparationPage` at `/rezept/:id/vorbereitung`:

- Waits for recipe collection, recipe state and equipment catalog.
- Computes completed count and progress percentage.
- Renders each task as a card with a checkbox, task index, title, duration pill, description and context tags.
- Toggles task completion with a functional state update.
- Links back to equipment and forward to cooking mode.
- On forward navigation, calls `primeAudio()` and requests notification permission.

## Visual States

- Completed cards use a subtle primary-tinted background and border.
- Completed task titles are muted.
- Context tags distinguish ingredients from equipment through filled and outlined tag styles.
