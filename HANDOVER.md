# Handover — Deep Cuisine

## Read Order

1. `AGENTS.md`
2. `HANDOVER.md` (this file)
3. `specs/README.md`
4. Feature documents under `specs/<feature>/`

## Current Focus

The application foundation, the complete cooking flow for recipes, the QR install onboarding, the Recipe Editor and the Food Compiler are implemented and build successfully. All features await user review and approval.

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
| [Recipe Editor](specs/recipe-editor/state.md) | implemented | pending user approval | Draft workspace, structured forms, images, validation, export, import, compiler authoring |
| [Install QR](specs/install-qr/state.md) | implemented | pending user approval | QR install page, native prompt, platform guidance, printable poster |
| [Food Compiler](specs/food-compiler/state.md) | implemented | pending user approval | Configurable slots, presets, guidance, compiled flow, seed compilers, editor authoring |
| [Development Workflow](specs/development-workflow/state.md) | implemented | pending user approval | Skill, specs, approval gate, handover |

## What Exists

- Live deployment at https://danielbalster.github.io/deepcuisine/ through GitHub Pages Actions.
- Installable, offline-capable German PWA built with Vite, React and TypeScript.
- Bright and dark theme with persisted preference.
- Home screen with search and season-based daily suggestion.
- German seed recipes with images: Steak mit Kartoffeln, Kürbissuppe mit Ingwer, Ofengemüse mit Feta, Kichererbsen-Curry.
- Food Compiler configurator on recipe pages with slots, presets, guidance and compiled recipe summary.
- German seed compiler recipes with images: Pizza, Pasta, Bowl, Salat, Curry, Belegte Brote & Schnittchen, Sushi.
- Persisted compiler selections that compile into the existing check-in, time plan, equipment, preparation and cooking flow.
- Recipe Editor at `/editor` with drafts, structured forms, compiler authoring, image handling, German validation, import and export.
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
- `npm test`
- `npm run build`
- `npm run preview`

## Open Points Needing User Input

- Review and approve the implemented features, including the install QR onboarding, the Recipe Editor and the Food Compiler.
- Review the seven seed Food Compiler recipes and their typical combinations.

## Next Steps

1. User reviews the implemented features and confirms approval or requests changes.
2. Extend the recipe collection with real recipes and photographs when available.
3. Continue using the spec-driven-development skill for new features, changes and session close.
4. Continue using the spec-driven-development skill for every new feature and for closing sessions.

## Resume in a Fresh Session

Read `AGENTS.md` and this file, then open `specs/README.md`. For feature work or session closure, load the `spec-driven-development` skill at `.skills/spec-driven-development/SKILLS.md`.
