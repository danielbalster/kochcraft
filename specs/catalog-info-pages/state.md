# State: Catalog Info Pages

Status: implemented
Approval: pending user approval

## Current State

- Ingredient info pages at `/zutat/:id` and equipment info pages at `/geraet/:id` render catalog knowledge from the browser-hosted editor database.
- Home search matches catalog entries only on identity fields (name, id, category, ingredient tags) and shows matches in a separate labeled `Zutaten & Geräte` section below recipe results; recipe-term queries such as `pancakes` do not surface catalog pages.
- Ingredient check-in rows link to the matching ingredient info page when a catalog entry is resolved; equipment selection rows link to the matching tool info page.
- Equipment seed entries carry German descriptions and usage notes, and the seed version triggers the merge into existing browser databases.
- Ingredient and equipment info pages render linked similar, replacement and replaced-by relations and equipment processing tags from the seeded catalog data.
- Every ingredient and equipment entry has a representative cookbook-style image prompt and a 768x576 WebP reference image; info pages, search result cards, ingredient check-in rows and equipment selection rows display them. `npm run catalog-images` generates missing images through local ComfyUI Z-Image-Turbo int8, skips existing files and refreshes seed JSON references.
- Ingredient and tool references throughout the recipe flow, preparation, cooking, time plan, assistants, menu, catalog relations, replacement labels, alternatives and editor database lists show compact inline reference icons without growing rows or cards; hovering an icon shows a larger floating image tooltip with the reference name.
- The Recipe Editor database manager edits ingredient and equipment images through a shared reusable image picker field with preview, device file selection, replacement and removal.
- Targeted catalog info tests, type check and production build pass.

## Open Questions

- None blocking.

## Next Steps

- Await user review and approval.
