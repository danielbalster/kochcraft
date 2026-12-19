# Decisions: Install QR and Onboarding

## D-001: QR code encodes the install page deep link

Status: Accepted

Decision: Encode `https://danielbalster.github.io/deepcuisine/#/installieren` in the QR code so scanning opens the guided install page rather than the plain home screen.

Consequences: Users land directly on the install guidance, while the install page also links into the app.

## D-002: Static pre-generated QR assets

Status: Accepted

Decision: Generate the QR code offline with `qrencode` and commit the SVG assets; do not add a runtime QR library.

Consequences: The assets work offline, scale cleanly for print and keep the application bundle free of QR dependencies.

## D-003: Print poster with embedded QR

Status: Accepted

Decision: Provide a print-ready SVG poster containing the brand, an embedded QR code, the install URL and platform steps.

Consequences: Users can print or share one file without external assets; the in-app page links to it directly.

## D-004: Install page combines guidance and sharing

Status: Accepted

Decision: Serve `/installieren` as the single install landing page with the install action, platform guidance, QR code and print links.

Consequences: QR scans, header links and home callouts all converge on one clear screen.

## D-005: Early capture of the browser install prompt

Status: Accepted

Decision: Register `beforeinstallprompt` and `appinstalled` listeners in a dedicated module imported at app startup, and expose the state through a small store hook.

Consequences: The deferred install prompt is captured even when the user navigates to the install page after a delay, and components share a consistent install state.

## D-006: Native prompt plus always-visible manual guidance

Status: Accepted

Decision: Show the native install button when supported, and always show Android and iOS manual steps below it.

Consequences: Android users get a one-tap install where available, and users on iOS or unsupported browsers still have clear instructions.

## D-007: Installed detection through display modes and iOS flag

Status: Accepted

Decision: Treat standalone, fullscreen and minimal-ui display modes plus `navigator.standalone` as installed state, and also react to `appinstalled`.

Consequences: The install page shows an installed confirmation for launched PWAs while keeping QR sharing available.

## D-008: German copy and offline-ready assets

Status: Accepted

Decision: Use German text for all install page labels and poster steps, and include the SVG assets in the service worker precache.

Consequences: The onboarding matches the app language and remains usable offline after the first visit.
