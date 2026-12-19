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
      "hygiene": "German cleaning and cross-contamination guidance",
      "replacesIds": ["optional equipment ids this tool supersedes"]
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
Record<string, {
  instruction: string;
  durationMinutes?: number;
  equipmentState?: string;
  equipmentIds?: string[];
  tests?: StepTest[];
}>
```

Recipe flow variant (`recipe.flowVariants`):

```ts
Record<string, {
  name?: string;
  description?: string;
  replacesEquipmentIds?: string[];
  removeStepIds?: string[];
  steps?: Array<CookingStep & { replacesStepIds?: string[] }>;
  phases?: Phase[];
  totalMinutes?: number;
}>
```

`replacesIds` in the catalog covers plancha/teppan replacing pan, air fryer replacing oven and deep fryer, and kitchen machine with cooking function replacing stand mixer, immersion blender, pot and stove. `replacesEquipmentIds` on a flow variant covers recipe-specific supersessions such as the air fryer superseding the baking tray on Ofengemüse or the pan and stove on Kartoffelpuffer.

## Helpers

- `loadEquipmentCatalog()` loads and caches the full catalog including `hygieneRules`; `loadEquipment()` returns the equipment list from it.
- `useEquipmentCatalog()` exposes the catalog to the equipment screen.
- `equipmentName(catalog, id)` resolves a German display name with the id as fallback.
- `getMandatoryEquipmentIds(recipe)` collects mandatory equipment ids.
- `equipmentReplacements(catalog, selected)` maps each replaced tool id to the selected tool that replaces it using catalog relations.
- `recipeEquipmentReplacements(recipe, catalog, selected)` extends that map with `replacesEquipmentIds` from active flow variants.
- `getSelectedEquipment(recipe, stored, catalog)` merges mandatory ids, applies stored selection and removes tools replaced by another selected tool.
- `activeFlowVariant(recipe, selected)` returns the first matching flow variant key.
- `resolveRecipePhases(recipe, selected)` returns flow variant phases or base phases.
- `resolveRecipeSteps(recipe, selected, catalog)` builds the flow steps for the selected equipment, applies step variants and maps replaced equipment ids inside variant steps to the replacing tool.
- `resolveRecipeTotalMinutes(recipe, selected)` returns the flow variant total time when present.
- `resolveStep(step, selected, catalog)` finds the first matching step variant key, applies its overrides and substitutes replaced equipment ids.
- `resolveRecipeTotalMinutes(recipe, selected)` returns a flow variant total time when present and falls back to the recipe total.
- `recipeHasVariants(recipe)`, `variantEquipmentIds(recipe)` and `recipeEquipmentIds(recipe)` drive hints and filtering on the selection screen and include flow variants.
- `stepStartOffsets`, `effectiveLeadTimeMinutes`, `preparationChecklist` and `flowPhasesWithLead` accept the selected equipment and resolve the same flow.

## Screen

`EquipmentPage` at `/rezept/:id/geraete`:

- Loads recipe collection, equipment catalog and recipe state.
- Filters the catalog to `recipeEquipmentIds(recipe)` and groups the remaining items by category while preserving catalog order.
- Renders general hygiene rules in a dedicated section and each item as a checkbox row with mandatory badge, variant hint badge, replacement hint or superseded state and collapsible hygiene note.
- Mandatory checkboxes are checked and disabled unless superseded by a selected alternative.
- Toggling an optional item updates the stored selection through `useRecipeState`.
- Displays a variant info box naming the appliances that adjust the flow or steps.
- Links back to the time plan and forward to preparation.

## Variant Resolution

Cooking mode and the planning views build resolved steps and phases from the selected equipment. Flow variants are applied first, then step variants, then equipment id replacement. Resolved instructions, durations, equipment state, equipment list and tests replace the base step fields; original step ids and phases stay unchanged unless a flow variant replaces or removes a step. Flow variant steps appear in the flow at their replaced position with their own step id and phase.
