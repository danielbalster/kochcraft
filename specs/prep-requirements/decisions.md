# Decisions: Prep Requirements

## D-001: Equipment heat-up as catalog default with per-recipe override
Status: Accepted

Decision: Equipment catalog items carry an optional `heatUpMinutes` default. A recipe equipment entry can override it with `heatUpMinutes`, where zero disables heat-up for that recipe. Only equipment selected for the recipe (mandatory or ticked optional) contributes a heat-up task.

Consequences: Appliance defaults are defined once and stay editable in the database; recipes adjust or disable them when needed. Heat-up tasks and lead time depend on the equipment selection state.

## D-002: Ingredient state requirements live on recipe ingredients
Status: Accepted

Decision: A recipe ingredient carries an optional `prepRequirement` object with a German `label`, an optional `description` and an optional `durationMinutes`. The shared ingredient catalog stays unchanged.

Consequences: The requirement is always phrased for the specific recipe and ingredient role, for example a recipe-specific butter state. Catalog-wide defaults are out of scope.

## D-003: Generated advance tasks merge into the preparation checklist
Status: Accepted

Decision: Heat-up tasks (`heatup:<equipmentId>`) and ingredient requirement tasks (`ingredient-prep:<ingredientId>`) are generated deterministically and merged with explicit recipe preparation tasks in the order heat-up, explicit preparation, ingredient requirements. Completion persists in the existing `preparationDone` map using the generated ids.

Consequences: The preparation checklist, persistence and progress summary work without new storage. Seed recipes avoid duplicating the same requirement as both explicit task and generated task.

## D-004: Lead time is derived with the manual value as floor
Status: Accepted

Decision: The effective lead time is the maximum of the manual `leadTimeMinutes`, generated heat-up and ingredient requirement durations, and explicit preparation task durations of an hour or more. The manual value remains a minimum.

Consequences: Heat-up and resting times automatically raise the lead time without manual recipe upkeep; existing long prep tasks keep their lead-time effect. New helper functions derive the value so compiler compilation, sub-recipe resolution and display stay consistent.

## D-005: Flow graph shows a lead segment
Status: Accepted

Decision: When lead time exists, advance tasks appear as phase bars in a lead segment before the recipe phases; recipe phases shift by the effective lead time and the time axis covers lead plus active time.

Consequences: The user sees preheating and resting in relation to the cooking flow. The flow graph stays unchanged for recipes without lead time.

## D-006: Requirements surface on detail, check-in, preparation and time plan
Status: Accepted

Decision: Ingredient requirements appear as a hint on recipe detail, as a badge on the ingredient check-in row, as a generated preparation task and in the time plan lead-time hint. Heat-up hints appear on recipe detail through the advance task list and as preparation tasks.

Consequences: The user encounters every requirement where it is relevant without adding new screens.

## D-007: Editor and machine interface cover both new fields
Status: Accepted

Decision: The recipe editor forms, the editor equipment database form, import normalization, validation and the machine interface payloads handle `prepRequirement` and `heatUpMinutes`.

Consequences: Users can author and exchange recipes and databases with the new fields; validation catches incomplete entries early.
