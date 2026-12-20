# Technical Design: Local Settings

## Architecture

- `SettingsDialog` in `src/components/SettingsDialog.tsx` renders the overlay conditionally when `open` is true.
- `AppShell` holds the `settingsOpen` state and renders the header button with `SettingsIcon` and `aria-expanded`.
- The dialog listens for Escape while open, closes on backdrop mouse-down and exposes `role="dialog"` with `aria-modal="true"` and a labelled heading.

## Content

- The dietary section renders `DietaryFilterBar`, which contains the persisted on/off checkbox and the four criteria chips.
- The allergen section uses `useAllergenSettings()` and `useEditorDatabase()` to list allergens from the browser database, toggle overall visibility and include or exclude individual allergens.
- Allergen descriptions and notes are shown in the settings list.
- The update section is rendered first in `SettingsDialog`, before the dietary and allergen sections, and uses `useAppUpdate()` and `checkForAppUpdate()` from `src/lib/appUpdate.ts`.
- While `checking` or `updating`, the section renders an indeterminate `role="progressbar"` with an animated bar; reduced-motion preferences show a static bar instead.

## App update

- `startAppUpdate()` in `src/lib/appUpdate.ts` wraps `registerSW` from `virtual:pwa-register`, stores the service worker registration from `onRegisteredSW` and routes automatic update reloads through the same reload scheduler. `src/main.tsx` calls it at startup.
- `checkForAppUpdate()` resolves the active registration, calls `registration.update()`, listens for `updatefound` and compares installing, waiting and active workers against the previous state.
- Without a new worker the state becomes `up-to-date`. With a new worker the state becomes `updating`, a waiting worker receives `SKIP_WAITING`, and the helper waits for activation before scheduling a single reload. Errors during the check or activation surface as `error`; missing service worker support or registration surfaces as `unsupported`.
- State is exposed through a `useSyncExternalStore` hook so the settings overlay shows German status text and disables the button while a check or activation is running. No local data stores are cleared.

## Styles

- Global styles add `.settings-overlay`, `.settings-dialog`, `.settings-section`, `.settings-allergen-*` and `.settings-update-*` classes, including the sliding `.settings-update-progress-bar` animation, using the shared theme custom properties with a mobile breakpoint.

## Verification

- Covered by type checking, the test suite and the production build.
