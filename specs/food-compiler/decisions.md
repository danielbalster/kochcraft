# Decisions: Food Compiler

## D-001: Extend the existing Recipe schema

Status: Accepted

Decision: Add an optional `compiler` section to the existing Recipe object instead of introducing a separate recipe type, directory or index.

Decision rationale: Compiler recipes stay normal catalog recipes and reuse loading, search, routing, media and state handling.

Consequences: Existing recipes remain valid without changes; compiler-aware helpers check for the optional section.

## D-002: Slot-based configuration with single and multi selection

Status: Accepted

Decision: Configuration happens through named slots with either single-select or multi-select behavior, defaults, required flags and selection limits.

Consequences: Authors control the composition space explicitly; users get guided, tappable choices suitable for mobile use rather than free-form editing.

## D-003: Compile into a concrete recipe

Status: Accepted

Decision: The current selection is merged into a complete Recipe object and the existing flow pages consume that compiled recipe.

Consequences: Ingredient check-in, time plan, equipment, preparation and cooking require no option-aware branching; the compiled recipe is the single source for the flow.

## D-004: Route and state stay keyed by the base recipe id

Status: Accepted

Decision: Flow routes and IndexedDB recipe state continue to use the base recipe id; the selection is stored in `RecipeState.compilerSelection` and the recipe is compiled on resolution.

Consequences: Deep links, resume behavior and existing state storage stay stable; no separate storage entity for compiled recipes is needed.

## D-005: Selection changes reset derived flow state

Status: Accepted

Decision: Changing the compiler selection keeps portions but clears ingredient checks, equipment selection, preparation progress and cooking progress.

Consequences: Step indices, timers and checklists always match the compiled recipe and cannot reference removed or shifted steps.

## D-006: Technique guidance and curated presets

Status: Accepted

Decision: Each compiler recipe carries a base technique recipe, guidance entries for the base and slots, and curated presets for typical combinations.

Consequences: Users learn to master the base recipe and get inspiration; presets apply a complete valid selection in one action.

## D-007: Configurator lives on the recipe detail page

Status: Accepted

Decision: Compiler recipes appear in the normal catalog and expose the configurator directly on the recipe detail page; no separate compiler route or navigation area is added.

Consequences: Discovery works through search and daily suggestion, and the existing flow links remain the entry into cooking.

## D-008: Recipe Editor supports compiler authoring

Status: Accepted

Decision: The Recipe Editor spec and UI include a compiler section for editing slots, options, presets and guidance, with compiler-specific validation.

Consequences: Compiler recipes can be authored in-app and exported like normal recipes; editor forms grow by one structured section.

## D-009: Eight seed compilers

Status: Accepted

Decision: Seed content covers Pizza, Pasta, Bowl, Salad, Curry, Belegte Brote (Schnittchen), Sushi and Hefebrot (Brot backen), each with German content, typical combinations and base technique guidance.

Consequences: The feature is usable out of the box across cuisines and bread baking, with cuisine-specific options and presets, and uses consistent media and schema conventions.
