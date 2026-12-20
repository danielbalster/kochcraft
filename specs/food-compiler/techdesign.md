# Technical Design: Food Compiler

## Architecture / Data

### Schema extension

The Recipe type gains an optional field:

```ts
interface Recipe {
  // existing fields
  compiler?: CompilerConfig;
}

interface CompilerConfig {
  slots: CompilerSlot[];
  presets?: CompilerPreset[];
  guidance?: CompilerGuidance[];
}

interface CompilerSlot {
  id: string;
  name: string;
  description?: string;
  selection: 'single' | 'multi';
  required?: boolean;
  minSelections?: number;
  maxSelections?: number;
  defaultOptionIds?: string[];
  options: CompilerOption[];
}

interface CompilerOption {
  id: string;
  name: string;
  description?: string;
  tip?: string;
  ingredients?: Ingredient[];
  equipment?: RecipeEquipment[];
  preparation?: PreparationTask[];
  phases?: Phase[];
  steps?: CompilerOptionStep[];
  omitIngredientIds?: string[];
  omitStepIds?: string[];
}

interface CompilerOptionStep extends CookingStep {
  afterStepId?: string;
}

interface CompilerPreset {
  id: string;
  name: string;
  description?: string;
  selection: Record<string, string[]>;
}

interface CompilerGuidance {
  id: string;
  title: string;
  text: string;
  slotId?: string;
}
```

Recipe state extension:

```ts
interface RecipeState {
  // existing fields
  compilerSelection?: Record<string, string[]>;
}
```

### Selection semantics

- A selection maps slot ids to ordered option id lists.
- Single slots hold at most one option id; required single slots must hold one.
- Multi slots respect `minSelections` and `maxSelections` when provided.
- Stored selections referencing unknown slots or options are filtered to valid entries; defaults fill missing required slots.
- Default selection is built from `defaultOptionIds` when present; otherwise empty lists.

### Compilation rules

`compileRecipe(recipe, selection)` returns a new Recipe:

1. Start from shallow copies of the base recipe fields.
2. Resolve the effective selection (validate/filter, fill defaults).
3. Iterate selected options in slot order and option order:
   - Ingredients: option ingredients with an existing id override the matching fields; new ids are appended; `omitIngredientIds` remove entries.
   - Equipment: merge by id; `mandatory` is true when either entry requires it.
   - Preparation: merge by id or append; `omitStepIds` applies to cooking steps only.
   - Phases: merge by id or append.
   - Steps: base steps stay in order; option steps with `afterStepId` are inserted after the referenced step, others are appended; `omitStepIds` remove steps after insertion.
   - Ingredients referenced by steps keep the top-level id.
4. Recompute `totalMinutes` from merged phases when option phases or option steps with durations contribute timing; otherwise keep the base value.
5. Set `leadTimeMinutes` to the maximum of base lead time and durations of preparation tasks of at least one hour contributed by options.
6. Carry over id, title, description, images, videos, seasons, tags, servings and buffer from the base recipe.
7. Strip the `compiler` section from the returned recipe so flow pages treat it as a normal recipe.

`hasCompiler(recipe)` checks for a non-empty slot list. `compileRecipe` returns the base recipe unchanged when no compiler section exists.

## Helpers and Components

- `src/lib/foodCompiler.ts` — schema helpers: `hasCompiler`, `defaultCompilerSelection`, `resolveCompilerSelection`, `applyCompilerPreset`, `isCompilerPresetActive`, `missingRequiredSlots`, `isCompilerSelectionReady`, `compileRecipe`, `compilerSummary`.
- `src/lib/useFlowRecipe.ts` — React hook that loads recipes and recipe state, returns the resolved compiled recipe, the raw recipe, the selection, readiness, missing slots, loading and a selection updater that persists `compilerSelection` and clears derived flow state while keeping `portions`.
- `src/components/CompilerPanel.tsx` — German configurator: presets, slots with radio or checkbox options, option descriptions and tips, guidance list, compiled summary.
- `src/components/CompilerNotice.tsx` — German notice on flow pages when required compiler slots are not yet configured.
- `RecipePage` renders `CompilerPanel` when `hasCompiler(recipe)` is true and uses the compiled recipe for metadata and counts.
- `IngredientCheckinPage`, `TimePlanPage`, `EquipmentPage`, `PreparationPage` and `CookingPage` consume `useFlowRecipe` instead of resolving the raw recipe directly.
- `src/lib/recipeValidation.ts` validates compiler structure and references with German messages and is shared by the Recipe Editor.
- `src/components/CompilerEditor.tsx` provides the editor forms for slots, options, presets, guidance and omissions.

## Screens and Interactions

- Catalog and daily suggestion include compiler recipes unchanged; their tags mark them as compiler recipes.
- Recipe detail page: media, intro, portions and metadata from the compiled recipe, followed by the configurator for compiler recipes, then the existing flow links.
- Configurator order: guidance (base technique), presets, slots, compiled summary.
- Slot controls: single slots as radio buttons, multi slots as checkboxes; option tips appear inline under the option or as subtle hints.
- Preset chips apply the mapped selection to all mentioned slots and mark the matching preset as active.
- Changing any option persists the selection immediately and resets derived flow state; the page shows a German note that flow progress restarts when the selection changes.
- Re-entering the flow from any route restores the selection and compiles the same recipe.

## Persistence

- Selection persists in the existing `recipeState` IndexedDB store under the base recipe id in `RecipeState.compilerSelection`.
- Editing a selection writes the new selection and removes `ingredients`, `equipment`, `preparationDone` and `cooking` from the state while preserving `portions`.
- No schema migration is required because the new state and recipe fields are optional.

## Seed Content

Compiler recipes are regular JSON files in `public/data/recipes/` listed in `index.json`, with images in `public/media/recipes/`:

- `pizza` — dough/technique base, sauce, cheese, toppings.
- `pasta` — pasta, sauce, protein/vegetables, finishing.
- `bowl` — grain base, protein, vegetables, sauce, crunch.
- `salad` — greens, protein, vegetables, dressing, crunch.
- `curry` — curry base, protein, vegetables, sides.
- `belegte-brote` — bread, spread, toppings (Belegte Brote/Schnittchen).
- `sushi` — rice, filling, format, seasoning; technique focus on rice and rolling/slicing.
- `brot-backen` — flour, leavening, additions, shape; technique focus on kneading, rising, shaping and baking with appliance variants.
- `tapas` — multi-select tapas slot (two to five tapas), optional extras slot and presets for classic, vegetarian, fish, fiesta, quick and vegan platters; the base recipe handles timing and plating.

Each seed includes cuisine-specific options and presets from the expanded recipe content, and fish or meat options carry replacement alternatives.

Each seed defines German slots, options, presets, guidance and at least one image.

## Recipe Editor Integration

- The editor adds a compiler section available for every recipe: toggle compiler mode and edit slots, options, presets and guidance.
- Option editing includes ingredients, equipment, preparation tasks, phases, steps with insertion anchor, omissions and tip.
- Options reuse the same form patterns as the base recipe sections where practical.
- Compiler validation rules: unique slot ids, unique option ids per slot, valid default option ids, single slots with at most one default, valid preset slot and option references, required single slots with a default or user choice, selection limits within the option count, unique option step ids across the compiled recipe and phase references that exist in base or option phases.
- Drafts store the compiler section inside the recipe object; validation messages appear in German in the compiler section and in the export summary.
