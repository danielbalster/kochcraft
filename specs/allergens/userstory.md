# User Story: Allergens

## US-1: Maintain an allergen database

As a recipe author, I want an editable Allergene database with name, description and note so that allergen knowledge stays current.

Acceptance criteria:
- The editor database contains an `Allergene` collection with fourteen pre-filled entries.
- Entries can be created, edited, removed, exported and imported.
- Ingredient database entries can be tagged with any allergen from the database.

## US-2: Tag ingredients and show recipe allergens

As a cook, I want to see the combined allergens of a recipe when I enable the feature so that I can quickly check whether dishes are suitable.

Acceptance criteria:
- All seed catalog and recipe ingredients that are or contain allergens are tagged.
- A recipe page shows a small combined allergen list derived from its ingredients.
- Ingredient check-in rows and catalog info pages show subtle allergen tags.
- Disabled allergen display hides all allergen sections and tags.

## US-3: Choose displayed allergens in settings

As a user, I want allergen display to be off by default and selectable per allergen so that only relevant allergens are shown.

Acceptance criteria:
- Local settings contain an `Allergene` checkbox that is off by default.
- When enabled, all allergens are selected by default.
- Disabling individual allergens removes them from recipe and ingredient displays.
- The selection persists after reload and offline.
