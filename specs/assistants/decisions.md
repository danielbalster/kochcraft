# Decisions: Assistants

## D-001: Automatic typical roles with timeline overrides

Status: Accepted

Decision: The app derives typical kitchen roles (`Chef` plus named assistant lanes such as `Vorbereitung`, `Herd`, `Ofen`, `Beilage`, `Sauce`) and their tasks automatically from the recipe's preparation checklist, phases, steps and equipment. The master chooses the number of assistants and can refine task-role assignments in the recipe time plan by drag-and-drop or role selection; overrides are stored in recipe state and embedded through the payload roles.

Consequences: The default split needs no manual setup, while delegation decisions in the time plan stay consistent across the plan, QR payload and role views. Automatic assignment remains deterministic and covered by targeted tests.

## D-002: Local start per device, no sync

Status: Accepted

Decision: There is no inter-device sync, shared clock or server. Each device starts its own role session with a local START action and shows timelines, deadlines and timers relative to its own start.

Consequences: The feature stays a static offline PWA. Confirmations, check-offs and delivery acknowledgements are local to each device. The timeline uses relative offsets instead of wall-clock times so staggered starts remain understandable.

## D-003: Full scenario embedded in the QR link

Status: Accepted

Decision: Each role QR link embeds the full scenario plus the derived plan in a compact versioned payload inside the hash route query, for example `#/assistenz?d=<payload>`. Recipe content stays referenced by id.

Consequences: No backend or storage is required to hand a role to a phone. The payload must stay compact to remain scannable, and invalid or outdated payload versions are rejected with a German message.

## D-004: Self-contained QR encoder

Status: Accepted

Decision: QR codes are generated in-browser by a self-contained encoder module in `src/lib/qr.ts` without adding an npm dependency.

Consequences: The encoder needs correct byte-mode encoding, Reed-Solomon error correction, masking and SVG rendering, verified by targeted tests against known vectors. The bundle stays lean and offline-safe.

## D-005: Native BarcodeDetector scanner with fallbacks

Status: Accepted

Decision: In-app scanning uses `getUserMedia` with the rear camera and the browser's native `BarcodeDetector` where available. Otherwise and on failure, the join screen offers manual paste of the link or payload and points to scanning with the phone camera app.

Consequences: No decode dependency is added. Safari and other browsers without `BarcodeDetector` rely on the fallbacks. Camera access requires a secure context, which GitHub Pages provides.

## D-006: Derived handoffs with local `Geliefert`

Status: Accepted

Decision: Handoffs are derived from task and ingredient dependencies between roles. The waiting role sees a `Geliefert` button that locally acknowledges the handoff; the delivering role sees a delivery marker and deadline on its timeline.

Consequences: Both sides confirm independently because no signal crosses devices. Dependencies are advisory rather than hard blockers so a delayed handoff never traps the flow.

## D-007: Dedicated routes and shared role view

Status: Accepted

Decision: Master setup lives at `/rezept/:id/assistenz`; participant links and the join screen live at `/assistenz`. Both chef and assistant sessions render through one shared role view component with role-specific content.

Consequences: One page owns setup, QR display and chef viewing. The join route handles scanner, payload validation and role rendering without requiring the participant to navigate through recipe detail first.

## D-008: Session persistence in IndexedDB

Status: Accepted

Decision: Assistant setup count and task-role assignments are stored in the recipe state. Role sessions store payload, local start, task checks, delivered confirmations and timers in a new IndexedDB `assistantSessions` store.

Consequences: Sessions survive reloads and offline use. The database schema version is bumped; the in-memory fallback follows the existing database pattern.

## D-009: Preparation subtasks through editable processings

Status: Accepted

Decision: Preparation tasks use explicit editable subtasks when present. Otherwise the plan splits preparation task titles and descriptions into action subtasks using built-in German cooking verbs extended by the user-editable `Processings` reference database, whose entries carry an optional action verb. Subtasks carry ingredient and processing references so handoffs and role views stay accurate.

Consequences: Existing and imported recipes gain structured action clauses without manual edits, while recipe authors can define exact Unterschritte and refine the action vocabulary in the editor. Task ids stay deterministic across devices for the same recipe and processings; grouping and non-transferability are defined in D-012.

## D-010: Shared scheduler and dependency-driven offsets

Status: Accepted

Decision: A shared pure scheduler assigns task start offsets after role assignment from recipe earliest offsets, ingredient and phase dependencies, lane availability and active time. Passive process waits advance completion time but do not block the lane. Handoff deadlines use the dependent task start time.

Consequences: Reassigning a task in the time plan immediately recomputes schedules and handoffs for every role, and master and assistant devices reproduce the same plan when applying payload roles.

## D-011: Busy and waiting visualization

Status: Accepted

Decision: Tasks are classified as busy or waiting (background timers and passive process tasks). Task spans split into active busy and waiting portions; handoff waits are derived as idle gaps before dependent tasks while another lane's delivery is outstanding.

Consequences: Timelines and role views distinguish hands-on work from machine, process or delivery waits without changing stored recipe content.

## D-012: Work step groups with non-transferable Unterschritte

Status: Accepted

Decision: A preparation task with explicit Unterschritte or multiple derived action clauses becomes one `AssistantTask`/`MenuTask` with `substeps`. Unterschritte are instructions for the whole work step, are assigned and moved only through their group, and are rendered nested inside collapsible group bars in Gantt timelines.

Consequences: Substeps never appear as separate assignable tasks or role lanes. Handoffs, timers, comments and assignments use the work step group id/key, while role views and task lists show the Unterschritte instructions under the group.

## D-013: Disambiguated task titles across task kinds

Status: Accepted

Decision: When a preparation task and a cooking step normalize to the same title, the derived plan appends `(Vorbereitung)` for preparation tasks and `(Rezeptschritt)` for cooking steps.

Consequences: Recipes with a generic preparation task and a same-named first step stay readable in shared Gantt timelines, assignment lists, role views and menu plans; task ids, assignment keys and handoff keys stay unchanged.

## D-014: Cooking step groups, group frames and combined seasoning

Status: Accepted

Decision: Multi-action cooking steps with sufficient duration become grouped work steps with derived Unterschritte alongside preparation work steps. Gantt timelines render groups as neutral frames and style each nested substep according to its own busy or waiting activity. Derived Unterschritte normalize combined salt and pepper seasoning to `Würzen`, and `ziehen` counts as passive waiting only in the `ziehen lassen` form.

Consequences: Cooking steps such as `Zutaten vorbereiten (Rezeptschritt)` show nested action instructions in one group, breading (`durch das Ei ziehen`) stays busy, and salt plus pepper appears as a single `Würzen` action instead of separate substeps.


## D-015: Substep-driven activity and stacked timeline rows

Status: Accepted

Decision: Group tasks derive their busy or waiting state and active minutes from their substeps instead of matching wait keywords against the whole instruction. Pure wait keywords match whole words only. Overlapping task spans within a role lane are stacked in sub-rows by the Gantt timeline layout.

Consequences: Mixed work steps keep their active work time and reserve lane availability, passive waits still do not block a lane, and no task bars overlay each other within a role lane.


## D-016: Production-rate pipelining

Status: Accepted

Decision: Preparation tasks and cooking steps may carry `productionRate: { itemCount, minutesPerItem, setupMinutes? }`. The scheduler pipelines consecutive rated tasks with matching item counts so the consumer starts when the first item is ready and overlaps the producer; handoffs expose the consumer start as the first-item deadline. Unmatched rates or item counts fall back to a hard dependency. Lane derivation stays unchanged.

Consequences: Batch-like work such as Panierstraße and frying pipelines model real item flow and reduce makespan without changing role assignments. Recipe duration and rate must agree, enforced by validation and editor normalization.

## D-018: Direct timeline navigation with fixed lane labels

Status: Accepted

Decision: The shared Gantt timeline viewport used by the time plan, assistants setup and menu editor supports wheel and pinch zoom from 1× to 16× and pointer-drag panning on the timeline background, skipping draggable tasks, work step groups and interactive controls. Zoom buttons sit at the right side of the legend and match its height, and the axis renders a dynamic minute ruler with labeled major ticks and unlabeled minor ticks that resolve from hours to minutes as the scale grows. The lane label column sits outside the horizontal scroll container so only the timeline axis and tracks move and scale, and it can collapse to a narrow rail with only the colored lane dots; collapsed state defaults on narrow screens, toggles from the column header and persists locally. Zooming anchors the time under the pointer or pinch center.

Consequences: Dense plans can be explored quickly on desktop and touch devices without losing role context. Task drag-and-drop assignment stays distinct from panning, and the timeline owns touch gestures inside its tracks.

## D-017: Cross-phase ordering for sequential cooking steps

Status: Accepted

Decision: The assistant dependency graph chains every non-concurrent cooking step to the previous non-concurrent step across sequential phases, not only within the same phase. Concurrent steps and steps with explicit `dependsOnStepIds` remain outside this chain.

Consequences: A delayed preparation step can no longer overlap later baking or serving steps; later phases wait for the actual end of the previous step rather than relying on nominal phase offsets. Recipe content avoids duplicating generic preparation tasks that repeat the first cooking step, keeping the task list and timeline free of repeated work.


## D-019: Three-state activity and tool readiness in the shared plan

Status: Accepted

Decision: `AssistantTaskActivity` adds schedule-derived `blocked` to intrinsic `busy` and `waiting`. Tasks carry an optional explicit `activity` from recipe tasks, subtasks, steps, variants, ingredient requirements and processings; otherwise preheating/heating, resting and passive process phrases classify as waiting and active verbs as busy. Preheat and heat-up tasks have zero active minutes and reserve only their equipment. `buildTaskDependencies()` adds a readiness edge from every equipment heat-up task to every other task using that equipment, and `scheduleAssistantTasks()` tracks full-span single-capacity equipment intervals alongside active lane intervals. `taskScheduleActivity()` and `taskWaitActivity()` mark waiting as free when another active task in the lane overlaps it and as blocked otherwise; lane waits carry the same activity state.

Consequences: Preheating and resting never appear as human busy time, other tasks can fill the waiting gap, appliances cannot be used before they are ready, and timelines show whether waiting leaves room for other work or is blocked.
