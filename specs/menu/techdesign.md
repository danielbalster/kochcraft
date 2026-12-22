# Technical Design: Menu

## Architecture / Data

### Types (`src/lib/types.ts`)

- `MenuCourse`: `id`, `title` (German), `custom`, ordered recipe entries.
- `MenuGuest`: `id`, `name`, optional `dietFlags: DietFlagKey[]` (`vegan`, `vegetarian`, `halal`, `kosher`) and optional `allergenIds: string[]` from the allergen database.
- `MenuCustomization`: `id`, `guestId` referencing a menu guest, optional `compilerSelection: Record<string, string[]>` for a personal variation, optional `omitIngredientIds`, optional `extras` free text and optional `note`. Legacy `person` strings are normalized into guests on load.
- `MenuEntry`: `id`, `recipeId`, `portions`, optional `compilerSelection`, optional `includedSubRecipes`, optional `customizations: MenuCustomization[]`, optional `photos`.
- `Menu`: `id`, `name`, optional `serveAt` (`HH:MM`), optional `guests: MenuGuest[]`, ordered `courses`, `assistantCount`, `taskAssignments: Record<string, string>` keyed by menu task key, optional `taskComments: Record<string, string>` keyed by menu task key, optional `roleComments: Record<string, string>` keyed by role id and optional `roleNames: Record<string, string>` for custom assistant names keyed by role id.
- `MenuTaskKind = 'preparation' | 'step'`. Menu tasks carry the shared optional `activity?: TaskActivity` (`busy` | `waiting`); `menuTaskActivity()` returns intrinsic busy/waiting, while `menuTaskScheduleActivity()`, `menuTaskWaitActivity()` and `LaneWaitActivity` derive free `waiting` versus `blocked` from overlapping active lane work.
- `MenuTask`: stable `key` (`<entryId>:<recipeTaskId>`), `entryId`, `recipeId`, `courseId`, `kind`, `sourceId`, optional `parentTaskKey`, optional `substeps`, global `roleId`, `title`, `instruction`, optional `phaseId`, `durationMinutes`, `startOffsetMinutes` (relative to serving, negative before serving), optional `earliestStartMinutes`, `ingredientIds`, optional `ingredientForms`, optional `processingIds`, `equipmentIds`, optional `equipmentState`, optional `beforeStepId`, optional `backgroundTimer`, optional `alertText`, optional `nextHint`, optional `concurrent`, optional `comment`.
- `MenuHandoff`: `id`, `fromRoleId`, `toRoleId`, `fromTaskKey`, `toTaskKey`, `entryId`, `label`, `deadlineOffsetMinutes`, `ingredientIds`.
- `MenuLaneWait`: `id`, `roleId`, `startMinutes`, `endMinutes`, `reason: 'handoff' | 'process' | 'holding'`, `activity: 'waiting' | 'blocked'`, optional `taskKey`, optional `handoffId`, `label`.
- `MenuRole`: `id`, `name`, `kind: 'chef' | 'assistant'`, ordered task keys.
- `MenuPlanEntry`: entry id, `recipeId`, `courseId`, `courseTitle`, portions, compiler selection, included sub-recipes, cloned `customizations`, resolved compiled `recipe` and readiness flag.
- `MenuPlan`: `version`, `menuId`, `menuName`, `serveAt?`, resolved `entries`, `assistantCount`, `roles`, `tasks`, `handoffs`, `startBeforeServeMinutes`, `roleComments`.
- `MenuScenarioEntry`: entry configuration plus optional `customizations`.
- `MenuScenario` and `MenuScenarioPayload`: compact encoded menu scenario with menu id/name, serving time, guest list, assistant count, courses, entry configuration and per-entry customizations with guest references and personal compiler selections, plus `taskComments` and `roleComments`, target `roleId` and embedded role assignments.
- `MenuRoleSession`: same shape as `AssistantSession` keyed by menu role and scenario hash (`startedAt?`, `completedTaskKeys`, `deliveredHandoffIds`, step timer, background timers).

### Plan derivation (`src/lib/menus.ts`)

Pure, deterministic helpers:

- `resolveMenuRecipe(source, recipesById, entry)`: resolves the entry's compiled recipe through the existing compiler and sub-recipe helpers using the entry's compiler selection and included sub-recipes.
- `menuScenarioFromMenu(menu)` and `menuFromScenario(scenario)`: convert between saved menus and the QR scenario representation.
- `parseServeTime(serveAt)`, `formatServeOffset(serveAt, offsetMinutes)` and `menuTimeLabel(offsetMinutes, serveAt)`: parse `HH:MM`, compute absolute clock labels around serving with modulo-24-hour wrapping and fall back to `menuOffsetLabel` relative labels when no serve time is set.
- `assignMenuRoles` applies `menu.roleNames` to assistant roles after deriving default role names, before handoffs are derived, so handoff labels, lanes, role cards, role views and payload role names use the custom names. Role ids stay `assist-N`.
- `newMenuGuestId()`, `cloneMenuGuests()`, `normalizeMenuGuests(menu)` and `menuGuestName(guests, guestId)` manage the menu-wide guest list; normalization creates guests for legacy free-text `person` names and links customizations by `guestId`.
- `newMenuCustomizationId()`, `cloneMenuCustomizations()` clone per-entry customizations including personal compiler selections and omit lists.
- `resolveMenuCustomizationRecipe(source, recipesById, entry, customization)` resolves a guest's dish by compiling the source with the guest's own `compilerSelection` when set (falling back to the entry selection), then applying the entry's included sub-recipes. `menuCustomizationVariationDetails(customization, source)` summarizes selected slot option names in German.
- `menuCustomizationDetails(customization, recipe, source?)` and `menuCustomizationLabel(customization, recipe, guests, source?)` build per-person details and labels (variation option names, `ohne …`, `mit …`, note) using the guest's resolved recipe; empty customizations produce no label.
- `menuGuestWarnings(guest, dishRecipe, omittedIds, allergenIds, allergens)` returns German food preference warnings: allergen conflicts from `recipeAllergenIds` after excluding omitted ingredients, and dietary conflicts from `recipeDietFlags` combined flags for each guest preference (`Achtung: enthält Gluten`, `Achtung: nicht vegetarisch` and similar). `menuGuestConflictsForEntry(menu, entry, source, recipesById, allergens)` runs the check for every guest, using the guest's custom variation or the entry recipe when uncustomized.
- `buildMenuPlan(input)`: resolves entries, collects tasks, applies task comments from the menu, derives global roles, applies overrides, schedules backwards and records role comments for existing roles. Per-entry task collection reuses the existing assistant plan builder internals for preparation checklist tasks (heat-up and ingredient requirement tasks), grouped preparation and multi-action cooking work steps with nested Unterschritte from explicit subtasks, processings or derived step clauses, and cooking steps; menu task keys are namespaced with the entry id, carry course/recipe metadata and nested substeps, and inherit disambiguated titles for same-named preparation and step tasks.
- Task comments are keyed by menu task key on the menu and copied onto matching plan tasks; role comments are keyed by role id and filtered to roles present in the plan, including when `applyMenuRolePlan` reapplies payload roles.
  - Global roles: `Chef` plus assistant roles derived from typical lane classification (preparation, stove, oven, side, sauce) across all entries; fallback names `Assistenz N`. Lane balancing distributes tasks by classification, cumulative duration and entry proximity so every task has exactly one role and unused lanes receive meaningful tasks.
  - `taskAssignments` keyed by menu task key overrides automatic role ids for valid roles before scheduling.
- `scheduleMenuTasks(tasks, roles)`: builds dependencies from ingredient/subtask producers to consumers, within-recipe step order and equipment readiness (every other task using an equipment id depends on its heat-up task); preparation tasks with `beforeStepId` depend on their target step instead of the first step; schedules tasks as late as possible before serving.
  - Dependency and finishing constraints: final tasks aim for serving (`0`); predecessor tasks finish before dependent tasks start; lead-time tasks keep their required advance offset relative to serving and targeted advance tasks such as preheating end when the target step starts. When lane or equipment conflicts force final tasks apart, the last ending work stays at serving and earlier finishing work is shown as holding wait.
  - Lane occupancy: active busy time blocks a lane; passive process waits and heating with zero active minutes do not.
  - Equipment occupancy: tasks using the same single-capacity equipment id do not overlap for their full equipment-use span, including heating, baking, simmering and other process waits that hold the appliance.
  - Places each task at the latest feasible time before its latest finish and before successors, shifting earlier on conflicts; reports `startBeforeServeMinutes` from the earliest task start or entry lead-time boundary to serving.
- `taskActivity`, `taskSpanMinutes`, `taskActiveMinutes`, `taskWaitMinutes`, `taskScheduleActivity` and `taskWaitActivity` reused for busy/waiting classification, free versus blocked waiting and holding waits between task completion and serving.
- `deriveMenuLaneWaits(plan, roleId)`: process, handoff and holding waits for a lane with derived `activity` (free when overlapping active lane work exists, otherwise blocked).
- `deriveMenuHandoffs(plan)`: handoffs when a task depends on an ingredient or grouped work step prepared by another role, including across entries.
- `applyMenuRolePlan(plan, payload)`: reapplies embedded payload role assignments and reschedules tasks and handoffs deterministically on participant devices.

### Payload codec (`src/lib/menuPayload.ts`)

- Versioned compact object with short keys and base64url encoding, reusing the strategies of `assistantPayload.ts`: stores ids, guests, courses, entry configuration, assistant count, role task lists and target role once.
- `encodeMenuPayload(payload)` and `decodeMenuPayload(raw)`; payload version 4 encodes the guest list as tuples `[id, name, dietFlags, allergenIds]` and per-entry customizations as `[id, guestId, compilerSelection, omitIngredientIds, extras, note]`. Decode supports versions 2, 3 and 4; versions 2 and 3 migrate legacy free-text `person` values into generated guests and default personal compiler selections to empty. Decode validates version, shape, required ids, guest references, role references, customization tuples, personal compiler selections and optional comment maps and returns a typed result or a German error code. Non-empty task and role comments are encoded compactly in `tc` and `rc` fields.
- Recipe content, explicit subtasks and processings are resolved by id on the receiving device, then the plan is rebuilt with customizations, comments and payload role assignments through `applyMenuRolePlan`.

### Persistence (`src/lib/db.ts`)

- Bump the `kochcraft` database version; add `menus` and `menuRoleSessions` object stores.
- Helpers `listMenus`, `getMenu`, `putMenu`, `deleteMenu` and `getMenuRoleSession`, `putMenuRoleSession`, `deleteMenuRoleSession` mirror existing store patterns with in-memory fallback.
- Role session key: `<menuRoleId>:<scenarioHash>` derived from the encoded payload so roles and scenarios stay separate on a device.
- `useMenus` loads and manages saved menus; `useMenuRoleSession` mirrors `useAssistantSession`.

### Routing and shell (`src/App.tsx`)

- `/menue` renders `MenusPage`.
- `/menue/:id` renders `MenuPage` (menu editor, global plan and entry points).
- `/menue/:id/assistenz` renders `MenuAssistantsPage`.
- `/menue/assistenz` renders `MenuJoinPage`, reading the `d` payload parameter and showing either join screen or role view.
- `AppShell` navigation and the home screen link to `/menue`; recipe detail adds `Zum Menü hinzufügen`.

## Helpers and Components

- `src/lib/menus.ts` — entry resolution, task collection, global role derivation, backward scheduling, waiting/wait visualization helpers, handoffs and role plan application.
- `src/lib/menuPayload.ts` — menu scenario encode/decode and validation.
- `src/lib/useMenus.ts` — saved menu list and mutations.
- `src/lib/useMenuRoleSession.ts` — local role session load/update/reset.
- `src/pages/MenusPage.tsx` — menu list with create, rename, duplicate, delete and summary cards.
- `src/pages/MenuPage.tsx` — menu name, serving time, course and entry editor, catalog picker, inline per-entry configuration for portions, compiler selection and included sub-recipes, assistant count stepper, global timeline, task assignment list, solo and team start actions.
- `src/pages/MenuAssistantsPage.tsx` — per-role preview, QR cards with large display, open role on same device.
- `src/pages/MenuJoinPage.tsx` — join screen with existing `AssistantQrScanner`, manual fallback, German payload errors and role view.
- `src/components/MenuPlanTimeline.tsx` — global multi-lane timeline with negative offsets to serving or absolute clock labels when `serveAt` is set, fixed and collapsible lane label column, horizontally scrolled axis and lane tracks, drag-and-drop assignment, busy, free-wait and blocked-wait bars, delivery markers, holding waits and the three-state legend.
- `src/lib/useTimelineViewport.ts` — shared timeline viewport state: 1×–16× zoom with anchor preservation, ResizeObserver viewport width measurement, non-passive wheel and pointer pinch zoom, pointer-drag panning that ignores draggable and interactive targets, and panning state for the scroll container; it also persists the collapsible lane label state and defaults it collapsed on narrow screens.
- `src/lib/timelineTicks.ts` — dynamic axis ruler ticks derived from total minutes and pixels per minute, choosing labeled major intervals and unlabeled minor subdivisions from hours down to minutes with start or end anchoring.
- `src/components/MenuRoleView.tsx` — shared role view with START gate, course/recipe grouped tasks, scaled ingredients, timeline with serving marker, check-offs, timers, alerts and `Geliefert`.
- `src/components/AddToMenuPanel.tsx` — recipe-page action to create or choose a menu and course and add the recipe as a configured entry.
- Reused primitives: `src/lib/assistants.ts` (subtask splitting, activity helpers, classification), `src/lib/foodCompiler.ts`, `src/lib/subRecipes.ts`, `src/lib/qr.ts`, `src/lib/assistantScanner.ts`, `src/lib/audio.ts`, `src/lib/notifications.ts`, `src/lib/useWakeLock.ts`, `CatalogRecipePicker`.

## Screens and Interactions

- Menus page lists saved menus with course/recipe counts, serving time and derived start-before-serving; actions create, rename, duplicate and delete.
- Menu page edits name and serving time, manages ordered courses with standard suggestions and custom names, adds recipes through the catalog picker with active dietary filters, configures entries, and shows the global plan.
- Without assistants the page shows a single Chef lane; with assistants it shows Chef and assistant lanes, an assistant count stepper, role assignment by drag-and-drop or selector, and reset.
- The menu page role section offers a name field for assistant roles and a comment field per role; each task row in the timeline task list offers a comment field bound to the menu task comments. The team setup page role cards offer the same assistant name and role comment editing.
- The menu page top section `Gäste & Essgewohnheiten` manages the guest list with name, dietary flag checkboxes (`vegan`, `vegetarian`, `halal`, `kosher`) and allergen checkboxes loaded from the editor database through `useEditorDatabase`, and shows a per-guest conflict summary across the menu entries.
- The per-entry settings render `Anpassungen pro Person` first, followed by the `Food Compiler` standard variation, `Basisrezepte` and `Referenzfotos fürs Anrichten`. Each customization selects a guest from the menu guest list, offers per-slot compiler variation controls when the source is a compiler recipe (prefilled with the entry selection), free-text special ingredients, note and an omit-ingredient checkbox grid built from the guest's resolved recipe ingredients. Customization cards preview the resulting `Teller-Label` and show German preference conflict warnings.
- Entry cards, role cards and the shared role view show guest dish labels with variation details and warning badges; the plate-label overview adds variation details and warnings per guest.
- Dish labels appear on entry cards, in timeline tooltips and task list rows, on assistant role cards, in the shared role view recipe groups and in a dedicated plate-label overview on the menu page. The overview uses a `print-area` class with print media styles so `Teller-Labels drucken` prints only the label cards.
- The shared role view shows the role comment as a prominent hint below the header and each task comment inside its task card; task comments also appear in timeline task tooltips.
- With a serving time set, the timeline axis, tooltips, task list, delivery/waiting labels, role cards, role timeline, task pills and `Geliefert` deadlines show absolute clock times via `menuTimeLabel`. Without a serving time the plan shows relative offsets and the role view shows relative times from the device's local start.
- Save and every plan-affecting change persist the menu in IndexedDB; timeline and task list recompute immediately.
- The team setup page shows role previews and one QR card per role with fullscreen display and per-role action to open the role locally.
- Join page explains the QR handoff in German, opens the camera scanner, keeps manual link/payload input and phone-camera fallback, and shows German errors for invalid payloads or missing recipes.
- Menu role view previews the role's tasks and timeline before START, then shows active tasks grouped by course and recipe with check-offs, scaled ingredients, equipment, timers and delivery markers; `Geliefert` acknowledges handoffs locally.
- Recipe detail offers `Zum Menü hinzufügen` with a choice of existing menu plus course or a new menu.
- All visible text is German; screens are mobile-first and styled in `src/styles/global.css` with existing CSS custom properties for both themes.

## Persistence

- Menus persist in `menus`; menu role sessions persist in `menuRoleSessions` with in-memory fallback.
- Timers keep absolute end timestamps so reloads and screen sleep preserve remaining time.
- Menu entry configuration is stored on the entry and never overwrites recipe state.

## Verification

- Targeted tests in `tests/menu.test.ts` cover solo Chef lane coverage, team role filling and overrides, backward serving alignment, lane and shared equipment conflict avoidance, lane waits, payload round-trip with entry configuration, task and role comment preservation through the payload and rebuilt plan, per-person customization labels with guest references and personal compiler variations, guest preference conflict warnings, legacy person-name migration and payload v2/v3 decode, payload round-trip, serve-time clock helpers including midnight wrap, custom assistant names through plan and payload, payload rejection and applying payload role assignments.
