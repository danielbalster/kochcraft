# Decisions: Equipment Mode

## D-001: Shared equipment catalog

Status: Accepted

Decision: Store equipment items with German names and categories in `public/data/equipment.json`; recipes reference equipment ids.

Consequences: Names are defined once, categories stay consistent, and recipes remain concise.

## D-002: Mandatory equipment always active

Status: Accepted

Decision: Treat mandatory recipe equipment as pre-selected and non-removable; merge it into any stored selection.

Consequences: Recipe requirements cannot be accidentally disabled, and stored selections stay consistent with recipe changes.

## D-003: Optional equipment selectable from the whole catalog

Status: Superseded

Decision: Show all catalog equipment grouped by category; any non-mandatory item can be ticked.

Consequences: Superseded by D-008; unrelated catalog items are no longer displayed on recipe equipment screens.

## D-004: Step variants keyed by equipment id

Status: Accepted

Decision: Define variants on cooking steps as a map from equipment id to instruction, duration and equipment state overrides.

Consequences: A single step can adapt to multiple appliances, and recipe authors only describe differences rather than full duplicate flows.

## D-005: First matching variant wins

Status: Accepted

Decision: When resolving a step, apply the first variant whose equipment id is in the selected set.

Consequences: Resolution is deterministic and follows the variant declaration order in the recipe file.

## D-006: Selection stored as full active id list

Status: Accepted

Decision: Persist the selected equipment ids in per-recipe state and merge mandatory ids on read.

Consequences: Resolution in cooking mode reads one list, while mandatory items remain guaranteed.

## D-007: Equipment hints on the recipe flow

Status: Accepted

Decision: Show variant-capable equipment in the selection screen with a hint badge and an explanatory info box.

Consequences: Users discover appliance variants without having to read cooking steps first.

## D-008: Show only recipe-relevant equipment

Status: Accepted

Decision: The equipment screen filters the shared catalog to equipment relevant to the current recipe. Relevant items are the recipe's declared equipment, variant-capable appliances and equipment referenced by recipe steps or preparation tasks. Recipe data itself lists accessories only where the recipe content uses them.

Consequences: Users see a focused selection that matches the dish; the shared catalog remains the source of names and categories for the editor and recipe authoring.
