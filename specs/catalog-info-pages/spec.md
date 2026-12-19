# Spec: Catalog Info Pages

## Purpose

Ingredient and equipment catalog entries carry background knowledge that is not reachable from the app outside the Recipe Editor. Dedicated info pages make that knowledge available while browsing recipes and searching the catalog.

## Goals

- Provide an info page for every ingredient and every tool/equipment entry in the browser-hosted catalog database.
- Make info pages findable through home search with clear type labels and without polluting recipe-only results.
- Link directly from each ingredient row on the ingredient check-in page and each tool row on the equipment selection page to its info page.
- Show meaningful German descriptions for equipment in addition to hygiene notes.

## Scope

In scope: ingredient info pages, equipment info pages, catalog search matching and result cards on the home screen, per-item info links in the ingredient and equipment sections of a recipe flow, seed equipment descriptions and usage notes, tests for catalog search.

Out of scope: editing catalog entries outside the Recipe Editor, recipe lists on info pages, images for ingredients or equipment, and separate catalog browsing screens.

## Functional Requirements

### Info pages

- Each ingredient database entry is reachable at `/zutat/:id`.
- Each equipment database entry is reachable at `/geraet/:id`.
- Info pages load from the browser-hosted editor database (seed plus local edits, imports and branches).
- Ingredient pages show name, category, dietary badges, tags, default unit, preparation, storage, stock, freshness, cooling, nutrition, allergies and background when present.
- Ingredient pages show linked `Ähnliche Zutaten`, `Ersetzt` and `Kann ersetzt werden durch` relation entries when present.
- Equipment pages show name, category, description, usage, notes, heat-up time and hygiene/cleaning note when present.
- Equipment pages show linked `Ähnliche Geräte`, `Ersetzt` and `Kann ersetzt werden durch` relation entries plus `Mögliche Verarbeitungen` tags for supported processings when present.
- Unknown ids show a German not-found state with a link back to the home screen.
- The pages follow bright and dark themes and use German UI labels.

### Search

- Home search matches catalog entries only against their own identity fields: name, id, category and ingredient tags.
- Catalog entries never appear as side results of a recipe match or because a descriptive text mentions a recipe term; for example searching for a recipe title such as `pancakes` returns no ingredient or tool info cards.
- Matching info pages appear in a dedicated search results section below the recipe results, clearly labeled as `Zutat` or `Gerät` with distinct styling.
- The search result count reflects both recipe results and matching info pages.
- Active dietary filters apply strictly to ingredient info pages in search.

### Recipe entry points

- The ingredient check-in page shows an info button on each ingredient row that links to the ingredient info page when a catalog entry is known.
- The equipment selection page shows an info button on each tool row that links to the equipment info page.
- Back links on info pages return to the home screen.

### Seed content

- Equipment catalog entries carry German descriptions and usage notes alongside their hygiene notes.
- The seed version increments so existing browser databases merge the enriched equipment entries.

## Success Criteria

- Searching for a recipe term such as a recipe title shows recipe cards without ingredient or tool info cards.
- Searching for an ingredient or tool name such as `Eier` or `Pfanne` shows its info page as a clearly labeled `Zutat` or `Gerät` result.
- Opening an info page shows the catalog knowledge for that entry.
- Every ingredient row with a catalog link and every tool row in a recipe flow offers a direct info button.
- Type check, tests and production build pass.
