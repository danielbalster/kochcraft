# Technical Design: User Content

## Architecture

The app resolves effective content from two inputs:

1. Project master data fetched from the static deployment: recipes from `public/data/recipes/`, catalog databases from `public/data/editor/` and `public/data/equipment.json`.
2. The local user content layer stored in IndexedDB.

A shared resolution layer combines both into effective recipes and an effective `EditorDatabase`. All existing consumers (`loadRecipes`, `loadEquipmentCatalog`, `ensureEditorDatabase`, `useRecipes`, `useEditorDatabase`, `useProcessings`, `useCatalogRefs`, `useAllergens`) read resolved data and subscribe to a `kochcraft:user-content-changed` event.

## Data Model

```ts
type UserContentStatus = 'new' | 'modified' | 'deleted';
type UserContentCollection = 'recipes' | 'ingredients' | 'equipment' | 'processing' | 'units' | 'allergens';

interface UserContentEntry<T> {
  id: string;
  status: UserContentStatus;
  updatedAt: number;
  baseSignature?: string; // project item signature when the override was created or last reconciled
  baseVersion?: string; // project seed version of the base item
  item?: T; // absent for deleted entries
  branchedFrom?: string;
}

interface UserContentDocument {
  format: 'kochcraft-user-content';
  schemaVersion: number; // content schema version the user content was authored against
  projectVersion: string; // project seedVersion/recipesVersion at last reconciliation
  updatedAt: number;
  lastReconcile?: UserContentReconcileSummary;
  projectHashes?: Partial<Record<UserContentCollection, Record<string, string>>>; // internal baseline for added/updated reporting, excluded from export
  recipes: UserContentEntry<Recipe>[];
  ingredients: UserContentEntry<IngredientCatalogItem>[];
  equipment: UserContentEntry<EquipmentItem>[];
  processing: UserContentEntry<ProcessingItem>[];
  units: UserContentEntry<UnitItem>[];
  allergens: UserContentEntry<AllergenItem>[];
}
```

- Recipes store images and video references as compressed data URLs or static media paths; user-added media is stored as data URLs so export/import stays self-contained. `assetUrl()` already passes `data:` and `blob:` URLs through unchanged.
- Database items keep the existing image handling with data URLs supported by `ImagePickerField`.
- Signatures reuse the existing stable-stringify item signature without metadata.

## Persistence

- Add a `userContent` object store to the `kochcraft` IndexedDB database (version bump) holding the single document under key `main`.
- Existing stored `editorDatabase` user entries (`origin` `local`, `import`, `branch`, or `modified: true`) migrate into user content entries on first load: new ids become `new`, matching seed ids become `modified`, and unmodified seed entries are dropped because project seed data is fetched fresh.
- `recipeDrafts` remains unchanged as the editor staging store.
- Project update reconciliation persists the reconciled document and its summary.

## Resolution Layer

- `loadProjectContent()` fetches project recipes, project database seed and the extended version manifest `public/data/editor/version.json` carrying `seedVersion`, `schemaVersion`, `contentSchemaVersion` and `recipesVersion` for all content.
- `resolveRecipes(projectRecipes, document)` returns effective recipes: project recipes replaced by `modified` entries, hidden by `deleted` entries, plus `new` recipes in deterministic order.
- `resolveDatabase(projectDatabase, document)` returns an effective `EditorDatabase` with the same rules for the five collections.
- Effective recipes are cached per user content revision together with project data and invalidated on `kochcraft:user-content-changed`.
- Every list, search, filter, daily suggestion, discovery carousel, recipe page, sub-recipe resolver, relation resolver, info page, check-in, equipment selection, time plan, preparation, cooking, compiler, step test, allergen summary, menu and assistant flow consumes effective recipes and effective database through the existing helpers.

## Editor Integration

- Recipe drafts carry a target (`new` or `modified` with `baseId`) derived from whether the recipe id exists in the effective catalog.
- `Übernehmen` in `EditorPage` validates the draft, converts draft images to compressed data URLs, and writes a `new` or `modified` entry through the user content store; editor database saves write through the same store so overrides and new entries are recorded explicitly.
- `Duplizieren` assigns a new id and creates a `new` entry target.
- `CatalogRecipePicker` loads project and user recipes; loading a project or overridden recipe sets the override target.
- The database manager shows project seed, overrides and new entries with subtle `Eigene`/`Geändert` markers and offers deleting entries through reference-protected deletion.
- A new `Meine Änderungen` view in the editor lists all entries across collections with kind/status filters, search, open, remove, revert and restore actions and the JSON export/import controls.

## Reference Check

- A shared `findReferences(collection, id, effectiveRecipes, effectiveDatabase, menus)` helper scans:
  - Recipes: `relatedRecipeIds`, ingredient `subRecipeId` references, menu entries referencing the recipe.
  - Ingredients: recipe ingredient `catalogId` and allergen tags, ingredient `similarIds`/`replacesIds`/`allergenIds`, equipment relation ids.
  - Equipment: recipe equipment variants, equipment `similarIds`/`replacesIds`/`autoReplacesIds`/`contextualReplaces` relation references, equipment `processingIds`.
  - Processing: equipment `processingIds` and recipe preparation subtask/processing references.
  - Units: recipe ingredient `unit` and unit references in editor content.
  - Allergens: ingredient `allergenIds` in recipes and database entries.
- The helper returns typed reference entries with kind, id, title and a navigation target.
- Deletion and hiding call the helper first. With references present, the UI shows the German warning list and blocks the action; each reference offers an action to open the item or jump to the affected section.

## Project Update Reconciliation

- Reconciliation runs on load when the project `seedVersion` or `schemaVersion` differs from the document, and through the update flow after a new deployment is activated.
- Hard conflict first: if `schemaVersion` in the manifest is incompatible with `document.schemaVersion`, the app opens a German warning dialog listing affected entries and offering export. On confirmation the incompatible entries are cleared, the document schema version is updated and the summary reports the discarded entries. Cancel keeps the old layer inactive until the user confirms or deletes the modifications.
- Otherwise, per collection:
  - Project signature equals stored `baseSignature`: keep the override and refresh `baseSignature`/`baseVersion`.
  - Project signature differs from `baseSignature`: branch the user entry to a new id (database suffix `-variante-<n>` with a `(Variante n)` name/label suffix; recipe new generated id with `(Variante n)` title suffix), keep the updated project item under the original id, and report the branch.
  - `deleted` entries whose project item still exists remain hidden; entries whose project item disappeared are dropped and reported.
  - `new` entries colliding with newly added project ids branch to a new id and the project item keeps the original id.
  - `new` entries without collision stay.
  - Project items without a user entry simply update.
- Reconciliation writes `projectVersion`, `lastReconcile`, the internal `projectHashes` baseline and dispatches `kochcraft:user-content-changed`.

## Export and Import

- Export format `kochcraft-user-content` with `format`, `schemaVersion`, `projectVersion`, `exportedAt` and the six entry collections; embedded media travel as data URLs.
- Import parses and validates the document, rejects wrong formats and invalid shapes with German errors, then merges:
  - Equal entries by id and status and content stay unchanged.
  - New ids/slots are added.
  - Same-id conflicts between local and imported user content compare content and branch the imported entry to a variant id, reporting it.
  - Deletion entries merge as deletions; local overrides with different content branch the imported change.
- Imported entries become active immediately via the change event.

## Machine Interface

- Extend `window.kochcraft` with a `userContent` group: `get`, `list`, `exportJson`, `importJson`, `reconcile`, `applyRecipe`, `applyDatabaseItem`, `deleteItem`, `revert`, `restore`, `checkReferences`.
- Update `help()` and `specs/recipe-editor/machine-interface.md` with the new group and format.
- Mutations persist to IndexedDB and dispatch `kochcraft:user-content-changed`.

## Integration

- Extend `public/data/editor/version.json` as the content manifest for recipes and databases (`contentSchemaVersion` plus `recipesVersion`). Bump `recipesVersion` when recipe content changes and `seedVersion` when database seed content changes.
- Update `useRecipes`, `useEditorDatabase`, `useProcessings` and `useCatalogRefs` to subscribe to user content changes and resolve effective content.
- Add German labels and subtle markers for user content in catalog cards, recipe detail, info pages, database manager and editor lists.
- No server, account or network storage is introduced.
