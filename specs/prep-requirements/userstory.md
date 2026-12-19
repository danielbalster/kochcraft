# User Story: Prep Requirements

## US-1: Plan appliance heat-up
As a cook, I want the app to show heat-up times for appliances such as the oven or plancha, so that I start preheating in time.

Acceptance criteria:
- Appliance catalog items carry a default heat-up time where relevant.
- A recipe can override or disable the heat-up time per appliance.
- Selected equipment generates a checkable "vorheizen" task with duration.
- The heat-up duration raises the lead time and appears in the time plan flow graph.

## US-2: Prepare ingredient states
As a cook, I want ingredients that need room temperature, draining or rinsing to be marked, so that I prepare them before they are used.

Acceptance criteria:
- A recipe ingredient can carry a German state label, description and optional duration.
- The requirement shows as a badge on the ingredient check-in row and as a hint on recipe detail.
- The requirement generates a checkable preparation task linked to the ingredient.
- A requirement duration raises the lead time when it is the longest advance task.

## US-3: Check advance tasks
As a cook, I want advance tasks merged into one preparation checklist, so that I can complete heat-up, ingredient states and explicit preparation in one place.

Acceptance criteria:
- The checklist lists heat-up tasks, explicit preparation tasks and ingredient requirement tasks.
- Checking a generated task persists after reload.
- The progress summary counts generated tasks.

## US-4: See lead time in the time plan
As a cook, I want the effective lead time and advance tasks shown in the time plan, so that I know when to start.

Acceptance criteria:
- The effective lead time is the longest advance task duration or the manual lead time, whichever is larger.
- The lead-time hint lists the advance tasks with durations.
- The flow graph shows the advance tasks before the shifted recipe phases and covers lead plus active time.

## US-5: Author requirements in the editor
As a recipe author, I want to edit heat-up defaults, per-recipe overrides and ingredient requirements in the editor, so that recipes stay self-contained.

Acceptance criteria:
- The ingredient form edits label, description and duration.
- The recipe equipment list edits the heat-up override.
- The equipment database form edits the catalog heat-up default.
- Validation reports missing labels and negative durations.
- JSON import and export and the machine interface preserve the fields.
