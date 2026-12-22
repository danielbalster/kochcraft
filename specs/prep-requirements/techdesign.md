# Technical Design: Prep Requirements

## Architecture / Data

### Types (`src/lib/types.ts`)

- `EquipmentItem` gains `heatUpMinutes?: number` as the catalog default.
- `RecipeEquipment` gains `heatUpMinutes?: number` as the per-recipe override; `0` disables heat-up, and `beforeStepId?: string` as the target action.
- New interface `IngredientPrepRequirement { label: string; description?: string; durationMinutes?: number; beforeStepId?: string; activity?: TaskActivity }`.
- `Ingredient` gains `prepRequirement?: IngredientPrepRequirement`.
- `PreparationTask`, `AssistantTask` and `MenuTask` gain optional `beforeStepId` and `activity?: TaskActivity`; `PreparationTask`, `PreparationSubtask`, `CookingStep`, `StepVariant` and `ProcessingItem` also carry optional `activity`.

### Helpers (`src/lib/prepRequirements.ts`)

- `effectiveHeatUpMinutes(entry, catalogItem)`: returns the recipe override when defined, otherwise the catalog default, otherwise none.
- `firstStepUsingEquipment(recipe, id)` and `firstStepUsingIngredient(recipe, id)`: resolve default target steps in recipe order, including step variant keys for equipment.
- `ingredientPrepTasks(recipe)`: maps ingredients with `prepRequirement` to preparation tasks with id `ingredient-prep:<ingredientId>`, title `<Zutat>: <Label>`, description, duration, optional `activity`, `ingredientIds` and effective `beforeStepId`.
- `heatUpTasks(recipe, catalog, selectedEquipmentIds)`: maps selected recipe equipment with an effective heat-up time to tasks with id `heatup:<equipmentId>`, title `<Gerät> vorheizen`, duration, `activity: 'waiting'`, `equipmentIds` and effective `beforeStepId`. An explicit preparation task with a preheat title and the equipment id suppresses the generated duplicate.
- `prepTaskTargetStartMinutes(recipe, task, offsets?)` and `advanceTaskTiming(recipe, task, offsets?)`: resolve target step start and task window using `stepStartOffsets(recipe, selectedEquipmentIds)` from `src/lib/recipes.ts`.
- `advanceTasks(recipe, catalog, selectedEquipmentIds)`: returns generated tasks in order heat-up, then ingredient requirements.
- `isEquipmentHeatUpTask(task)` detects preheat/heat-up tasks by title and description. `preparationChecklist(recipe, catalog, selectedEquipmentIds)` merges generated tasks with explicit `recipe.preparation` in the order heat-up tasks, explicit tasks, ingredient requirement tasks, and assigns explicit preheat tasks without `beforeStepId` the first step using their equipment as target.
- `effectiveLeadTimeMinutes(recipe, catalog?, selectedEquipmentIds?)`: maximum of manual `leadTimeMinutes` and each lead-time task's `max(0, duration - targetStartMinutes)`, covering generated tasks and explicit preparation durations of `PREPARATION_HOUSEWORK_THRESHOLD_MINUTES` (60) or more.
- `leadTimeTasks(recipe, catalog?, selectedEquipmentIds?)`: advance-relevant tasks for lead-time hints.
- `flowPhasesWithLead(recipe, advance, leadMinutes, selectedEquipmentIds?)`: builds the flow phases with advance bars positioned at `leadMinutes + targetStart - duration`, also showing targeted bars inside the active timeline when lead is zero, and recipe phases shifted by the lead time.

Helpers stay pure. `catalog` is optional and falls back to no catalog defaults; `selectedEquipmentIds` falls back to mandatory equipment ids.

### Integration points

- `useFlowRecipe` keeps returning the resolved recipe; pages compose the checklist and effective lead time with the catalog and `getSelectedEquipment(recipe, state.equipment)` so optional installed appliances are respected.
- `foodCompiler.ts` and `subRecipes.ts` compute their returned `leadTimeMinutes` with `effectiveLeadTimeMinutes` over merged ingredients, equipment, preparation, phases and steps so compiled and expanded sub-recipe recipes carry the derived lead time; sub-recipe expansion prefixes `beforeStepId` references with the block's step id prefix.
- `compilerSummary` and the recipe detail meta use the derived lead time where recipe data already contains the ingredients and equipment; pages add catalog defaults.
- `stepStartOffsets(recipe, equipmentIds?)` in `src/lib/recipes.ts` computes deterministic step start offsets from phase starts and sequential step durations, shared by advance-task targeting and assistant step timing.
- `assistants.ts` carries `beforeStepId` and `activity` onto tasks and substeps, adds dependency edges to the target step and equipment readiness edges from heat-up tasks to every task using that equipment, places targeted preparation tasks backwards from the target step start (with lane and equipment conflict handling), and schedules heating and resting with zero active lane minutes while tracking full-span equipment occupancy.
- `menus.ts` carries `beforeStepId` and `activity` onto menu tasks, links targeted preparation tasks to their target step instead of the first step so the backward scheduler ends them at the target step start, and adds equipment readiness edges from heat-up tasks to every other task using that equipment.

## Helpers and Components

- The time plan page builds the combined phase list through `flowPhasesWithLead`: advance bars end at `lead + targetStart`, targeted bars stay visible inside the active timeline when lead is zero, recipe phases shift by the effective lead time, and the axis total becomes lead plus active time (or the advance bar end if later).
- Phase naming for advance tasks uses the generated task titles; duplicate ids are avoided with a `lead:` prefix.
- `RecipePage` lists generated and long advance tasks with durations and target step names, and adds a preparation requirements section for ingredient states and heat-up hints.
- `IngredientCheckinPage` renders the requirement label as a soft pill on the ingredient row, with the duration when defined.
- `PreparationPage` renders `preparationChecklist(...)` instead of `recipe.preparation`, shows target step hints on cards; progress counts and `preparationDone` use the merged list ids.
- `TimePlanPage` renders the effective lead time, the advance task hint with target steps, and the shifted flow graph with reverse-positioned advance bars.

## Screens and Interactions

- Recipe detail: meta shows the effective lead time; the "Vorlauf einplanen" box lists advance tasks with durations.
- Ingredient check-in: requirement badge next to the ingredient name; no new interaction.
- Time plan: summary cards use the effective lead time and start-before-serving; flow graph adds the lead segment.
- Equipment screen: optional appliances with heat-up defaults show the heat-up hint when selected (through the task/lead-time effect; no validation change).
- Preparation screen: generated task cards are checkable and persisted like explicit tasks.
- Editor recipe form: ingredient row fields for requirement label, description, duration and target step; equipment row fields for heat-up override and target step; preparation task target step selector.
- Editor compiler option forms reuse the same ingredient, equipment and preparation editors with base and option steps as targets.
- Editor database form: equipment fields include the catalog heat-up default.

## Persistence

- No new IndexedDB store or schema change. Generated task completion uses the existing `RecipeState.preparationDone` map keyed by generated task ids.
- The editor database stores `heatUpMinutes` on `StoredEquipmentItem`; export, import, merge and branch handle it through the existing serialization.
- Recipe drafts and JSON import/export preserve `prepRequirement` and recipe equipment `heatUpMinutes` through `normalizeImportedRecipe` and structured cloning.

## Validation and Seed Data

- `recipeValidation.ts` checks: requirement label non-empty when the object exists, requirement duration non-negative, recipe equipment heat-up override non-negative, `beforeStepId` non-empty and referencing an existing step for ingredients, equipment, preparation tasks and compiler options.
- `public/data/equipment.json` gets catalog heat-up defaults for appliances that preheat: oven, plancha, air fryer, sous-vide circulator and deep fryer.
- Recipe content adds `prepRequirement` to ingredients whose recipes already expect room temperature, draining or rinsing, for example butter-based baking recipes, chickpeas and salad draining, and rice rinsing, without duplicating explicit preparation tasks.
