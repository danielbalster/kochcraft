# User Story: Catalog Relations

## US-1: Discover related recipes

As a home cook viewing a recipe, I want to see related or similar recipes, so that I can explore nearby ideas without searching manually.

Acceptance criteria:
- The recipe detail page shows `Ähnliche Rezepte` with recipe cards and working links when related recipes exist.
- Curated related recipe ids appear in their stored order.
- Recipes without curated links show deterministic fallback suggestions based on category, tags and ingredients.
- The section is hidden when no related recipes exist.

## US-2: Find similar or replacement ingredients

As a home cook checking an ingredient info page, I want to see similar ingredients and what can replace them, so that I can choose a workable substitute.

Acceptance criteria:
- Ingredient info pages show `Ähnliche Zutaten`, `Ersetzt` and `Kann ersetzt werden durch` link lists when matching entries exist.
- Similar ingredients appear in both directions without duplicates.
- Replacement links are directional and show the reverse relation on the replaced ingredient.
- Every link opens the corresponding `/zutat/:id` page.

## US-3: Understand tool alternatives and capabilities

As a home cook choosing equipment, I want to see similar or replacing tools and the processings a tool supports, so that I can judge whether another tool or appliance is suitable.

Acceptance criteria:
- Equipment info pages show `Ähnliche Geräte`, `Ersetzt` and `Kann ersetzt werden durch` link lists when matching entries exist.
- Equipment info pages show `Mögliche Verarbeitungen` tags for referenced processings.
- Relation links open the corresponding `/geraet/:id` page.
- Unknown relation or processing ids do not break the page.

## US-4: Maintain relations in the Recipe Editor

As a recipe author, I want to edit recipe, ingredient and equipment relations in the Recipe Editor, so that the catalog stays maintainable in the browser.

Acceptance criteria:
- Recipe basics edit curated related recipes with a multi-select picker excluding the current recipe.
- Ingredient and equipment database forms edit similar and replacement relations with searchable pickers excluding the item itself.
- Equipment database forms edit supported processings with a searchable picker.
- Export and import preserve all relation fields.
- Validation reports invalid related recipe references in German.

## US-5: Use populated seed relations

As a user, I want the shipped catalog to contain useful relations out of the box, so that pages are not empty.

Acceptance criteria:
- Seed recipes carry curated related recipe ids.
- Seed ingredients carry meaningful similar or replacement links.
- Seed equipment entries carry meaningful similar, replacement and processing links, with every equipment entry listing supported processings.
- Advanced seed version entries are merged into existing browser databases.
