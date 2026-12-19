# Spec: Equipment Mode

## Purpose

Equipment mode lets the user declare which kitchen equipment is available so that mandatory tools are confirmed and cooking steps adapt to suitable appliances, including alternatives to a base tool and multifunction appliances that replace or combine several steps.

## Goals

- Pre-select the mandatory equipment for a recipe.
- Let the user tick additional equipment that makes sense for the recipe.
- Let a selected alternative tool replace the base tool it supersedes, such as plancha or teppan for a frying pan, air fryer for oven and baking tray, or a kitchen machine with cooking function for mixer, pot and stove.
- Adapt whole recipe flows when a recipe provides a flow variant for a selected appliance: replace, remove, merge or add steps and adjust phases, instructions, durations and equipment.
- Adapt individual step instructions through step variants.
- Persist the equipment selection per recipe.

## Scope

In scope: shared equipment catalog with replacements, recipe equipment requirements, equipment selection screen, replacement-aware selection, step and flow variant resolution, persistence and navigation.

Out of scope: appliance connectivity, remote control of kitchen devices, inventory maintenance and a global kitchen inventory across recipes.

## Functional Requirements

### Equipment catalog

- A shared catalog lists equipment with German names and categories such as preparation, cooking, baking and multifunction.
- The catalog covers common tools such as kitchen knife, cutting board, peeler, scale, pot, pan, stove, induction cooktop, oven, air fryer, steamer, plancha, teppan, gas grill, charcoal grill, sous-vide unit, kitchen machine with cooking function, blender and immersion blender.
- Equipment entries declare what they replace, such as plancha and teppan replacing the frying pan, air fryer replacing oven and deep fryer, and the kitchen machine with cooking function replacing stand mixer, immersion blender, pot and stove. A recipe flow variant can declare additional recipe-specific replacements, such as an air fryer superseding the baking tray on Ofengemüse or the frying pan and stove on Kartoffelpuffer.
- Every equipment item carries a German hygiene and cleaning note covering cross-contamination, cleaning and care.
- The catalog provides a general list of kitchen hygiene rules and best practices.

### Recipe equipment requirements

- A recipe lists equipment items with a mandatory flag.
- Mandatory equipment is pre-ticked and cannot be unticked, unless a selected alternative tool replaces it.
- Only equipment relevant to the recipe is offered: its listed equipment, variant-capable appliances and equipment referenced by its steps, flow variants or preparation tasks.
- Optional relevant equipment can be ticked by the user; unrelated catalog items are hidden.

### Selection screen

- Equipment is grouped by category.
- The screen shows only equipment relevant to the recipe; the wider catalog is not displayed in full.
- Mandatory items show a German mandatory badge.
- Equipment that unlocks a step or flow variant carries a hint badge.
- Equipment that replaces a recipe tool shows what it replaces, and a replaced tool is shown as superseded by the selected alternative.
- An info box explains which appliances adapt the cooking steps and whether a matching variant is currently active.
- Each relevant equipment item offers a collapsible `Hygiene & Reinigung` note.
- A general kitchen hygiene section lists the catalog's best-practice rules.
- Toggling equipment updates the persisted selection.

### Alternative selection

- When the selected equipment includes a tool that replaces another selected or mandatory tool, the replaced tool is no longer active.
- Unticking the replacing tool restores the mandatory base tool.
- Equipment ids in a resolved step are replaced by the selected replacement tool where that replacement applies.

### Variant influence

- Cooking steps may define step variants keyed by equipment id that override instruction, duration, equipment state, equipment list and tests.
- A recipe may define flow variants keyed by equipment id that replace, remove, merge or add steps, adjust phases and override total time.
- Flow variant steps merge into the base flow at the position of their replaced steps; steps without replaced step ids are placed after the base steps of their phase.
- The first matching flow variant in declaration order is applied, then step variants on the resulting steps.
- Cooking mode shows adapted instructions, durations, equipment and tests; the active appliance is labelled.
- Time plan, preparation, assistant plan and menu schedule resolve the same flow and step variants and equipment replacements.

### Persistence and navigation

- The equipment selection persists per recipe in IndexedDB.
- Without a saved selection, the mandatory equipment is active.
- The screen links back to the time plan and forward to preparation.

## Success Criteria

- Steak mit Kartoffeln shows its mandatory kitchen tools pre-ticked and disabled.
- Selecting the kitchen machine with cooking function on Kürbissuppe mit Ingwer activates the merged flow variant: mixing, cooking and blending happen in the machine bowl, and pot, stove and immersion blender are superseded.
- Selecting plancha or teppan on Amerikanische Pancakes or Kartoffelpuffer supersedes the frying pan and activates a plancha or teppan flow with more space and adapted browning instructions.
- Ticking the air fryer on Ofengemüse mit Feta supersedes oven and baking tray, activates the air-fryer variant and adapts the phase names.
- Selecting the gas grill or charcoal grill on a grilled dish activates its grill variant.
- Selecting plancha or teppan on standard pan recipes adapts preheat and cooking steps across the recipe collection; selecting teppan on griddle-style dishes adapts them to the teppan.
- Starting cooking mode with the variant appliance selected shows the adapted instructions, durations and step count.
- The equipment selection survives reloads.
- Recipes show no equipment or accessories that their content does not use, such as a garlic press when garlic is chopped or a baker's oven for a stovetop dish.
