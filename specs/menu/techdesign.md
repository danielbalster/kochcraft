# Technical Design: Menu

## Architecture / Data

### Types (`src/lib/types.ts`)

- `MenuCourse`: `id`, `title` (German), `custom`, ordered recipe entries.
- `MenuCustomization`: `id`, `person`, optional `omitIngredientIds`, optional `extras` free text and optional `note`.
- `MenuEntry`: `id`, `recipeId`, `portions`, optional `compilerSelection`, optional `includedSubRecipes`, optional `customizations: MenuCustomization[]`.
- `Menu`: `id`, `name`, optional `serveAt` (`HH:MM`), ordered `courses`, `assistantCount`, `taskAssignments: Record<string, string>` keyed by menu task key, optional `taskComments: Record<string, string>` keyed by menu task key, optional `roleComments: Record<string, string>` keyed by role id and optional `roleNames: Record<string, string>` for custom assistant names keyed by role id.
- `MenuTaskKind = 'preparation' | 'step'`, `MenuTaskActivity = 'busy' | 'waiting'`.
- `MenuTask`: stable `key` (`<entryId>:<recipeTaskId>`), `entryId`, `recipeId`, `courseId`, `kind`, `sourceId`, optional `parentTaskId`, global `roleId`, `title`, `instruction`, optional `phaseId`, `durationMinutes`, `startOffsetMinutes` (relative to serving, negative before serving), optional `earliestStartMinutes`, `ingredientIds`, optional `ingredientForms`, optional `processingIds`, `equipmentIds`, optional `equipmentState`, optional `beforeStepId`, optional `backgroundTimer`, optional `alertText`, optional `nextHint`, optional `concurrent`, optional `comment`.
- `MenuHandoff`: `id`, `fromRoleId`, `toRoleId`, `fromTaskKey`, `toTaskKey`, `entryId`, `label`, `deadlineOffsetMinutes`, `ingredientIds`.
- `MenuLaneWait`: `id`, `roleId`, `startMinutes`, `endMinutes`, `reason: 'handoff' | 'process' | 'holding'`, optional `taskKey`, optional `handoffId`, `label`.
- `MenuRole`: `id`, `name`, `kind: 'chef' | 'assistant'`, ordered task keys.
- `MenuPlanEntry`: entry id, `recipeId`, `courseId`, `courseTitle`, portions, compiler selection, included sub-recipes, cloned `customizations`, resolved compiled `recipe` and readiness flag.
- `MenuPlan`: `version`, `menuId`, `menuName`, `serveAt?`, resolved `entries`, `assistantCount`, `roles`, `tasks`, `handoffs`, `startBeforeServeMinutes`, `roleComments`.
- `MenuScenarioEntry`: entry configuration plus optional `customizations`.
- `MenuScenario` and `MenuScenarioPayload`: compact encoded menu scenario with menu id/name, serving time, assistant count, courses, entry configuration and per-entry customizations, plus `taskComments` and `roleComments`, target `roleId` and embedded role assignments.
- `MenuRoleSession`: same shape as `AssistantSession` keyed by menu role and scenario hash (`startedAt?`, `completedTaskKeys`, `deliveredHandoffIds`, step timer, background timers).

### Plan derivation (`src/lib/menus.ts`)

Pure, deterministic helpers:

- `resolveMenuRecipe(source, recipesById, entry)`: resolves the entry's compiled recipe through the existing compiler and sub-recipe helpers using the entry's compiler selection and included sub-recipes.
- `menuScenarioFromMenu(menu)` and `menuFromScenario(scenario)`: convert between saved menus and the QR scenario representation.
- `parseServeTime(serveAt)`, `formatServeOffset(serveAt, offsetMinutes)` and `menuTimeLabel(offsetMinutes, serveAt)`: parse `HH:MM`, compute absolute clock labels around serving with modulo-24-hour wrapping and fall back to `menuOffsetLabel` relative labels when no serve time is set.
- `assignMenuRoles` applies `menu.roleNames` to assistant roles after deriving default role names, before handoffs are derived, so handoff labels, lanes, role cards, role views and payload role names use the custom names. Role ids stay `assist-N`.
- `newMenuCustomizationId()`, `cloneMenuCustomizations()`, `menuCustomizationDetails(customization, recipe)` and `menuCustomizationLabel(customization, recipe)` build per-person customizations and their German labels (`ohne …`, `mit …`, note) using ingredient names from the resolved recipe; empty customizations produce no label.
- `buildMenuPlan(input)`: resolves entries, collects tasks, applies task comments from the menu, derives global roles, applies overrides, schedules backwards and records role comments for existing roles. Per-entry task collection reuses the existing assistant plan builder internals for preparation checklist tasks (heat-up and ingredient requirement tasks), preparation subtask splitting with explicit subtasks and processings, and cooking steps; menu task keys are namespaced with the entry id and carry course/recipe metadata.
- Task comments are keyed by menu task key on the menu and copied onto matching plan tasks; role comments are keyed by role id and filtered to roles present in the plan, including when `applyMenuRolePlan` reapplies payload roles.
  - Global roles: `Chef` plus assistant roles derived from typical lane classification (preparation, stove, oven, side, sauce) across all entries; fallback names `Assistenz N`. Lane balancing distributes tasks by classification, cumulative duration and entry proximity so every task has exactly one role and unused lanes receive meaningful tasks.
  - `taskAssignments` keyed by menu task key overrides automatic role ids for valid roles before scheduling.
- `scheduleMenuTasks(tasks, roles)`: builds dependencies from ingredient/subtask producers to consumers and within-recipe step order; preparation tasks with `beforeStepId` depend on their target step instead of the first step; schedules tasks as late as possible before serving.
  - Dependency and finishing constraints: final tasks aim for serving (`0`); predecessor tasks finish before dependent tasks start; lead-time tasks keep their required advance offset relative to serving and targeted advance tasks such as preheating end when the target step starts. When lane or equipment conflicts force final tasks apart, the last ending work stays at serving and earlier finishing work is shown as holding wait.
  - Lane occupancy: active busy time blocks a lane; passive process waits do not.
  - Equipment occupancy: tasks using the same single-capacity equipment id do not overlap for their equipment-use span (including process waits that hold the appliance such as baking or simmering).
  - Places each task at the latest feasible time before its latest finish and before successors, shifting earlier on conflicts; reports `startBeforeServeMinutes` from the earliest task start or entry lead-time boundary to serving.
- `taskActivity`, `taskSpanMinutes`, `taskActiveMinutes`, `taskWaitMinutes` reused for busy/waiting classification and extended for holding waits between task completion and serving.
- `deriveMenuLaneWaits(plan, roleId)`: process, handoff and holding waits for a lane.
- `deriveMenuHandoffs(plan)`: handoffs when a task depends on an ingredient or task prepared by another role, including across entries.
- `applyMenuRolePlan(plan, payload)`: reapplies embedded payload role assignments and reschedules tasks and handoffs deterministically on participant devices.

### Payload codec (`src/lib/menuPayload.ts`)

- Versioned compact object with short keys and base64url encoding, reusing the strategies of `assistantPayload.ts`: stores ids, courses, entry configuration, assistant count, role task lists and target role once.
- `encodeMenuPayload(payload)` and `decodeMenuPayload(raw)`; payload version 2 encodes per-entry customizations as the sixth tuple element `[id, person, omitIngredientIds, extras, note]`. Decode validates version, shape, required ids, role references, optional customization tuples and optional comment maps and returns a typed result or a German error code. Non-empty task and role comments are encoded compactly in `tc` and `rc` fields.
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
- `src/components/MenuPlanTimeline.tsx` — global multi-lane timeline with negative offsets to serving or absolute clock labels when `serveAt` is set, 1×–4× zoom state inside a horizontal scroll container, drag-and-drop assignment, busy/wait bars, delivery markers and holding waits.
- `src/components/MenuRoleView.tsx` — shared role view with START gate, course/recipe grouped tasks, scaled ingredients, timeline with serving marker, check-offs, timers, alerts and `Geliefert`.
- `src/components/AddToMenuPanel.tsx` — recipe-page action to create or choose a menu and course and add the recipe as a configured entry.
- Reused primitives: `src/lib/assistants.ts` (subtask splitting, activity helpers, classification), `src/lib/foodCompiler.ts`, `src/lib/subRecipes.ts`, `src/lib/qr.ts`, `src/lib/assistantScanner.ts`, `src/lib/audio.ts`, `src/lib/notifications.ts`, `src/lib/useWakeLock.ts`, `CatalogRecipePicker`.

## Screens and Interactions

- Menus page lists saved menus with course/recipe counts, serving time and derived start-before-serving; actions create, rename, duplicate and delete.
- Menu page edits name and serving time, manages ordered courses with standard suggestions and custom names, adds recipes through the catalog picker with active dietary filters, configures entries, and shows the global plan.
- Without assistants the page shows a single Chef lane; with assistants it shows Chef and assistant lanes, an assistant count stepper, role assignment by drag-and-drop or selector, and reset.
- The menu page role section offers a name field for assistant roles and a comment field per role; each task row in the timeline task list offers a comment field bound to the menu task comments. The team setup page role cards offer the same assistant name and role comment editing.
- The per-entry settings in the menu page include a customization editor: person name, free-text special ingredients, note and an omit-ingredient checkbox grid built from the entry's resolved recipe ingredients. Customization cards preview the resulting `Teller-Label`.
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

- Targeted tests in `tests/menu.test.ts` cover solo Chef lane coverage, team role filling and overrides, backward serving alignment, lane and shared equipment conflict avoidance, lane waits, payload round-trip with entry configuration, task and role comment preservation through the payload and rebuilt plan, per-person customization labels and payload round-trip, serve-time clock helpers including midnight wrap, custom assistant names through plan and payload, payload rejection and applying payload role assignments.
