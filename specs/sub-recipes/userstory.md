# User Story: Sub-Recipes

## US-1: Reference reusable components

As a home cook, I want recipes to reference components such as dough, sauces, dressings and marinades as sub-recipes so that I can reuse them and avoid duplicated instructions.

Acceptance criteria:
- Parent recipes list sub-recipes as ingredients with a clear amount.
- Each referenced sub-recipe can be opened directly from the parent recipe.
- Sub-recipes appear under the `Basisrezepte` category and in search, but not in daily suggestion or default discovery.

## US-2: Treat sub-recipes as pre-made by default

As a home cook, I want a sub-recipe to count as available or pre-made unless I choose to make it so that the parent flow stays short.

Acceptance criteria:
- By default the sub-recipe appears as a single ingredient in check-in and adds no equipment, preparation or steps to the parent flow.
- The parent recipe's total time and flow skip the component.
- Unchecking the include option restores the pre-made behavior.

## US-3: Include a sub-recipe in the full recipe

As a home cook, I want to tick `Selbst zubereiten` on a sub-recipe and have its ingredients, equipment, preparation and steps added to the full recipe so that I can make everything from scratch in one guided flow.

Acceptance criteria:
- The toggle is available on the recipe detail page and in ingredient check-in.
- Including a sub-recipe adds its scaled ingredients, equipment, preparation tasks, phases and steps to the parent flow.
- Merged content is clearly attributed to the sub-recipe and step/phase references remain consistent.
- The included sub-recipe's duration is added as a sequential block before the parent flow.
- The decision persists across reloads.

## US-4: Scale sub-recipes with portions

As a home cook, I want sub-recipe amounts to scale with the chosen portions so that quantities stay correct.

Acceptance criteria:
- Sub-recipe ingredient amounts scale together with the parent recipe's portions.
- A half batch or double batch reference scales accordingly.

## US-5: Author and validate sub-recipe links

As the recipe owner, I want to link and unlink sub-recipes in the Recipe Editor and have broken references reported so that the catalog stays consistent.

Acceptance criteria:
- The editor ingredient form lets me pick a catalog recipe as sub-recipe.
- Validation reports unknown sub-recipe ids, self-references and cycles in German.
- Import and export preserve sub-recipe links.

## US-6: Cook with German UI and offline support

As a home cook, I want sub-recipe labels, toggles and content in German and available offline so that the experience matches the rest of the app.

Acceptance criteria:
- All new labels and recipe content are German.
- Sub-recipes work in bright and dark themes and after offline caching.
