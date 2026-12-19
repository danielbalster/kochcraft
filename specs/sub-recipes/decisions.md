# Decisions: Sub-Recipes

## D-001: Sub-recipes are first-class recipe JSON files

Status: Accepted

Decision: Every sub-recipe is a regular recipe file in `public/data/recipes/`, listed in `index.json` and tagged `Basisrezepte`. A parent recipe references it by recipe id from an ingredient via `subRecipeId`.

Consequences: Sub-recipes reuse loading, routing, search, media and state handling; they can be opened and cooked on their own; no separate data collection or schema is introduced.

## D-002: Parent ingredients reference sub-recipes

Status: Accepted

Decision: A sub-recipe is modeled as a normal ingredient entry with an optional `subRecipeId` and optional `amount`/`unit` for the required quantity. One unit corresponds to one base batch of the sub-recipe.

Consequences: Pre-made sub-recipes appear naturally in the ingredient check-in and shopping view; the same ingredient list drives inclusion, scaling and validation.

## D-003: Default is available or pre-made

Status: Accepted

Decision: A referenced sub-recipe is treated as available or pre-made unless the user explicitly includes it for the current recipe. The decision is persisted per parent recipe keyed by the parent ingredient id.

Consequences: Parent flows stay short and focused on composition by default; users who want to make the component from scratch opt in once and keep that choice across reloads.

## D-004: Including a sub-recipe merges it fully into the parent flow

Status: Accepted

Decision: Including a sub-recipe replaces the reference ingredient with the sub-recipe's scaled ingredients and merges its equipment, preparation tasks, phases and steps into the parent recipe with prefixed ids and remapped ingredient references.

Consequences: Ingredient check-in, time plan, equipment, preparation and cooking consume one resolved recipe with no nested-flow routing; component content is clearly attributed by prefixed phase names.

## D-005: Included sub-recipes add sequential time before the parent flow

Status: Accepted

Decision: Included sub-recipe phases run as a sequential block at the start of the recipe timeline; parent phases shift by the included duration and `totalMinutes` grows accordingly.

Consequences: Time plan and cooking flow stay truthful without introducing parallel scheduling logic; users can still prepare components in advance by keeping them pre-made or opening the sub-recipe separately.

## D-006: Sub-recipes live in a dedicated catalog category

Status: Accepted

Decision: Sub-recipes carry the tag `Basisrezepte` and get a dedicated catalog category. They are searchable and browsable there, but excluded from daily suggestion and the default discovery carousel.

Consequences: Main-dish discovery stays focused while components remain discoverable and directly linkable.

## D-007: Existing recipes are refactored where components are genuine

Status: Accepted

Decision: Introduce sub-recipes for doughs, sauces, dressings, marinades, spice pastes, stocks, starters and similar reusable components, and replace duplicated inline content in affected recipes across the collection. Recipes without a genuine reusable component are left unchanged.

Consequences: The collection becomes modular without artificial sub-recipes; Food Compiler option ingredients can reference the same sub-recipes.

## D-008: Sub-recipe resolution runs after compiler compilation

Status: Accepted

Decision: The flow hook applies `compileRecipe` first and resolves included sub-recipes on the compiled recipe afterwards. The include decision is stored in `RecipeState` and persisted like other recipe state.

Consequences: Compiler options can contribute sub-recipe ingredients and reuse the same resolver; changing the compiler selection or a sub-recipe toggle resets derived flow progress that no longer matches the resolved recipe.

## D-009: Full Recipe Editor support

Status: Accepted

Decision: The Recipe Editor ingredient form can link a catalog recipe as sub-recipe and unlink it; validation checks unknown ids, self-references and cycles in German.

Consequences: Sub-recipe links are editable in-app without raw JSON; validation keeps the catalog free of broken or cyclic references.
