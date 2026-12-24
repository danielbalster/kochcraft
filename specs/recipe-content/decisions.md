# Decisions: Recipe Content

## D-001: Category tags as the catalog category source

Status: Accepted

Decision: Represent categories as the first entry of recipe tags and map them in `src/lib/recipes.ts` to filterable category sections on the home screen.

Consequences: Existing recipe schema and editor stay unchanged; categories are searchable and visible on cards.

## D-002: Balanced diet mix per cuisine

Status: Accepted

Decision: Each cuisine category contains about 20 recipes with roughly 15 vegetarian recipes and 5 fish or meat recipes; fish and meat ingredients carry replacement alternatives.

Consequences: Every category offers diverse everyday cooking while staying accessible for vegetarian diets.

## D-003: Dedicated bread baking section with compiler

Status: Accepted

Decision: Add `Brot backen` as its own category section with varied breads and a `Hefebrot Grundrezept` compiler covering flour, leavening, additions and shape.

Consequences: Bread baking has a clear entry point and benefits from the existing Food Compiler flow.

## D-004: Extend Food Compiler content instead of adding new compilers for every cuisine

Status: Accepted

Decision: Enrich the existing Pizza, Pasta, Bowl, Salad, Curry, Belegte Brote and Sushi compilers with dishes and ingredients from the new content, and add one bread compiler.

Consequences: Users find cuisine-specific choices directly in the established configurators; every new option compiles through the existing validation path.

## D-005: Generic appliance names and broader technique coverage

Status: Accepted

Decision: Replace brand names with generic equipment names such as Küchenmaschine mit Kochfunktion and add generic steamer, sous-vide and plancha entries. Offer them as optional equipment with step variants.

Consequences: Content stays vendor-neutral; users with these devices get adapted instructions without forcing the equipment on others.

## D-006: Pizza dough as explicit steps

Status: Accepted

Decision: The Pizza recipe explains yeast activation, kneading, rising, shaping, topping and baking in ordered steps with optional kitchen-machine and air-fryer variants.

Consequences: The base recipe is complete for users and teaches the technique the compiler relies on.

## D-007: Vegetarian-focused reference ingredients, accessories and Kimchi

Status: Accepted

Decision: Expand the editor ingredient database with detailed vegetarian base ingredients covering chili varieties, onion and allium types, grains, potato types, feta varieties, paprika grades, pepper types, herbs, spices and mushroom varieties, including usage notes. Extend the equipment catalog with preparation and multifunction appliances such as electric blender, mortar, garlic press, nutmeg grater, potato ricer, citrus press, juicer and spice mill. Add a vegetarian Kimchi recipe with ingredients, equipment, timing and media.

Consequences: Vegetarian recipes build on a rich, searchable reference database; Kimchi is available as a standalone fermented side dish and reuses the expanded equipment catalog.

## D-008: Equipment reflects actual recipe use

Status: Accepted

Decision: Curate recipe equipment lists so accessories and appliances appear only when the recipe ingredients, instructions or step variants use them. Choose one suitable blending device where applicable, add referenced equipment such as a mixer or measuring cup to the recipe, and omit unused accessories and variant appliances without variants.

Consequences: Recipe equipment screens and cooking steps show tools that fit the dish, without unrelated accessories or duplicate appliances.

## D-009: Additional cuisine categories and German-available ingredient varieties

Status: Accepted

Decision: Add the categories `Afrikanische Küche`, `Arabische Küche`, `Südostasiatische Küche` (20 recipes each with a 3/4 vegetarian share) and `Weltklassiker` (10 recipes with an 8/2 vegetarian to fish or meat split). Expand the ingredient database with additional pepper, lentil, salad and vegetable varieties that are available in Germany, and require every ingredient in the seed database to be used in at least one recipe or compiler option.

Consequences: The catalog offers four additional browsable sections with varied dishes; ingredient entries stay practical for German shopping and no seed ingredient remains unused. The recipe content test checks category counts, the world classics minimum and full ingredient usage.

## D-010: Everyday dishes, Indian variants and bowl/salad ingredients

Status: Accepted

Decision: Extend the catalog with German soups and stews, party classics, Smash Burger, pancakes, Mexican tortilla dishes, `Fenchel mit Red Snapper`, vegetarian Schwarzbrot-Lasagne, Korma/Kadai/Palak variants with paneer, chicken, fish, lamb or vegetables, and a Couscous-Salat Food Compiler. Add matching seed ingredients for paneer, fish, meat, bread, tortillas and bowl/salad toppings; offer freshly grated Rote Bete, Mango, Sprossen, karamellisierte Zwiebeln and Mais in the Bowl and Salat compilers.

Consequences: Every new recipe has a food-compiler-compatible structure, dietary flags, alternatives for animal proteins and an incrementally generated pixel-art preview. The extra compiler recipe raises the tested compiler count to ten and all cuisines retain their vegetarian balance.

## D-011: Blitzschnell category, microwave equipment, Auflauf compiler and training standards

Status: Accepted

Decision: Add a `Blitzschnell` category with microwave broccoli as its first recipe, add `Mikrowelle` and `Mikrowellengeeignetes Gefäß mit Deckel` to the equipment catalog, add an `Auflauf` Food Compiler with noodle/potato bases, sauce, cheese, vegetable and protein slots, and fill the remaining German and French culinary-training standards with recipes and classic base sauces.

Consequences: The catalog gains a quick microwave entry point and a configurable casserole compiler while German and French sections cover core training dishes; equipment seed version advances so editor databases merge the microwave entries.

## D-012: Extended world, German, Arabic, Asian and base recipe repertoire

Status: Accepted

Decision: Add the missing requested dishes and techniques as German, world, Arabic, Indian, Asian, British, Southeast Asian, everyday and base recipes. Add the `Muffinform` equipment entry for Gemüsemuffins and keep existing duplicates unchanged.

Consequences: The catalog covers the requested recipes and variations while preserving the vegetarian and fish or meat balance in every regional category; every new recipe has an incrementally generated pixel-art preview.

## D-013: Waldorfsalat and fruit pancakes as German classics

Status: Accepted

Decision: Add Waldorfsalat, Apfel-Pfannkuchen, Birnen-Pfannkuchen and Pflaumen-Pfannkuchen as German classic recipes with German descriptions, ingredient flags, equipment, timings, preparation and cooking steps, and incremental pixel-art previews generated with the `pixel-previews` script.

Consequences: The German section covers the requested salad and fruit pancake repertoire while retaining its vegetarian and fish or meat balance.

## D-014: Sill, Sanddorn, Balkan and Rentier additions

Status: Accepted

Decision: Add Sanddorn dishes to the German classics, sill (Inlagd sill, Senapssill) and Rentier dishes (Poronkäristys, Bidos) with vegetarian Nordic companions to the Baltic and Nordic cuisine, and typical Balkan dishes to the world classics. Add Sanddorn, Preiselbeeren and Rentierfleisch to the ingredient seed database and advance the editor seed version.

Consequences: The catalog covers the requested themes while preserving the vegetarian and fish or meat balance in every regional category; every new recipe has an incrementally generated pixel-art preview.

## D-015: Egg basics as German classics and Asian side dish

Status: Accepted

Decision: Add Spiegelei, Rührei, Omelett, Weichgekochtes Ei and Hartgekochtes Ei as German classics and Tamagoyaki (Tamago) as an Asian side dish, each with German instructions, dietary flags, equipment, phases, preparation, timed steps and an incrementally generated pixel-art preview. Keep existing Omelette aux fines herbes, Kartoffelomelett, Shakshuka and Tortilla de patatas unchanged.

Consequences: The catalog covers the basic egg repertoire from fried and scrambled eggs to rolled tamago and boiled egg degrees without duplicating existing dishes; the German and Asian categories retain their vegetarian and fish or meat balance.

## D-016: Regional German classics, Sülzen, Terrinen and camping dishes

Status: Accepted

Decision: Add Sülzen (Schweinesülze, Gemüsesülze), Terrinen (Leberterrine, Gemüsetterrine), Westphalian dishes (Töttchen, Pfefferpotthast, Pickert, Pumpernickel), Bavarian dishes (Obatzter, Weißwurst, Dampfnudeln), North German and Frisian dishes (Labskaus, Birnen, Bohnen und Speck, Graupensuppe, Friesische Bohnensuppe, Friesischer Buchweizenpfannkuchen), Thuringian dishes (Thüringer Klöße, Thüringer Rostbratwurst), Saxon dishes (Sächsische Quarkkeulchen, Dresdner Stollen) and North Sea dishes (Sylter Krabbensalat, Norderneyer Fischsuppe) as German classics or bread content, plus quick camping dishes under `Blitzschnell`. Add `Campingkocher` and `Campinggeschirr` to the equipment catalog and advance the editor seed version.

Consequences: The catalog covers the requested regional German and North Sea repertoire with a preserved vegetarian balance in the German category, while camping recipes remain separated in the quick category; every new recipe carries an incrementally generated pixel-art preview.

## D-017: Realistic editorial WebP recipe previews

Status: Accepted

Decision: Replace the pixel-art preview pipeline with realistic editorial food photographs: render at 1024x768 with the existing local ComfyUI Z-Image-Turbo workflow (8 steps, cfg 1, AuraFlow shift 3) using an editorial food-photography prompt and no pixel post-processing, convert with `sharp` to 768x576 WebP (quality 80) under `public/media/recipes/<id>.webp`, and generate incrementally with the `recipe-previews` script. Recipe JSON image references point to the WebP files and the PWA precache includes WebP. Own food photographs remain a deferred input that takes precedence over generated previews when available.

Consequences: All recipe previews share a photorealistic editorial style instead of pixel art; the script is resumable per recipe, removes the pixel options, and keeps the deterministic per-recipe seed. A style LoRA is deferred until after the photoreal baseline.

## D-018: FLUX.1 Krea Dev with deterministic per-dish prompts

Status: Accepted

Decision: Render recipe previews locally with FLUX.1 Krea Dev fp8 in ComfyUI (1024x768, 20 steps, cfg 1, Euler, simple, deterministic per-recipe seed) instead of Z-Image-Turbo. Build prompts deterministically from title and description without an LLM call, with dedicated raw-dough and bowl presets, dishware choice by dish type and explicit prompt overrides in `scripts/recipe-preview-overrides.json` for compiler and special recipes. Prompts prohibit text, labels and watermarks and request the finished dish without generic garnish instructions or ingredient props.

Consequences: Previews match the actual prepared dish more closely; base recipes show dough or a bowl instead of a plated meal, compilers and special dishes use fixed prompts, and the script stays fully offline and reproducible per recipe.

## D-019: Separate roasting guides for sesame and pine nuts

Status: Accepted

Decision: Split the combined dry-pan roasting guide into `basis-sesam-roesten` and `basis-pinienkerne-roesten`, each with its own ingredients, steps, timing, preview image and related-recipe references.

Consequences: Each seed has its own focused preparation example for the `in der Pfanne rösten` processing; parent recipes link to both guides.

## D-020: Flammkuchen as Food Compiler with typical toppings

Status: Accepted

Decision: Turn `de-flammkuchen` into a Food Compiler with a multi-select `belag` slot for Zwiebeln, Lauch, Speck, Räucherlachs and Kartoffeln, plus presets for Speck & Zwiebeln, Lauch & Speck, Räucherlachs, Lauch & Kartoffeln and Zwiebeln. Keep the base dough and crème fraîche preparation uncluttered and list topping combinations as presets.

Consequences: Flammkuchen behaves like Pizza with configurable typical toppings while the vegetarian Zwiebeln variant remains the default selection; `tests/foodCompiler.test.ts` expects twelve seed compilers.

## D-021: Spanish tapas as a dedicated category

Status: Accepted

Decision: Add Spanish tapas as a dedicated `Spanische Tapas` catalog category with 30 recipes, a new `tapas` Food Compiler, 21 Spanish ingredient catalog entries and two dedicated tools (`Cazuela`, `Tortillapfanne`), keeping the category at roughly three quarters vegetarian with animal recipes tagged `Fleisch` or `Fisch`.

Consequences: Tapas are browsable as their own cuisine category with its own compiler; `tests/recipeContent.test.ts` checks the category, compiler and new equipment, and `tests/foodCompiler.test.ts` expects thirteen seed compilers.

## D-022: Panierstraße preparation for schnitzel recipes

Status: Accepted

Decision: Give Wiener Schnitzel, Hähnchenschnitzel, Sellerieschnitzel, Zucchinischnitzel and Gemüseschnitzel an explicit preparation task `Panierstraße` with the Unterschritte `Flach klopfen`, `Mehlen`, `Eiern` and `Panieren`, each with German description, duration, processing, ingredient and equipment references. Declare the Schnitzelklopfer and mixing bowl on the recipes.

Consequences: Preparation checklist, time plan and assistants show the breading work as one grouped preparation task with four non-transferable substeps, while the existing cooking steps remain unchanged.

## D-023: Clean schnitzel workflow without duplicate preparation

Status: Accepted

Decision: In all five schnitzel recipes, `Arbeitsplatz einrichten` is the first preparation task and `Panierstraße` is the second. The generic `Zutaten vorbereiten` preparation task is removed. Cooking steps no longer repeat klopfen, mehlen, eiern or panieren; they keep only the primary ingredient preparation where needed, heating the fat, frying the already breaded pieces and serving. Phases, total times, equipment declarations, descriptions and serving ingredients match the cleaned workflow, and the mixing bowl is mandatory.

Consequences: Each schnitzel recipe has one clear preparation path and one clear cooking path with no duplicated breading tasks, consistent timelines and realistic recipe text.

## D-024: Lachs dishes, Brokkoli-Rahmsuppe and vegetarian German companions

Status: Accepted

Decision: Add Lachs im Blätterteig mit Spinat und Fetakäse, Lachsschnitzel, Lachshappen im Bierteig and Brokkoli Rahmsuppe as German classics, and add Kohlrabi in Rahmsauce, Blumenkohl mit Béchamel, Grüne Bohnen in Rahmsauce mit Kartoffeln, Käse-Lauch-Suppe, Rahmspinat mit Kartoffeln and Milchreis mit Zimt und Zucker as vegetarian German companions to preserve the category balance. Add Lachsfilet, Blätterteig and Bier to the ingredient seed database with relations, dietary flags, allergens and generated catalog images, and advance the editor seed version and recipes version.

Consequences: The German section covers the requested salmon and broccoli soup content while keeping roughly three quarters vegetarian recipes; the new ingredients merge into existing editor databases and every new recipe has a realistic editorial preview.


## D-025: Workspace setup precedes ingredient preparation in all recipes

Status: Accepted

Decision: Every seed recipe that carries an `Arbeitsplatz einrichten` preparation task lists it as the first preparation task before `Zutaten vorbereiten` and all other preparation. The generic `Zutaten vorbereiten` description no longer claims `Arbeitsfläche und Geräte bereitstellen.` when a dedicated workspace setup task exists, so setup instructions are stated once at the start.

Consequences: The workspace and required tools are ready before cutting, weighing or mixing ingredients, timelines and checklists show setup first, and authors keep the dedicated workspace task distinct from ingredient preparation.

## D-026: Christmas cookies, Krautfleckerl, base preparations and kitchen-machine recipes

Status: Accepted

Decision: Add Weihnachtskekse and Krautfleckerl as German classics and add Soffritto, Sofrito/Refogado, Suppengrün and Mirepoix as reusable `Basisrezepte` with optional kitchen-machine step variants. Add six recipes designed around the mandatory kitchen machine with cooking function: Weihnachts-Chutney, Bolognese (Pflanzlich), Feine Quarkbällchen, Kartoffelsuppe (vegetarisch), One Pot Pasta (vegetarisch) and Sauerkraut-Apfel-Auflauf (vegetarisch), with all weighing, chopping, mixing, stirring and cooking steps written for the machine and the oven used only where baking or gratinating is required. Add Quark, Puderzucker, Sauerkraut, Weißkraut, Petersilienwurzel, Sojaschnetzel and Apfel to the ingredient seed database with relations, dietary flags, allergens, unique image prompts and generated catalog images; advance the editor seed version and recipes version.

Consequences: The catalog gains reusable Mediterranean and German aromatic bases, festive and Austrian classics and a distinct group of recipes that require the kitchen machine with cooking function; Bolognese (Pflanzlich) and Kartoffelsuppe (vegetarisch) reference the Soffritto and Suppengrün base recipes, the German and Italian categories keep their vegetarian balance, and every new recipe ships with a realistic editorial preview.

## D-027: Cross-cutting search categories for kitchen machine, air fryer and cold kitchen

Status: Accepted

Decision: Add `Küchenmaschine`, `Heißluft` and `Kalte Küche` as secondary recipe tags on suitable seed recipes and define matching catalog categories. Kitchen-machine and air-fryer membership covers recipes that require or explicitly offer the appliance; cold-kitchen membership covers dishes without hot equipment or cooking steps. Primary category tags stay unchanged.

Consequences: The catalog offers dedicated filters for the appliances and cold preparation without removing recipes from regional cuisines or disturbing the cuisine diet balance.

