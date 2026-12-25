# State: Recipe Content

Status: implemented
Approval: pending user approval

## Current State

- The new search categories `Küchenmaschine`, `Heißluft` and `Kalte Küche` are populated through secondary recipe tags on suitable recipes while every recipe keeps its primary cuisine category.
- Category labels and recipe tags use the short names `Deutsch`, `Italienisch`, `Französisch`, `Asiatisch`, `Indisch`, `Britisch`, `Griechisch`, `Spanisch`, `Baltisch`, `Afrikanisch`, `Arabisch`, `Südostasiatisch`, `Küchenmaschine` and `Heißluft`.
- The German classics add Weihnachtskekse and Krautfleckerl; four new `Basisrezepte` cover Soffritto, Sofrito/Refogado, Suppengrün and Mirepoix with optional kitchen-machine step variants.
- Six recipes require the kitchen machine with cooking function as mandatory equipment with all weighing, chopping, mixing, stirring and cooking steps adapted to it: Weihnachts-Chutney, Bolognese (Pflanzlich), Feine Quarkbällchen, Kartoffelsuppe (vegetarisch), One Pot Pasta (vegetarisch) and Sauerkraut-Apfel-Auflauf (vegetarisch); Bolognese (Pflanzlich) references `basis-soffritto` and Kartoffelsuppe (vegetarisch) references `basis-suppengruen`.
- The ingredient database adds Quark, Puderzucker, Sauerkraut, Weißkraut, Petersilienwurzel, Sojaschnetzel and Apfel with German knowledge fields, dietary flags, allergens, relations and cookbook-style reference images; `public/data/editor/version.json` advances the seed version and recipes version.
- All new recipes carry incrementally generated realistic editorial preview images under `public/media/recipes/`.
- The German classics add Lachs im Blätterteig mit Spinat und Fetakäse, Lachsschnitzel, Lachshappen im Bierteig and Brokkoli Rahmsuppe, accompanied by Kohlrabi in Rahmsauce, Blumenkohl mit Béchamel, Grüne Bohnen in Rahmsauce mit Kartoffeln, Käse-Lauch-Suppe, Rahmspinat mit Kartoffeln and Milchreis mit Zimt und Zucker so the category keeps its vegetarian balance.
- The ingredient database adds Lachsfilet, Blätterteig and Bier with German knowledge fields, dietary flags, allergens, relations and cookbook-style reference images; `public/data/editor/version.json` advances the seed version and recipes version.
- All new recipes carry incrementally generated realistic editorial preview images under `public/media/recipes/`.
- Recipes with a dedicated `Arbeitsplatz einrichten` task list it as the first preparation task and generic `Zutaten vorbereiten` descriptions no longer repeat workspace setup.
- Wiener Schnitzel, Hähnchenschnitzel, Sellerieschnitzel, Zucchinischnitzel and Gemüseschnitzel list `Arbeitsplatz einrichten` first and `Panierstraße` second with the Unterschritte `Flach klopfen`, `Mehlen`, `Eiern` and `Panieren`, complete with instructions, durations, processings and ingredient and equipment references; no generic `Zutaten vorbereiten` task or duplicate breading steps remain, and phases and total times match each workflow.
- Countable batch recipes carry production rates on forming and cooking steps with item counts and timings matching their durations.
- The `Spanisch` category provides 39 tapas recipes from Albóndigas and Patatas fritas to Gambas al ajillo, Pulpo a la gallega and Dátiles con bacon, plus the `Tapas-Platte` Food Compiler; the ingredient database adds 21 Spanish ingredients and the equipment catalog adds `Cazuela` and `Tortillapfanne`, all with generated reference images and previews.
- The Indian cuisine adds Tandoori Chicken and Tandoori Paneer with spiced yogurt marinade, oven base and air fryer, gas grill and charcoal grill variants, plus the vegetarian companions Aloo Paratha, Chana Chaat and Dal Palak; all five carry incrementally generated realistic editorial preview images and keep the Indian category at roughly three quarters vegetarian recipes.
- The German classics add Sülzen (Schweine-, Gemüsesülze), Terrinen (Leber-, Gemüsetterrine), Westphalian dishes (Töttchen, Pfefferpotthast, Pickert), Bavarian dishes (Obatzter, Weißwurst, Dampfnudeln), North German and Frisian dishes (Labskaus, Birnen, Bohnen und Speck, Graupensuppe, Friesische Bohnensuppe, Friesischer Buchweizenpfannkuchen), Thuringian dishes (Thüringer Klöße, Rostbratwurst), Saxon dishes (Quarkkeulchen, Dresdner Stollen) and North Sea dishes (Sylter Krabbensalat, Norderneyer Fischsuppe); Pumpernickel joins the bread section and quick camping dishes join `Blitzschnell`. The equipment catalog adds `Campingkocher` and `Campinggeschirr`, and the seed version advances.
- The German classics add Spiegelei, Rührei, Omelett, Weichgekochtes Ei and Hartgekochtes Ei, and the Asian cuisine adds Tamagoyaki (Tamago), each with incrementally generated realistic editorial preview images.
- The German classics add Sanddorn-Marmelade mit Vanille, Sanddorn-Quark mit Haferflocken, Sanddorn-Pfannkuchen and Sanddorn-Hähnchen mit Kartoffelstampf.
- The Baltic and Nordic cuisine adds Inlagd sill, Senapssill, Poronkäristys, Bidos, Pressgurka, Dillpotatis, Rödbetssallad, Sienisalaatti, Rødkål and Risgrøt.
- The world classics add Ajvar, Šopska-Salat, Prebranac, Sirnica, Punjena Paprika, Đuveč, Pljeskavica and Sarma with the `Balkan` tag.
- The ingredient database adds Sanddorn, Preiselbeeren and Rentierfleisch with dietary flags and German usage notes; `public/data/editor/version.json` advances the seed version.
- All new recipes carry incrementally generated realistic editorial preview images under `public/media/recipes/`.

## Existing State

- Twelve regional cuisine categories provide recipes with concise names: Deutsch, Italienisch, Französisch, Asiatisch, Indisch, Britisch, Griechisch, Spanisch, Baltisch, Afrikanisch, Arabisch and Südostasiatisch; Weltklassiker provides 10 recipes.
- Each cuisine category carries roughly 3/4 vegetarian recipes and 1/4 fish or meat recipes with replacement alternatives.
- The ingredient database adds German-available pepper, lentil, salad and vegetable varieties; every seed ingredient is used in at least one recipe or compiler option.
- The home screen offers category filters and a dedicated `Brot backen` section with twelve bread recipes, including the `Hefebrot Grundrezept` Food Compiler.
- Pizza includes explicit dough preparation steps for yeast, kneading, rising, shaping and baking.
- Equipment catalog uses generic names and covers air fryer, kitchen machine with cooking function, steamer, sous-vide, plancha, teppan, gas grill, charcoal grill, whisk, hand mixer, bread slicing machine and moulinette; kitchen-machine flow variants cover Béchamel, Velouté, Espagnole, Béarnaise and Hollandaise in addition to soups, curries and risotto.
- Recipe variants cover plancha and teppan on pancakes, potato fritters and pan dishes, air fryer on oven dishes including phase adjustments, kitchen machine with cooking function flow merges for Kürbissuppe, Kichererbsen-Curry, Linsensuppe and Risotto alla Milanese, gas and charcoal grill for steak, Rostbratwurst, Souvlaki, Gyros and Pljeskavica, and teppan on Okonomiyaki, Tortillas, Quesadillas and stir-fried dishes.
- Existing Food Compiler recipes are extended with cuisine-specific options and presets; the bread compiler and the Flammkuchen compiler with typical savoury toppings are available.
- Recipe previews are realistic editorial WebP images under `public/media/recipes/`, generated incrementally with the `recipe-previews` script from deterministic per-dish prompts and special recipe overrides.
- The collection includes Smash Burger, American Pancakes, homemade Weizentortillas, Quesadillas, Burritos, Enchiladas, `Fenchel mit Red Snapper`, Mettigel, Heringssalat, Matjessalat, a vegetarian Schwarzbrot-Lasagne, Möhren-, Kartoffel-, Grünkohl- and Wirsing-Eintopf, a Couscous-Salat compiler, and Korma, Kadai and Palak variants with paneer, chicken, fish, lamb or Tofu/Gemüse.
- The ingredient database adds Paneer, Cashewkerne, Mett, Matjes, Heringsfilet, Red Snapper, Schwarzbrot, Weizentortilla, Rote Bete, Mango, Sprossen and karamellisierte Zwiebeln; the Bowl and Salat compilers expose geraspelte Rote Bete, Mango, Avocado, Sprossen, karamellisierte Zwiebeln and Mais.
- Tests validate all recipes, category counts and diet mix, alternatives, brand neutrality, pizza dough steps and the bread compiler.
- The ingredient database covers vegetarian base ingredients in detail (chili, paprika grades, onions and alliums, grains, potato types, feta varieties, peppers, herbs, spices and mushrooms) with German usage guidance; equipment adds electric blender, mortar, garlic press, nutmeg grater, potato ricer, citrus press, juicer and spice mill.
- A vegetarian Kimchi recipe with ingredients, equipment, step timing and illustration is included.
- Existing recipes and compiler option ingredients link to ingredient database entries via `catalogId`; recipe equipment lists include only tools and accessories that the recipe content actually uses, and variant appliances match declared step variants.
- All catalog ingredients and all recipe and compiler option ingredients carry vegan, vegetarian, halal and kosher flags; all equipment entries carry hygiene notes and the catalog provides general hygiene rules.
- A `Blitzschnell` category provides `Brokkoli aus der Mikrowelle` with the microwave and microwave-safe lidded dish added to the equipment catalog.
- An `Auflauf` Food Compiler configures noodle or potato bases, five sauces, six cheeses, ten vegetables and protein options with presets and guidance.
- German and French culinary-training standards are complemented by Bratkartoffeln, Kartoffelklöße, Sauerkraut, Gurkensalat, Apfelkuchen, Käsekuchen, Schweinebraten, Rindergulasch, Frikadellen, Omelette aux fines herbes, Soufflé au fromage, Pommes frites, Crème caramel, Gougère, Piperade, Pot-au-feu, Blanquette de veau, Bouillabaisse, Cassoulet and the classic sauces Velouté, Espagnole and Béarnaise.
- All new recipes have incrementally generated realistic editorial preview images.
- Extended repertoire adds Wurzelgemüse-Eintopf, Struwen, Kartoffelsalat Essig-Öl and Mayonnaise, Braunkohl mit Pinkel, Kartoffelomelett, Hirtensalat, Hünkar Beğendi, Ćevapčići (meat and vegetarian), Pulled Pork, Tortilla de patatas, Chili con/sin Carne, Süßkartoffelpommes, Dolma, Bamya, Süßkartoffel-Kichererbsen-Curry, Reisblatt-Frühlingsrollen, Glasnudel- und Algensalat, classic Shepherd's Pie, Bun Cha, Gemüsemuffins, Gemüse-Bratlinge, Garam Masala, Gemüsebrühe and separate guides for roasting sesame and pine nuts in a dry pan.
- Equipment catalog includes `Muffinform`; all regional categories retain their vegetarian and fish or meat balance.
- The German classics add Waldorfsalat, Apfel-Pfannkuchen, Birnen-Pfannkuchen and Pflaumen-Pfannkuchen with step timing, equipment, dietary flags and incrementally generated realistic editorial preview images.

## Open Questions

- Whether real photographs should replace the generated editorial previews later.

## Next Steps

- Review generated recipes and refine individual dishes or presets on request.
