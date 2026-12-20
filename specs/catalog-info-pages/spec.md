# Spec: Catalog Info Pages

## Purpose

Ingredient and equipment catalog entries carry background knowledge that is not reachable from the app outside the Recipe Editor. Dedicated info pages make that knowledge available while browsing recipes and searching the catalog.

## Goals

- Provide an info page for every ingredient and every tool/equipment entry in the browser-hosted catalog database.
- Make info pages findable through home search with clear type labels and without polluting recipe-only results.
- Link directly from each ingredient row on the ingredient check-in page and each tool row on the equipment selection page to its info page.
- Show meaningful German descriptions for equipment in addition to hygiene notes.
- Show a typical cookbook-style reference image for every ingredient and every tool/equipment entry.

## Scope

In scope: ingredient info pages, equipment info pages, catalog search matching and result cards on the home screen, per-item info links in the ingredient and equipment sections of a recipe flow, seed equipment descriptions and usage notes, catalog reference images with per-entry image prompts and a local ComfyUI generation script, tests for catalog search and catalog images.

Out of scope: editing catalog entries outside the Recipe Editor, recipe lists on info pages, and separate catalog browsing screens.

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

### Catalog images

- Every ingredient and equipment seed entry carries a representative English `imagePrompt` written in cookbook reference style and an `image` path to its generated WebP file.
- `npm run catalog-images` generates all missing catalog images through the local ComfyUI instance using Z-Image-Turbo int8 with deterministic per-entry seeds, converts them to 768x576 WebP under `public/media/ingredients/` and `public/media/equipment/`, and writes the image references into the seed JSON. Existing images are skipped unless `--force` is passed; `--kind`, `--only`, `--filter`, `--limit`, `--dry-run`, `--no-json`, `--url`, `--seed`, `--steps` and `--timeout` are supported.
- Ingredient and equipment info pages show the entry image beside the information card.
- Catalog search result cards and the ingredient check-in and equipment selection rows show a thumbnail when an image is available.
- Every structured reference to an ingredient or tool in recipe flow screens, preparation and cooking steps, menus, assistants, catalog relations, replacement labels, alternatives and editor database lists shows a compact inline reference icon next to the name; icons are smaller in pills and tags so rows do not grow.
- Hovering an inline reference icon shows a larger floating image preview with the entry name as a tooltip, clamped to the viewport and positioned above or below the icon as space allows.
- The seed version increments so existing browser databases receive the new prompts and image references.

### Seed content

- Equipment catalog entries carry German descriptions and usage notes alongside their hygiene notes.
- Every ingredient and equipment entry carries an image prompt and generated reference image.
- The Recipe Editor edits ingredient and equipment images through a common reusable image picker field with preview, device file selection, replacement and removal.
- The seed version increments so existing browser databases merge the enriched equipment entries and catalog image fields.

## Success Criteria

- Searching for a recipe term such as a recipe title shows recipe cards without ingredient or tool info cards.
- Searching for an ingredient or tool name such as `Eier` or `Pfanne` shows its info page as a clearly labeled `Zutat` or `Gerät` result.
- Opening an info page shows the catalog knowledge and reference image for that entry.
- Every ingredient and equipment entry has an image prompt and an existing WebP image, and the images appear on info pages, search cards and recipe flow rows.
- Every ingredient row with a catalog link and every tool row in a recipe flow offers a direct info button.
- Type check, tests and production build pass.
