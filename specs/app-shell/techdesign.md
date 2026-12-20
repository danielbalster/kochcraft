# Technical Design: App Shell

## Stack

- Build: Vite with the React plugin
- UI: React with TypeScript
- Routing: React Router with `HashRouter`
- Persistence: IndexedDB via `idb`
- PWA: `vite-plugin-pwa` (Workbox `generateSW`, auto-update)
- Styling: global CSS with custom-property design tokens
- Hosting: GitHub Pages via GitHub Actions

## Directory Layout

- `public/data/` — equipment catalog and recipe JSON files
- `public/media/` — recipe images and media
- `public/icons/` — application icons and maskable icon variants
- `src/lib/` — data access, recipe helpers, theme, audio, notifications and wake-lock helpers
- `src/components/` — shared shell, icon, card and flow-graph components
- `src/pages/` — routed feature screens
- `src/styles/global.css` — design tokens, layout and component styles
- `specs/` — per-feature specification documents
- `.agents/skills/` — development skills

## Routing

| Route | Screen |
| --- | --- |
| `/` | Home with search and daily suggestion |
| `/installieren` | Install onboarding, QR code and print template |
| `/rezept/:id` | Recipe detail and flow entry points |
| `/rezept/:id/zutaten` | Ingredient check-in |
| `/rezept/:id/zeit` | Time plan and compact flow graph |
| `/rezept/:id/geraete` | Equipment selection |
| `/rezept/:id/vorbereitung` | Preparation checklist |
| `/rezept/:id/kochen` | Cooking mode |
| `*` | Redirect to home |

Routes are hash routes, so the static server only needs to deliver `index.html` and assets.

## Persistence Schema

IndexedDB database `kochcraft` contains three object stores:

- `settings`: key/value pairs for global preferences such as `theme`.
- `recipeState`: keyed by recipe id; stores `portions`, `ingredients`, `equipment`, `preparationDone` and `cooking`.
- `recipeDrafts`: keyed by draft id; reserved for the recipe editor.

`src/lib/db.ts` wraps access in typed helpers. If IndexedDB is unavailable, the same helpers keep values in module-level maps so the session remains functional.

`src/lib/useRecipeState.ts` loads a recipe's state, exposes a `loaded` flag and writes updates through a functional updater that always merges against the latest in-memory state.

## Theme

`src/lib/useTheme.ts` resolves the initial theme from the local-storage cache or the system preference, loads the IndexedDB preference, and applies the resolved theme to `data-theme` on the document element. Toggling writes both IndexedDB and the local-storage cache. An inline script in `index.html` applies the cached or system theme before the bundle executes.

## PWA Configuration

`vite-plugin-pwa` generates the manifest and Workbox service worker. Recipe JSON, equipment data and media are included in the precache patterns. The manifest declares standalone display, German language, theme colours and standard, maskable and Apple icons. The service worker is registered at startup from `src/main.tsx` through `startAppUpdate()` in `src/lib/appUpdate.ts`, which wraps `virtual:pwa-register` and keeps the registration available for the manual update check in local settings. Install prompt listeners are registered from `src/lib/install.ts`, also imported at startup from `src/main.tsx`.

## Asset Resolution

`assetUrl()` in `src/lib/recipes.ts` prefixes relative recipe media and data paths with `import.meta.env.BASE_URL`. Recipe files store paths relative to the public root, such as `media/recipes/<name>.svg`.

## Media and Alerts

- Images render as responsive `<img>` elements; recipe videos render as native `<video controls playsInline>` elements.
- `src/lib/audio.ts` primes an `AudioContext` on user interaction and plays a three-tone alert.
- `src/lib/notifications.ts` requests permission and shows notifications through the service worker registration, with the `Notification` constructor as fallback.
- `src/lib/useWakeLock.ts` requests a screen wake lock during active cooking and re-acquires it when the page becomes visible again.

## UI Foundations

- CSS custom properties define light and dark palettes; `data-theme="dark"` switches the palette.
- Components use rounded cards, soft shadows, pill buttons and short entrance/transition animations.
- `prefers-reduced-motion` disables animations and transitions.
- Safe-area insets are respected in the header, main content and page actions.
