# Spec: Local Settings

## Purpose

Local settings give the user one place in the application shell for device-local preferences, data-display options and an immediate app update check without leaving the current screen.

## Goals

- Provide a header entry point directly next to the recipe editor button.
- Open settings as an overlay dialog without navigating away.
- Host the moved dietary filter controls and the allergen display controls.
- Offer a manual check that loads the latest app version from the original server.
- Persist every setting locally and keep it offline-capable.

## Scope

In scope: header settings button, modal overlay, settings sections for the dietary filter, allergen display and app update, keyboard and backdrop closing, persistence and responsive styling.

Out of scope: accounts, cross-device sync, server-side settings, theme control changes and settings unrelated to dietary filters, allergens or app updates.

## Functional Requirements

### Header entry and overlay

- The application header shows a settings icon button directly to the right of the recipe editor button.
- Pressing the button opens a modal overlay with a backdrop, dialog semantics and a close button.
- Pressing Escape or clicking the backdrop closes the overlay.
- The overlay scrolls on small screens and keeps all controls usable on mobile devices.

### Settings content

- The overlay shows the `App aktualisieren` section first, above the other sections.
- The `App aktualisieren` section contains a `Nach Update suchen` button.
- The overlay contains the complete `Ernährungsfilter` controls, moved off the home and ingredient check-in pages.
- The overlay contains the `Allergene` switch and, while enabled, a selectable list of allergens.
- Every setting persists in IndexedDB settings with a localStorage startup cache.

### App update

- While a check or update is running, the section shows an animated progress bar so the user can see activity.
- Pressing `Nach Update suchen` checks the service worker registration for a new version from the origin server.
- The section shows German status feedback while checking, when the app is already current, while a new version is installed and when the check fails.
- When a new version is found, the app waits for the new service worker to activate and reloads into the latest version.
- Local user data in IndexedDB, including settings, progress, drafts, menus and database edits, stays intact.
- Automatic service worker updates stay active; the button provides an immediate on-demand check.
- In environments without a service worker registration, the section reports that an update check is unavailable without breaking the rest of the settings overlay.

## Success Criteria

- Users can open and close the settings overlay from any screen using the header button, Escape or the backdrop.
- The dietary filter and allergen controls are only reached through the settings overlay.
- Users can trigger an immediate update check from the settings overlay and reload into the latest published version with clear feedback.
- Settings survive reload, offline use and navigation between pages.
