# State: Recipe Editor

Status: implemented
Approval: pending user approval

## Current State

- Recipe editor workspace is implemented at `/editor` with navigation entry in the application header.
- Drafts load from and save to the `recipeDrafts` IndexedDB store, including uploaded image blobs.
- Draft list supports create, open, duplicate, delete, catalog recipe loading and JSON import.
- Structured forms cover basics, media, ingredients, equipment, phases, preparation, steps, variants and Food Compiler authoring, grouped into switchable section tabs (Grunddaten, Medien, Zutaten, Geräte, Phasen, Vorbereitung, Schritte, Food Compiler, Prüfen & Export) with validation issue counts; switching drafts returns to Grunddaten.
- Ingredients, preparation tasks, Unterschritte and steps use collapsible summary cards with per-item and bulk expand/collapse controls, up/down reorder buttons and automatic expansion for new items, tuned for touch and pointer use on phone, tablet and desktop.
- Preparation tasks and cooking steps support an editable production rate (item count, minutes per item, optional setup time) with normalization, validation against the duration and JSON import/export preservation.
- Preparation tasks support dependencies on other preparation tasks; steps support dependencies on other steps and on preparation tasks. Picker fields, German validation for missing/self/cyclic references, sub-recipe id prefixing, compiler option copying and assistant/menu scheduling edges are implemented.
- Recipe and child ids are generated automatically; id inputs are removed and the recipe id is read-only.
- Preparation tasks support editable nested Unterschritte (special instructions for the whole work step) with generated ids, durations, processing references, ingredients and equipment; the time plan renders them as collapsible work step groups.
- Browser-hosted database view manages ingredients, equipment, processings and units in IndexedDB, seeded from `public/data/`; processing entries carry an editable action verb and the collection is labeled `Processings`.
- Ingredient database entries include preparation, storage, stock, freshness, cooling, nutrition, allergies and background fields and cover detailed vegetarian base ingredients.
- The equipment seed includes preparation and multifunction accessories such as mortar, garlic press, nutmeg grater, potato ricer, citrus press, juicer, spice mill and electric blender.
- Recipe ingredients can select database entries with default unit and knowledge preview; units and processing forms use dropdowns with custom options.
- Catalog recipes and compiler option ingredients reference matching ingredient database entries via `catalogId`.
- Catalog recipe picker filters by name, category and tag with a search button.
- Database JSON export and import merge with conflict branching; new seed versions merge on load with branch-on-conflict.
- Machine interface exposes databases, catalog recipes, drafts, validation, global dietary filters and strict dietary filters at `window.kochcraft`.
- Ingredient forms and the database manager edit vegan, vegetarian, halal and kosher flags with unverified/yes/no; the database list filters ingredients by the active global dietary filter; equipment entries edit hygiene notes.
- Recipe basics edit curated related recipes; ingredient and equipment database forms edit similar and replacement relations with searchable pickers; equipment entries edit supported processings; related recipe validation and machine interface support are in place.
- Image upload, preview, removal, missing-image placeholders and stable export file names are implemented.
- Ingredient and equipment database entries edit their image through the reusable `ImagePickerField` control with preview, device file picker, replacement and removal; picked images are stored as compressed data URLs.
- German validation reports issues inline per section and summarizes them before export.
- Recipe JSON export, individual image downloads and a copyable index entry are implemented.

## Open Questions

- None.

## Next Steps

- Refine editor forms, database workflows or the machine interface on request.
- User-created, overridden and deleted recipes and database entries blended with project master data are implemented in `specs/user-content/`.

- Ingredient requirements, preparation tasks, Unterschritte, cooking steps, step variants and processings carry an optional `activity` (`busy` or `waiting`) with `Aktivität` selectors in the editor and normalization on import.
