# Spec: Recipe Content

## Purpose

Kochcraft ships a broad, German-language recipe collection that spans twelve regional and classic cuisine categories plus a dedicated bread baking section, so the catalog offers everyday variety, clearly tagged categories and vegetarian-friendly alternatives.

## Goals

- Provide at least 20 recipes for each requested cuisine category: German classics, Italian evergreens, French classics, Asian, Indian, British, Greek, Baltic/Nordic, African, Arabic and Southeast Asian.
- Provide 10 recipes for the world classics category.
- Keep every cuisine category at roughly three quarters vegetarian recipes and one quarter fish or meat recipes.
- Offer replacement alternatives for fish and meat whenever a dish can be prepared without them.
- Dedicate a distinct section to bread baking with a Food Compiler base recipe and varied bread recipes.
- Consider air fryer, multifunction kitchen machine with cooking function, steamer, sous-vide, plancha, teppan, gas grill, charcoal grill, whisk, hand mixer, bread slicing machine and moulinette in equipment lists, optional step variants and recipe flow variants.
- Keep all brand names out of recipe content and the equipment catalog.
- Use ingredients that can be bought in Germany and expand pepper, lentil, salad and vegetable varieties with every entry used in at least one recipe.

## Scope

In scope: recipe JSON content, category tags and category navigation, media illustrations, bread baking section, pizza dough preparation steps, replacement alternatives, Food Compiler seed options and presets, equipment catalog and variants, expanded ingredient database for German-sourced varieties.

Out of scope: own food photographs, external recipe feeds, user-generated recipes, and new cooking-flow behavior.

## Functional Requirements

### Cuisine categories

- Each of the eleven regional cuisine categories contains at least 20 recipes; `Weltklassiker` contains 10 recipes.
- Every recipe carries its category as the first tag and its diet as the second tag.
- About three quarters of recipes in each cuisine category are vegetarian; about one quarter contain fish or meat.
- Fish and meat ingredients list plant-based replacement alternatives where the dish allows it.

### Bread baking section

- A dedicated `Brot backen` category offers a set of bread recipes from basic yeasted dough to sourdough, flatbreads, pretzels and specialty loaves.
- A compiler bread recipe lets users choose flour, leavening, additions and shape, including appliance variants.

### Pizza dough

- The Pizza compiler recipe explains yeast activation, kneading, resting time and shaping as explicit cooking steps.

### Appliances and techniques

- Recipes consider air fryer, kitchen machine with cooking function, steamer, sous-vide and plancha as optional equipment where suitable.
- Step variants and recipe flow variants adapt instructions, steps and phases when a matching device is selected; plancha and teppan cover pan recipes, air fryer covers oven dishes, the kitchen machine with cooking function merges soup, curry and risotto steps, and grills cover grilled dishes.
- Equipment names are generic and contain no brand names.

### Food Compiler

- Existing compiler recipes gain options and presets that match the expanded content, including cuisine-specific sauces, toppings, fillings and sides.
- Compiler options inherit replacement alternatives for fish and meat ingredients.

### Egg basics

- The German classics provide Spiegelei, Rührei, Omelett, Weichgekochtes Ei and Hartgekochtes Ei as standalone basic recipes.
- The Asian cuisine provides Tamagoyaki (Tamago) as a Japanese rolled omelette side dish.
- Each egg recipe includes German step instructions, timing, equipment, dietary flags and an incrementally generated realistic editorial preview.

### Tandoori dishes

- The Indian cuisine provides Tandoori Chicken with bone-in chicken marinated in spiced yogurt and cooked in the oven, with step and flow variants for the air fryer, gas grill and charcoal grill.
- Tandoori Paneer offers the vegetarian counterpart with paneer, bell pepper and red onion and the same appliance variants.
- Vegetarian Indian companions Aloo Paratha, Chana Chaat and Dal Palak keep the Indian category at roughly three quarters vegetarian recipes.
- Every new recipe includes step instructions, timing, equipment, dietary flags, step tests where applicable and an incrementally generated realistic editorial preview.

### Regional German, North Sea and camping dishes

- Sülzen and Terrinen are available as meat and vegetarian versions.
- Westphalian, Bavarian, North German, Frisian, Thuringian and Saxon regional dishes are represented in the German classics, with Pumpernickel in the bread section.
- North Sea dishes from Sylt and Norderney cover a Krabbensalat and a Fischsuppe.
- Quick camping dishes are available under `Blitzschnell` with dedicated camping stove and camping cookware equipment.
- Every new recipe includes step instructions, timing, equipment, dietary flags and an incrementally generated realistic editorial preview.

## Success Criteria

- Every requested cuisine category shows at least 20 recipes in the catalog filter; `Weltklassiker` shows 10 recipes.
- Each cuisine category provides a vegetarian share of about 3/4 and a fish or meat share of about 1/4.
- Selecting `Brot backen` shows the bread baking section with its compiler recipe.
- All recipes and compiler recipes validate against the equipment catalog and reference existing images.
- Ticking kitchen machine, air fryer, steamer, sous-vide or plancha in the equipment screen unlocks matching step variants where provided.
- No brand names appear in the equipment catalog or recipe content.

### Vegetarian base ingredients and kitchen accessories

- The editor ingredient database covers the vegetarian foundation in detail: chili powders and flakes, yellow/red/white onions, shallots, spring onions and leek, garlic and its green, French and fermented variants, millet, bulgur, couscous, oat flakes, buckwheat and rice varieties, early, waxy, floury and sweet potatoes, feta from sheep, cow and goat milk, paprika grades (sweet, hot, yellow, smoked) with usage guidance, pepper varieties, coriander leaf and seed, cloves, lovage, fresh and dried rosemary, further herbs and spices, and diverse mushrooms.
- The equipment catalog includes an electric blender, mortar, garlic press, nutmeg grater, potato ricer, citrus press, juicer and spice mill alongside the existing kitchen appliances.
- A vegetarian Kimchi recipe documents ingredients, equipment, preparation, timed brining and fermentation steps and has an illustration.

### Common step tests

- Cooking and preparation steps carry common doneness tests where their instructions call for them: core temperature (`Kerntemperatur`) on meat, poultry and fish steps, volume (`Volumenprobe`) on yeast dough proofing, toothpick (`Stäbchenprobe`) on baked goods, visual doneness (`Optische Prüfung`) on browning steps, consistency (`Konsistenz prüfen`) on batters and sauces, and stiff peaks (`Steifprobe`) on whipped egg whites or cream.

### Existing recipe adaptation

- Existing recipes link their ingredients to matching entries in the ingredient reference database via `catalogId`, including compiler option ingredients.
- Existing recipes add kitchen accessories from the equipment catalog only where the recipe content justifies their use: bowl for mixing tasks, garlic press for pressed garlic, spice mill for freshly ground spices or peppercorns, mortar for crushing, nutmeg grater for nutmeg, potato ricer for mashed potatoes, citrus press for citrus juice, and blender or stick blender for puréed dishes.
- Unused accessories, redundant appliance duplicates and variant appliances without a matching step variant are omitted; equipment referenced in steps or preparation is declared on the recipe.
- Recipe validation tests verify that every referenced catalog id exists in the seed database.

### Schnitzel preparation

- Every recipe with a dedicated `Arbeitsplatz einrichten` task lists it as the first preparation task before ingredient preparation or any other preparation work, and generic `Zutaten vorbereiten` tasks do not repeat workspace setup instructions.
- Wiener Schnitzel, Hähnchenschnitzel, Sellerieschnitzel, Zucchinischnitzel and Gemüseschnitzel keep `Arbeitsplatz einrichten` as the first preparation task followed by `Panierstraße` with the Unterschritte `Flach klopfen`, `Mehlen`, `Eiern` and `Panieren`.
- Countable batch recipes such as schnitzel, meatballs, dumplings, pancakes, croquettes, rolls, tortillas and muffins carry production rates on their forming and cooking steps with item counts that match the recipe content.
- Panierstraße is the single source for breading; cooking steps cover only primary ingredient preparation where needed, heating the fat, frying and serving, without repeating the breading or a generic `Zutaten vorbereiten` task.
- Each Unterschritt carries German instructions, duration, action verb processing, ingredient and equipment references; the recipes declare the tools they use, including the Schnitzelklopfer and mixing bowl, and their phases and total times match the workflows.

### Everyday dishes, soups and curries

- The collection includes Smash Burger, American Pancakes, homemade Weizentortillas, Quesadillas with cheese and vegetables or chicken, vegetable Burritos, bean Enchiladas, `Fenchel mit Red Snapper`, Mettigel, Heringssalat with red beet, Matjessalat, and a vegetarian lasagne with a Schwarzbrot ragù.
- German soups and stews cover Erbsen-, Linsen-, Möhren-, Kartoffel-, Grünkohl- and Wirsing-Eintopf alongside Gemüseeintopf.
- The Indian section provides Dal Makhani, Palak, Tikka Masala, Korma and Kadai dishes with paneer, chicken, fish, lamb or vegetable options.
- A Couscous-Salat compiler offers roher roter Paprika or gegrillte Zucchini, Rucola, an Essig-Dressing and Feta from sheep or goat milk.
- Every new recipe ships with a realistic editorial preview image generated incrementally by the `recipe-previews` script.

### Additional cuisine dishes and bowl ingredients

- The ingredient database adds Paneer, Cashewkerne, Mett, Matjes, Heringsfilet, Red Snapper, Schwarzbrot, Weizentortilla, Rote Bete, Mango, Sprossen and karamellisierte Zwiebeln.
- The Bowl and Salat compilers offer frisch geraspelte Rote Bete, Mango, Avocado, Sprossen, karamellisierte Zwiebeln and Mais as vegetable options.

### Additional cuisines and ingredient varieties

- `Afrikanische Küche`, `Arabische Küche` and `Südostasiatische Küche` each provide at least 20 recipes with a vegetarian share of about three quarters and a fish or meat share of about one quarter.
- `Weltklassiker` provides 10 international classic recipes with the same vegetarian and fish or meat balance.
- Recipes use ingredients that can be purchased in Germany through supermarkets, Asian and African shops or well-stocked spice retailers.
- The ingredient database expands pepper varieties (`Langer Pfeffer`, `Kubebenpfeffer`, `Paradieskörner`, `Aleppo-Pfeffer`), lentil varieties (`Rote Linsen`, `Grüne Linsen`, `Belugalinsen`, `Puy-Linsen`, `Gelbe Linsen`, `Braune Linsen`, `Schwarzaugenbohnen`, `Favabohnen`), salad and leaf vegetables (`Kopfsalat`, `Römersalat`, `Rucola`, `Feldsalat`, `Eisbergsalat`, `Endivie`, `Radicchio`) and further vegetables such as aubergine, broccoli, pak choi, okra, squashes and root vegetables.
- Every ingredient in the seed database is referenced by at least one recipe ingredient or compiler option.

### Blitzschnell, Aufläufe and German/French training standards

- A `Blitzschnell` catalog category offers microwave-quick recipes, starting with `Brokkoli aus der Mikrowelle`: fresh broccoli broken into florets, rinsed and still wet in a microwave-safe lidded dish, salted and optionally buttered, cooked at 800–1000 watts for about five minutes until the lid jumps off or the broccoli is tender-crisp.
- The equipment catalog includes `Mikrowelle` and `Mikrowellengeeignetes Gefäß mit Deckel` with hygiene notes so microwave recipes appear with recipe-relevant equipment.
- An `Auflauf` Food Compiler provides noodle or potato bases, five sauce variations (Sahnesauce, Tomatensauce, Käsesauce, Béchamel, Paprika-Sahnesauce), six cheese options including plant-based grated cheese, multi-select vegetables covering broccoli, cauliflower, tomatoes, onions, mushrooms, paprika, zucchini, spinach, peas and carrots, and protein options including minced meat, chicken, ham, tofu or none, with curated presets.
- Missing German culinary-training standards are added: Bratkartoffeln, Kartoffelklöße, Sauerkraut, Gurkensalat, Apfelkuchen, Käsekuchen, Schweinebraten, Rindergulasch and Frikadellen.
- Missing French culinary-training standards are added: Omelette aux fines herbes, Soufflé au fromage, Pommes frites, Crème caramel, Gougère, Piperade, Pot-au-feu, Blanquette de veau, Bouillabaisse and Cassoulet, plus the classic sauces Velouté, Espagnole and Béarnaise as base recipes.
- The German and French categories retain their vegetarian and fish or meat balance after the additions.
- Every new recipe ships with a realistic editorial preview image generated incrementally with the `recipe-previews` script.

### Extended everyday, world and base repertoire

- The German section adds Wurzelgemüse-Eintopf, Struwen, Kartoffelsalat variations with Essig-Öl and Mayonnaise, Braunkohl mit Pinkel and Kartoffelomelett.
- The world classics add Hirtensalat, Hünkar Beğendi (vegetarisch), Ćevapčići and vegetarian Ćevapčići, Pulled Pork, Spanish Tortilla de patatas, Chili con Carne, Chili sin Carne and Süßkartoffelpommes from the air fryer.
- The Arabic section adds Dolma with minced meat and Bamya okra stew; the Indian section adds Süßkartoffel-Kichererbsen-Curry; the Asian section adds Reisblatt-Frühlingsrollen from the air fryer and Glasnudel- und Algensalat; the British section adds a classic Shepherd's Pie; the Southeast Asian section adds Bun Cha.
- Everyday recipes add Gemüsemuffins and Gemüse-Bratlinge.
- Base recipes add Garam Masala, Gemüsebrühe and separate guides to roasting sesame and pine nuts in a dry pan.
- The equipment catalog adds `Muffinform` with a hygiene note; every new recipe has an incrementally generated realistic editorial preview.
- Recipes already covered in the catalog (Frikadellen/Buletten/Köfte, Falafel, Sauerteig, Chicken Teriyaki, Ramen, Miso-Suppe, Pho, Tom Kha, Pad Thai, Sellerieschnitzel, Flammkuchen, Kartoffelpüree and the vegetarian Shepherd's Pie) stay unchanged.

### Waldorfsalat and fruit pancakes

- The German classics add Waldorfsalat with Staudensellerie, Äpfeln, Walnüssen, Mayonnaise and Sahne on Kopfsalatblättern.
- The German classics add Apfel-Pfannkuchen, Birnen-Pfannkuchen and Pflaumen-Pfannkuchen with fresh fruit, Pfannkuchenteig, Zimt and Puderzucker.
- Recipes already covered in the catalog stay unchanged.
- Every new recipe ships with a realistic editorial preview image generated incrementally with the `recipe-previews` script.

### Sill, Sanddorn, Balkan and Rentier repertoire

- The German classics add Sanddorn recipes: Sanddorn-Marmelade mit Vanille, Sanddorn-Quark mit Haferflocken, Sanddorn-Pfannkuchen and Sanddorn-Hähnchen mit Kartoffelstampf.
- The Baltic and Nordic cuisine adds Swedish sill recipes: Inlagd sill (schwedischer eingelegter Hering) and Senapssill (Senfhering).
- The Baltic and Nordic cuisine adds Rentier recipes: Poronkäristys (Rentier-Schmorfleisch) and Bidos (samischer Rentier-Eintopf).
- The Baltic and Nordic cuisine adds the vegetarian companions Pressgurka, Dillpotatis, Rödbetssallad, Sienisalaatti, Rødkål and Risgrøt so the category keeps its vegetarian and fish or meat balance.
- The world classics add typical Balkan recipes with the `Balkan` tag: Ajvar, Šopska-Salat, Prebranac, Sirnica, Punjena Paprika, Đuveč, Pljeskavica and Sarma.
- The ingredient database adds Sanddorn, Preiselbeeren and Rentierfleisch with German descriptions, dietary flags and usage notes, and the editor seed version advances.
- Every new recipe ships with a realistic editorial preview image generated incrementally with the `recipe-previews` script.

### Spanish tapas

- A `Spanische Tapas` category provides 39 Spanish tapas recipes with a roughly three quarters vegetarian share and a fish or meat share, including Albóndigas en salsa de tomate, Patatas fritas, Patatas bravas, Patatas alioli, Tortilla de patatas, Tortilla española, Pan con tomate, Pimientos de Padrón, Aceitunas, Aceitunas aliñadas, Almendras tostadas, Champiñones al ajillo, Berenjena frita, Croquetas de espinaca, Salmorejo, Ajo blanco, Ensaladilla rusa, Pisto manchego, Escalivada, Queso manchego con membrillo, Huevos rotos, Pimientos del piquillo confitados, Alcachofas al ajillo, Migas extremeñas, Espárragos a la plancha, Jamón Serrano, Jamón Ibérico, Lágrimas de pollo, Alitas de pollo, Gambas al ajillo, Pulpo a la gallega, Boquerones en vinagre, Croquetas de jamón, Chorizo al vino, Calamares fritos, Dátiles con bacon and the dips Aioli, Mojo verde and Mojo rojo.
- The ingredient database adds Spanish ingredients such as Oliven, Baguette, Sherry-Essig, Sherry, Jamón Serrano, Jamón Ibérico, Durchwachsener Speck, Chorizo, Hähnchenbrustfilet, Hähnchenflügel, Gambas, Pulpo, Calamares, Boquerones, Manchego, Membrillo, Pimientos de Padrón, Pimientos del Piquillo, Artischockenherzen, Mandeln and Mayonnaise with German descriptions, dietary flags, allergens, image prompts and reference images.
- The equipment catalog adds `Cazuela` and `Tortillapfanne` with descriptions, hygiene notes, relations and reference images.
- Every new recipe includes German instructions, timing, equipment, dietary flags, step tests where applicable and an incrementally generated preview image.

### Lachs dishes, Brokkoli-Rahmsuppe and vegetarian companions

- The German classics add Lachs im Blätterteig mit Spinat und Fetakäse, Lachsschnitzel and Lachshappen im Bierteig as fish recipes with replacement alternatives, step tests where applicable and generated preview images.
- Brokkoli Rahmsuppe joins the German classics as a creamy vegetarian soup, accompanied by Kohlrabi in Rahmsauce, Blumenkohl mit Béchamel, Grüne Bohnen in Rahmsauce mit Kartoffeln, Käse-Lauch-Suppe, Rahmspinat mit Kartoffeln and Milchreis mit Zimt und Zucker so the German category keeps its vegetarian balance.
- The ingredient database adds Lachsfilet, Blätterteig and Bier with German knowledge fields, relations, dietary flags, allergen tags and cookbook-style reference images; the editor seed version and recipes version advance.
- Every new recipe carries German instructions, timing, equipment, dietary flags, step tests where applicable and an incrementally generated realistic editorial preview.

### Christmas cookies, Krautfleckerl, base preparations and kitchen machine recipes

- The German classics add Weihnachtskekse as festive cut-out butter cookies with winter spices and powdered sugar, and Krautfleckerl as an Austrian vegetarian main dish of Fleckerln, small flat square egg noodles, with braised white cabbage and caramelized onions, without bacon or potatoes.
- Four reusable `Basisrezepte` join the base recipe category: Soffritto (onions, celery, carrots, optional parsley root and olive oil), Sofrito/Refogado with additional garlic, paprika and tomato, Suppengrün as the German version with leek and parsley root, and Mirepoix as the French version with onion, carrot and celery sweated in butter. Each base recipe provides an optional kitchen-machine step variant.
- Six recipes are authored specifically for the kitchen machine with cooking function and declare it as mandatory equipment with all weighing, chopping, mixing, stirring and cooking steps adapted to the machine: Weihnachts-Chutney, Bolognese (Pflanzlich), Feine Quarkbällchen, Kartoffelsuppe (vegetarisch), One Pot Pasta (vegetarisch) and Sauerkraut-Apfel-Auflauf (vegetarisch).
- The kitchen-machine recipes weigh ingredients with the integrated scale, chop and mix with the mixer, stir and cook at controlled temperature, and use the oven where baking or gratinating is required; Feine Quarkbällchen pulverizes the remaining sugar to powdered sugar in the machine.
- Bolognese (Pflanzlich) references `basis-soffritto` as a sub-recipe, and Kartoffelsuppe (vegetarisch) references `basis-suppengruen`.
- The ingredient database adds Quark, Puderzucker, Sauerkraut, Weißkraut, Petersilienwurzel, Sojaschnetzel and Apfel with German knowledge fields, relations, dietary flags, allergen tags and cookbook-style reference images; the editor seed version and recipes version advance.
- Every new recipe carries German instructions, timing, equipment, dietary flags, step tests where applicable and an incrementally generated realistic editorial preview.

### Search categories for kitchen machine, air fryer and cold kitchen

- The catalog defines cross-cutting search categories `Küchenmaschine (mit Kochfunktion)`, `Heißluft (Heißluftfritteuse)` and `Kalte Küche` populated through additional recipe tags.
- `Küchenmaschine` contains the six recipes with mandatory kitchen machine with cooking function plus the soup, curry and risotto recipes with a full kitchen-machine flow variant.
- `Heißluft` contains the air-fryer recipes including Süßkartoffelpommes, Reisblatt-Frühlingsrollen, Tandoori Chicken, Tandoori Paneer, Kartoffelpuffer, Flammkuchen, Pommes frites, Pakora, Samosa, Kolokithokeftedes, Tomatokeftedes, Scones, Ofengemüse mit Feta and Chinesische Frühlingsrollen.
- `Kalte Küche` contains cold salads, dips, cold tapas, Brotzeit dishes and cold desserts that need no hot equipment or cooking steps, including Bauernsalat, Hummus, Aioli, Tiramisu and Gurkensalat.
- Tagging keeps each recipe in its cuisine category and keeps the cuisine category counts and diet balance unchanged.
