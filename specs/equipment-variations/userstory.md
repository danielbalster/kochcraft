# User Story: Equipment Variations

## US-1: Container catalog with variations

As a home cook, I want the `Behälter` tool to describe classes, sizes and materials with typical uses, so that I can look up which container fits a task.

Acceptance criteria:

- The equipment info page for `Behälter` shows `Typ`, `Klasse`, `Größe` and `Material` options.
- The page lists typical uses for GN 1/2, GN 1/3, GN 1/4, GN 1/6 and GN 1/9 and explains the common depths.
- Searching `Gastronorm` in catalog search returns `Behälter`.

## US-2: Choose a container variation for a recipe

As a home cook, I want to pick class, size and material when I select a container for a recipe, so that my equipment plan records the exact container I use.

Acceptance criteria:

- Ticking `Behälter` on the equipment selection screen shows selects for class, size and material.
- Changing `Größe` to `GN 1/2@65mm` shows the combined typical use for GN 1/2 and 65 mm.
- The selection summary appears next to the equipment name and survives a reload.
- Unticking and re-ticking `Behälter` restores the previously chosen variation.

## US-3: Choose a typical pot or pan

As a home cook, I want to pick the form, size, material and coating of my pot or pan for a recipe, so that the equipment plan matches the cookware I actually use.

Acceptance criteria:

- Selecting `Topf` or `Pfanne` shows `Bauart`, `Größe`, `Material` and `Beschichtung` selectors with typical defaults such as 24 cm pot or 28 cm pan.
- Each selected option displays its typical use or care note.
- The info pages for `Topf` and `Pfanne` list all forms, sizes, materials, coatings and notes.
- Searching `Stielkasserolle` finds `Topf`; searching `Kohlenstoffstahl` finds `Pfanne`.

## US-4: Author variations in the Recipe Editor

As a recipe author, I want to edit an equipment type and its variation axes in the database manager, so that I can extend or change tool variations.

Acceptance criteria:

- The equipment form contains a `Typ` field and a `Variationen` section.
- Axes can be added and removed, with label, options and notes edited and saved.
- Database export and import round-trip equipment type and variations.
