# Decisions: Local Settings

## D-001: Settings as a header-triggered modal overlay

Status: Accepted

Decision: A dedicated settings icon button sits directly right of the editor button in `AppShell`. It opens `SettingsDialog` as a modal overlay instead of a separate route, so users can adjust local display options without losing their current recipe or page context.

Consequences: No router entry is needed and settings work consistently on every screen. The dialog owns its own Escape and backdrop closing behavior.

## D-002: Feature-specific persisted settings

Status: Accepted

Decision: Settings are stored as small independent keys in the existing IndexedDB `settings` store with localStorage caches: dietary filter criteria and enabled state, allergen display enabled state and excluded allergen IDs.

Consequences: Each feature store stays simple and settings remain available before IndexedDB resolves. New settings can be added without schema migrations.
