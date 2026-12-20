# Spec: Allergens

## Purpose

Allergens give Kochcraft a structured reference database of the fourteen standard food allergens, tags ingredients with the allergens they are or may contain, and shows a quiet combined allergen list in recipes when the user enables it.

## Goals

- Provide an editable browser-hosted allergen database with name, description and note.
- Pre-fill the database with the fourteen standard allergens.
- Tag every seed ingredient and recipe ingredient that is or contains an allergen.
- Show a subtle combined allergen list on recipe pages.
- Let the user enable allergen display (off by default) and choose which allergens to show (all by default).

## Scope

In scope: allergen data model, seed database, recipe and catalog ingredient tags, editor database management, combined recipe allergen list, ingredient allergen tags, settings integration, machine interface support and seed data updates.

Out of scope: legal allergen certification, cross-contamination guarantees, medical advice and automatic allergen inference for arbitrary user-authored ingredient names.

## Functional Requirements

### Allergen database

- Allergens are stored in the editor browser database under the `allergens` collection with `name`, `description` and `note`.
- Seed data `public/data/editor/allergens.json` contains these fourteen allergens: Glutenhaltiges Getreide, Krebstiere, Eier, Fisch, Erdnüsse, Sojabohnen, Milch, Schalenfrüchte / Nüsse, Sellerie, Senf, Sesamsamen, Schwefeldioxid und Sulfite, Lupinen and Weichtiere.
- The Recipe Editor database manager lists, adds, edits, removes, exports and imports allergens like other collections.

### Ingredient tagging

- Catalog ingredients and recipe and compiler option ingredients carry optional `allergenIds` referencing allergen database entries.
- Sub-recipe references carry the combined allergen tags of the referenced base recipe.
- Selecting a catalog ingredient or sub-recipe in the Recipe Editor copies its allergen tags into the recipe ingredient.
- Recipe ingredient forms can adjust allergen tags when allergens exist.

### Recipe and ingredient display

- Recipe pages show a small, unobtrusive combined list of allergens derived from the recipe ingredients when allergen display is enabled.
- Ingredient check-in rows and catalog info pages show subtle allergen tags when allergen display is enabled.
- An ingredient check-in or recipe without matching visible allergens shows no allergen section.

### User settings

- The settings overlay offers an `Allergene` checkbox that is off by default.
- When enabled, the user can select which allergens are shown; all are selected by default.
- Disabled allergen display hides the combined recipe list and ingredient allergen tags everywhere.

## Success Criteria

- The allergen database ships with fourteen default entries and is editable in the editor.
- All seed catalog and recipe ingredients that contain known allergens are tagged with valid allergen IDs.
- Enabling allergens in settings shows a subtle combined allergen list in recipes; disabling hides it.
- Excluding individual allergens from the settings hides them from recipe and ingredient displays.
- Type check, tests and production build pass.
