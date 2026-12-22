# Spec: Food Compiler

## Purpose

The Food Compiler turns a base recipe into a guided configuration mode: the user picks components from structured slots (for example dough, sauce, toppings for pizza), applies typical combinations and follows the compiled recipe through the existing cooking flow. The base recipe teaches the technique; options provide variety and inspiration.

## Goals

- Represent compiler recipes as normal recipes extended with optional configurable slots, presets and guidance.
- Let users configure single-select and multi-select slots with sensible defaults.
- Compile the current configuration into a concrete recipe that runs unchanged through check-in, time plan, equipment, preparation and cooking.
- Explain how to master the base recipe and show typical combinations as presets.
- Persist the selection per recipe so it survives reloads and resumes with the flow.
- Author and validate compiler recipes in the Recipe Editor.

## Scope

In scope:
- Schema extension for compiler recipes (slots, options, presets, guidance).
- Compilation helper that merges base recipe and selected options.
- Configurator on the recipe detail page for compiler recipes.
- Flow integration using the compiled recipe under the base recipe id.
- Selection persistence and reset of derived flow state on selection change.
- Seed compiler recipes: Pizza, Pasta, Bowl, Salad, Curry, Belegte Brote/Schnittchen, Sushi, Hefebrot (bread baking), Couscous-Salat, Auflauf, Flammkuchen, Tapas and Gulasch.
- Recipe Editor support for authoring compiler recipes.

Out of scope:
- Saving multiple named variants per compiler recipe.
- Separate compiler navigation area or standalone compiler route.
- Free-form ingredient toggles outside defined slots.
- Raw recipe editing outside the Recipe Editor.
- Server-side or remote recipe authoring.

## Functional Requirements

### Compiler data model

- A recipe can include an optional `compiler` section; recipes without it behave exactly as before.
- The compiler section defines ordered slots, optional presets and optional guidance.
- Each slot has an id, German name, optional description, selection mode (`single` or `multi`), required flag, selection limits for multi slots, default option ids and an ordered list of options.
- Each option has an id, German name, optional description and may contribute ingredients, equipment, preparation tasks, phases and cooking steps, omit base ingredients or base steps, and carry a short tip.
- Option steps may name an anchor step after which they are inserted.
- Presets name typical combinations by mapping slot ids to option ids.
- Guidance entries explain the base technique and each slot; an entry may reference a slot id.

### Configurator on the recipe page

- Compiler recipes appear in the catalog like normal recipes.
- The recipe detail page shows a German configurator section for compiler recipes before the flow links: slots, options, presets and guidance.
- Single slots use radio-style choice; multi slots use checkable options.
- Required single slots start with their default option or require a choice before compiling.
- Applying a preset sets the selection of every slot mentioned by the preset.
- The configurator shows the resulting ingredient count, mandatory equipment count and duration from the compiled recipe.
- The base recipe steps remain the technique core; selected options add their contributions on top.
- Active global dietary filters disable incompatible options and presets, drop incompatible stored selections with compatible-default fallback and mark disabled options in German.

### Compilation

- The selected options are compiled into a concrete recipe object with merged ingredients, equipment, preparation, phases and steps.
- Base ingredients are extended or overridden by option ingredients with the same id; option omissions remove base ingredients or steps.
- Phases are recomputed into a consistent timeline; total minutes follow the merged phases and lead time follows base lead time and long option preparation tasks.
- The compiled recipe uses the base recipe id, title, description, media, seasons, tags and servings.
- For recipes without a compiler section the recipe is used unchanged.

### Flow integration

- All flow pages resolve the recipe through the shared compiled-recipe hook; the route id and the IndexedDB recipe state key stay the base recipe id.
- The ingredient check-in, time plan, equipment selection, preparation and cooking mode operate on the compiled recipe.
- Changing the selection persists the new selection and resets derived flow state (ingredient checks, equipment selection, preparation progress and cooking progress) while keeping the chosen portions.

### Persistence

- The selection is stored in the existing recipe state in IndexedDB under `compilerSelection`.
- On reload the configurator and all flow pages restore the stored selection.
- When no selection is stored, defaults apply.

### Seed content

- Seed compiler recipes ship in German: Pizza, Pasta, Bowl, Salad, Curry, Belegte Brote (Schnittchen), Sushi, Hefebrot Grundrezept (Brot backen), Couscous-Salat, Auflauf, Flammkuchen, Tapas and Gulasch.
- Seeds include cuisine-specific options and presets from the expanded recipe content, and fish or meat options offer replacement alternatives.
- Each seed includes a base technique recipe, typical slots and options, curated presets and guidance for mastering the base recipe.
- Seed recipes are listed in the recipe index and use the existing media conventions.

### Recipe Editor

- The Recipe Editor can create and edit compiler sections: slots, selection mode, defaults, options with their contributions and omissions, presets and guidance.
- Validation checks unique slot and option ids, valid default and preset references, selection limits, and option step ids and phase references.
- Import and export include the compiler section without changing the file layout.

## Success Criteria

- A user opens a compiler recipe, configures slots or applies a preset and sees the compiled recipe summary.
- Starting the flow after configuring uses exactly the compiled ingredients, equipment, steps and timing.
- Reloading the page restores the selection and the flow continues consistently.
- Changing the selection resets conflicting flow progress and keeps portions.
- Normal recipes remain unaffected.
- The Recipe Editor can author a compiler recipe that loads and compiles in the app.
- All fourteen seed compiler recipes are available in German in the catalog, including the bread compiler, the Auflauf compiler with noodle/potato bases, sauces, cheeses, vegetables and proteins, the Flammkuchen compiler with typical savoury toppings, the Tapas compiler with two to five tapas plus extras and the Gulasch compiler covering European meat, fruit, liquid and side variations with presets for the famous goulash traditions.
