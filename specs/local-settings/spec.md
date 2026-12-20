# Spec: Local Settings

## Purpose

Local settings give the user one place in the application shell for device-local preferences and data-display options without leaving the current screen.

## Goals

- Provide a header entry point directly next to the recipe editor button.
- Open settings as an overlay dialog without navigating away.
- Host the moved dietary filter controls and the allergen display controls.
- Persist every setting locally and keep it offline-capable.

## Scope

In scope: header settings button, modal overlay, settings sections for the dietary filter and allergen display, keyboard and backdrop closing, persistence and responsive styling.

Out of scope: accounts, cross-device sync, server-side settings, theme control changes and settings unrelated to dietary filters or allergens.

## Functional Requirements

### Header entry and overlay

- The application header shows a settings icon button directly to the right of the recipe editor button.
- Pressing the button opens a modal overlay with a backdrop, dialog semantics and a close button.
- Pressing Escape or clicking the backdrop closes the overlay.
- The overlay scrolls on small screens and keeps all controls usable on mobile devices.

### Settings content

- The overlay contains the complete `Ernährungsfilter` controls, moved off the home and ingredient check-in pages.
- The overlay contains the `Allergene` switch and, while enabled, a selectable list of allergens.
- Every setting persists in IndexedDB settings with a localStorage startup cache.

## Success Criteria

- Users can open and close the settings overlay from any screen using the header button, Escape or the backdrop.
- The dietary filter and allergen controls are only reached through the settings overlay.
- Settings survive reload, offline use and navigation between pages.
