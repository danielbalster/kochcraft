# State: User Content

Status: implemented
Approval: pending user approval

## Current State

- The user content layer is implemented in IndexedDB (`userContent` store, document key `main`) for recipes and the ingredient, equipment, processing, unit and allergen databases, with new, modified and deleted entries, embedded data URL media and migration of legacy editor database user entries.
- Resolution helpers blend project master data with the user content layer; `useRecipes`, `useEquipment`, `useEquipmentCatalog`, `useEditorDatabase` and `useProcessings` subscribe to `kochcraft:user-content-changed`, so all catalog, cooking, compiler, sub-recipe, relation, info, allergen, menu and assistant screens consume effective content.
- The editor applies validated drafts through `Übernehmen` as new recipes or overrides, converts draft images to compressed data URLs and indicates the draft target; the database manager writes overrides and new entries through the layer with `Eigene`/`Geändert` markers.
- Deletions and hiding use reference lookup across recipes, databases and menus; blocked deletions show a German reference list with links. Overrides revert to project content and hidden items restore from `Meine Änderungen`.
- `Meine Änderungen` lists all entries with kind/status filters, search, open, remove, revert and restore actions plus JSON export/import with merge, branch-on-conflict and German validation errors.
- Project update reconciliation compares project data and stored hashes, keeps unchanged overrides, branches conflicting or disappeared user entries to variant ids, reports German summaries and stores `lastReconcile`.
- Hard schema conflicts show a German warning dialog with the affected list, export option and confirmation before discarding incompatible entries and accepting the new schema version.
- `window.kochcraft.userContent` exposes the layer and `help()` documents it; `specs/recipe-editor/machine-interface.md` is updated.
- Targeted tests cover resolution, migration, reference lookup, reconciliation branching, export/import merge and schema conflict discard; `npm run typecheck`, `npm test` and `npm run build` pass.

## Open Questions

- None.

## Next Steps

- Await user review and approval.
