# Spec: Equipment Mode

## Purpose

Equipment mode lets the user declare which kitchen equipment is available so that mandatory tools are confirmed and cooking steps adapt to suitable appliances.

## Goals

- Pre-select the mandatory equipment for a recipe.
- Let the user tick additional equipment that makes sense for the recipe.
- Adapt cooking steps when a recipe provides a variant for a selected appliance, such as a kitchen machine with cooking function, air fryer, steamer, sous-vide unit or plancha.
- Persist the equipment selection per recipe.

## Scope

In scope: shared equipment catalog, recipe equipment requirements, equipment selection screen, variant-aware step resolution, persistence and navigation.

Out of scope: appliance connectivity, remote control of kitchen devices, and inventory maintenance.

## Functional Requirements

### Equipment catalog

- A shared catalog lists equipment with German names and categories such as preparation, cooking, baking and multifunction.
- The catalog covers common tools such as kitchen knife, cutting board, peeler, scale, pot, pan, stove, induction cooktop, oven, air fryer, steamer, plancha, sous-vide unit, kitchen machine with cooking function, blender and immersion blender.
- Every equipment item carries a German hygiene and cleaning note covering cross-contamination, cleaning and care.
- The catalog provides a general list of kitchen hygiene rules and best practices.

### Recipe equipment requirements

- A recipe lists equipment items with a mandatory flag.
- Mandatory equipment is pre-ticked and cannot be unticked.
- Only equipment relevant to the recipe is offered: its listed equipment, variant-capable appliances and equipment referenced by its steps or preparation tasks.
- Optional relevant equipment can be ticked by the user; unrelated catalog items are hidden.

### Selection screen

- Equipment is grouped by category.
- The screen shows only equipment relevant to the recipe; the wider catalog is not displayed in full.
- Mandatory items show a German mandatory badge.
- Equipment that unlocks a recipe variant carries a hint badge.
- An info box explains which appliances adapt the cooking steps and whether a matching variant is currently active.
- Each relevant equipment item offers a collapsible `Hygiene & Reinigung` note.
- A general kitchen hygiene section lists the catalog's best-practice rules.
- Toggling equipment updates the persisted selection.

### Variant influence

- Cooking steps may define variants keyed by equipment id.
- When the selected equipment includes a variant key, the cooking mode uses the variant instruction, duration and equipment state.
- The first matching variant in a step is applied.
- Variants are shown to the user in the cooking mode with the appliance name.

### Persistence and navigation

- The equipment selection persists per recipe in IndexedDB.
- Without a saved selection, the mandatory equipment is active.
- The screen links back to the time plan and forward to preparation.

## Success Criteria

- Steak mit Kartoffeln shows its mandatory kitchen tools pre-ticked and disabled.
- Selecting the kitchen machine with cooking function on Kürbissuppe mit Ingwer or Kichererbsen-Curry activates the appliance variant hint.
- Selecting a steamer, sous-vide unit or plancha activates matching recipe variants where provided.
- Ticking the air fryer on Ofengemüse mit Feta activates the air-fryer variant.
- Starting cooking mode with the variant appliance selected shows the adapted instructions and durations.
- The equipment selection survives reloads.
- Recipes show no equipment or accessories that their content does not use, such as a garlic press when garlic is chopped or a baker's oven for a stovetop dish.
