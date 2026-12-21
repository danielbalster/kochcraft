# User Story: User Content

## US-1: Create a new user recipe and use it everywhere

As a user, I want to create my own recipe in the editor and make it part of the app, so that I can find, cook and share it like any project recipe.

Acceptance criteria:
- I can create a recipe in the editor, apply it, and it appears in search results, category browsing, suggestions and discovery.
- The new recipe can be opened, cooked through the full flow, used as a sub-recipe, added to a menu and referenced as a related recipe.
- The recipe is marked `Eigene` in lists.
- The recipe survives reloads and works offline.

## US-2: Override a project recipe

As a user, I want to modify an existing project recipe, for example add refined instructions or exchange its media, so that the app uses my version everywhere.

Acceptance criteria:
- Editing a project recipe in the editor and applying it stores an override with the same id instead of a duplicate.
- Search, recipe detail, cooking flow, images and suggestions show my modified version.
- The recipe is marked `Geändert` in lists.
- Removing the override in `Meine Änderungen` restores the project version.

## US-3: Create, modify and delete catalog database entries

As a user, I want to add, edit and delete ingredients, equipment, processings, units and allergens, so that my catalog knowledge matches my kitchen.

Acceptance criteria:
- New database entries appear in ingredient check-in, equipment selection, info pages, relations, database pickers and search.
- Edited project entries override the project entries everywhere in the app.
- Deleting a user-created entry removes it from all lists and pickers.
- Deleting a project entry hides it from all lists, pickers and info pages.

## US-4: Reference protection on deletion

As a user, I want to be warned when a deletion is blocked by references, so that I do not break recipes or catalog entries.

Acceptance criteria:
- Deleting or hiding an item that is referenced anywhere in effective content is refused.
- A German warning lists every referencing item with its kind and title.
- Each reference offers an action to open the item or the affected section.
- Once references are cut or the referencing items are deleted, the deletion succeeds.

## US-5: Project updates keep modifications and branch conflicts

As a user, I want project updates to keep my modifications, so that app updates never destroy my work.

Acceptance criteria:
- After a project update, unchanged overrides remain active and still win over the project version.
- When the project changed an item I also overrode, the updated project item stays under the original id and my modified copy is branched to a new id with a variant suffix.
- New user items colliding with newly added project items are branched to a new id.
- A German summary reports added, updated, kept, branched and removed entries.
- Branched recipes keep their media and remain fully usable.

## US-6: Hard schema conflict warning

As a user, I want a clear warning when a project schema change makes my modifications incompatible, so that I can save them before they are lost.

Acceptance criteria:
- When the project schema version is incompatible, a German warning dialog lists the affected modifications.
- The dialog offers exporting all modifications before continuing.
- Only after explicit confirmation are the incompatible modifications discarded.
- The project content stays fully usable afterwards and the app does not break.

## US-7: Review and manage all modifications

As a user, I want to see all my new, modified and deleted items in one place, so that I can audit and clean up my changes.

Acceptance criteria:
- The editor has a `Meine Änderungen` view listing recipes and all database entries with status `Neu`, `Geändert` or `Gelöscht`.
- Entries can be searched and filtered by kind and status.
- I can open an entry, remove a user item, revert an override and restore a hidden project item.
- Deletion and revert actions follow the same reference protection rules.

## US-8: Export, share and import modifications

As a user, I want to export my modifications as a file and import them elsewhere, so that I can share or move my personalized content.

Acceptance criteria:
- Export creates one JSON file containing all new, modified and deleted entries and their embedded media.
- Importing that file on another device reproduces the new, modified and deleted content.
- Conflicting imports branch instead of overwriting local modifications and report the conflicts in German.
- Invalid files are rejected with a German error message.

## US-9: Editor workflow distinguishes new and override

As a user, I want the editor to make it clear whether I am creating something new or changing a project item, so that I do not accidentally duplicate or overwrite the wrong thing.

Acceptance criteria:
- Applying a draft whose id matches a project recipe creates an override; a draft with a new id creates a new recipe.
- Duplicating a recipe creates a new id.
- The editor indicates whether the draft targets a new item or an override.
- Database manager edits to project entries become overrides and new entries become user items.

## US-10: Automation through the machine interface

As an AI agent, I want to manage user content through `window.kochcraft`, so that I can inspect, modify and exchange content programmatically.

Acceptance criteria:
- `window.kochcraft.userContent` lists entries, applies recipe and database changes, deletes, reverts, restores, reconciles updates and exports/imports the document.
- `window.kochcraft.help()` documents the group and format.
- Changes persist and open screens refresh automatically.
