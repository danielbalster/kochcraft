# Decisions: Catalog Relations

## D-001: Curated recipe relations with deterministic fallback

Status: Accepted

Decision: Recipes store curated related recipe ids in `relatedRecipeIds`. The recipe detail page resolves those ids first and derives up to four deterministic suggestions from category, tags and catalog ingredient ids only when no curated ids resolve.

Consequences: Authors can control related recipes, while recipes without curated links still offer useful suggestions. Fallback output is stable and requires no stored state.

## D-002: Ingredient relations live in the shared catalog database

Status: Accepted

Decision: Similar and replacement links are fields on ingredient database entries (`similarIds`, `replacesIds`). Recipe ingredient `alternatives` keep their existing check-in behavior and stay independent.

Consequences: Relations are maintained once per ingredient and appear on ingredient info pages. Changing a relation does not change recipe ingredient alternatives.

## D-003: Directional replacement, bidirectional similarity display

Status: Accepted

Decision: `replacesIds` is directional: the entry can replace each listed entry. Info pages show the reverse as `Kann ersetzt werden durch`. `similarIds` is authored on one side but displayed together with incoming similar links in both directions.

Consequences: Authors avoid duplicating replacement links manually. Similarity stays convenient to author without requiring every pair to be written twice.

## D-004: Equipment processings reference processing database ids

Status: Accepted

Decision: Equipment entries store `processingIds` referencing processing database entry ids. The equipment info page renders the resolved processing names and action verbs as tags.

Consequences: Tool capabilities stay linked to the existing editable processing vocabulary. Renaming a processing updates the displayed tool capability automatically.

## D-005: Relations are editor-authored and fully seeded

Status: Accepted

Decision: The Recipe Editor authors relation fields, validation covers recipe related ids, import/export and the machine interface preserve the fields, and seed content populates sensible relations across existing recipes, ingredients and equipment with an advanced seed version.

Consequences: Relations can be maintained in the app and existing browser databases receive the seed additions through the established seed merge.

## D-006: Catalog search remains identity-only

Status: Accepted

Decision: Related entry names and processing names are not added to catalog search matching. Search continues to match ingredient and equipment identity fields only.

Consequences: The Catalog Info Pages search behavior stays predictable and free of indirect matches.
