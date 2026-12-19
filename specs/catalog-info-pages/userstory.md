# User Story: Catalog Info Pages

## US-1: Read ingredient background knowledge
As a cook, I want an info page for each ingredient, so that I can look up storage, preparation, nutrition, allergens and background while cooking.

Acceptance criteria:
- Opening `/zutat/:id` shows the ingredient's catalog information in German.
- Dietary badges, tags and all populated knowledge fields appear.
- Local database edits are reflected.

## US-2: Read tool information
As a cook, I want an info page for each tool, so that I can learn what it is used for and how to clean it.

Acceptance criteria:
- Opening `/geraet/:id` shows name, category, description, usage, notes, heat-up time where present and the hygiene note.
- Unknown ids show a not-found message with a way back home.

## US-3: Find info pages through search
As a cook, I want ingredient and tool info pages to appear in home search only when my query matches them directly, so that recipe searches stay focused.

Acceptance criteria:
- Searching a recipe title such as `pancakes` returns recipe results without ingredient or tool info cards, even when an entry mentions it in a description.
- Searching an ingredient or tool name such as `Eier` or `Pfanne` returns a clearly labeled `Zutat` or `Gerät` result card.
- Info results appear in a separate section below the recipe results and are counted in the summary.

## US-4: Jump from a recipe flow to an info page
As a cook, I want an info button on each ingredient and tool row of a recipe, so that I can open the matching info page directly.

Acceptance criteria:
- Ingredient rows with a catalog link show an `Info` button to the ingredient page.
- Every tool row on the equipment selection screen shows an `Info` button to the tool page.
- Back navigation returns to the recipe flow or home as appropriate.
