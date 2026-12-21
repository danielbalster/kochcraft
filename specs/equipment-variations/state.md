# State: Equipment Variations

Status: implemented
Approval: pending user approval

## Current State

- Equipment entries support an optional `type` and ordered variation axes with options and notes.
- The equipment catalog includes the `Behälter` entry with class, size and material axes, GN typical uses and common depth notes.
- The existing `Topf` and `Pfanne` entries carry form, size, material and coating variations with typical defaults and use or care notes.
- Variation axes support an optional default option used when no valid stored selection exists.
- The equipment info page shows type and variations with notes, and catalog search matches variation terms.
- The equipment selection screen offers variation selectors for active equipment and persists choices per recipe in `RecipeState.equipmentVariations`.
- The Recipe Editor database manager edits type and variation axes; database import normalizes the fields and the seed version advances.
- Targeted tests, type check, test suite and production build pass.

## Open Questions

- None.

## Next Steps

- Await user review and approval.
