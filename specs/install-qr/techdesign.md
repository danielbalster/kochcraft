# Technical Design: Install QR and Onboarding

## Assets

- `public/media/install/deepcuisine-install-qr.svg` — QR code only, generated with `qrencode` for the install page URL.
- `public/media/install/deepcuisine-install-poster.svg` — print poster with embedded QR content and German instructions.

Both assets are static and included in the PWA precache through the SVG glob pattern.

## Install State Module

`src/lib/install.ts` is imported from `src/main.tsx` for its startup side effects.

- Constants: `INSTALL_PAGE_URL`, `INSTALL_QR_ASSET`, `INSTALL_POSTER_ASSET`.
- Types: `InstallPlatform`, `InstallOutcome`, `InstallState`.
- Module state: deferred `beforeinstallprompt` event, current snapshot and listener set.
- Window listeners:
  - `beforeinstallprompt`: prevent default, store event, publish `canInstall: true`.
  - `appinstalled`: clear event, publish `installed: true`.
- Exports:
  - `useInstallState()` — `useSyncExternalStore` hook over the snapshot.
  - `promptInstall()` — clears the stored event, invokes `prompt()`, awaits `userChoice` and returns `accepted`, `dismissed` or `unavailable`.
  - `detectPlatform()` — detects iOS (including iPadOS desktop-mode detection) and Android from user agent and platform information.
  - `isStandaloneDisplay()` — checks standalone, fullscreen and minimal-ui media queries plus `navigator.standalone`.

## Install Page

`InstallPage` at `/installieren`:

- Reads install snapshot, platform and standalone state.
- Shows installed success panel with a link to the app when installed.
- Otherwise shows the action card with native install button when `canInstall`, "App öffnen" link, outcome notes, and platform hint when no native prompt is available.
- Shows QR card with QR image, install URL, poster link and QR download link.
- Shows guide card with Android and iOS instruction blocks; the detected platform block is highlighted with a "Dein Gerät" pill.

## Navigation Integration

- `AppShell` adds a QR icon link to `/installieren` next to the theme toggle.
- `App.tsx` registers the `/installieren` route.
- `HomePage` adds an install callout with a QR thumbnail and link to `/installieren`.

## Styling

Install styles live in `src/styles/global.css`:

- Header action group.
- Install callout card with QR thumbnail.
- Installed success panel.
- Action card, note and hint styles.
- Responsive QR and guide grid.
- QR frame with white background for reliable scanning in both themes.
- Platform guide cards with highlighted active platform.
