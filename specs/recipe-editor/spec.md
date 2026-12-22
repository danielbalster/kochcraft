# Spec: Recipe Editor

## Purpose

The recipe editor is a standalone in-app workspace for creating and maintaining the recipe database, including structured recipe data and images, without requiring a separate backend.

## Goals

- Author complete recipes with all fields the app supports: description, media, portions, seasons, tags, timing, ingredients, equipment, phases, preparation and cooking steps.
- Add and preview recipe images.
- Validate recipes before export so that generated files load cleanly in the app.
- Export recipe JSON and media files in the layout expected by the static recipe catalog.
- Import existing recipe JSON for editing and keep drafts locally.
- Maintain local ingredient, equipment, processing and unit databases in the browser, export and import them as JSON, and merge new app database releases with branching conflicts.
- Expose a machine interface so AI agents can read and modify the recipe workspace and databases directly.

## Scope

In scope: editor route inside the PWA, recipe draft management, structured forms, automatic ids, image upload and preview, validation, JSON and image export, JSON import, local draft persistence, browser-hosted reference databases with merge/import/export, a filterable catalog recipe picker, and a browser-side machine interface.

Out of scope: server-side upload, automatic git commits, user accounts, collaborative editing, and a remote database service.

## Functional Requirements

### Entry and workspace

- The editor is available as a standalone workspace at `/editor` within the same PWA and provides an entry point from the application navigation.
- The editor interface is German.
- The workspace lists local drafts and recipes available for editing.
- Users can create a new recipe, load an existing recipe into the editor, duplicate a recipe and remove drafts.
- The active recipe editor groups its sections into switchable tabs for Grunddaten, Medien, Zutaten, Geräte, Phasen, Vorbereitung, Schritte, Food Compiler and Prüfen & Export. Tabs show validation issue counts and keep the workspace focused on one section at a time.

### Structured recipe editing

- Basic fields: title, description, tags, related recipes, base servings, seasons, total minutes, lead time and buffer.
- Identifiers are generated automatically: new recipes, ingredients, phases, preparation tasks, steps, slots, options, presets and guidance receive ids without editable id fields. The recipe id is shown read-only.
- Media: add, remove and preview recipe images; optional video references.
- Ingredients: add, remove and reorder ingredients with name, amount, unit, mandatory flag, note, alternatives, dietary flags and optional link to the ingredient database. Selecting a database ingredient fills name, default unit and dietary flags and shows its knowledge fields. Selecting a sub-recipe copies its derived dietary flags. Each dietary flag can be unverified, yes or no.
- Units: choose a common unit from a dropdown or enter a custom unit.
- Equipment: select required recipe equipment from the browser-hosted equipment database and mark items as mandatory or optional. The database is seeded from the shared catalog.
- Phases: edit phase name, start minute, duration and concurrent flag for the flow graph.
- Preparation: add and reorder tasks with title, description, duration hint, ingredient references, equipment references, preparation dependencies and optional doneness tests, and add and reorder editable Unterschritte with title, description, duration, processing reference, ingredient references, equipment references and optional tests. Unterschritte are special instructions for the whole work step and are not delegated individually.
- Steps: add, remove and reorder steps with title, instruction, duration, phase, equipment references, equipment state, ingredient uses with processing form, alert text, next hint, background timer, optional tests and appliance variants.
- Tests: steps, variants, preparation tasks and Unterschritte edit tests with kind, label, description, target value and unit; common templates for consistency, toothpick, core temperature, visual doneness, volume, stiff peaks and custom checks can be added from a picker.
- Processing form: select a processing step from the processing database dropdown or enter a custom value.
- Processings: processing entries carry an optional action verb so the time plan can recognize cooking actions when deriving preparation Unterschritte.

### Catalog recipe picker

- The editor offers a catalog recipe picker with filters for name, category and tag plus a search button.
- Results show the matching catalog recipes with title and category; selecting one loads it into a new draft.

### Browser-hosted reference databases

- The editor maintains four local databases: ingredients, equipment/devices, processing steps and units.
- Ingredient entries carry name, category, default unit, tags, preparation, storage, stock keeping, freshness, cooling/freezing, nutrition, allergies, historical/informal background, similar and replacement ingredient relations and vegan, vegetarian, halal and kosher flags.
- Equipment entries carry name, category, description, usage, care notes, hygiene/cleaning notes, similar and replacement equipment relations and supported processing references.
- Ingredient and equipment entries carry an image with a reusable picker field that shows a preview, lets authors choose or replace an image file from the device and remove it.
- Processing entries carry name, category, action verb, description and notes; the collection is labeled `Processings`.
- Units can be added, renamed and removed; recipes choose units from this list or a custom value.
- Databases are stored in IndexedDB, survive reloads and work offline.
- Databases can be exported as one JSON document and imported with merge.
- On conflicts (same id with different content) the import or seed merge keeps the local item and adds the incoming item as a branched item with a variant id.
- When a new app version ships an updated database seed version, the editor merges the new seed automatically: unmodified seed items update, new items are added, modified local items are kept and conflicting seed items branch.

### Machine interface

- A browser-side interface at `window.kochcraft` exposes databases, catalog recipes, drafts, validation, merge and import/export as asynchronous methods.
- The interface documents its methods through `window.kochcraft.help()` and a machine-interface reference next to the specification.
- Changes made through the machine interface persist to IndexedDB and refresh an open editor.

### Compiler authoring

- The editor can enable and edit the optional Food Compiler section of a recipe: slots with selection mode, required flag, selection limits and defaults; options with ingredients, equipment, preparation tasks, phases, steps with insertion anchors, omissions and tips; presets and guidance entries.
- Compiler validation checks unique slot ids, unique option ids per slot, valid default and preset references, selection limits within the option count, unique option step ids and phase references across base and option phases.
- Compiler data is saved with drafts, imported and exported as part of the recipe JSON without a separate file layout.

### Images

- Images can be selected from the device, stored with the draft, previewed in the editor and removed.
- Ingredient and equipment database entries use a common reusable image picker field with preview, file selection, replacement and removal.
- Each image receives a stable file name for export.
- Exported recipe JSON references exported images by relative path under the recipe media directory.

### Validation

- Required fields are checked before export: recipe id, title, description, base servings and at least one ingredient and step.
- Generated ids keep ingredient, phase, preparation, preparation-substep and step ids unique within a recipe.
- Step phase references match a defined phase.
- Preparation Unterschritte have a title, non-negative durations and only reference processings defined in the database.
- Tests have a non-empty id and label, unique ids within their step or task and non-negative target values.
- Numeric timing and serving values are valid positive values.
- Related recipe ids are checked for empty, duplicate, self-referencing and unknown entries.
- Validation messages are shown in German next to the affected sections and summarized before export.

### Drafts and persistence

- Drafts persist in IndexedDB in the recipe draft store and survive reloads.
- Drafts store recipe data and image blobs.
- Editing autosaves to the active draft.

### Export and import

- Export downloads the recipe JSON file and its image files.
- Exported JSON matches the recipe catalog schema and can be placed under `public/data/recipes/` with media under `public/media/recipes/`.
- The recipe index is updated manually or through a provided copyable index entry when a new recipe is added.
- Import accepts a recipe JSON file and populates a draft; missing images are flagged for upload.

- Preparation tasks and cooking steps support an optional production rate (item count, minutes per item, optional setup time), authored, normalized and validated against the task duration.

## Success Criteria

- A user can create a recipe with images, ingredients, equipment, phases, preparation tasks and timed steps entirely in the browser.
- Exported recipe JSON loads in the app without changes.
- Images added in the editor appear in the recipe detail view after export and placement.
- Drafts reopen with their data and images intact.
- Validation prevents incomplete exports and explains what to fix in German.
- A compiler recipe authored in the editor loads and compiles in the app.
- Ingredient, equipment, processing and unit entries can be created, edited, exported and imported as one JSON database.
- Importing or merging a database with conflicting ids branches the conflicting items instead of overwriting local data.
- Units and processing steps can be selected from dropdowns or entered as custom values.
- Catalog recipes can be filtered by name, category and tag before loading.
- The editor works offline and in both themes.
- `window.kochcraft` allows an AI agent to query, modify and export databases and drafts in a running app session.
- `window.kochcraft` exposes the persisted global dietary filter and accepts strict dietary filters for catalog recipes and database ingredients.

- Long lists of ingredients, preparation tasks with Unterschritte and steps use collapsible cards operated by touch and pointer: each card shows a summary line when collapsed and expands to its form fields, with per-item and bulk expand/collapse controls for phone, tablet and desktop. Newly added items open automatically and all three lists support reordering with up/down controls.


### Activity metadata

- Ingredient state requirements, preparation tasks, Unterschritte, cooking steps, step variants and `Processings` entries can declare an optional activity of `busy` (hands-on work) or `waiting` (passive time where the cook can do something else); empty keeps automatic classification.
- Import normalization preserves valid activity values and discards invalid ones.
