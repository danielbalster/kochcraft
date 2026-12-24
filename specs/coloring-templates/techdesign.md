# Technical Design: Coloring Templates

## Architecture / Data

- `src/lib/coloringTemplates.ts` exports `ColoringTemplateId`, `ColoringTemplate` and `coloringTemplates`.
- Each template stores `id`, German `name`, short German `description` and an inline SVG `art` string with only line-work and white fills.
- `ColoringArt` in `src/components/ColoringArt.tsx` renders the shared `400 × 400` SVG frame with white background, black round strokes and the template markup.

## Helpers and Components

- `PrinterIcon` in `src/components/Icons.tsx` marks the print button; `PaletteIcon` marks the header shortcut.
- The preview sheet carries the `print-area` class so the global print rule shows only that sheet.

## Screens and Interactions

- `/malvorlagen` (`ColoringPage`) shows a heading, a grid of selectable dish cards with mini previews and a large white preview sheet with the selected artwork.
- The primary action `An Drucker senden` calls `window.print()`.
- Selecting a card updates `selectedId` with `aria-pressed`.
- Print layout adds `@page` sizing and `.coloring-sheet` rules that center the artwork on a white page and hide nothing inside the sheet.

## Styles

- Global styles add `.page-coloring`, `.coloring-layout`, `.coloring-grid`, `.coloring-card`, `.coloring-sheet`, `.coloring-sheet-art` and print rules in `src/styles/global.css`.
- The sheet stays white with black outlines in both themes.

## Verification

- `tests/coloringTemplates.test.ts` checks the template list, unique ids, non-empty SVG markup, absence of text elements and absence of dark fills.
- Type check, production build and visual print check in the browser.
