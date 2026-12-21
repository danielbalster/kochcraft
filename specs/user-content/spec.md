# Spec: User Content

## Purpose

Users can extend and personalize the Kochcraft content through an in-browser user content layer that blends with the project master database. New items appear everywhere in the app, user modifications override project items, and user deletions hide project items. Project updates keep working without overwriting user work, and user modifications can be reviewed, exported and shared.

## Goals

- Allow users to create new recipes and catalog items and to edit any project recipe or database item as an override.
- Make new and modified content behave exactly like project content in search, suggestions, categories, recipe pages, cooking flow, checkout, time plan, equipment, assistants, menus, relations and catalog info pages.
- Allow deleting user-created content and hiding project content with reference protection.
- Keep user modifications when the project master data is updated; branch user modifications on conflicts.
- Warn clearly on incompatible project schema changes and let the user export before incompatible modifications are discarded.
- Give the user a complete overview of all their modifications and a portable export/import format.

## Scope

In scope: recipes and the ingredient, equipment, processing, unit and allergen databases; new items, overrides and deletions across all of these; resolution of the effective catalog and database from project master plus user content; editor apply workflow; reference checking; project update reconciliation including conflict branching and hard schema conflicts; modification overview; export/import of the user content layer; machine interface extension.

Out of scope: syncing user content to a server or account, sharing through a network service, collaborative editing, editing menus and other local user data through this layer, automatic schema migration for old user modifications, and changing project master data from the app.

## Functional Requirements

### User content layer

- The user content layer is stored in the browser in IndexedDB and works offline.
- Every item in the layer has one of three states: `new` (user-created), `modified` (override of a project item with the same id) or `deleted` (project item hidden by the user).
- The layer covers recipes plus ingredients, equipment, processings, units and allergens.
- A modified item stores the user content and the signature of the project item it was based on.
- Media for recipes and database entries is embedded in the user content layer as compressed data URLs so it stays self-contained for export and import.

### Editor apply workflow

- Drafts remain a staging workspace in the recipe editor.
- An explicit `Übernehmen` action saves a draft into the user content layer:
  - If the recipe id belongs to a project recipe, the result is a `modified` override with that id.
  - If the recipe id is new, the result is a `new` user recipe.
  - `Duplizieren` creates a new recipe with a new generated id.
- Editing a project recipe or database item marks it as an override; editing a user item updates the user item.
- Database entries can be created, edited and deleted directly in the database manager; edits to project entries become `modified` overrides, new entries become `new` items.

### Blending with project content

- Effective recipes are the project recipes plus new user recipes, with modified project recipes replaced by their user override and hidden project recipes removed.
- Effective database collections are the project seed entries plus new user entries, with modified entries replaced by their user override and hidden entries removed.
- Every screen and helper that reads recipes or catalog databases consumes the effective content: home search, category filters and counts, daily suggestion, discovery carousel, shuffled browsing, recipe detail, food compiler, sub-recipes, ingredient check-in, time plan, equipment selection, preparation, cooking, step tests, catalog relations, catalog info pages, allergen summary, menus, assistants and local role views.
- New user recipes can be searched, filtered, suggested, discovered, opened, cooked, compiled, added to menus and used as sub-recipes like project recipes.
- User entries carry a subtle German marker in catalog and editor lists where useful, for example `Eigene` for new items and `Geändert` for overrides.
- Images and media of user items resolve through the existing media resolution and render in the app.

### Deletion and reference protection

- Deleting a user-created item removes it from the layer.
- Deleting a project item stores a `deleted` entry that hides the item from all effective content and all app screens.
- Deleting an override (user modification of a project item) removes the override and restores the project item; this is the revert action.
- Before any item is deleted or hidden, the app checks all effective content for references to that item, including project and user content, recipes, database relations, equipment processing links, allergen tags, sub-recipe links, related recipe links and menu entries.
- If references exist, deletion is blocked and a German warning lists every referencing item with a link or action to open it so the reference can be cut or the referencing item deleted first.
- Deletion is allowed once no references remain.

### Project updates and conflict handling

- The app compares the current project content with the user content layer whenever the project data version or content schema version changes and on load.
- User modifications are kept across project updates. A project item that is unchanged against the stored base signature stays overridden by the user version.
- If the project item changed and the user override exists, a conflict branches the user's modified version to a new id (`<id>-variante-<n>` for database items, a new generated recipe id with a variant title suffix for recipes) and keeps the updated project item under the original id. The branched copy keeps its own status and media so it remains usable as a new item.
- If a new user item collides with a newly added project item id, the user item branches to a new id and the project item keeps the original id.
- If an overridden or hidden project item no longer exists in the project master, the user override is branched to a new id as a user recipe/item and the stale deletion flag is removed.
- The reconciliation summary reports added, updated, kept, branched and removed entries in German in the editor and in the update feedback.

### Hard schema conflicts

- The project manifest carries a content schema version for recipes and databases.
- If the project content schema version is incompatible with the schema version stored in the user content layer, user modifications authored under the old schema are not migrated.
- The app shows a German warning dialog listing the affected modifications and offers exporting them before continuing.
- After confirmation, the incompatible modifications are discarded from the user content layer and the warning is reported in the summary; project content remains fully usable.
- The user content layer accepts the new schema version after the discard.

### Modifications overview

- The editor offers a `Meine Änderungen` view listing all `new`, `modified` and `deleted` entries across recipes and database collections.
- Each entry shows its kind, title or name, status and the project item it overrides or hides when applicable.
- Entries can be filtered by kind and status and searched by name.
- Available actions per entry: open in the editor or database manager, remove the modification, revert an override or restore a hidden project item.
- Deleting or reverting from the overview applies the same reference protection where applicable.

### Export and import

- The overview offers exporting all modifications as a single JSON document containing the layer schema version, project version, all `new`, `modified` and `deleted` entries and embedded media.
- Importing such a document merges it into the current user content layer with the same conflict policy: equal items stay, new entries are added, modified entries override project items, deletions hide project items, and same-id conflicts between local user content and imported content branch the imported item to a variant id with a report.
- Import validates references and reports German errors for invalid documents.
- Imported modifications become active immediately and refresh all screens.

### Machine interface

- `window.kochcraft` exposes a `userContent` group to list entries, apply or remove recipe and database modifications, revert overrides, restore hidden items, reconcile project updates, and export or import the modification document.
- `help()` documents the new methods and format.
- Mutating calls persist to IndexedDB and dispatch a change event so open screens refresh.

## Success Criteria

- A user can create `Mein Cordon Bleu` in the editor, apply it, and find it in search, category browsing, suggestions and cooking flow.
- A user can override `Wiener Schnitzel` with refined instructions and replaced media; search and recipe detail show the modified recipe and the cooking flow uses the new steps and media.
- Editing and deleting project ingredients, equipment, processings, units and allergens overrides or hides them consistently everywhere, including search, info pages and recipe flows.
- Deleting an item that is still referenced is blocked with a clear German list of references and links to resolve them.
- After a project update, unchanged user overrides remain active; conflicts branch user copies to new ids and the summary reports them.
- On an incompatible project schema change, the user is warned, can export modifications, and incompatible modifications are discarded with an explicit confirmation.
- `Meine Änderungen` lists all new, modified and deleted items and supports revert, remove and restore.
- Exported modification JSON imported on another device reproduces the new, modified and deleted content.
- The app works offline and in both themes, and `npm run typecheck`, `npm test` and `npm run build` pass.
