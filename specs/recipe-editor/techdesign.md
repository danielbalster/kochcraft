# Technical Design: Recipe Editor

## Shared Data

The editor produces and consumes the recipe schema described in the recipe catalog technical design. It reuses shared TypeScript types from `src/lib/types.ts` and helpers from `src/lib/recipes.ts`.

## Draft Model

```ts
interface RecipeDraft {
  id: string;
  recipeId: string;
  updatedAt: number;
  recipe: Recipe;
  images: DraftImage[];
  source: 'new' | 'catalog' | 'import';
}

interface DraftImage {
  id: string;
  fileName: string;
  mimeType: string;
  blob: Blob;
}
```

Drafts are stored in the `recipeDrafts` IndexedDB object store through `getRecipeDraft` and `putRecipeDraft`.

## Editor Workspace

- Route `/editor` renders a draft list and an editor panel in `src/pages/EditorPage.tsx`, with a top-level view switch between recipes, databases and `Meine Änderungen`.
- Draft list actions: create, open, duplicate, delete, import JSON and pick a catalog recipe through `CatalogRecipePicker`.
- Catalog recipe picker filters by name, category and tag; the search button applies the filters and selecting a result loads the recipe into a draft.
- Editor panel tabs: Grunddaten, Medien, Zutaten, Geräte, Phasen, Vorbereitung, Schritte, Food Compiler and Prüfen & Export. Each tab renders one editor section, resets to Grunddaten when another draft is opened and shows its validation issue count; the Prüfen & Export tab shows the total issue count and validation summary.
- `IngredientListEditor`, `PreparationListEditor` (including nested Unterschritte) and `StepListEditor` share collapsible cards with summary headers, per-item and bulk expand/collapse, up/down reorder buttons and automatic expansion for newly added entries; responsive styles keep the controls usable on phone, tablet and desktop.
- Shared form components live in `src/components/RecipeEditorForms.tsx`; compiler authoring lives in `src/components/CompilerEditor.tsx`; database management lives in `src/components/DatabaseManager.tsx`.
- Draft helpers live in `src/lib/recipeEditor.ts`; validation lives in `src/lib/recipeValidation.ts`.
- `listRecipeDrafts` and `deleteRecipeDraft` extend `src/lib/db.ts` for the draft workspace.
- Autosave persists all changed drafts through an effect watching the draft list.
- Recipe, ingredient, phase, preparation, step, compiler slot, option, preset and guidance ids are generated automatically; no editable id inputs are rendered.
- Ingredient editing selects from the ingredient database, fills name and default unit, and displays knowledge fields.
- Units use `UnitField` with the database unit list and a custom option; step ingredient processing uses `ProcessingField` with the processing database and a custom option.
- Preparation tasks edit optional nested Unterschritte with generated ids, title, description, duration, processing select, ingredient picker and equipment picker. Imported recipes normalize the subtask arrays into entries that the time plan renders as collapsible work step groups with non-transferable instructions.
- Preparation tasks carry `dependsOnPreparationIds`; steps carry `dependsOnStepIds` and `dependsOnPreparationIds`. The editor exposes searchable checkbox pickers, including combined base and option choices in compiler options; normalization cleans the arrays and `subRecipes.ts` prefixes references for included sub-recipes.
- Processing entries store an optional `action` verb used by the shared assistant/time plan substep splitter; `useProcessings()` loads the editable processings database for plan derivation.

## Reference Databases

- `src/lib/editorDatabase.ts` defines the stored model and merge logic.
- IndexedDB database `kochcraft` (version 2) adds an `editorDatabase` object store holding the full database document under key `main`.
- Seed files live under `public/data/editor/`: `version.json`, `ingredients.json`, `processing.json`, `units.json` and `allergens.json`; equipment seeds from `public/data/equipment.json`.
- Each stored item carries metadata `updatedAt`, `origin` (`seed`, `local`, `import`, `branch`), `modified` and optional `branchedFrom`.
- `ensureEditorDatabase()` creates the database from the seed on first run and merges a new seed version when `seedVersion` or `schemaVersion` changes.
- `mergeEditorDatabases(local, incoming, seedMode)` compares item signatures without metadata. Unmodified seed items update in seed mode; same-id conflicts keep the local item and add the incoming item with id `<id>-variante-<n>`, `branchedFrom` and a variant suffix in the name or label.
- Database export uses format `kochcraft-editor-database` with `schemaVersion`, `seedVersion`, `exportedAt` and the five collections. Import parses this document and merges it with branch-on-conflict.
- Ingredient entries store `preparation`, `storage`, `stock`, `freshness`, `cooling`, `nutrition`, `allergies`, `background`, `category`, `defaultUnit`, `tags`, `allergenIds` and the boolean dietary flags `vegan`, `vegetarian`, `halal`, `kosher`.
- Equipment entries store `description`, `usage`, `notes` and `hygiene`.
- Ingredient and equipment image fields use the shared `src/components/ImagePickerField.tsx` control with preview, device file picker, replacement and removal. Existing static image paths and picked data URLs both resolve through `assetUrl()`; picked files are resized and compressed to a data URL stored in the entry `image` field so database export/import remains self-contained.
- Processing entries store `name`, `category`, `action`, `description` and `note`; the collection is labeled `Processings`. Allergen entries store `name`, `description` and `note`; the collection is labeled `Allergene`.
- The database manager filters ingredient rows strictly by the active global dietary filter and edits dietary flags and equipment hygiene in the item forms.
- Recipe ingredients store an optional `catalogId` referencing an ingredient database entry.

## Machine Interface

- `src/lib/machineInterface.ts` installs `window.kochcraft` at startup and documents its methods through `help()`.
- API groups: `database` (get, exportJson, importJson, merge, list with optional dietary filter, upsert, remove), `recipes` (list with search/category/tag/dietary filters, get), `filters` (get, set, clear for the persisted global dietary filter), `drafts` (list, get, save, create, delete, exportJson) and `validate`.
- Mutating calls persist to IndexedDB and dispatch `kochcraft:database-changed` or `kochcraft:drafts-changed`; the editor reloads its state on these events.
- The machine-interface contract is documented in `specs/recipe-editor/machine-interface.md`.

## Compiler Section

- The compiler section edits the optional `compiler` field of the recipe: slots, options, presets and guidance as defined in the food compiler technical design.
- Slot editing covers name, description, selection mode, required flag, selection limits and default options.
- Option editing covers name, description, tip and contributions (ingredients, equipment, preparation tasks, phases, steps with insertion anchor, ingredient and step omissions).
- Preset editing maps slot ids to option ids; guidance entries carry title, text and optional slot reference.
- Compiler validation rules follow the food compiler technical design and produce German messages associated with the compiler section.

## Image Handling

- File input accepts image files from the device.
- Uploaded images are kept as blobs in the draft and previewed through object URLs that are revoked on cleanup.
- Each image gets a stable export file name derived from a safe recipe id and image name.
- Recipe JSON stores relative paths such as `media/recipes/<fileName>`.

## Validation Rules

- Required: id, title, description, servings greater than zero, at least one ingredient, at least one step, total minutes not negative.
- Ingredients: unique ids, non-empty names, non-negative amounts when provided.
- Preparation Unterschritte: unique ids per task, non-empty titles, non-negative durations and processing references present in the database when available.
- Dependencies: preparation-to-preparation, step-to-step and step-to-preparation references must exist, must not self-reference and must not form cycles; compiler option references are checked against base and option ids.
- Steps: unique ids, phase reference matching a phase id, non-negative durations, background timer minutes greater than zero when present.
- Phases: duration greater than zero, start minute not negative.
- Variant keys reference catalog equipment ids.
- Validation returns structured German messages associated with section and field so the UI can show inline hints and a summary.

## Export

- Download the recipe as `<recipe-id>.json`.
- Download each image file with its export file name.
- Show the relative media paths so they can be placed under the recipe media directory.
- Provide a copyable recipe index entry for new recipes.

## Import

- Read a recipe JSON file, validate basic shape and open it as a draft.
- Create placeholder image entries for referenced media paths that are not yet available and offer upload controls for them.
- Catalog recipes load directly into a draft; their existing media paths remain valid references and preview through `assetUrl()`.

## Integration

- Add an editor entry link to the application shell when the workspace is implemented.
- Update the recipe index file in the repository when a new recipe is published.


## Activity authoring

- `IngredientPrepRequirement`, `PreparationTask`, `PreparationSubtask`, `CookingStep`, `StepVariant` and `ProcessingItem` carry optional `activity?: 'busy' | 'waiting'`; assistant and menu tasks and substeps carry it through plan derivation.
- `normalizeImportedRecipe()` and `parseImportedDatabase()` keep only valid `busy` or `waiting` values and drop others, so automatic classification applies.
- `ActivitySelect` in `RecipeEditorForms.tsx` renders `Automatisch`, `Arbeit` and `Warten` for ingredient requirements, preparation tasks, Unterschritte, steps and step variants; the processing database form offers the same selector.
- Steps resolve variant activity through `resolveStep()`, and plan derivation propagates task or step activity onto generated substeps.
