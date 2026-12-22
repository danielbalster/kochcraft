# Spec: Prep Requirements

## Purpose

Prep requirements cover kitchen tools that need advance heat-up and ingredients that must reach a specific state or temperature before use, such as an oven to preheat or butter at room temperature.

## Goals

- Make appliance heat-up times visible and checkable before cooking starts.
- Make ingredient state requirements such as room temperature, draining or rinsing visible where ingredients are gathered and prepared.
- Feed every advance requirement into the derived lead time and the time plan flow graph.
- Keep the definitions authorable in the Recipe Editor and the reference databases.

## Scope

In scope: catalog heat-up defaults per appliance, per-recipe heat-up overrides, per-recipe ingredient state requirements, generated advance tasks in the preparation checklist, derived lead time, time plan flow graph lead segment, hints on recipe detail and ingredient check-in, editor authoring, validation and seed content.

Out of scope: live countdown timers or alerts for heat-up and resting during cooking, appliance control, and catalog-wide ingredient requirement defaults.

## Functional Requirements

### Appliance heat-up

- Equipment catalog items may define a default heat-up time in minutes.
- A recipe equipment entry may override the catalog heat-up time; an override of zero disables the heat-up task for that recipe.
- Selected equipment with an effective heat-up time generates an advance task named after the appliance with the heat-up duration. Generated and explicit heat-up tasks are `waiting` activities with zero active minutes: they reserve the appliance, not a human lane.
- Only equipment that is selected for the recipe contributes a heat-up task: mandatory equipment always, optional equipment only when ticked on the equipment screen.
- Appliances that typically need heat-up, such as oven, plancha, air fryer, sous-vide circulator and deep fryer, carry catalog defaults.

### Action dependencies and reverse scheduling

- A heat-up task may depend on a recipe step (action) via the recipe equipment entry's optional `beforeStepId`. When unset, the first recipe step that uses the appliance is the default target; when no step uses it, the task stays tied to recipe start. Explicit preheat tasks without `beforeStepId` also target the first step using their equipment, and every task that uses an appliance waits for that appliance's heat-up task to finish before starting.
- An ingredient state requirement may declare `beforeStepId`; otherwise it targets the first step that uses the ingredient, falling back to recipe start.
- Explicit preparation tasks may declare `beforeStepId`; otherwise they stay tied to recipe start.
- A targeted advance task ends when its target step starts: its start offset is target step start minus its duration. Untargeted tasks end at recipe start (offset zero).
- This applies to heat-up, ingredient requirement and explicit preparation tasks in the preparation checklist, time plan flow graph, assistant timeline and menu plan.

### Ingredient state requirements

- A recipe ingredient may carry one state requirement with a German label, an optional description, an optional duration in minutes and an optional `activity` (`busy` for hands-on work such as rinsing, `waiting` for passive states such as draining, soaking or reaching room temperature).
- Requirements cover states such as room temperature, draining, rinsing or soaking.
- Ingredients without a requirement generate no task and show no badge.
- Each requirement generates an advance task linked to the ingredient, with the ingredient name and requirement label as task title.

### Advance tasks

- The preparation checklist merges explicit recipe preparation tasks with generated heat-up and ingredient requirement tasks.
- Generated tasks appear in a deterministic order: heat-up tasks first, then explicit preparation tasks, then ingredient requirement tasks.
- Generated tasks carry the same card layout, duration pill, ingredient and equipment tags and persisted completion as explicit tasks.
- Task completion is stored per recipe in the existing preparation progress and survives reloads.

### Derived lead time

- Each advance task contributes the overflow of its duration past its target step start: `max(0, duration - targetStartMinutes)`.
- Untargeted advance tasks target recipe start, so they contribute their full duration as before.
- The effective lead time is the longest such contribution across generated heat-up tasks, generated ingredient requirement tasks and explicit preparation tasks of an hour or more.
- The recipe's manual lead time remains a minimum; the effective value is never lower than it.
- The effective lead time drives the recipe detail meta, time plan summary, start-before-serving value and compiler summary.
- Compiler compilation and sub-recipe resolution derive the lead time from their merged ingredients, preparation, equipment, phases and steps.

### Time plan flow graph

- Advance tasks appear as phase bars positioned so they end at their target step start; targeted tasks can sit inside the active recipe timeline when no lead is needed.
- When an effective lead time exists, recipe phases are shifted by the effective lead time and the axis covers lead plus active time.
- Without lead time and without active-timeline advance tasks, the flow graph stays unchanged.

### Visibility

- Recipe detail shows a preparation requirements hint listing ingredient state requirements and appliance heat-up hints with durations and target step names.
- Ingredient check-in shows a badge for the requirement label on the affected ingredient row.
- Preparation checklist shows the generated tasks with their duration, description, ingredient tag or equipment tag and target step hint.
- Time plan lead-time and advance hints list tasks with durations and their target steps.
- Assistant timelines and menu plans reverse schedule targeted tasks from their dependent step.

### Authoring and validation

- The Recipe Editor ingredient form edits the state requirement label, description, duration, activity and target step.
- The Recipe Editor equipment selection edits the per-recipe heat-up override and target step; preparation tasks can also select a target step.
- The editor equipment database form edits the catalog heat-up default.
- Recipe validation reports a missing requirement label, negative durations or heat-up times and unknown or empty step references.
- Imported recipes and imported editor databases preserve the new fields through normalization.
- The `window.kochcraft` machine interface exposes the new fields in recipe and database payloads.

## Success Criteria

- A recipe using the oven schedules its heat-up backwards so it ends when the first oven step starts; waiting time such as dough proofing before baking does not add lead time.
- An explicit `beforeStepId` overrides the auto-detected step for equipment, ingredient requirements and explicit preparation tasks.
- A recipe ingredient with room temperature, draining or rinsing shows its badge in the check-in, a hint on recipe detail and a checkable preparation task scheduled from its target step.
- Ticking an optional appliance with a catalog heat-up time adds its heat-up task and raises the effective lead time only where the target step starts before the heat-up can finish.
- An oven override of zero removes the heat-up task and its lead-time contribution.
- Assistant and menu timelines place targeted tasks to finish at the target step start, treat heat-up tasks as waiting with zero active time and gate appliance use until heat-up completes.
- All seed recipes remain valid and build successfully.
