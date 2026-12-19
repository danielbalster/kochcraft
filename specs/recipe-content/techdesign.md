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
- Compiler validation runs for all eight compiler recipes and compilation is tested with default selections.

## Verification

- `npm run typecheck` and `npm run build` verify the app.
- `npm test` validates schema, media, category counts, diet distribution, alternatives, brand neutrality, pizza dough steps, bread compiler and compiler compilation.

## Vegetarian Base Ingredients, Equipment and Kimchi

- `public/data/editor/ingredients.json` extends the seed database with detailed German entries for vegetarian base ingredients, including preparation, storage, stock, freshness, cooling, nutrition, allergies, background and tags.
- The seed version in `public/data/editor/version.json` advances so existing editor databases merge the new entries automatically.
- `public/data/equipment.json` adds generic entries for preparation and multifunction tools without brand names.
- `public/data/recipes/as-kimchi.json` is listed in `index.json`, uses `public/media/recipes/as-kimchi.svg`, and carries the `Asiatische Küche` and `Vegetarisch` tags.

## Recipe Adaptation to Reference Data

- Existing recipe ingredient entries carry `catalogId` references to matching seed database entries, including name-specific mappings for paprika grades, pepper varieties, rice and potato types, feta varieties, tomatoes, herbs and spices.
- Compiler option ingredients receive the same catalog references.
- Equipment lists add optional accessories chosen from ingredient and step context: `schuessel` broadly, `knoblauchpresse` for garlic, `gewuerzmuehle` for pepper and whole spices, `moerser` for whole seeds and peppercorns, `muskatreibe` for nutmeg, `zitruspresse` for citrus, `entsafter` for juicing, `kartoffelpresse` for mashed potatoes and `blender`/`stabmixer` for puréed dishes.
- `tests/recipeContent.test.ts` checks that all referenced catalog ids exist in the ingredient seed database.
