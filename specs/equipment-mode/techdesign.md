# Technical Design: Equipment Mode

## Data

Equipment catalog (`public/data/equipment.json`):

```json
{
  "equipment": [
    {
      "id": "messer",
      "name": "Küchenmesser",
      "category": "Vorbereitung",
      "hygiene": "German cleaning and cross-contamination guidance"
    }
  ],
  "hygieneRules": ["German kitchen hygiene best practices"]
}
```

Recipe equipment requirement:

```ts
{ "id": string, "mandatory": boolean }
```

Step variant:

```ts
Record<string, { instruction: string; durationMinutes?: number; equipmentState?: string }>
```

## Helpers

- `loadEquipmentCatalog()` loads and caches the full catalog including `hygieneRules`; `loadEquipment()` returns the equipment list from it.
- `useEquipmentCatalog()` exposes the catalog to the equipment screen.
- `equipmentName(catalog, id)` resolves a German display name with the id as fallback.
- `getMandatoryEquipmentIds(recipe)` collects mandatory equipment ids.
- `getSelectedEquipment(recipe, stored)` returns the stored selection merged with mandatory ids, or mandatory ids when nothing is stored.
- `resolveStep(step, selectedEquipmentIds)` finds the first matching variant key, applies its overrides and returns the resolved step with `variantEquipmentId`.
- `recipeHasVariants(recipe)` and `variantEquipmentIds(recipe)` drive hints on the selection screen.
- `recipeEquipmentIds(recipe)` collects the declared recipe equipment, variant ids and equipment ids referenced by steps and preparation tasks; the selection screen filters the catalog to this set.

## Screen

`EquipmentPage` at `/rezept/:id/geraete`:

- Loads recipe collection, equipment catalog and recipe state.
- Filters the catalog to `recipeEquipmentIds(recipe)` and groups the remaining items by category while preserving catalog order.
- Renders general hygiene rules in a dedicated section and each item as a checkbox row with mandatory badge, variant hint badge and collapsible hygiene note.
- Mandatory checkboxes are checked and disabled.
- Toggling an optional item updates the stored selection through `useRecipeState`.
- Displays a variant info box naming the appliances that adjust the steps.
- Links back to the time plan and forward to preparation.

## Variant Resolution in Cooking Mode

Cooking mode builds resolved steps from the selected equipment once per selection change. The resolved instruction, duration and equipment state replace the base step fields; the original step id and phase remain unchanged.
