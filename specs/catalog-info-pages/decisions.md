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
