# Spec: Recipe Editor

## Purpose

The recipe editor is a standalone in-app workspace for creating and maintaining the recipe database, including structured recipe data and images, without requiring a separate backend.

## Goals

- Author complete recipes with all fields the app supports: description, media, portions, seasons, tags, timing, ingredients, equipment, phases, preparation and cooking steps.
- Add and preview recipe images.
- Validate recipes before export so that generated files load cleanly in the app.
- Export recipe JSON and media files in the layout expected by the static recipe catalog.
- Import existing recipe JSON for editing and keep drafts locally.

## Scope

In scope: editor route inside the PWA, recipe draft management, structured forms, image upload and preview, validation, JSON and image export, JSON import, and local draft persistence.

Out of scope: server-side upload, automatic git commits, user accounts, and collaborative editing.

## Functional Requirements

### Entry and workspace

- The editor is available as a standalone workspace at `/editor` within the same PWA and provides an entry point from the application navigation.
- The editor interface is German.
- The workspace lists local drafts and recipes available for editing.
- Users can create a new recipe, load an existing recipe into the editor, duplicate a recipe and remove drafts.

### Structured recipe editing

- Basic fields: id, title, description, tags, base servings, seasons, total minutes, lead time and buffer.
- Media: add, remove and preview recipe images; optional video references.
- Ingredients: add, remove and reorder ingredients with name, amount, unit, mandatory flag, note and alternatives.
- Equipment: select required recipe equipment from the shared catalog and mark items as mandatory or optional.
- Phases: edit phase name, start minute, duration and concurrent flag for the flow graph.
- Preparation: add tasks with title, description, duration hint, ingredient references and equipment references.
- Steps: add, remove and reorder steps with title, instruction, duration, phase, equipment references, equipment state, ingredient uses with prep form, alert text, next hint, background timer and appliance variants.

### Compiler authoring

- The editor can enable and edit the optional Food Compiler section of a recipe: slots with selection mode, required flag, selection limits and defaults; options with ingredients, equipment, preparation tasks, phases, steps with insertion anchors, omissions and tips; presets and guidance entries.
- Compiler validation checks unique slot ids, unique option ids per slot, valid default and preset references, selection limits within the option count, unique option step ids and phase references across base and option phases.
- Compiler data is saved with drafts, imported and exported as part of the recipe JSON without a separate file layout.

### Images

- Images can be selected from the device, stored with the draft, previewed in the editor and removed.
- Each image receives a stable file name for export.
- Exported recipe JSON references exported images by relative path under the recipe media directory.

### Validation

- Required fields are checked before export: recipe id, title, description, base servings and at least one ingredient and step.
- Ingredient ids and step ids are unique within a recipe.
- Step phase references match a defined phase.
- Numeric timing and serving values are valid positive values.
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

## Success Criteria

- A user can create a recipe with images, ingredients, equipment, phases, preparation tasks and timed steps entirely in the browser.
- Exported recipe JSON loads in the app without changes.
- Images added in the editor appear in the recipe detail view after export and placement.
- Drafts reopen with their data and images intact.
- Validation prevents incomplete exports and explains what to fix in German.
- A compiler recipe authored in the editor loads and compiles in the app.
- The editor works offline and in both themes.
