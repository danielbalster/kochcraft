# Decisions: Preparation Mode

## D-001: Preparation tasks live in the recipe

Status: Accepted

Decision: Define preparation tasks as an ordered list in recipe JSON with title, optional description, duration hint, ingredient ids and equipment ids.

Consequences: Authors can describe advance work next to the rest of the recipe, and the UI can render context without extra data sources.

## D-002: Checklist without timers

Status: Accepted

Decision: Treat preparation as a relaxed checklist with optional duration hints rather than timed steps.

Consequences: Users can leave and resume preparation freely; time-critical sequencing stays in cooking mode.

## D-003: Persist completion per task id

Status: Accepted

Decision: Store completion as a map from preparation task id to boolean in per-recipe state.

Consequences: Progress survives reloads and recipe task additions do not disturb existing entries.

## D-004: Resolve context names in the UI

Status: Accepted

Decision: Resolve ingredient ids through the recipe and equipment ids through the equipment catalog for display.

Consequences: Tasks show readable German names and stay consistent with catalog updates.

## D-005: Request media permissions on handover

Status: Accepted

Decision: Prime audio and request notification permission when the user continues from preparation to cooking mode.

Consequences: The browser receives a clear user gesture before alerts are needed during cooking.
