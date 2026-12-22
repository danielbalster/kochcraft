# Decisions: Time Management

## D-001: Derive start-before-serving from lead plus total

Status: Accepted

Decision: Define recipe timing with total active minutes, lead-time minutes and buffer minutes, and derive the start-before-serving duration as lead time plus total time.

Consequences: Recipe files stay free of redundant derived values and the displayed total stays consistent.

## D-002: Phases define the timeline

Status: Accepted

Decision: Store phases with an id, German name, start minute, duration and optional concurrent flag.

Consequences: The flow graph is data-driven and can express overlapping work without special-case UI code.

## D-003: Lane layout computed from overlaps

Status: Accepted

Decision: Sort phases by start time and place each phase on the first lane whose previous phase ends at or before the new phase starts.

Consequences: Concurrent phases never overlap visually, while sequential phases reuse the same lane for a compact graph.

## D-004: Bar graph plus legend

Status: Accepted

Decision: Show phase bars on a time axis and pair them with a legend listing phase names, durations and parallel labels.

Consequences: The graph stays compact on mobile screens while detailed labels remain readable in the legend.

## D-005: Lead-time hint from preparation tasks

Status: Accepted

Decision: Surface long preparation tasks as the lead-time explanation by filtering preparation tasks whose duration spans a long advance period.

Consequences: Users see what the lead time is for, such as soaking chickpeas overnight, without duplicating text in the recipe schema.

## D-006: Read-only baseline plan, editable delegation

Status: Accepted

Decision: The time plan shows the phase overview without assistants. Adding assistants turns it into an editable delegation plan with lanes, subtasks, drag-and-drop assignment and busy/waiting visualization; live timers and confirmations still live in cooking and assistant mode.

Consequences: Each screen has a clear responsibility while the time plan becomes the place to plan parallel work before cooking.

## D-007: Time plan shares the assistant plan model

Status: Accepted

Decision: The time plan builds the same deterministic `AssistantPlan` used by the assistants feature and stores the assistant count and task-role overrides in `RecipeState`. Overrides flow into the assistant QR payload so the role endpoints match the delegated timeline.

Consequences: There is one scheduling model for timeline, role split and QR handoff; reassigning a task in the time plan changes the assistant plan consistently.

## D-008: Subtasks from recipe data and editable processings

Status: Accepted

Decision: Preparation tasks can carry explicit editable subtasks with an optional `Processings` reference. When subtasks are absent, the plan derives them deterministically from the task title or description using the built-in German cooking-action vocabulary extended by user-editable processing actions. Recipe users can edit the `Processings` database and preparation subtasks in the recipe editor.

Consequences: Hand-authored recipes control their Unterschritte explicitly, while existing and imported recipes still produce useful action clauses without manual work. New cooking actions can be taught without changing code. Grouping and non-transferability of these Unterschritte are defined in D-011.

## D-009: Drag-and-drop plus role selector

Status: Accepted

Decision: Tasks can be reassigned by dragging bars between lanes or by choosing a role in the task list. Both paths write the same persisted assignment map.

Consequences: Desktop users get direct manipulation while touch users have an accessible fallback; assignment remains keyboard and screen-reader friendly.

## D-010: Busy and waiting time model

Status: Accepted

Decision: Task bars split into active busy time and passive waiting time. Process waits come from background timers and passive activity keywords such as resting, proofing, soaking or baking. Handoff waits are gaps before a dependent task while another lane's output is outstanding.

Consequences: Users can distinguish hands-on work from machine or process time and see where a lane is blocked by a delivery, and the scheduler can overlap passive waits with other active tasks on the same lane.

## D-011: Work steps with Unterschritten form non-transferable groups

Status: Accepted

Decision: Preparation tasks with explicit or derived Unterschritte become one grouped work step in plans and Gantt timelines. Unterschritte carry special instructions for the entire work step, stay attached to the group, are not separately assignable or draggable, and can be collapsed and expanded in the timeline. Only the group is moved, assigned or handed off.

Consequences: A work step is delegated to one person as a whole while detailed instructions remain visible inside the group. Existing parallel assignment of individual subtasks is superseded; assignments and handoffs use the group task id, while explicit and derived Unterschritte remain available as instructions and durations.

## D-012: Cooking step groups, group frames and combined seasoning

Status: Accepted

Decision: Multi-action cooking steps with sufficient duration become grouped work steps with derived Unterschritte just like preparation tasks. Group bars render as neutral frames, while every nested Unterschritt shows its own busy or waiting style. The action splitter merges combined salt and pepper seasoning into a single `Würzen` action and treats `ziehen` as passive only in the `ziehen lassen` form.

Consequences: Cooking steps such as `Zutaten vorbereiten (Rezeptschritt)` appear as collapsible groups with work and wait substeps, while breading text (`durch das Ei ziehen`) no longer marks a task as waiting. Seasoning appears as one combined action instead of separate salting and peppering substeps.


## D-013: Production-rate pipelining in the shared scheduler

Status: Accepted

Decision: Preparation tasks and cooking steps can declare `productionRate: { itemCount, minutesPerItem, setupMinutes? }`. Consecutive rated tasks with matching item counts form a pipeline dependency in the shared scheduler: the consumer starts when the first item is ready and overlaps the producer, while unmatched pairs keep a hard dependency. Timelines and task lists show the overlapped schedule.

Consequences: Batch work such as Panierstraße and frying overlaps without changing role lanes, reducing total calendar time while keeping duration and rate validation aligned.

## D-015: Direct timeline navigation with fixed lane labels

Status: Accepted

Decision: The Gantt timeline supports wheel and pinch zoom from 1× to 16× and pointer-drag panning on the timeline background, excluding draggable tasks, work step groups and interactive controls. Zoom buttons sit at the right side of the legend and match its height; a dynamic minute ruler renders labeled major ticks and unlabeled minor ticks that resolve from hours to minutes with scale. Lane labels sit outside the horizontal scroll container so only the timeline axis and tracks move and scale, and the lane description column collapses to a narrow colored-dot rail; collapsed state defaults on narrow screens, toggles from the column header and persists locally. Zooming anchors the time under the pointer or pinch center.

Consequences: Dense plans can be inspected quickly on desktop and touch devices without losing role context. Task drag-and-drop assignment stays separate from panning, and the timeline owns touch gestures inside its tracks.

## D-014: Sequential cooking steps across phases

Status: Accepted

Decision: Non-concurrent cooking steps form one ordered dependency chain across all sequential phases. Concurrent steps and steps with explicit `dependsOnStepIds` are excluded from the chain and rely on the explicit dependency graph.

Consequences: Lane delays in an earlier phase push all later phases, preventing oven baking or final serving from starting while preparation is still running; the timeline matches the recipe step workflow.


## D-016: Three-state activity model and tool readiness

Status: Accepted

Decision: Activities are classified as `busy` (hands-on work), `waiting` (passive time where the person is free for other work, such as preheating, machine processes or resting) or `blocked` (waiting while nothing else is ready or overlapping in that lane, including handoff waits and holding until serving). Recipe authors can set an explicit `activity: busy | waiting` on ingredients, preparation tasks, subtasks, cooking steps, step variants and processings; otherwise heating, resting and passive process keywords classify as waiting and active actions such as cutting, stirring or mixing classify as busy. Generated heat-up tasks are waiting with zero active minutes, so they occupy the appliance but never block a human lane. Any task using a tool depends on that tool's heat-up task finishing before it starts, and shared equipment occupancy spans full task spans including heating and passive process time in the assistant and menu schedulers.

Consequences: Timelines and schedules show whether a participant is working, idle with capacity for other work, or genuinely blocked, while appliances are ready before use and never double-booked. Predictive text classification stays deterministic and can be overridden per recipe item in the editor.
