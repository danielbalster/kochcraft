# Spec: Equipment Variations

## Purpose

Kitchen tools are not always a single fixed object. Containers, for example, differ by class (Gastronorm, Frischhaltedose, Vorratsdose), size (GN 1/2 at 65 mm, 1 l, 0.5 l, ...) and material (Edelstahl, Plastik, Glas), and the right choice depends on the task. Equipment entries gain optional variations so the catalog can describe these choices and the user can pick them per recipe.

## Goals

- Add the kitchen tool `Behälter` to the equipment catalog with its variation axes and typical uses.
- Describe common Gastronorm sizes, depths and their typical uses.
- Let the user choose a variation per selected equipment item in the equipment selection screen.
- Show variations and their notes on the equipment info page and include them in catalog search.
- Let the Recipe Editor author types and variation axes.

## Scope

In scope: equipment `type` and variation axes in the data model, the `Behälter` seed entry with class/size/material axes and GN usage notes, variation pickers on the equipment selection screen, persisted per-recipe variation choices, catalog info page rendering, catalog search matching, Recipe Editor authoring, import normalization, machine interface documentation, seed version bump and targeted tests.

Out of scope: automatic adaptation of recipe instructions or step durations from variation choices, automatic container size recommendations, inventory tracking, and automatic conversion between sizes.

## Functional Requirements

### Variations model

- An equipment entry may declare a `type` such as `Behälter`.
- An equipment entry may declare ordered variation axes with a stable `id`, a German `label`, non-empty `options` and optional `notes` keyed by option or by a part of an option.
- Axis ids, options and notes are trimmed and deduplicated. Options remain independent; the app does not enumerate the full cartesian product.
- For a composite option such as `GN 1/2@65mm`, the note lookup combines the note for the base part (`GN 1/2`) and the note for the suffix (`65mm`), joined with ` · `.

### Behälter seed entry

- The catalog includes `Behälter` in category `Vorbereitung` with `type: Behälter`, description, usage, hygiene note, similar tools, possible processings, image prompt and image.
- Class options: `Gastronorm`, `Frischhaltedose`, `Vorratsdose`.
- Size options cover Gastronorm footprints GN 1/2, GN 1/3, GN 1/4, GN 1/6 and GN 1/9 with depths 20 mm, 40 mm, 65 mm and 100 mm where sensible, plus litre sizes such as `0.5l`, `1l`, `1.5l` and `2l`.
- Material options: `Edelstahl`, `Plastik`, `Glas`.
- Typical uses are recorded as notes: GN 1/2 for Aufläufe, Lasagne, Braten, große Salate and Backofen-Nutzung; GN 1/3 for Beilagen, Meal Prep für mehrere Tage and Panierstraße; GN 1/4 for Einzelportionen, Reste, Aufschnitt and Käse im Kühlschrank; GN 1/6 for Dips, Saucen, geschnittenes Gemüse and Mise en Place; GN 1/9 for Kräuter, Gewürze and Toppings.
- Depth notes explain that 65 mm and 100 mm are common standard depths while 20 mm and 40 mm suit Panierstraße and shallow preparation.

### Info page and search

- The equipment info page shows `Typ` when present and a `Variationen` section with each axis label, its options and its notes.
- Catalog search matches equipment type, axis labels, options and notes in addition to id, name and category.

### Equipment selection

- When an equipment item with variations is active on the equipment selection screen, the screen shows one select per variation axis with the resolved selection and the note for the selected option.
- A default selection falls back to the first option per axis; stored values that are not part of the axis options are ignored.
- The chosen variation is persisted per recipe and equipment item in `RecipeState.equipmentVariations`.
- The active variation is summarized next to the equipment name.
- Unticking an equipment item keeps its stored variation for later re-selection.

### Authoring and data exchange

- The Recipe Editor database manager edits the equipment `type` and variation axes, including labels, options and notes.
- Database import normalizes the new fields and drops empty axes and options.
- The machine interface help documents the new equipment fields.
- The editor database seed version advances so existing browser databases receive the Behälter entry.

## Success Criteria

- Selecting the `Behälter` equipment in a recipe shows class, size and material selectors, displays the matching typical use and persists the choice across reloads.
- The Behälter info page lists type, all variation axes and the GN typical uses.
- Searching the catalog for `Gastronorm` finds `Behälter`.
- The Recipe Editor can add, edit and remove variation axes and preserves them through import and export.
- Type check, test suite and production build pass.
