# Technical Design: Assistants

## Architecture / Data

### Types (`src/lib/types.ts`)

- `AssistantTaskKind = 'preparation' | 'step'`.
- `TaskActivity = 'busy' | 'waiting'`; `AssistantTaskActivity = TaskActivity | 'blocked'`; `LaneWaitActivity = 'waiting' | 'blocked'`.
- Optional explicit `activity?: TaskActivity` on `IngredientPrepRequirement`, `PreparationTask`, `PreparationSubtask`, `CookingStep`, `StepVariant`, `ProcessingItem`, `TaskSubstep`, `AssistantTask` and `MenuTask`.
- `TaskSubstep`: `id`, `title`, `instruction`, optional `durationMinutes`, optional `processings`, `ingredientIds`, `equipmentIds`, optional `tests`.
- `ProductionRate`: `itemCount`, `minutesPerItem`, optional `setupMinutes` on preparation tasks, cooking steps, assistant tasks and menu tasks.
- `AssistantTask`: `id`, `kind`, `sourceId`, optional `parentTaskId`, optional `substeps`, `roleId`, `title`, `instruction`, optional `phaseId`, `durationMinutes`, optional `productionRate`, `startOffsetMinutes`, optional `earliestStartMinutes`, `ingredientIds`, optional `ingredientForms`, optional `processingIds`, `equipmentIds`, optional `equipmentState`, optional `beforeStepId`, optional `dependsOnPreparationIds`, optional `dependsOnStepIds`, optional `backgroundTimer`, optional `alertText`, optional `nextHint`, optional `concurrent`.
- `AssistantHandoff`: `id`, `fromRoleId`, `toRoleId`, `fromTaskId`, `toTaskId`, `label`, `deadlineOffsetMinutes` and `ingredientIds`.
- `AssistantLaneWait`: `id`, `roleId`, `startMinutes`, `endMinutes`, `reason: 'handoff' | 'process'`, `activity: 'waiting' | 'blocked'`, optional `taskId`, optional `handoffId`, `label`.
- `AssistantRole`: `id`, `name`, `kind: 'chef' | 'assistant'`, ordered `taskIds`.
- `AssistantPlan`: `version`, `recipeId`, `portions`, `equipmentIds`, `compilerSelection`, `includedSubRecipes`, `ingredientChecks`, `assistantCount`, `roles`, `tasks`, `handoffs`.
- `PreparationTask.subtasks`: optional explicit editable Unterschritte with `id`, `title`, `description`, `durationMinutes`, `processings`, `ingredientIds` and `equipmentIds`.
- `ProcessingItem.action`: optional action verb on editable processings.
- `AssistantScenarioPayload`: compact encoded form of the plan plus the target `roleId`.
- `AssistantSession`: `key`, `scenarioHash`, `roleId`, `startedAt?`, `completedTaskIds`, `deliveredHandoffIds`, `stepTimer?: { taskId: string; endsAt: number; alerted: boolean }`, `backgroundTimers: RunningTimer[]`.
- `RecipeState` gains `assistantCount?: number` and `assistantAssignments?: Record<string, string>` (task id to role id).

### Plan derivation (`src/lib/assistants.ts`)

Pure, deterministic helpers:

- `buildAssistantPlan(input)`: takes the resolved flow recipe, portions, merged preparation checklist, selected equipment ids, ingredient check state, assistant count, optional processings and optional task assignments, and returns an `AssistantPlan`.
- Task collection merges generated preparation tasks and explicit preparation tasks from `preparationChecklist(...)` with cooking steps and copies dependency ids onto tasks. Each preparation task uses `splitPreparationTask(...)`: explicit Unterschritte are used as authored and title or description clauses are split into action clauses otherwise; cooking steps use `splitStepTask(...)` to derive Unterschritte from their instruction when multiple action clauses exist and no background timer is set. A multi-clause preparation task, explicit preparation Unterschritte or derived cooking step actions become one group task (`prep:<task>` or `step:<step>`) carrying nested `substeps`, with grouped duration, ingredients, equipment, processings and tests; single work steps stay a plain task.
- The splitter recognizes German cooking verbs from a built-in list plus `Processings` entries' `action` verbs, splits sentences and action clauses, inherits subjects for subordinate clauses, maps ingredient names into subtasks and normalizes combined salt and pepper phrasing (`salzen und pfeffern`, `mit Salz und Pfeffer abschmecken`) into `Würzen`.
- After task collection, preparation and cooking step tasks whose normalized titles collide receive kind suffixes `(Vorbereitung)` and `(Rezeptschritt)` on their titles; tasks with unique titles stay unchanged, and ids remain based on source ids.
- Classification uses phase membership, concurrent flags, background timers, equipment ids (`backofen`, `airfryer`, `dampfgarer`, `herd`, `topf`, `pfanne`, `messer`, `schneidebrett`) and title/instruction keywords for preparation, stove, oven, side and sauce lanes.
- Lane balancing assigns tasks to the chef lane and assistant lanes by cumulative duration, phase proximity and ingredient overlap, guaranteeing every task has exactly one role. Unused assistant lanes receive split preparation or side tasks; fallback names are `Assistenz N`.
- `taskAssignments` overrides the derived task role ids for valid role ids before scheduling.
- `scheduleAssistantTasks(tasks, roles)`: builds dependencies from ingredient producers to consuming steps, explicit step-to-step dependencies, from preparation tasks with `beforeStepId` to the target step, from the order of non-concurrent steps across all sequential phases, from consecutive rated tasks with matching item counts and from equipment readiness (there is a dependency edge from every heat-up task carrying equipment ids to every other task using that equipment); concurrent steps and steps with explicit `dependsOnStepIds` start from zero earliest offset so sequential phase metadata cannot serialize independent parallel work, while later-phase non-concurrent steps always wait for the previous non-concurrent step to finish even when an earlier lane was delayed; schedules tasks by earliest recipe start offset, lane active availability, full-span single-capacity equipment availability and dependency completion; advances lane occupancy by active time only, so passive waits and preheating do not block other tasks while equipment occupancy covers the full span. Production-rate pairs pipeline through `pipelineConsumerStart(...)`, allowing the consumer to start when the first item is ready, and `deriveHandoffs(...)` uses the consumer start as the first-item deadline. Targeted preparation tasks are placed backwards from the target step start with lane and equipment conflict handling; step starts use shared `stepStartOffsets` unless the step is concurrent or explicitly dependent.
- `taskActivity()`, `taskSpanMinutes()`, `taskActiveMinutes()` and `taskWaitMinutes()` classify busy versus waiting from explicit `activity`, background timers, subtasks or text heuristics (passive process keywords with whole-word wait matching, where `ziehen` is passive only as `ziehen lassen`); preheat/heating and pure rest waits use zero active minutes. Group tasks derive their activity and active minutes from their substeps, so mixed work steps retain their active work time. `taskWaitActivity()`, `taskScheduleActivity()` and `waitActivityForInterval()` classify waiting as free when another active task in the same lane overlaps the wait interval and as blocked otherwise. Group bars render as neutral frames and each nested substep uses its busy or free/blocked waiting style.
- `layoutTimelineRows(entries)`: greedy interval layout that assigns overlapping task spans within a lane to separate sub-rows; both Gantt timelines size lane tracks and position task bars by sub-row so task bars never overlay.
- `deriveLaneWaits(plan, roleId)`: returns process waits and handoff wait gaps for a lane with derived `activity` (free when overlapping active lane work exists, otherwise blocked).
- `deriveHandoffs(plan)`: creates handoffs when a role's cooking step uses ingredient ids prepared by another role's task. Deadlines use the dependent task's start offset, clamped to at least the delivering task end offset.
- `applyRolePlan` reapplies payload role assignments and reschedules tasks and handoffs deterministically.

### Payload codec (`src/lib/assistantPayload.ts`)

- Versioned compact object with short keys. Encodes to JSON, compresses obvious redundancy by storing ids and role task lists once, then encodes with base64url.
- `encodeAssistantPayload(payload)` and `decodeAssistantPayload(raw)`; decode validates version, shape and required ids and returns a typed result or a German error code.
- Plan is rebuilt deterministically from recipe plus payload scenario data; payload embeds the derived role task assignments so an assistant device matches the master's delegation even if seed content changes.
- Ingredient check state includes checked flags and selected alternatives so the assistant sees the same ingredient selection.

### QR encoder (`src/lib/qr.ts`)

- Self-contained byte-mode QR encoder: data encoding, version selection, Reed-Solomon error correction, block interleaving, mask selection and SVG output.
- `encodeQrMatrix(text, options)` returns the module matrix; `renderQrSvg(text, options)` returns an SVG string with quiet zone and white background.
- Tested against known QR vectors and payload round-trips.

### Persistence (`src/lib/db.ts`)

- Bump the `kochcraft` database version and add the `assistantSessions` object store keyed by session key.
- Helpers `getAssistantSession`, `putAssistantSession`, `deleteAssistantSession` mirror the existing store pattern with in-memory fallback.
- Session key: `<roleId>:<scenarioHash>`, where the scenario hash is derived from the encoded payload so every role and scenario stays separate on a device.
- `useAssistantSession` hook loads and exposes update and reset helpers analogous to `useRecipeState`.
- `RecipeState.assistantCount` and `RecipeState.assistantAssignments` persist through `useRecipeState` and are shared with the time plan.

### Apps shell and routing (`src/App.tsx`)

- `/rezept/:id/assistenz` renders `AssistantsPage`.
- `/assistenz` renders `AssistantJoinPage`, reads the `d` query parameter through `useSearchParams` and shows either the join screen or the role view.
- `applyRolePlan` reconciles the embedded payload roles with the locally rebuilt plan so a device reproduces the master's assignment even when content heuristics differ.
- HashRouter keeps the route in the URL hash so the QR link is a plain hash link on the static host.

## Helpers and Components

- `src/lib/assistants.ts` — plan derivation, subtask splitting, processings vocabulary, scheduling, busy/waiting helpers, lane waits, handoffs and role naming.
- `src/lib/assistantPayload.ts` — payload encode/decode and validation.
- `src/lib/qr.ts` — self-contained QR matrix and SVG renderer.
- `src/lib/assistantScanner.ts` — camera lifecycle, `BarcodeDetector` feature detection and decode loop, cleanup.
- `src/lib/useProcessings.ts` — loads editable processings for plan derivation.
- `src/pages/AssistantsPage.tsx` — assistant count stepper, shared Gantt timeline with drag/select assignment and reset, role plan preview, per-role QR cards with QR code first and large display mode, entry to the chef role view.
- `src/pages/AssistantJoinPage.tsx` — join screen with scanner, manual paste and link fallback, or role view when a payload is present.
- `src/components/AssistantRoleView.tsx` — shared role view: header, START gate, timeline, task list with checks, substep instructions, timers, delivery markers and `Geliefert` controls.
- `src/components/AssistantPlanTimeline.tsx` — recipe lanes with a fixed and collapsible lane label column and horizontally scrolled axis and tracks, drag-and-drop assignment, busy/waiting bars, stacked sub-rows for overlapping task spans, delivery markers, collapsible group bars with nested substep segments and task/group role selectors; shared by the time plan and assistants setup.
- `src/lib/useTimelineViewport.ts` — shared timeline viewport state: 1×–16× zoom with anchor preservation, ResizeObserver viewport width measurement, non-passive wheel and pointer pinch zoom, pointer-drag panning that ignores draggable and interactive targets, panning state for the scroll container, and persisted collapsible lane label state that defaults collapsed on narrow screens.
- `src/lib/timelineTicks.ts` — dynamic axis ruler ticks derived from total minutes and pixels per minute, choosing labeled major intervals and unlabeled minor subdivisions from hours down to minutes with start or end anchoring.
- `src/components/AssistantQrScanner.tsx` — camera preview, scan state, German error states and cancel action.

## Screens and Interactions

- Recipe detail adds a flow link to the assistants setup and keeps the existing cooking flow unchanged.
- Recipe time plan lets the user add assistants, drag or select tasks onto lanes, inspect subtasks, start and delivery times and busy, free-wait and blocked-wait periods, and links into the assistants setup; assignments feed the assistant plan.
- Assistants setup shows the portion-aware role split with shared time plan overrides, lets the master change the assistant count, renders one QR card per role with scannable SVG and a fullscreen display, and offers `Als Chef starten` to open the chef role view on the same device. The shared Gantt legend, task pills, tooltips and bars label Arbeit, Warten (frei) and Warten (blockiert).
- Join screen explains the QR handoff in German, opens the camera on `QR-Code scannen`, keeps a manual link/payload field and notes that scanning with the phone camera works as a fallback. Invalid payloads show a German error and keep the fallback visible.
- Role view preview before START shows role name, participant list, ordered tasks, ingredients and timeline with deadlines. START sets `startedAt` and switches to the active view.
- Active role view shows the current and upcoming tasks, checkboxes, timers reusing `audio.ts`, `notifications.ts` and `useWakeLock.ts`, delivery markers for the role's own outputs and `Geliefert` buttons on dependent tasks waiting for another role.
- Timeline uses relative offsets from the device's own start and marks phase segments, task spans and handoff deadlines; it reuses styling conventions from `FlowGraph`.
- All visible text is German; screens are mobile-first and styled in `src/styles/global.css` with existing CSS custom properties for both themes.

## Persistence

- Assistant count and task assignments save into `RecipeState` through `useRecipeState`.
- Role sessions save into the `assistantSessions` IndexedDB store with in-memory fallback.
- Timers store absolute end timestamps so reloads and screen sleep preserve remaining time.
- Existing recipe state continues to provide portions, equipment, compiler selection, included sub-recipes and ingredient check-in choices.
