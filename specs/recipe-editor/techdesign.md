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

- Route `/editor` renders a draft list and an editor panel in `src/pages/EditorPage.tsx`.
- Draft list actions: create, open, duplicate, delete, load catalog recipe and import JSON.
- Editor panel sections: basics, media, ingredients, equipment, phases, preparation, steps, variants, compiler and validation summary.
- Shared form components live in `src/components/RecipeEditorForms.tsx`; compiler authoring lives in `src/components/CompilerEditor.tsx`.
- Draft helpers live in `src/lib/recipeEditor.ts`; validation lives in `src/lib/recipeValidation.ts`.
- `listRecipeDrafts` and `deleteRecipeDraft` extend `src/lib/db.ts` for the draft workspace.
- Autosave persists all changed drafts through an effect watching the draft list.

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
