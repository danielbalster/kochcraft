# Technical Design: Local Settings

## Architecture

- `SettingsDialog` in `src/components/SettingsDialog.tsx` renders the overlay conditionally when `open` is true.
- `AppShell` holds the `settingsOpen` state and renders the header button with `SettingsIcon` and `aria-expanded`.
- The dialog listens for Escape while open, closes on backdrop mouse-down and exposes `role="dialog"` with `aria-modal="true"` and a labelled heading.

## Content

- The dietary section renders `DietaryFilterBar`, which contains the persisted on/off checkbox and the four criteria chips.
- The allergen section uses `useAllergenSettings()` and `useEditorDatabase()` to list allergens from the browser database, toggle overall visibility and include or exclude individual allergens.
- Allergen descriptions and notes are shown in the settings list.

## Styles

- Global styles add `.settings-overlay`, `.settings-dialog`, `.settings-section` and `.settings-allergen-*` classes using the shared theme custom properties with a mobile breakpoint.

## Verification

- Covered by type checking, the test suite and the production build.
