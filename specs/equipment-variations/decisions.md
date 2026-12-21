# Decisions: Equipment Variations

## D-001: Variation axes live on the equipment entry

Status: Accepted

Decision: An equipment entry carries optional `type` and ordered `variations` axes with `id`, `label`, `options` and optional `notes`. Variations are not separate catalog entries and the cartesian product is not materialized.

Consequences: The catalog stays compact, the info page can present a readable matrix, and the editor authors axes directly. Recipes and equipment selection keep referencing one equipment id; step rewriting stays untouched.

## D-002: Per-recipe variation selection in recipe state

Status: Accepted

Decision: `RecipeState.equipmentVariations` stores a map from equipment id to axis id to selected option. Missing or invalid values fall back to the first option of the axis when displaying.

Consequences: The choice survives reloads and is scoped to the recipe without changing the recipe JSON or existing equipment selection persistence.

## D-003: Composite option notes resolve base and suffix

Status: Accepted

Decision: For options shaped like `base@suffix`, note lookup checks the exact option first, then the base part and the suffix part, joining distinct notes with ` · `.

Consequences: GN footprints carry their typical use once (`GN 1/2`) and depths carry their use once (`65mm`), while the UI shows the combined note for a size such as `GN 1/2@65mm`.

## D-004: Variations are informational for recipe flow

Status: Accepted

Decision: Variation choices do not rewrite instructions, step durations, heat-up times or equipment replacements.

Consequences: Existing adaptation behavior remains predictable. Variation-aware recipe logic can build on the stored state later without migration.

## D-005: Variation axes may declare a default option

Status: Accepted

Decision: An axis may carry `defaultOption`; selection uses it when no valid stored value exists, otherwise the first option.

Consequences: Typical defaults such as 24 cm for a pot or 28 cm for a pan are independent of option display order, and invalid defaults fall back safely.

## D-006: Extend Topf and Pfanne instead of adding duplicate tools

Status: Accepted

Decision: Typical pot and pan forms, sizes, materials, coatings and uses live as variation axes on the existing `topf` and `pfanne` catalog entries.

Consequences: Every existing recipe keeps its equipment ids and automatically gains variation choices. Separate specialty entries such as `Tortillapfanne` and `Cazuela` stay independent.
