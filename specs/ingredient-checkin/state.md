# State: Ingredient Check-in

Status: implemented
Approval: pending user approval

## Current State

- Scaled ingredient list with German amount formatting and "nach Bedarf" fallback for ingredients without amounts.
- Mandatory and optional badges on each ingredient.
- Selectable alternative chips with active state and automatic availability check.
- Checkbox interaction for available ingredients.
- Summary with available/total count, missing mandatory count and progress bar.
- Check-in state persists per recipe in IndexedDB.
- Navigation links back to the recipe and forward to the time plan.
- A persisted global dietary filter filters visible ingredients, reports hidden ingredients and recalculates progress; rows show dietary badges and unverified markers.

## Open Questions

- None.

## Next Steps

- Collect user review and approval for the ingredient check-in specification and implementation, including dietary filtering and badges.
