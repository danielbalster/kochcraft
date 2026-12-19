# Spec: Catalog Relations

## Purpose

Recipes, ingredients and equipment are currently mostly isolated entries. Related recipes, similar ingredients and tools, replacement links and the processings a tool supports make the collection easier to explore and help users choose practical alternatives.

## Goals

- Link each recipe to related or similar recipes.
- Link ingredient database entries to similar ingredients and to ingredients they replace.
- Link equipment database entries to similar tools and to tools they replace.
- Describe which processings a tool can perform through references to the processing database.
- Author all relations in the Recipe Editor and populate the seed content.

## Scope

In scope: recipe related links and fallback suggestions, ingredient similarity and replacement relations, equipment similarity, replacement and processing relations, info page rendering, Recipe Editor authoring, validation, import/export normalization, machine interface support, seed data and targeted tests.

Out of scope: relation graph visualization, automatic substitution during ingredient check-in, changing recipe ingredient `alternatives`, catalog search matching relation names, separate processing info pages, and external recipe recommendations.

## Functional Requirements

### Related recipes

- A recipe may store curated related recipe ids in `relatedRecipeIds`.
- The recipe detail page shows an `Ähnliche Rezepte` section with recipe cards linking to the related recipes.
- Curated ids are resolved in their stored order, ignoring unknown ids, duplicates and the recipe itself.
- When a recipe has no curated related recipes, the app derives up to four suggestions deterministically from the same category, shared non-category tags and shared catalog ingredient ids.
- Fallback suggestions for regular recipes exclude the current recipe and base recipes; for a base recipe, recipes referencing it as a sub-recipe rank first and other related base recipes may follow.
- Base recipes and compiler recipes can still be related explicitly.
- The section is omitted when no explicit or derived related recipes exist.

### Ingredient relations

- Ingredient database entries may carry `similarIds` and `replacesIds` referencing other ingredient ids.
- The ingredient info page shows `Ähnliche Zutaten`, `Ersetzt` and `Kann ersetzt werden durch` link lists when matching entries exist.
- Similarity is shown in both directions: entries listing the ingredient as similar and entries listed by it appear together, deduplicated and excluding the entry itself.
- Replacement is directional: `replacesIds` means the entry can replace the listed ingredient; the reverse relation is shown on the listed ingredient as `Kann ersetzt werden durch`.
- All relation links navigate to `/zutat/:id`.
- Recipe ingredient `alternatives` remain unchanged and independent from database relations.

### Equipment relations and processings

- Equipment database entries may carry `similarIds` and `replacesIds` referencing other equipment ids, and `processingIds` referencing processing database ids.
- The equipment info page shows `Ähnliche Geräte`, `Ersetzt` and `Kann ersetzt werden durch` link lists using the same directional and bidirectional rules as ingredients, navigating to `/geraet/:id`.
- The equipment info page shows the referenced processings as tags labeled `Mögliche Verarbeitungen`, including the processing name and action verb when present.
- Unknown relation or processing ids are ignored when rendering info pages.

### Recipe Editor and data exchange

- The Recipe Editor basics section edits curated related recipes from catalog recipes and drafts, excluding the current recipe.
- The database manager edits ingredient similar and replacement relations, equipment similar and replacement relations, and equipment processings through searchable multi-select pickers.
- Picker options exclude the item itself for self-referencing relation lists.
- Recipe import and export preserve `relatedRecipeIds`; database import, export, merge and the machine interface preserve the new ingredient and equipment fields.
- Recipe validation reports duplicate, empty, self-referencing and unknown related recipe ids when the recipe map is available.
- Validation messages are German and appear in the affected editor section.

### Seed content

- Seed recipes carry curated `relatedRecipeIds` with sensible links across the catalog.
- Seed ingredient entries carry meaningful `similarIds` and `replacesIds` links.
- Seed equipment entries carry meaningful `similarIds`, `replacesIds` and `processingIds` links, and every equipment entry lists its supported processings.
- The editor database seed version advances so existing browser databases receive the enriched entries through the seed merge.

## Success Criteria

- A recipe detail page shows an `Ähnliche Rezepte` section with working recipe links, preferring curated links and falling back to derived suggestions.
- Ingredient info pages show linked similar and replacement relations in both directions where authored.
- Equipment info pages show linked similar and replacement relations plus `Mögliche Verarbeitungen` tags for the processings the tool supports.
- The Recipe Editor authors and validates all relation fields, and JSON export/import round-trips them.
- Seed data references only existing recipe, ingredient, equipment and processing ids and contains no self-links.
- Type check, tests and production build pass.
