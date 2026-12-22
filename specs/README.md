# Specs — Kochcraft

This directory contains the spec-driven documentation for every feature of Kochcraft. Each feature folder keeps the same six documents:

- `spec.md` — purpose, goals, scope, functional requirements and success criteria
- `decisions.md` — accepted decisions with consequences
- `state.md` — current status, approval status, implemented state, open questions and next steps
- `techdesign.md` — architecture, data, helpers and interactions
- `userstory.md` — user stories with acceptance criteria
- `tasks.md` — checkbox task list

## Working With Specs

Use the `spec-driven-development` skill at `.agents/skills/spec-driven-development/SKILL.md` to:

- run a questionnaire for a new feature,
- modify an existing feature and update all its documents,
- implement tasks from a spec,
- check status,
- close a session and update handover files.

## Approval Rule

A feature is final only after explicit user approval. Completed implementation is marked `implemented` with `Approval: pending user approval`. Approval changes are recorded in the feature's `state.md` and in the table below.

## Feature Index

| Feature | Status | Approval | Summary |
| --- | --- | --- | --- |
| [app-shell](app-shell/spec.md) | implemented | approved | Installable German PWA, themes, routing, persistence, hosting |
| [recipe-catalog](recipe-catalog/spec.md) | implemented | approved | Static recipes, search, categories, daily suggestion, discovery carousel, shuffled pagination, detail |
| [recipe-content](recipe-content/spec.md) | implemented | pending user approval | Cuisine categories, Spanish tapas, bread section, alternatives, appliances, compiler content, plancha, teppan, grill and kitchen-machine adaptations, schnitzel Panierstraße preparation, Lachs dishes, Brokkoli-Rahmsuppe and German vegetarian companions |
| [ingredient-checkin](ingredient-checkin/spec.md) | implemented | approved | Scaled ingredient checklist with tags and alternatives |
| [time-management](time-management/spec.md) | implemented | pending user approval | Timing summary, compact flow graph, assistant lanes, collapsible work step groups with non-transferable Unterschritte, whole-group assignment, production-rate pipelines, three-state activity (busy/free waiting/blocked waiting), equipment heat-up readiness and occupancy, stacked non-overlapping task rows, disambiguated preparation and step titles, wheel/pinch zoom up to 16×, dynamic minute ruler ticks, background panning, fixed and collapsible lane labels |
| [equipment-mode](equipment-mode/spec.md) | implemented | pending user approval | Equipment selection, capability-based automatic and contextual tool replacement, step and flow variants, grills, teppan, whisk, mixers, bread slicer, moulinette |
| [equipment-variations](equipment-variations/spec.md) | implemented | pending user approval | Behälter tool with class, size and material variations, GN typical uses, info page and search, per-recipe selection, editor authoring |
| [preparation-mode](preparation-mode/spec.md) | implemented | approved | Relaxed checklist for non-time-critical tasks |
| [cooking-mode](cooking-mode/spec.md) | implemented | pending user approval | Step-by-step cooking with timers, alerts, resume and dish image on completion |
| [recipe-editor](recipe-editor/spec.md) | implemented | pending user approval | In-app tabbed workspace with collapsible reorderable lists and dependencies, auto ids, local reference databases with merge/branch, editable processings, preparation subtasks and activity metadata, machine interface, export and compiler authoring |
| [install-qr](install-qr/spec.md) | implemented | approved | QR install page, native prompt, platform guidance, printable poster |
| [food-compiler](food-compiler/spec.md) | implemented | pending user approval | Configurable recipe slots, presets, guidance and compiled cooking flow including the Tapas-Platte and Gulasch compilers |
| [development-workflow](development-workflow/spec.md) | implemented | approved | Spec-driven skill, approval gate and session handover |
| [sub-recipes](sub-recipes/spec.md) | implemented | approved | Reusable component recipes referenced from parent ingredients, optional full include |
| [dietary-filters](dietary-filters/spec.md) | implemented | approved | Persisted global vegan/vegetarian/halal/kosher flags and filters for recipes and ingredients, kitchen hygiene notes |
| [prep-requirements](prep-requirements/spec.md) | implemented | pending user approval | Action-dependent heat-up and ingredient-state advance tasks reverse scheduled from their target step, waiting/zero-active heating and tool-ready gating, derived lead time and flow placement |
| [assistants](assistants/spec.md) | implemented | pending user approval | Automatic role split, shared 1×–16× zoomable and pannable Gantt timeline with dynamic minute ruler ticks and fixed lane labels, assignments and stacked non-overlapping task rows, three-state activity (busy/free waiting/blocked waiting), equipment heat-up readiness and occupancy, production-rate pipelines, collapsible grouped work steps with non-transferable Unterschritte, disambiguated preparation/step titles, QR-first role cards, per-role QR handoff with full scenario payload, in-app QR scanner, parallel role views with local start, timeline and derived handoffs |
| [menu](menu/spec.md) | implemented | pending user approval | Named multi-course menus, per-entry recipe configuration, menu-wide guests with dietary preferences and allergens, per-person compiler variations and dish labels with conflict warnings, 1×–16× zoomable and pannable Gantt backward timeline with dynamic minute ruler ticks, fixed lane labels, three-state activity and equipment readiness, absolute clock times from serving, solo Chef lane, team roles with QR-first cards and handoff, custom comments and assistant names |
| [catalog-info-pages](catalog-info-pages/spec.md) | implemented | pending user approval | Ingredient and equipment info pages, identity-only catalog search with labeled results, per-item recipe flow links, enriched equipment descriptions, cookbook-style catalog images, compact inline reference icons |
| [step-tests](step-tests/spec.md) | implemented | pending user approval | Optional doneness and quality tests on steps, variants and preparation tasks, common templates, cooking confirmation gate, editor authoring, seeded checks |
| [menu-service-photos](menu-service-photos/spec.md) | implemented | pending user approval | Per-dish plating reference photos with notes, local compressed storage, QR photo-count hints and a dedicated `Service!` serving and decoration phase in the menu role view |
| [catalog-relations](catalog-relations/spec.md) | implemented | pending user approval | Related recipes with curated links and fallback, ingredient and equipment similar/replacement relations, equipment processing references, editor authoring and full seed content |
| [local-settings](local-settings/spec.md) | implemented | pending user approval | Header settings button and overlay hosting the dietary filter, allergen display controls and manual app update check with local persistence |
| [allergens](allergens/spec.md) | implemented | pending user approval | Editable allergen database with fourteen defaults, tagged catalog and recipe ingredients, subtle combined recipe allergen list and optional per-allergen display settings |
| [user-content](user-content/spec.md) | implemented | pending user approval | User content layer for new, overridden and deleted recipes and catalog entries blended with project master data, reference-protected deletion, update reconciliation with conflict branching, hard schema conflict warning, modifications overview and JSON export/import |
| [favorites](favorites/spec.md) | implemented | pending user approval | Locally stored recipe favorites with one-click heart toggles on recipe cards and detail pages and a `Favoriten` chip with count on the home page combinable with search and dietary filters |
| [cooking-history](cooking-history/spec.md) | implemented | pending user approval | Local history of completed recipes and menus, 0–5 star ratings on completion screens, rating badge on recipe previews and editable history view with links |

## Current Snapshot

- Application and content language: German.
- Engineering documentation language: English.
- Core cooking flow is implemented across the recipe catalog and cooking features.
- Recipe catalog offers category browsing with a dedicated bread baking section.
- Equipment screens show only recipe-relevant equipment, with curated recipe equipment lists; selected alternatives such as plancha, teppan, air fryer, grills or kitchen machine supersede the tools they replace and adapt steps, flows and phases.
- Recipe content covers twelve regional cuisine categories including Spanische Tapas with 39 tapas recipes, world classics, a `Blitzschnell` quick section with camping dishes, a bread section, everyday dishes and soups, Korma/Kadai/Palak variants, Tandoori Chicken, Tandoori Paneer, Aloo Paratha, Chana Chaat and Dal Palak, German and French culinary-training standards, basic egg dishes including Tamagoyaki, regional German specialties (Sülzen, Terrinen, Westphalian, Bavarian, North German, Frisian, Thuringian, Saxon and North Sea dishes), Sanddorn, sill and Rentier specialties, typical Balkan recipes, salmon dishes including Lachs im Blätterteig and Lachsschnitzel, Brokkoli-Rahmsuppe with vegetarian German companions, vegetarian/meat balance, replacement alternatives and generic appliance variants.
- The ingredient database includes Sanddorn, Preiselbeeren and Rentierfleisch with German usage notes and dietary flags.
- The ingredient database covers German-available pepper, lentil, salad and vegetable varieties plus bowl and salad ingredients such as Rote Bete, Mango, Sprossen and karamellisierte Zwiebeln; goulash ingredients such as Wildschwein, Rehfleisch, Hirschfleisch, Lammfleisch, Rotwein, Rinderbrühe, Tomatenmark and getrocknete Pflaumen; every seed ingredient is used by at least one recipe or compiler option.
- QR-based install onboarding, native install prompt handling and a print-ready poster are implemented.
- Recipe editor is implemented, including Food Compiler authoring, automatic ids, browser-hosted ingredient/equipment/processing/unit databases, JSON import/export with conflict branching, and the `window.kochcraft` machine interface.
- Home screen presents a randomized discovery carousel and shuffled, finite-paginated browsing.
- Food Compiler is implemented with fourteen German seed compiler recipes, including a bread compiler, Couscous-Salat, Flammkuchen with typical toppings, the Auflauf compiler for noodle or potato bases, sauces, cheeses, vegetables and proteins, the Tapas-Platte compiler for two to five tapas with extras, and the Gulasch compiler with meat (Rind, Schwein, Wildschwein, Reh, Hirsch, Lamm, Seitan), paprika/tomatoes/tomato-mark/prunes/almonds, liquid (Essig, Rotwein, Brühe, Bier) and side slots plus European variation presets.
- Sub-recipes are implemented: first-class `Basisrezepte` recipes referenced from parent ingredients, pre-made by default and optionally merged into the parent flow; dressings, sauces, doughs, marinades, pastes and bases are extracted across the recipe collection and compiler options.
- Dietary flags (vegan, vegetarian, halal, kosher) cover all ingredients, a persisted global filter applies strictly to recipes, compiler options, check-in and the editor database, can be switched off entirely, and equipment entries carry kitchen hygiene notes with general hygiene rules.
- Local settings are implemented as a header-triggered overlay that hosts the dietary filter, allergen display controls and an `App aktualisieren` section that checks the server for a new version, activates it and reloads while keeping local data intact.
- Allergens are implemented: an editable database with fourteen default allergens, allergen tags on catalog and recipe ingredients, a quiet combined recipe allergen section, subtle ingredient allergen tags and optional per-allergen display settings (off by default).
- Prep requirements are implemented: appliance heat-up defaults with recipe overrides and per-recipe ingredient state requirements feed generated preparation tasks, default to the first step using the appliance or ingredient, schedule backwards from that target step, treat heating and resting as waiting with zero active time, and gate appliance use until heat-up completes; derived lead time measures overflow before recipe start, flow bars and assistant/menu plans place targeted tasks just before the dependent step, and editor authoring and validation cover target steps and activity types.
- Time plan and Assistants are implemented together: the Zeitplan adds assistants in place, shows Chef and assistant lanes with tasks and collapsible grouped work steps with non-transferable Unterschritte, supports whole-group drag-and-drop and role-select assignment, distinguishes busy work, free waiting (heating, resting and machine processes) and blocked waiting (nothing else ready, handoffs and holding), gates tool use on heat-up completion and carries assignments into the shared assistant plan and QR payload.
- Unterschritte derive from explicit recipe inputs or editable `Processings` action verbs and the built-in German cooking-action vocabulary, render inside collapsible work step groups and are not individually transferable; recipe authors edit both in the Recipe Editor.
- Assistants are implemented: automatic typical role split, QR links carrying the full scenario with self-contained in-browser QR encoding, native camera scanning with fallback, local-start role views with timeline, timers and derived `Geliefert` handoffs, plus local session persistence.
- Catalog info pages are implemented: ingredient and equipment pages read the browser database, home search shows identity-field matches in a labeled `Zutaten & Geräte` section, and recipe ingredient and equipment rows link directly to the matching info page. Every ingredient and equipment entry has a cookbook-style image prompt and generated WebP reference image shown on info pages, search cards and recipe flow rows, with compact inline reference icons and larger hover tooltips wherever ingredients or tools are referenced; `npm run catalog-images` generates missing images through local ComfyUI.
- Menu is implemented: multiple named menus with standard and custom courses, per-entry portions and compiler configuration, a zoomable global scheduler backwards from serving time with lane and equipment constraints and absolute clock times when a serving time is set, solo Chef lane, team roles with drag/select assignment, custom assistant names and per-role QR handoff, shared menu role view with local start, timers and handoffs, and custom comments per step and role carried into the QR payload. It includes a menu-wide guest list with dietary preferences and allergens, guest-referenced customizations with per-person compiler variations, `Anpassungen pro Person` at the top of entry settings, food preference conflict warnings and QR payload version 4.
- Step tests are implemented: cooking steps, variants and preparation tasks carry optional tests for consistency, core temperature, toothpick, visual doneness, volume, stiff peaks or custom checks; cooking mode gates confirmation until all tests are confirmed, preparation and role views show the checklist, the editor authors tests from common templates and seed recipes carry applicable checks.
- Menu service photos are implemented: per-dish plating reference photos with optional notes, camera and photo-library capture, local compressed storage, cleanup and cloning, QR payload photo counts with hints on scanned phones and a dedicated `Service!` serving and decoration phase with per-dish `Serviert` confirmations in the shared menu role view.
- Catalog relations are implemented: related recipes with curated links and deterministic fallback, ingredient and equipment similar/replacement relations, equipment processing references with seed processings, editor authoring, validation and populated seed content.
- User content is implemented: an IndexedDB user content layer for new, overridden and deleted recipes and catalog entries blends with project master data across all screens, blocks deletion while references exist, keeps and branches user modifications on project updates, warns on hard schema conflicts with an export option, and offers a `Meine Änderungen` overview with JSON export/import and a `window.kochcraft.userContent` machine interface.
- Favorites are implemented: recipe cards and the recipe detail page carry a heart toggle that persists recipe favorites locally in IndexedDB, and the home page offers a `Favoriten` chip with count that filters the grid and combines with search and dietary filters.
- Cooking history is implemented: completed recipes and menus are stored locally in IndexedDB, the completion screens offer 0–5 star ratings per recipe, recipe preview images show the latest positive rating as a star badge beside the favorite heart, and `/verlauf` lists entries newest first with links and editable ratings.
- See `HANDOVER.md` for current focus and next steps.
