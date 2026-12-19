# Decisions: Ingredient Check-in

## D-001: Linear portion scaling in the UI

Status: Accepted

Decision: Compute scaled amounts from the recipe's base servings at display time instead of storing recalculated ingredient lists.

Consequences: Changing portions immediately updates every amount, and recipe files remain the single source for amounts.

## D-002: Availability state per ingredient id

Status: Accepted

Decision: Store check-in state as a map from ingredient id to `{ checked, alternative? }` inside per-recipe IndexedDB state.

Consequences: State is compact, resilient to recipe updates, and shared with other screens that read recipe state.

## D-003: Alternative selection implies availability

Status: Accepted

Decision: Choosing an alternative marks the ingredient as available and records the chosen alternative name; choosing it again clears the selection.

Consequences: One tap expresses both substitution and availability, while the default ingredient stays visible as the reference.

## D-004: Mandatory and optional as informational badges

Status: Accepted

Decision: Show mandatory and optional badges and a missing-mandatory count without blocking progress.

Consequences: Users can still proceed when they consciously choose to cook without a mandatory ingredient.

## D-005: German labels and number formatting

Status: Accepted

Decision: Use German interface labels and German decimal formatting for amounts.

Consequences: Fractional amounts read naturally for the German target audience.

## D-006: Reuse recipe state hook

Status: Accepted

Decision: Persist check-in changes through the shared per-recipe state hook and IndexedDB layer.

Consequences: The screen needs no separate persistence logic and shares the loaded state with portion selection and cooking mode.
