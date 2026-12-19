# Technical Design: Prep Requirements

## Architecture / Data

### Types (`src/lib/types.ts`)

- `EquipmentItem` gains `heatUpMinutes?: number` as the catalog default.
- `RecipeEquipment` gains `heatUpMinutes?: number` as the per-recipe override; `0` disables heat-up.
- New interface `IngredientPrepRequirement { label: string; description?: string; durationMinutes?: number }`.
- `Ingredient` gains `prepRequirement?: IngredientPrepRequirement`.

### Helpers (`src/lib/prepRequirements.ts`)

- `effectiveHeatUpMinutes(entry, catalogItem)`: returns the recipe override when defined, otherwise the catalog default, otherwise none.
- `ingredientPrepTasks(recipe)`: maps ingredients with `prepRequirement` to preparation tasks with id `ingredient-prep:<ingredientId>`, title `<Zutat>: <Label>`, description, duration and `ingredientIds`.
- `heatUpTasks(recipe, catalog, selectedEquipmentIds)`: maps selected recipe equipment with an effective heat-up time to tasks with id `heatup:<equipmentId>`, title `<Gerät> vorheizen`, duration and `equipmentIds`. An explicit preparation task with a preheat title and the equipment id suppresses the generated duplicate.
- `advanceTasks(recipe, catalog, selectedEquipmentIds)`: returns generated tasks in order heat-up, then ingredient requirements.
- `preparationChecklist(recipe, catalog, selectedEquipmentIds)`: merges generated tasks with explicit `recipe.preparation` in the order heat-up tasks, explicit tasks, ingredient requirement tasks.
- `effectiveLeadTimeMinutes(recipe, catalog?, selectedEquipmentIds?)`: maximum of manual `leadTimeMinutes`, generated task durations and explicit preparation durations of `PREPARATION_HOUSEWORK_THRESHOLD_MINUTES` (60) or more.
- `leadTimeTasks(recipe, catalog?, selectedEquipmentIds?)`: advance-relevant tasks for lead-time hints.
- `flowPhasesWithLead(recipe, advance, leadMinutes)`: builds the flow phases with advance bars in the lead segment and recipe phases shifted by the lead time.

Helpers stay pure. `catalog` is optional and falls back to no catalog defaults; `selectedEquipmentIds` falls back to mandatory equipment ids.

### Integration points

- `useFlowRecipe` keeps returning the resolved recipe; pages compose the checklist and effective lead time with the catalog and `getSelectedEquipment(recipe, state.equipment)` so optional installed appliances are respected.
- `foodCompiler.ts` and `subRecipes.ts` compute their returned `leadTimeMinutes` with `effectiveLeadTimeMinutes` over the merged recipe data so compiled and expanded sub-recipe recipes carry the derived lead time.
- `compilerSummary` and the recipe detail meta use the derived lead time where recipe data already contains the ingredients and equipment; pages add catalog defaults.

## Helpers and Components

- The time plan page builds the combined phase list through `flowPhasesWithLead`: advance tasks become phases ending at the lead boundary (`startMinute = max(0, lead - duration)`), recipe phases shift by the effective lead time, and the axis total becomes lead plus active time.
- Phase naming for advance tasks uses the generated task titles; duplicate ids are avoided with a `lead:` prefix.
- `RecipePage` extends the "Vorlauf einplanen" hint to list generated advance tasks alongside long preparation tasks and adds a preparation requirements section for ingredient states and heat-up hints.
- `IngredientCheckinPage` renders the requirement label as a soft pill on the ingredient row, with the duration when defined.
- `PreparationPage` renders `preparationChecklist(...)` instead of `recipe.preparation`; progress counts and `preparationDone` use the merged list ids.
- `TimePlanPage` renders the effective lead time, the lead-time task hint over the merged advance tasks and the shifted flow graph.

## Screens and Interactions

- Recipe detail: meta shows the effective lead time; the "Vorlauf einplanen" box lists advance tasks with durations.
- Ingredient check-in: requirement badge next to the ingredient name; no new interaction.
- Time plan: summary cards use the effective lead time and start-before-serving; flow graph adds the lead segment.
- Equipment screen: optional appliances with heat-up defaults show the heat-up hint when selected (through the task/lead-time effect; no validation change).
- Preparation screen: generated task cards are checkable and persisted like explicit tasks.
- Editor recipe form: ingredient row fields for requirement label, description and duration; equipment row field for heat-up override.
- Editor database form: equipment fields include the catalog heat-up default.

## Persistence

- No new IndexedDB store or schema change. Generated task completion uses the existing `RecipeState.preparationDone` map keyed by generated task ids.
- The editor database stores `heatUpMinutes` on `StoredEquipmentItem`; export, import, merge and branch handle it through the existing serialization.
- Recipe drafts and JSON import/export preserve `prepRequirement` and recipe equipment `heatUpMinutes` through `normalizeImportedRecipe` and structured cloning.

## Validation and Seed Data

- `recipeValidation.ts` checks: requirement label non-empty when the object exists, requirement duration non-negative, recipe equipment heat-up override non-negative, compiler option ingredients/equipment for the same rules.
- `public/data/equipment.json` gets catalog heat-up defaults for appliances that preheat: oven, plancha, air fryer, sous-vide circulator and deep fryer.
- Recipe content adds `prepRequirement` to ingredients whose recipes already expect room temperature, draining or rinsing, for example butter-based baking recipes, chickpeas and salad draining, and rice rinsing, without duplicating explicit preparation tasks.
