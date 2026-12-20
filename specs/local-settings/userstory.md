# User Story: Local Settings

## US-1: Open local settings from the header

As a user, I want a settings button beside the editor so that I can change local display options without leaving my current page.

Acceptance criteria:
- A settings icon button appears directly right of the recipe editor button in the header.
- It opens an overlay dialog with a close button.
- Escape and clicking outside the dialog close it.
- The dialog remains usable on small mobile screens.

## US-2: Manage dietary and allergen display settings

As a user, I want to switch dietary filtering and allergen display on or off in one place so that the interface matches my needs.

Acceptance criteria:
- The `Ernährungsfilter` toggle and criteria chips are inside the settings overlay.
- The `Allergene` toggle and allergen selection list are inside the settings overlay.
- Changes apply immediately across the app and persist after reload and offline.

## US-3: Load the latest app version from the server

As a user, I want a clear update button in the settings overlay so that I can pull the latest published version without guessing how to refresh an installed app.

Acceptance criteria:
- The `App aktualisieren` section appears at the top of the settings overlay and contains a `Nach Update suchen` button.
- While the check or update is running, an animated progress bar shows activity.
- The button checks the server for a new version and shows German feedback for checking, up-to-date, updating, unavailable and failed states.
- When a new version is available, the app reloads into it and keeps local settings, progress and data intact.
