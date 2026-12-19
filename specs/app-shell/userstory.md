# User Story: App Shell

## US-1: Install the app on my phone

As a home cook, I want to install Deep Cuisine from my mobile browser so that it opens like a regular app from my home screen.

Acceptance criteria:
- The app provides a valid web app manifest with German name, icons and standalone display.
- iPhone installation uses the Apple touch icon and standalone metadata.
- The installed app opens the home screen directly.

## US-2: Use the app offline

As a home cook, I want the app and its recipes to work without a network connection so that I can cook in a kitchen with weak reception.

Acceptance criteria:
- After the app has been loaded once, the shell, recipes, equipment catalog and media are served from the offline cache.
- Navigating between recipe screens works offline.
- A new deployment updates the cached app automatically.

## US-3: Choose a comfortable theme

As a home cook, I want a bright or dark interface so that the app feels right in daylight and in a dim kitchen.

Acceptance criteria:
- The header offers a theme toggle.
- The selected theme applies immediately and persists across reloads.
- Without a saved choice, the app follows the system colour scheme.
- Reloading does not flash the wrong theme.

## US-4: Keep my progress on the device

As a home cook, I want my selections and progress to survive reloads so that I can continue where I left off.

Acceptance criteria:
- Theme, portions, ingredient checks, equipment selection, preparation checks and cooking progress are stored locally.
- Reopening a recipe restores its saved state.
- User data stays on the device.

## US-5: Continue development in fresh sessions

As the project owner, I want the repository to carry clear state and handover notes so that a new development session can resume quickly.

Acceptance criteria:
- `AGENTS.md` defines project rules and points to the spec-driven workflow.
- `HANDOVER.md` and `specs/README.md` summarize current feature status and next steps.
- Each feature keeps its specification documents in the agreed format.
