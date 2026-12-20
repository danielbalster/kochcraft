# Decisions: App Shell

## D-001: Vite, React and TypeScript

Status: Accepted

Decision: Build the client with Vite, React and TypeScript as a single-page application that compiles to static files.

Consequences: The UI uses typed components and hooks, HMR speeds local development, and the production build is plain HTML, CSS, JavaScript and static assets.

## D-002: Static client with hash routing

Status: Accepted

Decision: Serve only static files and use hash-based routing for all screens.

Consequences: GitHub Pages needs no rewrite rules, deep links are portable, and server use is limited to delivering data and media.

## D-003: IndexedDB through idb

Status: Accepted

Decision: Persist local state in IndexedDB using the small `idb` wrapper; keep a typed data-access module with an in-memory fallback.

Consequences: Settings and progress are available offline and structured by store. Components interact only with the data-access functions.

## D-004: PWA through vite-plugin-pwa

Status: Accepted

Decision: Generate the web app manifest and Workbox service worker with `vite-plugin-pwa` in auto-update mode, and register the service worker from the entry module.

Consequences: The app shell, data and media are precached and updated automatically with each deployment. The registration is wrapped by `startAppUpdate` in `src/lib/appUpdate.ts`, which preserves automatic reloads and exposes an immediate update check from local settings.

## D-005: Plain CSS with design tokens

Status: Accepted

Decision: Style the app with one global stylesheet and CSS custom properties for colours, radii, shadows and typography.

Consequences: Themes switch by changing a data attribute on the root element. No CSS framework or runtime styling dependency is required.

## D-006: German application, English engineering artifacts

Status: Accepted

Decision: All user-visible application text and recipe content are German. Code identifiers, documentation, specs, skills and commit messages are English.

Consequences: The interface remains consistent for its target audience while engineering artifacts stay readable for the development workflow.

## D-007: Theme preference with first-paint cache

Status: Accepted

Decision: Store the theme in IndexedDB and mirror it to local storage so an inline head script can apply the theme before first paint.

Consequences: The app avoids a theme flash while IndexedDB remains the persistent source of truth.

## D-008: GitHub Actions for verification, Pages and releases

Status: Accepted

Decision: Use separate workflows for pull-request verification, Pages deployment from main, and tagged releases with a zipped build artifact.

Consequences: Every change can be checked, the main branch is published automatically, and tagged versions produce downloadable release assets.

## D-009: Fixed project base path

Status: Accepted

Decision: Configure the Vite base path for the GitHub Pages project site and resolve recipe data and media through the Vite base URL.

Consequences: Development, preview and production use the same URL structure, and data references remain portable inside the project path.
