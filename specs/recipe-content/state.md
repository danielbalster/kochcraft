# State: Recipe Content

Status: implemented
Approval: pending user approval

## Current State

- Eight cuisine categories each provide at least 20 recipes: Deutsche Klassiker, Italienische Evergreens, Französische Klassiker, Asiatische Küche, Indische Küche, Britische Küche, Griechische Küche and Baltische & Nordische Küche.
- Each cuisine category carries roughly 3/4 vegetarian recipes and 1/4 fish or meat recipes with replacement alternatives.
- The home screen offers category filters and a dedicated `Brot backen` section with twelve bread recipes, including the `Hefebrot Grundrezept` Food Compiler.
- Pizza includes explicit dough preparation steps for yeast, kneading, rising, shaping and baking.
- Equipment catalog uses generic names and covers air fryer, kitchen machine with cooking function, steamer, sous-vide and plancha.
- Existing Food Compiler recipes are extended with cuisine-specific options and presets; the bread compiler is added.
- Recipe illustrations are generated as SVG placeholders under `public/media/recipes/`.
- Tests validate all recipes, category counts and diet mix, alternatives, brand neutrality, pizza dough steps and the bread compiler.

## Open Questions

- Whether real photographs should replace the generated SVG illustrations later.

## Next Steps

- Collect user review and approval for the expanded content.
- Review generated recipes and refine individual dishes or presets on request.
