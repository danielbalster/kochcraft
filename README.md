# Kochcraft

Kochcraft is a German progressive web app for relaxed, guided cooking. It helps you choose a recipe, check ingredients and equipment, plan timing, prepare in advance and cook step by step with large timers and clear alerts.

The app runs entirely in the browser, works offline after the first visit, stores progress locally and is published as a static site on GitHub Pages.

Live app: https://danielbalster.github.io/kochcraft/

## Features

- Seasonal daily recipe suggestion and full-text search across titles, tags and ingredients
- Recipe detail with images, description, timing and portion selection
- Ingredient check-in with scaled amounts, mandatory and optional badges and alternatives
- Time plan with total time, lead time, buffer and a compact concurrent flow graph
- Equipment selection with mandatory pre-selection and appliance-specific step variants
- Preparation checklist for relaxed, non-time-critical advance work
- Cooking mode with step-by-step instructions, large countdown, one-minute extension, concurrent background timers, confirmations, acoustic and visual alerts, system notifications and resume support
- QR install workflow with German install page, Android install prompt, iOS Safari guidance, header/home shortcuts and a print-ready QR poster
- Recipe editor specification for an in-app authoring workspace with images and JSON export

The application interface and recipe content are German. Engineering documentation and code are English.

## Tech Stack

- Vite with React and TypeScript
- React Router with hash routing for static hosting
- IndexedDB through `idb` for settings, per-recipe progress and editor drafts
- `vite-plugin-pwa` for the manifest and offline service worker
- Plain CSS with custom-property design tokens for bright and dark themes
- Web Audio, Vibration, Notification and Screen Wake Lock APIs for cooking feedback
- GitHub Actions for CI, GitHub Pages deployment and releases

## Getting Started

```bash
npm install
npm run dev
```

The development server serves the app under the project base path `/kochcraft/`.

Other commands:

```bash
npm run typecheck
npm run build
npm run preview
npm run recipe-previews
npm run catalog-images
```

`npm run build` performs TypeScript checks and creates the production PWA in `dist/`. `npm run preview` serves that build at the project base path.

## Project Structure

```text
.github/workflows/     CI, Pages deployment and release workflows
.agents/skills/        Canonical development skills (Agent Skills standard)
.kilo/skills/          Kilo skill loader symlinks
public/data/           Equipment catalog and recipe JSON
public/media/          Recipe images and media
public/icons/          PWA, maskable and Apple icons
specs/                 Feature specifications and handover index
src/components/        Shared UI components
src/lib/               Data access, recipe helpers, theme, audio, notifications
src/pages/             Routed application screens
src/styles/            Global styles and design tokens
AGENTS.md              Agent rules and project entry point
HANDOVER.md            Current project state for fresh sessions
```

## Recipe Data

Recipes are static JSON files under `public/data/recipes/` listed in `public/data/recipes/index.json`. Media lives under `public/media/` and is referenced by relative path. Each recipe defines German content, timing, ingredients, equipment, phases, preparation tasks and cooking steps, including optional background timers and equipment variants.

The equipment catalog lives in `public/data/equipment.json`.

## Progressive Web App and Hosting

- The manifest declares German metadata, standalone display, theme colours and standard, maskable and Apple icons.
- The service worker precaches the app shell, recipe data and media so the app works offline after the first visit.
- The install page at `/installieren` shows the QR code, platform guidance and a print-ready QR poster; the QR code opens that page directly.
- Pushing to `main` builds and deploys the app to GitHub Pages through `deploy.yml`.
- Pull requests run type checking and a production build through `ci.yml`.
- Pushing a `v*` tag builds the app and attaches a zipped PWA build to a GitHub Release through `release.yml`.

## Spec-Driven Development

Every feature is documented in `specs/<feature>/` with `spec.md`, `decisions.md`, `state.md`, `techdesign.md`, `userstory.md` and `tasks.md`. The workflow is defined in the `spec-driven-development` skill at `.agents/skills/spec-driven-development/SKILL.md` and summarized in `AGENTS.md`.

Features are marked final only after explicit user approval. Session state is kept current in `HANDOVER.md` and `specs/README.md` so a fresh session can resume quickly.

## License

- Source code: MIT, Copyright (c) 2026 Daniel Balster — see `LICENSE`.
- Recipe content, texts and media: Creative Commons Attribution 4.0 International (CC BY 4.0), © Daniel Balster — see `LICENSES/CC-BY-4.0.txt`, unless otherwise noted.
- Direct third-party software and license texts: see `THIRD_PARTY_NOTICES.md` and `LICENSES/`.
- The app as well as the recipe content and media were created, entered and revised with AI assistance.

The app provides an Impressum and a Datenschutzerklärung in German, linked from the footer on every page.
