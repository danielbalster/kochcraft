# User Story: Prep Requirements

## US-1: Plan appliance heat-up
As a cook, I want the app to show heat-up times for appliances such as the oven or plancha, so that I start preheating in time.

Acceptance criteria:
- Appliance catalog items carry a default heat-up time where relevant.
- A recipe can override or disable the heat-up time per appliance.
- Selected equipment generates a checkable "vorheizen" task with duration.
- The heat-up task ends when the first step using the appliance starts; the heat-up duration only raises the lead time when it cannot finish before that step.
- The heat-up bar appears in the time plan flow graph at its reverse-scheduled position, before the target step.
- A recipe author can choose a different target step for the heat-up.

## US-2: Prepare ingredient states
As a cook, I want ingredients that need room temperature, draining or rinsing to be marked, so that I prepare them before they are used.

Acceptance criteria:
- A recipe ingredient can carry a German state label, description and optional duration.
- The requirement shows as a badge on the ingredient check-in row and as a hint on recipe detail.
- The requirement generates a checkable preparation task linked to the ingredient.
- The requirement schedules backwards so it is ready when the first step using the ingredient starts, and raises the lead time only by any overflow before recipe start.

## US-3: Check advance tasks
As a cook, I want advance tasks merged into one preparation checklist, so that I can complete heat-up, ingredient states and explicit preparation in one place.

Acceptance criteria:
- The checklist lists heat-up tasks, explicit preparation tasks and ingredient requirement tasks.
- Checking a generated task persists after reload.
- The progress summary counts generated tasks.

## US-4: See lead time in the time plan
As a cook, I want the effective lead time and advance tasks shown in the time plan, so that I know when to start.

Acceptance criteria:
- The effective lead time is the largest advance task overflow past its target step start or the manual lead time, whichever is larger.
- The hint lists the advance tasks with durations and target steps.
- The flow graph places advance tasks so they end at their target step start and covers lead plus active time.

## US-5: Author requirements in the editor
As a recipe author, I want to edit heat-up defaults, per-recipe overrides and ingredient requirements in the editor, so that recipes stay self-contained.

Acceptance criteria:
- The ingredient form edits label, description, duration and target step.
- The recipe equipment list edits the heat-up override and target step; preparation tasks edit their target step.
- The equipment database form edits the catalog heat-up default.
- Validation reports missing labels, negative durations and unknown target steps.
- JSON import and export and the machine interface preserve the fields.


## US-6: Heating and resting as waiting time

As a cook, I want preheating and resting periods to count as waiting rather than active work, and appliances to be unavailable until heated, so that I can do other tasks while heating and never use a tool too early.

Acceptance criteria:
- Generated and explicit preheat tasks are waiting with zero active minutes and occupy the appliance for their full duration.
- Tasks using an appliance start only after the appliance's heat-up task finishes.
- Ingredient states and tasks can be marked busy or waiting; passive states such as draining, soaking or room temperature count as waiting while rinsing, washing and cutting count as work.
- Explicit preheat tasks without a target step target the first step using their equipment.
