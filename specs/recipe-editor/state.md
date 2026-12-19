# State: Recipe Editor

Status: implemented
Approval: pending user approval

## Current State

- Recipe editor workspace is implemented at `/editor` with navigation entry in the application header.
- Drafts load from and save to the `recipeDrafts` IndexedDB store, including uploaded image blobs.
- Draft list supports create, open, duplicate, delete, catalog recipe loading and JSON import.
- Structured forms cover basics, media, ingredients, equipment, phases, preparation, steps, variants and Food Compiler authoring.
- Recipe and child ids are generated automatically; id inputs are removed and the recipe id is read-only.
- Browser-hosted database view manages ingredients, equipment, processing steps and units in IndexedDB, seeded from `public/data/`.
- Ingredient database entries include preparation, storage, stock, freshness, cooling, nutrition, allergies and background fields and cover detailed vegetarian base ingredients.
- The equipment seed includes preparation and multifunction accessories such as mortar, garlic press, nutmeg grater, potato ricer, citrus press, juicer, spice mill and electric blender.
- Recipe ingredients can select database entries with default unit and knowledge preview; units and processing forms use dropdowns with custom options.
- Catalog recipes and compiler option ingredients reference matching ingredient database entries via `catalogId`.
- Catalog recipe picker filters by name, category and tag with a search button.
- Database JSON export and import merge with conflict branching; new seed versions merge on load with branch-on-conflict.
- Machine interface exposes databases, catalog recipes, drafts, validation, global dietary filters and strict dietary filters at `window.kochcraft`.
- Ingredient forms and the database manager edit vegan, vegetarian, halal and kosher flags with unverified/yes/no; the database list filters ingredients by the active global dietary filter; equipment entries edit hygiene notes.
- Image upload, preview, removal, missing-image placeholders and stable export file names are implemented.
- German validation reports issues inline per section and summarizes them before export.
- Recipe JSON export, individual image downloads and a copyable index entry are implemented.

## Open Questions

- None.

## Next Steps

- User reviews the implemented Recipe Editor, including the databases, merge workflow and machine interface.
- Approve the feature or request changes.
