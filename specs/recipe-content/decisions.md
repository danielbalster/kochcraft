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
