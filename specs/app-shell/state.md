# State: App Shell

Status: implemented
Approval: pending user approval

## Current State

- Vite, React and TypeScript application shell is in place.
- German interface with bright and dark theme, persisted theme preference and first-paint theme script.
- Hash-based routing covers home, recipe detail, ingredient check-in, time plan, equipment, preparation and cooking mode.
- IndexedDB persistence layer stores settings and per-recipe state, with a draft store prepared for the recipe editor.
- PWA manifest, standalone metadata, generated icons, Apple touch icon and Workbox service worker are configured.
- Static recipe data, equipment catalog and media are bundled into the offline cache.
- GitHub Actions workflows cover CI, GitHub Pages deployment and tagged releases.

## Open Questions

- None.

## Next Steps

- Collect user review and approval for the app shell specification and implementation.
- Keep shell dependencies minimal as feature work continues.
