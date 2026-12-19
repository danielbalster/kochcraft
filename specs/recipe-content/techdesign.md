# Technical Design: Recipe Content

## Data and Categorization

- Recipes live as JSON files under `public/data/recipes/` and are listed in `index.json`.
- The first tag names the category: `Deutsche Klassiker`, `Italienische Evergreens`, `Französische Klassiker`, `Asiatische Küche`, `Indische Küche`, `Britische Küche`, `Griechische Küche`, `Baltische & Nordische Küche`, `Brot backen` or `Weitere Rezepte`.
- The second tag names the diet: `Vegetarisch`, `Fleisch` or `Fisch`.
- `recipeCategories` and `recipeCategory()` in `src/lib/recipes.ts` map recipe tags to category objects with id, label, tag and description.
- `HomePage` computes per-category counts, renders category filter chips and filters the recipe grid to the selected section; free-text search runs across all recipes.

## Creative Conventions

- Each recipe follows the existing schema with ingredients, alternatives, equipment, phases, preparation tasks, cooking steps and optional variants.
- Shared cooking archetypes generate consistent preparation, timing and step structures; dish-specific instructions, overrides and alerts keep the content specific.
- Fish and meat ingredients always provide plant-based replacement alternatives.
- Optional appliance variants are keyed by equipment id: `kuechenmaschine`, `airfryer`, `dampfgarer`, `sousvide` and `plancha`.
- Generated illustrations are SVGs under `public/media/recipes/<id>.svg` in the same visual language as the seed images.

## Equipment Catalog

- `public/data/equipment.json` uses generic names only.
- `kuechenmaschine` is `Küchenmaschine mit Kochfunktion`; additional devices are `dampfgarer`, `sousvide` and `plancha`.
- Recipe variants reference these ids and are validated against the catalog.

## Food Compiler Extensions

- Pizza, Pasta, Bowl, Salad, Curry, Belegte Brote and Sushi gain additional slot options, presets and replacement alternatives.
- `brot-backen` adds slots for flour, leavening, additions and shape; shape options omit the base shaping step and contribute their own shaping step.
- Compiler validation runs for all ten compiler recipes and compilation is tested with default selections.

## Verification

- `npm run typecheck` and `npm run build` verify the app.
- `npm test` validates schema, media, category counts, diet distribution, alternatives, brand neutrality, pizza dough steps, bread compiler and compiler compilation.

## Vegetarian Base Ingredients, Equipment and Kimchi

- `public/data/editor/ingredients.json` extends the seed database with detailed German entries for vegetarian base ingredients, including preparation, storage, stock, freshness, cooling, nutrition, allergies, background and tags.
- The seed version in `public/data/editor/version.json` advances so existing editor databases merge the new entries automatically.
- `public/data/equipment.json` adds generic entries for preparation and multifunction tools without brand names.
- `public/data/recipes/as-kimchi.json` is listed in `index.json`, uses `public/media/recipes/as-kimchi.png`, and carries the `Asiatische Küche` and `Vegetarisch` tags.

## Dietary Flags and Hygiene Data

- Every ingredient in `public/data/editor/ingredients.json` carries boolean `vegan`, `vegetarian`, `halal` and `kosher` flags; every recipe ingredient and compiler option ingredient in `public/data/recipes/` carries the same flags.
- Sub-recipe reference ingredients derive their flags from the referenced base recipe ingredients.
- Classification is conservative: plant foods confirm all four flags; animal products, alcohol, pork, shellfish and conventional animal-rennet cheeses are flagged according to the policy in the dietary filters decisions.
- Every equipment entry in `public/data/equipment.json` carries a German `hygiene` note; the catalog root carries `hygieneRules` with general kitchen hygiene best practices.
- `public/data/editor/version.json` advances the seed version so editor databases merge the flags and hygiene notes.

## Recipe Adaptation to Reference Data

- Existing recipe ingredient entries carry `catalogId` references to matching seed database entries, including name-specific mappings for paprika grades, pepper varieties, rice and potato types, feta varieties, tomatoes, herbs and spices.
- Compiler option ingredients receive the same catalog references.
- Equipment lists keep optional accessories only where the recipe content justifies them: `schuessel` for mixing, dough, dressing or marinade tasks, `knoblauchpresse` for pressed garlic, `gewuerzmuehle` for freshly ground pepper or peppercorns, `moerser` for crushing, `muskatreibe` for nutmeg, `zitruspresse` for citrus juice, `kartoffelpresse` for mashed potatoes, and one suitable blender or stick blender for puréed dishes.
- Variant appliances (`kuechenmaschine`, `airfryer`, `dampfgarer`, `sousvide`, `plancha`) appear only when the recipe or a compiler option provides a matching step variant. Equipment ids referenced by steps or preparation tasks are declared on the recipe, including `mixer` for the dosa batter and measuring cups where liquid volumes are measured.
- `tests/recipeContent.test.ts` checks that all referenced catalog ids exist in the ingredient seed database, that every seed ingredient is used by at least one recipe or compiler option, and that equipment referenced by steps and preparation is declared and covered by the recipe equipment set.

## Additional Cuisines and Ingredients

- `recipeCategories` in `src/lib/recipes.ts` adds `african`, `arabic`, `southeast-asian` and `world` entries with their German tags and descriptions.
- `public/data/editor/ingredients.json` adds 70 entries across `Gewürze & Würzmittel`, `Hülsenfrüchte & Vorrat`, `Salat & Blattgemüse`, `Gemüse`, `Konserven & Vorrat`, `Getreide & Backzutaten` and `Kräuter`, including new pepper, lentil, salad and vegetable varieties with German usage notes.
- `public/data/editor/version.json` advances the seed version so editor databases merge the new ingredient entries.
- New recipes carry matching `catalogId` references, replacement alternatives for fish and meat ingredients and generated pixel-art previews under `public/media/recipes/`.
- `tests/recipeContent.test.ts` requires at least 20 recipes for each regional category and the 3/4 vegetarian and 1/4 fish or meat balance, and verifies that every seed ingredient is referenced by at least one recipe.

## Everyday Dishes, Indian Variants and Bowl Ingredients

- `public/data/recipes/` adds German soups and stews (`de-moehreneintopf`, `de-kartoffelsuppe`, `de-gruenkohleintopf`, `de-wirsingeintopf`), `de-mettigel`, `de-heringssalat`, `de-matjessalat`, world classics and Mexican dishes (`wk-amerikanisch-smash-burger`, `wk-amerikanisch-pancakes`, `wk-mexikanisch-tortillas`, `wk-mexikanisch-quesadillas`, `wk-mexikanisch-quesadillas-haehnchen`, `wk-mexikanisch-burritos`, `wk-mexikanisch-enchiladas`, `wk-mediterran-fenchel-red-snapper`), `it-lasagne-schwarzbrot`, Indian Korma/Kadai/Palak variants and the `couscous-salat` Food Compiler.
- `public/data/editor/ingredients.json` adds Paneer, Cashewkerne, Mett, Matjes, Heringsfilet, Red Snapper, Schwarzbrot, Weizentortilla, Rote Bete, Mango, Sprossen and karamellisierte Zwiebeln with dietary flags and German usage notes; `public/data/editor/version.json` advances the seed version.
- `bowl.json` and `salad.json` extend their vegetable slots and presets with geraspelte Rote Bete, Mango, Avocado, Sprossen, karamellisierte Zwiebeln and Mais; compiler option ingredients reference the new catalog entries.
- New recipe illustrations are generated incrementally via `npm run pixel-previews -- --only <ids>` and stored as pixel-art PNGs.
