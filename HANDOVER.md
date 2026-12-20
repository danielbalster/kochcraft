# Handover — Kochcraft

## Read Order

1. `AGENTS.md`
2. `HANDOVER.md` (this file)
3. `specs/README.md`
4. Feature documents under `specs/<feature>/`

## Current Focus

The application foundation, the cooking flow, the QR install onboarding, the Recipe Editor with browser-hosted reference databases, editable processings and preparation subtasks, and machine interface, the Food Compiler, the Sub-Recipes feature, the expanded German recipe collection with microwave quick recipes, the Auflauf compiler, German and French culinary-training standards, dietary filters, kitchen hygiene notes, the Prep Requirements feature with action-dependent reverse scheduling, the Step Tests feature, the Assistants feature, the assistant-enabled Zeitplan with drag assignment and busy/waiting visualization, the Catalog Info Pages feature with cookbook-style ingredient and equipment images and compact inline reference icons wherever ingredients or tools are referenced, the Menu feature with a zoomable Gantt timeline also shown on the recipe assistants setup, the Menu Service Photos feature are implemented and build successfully. The Menu extension for a menu-wide guest list with dietary preferences and allergens, guest-referenced customizations with per-person compiler variations, `Anpassungen pro Person` at the top of entry settings, food preference conflict warnings and QR payload version 4 is implemented and awaits user approval. Prep Requirements, Time Management, Assistants, Recipe Editor, Catalog Info Pages, Menu, Step Tests and Menu Service Photos await user approval for their latest changes. The Catalog Relations feature is implemented and awaits user approval. Equipment Mode now supports capability-based automatic and contextual tool replacement (plancha, teppan, kitchen machine with whisk/mixers/scale/pot/stove, bread slicing machine, moulinette, blender), full recipe flow variants and grill and teppan equipment; its latest changes await user approval. Local Settings with the relocated dietary filter and on/off switch, the manual app update button, and the Allergens feature with its seed database, ingredient tagging, combined recipe list and display settings are implemented and await user approval. The Indian cuisine now includes Tandoori Chicken and Tandoori Paneer with oven, air fryer, gas grill and charcoal grill variants, accompanied by Aloo Paratha, Chana Chaat and Dal Palak, and awaits user approval. A Spanische Tapas category with 39 tapas recipes and the Tapas-Platte Food Compiler is implemented and awaits user approval.

## Feature Status

| Feature | Status | Approval | Notes |
| --- | --- | --- | --- |
| [App Shell](specs/app-shell/state.md) | implemented | approved | PWA, themes, routing, IndexedDB, hosting |
| [Recipe Catalog](specs/recipe-catalog/state.md) | implemented | approved | Search, category filters, dietary filters, daily suggestion, discovery carousel, shuffled pagination, detail |
| [Recipe Content](specs/recipe-content/state.md) | implemented | pending user approval | Cuisine categories, Spanish tapas, bread section, alternatives, appliances, compiler content, dietary flags, hygiene notes, Sanddorn, sill, Balkan and Rentier recipes |
| [Ingredient Check-in](specs/ingredient-checkin/state.md) | implemented | approved | Scaled checklist, mandatory/optional, alternatives, dietary filtering and badges |
| [Time Management](specs/time-management/state.md) | implemented | pending user approval | Summary cards, lead time, buffer, compact flow graph, assistant lanes, subtasks, drag assignment, busy/waiting times |
| [Equipment Mode](specs/equipment-mode/state.md) | implemented | pending user approval | Generic catalog, replacement-aware selection, step and flow variants, plancha, teppan, grills, hygiene notes |
| [Preparation Mode](specs/preparation-mode/state.md) | implemented | approved | Relaxed advance-task checklist |
| [Cooking Mode](specs/cooking-mode/state.md) | implemented | pending user approval | Step flow, timers, parallel timers, alerts, resume, dish image on completion |
| [Recipe Editor](specs/recipe-editor/state.md) | implemented | pending user approval | Draft workspace, auto ids, local reference databases with processings action verbs, editable preparation subtasks, merge/branch, machine interface, validation, export, compiler authoring, dietary and hygiene fields |
| [Install QR](specs/install-qr/state.md) | implemented | approved | QR install page, native prompt, platform guidance, printable poster |
| [Food Compiler](specs/food-compiler/state.md) | implemented | approved | Configurable slots, presets, guidance, compiled flow, seed compilers including Tapas-Platte, editor authoring, dietary option filtering |
| [Development Workflow](specs/development-workflow/state.md) | implemented | approved | Skill, specs, approval gate, handover |
| [Sub-Recipes](specs/sub-recipes/state.md) | implemented | approved | Base recipes referenced from ingredients, pre-made by default, optional full include, recipe refactor |
| [Dietary Filters](specs/dietary-filters/state.md) | implemented | pending user approval | Vegan/vegetarian/halal/kosher flags, persisted strict filters with on/off switch in local settings, hygiene notes |
| [Prep Requirements](specs/prep-requirements/state.md) | implemented | pending user approval | Action-dependent advance tasks reverse scheduled from target step, derived lead time, flow placement |
| [Assistants](specs/assistants/state.md) | implemented | pending user approval | Auto role split with time plan assignments and processings subtasks, per-role QR with full scenario, camera scanner, role views with timeline, timers and derived handoffs |
| [Menu](specs/menu/state.md) | implemented | pending user approval | Named multi-course menus, per-entry configuration, menu-wide guests with preferences and allergens, per-person compiler variations, dish labels and conflict warnings, global backward timeline, Chef lane and team roles with QR handoff |
| [Catalog Info Pages](specs/catalog-info-pages/state.md) | implemented | pending user approval | Ingredient and equipment info pages, labeled identity-only search results, per-item recipe flow links, enriched equipment descriptions, cookbook-style catalog images, compact inline reference icons |
| [Step Tests](specs/step-tests/state.md) | implemented | pending user approval | Optional tests on steps, variants and preparation tasks, common templates, cooking confirmation gate, editor authoring, seeded checks |
| [Menu Service Photos](specs/menu-service-photos/state.md) | implemented | pending user approval | Per-dish plating reference photos with notes, local compressed storage, QR photo-count hints, dedicated `Service!` serving and decoration phase |
| [Catalog Relations](specs/catalog-relations/state.md) | implemented | pending user approval | Related recipes with curated links and fallback, ingredient and equipment similar/replacement relations, equipment processing references, editor authoring and full seed content |
| [Local Settings](specs/local-settings/state.md) | implemented | pending user approval | Header settings overlay hosting the dietary filter, allergen display controls and manual app update check |
| [Allergens](specs/allergens/state.md) | implemented | pending user approval | Fourteen default allergens, editable database, tagged catalog and recipe ingredients, quiet combined recipe list, optional per-allergen display |

## What Exists

- Live deployment at https://danielbalster.github.io/kochcraft/ through GitHub Pages Actions.
- Installable, offline-capable German PWA built with Vite, React and TypeScript.
- Bright and dark theme with persisted preference.
- Home screen with search, category filters with counts and descriptions, season-based daily suggestion, randomized discovery carousel and shuffled, finite-paginated recipe browsing.
- Expanded German recipe collection: Deutsche Klassiker, Italienische Evergreens, Französische Klassiker, Asiatische Küche, Indische Küche, Britische Küche, Griechische Küche, Baltische & Nordische Küche, Afrikanische Küche, Arabische Küche and Südostasiatische Küche, each with at least 20 recipes in a 3/4 vegetarian and 1/4 fish or meat balance, plus Weltklassiker, a `Blitzschnell` quick section, a Brot backen section and a vegetarian Kimchi recipe. Added everyday dishes: Smash Burger, Pancakes, Tortillas, Quesadillas, Burritos, Enchiladas, Fenchel mit Red Snapper, Mettigel, Heringssalat, Matjessalat, Schwarzbrot-Lasagne, Möhren-, Kartoffel-, Grünkohl- and Wirsing-Eintopf, a Couscous-Salat compiler, Korma/Kadai/Palak variants, a microwave broccoli recipe, the Auflauf Food Compiler, German training classics (Bratkartoffeln, Kartoffelklöße, Sauerkraut, Gurkensalat, Apfelkuchen, Käsekuchen, Schweinebraten, Rindergulasch, Frikadellen) and French training classics (Omelette aux fines herbes, Soufflé au fromage, Pommes frites, Crème caramel, Gougère, Piperade, Pot-au-feu, Blanquette de veau, Bouillabaisse, Cassoulet and the base sauces Velouté, Espagnole, Béarnaise). Added Tandoori Chicken and Tandoori Paneer with air fryer, gas grill and charcoal grill variants plus the vegetarian Indian companions Aloo Paratha, Chana Chaat and Dal Palak. Added the Spanische Tapas category with 39 Spanish tapas recipes from Albóndigas and Patatas fritas to Gambas al ajillo, Pulpo a la gallega and Dátiles con bacon.
- Ingredient database expanded with detailed vegetarian base ingredients: chili and paprika grades, onion and garlic varieties, grains, potato types, feta varieties, pepper types, lentil, salad and vegetable varieties, herbs, spices and mushrooms, plus Paneer, Cashewkerne, Mett, Matjes, Heringsfilet, Red Snapper, Schwarzbrot, Weizentortilla, Rote Bete, Mango, Sprossen, karamellisierte Zwiebeln, Sanddorn, Preiselbeeren and Rentierfleisch; every seed ingredient is used in at least one recipe or compiler option.
- Added Sanddorn recipes (Sanddorn-Marmelade mit Vanille, Sanddorn-Quark mit Haferflocken, Sanddorn-Pfannkuchen, Sanddorn-Hähnchen mit Kartoffelstampf), Swedish sill recipes (Inlagd sill, Senapssill), Rentier recipes (Poronkäristys, Bidos) with vegetarian Nordic companions (Pressgurka, Dillpotatis, Rödbetssallad, Sienisalaatti, Rødkål, Risgrøt), and typical Balkan recipes (Ajvar, Šopska-Salat, Prebranac, Sirnica, Punjena Paprika, Đuveč, Pljeskavica, Sarma), each with an incrementally generated realistic editorial WebP preview.
- Added basic egg recipes: Spiegelei, Rührei, Omelett, Weichgekochtes Ei and Hartgekochtes Ei in the German classics plus Tamagoyaki (Tamago) in the Asian cuisine, each with an incrementally generated realistic editorial WebP preview.
- Added regional German, North Sea and camping recipes: Schweine- and Gemüsesülze, Leber- and Gemüsetterrine, Töttchen, Pfefferpotthast, Pickert, Pumpernickel, Obatzter, Weißwurst, Dampfnudeln, Labskaus, Birnen, Bohnen und Speck, Graupensuppe, Friesische Bohnensuppe, Friesischer Buchweizenpfannkuchen, Thüringer Klöße, Thüringer Rostbratwurst, Sächsische Quarkkeulchen, Dresdner Stollen, Sylter Krabbensalat, Norderneyer Fischsuppe and four camping dishes under `Blitzschnell`, with camping stove and cookware added to the equipment catalog and incrementally generated realistic editorial WebP previews for every recipe.
- Every recipe preview is a realistic editorial WebP photograph under `public/media/recipes/`, generated incrementally with `npm run recipe-previews` through local ComfyUI FLUX.1 Krea Dev fp8 with deterministic per-dish prompts and special recipe overrides, and converted with `sharp`.
- Every ingredient and equipment catalog entry carries a representative cookbook-style `imagePrompt` and a 768x576 WebP reference image under `public/media/ingredients/` or `public/media/equipment/`, generated with `npm run catalog-images` through local ComfyUI Z-Image-Turbo int8 and shown on info pages, search cards, ingredient check-in rows and equipment selection rows, with compact inline reference icons next to ingredient and tool references throughout recipe flow, preparation, cooking, time plan, assistants, menu, relations and editor database lists, and a larger hover tooltip preview for those icons.
- Equipment catalog expanded with an electric blender, mortar, garlic press, nutmeg grater, potato ricer, citrus press, juicer, spice mill, bowl, fermentation glass, microwave, microwave-safe lidded dish, camping stove and camping cookware.
- Fish and meat ingredients provide replacement alternatives; many recipes include optional appliance variants.
- Existing recipes link ingredients to the ingredient reference database and list only accessories and appliances that match their content.
- Food Compiler configurator on recipe pages with slots, presets, guidance and compiled recipe summary.
- German seed compiler recipes with images: Pizza, Pasta, Bowl, Salat, Curry, Belegte Brote & Schnittchen, Sushi, Hefebrot Grundrezept (Brot backen), Couscous-Salat, Flammkuchen (typical savoury toppings as presets), Auflauf (noodle or potato base, sauces, cheeses, vegetables and protein options) and Tapas-Platte (two to five tapas, extras, presets and guidance), extended with cuisine-specific options and presets.
- Sub-recipe refactor covers pizza and bread doughs, pastry and flatbread doughs, pasta and base sauces, dressings, marinades, spice pastes, tzatziki, béchamel, potato purée and apple sauce, with parent recipes and compiler options referencing them.
- Persisted compiler selections that compile into the existing check-in, time plan, equipment, preparation and cooking flow.
- Sub-recipes as first-class `Basisrezepte` recipes: parent ingredients reference them by id, default to pre-made/available, and offer `Selbst zubereiten` to merge scaled ingredients, equipment, preparation, phases, steps and sequential time into the parent flow; recipe detail and ingredient check-in expose links and toggles; base recipes have their own catalog category and stay out of daily suggestion and discovery.
- Dietary flags (vegan, vegetarian, halal, kosher) cover all catalog, recipe and compiler option ingredients; a persisted global multi-select filter bar strictly filters recipes, compiler options, ingredient check-in and the editor ingredient database, with badges and unverified markers.
- Kitchen hygiene: every equipment catalog item carries a German hygiene and cleaning note, general hygiene rules are shown on the equipment screen, and both are editable in the Recipe Editor database.
- Local settings overlay: the header settings button right of the editor opens a modal with an `App aktualisieren` section at the top whose `Nach Update suchen` button checks the service worker registration for a new deployment, shows an animated progress bar while active, waits for activation and reloads while keeping local data intact, followed by the relocated dietary filter (on/off switch, four criteria chips) and allergen display controls (off by default, per-allergen selection).
- Allergens: the editor database carries fourteen seeded allergens with name, description and note; catalog ingredients and all recipe and compiler option ingredients carry allergen tags; recipe pages show a quiet combined allergen section when enabled, and check-in and catalog info pages show subtle tags.
- Recipe Editor at `/editor` with drafts, structured forms, automatic ids, filterable catalog recipe picker, compiler authoring, sub-recipe linking, image handling, German validation, import and export.
- Browser-hosted reference databases in IndexedDB for ingredients, equipment, processing and units, seeded from static JSON, with ingredient knowledge fields, a shared image picker field with preview for ingredient and equipment images, JSON export, merge import and branch-on-conflict seed updates.
- Machine interface at `window.kochcraft` for databases, catalog recipes, drafts, validation, merge and JSON exchange.
- Ingredient check-in with scaled amounts, mandatory/optional tags and alternatives.
- Time plan with total, lead, buffer, start-before-serving and compact concurrent flow graph; adding assistants turns it into a multi-lane delegation timeline with Chef and assistant lanes, preparation subtasks derived from explicit recipe subtasks or editable `Processings` action verbs, drag-and-drop and role-select assignment, start and delivery times, busy work, process waits and handoff waits, persisted task-role assignments and links into the assistants QR setup.
- Equipment selection with mandatory pre-ticking, recipe-relevant equipment filtering, replacement-aware alternatives and appliance-specific step or flow variants for kitchen machine with cooking function, air fryer, steamer, sous-vide unit, plancha, teppan, gas grill, charcoal grill, whisk, hand mixer, bread slicing machine and moulinette; selected alternatives supersede the tools they replace, capability-based automatic and contextual replacements rewrite instructions and preparation tasks across recipes without authored variants, flow variants can merge, replace or remove steps and adjust phases, and recipe-specific replacements cover cases such as the air fryer on Kartoffelpuffer or Ofengemüse; catalog uses generic names without brands and includes hygiene notes.
- Preparation checklist with persistence, merged with generated heat-up tasks and ingredient state requirement tasks; derived lead time and time plan flow lead segment; editor and database authoring for heat-up defaults, recipe overrides and ingredient requirements.
- Cooking mode with large countdown, one-minute extension, parallel background timers, confirmations, visual/acoustic/vibration/system alerts, progress resume and wake lock.
- Install page at `/installieren` with QR code, native browser install prompt, Android/iOS guidance, print template and header/home entry points.
- Assistants mode with typical role split, shared scheduler and time plan assignments, preparation subtasks, per-role QR links carrying the full scenario, self-contained QR encoder, in-app camera scanner with manual fallback, local-start role views, relative timelines, task timers, derived `Geliefert` handoffs and local session persistence.
- Menu planning at `/menue` with multiple named menus, standard and custom courses, per-entry portions and compiler/sub-recipe configuration plus per-person customizations (omit ingredients, special ingredients, note) labelled as `Teller-Label` across entry cards, timeline, task list, role cards, role view and a printable plate-label overview, and a zoomable, horizontally scrollable global scheduler backwards from the serving time across all recipes with lane and shared-equipment constraints, busy and waiting times, holding waits and absolute clock times across timeline, plan and role views when a serving time is set; custom comments per task and per role and custom assistant names stored with the menu, shown in role cards and role views and carried in the QR payload; solo Chef execution and team mode with global roles, drag/select assignment, per-role QR links at `/menue/:id/assistenz`, join route `/menue/assistenz` with scanner and fallback, shared menu role view with local START, timers, `Geliefert` handoffs and local session persistence, plus `Zum Menü hinzufügen` on recipe pages.
- Catalog info pages at `/zutat/:id` and `/geraet/:id` show browser-database knowledge for each ingredient and tool, with search result cards labeled `Zutat` or `Gerät` and per-item `Info` links on ingredient check-in and equipment selection; equipment seed entries include German descriptions and usage notes.
- Menu Service Photos: each menu dish entry holds multiple compressed reference photos with optional German arranging notes taken via camera or chosen from the photo library; photos persist in the dedicated `menuPhotos` IndexedDB store, show a count on entry cards, are cleaned up on removal and cloned on duplication, and appear in a dedicated `Service!` serving and decoration phase in the shared menu role view with per-dish `Serviert` confirmations; QR payload version 3 carries photo counts and scanned devices show a hint when photos are available on the Chef device.
- Recipe Editor supports editable preparation subtasks with processing references and an editable `Processings` database whose action verbs drive subtask derivation; validation and import normalization cover preparation subtasks; steps, variants and preparation tasks support editable tests from common templates.
- Step Tests: steps, variants, preparation tasks and subtasks can carry optional tests for consistency, core temperature, toothpick, visual doneness, volume, stiff peaks or custom checks; cooking mode shows an interactive `Prüfungen` checklist and gates confirmation; preparation and assistant/menu role views show tests; editor validation, import/export and compiler/sub-recipe resolution carry tests; seed recipes include common tests where applicable.
- Catalog Relations: recipe detail pages show `Ähnliche Rezepte` with curated ids and deterministic fallback; ingredient and equipment info pages show linked similar, replacement and replaced-by entries; equipment entries list `Mögliche Verarbeitungen` from the processing database; the Recipe Editor authors all relation fields; seed recipes, ingredients and equipment carry populated relations and the editor database seed merges them into existing browser databases.
- Spec-driven workflow with skill, feature documents, handover files and approval tracking.
- GitHub Actions for CI, GitHub Pages deployment from main, and tagged releases with a zipped PWA build.

## Commands

- `npm install`
- `npm run dev`
- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run preview`
- `npm run recipe-previews`
- `npm run catalog-images`

## Open Points Needing User Input

- Review and approve the dish image on the cooking mode completion screen.
- Review and approve the updated Equipment Mode with replacement-aware alternatives, full flow variants and grill and teppan equipment.
- Review and approve the Catalog Relations feature.
- Review and approve the Local Settings overlay with the app update button and the updated Dietary Filters specification.
- Review and approve the Allergens feature and review ingredient allergen classifications on request.
- Review and approve the Catalog Info Pages feature, including the cookbook-style ingredient and equipment images and compact inline reference icons.
- Review and approve the Step Tests feature, including common templates and seeded checks.
- Provide own food photographs where available; they take precedence over the generated realistic editorial recipe previews.
- Review and approve the Menu feature, including the menu-wide guests, personal compiler variations, conflict warnings and entry settings order.
- Review and approve the Menu Service Photos feature.
- Review and approve the updated Time Management, Assistants and Recipe Editor specifications, including assistant lanes, drag assignment, processings action verbs and preparation subtasks.
- Review and approve the Prep Requirements action-dependent reverse scheduling changes (heat-up and ingredient-state tasks ending at their target step).
- Review and approve the Sanddorn, sill, Balkan, Rentier, basic egg, regional German, North Sea and camping recipe additions, the Tandoori Chicken, Tandoori Paneer, Aloo Paratha, Chana Chaat and Dal Palak additions, and the 39 Spanish tapas recipes with the Tapas-Platte Food Compiler.
- Collect feedback on recipes, categories, presets and compiler options for refinement.
- Review dietary classifications on request (for example animal-rennet cheeses, wine-derived vinegars, Worcestersauce and processed alternatives).

## Next Steps

1. Review and approve the Menu extension: menu-wide guest list with dietary preferences and allergens, guest-referenced customizations with per-person compiler variations, `Anpassungen pro Person` at the top of entry settings, food preference conflict warnings and QR payload version 4.
2. Review and approve the updated Equipment Mode with alternatives, flow variants, plancha, teppan and grill adaptations.
3. Review and approve the Catalog Relations feature, including seeded related recipes, ingredient/tool relations and tool processing tags.
4. Review and approve Local Settings with the manual app update check and the updated Dietary Filters feature; review Allergens and refine classifications on request.
5. Review and approve the Menu feature, Step Tests feature and Menu Service Photos feature.
6. Test assistant and menu QR scanning, delegated timeline assignments and role sessions on real Android and iOS phones.
7. Test camera photo capture and the `Service!` phase on real Android and iOS phones.
8. Refine common test templates and seeded recipe tests based on user feedback.
9. Refine action verbs, processings seed entries, subtask splitting granularity, role naming, lane balancing and handoff heuristics based on user feedback.
10. Refine menu scheduling equipment capacity assumptions and holding-wait presentation based on user feedback.
11. Refine heat-up defaults and seed ingredient requirements based on user feedback.
12. Refine individual recipes, categories, dietary classifications or presets based on user feedback.
13. Use own food photographs as recipe previews where available, replacing the generated editorial previews.
14. Continue using the spec-driven-development skill for new features, changes and session close.

## Resume in a Fresh Session

Read `AGENTS.md` and this file, then open `specs/README.md`. For feature work or session closure, load the `spec-driven-development` skill at `.agents/skills/spec-driven-development/SKILL.md`.
