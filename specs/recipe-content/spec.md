# Spec: Recipe Content

## Purpose

Deep Cuisine ships a broad, German-language recipe collection that spans eight regional cuisines plus a dedicated bread baking section, so the catalog offers everyday variety, clearly tagged categories and vegetarian-friendly alternatives.

## Goals

- Provide at least 20 recipes for each requested cuisine category: German classics, Italian evergreens, French classics, Asian, Indian, British, Greek, and Baltic/Nordic.
- Keep every cuisine category at roughly three quarters vegetarian recipes and one quarter fish or meat recipes.
- Offer replacement alternatives for fish and meat whenever a dish can be prepared without them.
- Dedicate a distinct section to bread baking with a Food Compiler base recipe and varied bread recipes.
- Consider air fryer, multifunction kitchen machine with cooking function, steamer, sous-vide and plancha in equipment lists and optional step variants.
- Keep all brand names out of recipe content and the equipment catalog.

## Scope

In scope: recipe JSON content, category tags and category navigation, media illustrations, bread baking section, pizza dough preparation steps, replacement alternatives, Food Compiler seed options and presets, equipment catalog and variants.

Out of scope: photographs, external recipe feeds, user-generated recipes, and new cooking-flow behavior.

## Functional Requirements

### Cuisine categories

- Each of the eight cuisine categories contains at least 20 recipes.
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
- Step variants adapt instructions when a matching device is selected.
- Equipment names are generic and contain no brand names.

### Food Compiler

- Existing compiler recipes gain options and presets that match the expanded content, including cuisine-specific sauces, toppings, fillings and sides.
- Compiler options inherit replacement alternatives for fish and meat ingredients.

## Success Criteria

- Every requested cuisine category shows at least 20 recipes in the catalog filter.
- Each cuisine category provides a vegetarian share of about 3/4 and a fish or meat share of about 1/4.
- Selecting `Brot backen` shows the bread baking section with its compiler recipe.
- All recipes and compiler recipes validate against the equipment catalog and reference existing images.
- Ticking kitchen machine, air fryer, steamer, sous-vide or plancha in the equipment screen unlocks matching step variants where provided.
- No brand names appear in the equipment catalog or recipe content.
