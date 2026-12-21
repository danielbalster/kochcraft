# State: Cooking History

Status: implemented
Approval: pending user approval

## Current State

- Recipe cooking completion records one history entry per cooking session and shows a 0–5 star rating control on the `Fertig gekocht` screen; reopening a finished session records a missing entry once without duplicates.
- Menu completion records one menu history entry when the started role has all tasks done and all dishes are marked `Serviert`; the completion card shows a five-star rating per dish.
- `/verlauf` lists history entries newest first with timestamps, recipe and menu links and editable ratings; header and home page link to it.
- Recipe cards show a compact five-star badge over the preview image beside the favorite heart when a positive rating exists, using the newest rating across recipe and menu history entries.
- History persists in the IndexedDB `cookingHistory` store with in-memory fallback; ratings clamp to 0–5 and zero clears the rating.
- Targeted tests cover rating clamping, entry factories, rating updates, latest preview ratings and persistence ordering.
- Type check, tests and production build pass.

## Open Questions

- None.

## Next Steps

- Review and approve the Cooking History feature.
