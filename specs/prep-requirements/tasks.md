# Tasks: Prep Requirements

## Specification

- [x] Run the questionnaire and agree on modeling, lead-time derivation, visibility and editor scope.
- [x] Write spec, decisions, state, techdesign, userstory and tasks documents.
- [x] Await user confirmation of the specification.

## Data Model and Helpers

- [x] Extend `EquipmentItem`, `RecipeEquipment` and `Ingredient` in `src/lib/types.ts` with `heatUpMinutes` and `prepRequirement`.
- [x] Add `src/lib/prepRequirements.ts` with effective heat-up, generated tasks, merged checklist and derived lead time helpers.
- [x] Use the derived lead time in `foodCompiler.ts`, `subRecipes.ts` and `compilerSummary`.

## Screens

- [x] Preparation page renders the merged checklist and persists generated task completion.
- [x] Time plan page uses the effective lead time and shows advance tasks in hint and flow graph.
- [x] Recipe detail shows effective lead time and advance/preparation requirement hints.
- [x] Ingredient check-in shows requirement badges on ingredient rows.

## Editor and Validation

- [x] Add ingredient requirement fields to the recipe editor ingredient form.
- [x] Add per-recipe heat-up override field to the recipe editor equipment form.
- [x] Add catalog heat-up default field to the editor equipment database form.
- [x] Normalize imported recipes and databases for the new fields.
- [x] Validate requirement labels, durations and heat-up times in `recipeValidation.ts` for recipes and compiler options.
- [x] Confirm machine interface payloads round-trip the new fields.

## Content and Tests

- [x] Add catalog heat-up defaults for preheating appliances in `public/data/equipment.json`.
- [x] Add seed ingredient requirements where recipes expect room temperature, draining or rinsing.
- [x] Add targeted tests for helper derivation, lead time, generated tasks and validation.
- [x] Run `npm run typecheck`, `npm test` and `npm run build`.

## Documentation

- [x] Update `specs/README.md` and `HANDOVER.md` after implementation and request approval.

## Action-Dependent Reverse Scheduling

- [x] Add optional `beforeStepId` to recipe equipment, ingredient prep requirements, preparation tasks, assistant tasks and menu tasks.
- [x] Add `stepStartOffsets` and target auto-detection for equipment heat-up and ingredient requirements.
- [x] Derive lead time from advance-task overflow past the target step start.
- [x] Position flow graph advance bars backwards from their target step, including inside the active timeline when lead is zero.
- [x] Reverse schedule targeted tasks in assistant and menu plans.
- [x] Add editor target step selectors, normalization and validation for step references.
- [x] Show target step hints on recipe detail, prep checklist, time plan and flow graph context.
- [x] Add targeted tests for target detection, lead-time overflow, flow placement, assistant and menu scheduling and validation.

- [x] Add explicit `activity` metadata to ingredient requirements, preparation tasks, subtasks, cooking steps, variants and processings with normalization and editor selectors.
- [x] Mark generated and explicit heat-up tasks as waiting with zero active time, and default explicit preheat tasks to the first step using their equipment.
- [x] Add equipment readiness dependencies and full-span equipment occupancy to assistant and menu schedulers.
- [x] Extend targeted tests for waiting classification, explicit ingredient activity and preheat targeting; run type check, tests and build.
