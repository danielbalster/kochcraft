# Spec: Coloring Templates

## Purpose

Coloring templates give children printable line-art drawing sheets of typical dish types that are easy to paint or color.

## Goals

- Provide a selection of typical dish types as simple black-and-white line art.
- Keep the artwork white with black outlines, large regions and no text so young children can color it easily.
- Offer a direct `An Drucker senden` function that prints only the selected template.

## Scope

In scope: a `/malvorlagen` page reachable from a new header button, twelve dish-type templates (Pizza, Burger, Spaghetti, Suppe, Salat, Auflauf, Pfannkuchen, Eis, Kuchen, Donut, Brot, Sushi), a template chooser with previews, a large preview sheet and browser print support that prints only the selected template on a white page without text.

Out of scope: saving colored results, camera capture, uploading images, editing the artwork, PDF export, and linking templates into recipe previews or the recipe editor.

## Functional Requirements

### Template selection

- The page lists the typical dish types as selectable cards with a thumbnail preview and German name.
- Selecting a card updates the large preview sheet.
- The selected card is visibly marked and announces its pressed state.

### Artwork

- Every template uses a white background with bold black outlines, simple closed regions and no text, labels or brand marks.
- Artwork is rendered as inline SVG so it prints sharply at any size and works offline.
- Multi-part dishes use white fills on foreground shapes so outlines do not visually mix.

### Printing

- A `An Drucker senden` button calls the browser print dialog for the selected template.
- The print output shows only the selected template centered on a white page, large enough to color, without app header, controls, names or footer.
- Screen and print keep high contrast independent of the active bright or dark theme.

## Success Criteria

- The header offers a `Malvorlagen` button linking to `/malvorlagen`.
- All twelve dish types can be selected and previewed.
- The print dialog shows only the selected template, without visible text or UI.
- Type check, tests and production build pass.
