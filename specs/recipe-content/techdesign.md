# Technical Design: Recipe Content

## Data and Categorization

- Recipes live as JSON files under `public/data/recipes/` and are listed in `index.json`.
- The first tag names the category: `Deutsch`, `Italienisch`, `Französisch`, `Asiatisch`, `Indisch`, `Britisch`, `Griechisch`, `Spanisch`, `Baltisch`, `Afrikanisch`, `Arabisch`, `Südostasiatisch`, `Brot backen` or `Weitere Rezepte`.
- The second tag names the diet: `Vegetarisch`, `Fleisch` or `Fisch`.
- `recipeCategories` and `recipeCategory()` in `src/lib/recipes.ts` map recipe tags to category objects with id, label, tag and description; the first recipe tag determines the primary category, while `recipeMatchesCategory()` matches secondary cross-cutting tags.
- `HomePage` computes per-category counts, renders category filter chips and filters the recipe grid to the selected section; free-text search runs across all recipes.

## Creative Conventions

- Each recipe follows the existing schema with ingredients, alternatives, equipment, phases, preparation tasks, cooking steps and optional variants.
- Shared cooking archetypes generate consistent preparation, timing and step structures; dish-specific instructions, overrides and alerts keep the content specific.
- Fish and meat ingredients always provide plant-based replacement alternatives.
- Optional appliance variants are keyed by equipment id: `kuechenmaschine`, `airfryer`, `dampfgarer`, `sousvide` and `plancha`.
- Recipe previews are 768x576 WebP files under `public/media/recipes/<id>.webp`, rendered at 1024x768 with local ComfyUI FLUX.1 Krea Dev fp8 (20 steps, cfg 1, Euler, simple, deterministic per-recipe seed) and resized and converted with `sharp`.
- `scripts/generate-recipe-previews.mjs` builds prompts deterministically from recipe title and description without LLM calls: dough recipes use a raw-dough prompt, `basis-` recipes a bowl prompt, other dishes select plate, bowl or cutting board by dish type, and `scripts/recipe-preview-overrides.json` holds explicit prompts for compiler and special recipes. Prompts exclude text, labels and watermarks and request the finished dish without extra garnishes or props.

## Equipment Catalog

- `public/data/equipment.json` uses generic names only.
- `kuechenmaschine` is `Küchenmaschine mit Kochfunktion`; additional devices are `dampfgarer`, `sousvide` and `plancha`.
- Recipe variants reference these ids and are validated against the catalog.

## Food Compiler Extensions

- Pizza, Pasta, Bowl, Salad, Curry, Belegte Brote and Sushi gain additional slot options, presets and replacement alternatives.
- `brot-backen` adds slots for flour, leavening, additions and shape; shape options omit the base shaping step and contribute their own shaping step.
- Compiler validation runs for all twelve compiler recipes and compilation is tested with default selections.
- `de-flammkuchen` is a Food Compiler with a multi-select `belag` slot for Zwiebeln, Lauch, Speck, Räucherlachs and Kartoffeln, plus presets for Speck & Zwiebeln, Lauch & Speck, Räucherlachs, Lauch & Kartoffeln and Zwiebeln.

## Verification

- `npm run typecheck` and `npm run build` verify the app.
- `npm test` validates schema, media, category counts, diet distribution, alternatives, brand neutrality, pizza dough steps, bread compiler and compiler compilation.

## Vegetarian Base Ingredients, Equipment and Kimchi

- `public/data/editor/ingredients.json` extends the seed database with detailed German entries for vegetarian base ingredients, including preparation, storage, stock, freshness, cooling, nutrition, allergies, background and tags.
- The seed version in `public/data/editor/version.json` advances so existing editor databases merge the new entries automatically.
- `public/data/equipment.json` adds generic entries for preparation and multifunction tools without brand names.
- `public/data/recipes/as-kimchi.json` is listed in `index.json`, uses `public/media/recipes/as-kimchi.webp`, and carries the `Asiatisch` and `Vegetarisch` tags.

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
- New recipes carry matching `catalogId` references, replacement alternatives for fish and meat ingredients and generated realistic editorial previews under `public/media/recipes/`.
- `tests/recipeContent.test.ts` requires at least 20 recipes for each regional category and the 3/4 vegetarian and 1/4 fish or meat balance, and verifies that every seed ingredient is referenced by at least one recipe.

## Everyday Dishes, Indian Variants and Bowl Ingredients

- `public/data/recipes/` adds German soups and stews (`de-moehreneintopf`, `de-kartoffelsuppe`, `de-gruenkohleintopf`, `de-wirsingeintopf`), `de-mettigel`, `de-heringssalat`, `de-matjessalat`, world classics and Mexican dishes (`wk-amerikanisch-smash-burger`, `wk-amerikanisch-pancakes`, `wk-mexikanisch-tortillas`, `wk-mexikanisch-quesadillas`, `wk-mexikanisch-quesadillas-haehnchen`, `wk-mexikanisch-burritos`, `wk-mexikanisch-enchiladas`, `wk-mediterran-fenchel-red-snapper`), `it-lasagne-schwarzbrot`, Indian Korma/Kadai/Palak variants and the `couscous-salat` Food Compiler.
- `public/data/editor/ingredients.json` adds Paneer, Cashewkerne, Mett, Matjes, Heringsfilet, Red Snapper, Schwarzbrot, Weizentortilla, Rote Bete, Mango, Sprossen and karamellisierte Zwiebeln with dietary flags and German usage notes; `public/data/editor/version.json` advances the seed version.
- `bowl.json` and `salad.json` extend their vegetable slots and presets with geraspelte Rote Bete, Mango, Avocado, Sprossen, karamellisierte Zwiebeln and Mais; compiler option ingredients reference the new catalog entries.
- New recipe previews are generated incrementally via `npm run recipe-previews -- --only <ids>` and stored as realistic editorial WebP images.

## Blitzschnell, Auflauf Compiler and Training Standards

- `src/lib/recipes.ts` adds the `blitzschnell` category mapped to the `Blitzschnell` tag.
- `public/data/equipment.json` adds `mikrowelle` (`Mikrowelle`) and `mikrowellengeschirr` (`Mikrowellengeeignetes Gefäß mit Deckel`) with hygiene notes; `public/data/editor/version.json` advances the seed version.
- `public/data/recipes/blitzschnell-brokkoli.json` uses the microwave and microwave-safe lidded dish, with optional butter and the 800–1000 watt, five-minute rule.
- `public/data/recipes/auflauf.json` is a Food Compiler with slots `base` (Nudeln, Kartoffeln), `sauce` (Sahnesauce, Tomatensauce, Käsesauce, Béchamel, Paprika-Sahnesauce), `cheese` (Gouda, Emmentaler, Gruyère, Mozzarella, Feta, Pflanzlicher Reibekäse), `vegetables` (multi-select of ten vegetables) and `protein` (Ohne Fleisch, Hackfleisch, Hähnchenbrust, Schinkenwürfel, Tofu), plus presets and guidance. Käsesauce and Béchamel reference the existing base recipes.
- German standards: `de-bratkartoffeln`, `de-kartoffelkloesse`, `de-sauerkraut`, `de-gurkensalat`, `de-apfelkuchen`, `de-kaesekuchen` (with `basis-muerbeteig`), `de-schweinebraten`, `de-rindergulasch`, `de-frikadellen`.
- French standards: `fr-omelette-fines-herbes`, `fr-souffle-au-fromage`, `fr-pommes-frites`, `fr-creme-caramel`, `fr-gougere`, `fr-piperade`, `fr-pot-au-feu`, `fr-blanquette-de-veau`, `fr-bouillabaisse`, `fr-cassoulet`.
- Base sauces: `basis-sauce-veloute`, `basis-sauce-espagnole`, `basis-sauce-bearnaise`.
- `tests/recipeContent.test.ts` excludes the quick category from the cuisine minimum-count rule and checks the Blitzschnell/microwave setup and the Auflauf compiler slots; `tests/foodCompiler.test.ts` expects twelve seed compilers.
- All new WebP previews are generated incrementally with `npm run recipe-previews -- --only <ids>` into `public/media/recipes/`.

## Extended Everyday, World and Base Recipes

- German additions: `de-wurzelgemuese-eintopf`, `de-struwen`, `de-kartoffelsalat-essig-oel`, `de-kartoffelsalat-mayonnaise`, `de-braunkohl-mit-pinkel`, `de-kartoffelomelett`.
- World additions: `wk-tuerkisch-hirtensalat`, `wk-tuerkisch-huenkar-begendi`, `wk-balkan-chevapcici`, `wk-balkan-chevapcici-veg`, `wk-amerikanisch-pulled-pork`, `wk-spanisch-tortilla-de-patatas`, `wk-amerikanisch-chili-con-carne`, `wk-amerikanisch-chili-sin-carne`, `wk-suesskartoffelpommes`.
- Other cuisine additions: `ar-dolma-hackfleisch`, `ar-bamya-okra`, `in-suesskartoffel-kichererbsen-curry`, `as-reisblatt-fruehlingsrollen`, `as-glasnudel-algensalat`, `uk-shepherds-pie`, `sea-vietnam-bun-cha`, `gemuese-muffins`, `gemuese-bratlinge`.
- Base additions: `basis-garam-masala`, `basis-gemuesebruehe`, `basis-sesam-roesten`, `basis-pinienkerne-roesten`.
- `public/data/equipment.json` adds `muffinform` with a hygiene note; `public/data/editor/version.json` advances the seed version.
- Air fryer recipes (`as-reisblatt-fruehlingsrollen`, `wk-suesskartoffelpommes`) declare `airfryer` as mandatory equipment.
- All new recipes use realistic editorial WebP previews generated incrementally with `npm run recipe-previews -- --only <ids>`.

## Waldorfsalat and Fruit Pancakes

- German additions: `de-waldorfsalat`, `de-apfel-pfannkuchen`, `de-birnen-pfannkuchen`, `de-pflaumen-pfannkuchen`.
- The recipes reference existing seed ingredients such as `sellerie-stange`, `walnuss`, `kopfsalat`, `sahne`, `weizenmehl`, `milch`, `eier`, `butter`, `zucker`, `backpulver`, `zimt` and `honig` via `catalogId`; fresh fruit, lemon, mayonnaise, vanilla sugar and powdered sugar are recipe ingredients without a seed entry.
- All four WebP previews are generated incrementally with `npm run recipe-previews -- --only <ids>` into `public/media/recipes/`.

## Sill, Sanddorn, Balkan and Rentier Repertoire

- German additions: `de-sanddorn-marmelade`, `de-sanddorn-quark`, `de-sanddorn-pfannkuchen`, `de-sanddorn-haehnchen`.
- Baltic and Nordic additions: `ba-schweden-inlagd-sill`, `ba-schweden-senapssill`, `ba-finnland-poronkaeristys`, `ba-schweden-bidos`, `ba-schweden-pressgurka`, `ba-schweden-dillpotatis`, `ba-schweden-roedbetssallad`, `ba-finnland-sienisalaatti`, `ba-daenemark-roedkaal`, `ba-norwegen-risgroet`.
- World additions: `wk-balkan-ajvar`, `wk-balkan-sopska-salat`, `wk-balkan-prebranac`, `wk-balkan-sirnica`, `wk-balkan-punjena-paprika`, `wk-balkan-djuvec`, `wk-balkan-pljeskavica`, `wk-balkan-sarma`.
- `public/data/editor/ingredients.json` adds `sanddorn`, `preiselbeeren` and `rentier` with full German knowledge fields and dietary flags; `public/data/editor/version.json` advances the seed version so editor databases merge the entries.
- Fish and meat ingredients carry replacement alternatives; ingredient catalog references point to the seed database where matching entries exist.
- All new WebP previews are generated incrementally with `npm run recipe-previews -- --only <ids>` into `public/media/recipes/`.

## Egg Basics

- German additions: `de-spiegelei`, `de-ruehrei`, `de-omelett`, `de-weichgekochtes-ei`, `de-hartgekochtes-ei`.
- Asian addition: `as-japanisch-tamagoyaki`.
- Recipes reference existing seed ingredients (`eier`, `butter`, `milch`, `schnittlauch`, `salz`, `pfeffer-schwarz`, `sojasauce`, `zucker`, `olivenoel` where matching) and non-seed ingredients such as Mirin and neutral oil without a catalog id where needed.
- Boiled egg recipes use the `topf`, `herd` and `schoepfer` equipment with an in-step background timer for the cooking time.
- All six WebP previews are generated incrementally with `npm run recipe-previews -- --only <ids>` into `public/media/recipes/`.

## Regional German, North Sea and Camping Repertoire

- Sülzen: `de-schweine-suelze` (Fleisch), `de-gemuese-suelze` (Vegetarisch).
- Terrinen: `de-leber-terrine` (Fleisch), `de-gemuese-terrine` (Vegetarisch).
- Westfälisch: `de-toettchen`, `de-westfaelischer-pfefferpotthast`, `de-westfaelischer-pickert`, `de-westfaelischer-pumpernickel` (Brot backen).
- Bayerisch: `de-obatzter`, `de-weisswurst`, `de-bayrische-dampfnudeln`.
- Norddeutsch und friesisch: `de-labskaus`, `de-birnen-bohnen-und-speck`, `de-norddeutsche-graupensuppe`, `de-friesische-bohnensuppe`, `de-friesischer-buchweizenpfannkuchen`.
- Thüringer und sächsisch: `de-thueringer-kloesse`, `de-thueringer-rostbratwurst`, `de-saechsische-quarkkeulchen`, `de-dresdner-stollen`.
- Nordsee: `de-sylter-krabbensalat`, `de-norderneyer-fischsuppe`.
- Camping under `Blitzschnell`: `blitzschnell-camping-nudeln-mit-tomatensauce`, `blitzschnell-camping-bohnen-chili`, `blitzschnell-camping-fladenbrot`, `blitzschnell-camping-fisch-im-folienpaket`.
- `public/data/equipment.json` adds `campingkocher` and `campinggeschirr` with hygiene notes; `public/data/editor/version.json` advances the seed version so editor databases merge the entries.
- Meat and fish ingredients carry replacement alternatives; all new WebP previews are generated incrementally with `npm run recipe-previews -- --only <ids>` into `public/media/recipes/`.

## Lachs Dishes, Brokkoli-Rahmsuppe and German Vegetarian Companions

- Fish additions: `de-lachs-im-blaetterteig`, `de-lachsschnitzel`, `de-lachshappen-im-bierteig`.
- Vegetarian additions: `de-brokkoli-rahmsuppe`, `de-kohlrabi-rahmsauce`, `de-blumenkohl-bechamel`, `de-gruene-bohnen-rahmsauce`, `de-kaese-lauch-suppe`, `de-rahmspinat-kartoffeln`, `de-milchreis`.
- `public/data/editor/ingredients.json` adds `lachs`, `blaetterteig` and `bier` with full German knowledge fields, dietary flags, allergen tags, relations and unique image prompts; `public/data/editor/version.json` advances `seedVersion` and `recipesVersion`, and `src/lib/editorDatabase.ts` keeps matching fallback versions.
- Fish and meat ingredients carry replacement alternatives; the recipes reference existing catalog ingredients such as `spinat`, `feta-schaf`, `brokkoli`, `kohlrabi`, `blumenkohl`, `bohnen-gruen`, `lauch`, `kaese`, `milch`, `sahne`, `reis-rundkorn`, `zucker` and `zimt` via `catalogId`.
- `de-lachsschnitzel` uses the shared `Arbeitsplatz einrichten` and `Panierstraße` preparation structure with production rates for four cutlets; `de-lachshappen-im-bierteig` uses the fryer with a frying production rate for twenty bites.
- Cookbook-style ingredient images are generated with `npm run catalog-images -- --kind ingredient --only lachs,blaetterteig,bier` and recipe previews with `npm run recipe-previews -- --only <ids>`; `scripts/recipe-preview-overrides.json` holds dedicated prompts for all new dishes.


## Workspace setup ordering

- Seed recipes with an `arbeitsplatz-einrichten` preparation task keep it at index 0 of `preparation`; the generic `zutaten-vorbereiten` task follows without `Arbeitsfläche und Geräte bereitstellen.` in its description. A content test enforces the ordering and wording across the catalog.

## Christmas Cookies, Krautfleckerl, Base Preparations and Kitchen Machine Recipes

- Base recipe additions: `basis-soffritto`, `basis-sofrito-refogado`, `basis-suppengruen`, `basis-mirepoix`. Each is tagged `Basisrezepte`, references related recipes and provides `kuechenmaschine` step variants with optional kitchen-machine equipment.
- German classic additions: `de-weihnachtskekse` (cut-out butter cookies with production rates for 40 cookies) and `de-krautfleckerl` (Viennese square noodles with braised white cabbage).
- Kitchen-machine recipes with mandatory `kuechenmaschine`: `weihnachts-chutney`, `bolognese-pflanzlich`, `feine-quarkbaellchen`, `kartoffelsuppe-vegetarisch`, `one-pot-pasta-vegetarisch`, `sauerkraut-apfel-auflauf`. Steps reference `kuechenmaschine` with temperature, mixing and stirring states; `feine-quarkbaellchen` and `sauerkraut-apfel-auflauf` additionally declare `backofen` and `backblech`.
- Sub-recipe references: `bolognese-pflanzlich` lists `soffritto` with `subRecipeId: 'basis-soffritto'`; `kartoffelsuppe-vegetarisch` lists `suppengruen` with `subRecipeId: 'basis-suppengruen'`.
- `public/data/editor/ingredients.json` adds `quark`, `puderzucker`, `sauerkraut`, `weisskraut`, `petersilienwurzel`, `sojaschnetzel` and `apfel` with German knowledge fields, dietary flags, allergen tags, relations and unique image prompts; `public/data/editor/version.json` advances `seedVersion` and `recipesVersion`, and `src/lib/editorDatabase.ts` keeps matching fallback versions.
- Cookbook-style ingredient images are generated with `npm run catalog-images -- --kind ingredient --only quark,puderzucker,sauerkraut,weisskraut,petersilienwurzel,sojaschnetzel,apfel`; recipe previews are generated with `npm run recipe-previews -- --only <ids>`; `scripts/recipe-preview-overrides.json` holds dedicated prompts for all twelve new recipes.
