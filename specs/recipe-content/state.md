# State: Recipe Content

Status: implemented
Approval: pending user approval

## Current State

- Eleven regional cuisine categories each provide at least 20 recipes: Deutsche Klassiker, Italienische Evergreens, Französische Klassiker, Asiatische Küche, Indische Küche, Britische Küche, Griechische Küche, Baltische & Nordische Küche, Afrikanische Küche, Arabische Küche and Südostasiatische Küche; Weltklassiker provides 10 recipes.
- Each cuisine category carries roughly 3/4 vegetarian recipes and 1/4 fish or meat recipes with replacement alternatives.
- The ingredient database adds German-available pepper, lentil, salad and vegetable varieties; every seed ingredient is used in at least one recipe or compiler option.
- The home screen offers category filters and a dedicated `Brot backen` section with twelve bread recipes, including the `Hefebrot Grundrezept` Food Compiler.
- Pizza includes explicit dough preparation steps for yeast, kneading, rising, shaping and baking.
- Equipment catalog uses generic names and covers air fryer, kitchen machine with cooking function, steamer, sous-vide and plancha.
- Existing Food Compiler recipes are extended with cuisine-specific options and presets; the bread compiler is added.
- Recipe illustrations are generated as SVG placeholders under `public/media/recipes/`.
- Tests validate all recipes, category counts and diet mix, alternatives, brand neutrality, pizza dough steps and the bread compiler.
- The ingredient database covers vegetarian base ingredients in detail (chili, paprika grades, onions and alliums, grains, potato types, feta varieties, peppers, herbs, spices and mushrooms) with German usage guidance; equipment adds electric blender, mortar, garlic press, nutmeg grater, potato ricer, citrus press, juicer and spice mill.
- A vegetarian Kimchi recipe with ingredients, equipment, step timing and illustration is included.
- Existing recipes and compiler option ingredients link to ingredient database entries via `catalogId`; recipe equipment lists include only tools and accessories that the recipe content actually uses, and variant appliances match declared step variants.
- All catalog ingredients and all recipe and compiler option ingredients carry vegan, vegetarian, halal and kosher flags; all equipment entries carry hygiene notes and the catalog provides general hygiene rules.

## Open Questions

- Whether real photographs should replace the generated SVG illustrations later.

## Next Steps

- Collect user review and approval for the expanded content, including dietary flags and hygiene data.
- Review generated recipes and refine individual dishes or presets on request.
