# Technical Design: Time Management

## Data

Recipe timing fields:

- `totalMinutes`: active cooking flow duration
- `leadTimeMinutes`: advance time before active cooking starts
- `bufferMinutes`: planning buffer

Phase fields:

- `id`
- `name` (German)
- `startMinute`
- `durationMinutes`
- optional `concurrent`

Assistant planning data:

- `RecipeState.assistantCount`: assistant count shared with the assistants feature; zero shows the phase-only flow graph.
- `RecipeState.assistantAssignments`: map from task id to role id for user-delegated tasks.
- `AssistantPlan`: roles, tasks, handoffs, start offsets and earliest recipe offsets built by `buildAssistantPlan()`.
- `TaskSubstep`: id, title, instruction, optional duration, optional processings, ingredient ids, equipment ids and optional tests; carried as `substeps` on grouped `AssistantTask` and `MenuTask` entries.
- `PreparationTask.subtasks`: optional explicit editable Unterschritte with id, title, description, duration, `processings` ids, ingredient ids and equipment ids.
- `ProcessingItem.action`: optional action verb on editable `Processings` entries used to recognize cooking actions.
- `TaskActivity = 'busy' | 'waiting'` with optional `activity` on ingredient requirements, preparation tasks, preparation subtasks, cooking steps, step variants, processings, assistant tasks and menu tasks. `AssistantTaskActivity` adds the schedule-derived state `'blocked'`.
- `AssistantLaneWait.activity` and `MenuLaneWait.activity` carry `'waiting' | 'blocked'` for each derived wait segment.

## Helpers

- `formatMinutes()` renders German labels such as minutes or hours and minutes.
- `layoutPhaseLanes()` sorts phases, assigns each phase to the first free lane, tracks lane ends and computes the total span.
- `FlowGraph` positions phase bars by percentage of total span, adds a patterned overlay for concurrent phases, draws axis ticks and renders a legend.
- `flowAxisTicks()` provides shared axis ticks for both phase graph and lane timeline.
- `splitPreparationTask()` uses explicit Unterschritte when present and otherwise splits title or description clauses into action clauses using the built-in cooking vocabulary plus `Processings` actions. `splitStepTask()` derives the same Unterschritte from cooking step instructions when a step contains multiple action clauses and has no background timer. The splitter merges combined salt and pepper seasoning into `Würzen`, and passive wait detection requires `ziehen lassen` so active breading (`durch das Ei ziehen`) stays work.
- Dependency edges combine ingredient producers, preparation `beforeStepId`, preparation `dependsOnPreparationIds`, step `dependsOnPreparationIds`, step `dependsOnStepIds` and the ordered chain of non-concurrent steps across sequential phases; group tasks use their `prep:<id>` ids for preparation dependencies. Concurrent steps stay outside the sequential chain so they remain parallel unless explicitly dependent.
- `buildTasks()` creates one group task (`prep:<id>`) with `substeps` whenever a preparation task has more than one derived clause or explicit Unterschritte. Group duration, ingredients, equipment, processings and starts use the work step as a whole; no separate child tasks are created, so substeps cannot be assigned individually.
- `scheduleAssistantTasks()` orders tasks by dependencies, earliest recipe offsets, lane availability and active time; passive waits do not block the lane; preparation tasks with a `beforeStepId` are placed backwards from the target step start and block that step until finished.
- `flowPhasesWithLead()` positions advance tasks at `lead + targetStart - duration` using shared step start offsets, so targeted heat-up and requirement bars sit just before their dependent step and can appear inside the active timeline when lead is zero.
- The effective lead time derives from each advance task's overflow past its target step start, with manual lead time as floor.
- `taskActivity()`, `taskSpanMinutes()`, `taskActiveMinutes()` and `taskWaitMinutes()` classify busy versus waiting time from explicit `activity`, background timers, substeps or text heuristics; preheat/heating tasks are waiting with zero active minutes.
- `taskWaitActivity()`, `taskScheduleActivity()` and `waitActivityForInterval()` derive free (`waiting`) versus `blocked` waiting from whether another active task in the same lane overlaps the waiting interval. `deriveLaneWaits()` and `deriveMenuLaneWaits()` attach the derived activity state to each wait.
- `scheduleAssistantTasks()` tracks single-capacity equipment intervals over full task spans including heating and passive process time; `buildTaskDependencies()` and `buildMenuDependencies()` add readiness edges from each tool heat-up task to every other task using that equipment.
- `deriveLaneWaits()` computes handoff wait gaps and process waits for a lane.
- `useProcessings()` loads the editable processing reference database for plan derivation.

## Screen

`TimePlanPage` at `/rezept/:id/zeit`:

- Computes `startBefore = leadTimeMinutes + totalMinutes`.
- Shows four stat cards: total time, lead time, buffer and start before serving.
- Selects long preparation tasks as lead-time hints when lead time exists.
- Shows an assistant stepper from zero assistants to the maximum, with derived role pills, task and handoff counts and parallel duration when assistants are added.
- With zero assistants, renders `FlowGraph` inside the flow card.
- With one or more assistants, builds the shared assistant plan with `taskAssignments` and renders `AssistantPlanTimeline`.
- Persists count and assignment changes through recipe state; resets assignments to automatic distribution.
- Links to the assistants setup for QR role handoff.
- Links back to ingredient check-in and forward to equipment selection.

## Lane Timeline Rendering

- One row per role (`Chef` first, then assistant roles) with a lane label in a fixed, collapsible left column and a horizontal time track in a shared horizontal scroll container; only the timeline axis and tracks move and zoom.
- `useTimelineViewport()` drives the shared viewport: 1×–16× zoom with anchor preservation via compact legend buttons, non-passive wheel and pointer pinch, viewport width measurement, plus pointer-drag panning on the background that skips draggable tasks, work step groups and interactive controls; it also remembers the collapsed lane description rail, which defaults collapsed on narrow screens.
- `timelineAxisTicks()` in `src/lib/timelineTicks.ts` selects labeled major intervals and unlabeled minor subdivisions from pixels per minute so the axis behaves like a minute ruler from hours down to single minutes.
- Task bars are positioned by start offset and total span, with an active busy fill, a light patterned free-waiting fill and a red patterned blocked-waiting fill; each wait segment derives its state from overlapping active work in the same lane.
- Group task bars render a neutral frame with the work step title, an expand/collapse toggle and nested substep segments proportional to their durations; each substep segment uses the busy or waiting fill from `taskActivity()`. Substeps are not draggable or assignable; dragging the group moves the whole work step.
- Handoff waits render as patterned background segments between or before tasks; delivery deadlines render as markers on the delivering lane.
- Task bars and groups are draggable between lanes; dropping calls the assignment callback. The assignment list below offers a role selector per task or group for touch and keyboard use and lists Unterschritte as non-interactive instructions.
- Each task row shows start, end, activity state, delivery deadlines and incoming handoff waits in German.
- A legend distinguishes work, free waiting, blocked waiting and delivery deadlines in both themes; task pills and tooltips label the three activity states in German.
- The axis uses shared tick steps and remains readable on narrow screens.

## Persistence

- Assistant count and task assignments persist in `RecipeState` through `useRecipeState`.
- Assignments are filtered when the assistant count shrinks so removed roles do not keep stale assignments.
- The assistants setup and QR payload consume the same assignment map through the shared assistant plan.


## Timeline row layout

- `layoutTimelineRows(entries)` in `src/lib/assistants.ts` assigns overlapping task spans within a role lane to separate sub-rows by greedy interval layout.
- `AssistantPlanTimeline` and `MenuPlanTimeline` size each lane track by row count and position task bars by sub-row so bars never overlay.
- `taskActivity()` and `taskActiveMinutes()` derive grouped task activity and active minutes from their substeps; pure wait matching uses whole-word patterns.

- Production rates (`ProductionRate` in `src/lib/types.ts`) are carried onto assistant and menu tasks; `pipelineRatesMatch`, `pipelineConsumerStart` and `pipelineProducerLatestStart` in `src/lib/assistants.ts` drive overlapping producer/consumer scheduling in both the forward assistant planner and the backward menu scheduler.
