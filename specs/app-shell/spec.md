# Spec: App Shell

## Purpose

Deep Cuisine is an installable, offline-capable progressive web app for guided cooking. It runs entirely in the browser, stores user state locally, and is delivered as static files through GitHub Pages.

## Goals

- Install on iPhone and Android home screens as a standalone app.
- Open and navigate without a network connection after the app has been loaded once.
- Present a calm, modern German interface in bright and dark themes.
- Keep all settings, checklists, equipment choices, preparation progress and cooking progress on the device.
- Support image, audio and video playback for recipe content and cooking alerts.
- Provide lean, subtle animations that respect reduced-motion preferences.

## Scope

In scope: browser application shell, routing, theming, local persistence, PWA manifest and service worker, hosting pipeline, static media delivery, and shared UI foundations.

Out of scope: accounts, cloud sync, native app-store packages, server-side rendering, and non-German application content.

## Functional Requirements

### Application shell

- The shell offers a persistent header with brand mark, home link and theme toggle.
- All feature pages share a consistent layout, typography and spacing system.
- Navigation uses hash-based routing so static hosting works without server rewrites.
- The home route presents seasonal discovery and recipe search; recipe routes lead through the cooking flow.

### Installability and offline use

- The web app manifest defines the German app name, standalone display, theme colours and icons for standard and maskable use.
- iOS home-screen metadata and an Apple touch icon are present.
- A service worker precaches the application shell, recipe data, equipment catalog and media assets.
- The service worker updates automatically when a new version is published.
- Guided install onboarding and QR sharing are specified in `specs/install-qr/`.

### Themes

- The app supports a bright theme and a dark theme.
- The stored theme preference overrides the operating-system preference.
- Without a stored preference, the app follows the operating-system colour scheme.
- The theme is applied before first paint to avoid a visible theme switch.

### Persistence

- IndexedDB is the source of truth for settings and per-recipe state.
- Persisted data includes theme preference, portion selection, ingredient checks, selected equipment, preparation progress and cooking progress.
- The application accesses IndexedDB through a small typed data-access layer with an in-memory fallback for environments without IndexedDB.
- A separate store is reserved for recipe editor drafts.

### Media and feedback

- Recipes can reference images and optional videos; the detail view renders them with native browser playback.
- Cooking alerts use Web Audio, vibration where available, and system notifications where permission is granted.
- Visual alerts remain available alongside audio and system notifications.

### Hosting

- The built app is deployed to GitHub Pages from the main branch through GitHub Actions.
- The production base path matches the GitHub Pages project URL.
- Pull requests run type checking and a production build.
- Version tags produce a GitHub Release with a zipped PWA build attached.

## Success Criteria

- A user can install the app from a mobile browser and launch it in standalone mode.
- The app opens its recipe collection offline after the first visit.
- Theme changes apply immediately and persist across reloads.
- Checks and selections survive reloads and return when a recipe is opened again.
- The GitHub Pages deployment serves the app, manifest, icons, recipes and media from the project path.
- Type checking and the production build complete successfully in CI.
