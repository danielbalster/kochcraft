# Decisions: Equipment Mode

## D-001: Shared equipment catalog

Status: Accepted

Decision: Store equipment items with German names, categories and replacement relations in `public/data/equipment.json`; recipes reference equipment ids.

Consequences: Names are defined once, categories stay consistent, and recipes remain concise.

## D-002: Mandatory equipment always active

Status: Accepted

Decision: Treat mandatory recipe equipment as pre-selected and non-removable; merge it into any stored selection. A mandatory item that is replaced by a selected alternative tool is superseded and inactive while the alternative stays selected.

Consequences: Recipe requirements cannot be accidentally disabled, and stored selections stay consistent with recipe changes.

## D-003: Optional equipment selectable from the whole catalog

Status: Superseded

Decision: Show all catalog equipment grouped by category; any non-mandatory item can be ticked.

Consequences: Superseded by D-008; unrelated catalog items are no longer displayed on recipe equipment screens.

## D-004: Step variants keyed by equipment id

Status: Accepted

Decision: Define variants on cooking steps as a map from equipment id to instruction, duration, equipment state, equipment list and test overrides.

Consequences: A single step can adapt to multiple appliances, and recipe authors only describe differences rather than full duplicate flows.

## D-005: First matching variant wins

Status: Accepted

Decision: When resolving a flow or a step, apply the first variant whose equipment id is in the selected set.

Consequences: Resolution is deterministic and follows the variant declaration order in the recipe file.

## D-006: Selection stored as full active id list

Status: Accepted

Decision: Persist the selected equipment ids in per-recipe state and merge mandatory ids on read before applying replacements.

Consequences: Resolution reads one list, while mandatory items remain guaranteed unless superseded.

## D-007: Equipment hints on the recipe flow

Status: Accepted

Decision: Show variant-capable equipment in the selection screen with a hint badge and an explanatory info box.

Consequences: Users discover appliance variants without having to read cooking steps first.

## D-008: Show only recipe-relevant equipment

Status: Accepted

Decision: The equipment screen filters the shared catalog to equipment relevant to the current recipe. Relevant items are the recipe's declared equipment, variant-capable appliances and equipment referenced by recipe steps, flow variants or preparation tasks. Recipe data itself lists accessories only where the recipe content uses them.

Consequences: Users see a focused selection that matches the dish; the shared catalog remains the source of names and categories for the editor and recipe authoring.

## D-009: Selected tools supersede the tools they replace

Status: Accepted

Decision: Equipment entries declare `replacesIds`, and a flow variant may declare additional `replacesEquipmentIds`. When the selection contains a tool that replaces another selected or mandatory tool, the replaced tool is removed from the active selection. Equipment ids inside a resolved variant step are mapped from the replaced tool to the replacing tool.

Consequences: Picking plancha, teppan, air fryer or a kitchen machine with cooking function genuinely replaces pan, oven and deep fryer, or pot and stove, and recipe-specific alternatives can supersede further tools such as the baking tray on Ofengemüse or the pan and stove on Kartoffelpuffer. Un-ticking the alternative restores the mandatory base tool.

## D-010: Recipe-level flow variants replace, merge and add steps

Status: Accepted

Decision: A recipe may define `flowVariants` keyed by equipment id. A flow variant lists steps with optional `replacesStepIds`, explicit `removeStepIds` and optional replacement `phases`. Flow steps merge into the base flow at the earliest replaced step; steps without replaced ids are placed after the base steps of their phase.

Consequences: A multifunction appliance can condense several base steps into a shorter machine flow, and phase names and durations adapt without duplicating the whole recipe. Step variants still handle single-step tweaks.

## D-011: Flow variants resolve centrally for all views

Status: Accepted

Decision: Flow resolution returns steps and phases for a given equipment selection and feeds cooking mode, time plan, preparation, assistant plan and menu tasks.

Consequences: All views agree on step count, durations, equipment and phase names for the selected tool set.

## D-012: Recipe-specific tool replacement through flow variants

Status: Accepted

Decision: A flow variant may list `replacesEquipmentIds` for tools that only exist as an alternative in that recipe, without declaring a global catalog replacement that would affect other dishes.

Consequences: The air fryer supersedes the baking tray only where the recipe cooks directly in the basket, and the frying pan and stove only where the whole recipe switches to the air fryer, while other oven dishes keep their baking form.

## D-013: Capability-based automatic replacement tools

Status: Accepted

Decision: Equipment entries declare `autoReplacesIds` for tools that broadly replace other tools in any recipe. Plancha and teppan automatically replace the frying pan, and the kitchen machine with cooking function automatically replaces whisk, hand mixer, stand mixer, stick blender, blender, moulinette, scale, pot and stove. When no authored step or flow variant applies, resolution rewrites matched tool words in instructions and equipment state and maps the equipment ids.

Consequences: Recipes adopt to the selected tool even when the recipe has no authored variant. Pot and stove are only superseded when the recipe uses the stove with a pot; pan and stove steps keep the stove. Mixing bowls become the machine bowl when mixing tools are replaced.

## D-014: Contextual replacements with keyword and verb rules

Status: Accepted

Decision: Equipment entries may declare `contextualReplaces` rules with equipment id, keywords and verb stems. A bread slicing machine matches bread words with slicing verbs; moulinette and blender match herb or garlic words with chopping verbs. Matching steps are rewritten at sentence or clause level, and the knife is superseded only when every step using it is fully covered by the contextual tool; otherwise the knife stays for remaining cutting work.

Consequences: A bread slicing machine replaces a bread knife where only bread is sliced, and a moulinette or blender handles herb mincing, while recipes that still chop or dice other ingredients keep the knife and add the alternative tool.

## D-015: Expanded tool catalog for whisk, hand mixer, bread slicer and moulinette

Status: Accepted

Decision: The equipment catalog adds `Schneebesen`, `Handmixer`, `Brotschneidemaschine` and `Moulinette (Küchenhacke)` with descriptions, usage notes, hygiene notes, relations and processing references; the processing catalog adds `schlagen`.

Consequences: The selection screen offers these tools where relevant, and the editor database carries their normalized relation and contextual rule fields.
