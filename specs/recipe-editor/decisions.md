# Decisions: Recipe Editor

## D-001: Editor lives inside the same PWA

Status: Accepted

Decision: Provide the recipe editor as a route in the existing application rather than a separate project.

Consequences: The editor shares types, helpers, styling, storage and deployment, and it works under the same GitHub Pages URL and offline cache.

## D-002: Structured forms over raw JSON

Status: Accepted

Decision: Edit recipes through structured German forms for each recipe section instead of a raw JSON text area.

Consequences: Authors get guided input, validation and image handling without needing to know the schema syntax.

## D-003: Drafts in IndexedDB with image blobs

Status: Accepted

Decision: Store editor drafts and uploaded image blobs in the existing recipe draft IndexedDB store.

Consequences: Drafts survive reloads and work offline; no server storage is required.

## D-004: File-based export workflow

Status: Accepted

Decision: Export downloads the recipe JSON and individual image files using the static catalog conventions, and import reads recipe JSON files.

Consequences: Publishing stays transparent through the repository: JSON goes to the recipe data directory and images go to the media directory, tracked by git.

## D-005: Shared schema and types

Status: Accepted

Decision: The editor reuses the recipe types and validation logic used by the app.

Consequences: Exported recipes stay compatible with the catalog and cooking flow.

## D-006: Validation before export

Status: Accepted

Decision: Validate required fields, unique ids, phase references and numeric values before allowing export, with German messages.

Consequences: Incomplete or inconsistent recipes are caught before they reach the recipe database.

## D-007: Stable image file names

Status: Accepted

Decision: Assign exported images deterministic relative paths derived from the recipe id and image file name.

Consequences: Recipe JSON references remain portable and can be committed alongside the recipe file.

## D-008: German editor interface

Status: Accepted

Decision: All editor labels, validation messages and actions are German.

Consequences: The editor follows the same language policy as the rest of the application.

## D-009: Compiler authoring inside the editor

Status: Accepted

Decision: The editor edits the optional Food Compiler section as a structured part of the recipe form, including slots, options, presets, guidance and compiler validation.

Consequences: Compiler recipes share drafts, import, export and validation with normal recipes; the editor schema, validation and export summary cover the compiler section.

## D-010: Individual image downloads and direct catalog loading

Status: Accepted

Decision: Export downloads the recipe JSON plus each image file individually instead of a zip archive; catalog recipes can be loaded directly into a draft without a separate import step.

Consequences: No archive dependency or server is needed, and authors can start editing existing catalog recipes in one step.

## D-011: Automatic ids only

Status: Accepted

Decision: Generate recipe, ingredient, phase, preparation, step, slot, option, preset and guidance ids automatically and remove editable id fields; show the recipe id read-only.

Consequences: Authors cannot create duplicate or malformed ids by accident; existing catalog and imported recipes keep their ids.

## D-012: Browser-hosted reference databases

Status: Accepted

Decision: Store ingredient, equipment, processing and unit databases in IndexedDB, seeded from static JSON files under `public/data/`, and edit them in a dedicated editor view.

Consequences: The reference data works offline in the browser and can be exported as a portable JSON document without a backend.

## D-013: Merge with branch-on-conflict

Status: Accepted

Decision: Merge imported databases and new app seed versions by id. Equal items stay unchanged, unmodified seed items update, new items are added, and same-id conflicts keep the local item while adding the incoming item as a branched variant.

Consequences: User edits are never overwritten, conflicts stay visible as variant entries, and app database updates can be delivered with a new seed version.

## D-014: Ingredient knowledge fields

Status: Accepted

Decision: Ingredient database entries store preparation, storage, stock keeping, freshness, cooling/freezing, nutrition, allergies and background text alongside name, category, default unit and tags.

Consequences: Recipe authors can reuse structured ingredient knowledge and display it while editing recipes.

## D-015: Machine interface in the browser

Status: Accepted

Decision: Expose a typed asynchronous API at `window.kochcraft` for databases, catalog recipes, drafts, validation and JSON import/export.

Consequences: AI agents and automation can work with the editor data through browser evaluation without a separate server or protocol; all changes persist to IndexedDB.

## D-016: Filterable catalog recipe picker

Status: Accepted

Decision: Replace the unfiltered catalog recipe dropdown with a picker filtered by name, category and tag, applied through a search button.

Consequences: The picker stays usable as the catalog grows.

## D-017: Editable preparation subtasks and processings actions

Status: Accepted

Decision: Preparation tasks carry an optional list of explicit subtasks with generated ids, durations, processing references and ingredient/equipment references. `Processings` entries carry an optional action verb that extends the time plan's subtask-splitting vocabulary; authors can edit both in the editor.

Consequences: User-authored recipes can define exact Unterschritte and teach custom cooking actions without code changes, while imported and existing recipes without Unterschritte fall back to deterministic splitting using the built-in verbs and processing actions. See D-020 for work step grouping and non-transferable substep semantics.

## D-018: Shared image picker field for catalog entries

Status: Accepted

Decision: Edit ingredient and equipment images through a common reusable `ImagePickerField` that shows a preview, opens a device image picker, compresses chosen files into data URLs and supports replacement and removal. Existing catalog image paths remain valid and preview through `assetUrl()`.

Consequences: Catalog entries use the same picker interaction as recipe media while keeping database export/import self-contained, and the image value stays a single string compatible with the machine interface and JSON exchange.

## D-019: Tabbed recipe section navigation

Status: Accepted

Decision: Split the recipe form into switchable section tabs (Grunddaten, Medien, Zutaten, Geräte, Phasen, Vorbereitung, Schritte, Food Compiler and Prüfen & Export) inside the recipe workspace, with validation issue counts on each tab.

Consequences: Authors navigate long recipes section by section without scrolling through every form; all sections remain mounted as controlled draft state when switching tabs, and validation stays visible per section.

## D-020: Unterschritte are special work step instructions

Status: Accepted

Decision: The editor labels preparation subtasks `Unterschritte` and describes them as special instructions for the whole work step. They are authored with title, description, duration, processing, ingredient, equipment and test references, but the time plan renders the work step as one collapsible group and does not delegate Unterschritte individually.

Consequences: Authors gain a place for detailed work step instructions without turning them into separately assigned assistant tasks. The stored `PreparationTask.subtasks` field remains the data source.

## D-021: Collapsible, reorderable editor lists for long recipes

Status: Accepted

Decision: Ingredients, preparation tasks, Unterschritte and steps render as collapsible cards with a summary header, single-card and bulk expand/collapse controls and up/down reorder buttons. New items open automatically, and layouts adapt to phone, tablet and desktop touch targets.

Consequences: Long recipes stay editable without scrolling through every expanded form; summaries show the key facts needed to locate an entry before opening it. Ordering is stored in array order and used by plans and checklists.

## D-022: Explicit preparation and step dependencies

Status: Accepted

Decision: Preparation tasks carry `dependsOnPreparationIds`; cooking steps carry `dependsOnStepIds` and `dependsOnPreparationIds` alongside the existing preparation `beforeStepId` step dependency. The editor validates unknown, self-referencing and cyclic references. Assistant and menu schedulers add dependency edges so dependent tasks wait for their prerequisites across roles and lanes, while existing same-phase step order and ingredient handoffs remain.

Consequences: Authors can express real kitchen order beyond list position, including steps that need specific preparations or other steps and preparations that build on other preparations. Reordering changes default order and tie-breaking, while explicit dependencies remain authoritative.


## D-023: Activity authoring for work and waiting time

Status: Accepted

Decision: Ingredient preparation requirements, preparation tasks, preparation Unterschritte, cooking steps, step variants and `Processings` entries can declare an optional `activity` of `busy` or `waiting`; an empty value keeps automatic classification from timers, substeps and German action keywords. The editor forms expose an `Aktivität` selector with `Automatisch`, `Arbeit` and `Warten`, and import normalization keeps only valid values.

Consequences: Authors can mark passive states such as draining, soaking, resting or heating as waiting and hands-on actions such as stirring, rinsing or cutting as busy, overriding heuristics deterministically across timelines and schedulers.
