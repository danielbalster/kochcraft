# User Story: Recipe Editor

## US-1: Create a new recipe

As the recipe owner, I want to create a recipe with structured forms so that I can build the recipe database without editing raw JSON.

Acceptance criteria:
- I can start a new draft from the editor workspace.
- I can fill in basics, timing, ingredients, equipment, phases, preparation and steps.
- My draft is saved locally while I work.

## US-2: Add recipe images

As the recipe owner, I want to add and preview images so that recipes look inviting in the app.

Acceptance criteria:
- I can select images from my device.
- Images appear as previews in the editor.
- Images export with file names referenced by the recipe JSON.
- I can remove images.

## US-3: Build cooking steps and variants

As the recipe owner, I want to define timed steps, background timers and appliance variants so that cooking mode can guide the user precisely.

Acceptance criteria:
- Steps can be added, edited, reordered and removed.
- Steps can reference equipment, ingredients, alert text, next hints and background timers.
- Appliance variants can override instruction, duration and equipment state.

## US-4: Validate before export

As the recipe owner, I want German validation messages before export so that broken recipes do not reach the app.

Acceptance criteria:
- Missing required fields are reported.
- Duplicate ids and invalid phase references are reported.
- Invalid numeric values are reported.
- Export is available once validation passes.

## US-5: Export and import recipes

As the recipe owner, I want to export recipe JSON and images and import existing recipes so that I can publish and edit content.

Acceptance criteria:
- Export downloads the recipe JSON and image files.
- Exported files follow the static catalog layout.
- Importing a recipe JSON creates a draft.
- Missing images are identified for upload.

## US-6: Author compiler recipes

As the recipe owner, I want to define Food Compiler slots, options, presets and guidance in the editor so that I can create configurable recipes without editing raw JSON.

Acceptance criteria:
- I can enable the compiler section for a recipe and add, edit and remove slots, options, presets and guidance.
- Options can contribute ingredients, equipment, preparation tasks, phases and steps, and omit base ingredients or steps.
- Compiler validation reports invalid references, duplicate ids and selection limit errors in German.
- The exported recipe JSON includes the compiler section and compiles in the app.

## US-7: Edit in German

As the recipe owner, I want the editor in German so that content creation matches the app language.

Acceptance criteria:
- Labels, buttons, hints and validation messages are German.
- The editor supports bright and dark themes and offline use.

## US-8: Work with automatic ids

As the recipe owner, I want the editor to generate ids so that I never have to invent or repair identifiers.

Acceptance criteria:
- New recipes and new ingredients, phases, preparation tasks, steps, slots, options, presets and guidance receive generated ids.
- No editable id fields are shown; the recipe id is read-only.
- Duplicating a draft assigns a new recipe id.
- Validation and export continue to work with generated ids.

## US-9: Maintain reference databases

As the recipe owner, I want browser-hosted ingredient, equipment, processing and unit databases so that I can reuse structured knowledge while authoring recipes.

Acceptance criteria:
- I can switch to a databases view with tabs for ingredients, equipment, processing and units.
- Ingredient entries include preparation, storage, stock keeping, freshness, cooling/freezing, nutrition, allergies and background fields.
- Ingredient and equipment entries show an image preview and offer a common picker to choose, replace or remove the image.
- I can add, edit, filter and remove entries; ids are generated automatically.
- Selecting an ingredient from the database fills recipe ingredient name and default unit and shows its knowledge details.
- Common units and processing steps are available via dropdowns, with custom entry alternatives.

## US-10: Import, export and merge databases

As the recipe owner, I want to move the database as JSON and merge new app database versions so that my local edits survive updates.

Acceptance criteria:
- Export downloads one JSON document containing all four collections.
- Import merges into the local database and reports added, updated and branched counts.
- Conflicting ids keep the local entry and add the incoming entry as a branched variant.
- A new app seed version is merged on load using the same branch-on-conflict rule.

## US-11: Find catalog recipes quickly

As the recipe owner, I want to filter catalog recipes by name, category and tag and trigger a search so that I can find a base recipe in a large collection.

Acceptance criteria:
- The picker offers a name field, category select, tag select and search button.
- Results show matching recipes with title and category.
- Selecting a result loads it into a new draft.

## US-12: Edit preparation Unterschritte and processings actions

As the recipe owner, I want to define preparation Unterschritte and teach cooking action verbs in the processings database so that new recipes produce accurate work step groups and instructions in the time plan and assistant lanes.

Acceptance criteria:
- Each preparation task can receive explicit Unterschritte with title, description, duration, processing select, ingredients and equipment and generated ids.
- Processings entries can store an action verb in the database manager.
- Validation checks Unterschritt ids, titles, durations and processing references in German.
- The time plan uses explicit Unterschritte when present and otherwise derives them using processings action verbs and built-in cooking verbs, rendering the work step as one collapsible group.

## US-13: Use the machine interface

As an AI agent, I want a direct browser interface to databases and drafts so that I can read, change and export recipe data programmatically.

Acceptance criteria:
- `window.kochcraft` exposes database, recipes, drafts and validation methods.
- `window.kochcraft.help()` lists the available methods and exchange format.
- Changes persist to IndexedDB and refresh an open editor.
- The machine-interface reference documents the API and JSON format.

## US-14: Navigate the editor by section tabs

As the recipe owner, I want the long recipe form split into tabs so that I can reach a section quickly and stay focused while editing.

Acceptance criteria:
- The recipe workspace offers tabs for Grunddaten, Medien, Zutaten, Geräte, Phasen, Vorbereitung, Schritte, Food Compiler and Prüfen & Export.
- Selecting a tab shows only that section; switching drafts returns to Grunddaten.
- Tabs with validation problems show the issue count, and Prüfen & Export shows the total issue count.
- Draft changes survive switching tabs without losing unsaved input.

## US-15: Edit long recipes with collapsible lists and dependencies

As the recipe owner, I want long ingredient, preparation and step lists collapsed by default with clear summaries, reorder controls and dependency fields so that I can edit on a phone, tablet or desktop without losing track.

Acceptance criteria:
- Ingredients, preparation tasks, Unterschritte and steps are collapsible cards showing a summary and expand to their fields.
- Each list offers per-card and bulk expand/collapse, new entries open automatically, and up/down buttons reorder entries.
- Preparation tasks can depend on other preparation tasks; steps can depend on other steps and on preparation tasks.
- Validation reports missing, self-referencing and cyclic dependencies in German.
- Scheduling respects the dependencies across assistant lanes and menu timelines.


## US-16: Mark activities as work or waiting

As a recipe author, I want to mark ingredient states, preparation tasks, Unterschritte, steps and processings as work or waiting or leave them automatic, so that timelines and schedules treat them correctly.

Acceptance criteria:
- Ingredient requirements, preparation tasks, Unterschritte, steps, step variants and processings offer an `Aktivität` selector with `Automatisch`, `Arbeit` and `Warten`.
- Automatic classification treats heating, resting and passive processes as waiting and active actions such as cutting or stirring as busy.
- Explicit values survive import, export, compiler compilation and sub-recipe resolution and drive timeline styling and scheduling.
