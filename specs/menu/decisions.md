# Decisions: Menu

## D-001: Multiple named menus with standard and custom courses

Status: Accepted

Decision: Menus are first-class saved records in IndexedDB. Users keep multiple named menus and compose each from ordered courses. Standard course names (`Vorspeise`, `Salat`, `Suppe`, `Hauptgang`, `Beilage`, `Dessert`) are suggestions; custom named courses are allowed and all courses can be reordered.

Consequences: Menus can be prepared, duplicated and reused for recurring occasions. The course model stays flexible without forcing a fixed set. Deleting non-empty courses needs confirmation to avoid losing entries.

## D-002: Any catalog recipe with per-entry configuration

Status: Accepted

Decision: Any catalog recipe can be added to a menu, including compiler recipes and base recipes. Each menu entry stores its own portions, compiler selection and included sub-recipe choices, independent of the recipe flow state.

Consequences: The same recipe can serve different courses or variants within one menu or across menus. The scheduler resolves every entry through the existing compiler and sub-recipe helpers. Menu editing never overwrites the recipe's own saved flow state.

## D-003: Backward scheduling from one serving anchor

Status: Accepted

Decision: A menu has a single serving anchor and all entries are scheduled backwards from it, so final active work completes at serving time and advance lead-time tasks are placed earlier. The timeline uses offsets relative to serving and optionally displays wall-clock times when a serving clock time is configured.

Consequences: The plan answers when to start before serving across the whole menu. Backward placement keeps hot finishing work close to serving, while holding waits until serving are visible as waiting periods. The scheduler must respect dependencies, lanes and shared equipment capacities when moving tasks backwards.

## D-004: Global scheduler with lanes and shared equipment

Status: Accepted

Decision: A pure menu scheduler merges task collections from all entries into one global plan. It schedules tasks as late as possible before serving while respecting within-recipe order, ingredient and subtask dependencies, phase timing, participant lane availability (active work blocks a lane, passive waits do not) and single-capacity shared equipment occupancy.

Consequences: Reassigning a task, changing serving time or editing an entry recomputes the global schedule, handoffs and deadlines deterministically. Two recipes cannot use the same single-capacity appliance at the same time.

## D-005: Solo mode is the Chef-only lane

Status: Accepted

Decision: A menu without assistants is a global plan with one Chef lane. Starting the menu opens the shared menu role view as Chef on the same device, with tasks grouped by course and recipe, check-offs, timers and links into individual recipe flows.

Consequences: Solo and team modes share one plan, scheduler and role view surface. No separate cooking workflow is needed for menus.

## D-006: Team mode reuses assistant roles, timeline and QR handoff

Status: Accepted

Decision: With assistants, automatic global role assignment derives Chef and assistant lanes across all menu entries, balancing workload menu-wide. Users can override assignments by drag-and-drop or role selector in the global timeline, and reset to automatic assignment. QR cards, join screen, scanner and the shared role view follow the Assistants feature, with a menu-specific payload and route `#/menue/assistenz?d=<payload>`.

Consequences: The team workflow stays familiar and reuses existing derivation, subtask, payload, QR and scanner primitives. Roles are global to the menu, not per recipe, so one helper can work across courses.

## D-007: Menu QR payload embeds the scenario and references recipes by id

Status: Accepted

Decision: The versioned compact menu payload embeds menu name, courses, entries with portions, compiler selection and included sub-recipes, assistant count, role id and role task assignments. Recipe content, explicit subtasks and processings stay referenced by id and are rebuilt on the receiving device.

Consequences: No backend is needed and payloads stay compact enough to remain scannable. Invalid, incomplete or outdated payloads are rejected with a German message. Reassignment made in the menu timeline is reproduced on every role device.

## D-008: Local start per device without sync

Status: Accepted

Decision: Consistent with Assistants, each device starts its own role session with a local START action. Timelines, deadlines and the serving marker are shown relative to the device's own start; there is no shared clock, sync or presence.

Consequences: Check-offs, delivered confirmations and timers are local to each device. The serving time is a planning anchor and a shared mental model in the kitchen rather than a synchronized clock.

## D-009: Dedicated IndexedDB persistence

Status: Accepted

Decision: Menus are stored in a new `menus` store and menu role sessions in a new `menuRoleSessions` store keyed by role and scenario hash, each with in-memory fallback. The database version is bumped.

Consequences: Menus and role sessions survive reloads and offline use. Session state mirrors the assistant session shape so timers and check-offs behave identically.

## D-010: Custom comments per task and per role carried in the QR payload

Status: Accepted

Decision: Menus store task comments keyed by menu task key and role comments keyed by role id. They are editable in the menu timeline task list, the menu editor role section and the team QR setup, displayed on role cards and in the shared role view, embedded in the compact QR payload, and rebuilt with the plan on participant devices. Comments of removed roles are filtered when the assistant count shrinks.

Consequences: Kitchen-specific notes travel with the menu across reloads and to all participant devices without sync. Clearing a comment removes the key; whitespace-only comments are treated as empty.

## D-011: Zoomable horizontal timeline and absolute clock times from serving

Status: Accepted

Decision: The global menu timeline renders inside a horizontal scroll container whose inner timeline width scales with a 1× to 4× zoom control. When a serving time (`HH:MM`) is set, all task, delivery and waiting labels in the timeline, plan task list, tooltips, role cards and role view are derived as absolute clock times from the serving time; without a serving time they keep relative offsets to serving (in the plan) and to the device's local start (in the role view).

Consequences: Dense menus stay readable on phones and desktop, and participants know exactly when to start, deliver and finish. Clock times wrap modulo 24 hours for long lead times crossing midnight. The planned clock times are anchored to the serving time; local timers still count down from each device's START.

## D-012: Custom assistant names per menu

Status: Accepted

Decision: Menus store custom assistant names keyed by role id (`assist-N`). Assistant roles can be renamed in the menu editor and in the team QR setup; the derived role name is the fallback when no custom name is set. Custom names are applied when the plan is built, appear in lanes, handoff labels, role cards and role views, travel in the QR payload's role names and are filtered together with other role data when the assistant count shrinks. Chef remains `Chef`.

Consequences: Real names make delegation in the kitchen clearer while role ids remain stable for assignments, comments and session keys.

## D-013: Per-person customizations attached to recipe entries

Status: Accepted

Decision: Menus have no global guest list. Each menu recipe entry stores its own customization list with person name, ingredient ids of the resolved recipe to omit, free-text special ingredients and an optional note. Customizations are labels and kitchen instructions per person; they do not alter the recipe, tasks or schedule for the rest of the table.

Consequences: A guest asking for a dish without onions or with tuna instead of salami is handled directly on the affected recipe. Copying a menu clones its customizations, and the resolved recipe supplies ingredient names for labels and omission checkboxes.

## D-014: Dish labels everywhere and printable plate labels

Status: Accepted

Decision: Any customization with content produces a German `Teller-Label`. Labels are shown on the menu entry card, in timeline tooltips and task list rows, on role cards, in the shared role view for the recipe group, and in a dedicated plate-label overview with a print action that prints only the labels. Customizations are included in the versioned QR payload (payload version 2).

Consequences: Everyone can identify customized plates at serving time, and participant devices show the same labels as the master. The payload version bump rejects outdated menu QR codes with a German message so stale devices cannot miss customizations.
