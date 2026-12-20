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
