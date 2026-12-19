# User Story: Equipment Mode

## US-1: See which equipment the recipe requires

As a home cook, I want to see the required tools already ticked so that I know what to get ready.

Acceptance criteria:
- Mandatory equipment is pre-ticked and marked as mandatory.
- Mandatory items cannot be unticked unless a selected alternative tool replaces them.
- Equipment is grouped by category with German names.

## US-2: Add matching equipment from my kitchen

As a home cook, I want to tick the appliances I own that fit the recipe so that the recipe uses them where suitable.

Acceptance criteria:
- Only equipment relevant to the recipe is shown; unrelated catalog items are hidden.
- Any optional relevant item can be ticked and unticked.
- Ticking a replacing tool shows which base tool it supersedes and unticks that base tool.
- The selection is saved per recipe and restored later.
- A hint marks equipment that adapts the recipe flow or steps.

## US-3: Replace a base tool with an alternative

As a home cook with a plancha, teppan, air fryer or multifunction kitchen machine, I want the selected alternative to take over from the tool it replaces so that I do not need both.

Acceptance criteria:
- Selecting plancha or teppan activates the matching variants for pancakes and potato fritters and drops the frying pan requirement.
- Selecting the air fryer on an oven dish drops oven and baking tray and uses the air-fryer instructions.
- Selecting the kitchen machine with cooking function drops mixer, pot and stove where replaced and uses its merged flow.

## US-4: Get adapted cooking steps and flows

As an owner of an air fryer, plancha, teppan, grill, kitchen machine with cooking function, steamer, sous-vide unit or kitchen machine with cooking function, I want adapted instructions when I select my appliance so that I can follow the recipe with that device.

Acceptance criteria:
- Selecting a suitable appliance activates its step or flow variant for the recipe.
- A flow variant replaces, removes, merges or adds steps and adjusts phases, instructions, durations and equipment.
- Cooking mode shows the adapted instruction, duration, equipment and step count and labels the active appliance variant.
- Time plan, preparation, assistant plan and menu use the same resolved flow.

## US-5: Grill on gas or charcoal or cook on a teppan

As a home cook with a gas grill, charcoal grill or teppan, I want suitable recipes to offer grill or teppan instructions.

Acceptance criteria:
- Gas grill, charcoal grill and teppan exist in the equipment catalog with German descriptions and hygiene notes.
- Grilled recipes offer matching gas-grill and charcoal-grill variants.
- Teppan offers variants for griddle dishes such as pancakes, potato fritters, tortillas and stir-fried dishes.

## US-6: Move through the flow

As a home cook, I want to continue to preparation after choosing equipment.

Acceptance criteria:
- A back action returns to the time plan.
- A primary action continues to preparation.

## US-7: Replace common tools broadly with capability-based alternatives

As a home cook, I want my plancha, teppan or kitchen machine to replace the tools it can handle in any recipe so that I can follow recipes without reaching for redundant equipment.

Acceptance criteria:
- Plancha and teppan are offered on every recipe that uses a frying pan and rewrite pan instructions even without an authored variant.
- The kitchen machine is offered where a recipe uses a whisk, hand mixer, mixer, blender, moulinette, scale, pot or stove, and rewrites those tool references and equipment lists automatically.
- On sauces, soups and curries the kitchen machine uses its bowl, stirring attachment, heating and integrated scale; authored flow variants merge steps for Béchamel, Velouté, Espagnole, Béarnaise, Hollandaise, Kürbissuppe, Curry, Linsensuppe and Risotto.
- The stove stays required when the recipe still cooks in a pan on the stove.

## US-8: Use a bread slicing machine or herb chopper instead of a knife

As a home cook with a bread slicing machine, moulinette or blender, I want recipes to use them for bread slicing and herb mincing so that I get faster and more even results.

Acceptance criteria:
- A bread slicing machine is offered on recipes that slice bread and rewrites bread slicing steps to use the machine.
- When only bread slicing uses the knife, the knife is superseded; otherwise it remains for other cutting tasks.
- A moulinette or blender is offered on recipes that mince herbs or garlic and rewrites the matching clauses to use the tool.
- Preparation tasks and heat-up tasks follow the same equipment replacements.
