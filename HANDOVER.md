# Handover — Deep Cuisine

## Read Order

1. `AGENTS.md`
2. `HANDOVER.md` (this file)
3. `specs/README.md`
4. Feature documents under `specs/<feature>/`

## Current Focus

The application foundation, the complete cooking flow for recipes and the QR install onboarding are implemented and build successfully. All features await user review and approval. The recipe editor is specified and ready for implementation.

## Feature Status

| Feature | Status | Approval | Notes |
| --- | --- | --- | --- |
| [App Shell](specs/app-shell/state.md) | implemented | pending user approval | PWA, themes, routing, IndexedDB, hosting |
| [Recipe Catalog](specs/recipe-catalog/state.md) | implemented | pending user approval | Search, seasonal daily suggestion, detail, seed recipes |
| [Ingredient Check-in](specs/ingredient-checkin/state.md) | implemented | pending user approval | Scaled checklist, mandatory/optional, alternatives |
| [Time Management](specs/time-management/state.md) | implemented | pending user approval | Summary cards, lead time, buffer, compact flow graph |
| [Equipment Mode](specs/equipment-mode/state.md) | implemented | pending user approval | Catalog, mandatory pre-selection, appliance variants |
| [Preparation Mode](specs/preparation-mode/state.md) | implemented | pending user approval | Relaxed advance-task checklist |
| [Cooking Mode](specs/cooking-mode/state.md) | implemented | pending user approval | Step flow, timers, parallel timers, alerts, resume |
| [Recipe Editor](specs/recipe-editor/state.md) | specified | pending user approval | Workspace and forms ready to implement |
| [Install QR](specs/install-qr/state.md) | implemented | pending user approval | QR install page, native prompt, platform guidance, printable poster |
| [Development Workflow](specs/development-workflow/state.md) | implemented | pending user approval | Skill, specs, approval gate, handover |

## What Exists

- Live deployment at https://danielbalster.github.io/deepcuisine/ through GitHub Pages Actions.
- Installable, offline-capable German PWA built with Vite, React and TypeScript.
- Bright and dark theme with persisted preference.
- Home screen with search and season-based daily suggestion.
- German seed recipes with images: Steak mit Kartoffeln, Kürbissuppe mit Ingwer, Ofengemüse mit Feta, Kichererbsen-Curry.
- Ingredient check-in with scaled amounts, mandatory/optional tags and alternatives.
- Time plan with total, lead, buffer, start-before-serving and compact concurrent flow graph.
- Equipment selection with mandatory pre-ticking and appliance-specific step variants (Thermomix, air fryer).
- Preparation checklist with persistence.
- Cooking mode with large countdown, one-minute extension, parallel background timers, confirmations, visual/acoustic/vibration/system alerts, progress resume and wake lock.
- Install page at `/installieren` with QR code, native browser install prompt, Android/iOS guidance, print template and header/home entry points.
- Spec-driven workflow with skill, feature documents, handover files and approval tracking.
- GitHub Actions for CI, GitHub Pages deployment from main, and tagged releases with a zipped PWA build.

## Commands

- `npm install`
- `npm run dev`
- `npm run typecheck`
- `npm run build`
- `npm run preview`

## Open Points Needing User Input

- Review and approve the current feature specifications and implementations, including the install QR onboarding.
- Recipe Editor decisions to confirm:
  - Export images as individual file downloads or as a zip archive?
  - Allow loading catalog recipes directly into the editor without a separate import step?

## Next Steps

1. User reviews the implemented features and confirms approval or requests changes.
2. Implement the Recipe Editor according to its spec and tasks.
3. Extend the recipe collection with real recipes and photographs when available.
4. Continue using the spec-driven-development skill for every new feature and for closing sessions.

## Resume in a Fresh Session

Read `AGENTS.md` and this file, then open `specs/README.md`. For feature work or session closure, load the `spec-driven-development` skill at `.skills/spec-driven-development/SKILLS.md`.
