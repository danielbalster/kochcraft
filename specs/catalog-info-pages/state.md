# State: Catalog Info Pages

Status: implemented
Approval: pending user approval

## Current State

- Ingredient info pages at `/zutat/:id` and equipment info pages at `/geraet/:id` render catalog knowledge from the browser-hosted editor database.
- Home search matches catalog entries only on identity fields (name, id, category, ingredient tags) and shows matches in a separate labeled `Zutaten & Geräte` section below recipe results; recipe-term queries such as `pancakes` do not surface catalog pages.
- Ingredient check-in rows link to the matching ingredient info page when a catalog entry is resolved; equipment selection rows link to the matching tool info page.
- Equipment seed entries carry German descriptions and usage notes, and the seed version triggers the merge into existing browser databases.
- Ingredient and equipment info pages render linked similar, replacement and replaced-by relations and equipment processing tags from the seeded catalog data.
- Targeted catalog info tests, type check and production build pass.

## Open Questions

- None blocking.

## Next Steps

- Await user review and approval.
