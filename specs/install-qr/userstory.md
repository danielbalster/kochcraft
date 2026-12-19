# User Story: Install QR and Onboarding

## US-1: Scan a QR code to install the app

As a guest, I want to scan a QR code with my phone so that I reach an install page that explains how to put Deep Cuisine on my home screen.

Acceptance criteria:
- Scanning the QR code opens the German install page.
- The install page explains the next steps for Android and for iPhone and iPad.
- The page offers an "App öffnen" action for immediate use in the browser.

## US-2: Install with one tap on Android

As an Android user, I want a native install button when Chrome offers the install prompt so that installation is quick.

Acceptance criteria:
- When the browser provides an install prompt, the install page shows an "App installieren" button.
- Pressing the button opens the browser install prompt.
- The page reports acceptance or dismissal in German.
- Manual Chrome instructions remain available below.

## US-3: Install on iPhone and iPad

As an iPhone or iPad user, I want clear Safari instructions so that I can add the app to my home screen.

Acceptance criteria:
- The install page shows numbered steps for Safari: share symbol, "Zum Home-Bildschirm", "Hinzufügen".
- The page notes that Safari is required and what to do if the page opens in another browser.
- The iOS section is highlighted when the device is detected as iOS.

## US-4: Share and display the QR code from the app

As a user, I want to open the QR code from inside the app so that I can show or print it for others.

Acceptance criteria:
- A QR icon action in the header opens the install page from any screen.
- The home screen shows an install callout with QR thumbnail and link.
- The install page displays a large QR code, the destination URL, a print template link and a QR download link.

## US-5: Print a ready install poster

As a host, I want a print-ready poster with the QR code so that guests can scan and install the app themselves.

Acceptance criteria:
- The poster contains the brand, a large QR code, the install URL and Android and iOS steps in German.
- The poster renders legibly and the QR code scans.
- The poster is available from the install page and stored as a static asset.

## US-6: See installed state

As a user who already installed the app, I want the install page to confirm the installed state.

Acceptance criteria:
- Standalone or installed state is detected.
- The install page shows a success panel with a link back to the app.
- The QR code remains available for sharing.
