# State: Local Settings

Status: implemented
Approval: pending user approval

## Current State

- The header shows a settings button directly right of the recipe editor button.
- The modal settings overlay hosts the moved dietary filter controls, the allergen display controls and an `App aktualisieren` section at the top.
- The update section provides a `Nach Update suchen` button that checks the service worker registration for a new version from the origin server, waits for activation, reloads once and keeps local data intact, with German status feedback for all states.
- An animated progress bar shows activity while a check or update is running.
- The overlay closes via its close button, Escape or a backdrop click and scrolls on small screens.
- Settings persist in IndexedDB settings with localStorage caches and work offline.
- Type check, tests and production build pass.

## Open Questions

- None.

## Next Steps

- Review and approve the local settings overlay with the app update button.
- Add further device-local preferences here when needed.
