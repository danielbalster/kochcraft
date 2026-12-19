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
