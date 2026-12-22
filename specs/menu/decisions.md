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

Decision: The global menu timeline renders inside a horizontal scroll container whose inner timeline width scales with a 1× to 16× zoom control placed at the right end of the legend. Its axis draws a dynamic minute ruler with labeled major ticks and unlabeled minor ticks that resolve from hours down to single minutes as the scale grows, anchored to the serving time when one is set. When a serving time (`HH:MM`) is set, all task, delivery and waiting labels in the timeline, plan task list, tooltips, role cards and role view are derived as absolute clock times from the serving time; without a serving time they keep relative offsets to serving (in the plan) and to the device's local start (in the role view).

Consequences: Dense menus stay readable on phones and desktop, and participants know exactly when to start, deliver and finish. Clock times wrap modulo 24 hours for long lead times crossing midnight. The planned clock times are anchored to the serving time; local timers still count down from each device's START.

## D-012: Custom assistant names per menu

Status: Accepted

Decision: Menus store custom assistant names keyed by role id (`assist-N`). Assistant roles can be renamed in the menu editor and in the team QR setup; the derived role name is the fallback when no custom name is set. Custom names are applied when the plan is built, appear in lanes, handoff labels, role cards and role views, travel in the QR payload's role names and are filtered together with other role data when the assistant count shrinks. Chef remains `Chef`.

Consequences: Real names make delegation in the kitchen clearer while role ids remain stable for assignments, comments and session keys.

## D-013: Per-person customizations attached to recipe entries

Status: Superseded by D-015

Decision: Superseded. Menus originally had no global guest list and each recipe entry stored free-text person names in its own customization list.

Consequences: Superseded by the menu-wide guest list in D-015; legacy person names migrate to guests on load.

## D-014: Dish labels everywhere and printable plate labels

Status: Accepted

Decision: Any customization with content produces a German `Teller-Label`. Labels are shown on the menu entry card, in timeline tooltips and task list rows, on role cards, in the shared role view for the recipe group, and in a dedicated plate-label overview with a print action that prints only the labels. Customizations are included in the versioned QR payload (payload version 2).

Consequences: Everyone can identify customized plates at serving time, and participant devices show the same labels as the master. The payload version bump rejects outdated menu QR codes with a German message so stale devices cannot miss customizations.

## D-015: Menu-wide guest list with food preferences

Status: Proposed

Decision: Each menu stores one guest list (`guests`) with a stable id, name, optional dietary flags from the existing flag vocabulary (`vegan`, `vegetarian`, `halal`, `kosher`) and optional allergen ids from the allergen database. Entry customizations reference a guest by id instead of storing free-text person names. Guests are edited in a `Gäste & Essgewohnheiten` section at the top of the menu editor; removing a guest removes that guest's customizations after confirmation. Legacy menus and QR payloads with free-text person names migrate by creating a guest per distinct name.

Consequences: A guest's preferences are entered once and apply to every menu entry, while recipe-specific customizations stay on the entry. Customization labels always resolve the current guest name. Copying a menu clones its guest list and guest references.

## D-016: Per-person compiler variation with the entry selection as table standard

Status: Proposed

Decision: Each customization can store its own compiler slot selection for compiler recipes. The entry-level compiler selection remains the standard variation that builds the plan's compiled recipe, tasks, timing and equipment. A guest's own variation, when set, compiles a separate recipe for that guest's dish used for their omission list, dish label, conflict check and serving guidance. Without an own variation the guest inherits the entry selection. `Anpassungen pro Person` is rendered as the first section of the entry settings, above the standard compiler selection, base recipes and reference photos.

Consequences: A pasta compiler can serve different pasta and sauce combinations per guest without duplicating menu entries or inflating the schedule. The schedule keeps one task set per entry; execution surfaces per-guest variations through labels and warnings.

## D-017: Preference conflict checks against each guest's resolved dish

Status: Proposed

Decision: Each guest with allergens or dietary preferences is checked against every menu entry. The check resolves the guest's dish (personal variation or entry selection, included sub-recipes, omitted ingredients removed), computes allergen ids from ingredient allergen tags and dietary flags from combined ingredient flags using existing helpers, and reports German warnings for conflicting allergens and unmet dietary preferences. Warnings are informational and shown on customization cards, entry cards, the guest section, the plate-label overview, role cards and the shared role view.

Consequences: Hosts see at a glance which dishes conflict with a guest's preferences even without a customization. Omitted ingredients and personal compiler variations are respected by the check.

## D-018: QR payload version 4 carries guests, guest references and personal variations

Status: Proposed

Decision: The compact menu payload is bumped to version 4. It encodes the guest list (id, name, diet flags, allergen ids), customization tuples with guest id and optional personal compiler selection, and decodes versions 2 and 3 by migrating free-text person names into guests.

Consequences: Participant devices show the same guest labels and warnings as the master. Outdated payloads remain readable and keep working through migration.

## D-019: Direct timeline navigation with fixed lane labels

Status: Accepted

Decision: The shared Gantt timeline viewport supports wheel and pinch zoom from 1× to 16× and pointer-drag panning on the timeline background, excluding draggable tasks, work step groups and interactive controls. Zoom buttons sit at the right side of the legend and match its height; the axis renders a dynamic minute ruler whose labeled major ticks and unlabeled minor ticks adapt from hours to minutes with scale. The lane label column sits outside the horizontal scroll container so only the timeline axis and tracks move and scale, and it can collapse to a narrow rail with only the colored lane dots; collapsed state defaults on narrow screens, toggles from the column header and persists locally. Zooming anchors the time under the pointer or pinch center.

Consequences: Dense menus can be explored quickly on desktop and touch devices without losing role context. Task drag-and-drop assignment remains separate from panning, and the timeline owns touch gestures inside its tracks.

## D-013: Menu work step groups with Unterschritte

Status: Accepted

Decision: Menu plans carry preparation work steps with explicit or derived Unterschritte as one `MenuTask` with nested `substeps`. Menu Gantt timelines render them as collapsible group bars with nested substep segments; groups are dragged, assigned, commented and handed off as a whole, while Unterschritte remain instructions.

Consequences: Global role assignment and backward scheduling treat a work step as one unit. Menu task keys use the work step group key and QR payload assignments remain stable across recipient devices.


## D-020: Three-state activity and appliance readiness in the backward schedule

Status: Accepted

Decision: Menu tasks inherit the shared `activity` model: `busy` hands-on work, `waiting` free passive time (preheating, baking, resting, machine processes) with zero active time for heating and rest, and `blocked` wait intervals where nothing else is ready. Backward scheduling keeps passive waits off lane busy time while shared equipment occupancy covers full task spans including heating and passive process time. Every task using an appliance depends on that appliance's heat-up task finishing first, and explicit preheat tasks without a target step default to the first step using their equipment. Task bars, lane waits, task pills, tooltips and the timeline legend show Arbeit, Warten (frei) and Warten (blockiert).

Consequences: Menu participants see whether they have capacity to help elsewhere during oven heating or resting phases, appliances are never double-booked or used before ready, and the backward global plan stays deterministic.
