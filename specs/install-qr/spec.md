# Spec: Install QR and Onboarding

## Purpose

Provide a scannable QR code and a guided install screen so users can install Deep Cuisine as a fullscreen PWA on Android and iOS devices.

## Goals

- Let users scan a QR code that opens a German install page.
- Guide Android users through the browser install prompt and iOS users through Add to Home Screen in Safari.
- Show and share the QR code from inside the app.
- Provide a print-ready QR poster for tables, kitchens or packaging.
- Recognize an already installed app and keep the QR available for sharing.

## Scope

In scope: static QR code asset, print-ready poster, in-app install page, header shortcut, home callout, install prompt handling, platform guidance and installed-state detection.

Out of scope: silent automatic installation without user confirmation, app-store packages, QR scan analytics and custom short links.

## Functional Requirements

### QR code assets

- A static QR code SVG encodes the production install page URL `https://danielbalster.github.io/deepcuisine/#/installieren`.
- The QR code uses high error correction, a quiet zone and a dark brand-compatible foreground on a white background for reliable scanning and printing.
- A print-ready poster SVG contains the brand header, QR code, URL, Android steps, iPhone and iPad steps and a short offline note.
- QR assets are precached by the service worker and work offline.

### Installed state detection

- The app detects standalone, fullscreen and minimal-ui display modes and the iOS standalone flag.
- When installation completes, the app marks the app as installed.
- The install page shows an installed success panel and a "Zur App" action instead of the install prompt button.
- The QR code and print template remain available for sharing.

### Android and Chrome install prompt

- The app listens for the browser install prompt event at startup, before UI render, and prevents the default mini-infobar.
- When the prompt is available, the install page shows a primary "App installieren" button.
- Pressing the button opens the browser install prompt and reports whether the user accepted or dismissed it.
- After an installation attempt, the page shows a German status note and keeps manual instructions visible.

### Manual platform guidance

- The install page always shows German instructions for Android (Chrome) and iPhone and iPad (Safari).
- The detected platform card is highlighted with a "Dein Gerät" badge.
- The iOS section explains that Safari is required for installation.
- Fallback hint text covers desktop browsers and browsers without a native install prompt.

### In-app entry points

- The header offers a QR icon action linking to `/installieren` on every screen.
- The home screen includes an install callout with a QR thumbnail and a link to `/installieren`.
- The install page links back to the start page and offers an "App öffnen" action.
- The install page labels and actions are German.

## Success Criteria

- Scanning the QR code opens the install page on a mobile device.
- Android Chrome can offer the native install prompt through the "App installieren" button when the browser supports it.
- iPhone and iPad users see clear Safari share-sheet steps for adding the app to the home screen.
- The in-app install page displays the QR code, share links and instructions in both themes.
- The print poster is legible and scannable when rendered or printed.
- Already installed users see an installed confirmation instead of the install prompt.
