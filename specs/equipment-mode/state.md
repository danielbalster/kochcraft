# State: Equipment Mode

Status: implemented
Approval: pending user approval

## Current State

- Shared equipment catalog with generic German names and categories, including air fryer, kitchen machine with cooking function, steamer, sous-vide unit, plancha, teppan, gas grill, charcoal grill, whisk, hand mixer, moulinette and bread slicing machine.
- Recipe equipment requirements with mandatory flags.
- Equipment selection screen grouping recipe-relevant equipment by category; unrelated catalog items are hidden.
- Mandatory equipment pre-ticked and locked; optional relevant equipment selectable.
- Selected alternative tools supersede the base tools they replace and restore mandatory tools when unticked.
- Automatic capability replacements adapt recipes without authored variants: plancha and teppan replace the pan across recipes; the kitchen machine replaces whisk, mixers, blender, moulinette, scale, pot and stove, adapts mixing bowls and keeps the stove when a pan still needs it.
- Contextual replacements adapt bread slicing with a bread slicing machine and herb mincing with a moulinette or blender; the knife is superseded only when fully covered.
- Preparation tasks and heat-up tasks follow the same replacements; selected non-declared tools with heat-up defaults create preheat tasks.
- Step variants and recipe flow variants can adapt instructions, durations, equipment, tests, step lists and phases; kitchen-machine flow variants merge steps for soups, curries, risotto and classic sauces.
- Variant and replacement resolution feeds cooking mode, time plan, preparation, assistant plan and menu.
- Selection persists per recipe; mandatory items are always merged in unless superseded.
- Every equipment catalog item carries a hygiene and cleaning note; the equipment screen shows collapsible per-tool notes and general kitchen hygiene rules.
- Navigation between time plan, equipment and preparation.
- Recipe equipment data lists accessories only where the recipe content justifies them; variant appliances appear only with matching step or flow variants.

## Open Questions

- None.

## Next Steps

- Review and approve the flow variants, replacement rules and new grill and teppan tools.
- Refine additional recipe variants on request.
