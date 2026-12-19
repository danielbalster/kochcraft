# Handover — Deep Cuisine

## Read Order

1. `AGENTS.md`
2. `HANDOVER.md` (this file)
3. `specs/README.md`
4. Feature documents under `specs/<feature>/`

## Current Focus

The application foundation, the cooking flow, the QR install onboarding, the Recipe Editor with browser-hosted reference databases and machine interface, the Food Compiler, the Sub-Recipes feature and the expanded German recipe collection are implemented and build successfully. All features await user review and approval.

## Feature Status

| Feature | Status | Approval | Notes |
| --- | --- | --- | --- |
| [App Shell](specs/app-shell/state.md) | implemented | pending user approval | PWA, themes, routing, IndexedDB, hosting |
| [Recipe Catalog](specs/recipe-catalog/state.md) | implemented | pending user approval | Search, category filters, daily suggestion, discovery carousel, shuffled pagination, detail |
| [Recipe Content](specs/recipe-content/state.md) | implemented | pending user approval | Cuisine categories, bread section, alternatives, appliances, compiler content |
| [Ingredient Check-in](specs/ingredient-checkin/state.md) | implemented | pending user approval | Scaled checklist, mandatory/optional, alternatives |
| [Time Management](specs/time-management/state.md) | implemented | pending user approval | Summary cards, lead time, buffer, compact flow graph |
| [Equipment Mode](specs/equipment-mode/state.md) | implemented | pending user approval | Generic catalog, mandatory pre-selection, recipe-relevant equipment, appliance variants |
| [Preparation Mode](specs/preparation-mode/state.md) | implemented | pending user approval | Relaxed advance-task checklist |
| [Cooking Mode](specs/cooking-mode/state.md) | implemented | pending user approval | Step flow, timers, parallel timers, alerts, resume |
| [Recipe Editor](specs/recipe-editor/state.md) | implemented | pending user approval | Draft workspace, auto ids, local reference databases, merge/branch, machine interface, validation, export, compiler authoring |
| [Install QR](specs/install-qr/state.md) | implemented | pending user approval | QR install page, native prompt, platform guidance, printable poster |
| [Food Compiler](specs/food-compiler/state.md) | implemented | pending user approval | Configurable slots, presets, guidance, compiled flow, seed compilers, editor authoring |
| [Development Workflow](specs/development-workflow/state.md) | implemented | pending user approval | Skill, specs, approval gate, handover |
| [Sub-Recipes](specs/sub-recipes/state.md) | implemented | pending user approval | Base recipes referenced from ingredients, pre-made by default, optional full include, recipe refactor |

## What Exists

- Live deployment at https://danielbalster.github.io/deepcuisine/ through GitHub Pages Actions.
- Installable, offline-capable German PWA built with Vite, React and TypeScript.
- Bright and dark theme with persisted preference.
- Home screen with search, category filters with counts and descriptions, season-based daily suggestion, randomized discovery carousel and shuffled, finite-paginated recipe browsing.
- Expanded German recipe collection: Deutsche Klassiker, Italienische Evergreens, Französische Klassiker, Asiatische Küche, Indische Küche, Britische Küche, Griechische Küche, Baltische & Nordische Küche, Afrikanische Küche, Arabische Küche and Südostasiatische Küche, each with at least 20 recipes in a 3/4 vegetarian and 1/4 fish or meat balance, plus Weltklassiker with 10 recipes, a Brot backen section with twelve bread recipes and a vegetarian Kimchi recipe.
- Ingredient database expanded with detailed vegetarian base ingredients: chili and paprika grades, onion and garlic varieties, grains, potato types, feta varieties, pepper types, lentil, salad and vegetable varieties, herbs, spices and mushrooms; every seed ingredient is used in at least one recipe or compiler option.
- Equipment catalog expanded with an electric blender, mortar, garlic press, nutmeg grater, potato ricer, citrus press, juicer, spice mill, bowl and fermentation glass.
- Fish and meat ingredients provide replacement alternatives; many recipes include optional appliance variants.
- Existing recipes link ingredients to the ingredient reference database and list only accessories and appliances that match their content.
- Food Compiler configurator on recipe pages with slots, presets, guidance and compiled recipe summary.
- German seed compiler recipes with images: Pizza, Pasta, Bowl, Salat, Curry, Belegte Brote & Schnittchen, Sushi and Hefebrot Grundrezept (Brot backen), extended with cuisine-specific options and presets.
- Sub-recipe refactor covers pizza and bread doughs, pastry and flatbread doughs, pasta and base sauces, dressings, marinades, spice pastes, tzatziki, béchamel, potato purée and apple sauce, with parent recipes and compiler options referencing them.
- Persisted compiler selections that compile into the existing check-in, time plan, equipment, preparation and cooking flow.
- Sub-recipes as first-class `Basisrezepte` recipes: parent ingredients reference them by id, default to pre-made/available, and offer `Selbst zubereiten` to merge scaled ingredients, equipment, preparation, phases, steps and sequential time into the parent flow; recipe detail and ingredient check-in expose links and toggles; base recipes have their own catalog category and stay out of daily suggestion and discovery.
- Recipe Editor at `/editor` with drafts, structured forms, automatic ids, filterable catalog recipe picker, compiler authoring, sub-recipe linking, image handling, German validation, import and export.
- Browser-hosted reference databases in IndexedDB for ingredients, equipment, processing and units, seeded from static JSON, with ingredient knowledge fields, JSON export, merge import and branch-on-conflict seed updates.
- Machine interface at `window.deepCuisine` for databases, catalog recipes, drafts, validation, merge and JSON exchange.
- Ingredient check-in with scaled amounts, mandatory/optional tags and alternatives.
- Time plan with total, lead, buffer, start-before-serving and compact concurrent flow graph.
- Equipment selection with mandatory pre-ticking, recipe-relevant equipment filtering and appliance-specific step variants for kitchen machine with cooking function, air fryer, steamer, sous-vide unit and plancha; catalog uses generic names without brands.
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

- Review and approve the implemented Sub-Recipes feature and the refactored recipes and compiler options.
- Review and approve the implemented features, including the expanded recipe content, the bread baking section, the install QR onboarding, the Recipe Editor with local databases and machine interface, the new home discovery behavior and the Food Compiler.
- Review the Food Compiler recipes, presets and bread compiler configuration.
- Confirm whether generated SVG recipe illustrations should be replaced with photographs.

## Next Steps

1. User reviews the implemented features, including Sub-Recipes and the refactored recipe content, and confirms approval or requests changes.
2. Refine individual recipes, categories or presets based on user feedback.
3. Replace generated recipe illustrations with photographs when available.
4. Review the editor databases, the JSON merge/branch behavior and the `window.deepCuisine` machine interface.
5. Continue using the spec-driven-development skill for new features, changes and session close.

## Resume in a Fresh Session

Read `AGENTS.md` and this file, then open `specs/README.md`. For feature work or session closure, load the `spec-driven-development` skill at `.skills/spec-driven-development/SKILLS.md`.
