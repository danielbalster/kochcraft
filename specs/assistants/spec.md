# Spec: Assistants

## Purpose

Assistants let a master chef and several helpers cook one recipe in parallel in the same kitchen. The app splits the recipe into typical kitchen roles, hands each helper a focused role view on their own phone through a QR code, and coordinates tasks, timers and derived handoffs without any inter-device sync.

## Goals

- Let the master chef configure how many people assist and see the resulting role split before cooking starts.
- Derive typical kitchen roles and parallel work lanes automatically from the recipe's preparation tasks, phases, steps and equipment.
- Turn preparation work steps with explicit or derived Unterschritte into grouped, non-transferable tasks using editable `Processings` actions.
- Let the user refine the role assignment in the recipe time plan through drag-and-drop or role selection and carry those assignments into the role plan and QR payload.
- Hand each participant their exact role view via a scannable QR link that carries the full cooking scenario.
- Start each participant locally on their own device, with a role-focused task list, timeline, timers and delivery deadlines.
- Make dependencies between roles visible and confirmable with a `Geliefert` action while keeping the kitchen workflow completely offline and sync-free.

## Scope

In scope: assistant count selection, automatic role assignment, timeline drag-and-drop and role-select overrides shared with the time plan, grouped preparation work steps with non-transferable Unterschritte derived with editable processings, derived handoff dependencies, self-contained QR generation per role, in-app camera QR scanning with fallback input, full scenario payload in the QR link, participant join route, shared chef and assistant role view with local START, timeline with delivery times, task check-off, timers and alerts, local persistence and resume, entry points from recipe detail and app navigation.

Out of scope: real-time inter-device sync or websockets, backend services or accounts, cross-device notifications or presence, manual free-form role naming, push messages between phones, voice control, appliance control, and multi-recipe sessions.

## Functional Requirements

### Setup and role split

- The recipe flow offers an entry point to the assistants setup at `/rezept/:id/assistenz`.
- The setup uses the current recipe scenario: recipe id, portions, selected equipment, compiler selection, included sub-recipes and ingredient check-in choices including alternatives.
- The master sets the number of assistants with a stepper. Assistants assist in addition to the master chef, who always takes part as `Chef`.
- The app derives a deterministic plan from the recipe:
  - The merged preparation checklist (explicit tasks plus generated heat-up and ingredient requirement tasks) and all cooking steps become assignable tasks.
  - Preparation tasks with explicit Unterschritte or deterministic action clauses derived from the recipe text, the built-in German cooking-action vocabulary and the editable `Processings` reference database form one work step task with nested `substeps`; Unterschritte are special instructions for the whole work step and are not separately assignable or transferable.
  - Tasks and work step groups are grouped into typical role lanes such as `Vorbereitung`, `Herd`, `Ofen`, `Beilage` or `Sauce`, based on phase, equipment, concurrent flags and task content.
  - Every task is assigned to exactly one role. The master keeps the primary cooking sequence and finishing work; assistants take parallel preparation and side work.
  - When a preparation task and a cooking step normalize to the same title, the plan disambiguates them with `(Vorbereitung)` and `(Rezeptschritt)` suffixes so timelines, task lists and role views show distinct labels.
  - Work is balanced across the available role count. When fewer roles are needed than assistants selected, remaining roles receive meaningful sharing of prep and side tasks instead of staying empty.
  - Assistant role names derive from their lane; fallback names are `Assistenz 1`, `Assistenz 2` and so on.
  - Task assignments made in the recipe time plan override the automatic role split and are respected by the assistant plan and QR payload.
  - A scheduler computes task start offsets from recipe timing, ingredient and phase dependencies, lane availability and active time; passive process waits do not block a lane; advance tasks with a target step (such as preheating before the oven step) are placed backwards from that step start.
  - Tasks with a production rate (`itemCount`, `minutesPerItem`, optional `setupMinutes`) pipeline producer and consumer tasks: the consumer may start once the producer's first item is ready and runs alongside the producer while items arrive at the producer rate. Handoffs carry the first-item deadline; unmatched rates or item counts fall back to a hard dependency.
  - Activities distinguish `busy` hands-on work, `waiting` passive time where the participant can do other work (preheating, baking, machine processes, resting, proofing, soaking) and `blocked` waiting where nothing else is ready, such as handoff gaps, holding until serving or a passive wait with no overlapping lane work.
  - Heating and preheating tasks are waiting with zero active minutes, so they reserve the appliance but not the human lane. Every task using an appliance waits for that appliance's heat-up task to finish before starting, and shared equipment occupancy spans full task spans including heating and passive process time.
  - Recipe items carry an optional explicit `activity` (`busy` or `waiting`); otherwise heating, resting and passive process keywords classify as waiting while cutting, stirring and other active work classify as busy.
  - Group tasks derive their activity and active time from their substeps, so mixed work steps with a passive phrase such as cooling or simmering keep their active work time and reserve lane availability.
  - Overlapping task spans within a role lane are stacked in sub-rows in the Gantt timeline so task bars never overlay each other.
- The setup preview shows each role with its name and ordered task list, including durations and ingredients, before anything is started.
- The setup displays the shared Chef and assistant timeline as a zoomable, horizontally scrollable Gantt view with drag-and-drop and role-select assignment, collapsible work step groups whose Unterschritte are nested instructions with their own busy or free/blocked waiting style inside a neutral group frame, stacked sub-rows for overlapping task spans, delivery markers and a reset to automatic assignment, matching the menu editor timeline. Combined salt and pepper seasoning is normalized to `Würzen` in derived Unterschritte.
- The shared Gantt timeline zooms from 1× to 16× with compact buttons at the right end of the legend, the mouse wheel or a pinch gesture inside the control while keeping the time under the pointer or pinch center in place. Its axis draws a minute ruler with labeled major ticks and unlabeled minor ticks that resolve from hours down to minutes with scale. Dragging or pointing on the timeline background pans horizontally, while dragging task bars and work step groups keeps assigning roles; the lane labels on the left stay fixed and only the timeline axis and tracks move and zoom. The lane description column can collapse into a narrow rail with only the colored lane dots, defaults collapsed on narrow phone layouts and remembers the choice.
- Each role QR card shows the QR code first with the role information and task list below.

### QR code and scenario payload

- The master generates one QR code per role, including the chef role, and can show each code large enough to scan or photograph.
- The QR link points to the same app origin with the assistant route and a compact payload: `#/assistenz?d=<payload>`.
- The payload embeds the full scenario in a versioned compact format: recipe id, portions, selected equipment, compiler selection, included sub-recipes, ingredient check-in state, assistant count, role id and the derived plan with roles and task assignments. Recipe content, explicit preparation subtasks and processings stay referenced by id and are rebuilt together with tasks and handoffs on the receiving device, so the role assignment from the time plan and setup is reproduced.
- The QR generation runs entirely in the browser through a self-contained encoder in `src/lib/qr.ts` without an external dependency.
- QR codes use a readable error correction level and quiet zone and render reliably in both themes on a white background.
- Opening a QR link validates the payload and shows a German error message when the link is invalid, incomplete or references a missing recipe.

### QR scanning and joining

- The join route `/assistenz` without a payload shows a German join screen with an in-app QR scanner and manual fallback.
- The in-app scanner opens the rear phone camera and decodes QR codes with the browser's native `BarcodeDetector` where available.
- The scanner stops the camera stream after a successful scan and releases it on cancel or unmount.
- When the camera or `BarcodeDetector` is unavailable, denied or fails, the screen explains the issue in German and offers manual paste of the QR link or payload and opening the link through the phone's camera app.
- A scanned or opened link leads directly to the matching role view.

### Role view and local start

- Every participant sees the same shared role view for their own role: recipe title, portion count, their role name, the participant role list and their assigned tasks.
- Before starting, the role view shows the role's tasks, ingredients and timeline as a preview with a large START action.
- Each device starts its own session when START is pressed. No shared clock or sync exists; timelines, deadlines and timers are shown relative to that device's own start.
- Opening the role view again resumes the stored session with the same start time, checked tasks, delivered confirmations and running timers.

### Tasks, ingredients and timeline

- Assigned preparation work steps and cooking steps appear in planned order with title, German instruction, tests carried from the source step or task, duration, ingredient amounts scaled to the selected portions with prep form, and required equipment. Grouped work steps list their Unterschritte as special instructions for the whole step.
- The role view includes a timeline showing the role's tasks across the recipe phases, when each task should be finished and when a delivery is due to another role.
- Task start offsets and handoff deadlines follow the shared scheduler, including grouped preparation and cooking work steps assigned as a whole and explicit preparation-to-preparation, step-to-step and step-to-preparation dependencies across lanes.
- Every task has a check-off control; checked tasks are saved and visibly marked.
- Timed steps and background timers run like in cooking mode with an absolute end timestamp, a one-minute extension, visual expired state, acoustic and vibration alerts, system notification when permitted and wake lock while active.
- The next task and upcoming delivery deadlines are visible while working through the lane.

### Derived handoffs and `Geliefert`

- The app derives handoffs from the plan: when a task in one role depends on an ingredient or task prepared by another role, the dependent task is marked as waiting on that role.
- The waiting role sees a `Geliefert` button on the dependent task or ingredient with the expected delivering role and the planned delivery time.
- Pressing `Geliefert` records a local acknowledgement that the item has been handed over and marks the dependency satisfied so the waiting task can proceed.
- The delivering role sees a matching delivery marker in its own task list and timeline at the planned handoff time.
- Because there is no inter-device sync, confirmations are local to each device and serve as a shared mental model in the same kitchen.

### Persistence

- Master setup values (assistant count) and task-role assignments are stored with the recipe state and shared with the recipe time plan.
- Each role session stores its encoded scenario, role, local start time, checked tasks, delivered confirmations and timers in IndexedDB and restores on reload.
- The feature works offline after the app has loaded.

## Success Criteria

- Selecting a recipe and an assistant count produces a clear, balanced role plan with typical role names, grouped preparation work steps with Unterschritten and complete task coverage.
- Tasks delegated in the recipe time plan appear in the matching role and in the QR role views with the same start and delivery times.
- Each role can be opened on a phone by scanning its QR code in the app or via the phone camera app, showing the same dish, portions, equipment, compiler choices and ingredients as the master.
- The camera scanner works in browsers with `BarcodeDetector` and degrades cleanly to manual input elsewhere.
- Each participant can press START independently, work through a focused task list with timeline, timers and alerts, and resume after reload.
- Dependent tasks show `Geliefert` with the delivering role and planned time; confirming updates the local role view.
- All user-facing labels, instructions and errors are German and the screens stay usable on a mobile phone in both themes.
