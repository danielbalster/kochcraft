# Tasks: User Content

- [x] Write user content specification, decisions, technical design and user stories.
- [x] Add `userContent` IndexedDB store, document model, signatures and migration from existing editor database user entries.
- [x] Extend the project content manifest with the content schema version covering recipes and databases.
- [x] Implement the resolution layer for effective recipes and effective editor database with change events and caching.
- [x] Route catalog, recipe, cooking, compiler, sub-recipe, relation, info, allergen, menu and assistant consumers through effective content.
- [x] Add subtle German markers for user content in catalog, detail, info, database and editor lists.
- [x] Add editor apply action for drafts as new recipe or override, including media conversion and editor target indication.
- [x] Connect database manager writes and deletions to the user content layer with override semantics.
- [x] Implement reference lookup across recipes, databases and menus with German warning list and navigation actions.
- [x] Implement reference-protected deletion, hiding and reverting in editor, database manager and overview.
- [x] Implement modifications overview view with search, kind/status filters, open, remove, revert and restore actions.
- [x] Implement project update reconciliation with base-signature comparison, conflict branching, stale deletion cleanup and German summary.
- [x] Implement hard schema conflict warning dialog with affected list, export option, confirmation and discard reporting.
- [x] Implement single JSON export and import with embedded media, merge, branch-on-conflict and German validation errors.
- [x] Extend `window.kochcraft` with the `userContent` group and update `help()` and machine-interface documentation.
- [x] Add targeted tests for resolution, reference checks, reconciliation branching and export/import merge.
- [x] Verify with `npm run typecheck`, `npm test` and `npm run build`, then ask the user for review and approval.
