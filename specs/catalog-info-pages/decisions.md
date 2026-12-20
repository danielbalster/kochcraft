# Decisions: Catalog Info Pages

## D-001: Info pages read from the browser-hosted editor database
Status: Accepted

Decision: Info pages, search and info links use `ensureEditorDatabase()` through a shared hook instead of fetching static seed JSON directly. Existing seed entries, local edits, imports and branches are therefore visible immediately.

Consequences: Catalog content stays single-sourced in IndexedDB. Seed updates reach existing installations through the editor database seed merge.

## D-002: Catalog entries match search only on their own content
Status: Accepted

Decision: Global search matches ingredient and equipment entries only against their own identity fields: name, id, category and ingredient tags. Recipe associations and descriptive long text are not indexed for catalog search, so catalog pages never appear as side results of a recipe search or an incidental text mention.

Consequences: Searching for a recipe title such as `pancakes` returns only recipe results even when a catalog entry mentions it in a description. Searching for an ingredient or tool name or category surfaces the corresponding info page.

## D-003: Separate, labeled info result section
Status: Accepted

Decision: Search results keep the existing recipe grid and add a dedicated info section below it with distinct `Zutat` and `Gerät` badges and card styling.

Consequences: Info pages are clearly distinguishable from recipes and do not interrupt the recipe results.

## D-004: German hash routes and German labels
Status: Accepted

Decision: Info pages live at `/zutat/:id` and `/geraet/:id`. The UI labels use `Zutat`, `Gerät` and German field labels matching the Recipe Editor database.

Consequences: Routes fit the existing German hash-routing scheme and are linkable from recipe flow pages.

## D-005: Equipment seed entries carry description and usage
Status: Accepted

Decision: The equipment seed catalog gains German `description` and `usage` fields for every entry, and the seed version is bumped so existing browser databases merge them.

Consequences: Equipment info pages provide more than the hygiene note. Local edits remain protected by the existing conflict branching.

## D-006: Cookbook-style catalog images generated from per-entry prompts
Status: Accepted

Decision: Every ingredient and equipment seed entry stores a representative English `imagePrompt` in cookbook glossary style and an `image` path under `public/media/ingredients/` or `public/media/equipment/`. A dedicated `generate-catalog-images.mjs` script (`npm run catalog-images`) renders missing images through the local ComfyUI Z-Image-Turbo int8 workflow at 768x576 with deterministic per-entry seeds, converts them to WebP and updates the seed JSON. Info pages, catalog search cards, ingredient check-in rows and equipment selection rows display the images.

Consequences: Catalog entries are visually recognizable like a cookbook glossary without external image assets. The script supports incremental generation and `--force` regeneration, and the seed version bump carries prompts and image paths into existing browser databases. Local database edits preserve the new fields through normalization and export/import.


## D-007: Compact inline reference icons everywhere ingredients or tools are referenced
Status: Accepted

Decision: A shared `CatalogRefProvider` resolves catalog images from the browser-hosted editor database by id or normalized name. Structured references to ingredients and tools render small inline icons (18x14, 16x12 inside pills and task lists) next to their names instead of introducing larger cards or thumbnails.

Consequences: Ingredients and tools stay visually recognizable across recipe steps, preparation, cooking, time plan, assistants, menus, relations and editor lists while preserving compact row heights and existing bright and dark theme styling.

## D-008: Hover tooltip shows a larger image preview
Status: Accepted

Decision: Inline reference icons render a portaled floating tooltip on hover with a larger 200x150 image and the entry name. The tooltip is positioned in fixed coordinates from the icon rect, clamped horizontally to the viewport, flipped below near the top edge and dismissed on scroll, resize or mouse leave.

Consequences: Tiny icons remain compact in the layout while desktop users can inspect a larger image and the entry name on demand without opening an info page.
