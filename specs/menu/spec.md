# Spec: Menu

## Purpose

Menus let users compose a multi-course meal from several recipes arranged by course such as salad, main course and dessert, and plan the whole meal on one global timeline backwards from the serving time. The same menu can be cooked alone on a single Chef lane or as a team with assistant roles handed to phones via QR code, consistent with the Assistants feature.

## Goals

- Compose and manage multiple named menus from any catalog recipe, organized into standard and custom courses.
- Configure each menu recipe individually with portions, compiler selection and included sub-recipes without changing the recipe's own saved state.
- Derive one global timeline across all menu recipes backwards from the serving time, covering advance lead time, dependencies, participant lanes and shared equipment.
- Let a solo cook see one Chef lane with a complete task list, check-offs, timers and links into the recipe flows.
- Let a team split the menu work across Chef and assistant roles, refine assignments in the global time plan and hand each role a QR link with the full menu scenario.
- Keep the feature offline-capable, German, mobile-first and consistent across both themes.

## Scope

In scope: menu list and editor routes at `/menue`, multiple named menus persisted in IndexedDB, standard and custom courses with ordering, catalog recipe picker with dietary filtering, per-entry portions, compiler selection and sub-recipe configuration, a menu-wide guest list with per-person dietary preferences and allergens, per-person compiler variations and dish customizations, menu serving time, global backward scheduler across all entries including lead time, lane and equipment constraints, task check-offs and timers, solo Chef execution, team mode with assistant count, automatic balanced global role assignment, drag-and-drop and role-select overrides, reset, global timeline with busy and waiting visualization, per-role QR cards, menu QR payload codec, join route with scanner and manual fallback, shared menu role view with local START, timers, `Geliefert` handoffs and session persistence, navigation entry points and a recipe-page action to add a recipe to a menu.

Out of scope: automatic menu suggestions or menu generation, aggregated shopping list or combined ingredient check-in across recipes, calendar integration, real-time inter-device sync or websockets, backend services or accounts, cross-device notifications or presence, push messages between phones, voice control, automatic appliance control, and collaborative editing of the same saved menu across devices.

## Functional Requirements

### Menu management

- `/menue` lists all saved menus with name, course count, recipe count, planned serving time and derived start-before-serving duration.
- The user can create, rename, duplicate and delete menus; deleting a menu asks for German confirmation.
- Menus are persisted locally in IndexedDB and survive reloads.
- Each menu stores its name, optional serving clock time, ordered courses with recipe entries, assistant count and task-role assignments.
- Every menu is independent of the recipe flow state stored per recipe id.

### Courses and recipes

- A menu consists of ordered courses. Standard courses `Vorspeise`, `Salat`, `Suppe`, `Hauptgang`, `Beilage` and `Dessert` are offered as suggestions, and users can add custom named courses.
- Courses can be added, renamed, reordered, removed when empty and removed with their entries after confirmation otherwise.
- Recipes are added to a course through the catalog recipe picker with search and the active dietary filters; compiler recipes and base recipes are selectable like normal recipes.
- A recipe entry can be moved between courses, reordered within a course and removed. The same recipe can appear in multiple courses or multiple times with independent configuration.
- Each menu recipe entry stores its own portions and, where applicable, its compiler selection and included sub-recipe choices, mirroring the settings of the recipe flow.
- The scheduler and previews use each entry's compiled recipe; changes to an entry configuration update the menu plan and reset derived entry assignments only where tasks no longer exist.
- Opening a recipe from a menu entry leads to the recipe page and its existing flow; the menu entry configuration stays in the menu and does not overwrite the recipe's saved state.

### Guests and food preferences

- Every menu has one menu-wide guest list (`Gäste`) with a name per guest. Guests are not user accounts and are independent of the assistant roles.
- Each guest can carry optional food preferences: any combination of the existing dietary flags (`vegan`, `vegetarian`, `halal`, `kosher`) and any combination of allergens from the existing allergen database.
- The guest list is edited in a `Gäste & Essgewohnheiten` section at the top of the menu editor; guests can be added, renamed and removed. Removing a guest removes that guest's customizations across all menu entries after German confirmation when the guest is customized anywhere.
- Each guest row shows the guest's preferences and a per-guest conflict summary of menu dishes that conflict with the guest's allergens or dietary preferences.
- Guests are saved with the menu, survive reloads, are cloned when a menu is duplicated and are embedded in the QR payload so participant devices show the same guests, labels and warnings.
- Menus and QR payloads created with free-text person names migrate on load: each distinct person name becomes a guest with that name, and customizations are linked to the matching guest.

### Per-person recipe customizations

- Each menu recipe entry can store a customization for a guest from the menu guest list. A guest has at most one customization per entry; the same guest can be customized independently in different entries.
- Each customization has an optional own compiler variation (per-slot selections for compiler recipes), optional ingredients of the guest's resolved recipe to leave out (for example `Zwiebeln`), optional free-text special ingredients (for example `Thunfisch` or `Salami`), and an optional note.
- A compiler entry keeps its entry-level compiler selection as the standard variation for the table, which drives the compiled recipe, tasks, timing and equipment of the plan. Without an own variation a guest uses that standard variation; with an own variation the guest gets their own compiled recipe (for example different pasta and sauce choices) for their dish.
- The entry settings show `Anpassungen pro Person` as the first section, above the `Food Compiler` standard variation, `Basisrezepte` and the reference photos.
- Adding a person in an entry picks an existing guest from the menu guest list that is not yet customized for that entry; when the guest list is empty the editor points to the guest section.
- Omission checkboxes and label details are derived from the guest's resolved compiled recipe, including included sub-recipes and the guest's own variation; customizations apply only to that guest's dish and do not change ingredients, tasks or timing for the rest of the menu.
- When a customization has content, the dish for that guest is labelled with a `Teller-Label` built from the guest name and the German summary: personal variation option names, `ohne <Zutaten>`, `mit <besonderen Zutaten>` and/or the note (for example `Anna: Fusilli · Tomatensauce · ohne Zwiebeln · mit Thunfisch`).
- Dish labels appear on the menu entry card, in timeline task tooltips and the task list, on role cards, in the shared role view for the affected recipe, and in a dedicated plate-label overview on the menu page.
- The plate-label overview lists every customization clearly by course, recipe, guest, variation, details and warnings and offers a print action that prints only the labels.
- Customizations are saved with the menu, survive reloads, are cloned when a menu is duplicated and are embedded in the QR payload so participant devices show the same dish labels.

### Food preference conflict checks

- Every guest with food preferences is checked against every menu recipe entry, whether or not the guest has a customization on that entry: the check uses the guest's own resolved dish when customized, otherwise the entry's standard resolved recipe, and ignores ingredients the guest leaves out.
- Allergen conflicts are derived from the ingredient allergen tags of the resolved dish and the guest's selected allergens (for example `Achtung: enthält Gluten`); dietary conflicts are derived from the combined dietary flags of the resolved dish and the guest's dietary preferences (for example `Achtung: nicht vegetarisch`).
- Conflicts are shown as German warnings on the customization card, on the menu entry card for affected guests, in the guest section's conflict summary, in the plate-label overview, on role cards and in the shared role view for the affected recipe.
- Preferences and conflict warnings are informational and never block saving, scheduling or serving a dish.

### Global scheduler

- The menu has one serving anchor; the global schedule is expressed relative to serving (`0 min`), with tasks placed as late as possible before it.
- Every menu entry contributes its merged preparation checklist including generated heat-up and ingredient requirement tasks, grouped preparation work steps with Unterschritte derived from explicit recipe subtasks or editable `Processings`, and grouped multi-action cooking steps with derived Unterschritte where combined salt and pepper seasoning is normalized to `Würzen`; preparation and step tasks sharing a title inherit the `(Vorbereitung)` and `(Rezeptschritt)` disambiguation suffixes.
- Tasks are placed backwards from the serving anchor so the final active work of each recipe completes at serving time; advance lead-time work and targeted advance tasks such as preheating are placed earlier so targeted tasks end when their dependent step starts.
- The schedule respects within-recipe step order, ingredient and work step dependencies, explicit preparation-to-preparation and step-to-step dependencies, phase timing and concurrency, and participant lane availability: active busy work blocks a lane, passive process waits and heating do not.
- Shared equipment constraints are respected: tasks occupying the same appliance or equipment resource do not overlap while that resource is in single capacity, covering the full task span including heating and passive process time.
- Every task using an appliance depends on that appliance's heat-up task finishing before it starts; explicit preheat tasks without a target step target the first step using their equipment.
- The plan reports the overall start-before-serving duration as the earliest task start to serving, including lead time.
- Activities distinguish busy work, free waiting (heating, resting and passive processes where the participant can do other work) and blocked waiting (nothing else ready, handoff gaps and holding until serving); bars, lane waits, pills, tooltips and the legend label Arbeit, Warten (frei) and Warten (blockiert) like in the recipe time plan.
- The global timeline can be zoomed from 1× to 16× with its zoom buttons, the mouse wheel or a pinch gesture inside the timeline control, keeping the time under the pointer or pinch center in place. The zoom controls sit at the right end of the legend and match its height.
- The timeline axis draws a minute ruler whose labeled major ticks and unlabeled minor ticks resolve dynamically with the zoom scale, from hours down to single minutes, with hour and minute labels adapted to the current interval. With a serving time set, labeled ticks stay anchored to the serving time.
- The timeline can be panned horizontally by dragging or pointing on its background; dragging task bars and work step groups keeps assigning roles and never starts a pan. The lane label column on the left stays fixed while only the timeline axis and tracks move and zoom.
- The lane description column on the left can be collapsed into a narrow rail showing only the colored lane dots, freeing timeline width on phones; a header toggle expands and collapses it, and the choice is remembered. It defaults to collapsed on narrow phone layouts.
- The timeline axis shows negative offsets relative to serving when no serving clock time is set.
- When a serving clock time is configured, the timeline axis, task tooltips, task list, delivery deadlines, role cards and role view show absolute clock times derived from the serving time, including wrapping past midnight, so every participant knows exactly when to start, deliver and finish.
- The plan summary shows the absolute start time before serving when a serving clock time is configured.
- Without assistants, the menu shows one Chef lane covering all courses and recipes.
- With one or more assistants, the menu shows Chef and assistant lanes across all entries; automatic global role assignment is deterministic, names roles from typical lanes and balances workload across the whole menu, filling unused lanes with meaningful tasks.
- Tasks and work step groups can be dragged between lanes or reassigned through a role selector in the menu task list; groups with Unterschritten collapse and expand in the Gantt timeline, render as neutral frames with substeps in their own busy or waiting style, and move only as a whole; assignments persist on the menu and drive the menu role plan and QR payload; a reset action restores automatic assignment.
- Handoffs are derived when a task in one role depends on a task or ingredient prepared by another role, including across menu entries.

### Solo execution

- The menu offers a start action that opens the shared role view as `Chef` on the same device.
- The Chef role view lists all menu tasks grouped by course and recipe with title, instruction, tests carried from the source step or task, scaled ingredients for the entry's portions, required equipment and duration.
- The role view shows the global timeline with the planned serving marker and upcoming deadlines; timelines and deadlines are relative to the device's local START time.
- Team role QR cards show the QR code first with role information and task list below.
- Tasks can be checked off; timed steps and background timers run with absolute end timestamps, one-minute extension, visual expired state, acoustic and vibration alerts, system notification when permitted and wake lock while active.
- The solo session persists in IndexedDB and resumes on reload with the same start time, check-offs and timers.
- Menu entries link into the individual recipe flows for details, ingredient check-in, equipment, preparation and cooking mode.

### Team mode and QR handoff

- A stepper in the menu plan sets the assistant count from zero to the maximum; the count and assignments persist on the menu.
- Assistants can be renamed with real names per menu in the menu editor and in the team QR setup; custom names are saved with the menu, shown in lanes, role selectors, handoff labels, role cards and role views, carried in the QR payload and dropped together with comments when the assistant count shrinks. Chef keeps the name `Chef`.
- With assistants, the menu setup at `/menue/:id/assistenz` shows one preview per role with ordered tasks, durations, courses and ingredients.
- The setup provides one QR code per role, including Chef, rendered large enough to scan or photograph.
- Each QR link points to `#/menue/assistenz?d=<payload>` and embeds a versioned compact menu scenario: menu name, courses, recipe entries with portions, compiler selection, included sub-recipes, guests with preferences, per-person customizations and compiler variations, assistant count, role id and role task assignments. Recipe content, explicit subtasks and processings stay referenced by id and are rebuilt on the receiving device together with tasks, schedule and handoffs.
- Opening a QR link validates the payload and shows a German error message when the link is invalid, incomplete or references a missing recipe.
- The join route without payload shows a German join screen with the in-app camera scanner and manual payload/link fallback, matching the Assistants join behavior.
- Each participant sees the shared menu role view with the role's tasks across the menu, local START, relative timeline, serving marker, check-offs, timers, alerts, wake lock and local session resume.
- Dependent tasks show `Geliefert` with the delivering role and planned time, and delivering lanes show matching delivery markers; confirmations are local to each device.

### Navigation and entry points

- App navigation and the home screen link to the menu list at `/menue`.
- Recipe pages offer an action to add the recipe to an existing menu in a chosen course or to a new menu.
- The menu detail links to the team setup and to the solo Chef view.

### Custom comments

- Every menu task (cooking step and preparation work step) can carry a custom German comment, editable in the global timeline task list; Unterschritte inside a group are instructions without their own comment or role.
- Every role, including Chef and assistant roles, can carry a custom role comment, editable in the menu editor and in the team QR setup.
- Comments are stored on the saved menu, survive reloads and stay attached to their task key or role id when the plan is recomputed.
- Task comments appear in the menu timeline task list, in task tooltips and in the shared role view on the task card.
- Role comments appear in the menu editor, on role cards and prominently in the shared role view for that role.
- Comments are embedded in the menu QR payload and rebuilt on participant devices, so every role sees the same notes as the master.
- When the assistant count shrinks, comments of removed roles are dropped together with stale assignments.

### Persistence and constraints

- Menus persist in the `menus` IndexedDB store and menu role sessions in the `menuRoleSessions` store with in-memory fallback following the existing database pattern.
- All user-facing labels, instructions and errors are German; screens are mobile-first and usable in bright and dark themes.
- The feature works offline after the app has loaded and needs no backend or inter-device sync.

- The global scheduler honors production rates for preparation tasks and cooking steps: rated producer and consumer tasks with matching item counts overlap from first-item readiness with first-item handoff deadlines, and unmatched pairs keep a hard dependency.

## Success Criteria

- A user creates a named menu with salad, main course and dessert, configures each recipe's portions and compilers, and reloads the page with the menu intact.
- The global timeline places all recipes backwards from the serving time, shows lead time and constraints, and updates when serving time, entry configuration or assignments change.
- Without assistants, the Chef lane covers every task of every course and can be started on the same device with checks, timers and resume.
- With assistants, each role lane shows balanced tasks across the whole menu; moving a task to another lane updates the schedule, deadlines, handoffs and QR payload.
- The global timeline zooms and scrolls horizontally; with a serving time like `20:00`, the timeline, plan, delivery deadlines, role cards and role view show absolute clock times such as `19:30` instead of relative offsets.
- Renamed assistants appear with their custom names across lanes, handoffs, role cards, role views and participant devices.
- Each role opens on a phone by scanning its QR code, shows the same menu scenario, and works through its tasks locally with timeline, timers and `Geliefert` confirmations.
- Task comments and role comments are saved with the menu, visible in the timeline and role views, and carried by the QR payload to participant devices.
- Guests are managed once per menu with dietary preferences and allergens; a guest can choose their own compiler variation per compiler recipe and add omitted ingredients, special ingredients and a note, with `Anpassungen pro Person` shown first in the entry settings.
- The resulting dish is labelled everywhere with guest name and variation details, listed in a printable plate-label overview, and conflicting dishes for a guest's preferences or allergens are flagged with German warnings across editor, overview, role cards and role view.
- All screens remain readable on narrow mobile screens in both themes and all texts are German.
