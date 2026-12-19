# User Story: Food Compiler

## US-1: Configure a compiler recipe

As a home cook, I want to choose components in slots such as sauce and toppings so that I can build a pizza, pasta, bowl, salad, curry, sandwich, sushi or bread that fits my taste and pantry.

Acceptance criteria:
- Compiler recipes appear in the normal catalog and open on the recipe detail page.
- The detail page shows German slots with single-choice or multi-choice options and defaults.
- Selected options and their descriptions are visible; required slots cannot stay empty.
- The compiled ingredient count, mandatory equipment count and duration update with the selection.

## US-2: Get inspiration from presets and guidance

As a home cook, I want typical combinations and guidance for the base recipe so that I know what works together and how to master the basics.

Acceptance criteria:
- Curated presets like classic combinations can be applied with one tap and set the matching slots.
- Guidance explains the base technique and the role of each slot.
- Base recipe steps focus on the technique and stay part of the compiled recipe.

## US-3: Cook the compiled recipe

As a home cook, I want the configured recipe to run through the existing flow so that check-in, timing, equipment, preparation and cooking match my choices exactly.

Acceptance criteria:
- Ingredient check-in lists base ingredients plus selected option ingredients with omissions applied.
- Time plan, equipment selection, preparation and cooking steps reflect the compiled recipe.
- Option-specific steps appear in the right place in the flow.
- Normal recipes behave unchanged.

## US-4: Resume a configuration

As a home cook, I want my selection to persist so that I can return later and continue where I left off.

Acceptance criteria:
- The selection survives reloads and browser restarts.
- Reopening the recipe restores the same configuration and compiled flow.
- Changing the selection resets conflicting flow progress and keeps the chosen portions, with a German note explaining the reset.

## US-5: Author compiler recipes in the editor

As the recipe owner, I want to create and edit compiler recipes in the Recipe Editor so that I can extend the compiler library without editing raw JSON.

Acceptance criteria:
- The editor offers a compiler section with slots, options, presets and guidance.
- Options can contribute ingredients, equipment, preparation tasks, phases and steps, and omit base ingredients or steps.
- Validation reports invalid references, duplicate ids and selection limit errors in German.
- Exported compiler recipes load and compile in the app.

## US-6: Use in German and offline

As a home cook, I want the configurator in German and available offline so that it fits the rest of the app.

Acceptance criteria:
- All labels, hints, preset names and seed recipe content are German.
- The configurator works in bright and dark themes and after offline caching.
