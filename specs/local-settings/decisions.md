# Decisions: Local Settings

## D-001: Settings as a header-triggered modal overlay

Status: Accepted

Decision: A dedicated settings icon button sits directly right of the editor button in `AppShell`. It opens `SettingsDialog` as a modal overlay instead of a separate route, so users can adjust local display options without losing their current recipe or page context.

Consequences: No router entry is needed and settings work consistently on every screen. The dialog owns its own Escape and backdrop closing behavior.

## D-002: Feature-specific persisted settings

Status: Accepted

Decision: Settings are stored as small independent keys in the existing IndexedDB `settings` store with localStorage caches: dietary filter criteria and enabled state, allergen display enabled state and excluded allergen IDs.

Consequences: Each feature store stays simple and settings remain available before IndexedDB resolves. New settings can be added without schema migrations.

## D-003: Manual app update check on the existing auto-update registration

Status: Accepted

Decision: The settings overlay triggers `registration.update()` on the service worker registration that `vite-plugin-pwa` already manages in auto-update mode. When a new worker is installed, the app waits for it to activate and reloads once; local IndexedDB data and caches are not cleared manually. The original server is the origin that serves the service worker, so updates stay bound to the app's deployment origin.

Consequences: Automatic updates keep working, while users get an immediate, clearly labelled check with German status feedback. Workbox precache cleanup replaces outdated assets and user data remains untouched. Environments without a service worker registration show an unavailable status instead of triggering a reload.
