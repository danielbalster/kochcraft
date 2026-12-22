# User Story: Assistants

## US-1: Split the work into roles

As a master chef, I want to choose how many people assist me and see how the app divides the recipe into roles and parallel tasks, so that everyone knows what to do before we start.

Acceptance criteria:
- The recipe flow links to the assistants setup for the current recipe.
- The setup reflects the selected portions, equipment, compiler selection, sub-recipes and ingredient check-in choices.
- Increasing or decreasing the assistant count updates a deterministic role plan with typical role names and complete task coverage.
- Each role preview lists its ordered tasks with durations and ingredients.

## US-2: Hand each helper their role via QR

As a master chef, I want a QR code for each role that carries the full scenario, so that every helper opens exactly their part of the recipe on their phone without any setup or sync.

Acceptance criteria:
- Each role card shows a scannable QR link to `#/assistenz?d=<payload>` and can be shown large for scanning or photographing.
- Scanning the code with the in-app scanner or the phone camera app opens that role's view with the same dish, portions, equipment and ingredients as the master.
- Invalid or outdated links show a German error and keep the join fallbacks available.

## US-3: Join with the phone camera

As a helper, I want to scan the master's QR code with the app's camera widget, so that I do not have to type a link.

Acceptance criteria:
- The join screen at `/assistenz` offers `QR-Code scannen` and opens the rear camera.
- Where `BarcodeDetector` is available, a decoded QR code opens the role view and the camera stops.
- When the camera or decoder is unavailable or denied, a German explanation appears with manual paste and phone-camera fallback.

## US-4: Work through a focused role view

As a participant, I want to press START on my device and work through my tasks with a timeline, timers and delivery deadlines, so that I can focus on my part in parallel with the others.

Acceptance criteria:
- START begins a local session on the device and timelines and deadlines are shown relative to that start.
- Tasks show instruction, scaled ingredient amounts, prep form, equipment and duration.
- Check-offs, local start, delivered confirmations and running timers survive reloads.
- Timed tasks and background timers alert visually, acoustically and by vibration, extend by one minute and keep the screen awake.

## US-5: Confirm deliveries between roles

As a waiting participant, I want to see which tasks depend on another role and press `Geliefert` once the item arrives, so that the parallel work stays coordinated without any network sync.

Acceptance criteria:
- Derived handoffs show the delivering role and planned delivery time on the waiting task.
- Pressing `Geliefert` locally marks the dependency satisfied and unlocks the waiting task visually.
- The delivering role sees the matching delivery marker and deadline on its own timeline and task list.
- No network connection or cross-device signal is required at any point.

## US-6: Refine delegation from the time plan

As a master chef, I want to split preparation tasks into subtasks and assign tasks to assistant lanes in the recipe time plan so that the QR role views and handoffs match my kitchen delegation.

Acceptance criteria:
- Preparation tasks become assignable subtasks using explicit recipe subtasks or editable processings actions.
- Assigning a task in the time plan updates the assistant plan roles, task order, handoff deadlines and QR payload.
- Busy work, process waits and handoff waits are visible on the timeline and in the shared role timeline.
- Recipe authors can edit preparation subtasks and processing action verbs in the recipe editor.

## US-9: Grouped substeps in the Gantt timeline

As a participant, I want work steps with Unterschritten displayed as collapsible groups so that the timeline stays organized and each group is delegated as a whole.

Acceptance criteria:
- Work step groups render with collapse/expand controls and nested Unterschritte segments.
- Unterschritte cannot be dragged or assigned separately; only the group has a role selector.
- Dragging a group moves all Unterschritte together.
- Role views list Unterschritte under the work step as instructions.

## US-10: Distinguish same-named preparation tasks and steps

As a participant, I want a preparation task and a cooking step with the same recipe title to be labeled by kind, so that I can tell them apart in timelines, task lists and role views.

Acceptance criteria:
- A preparation task and a cooking step with the same normalized title appear as `<title> (Vorbereitung)` and `<title> (Rezeptschritt)`.
- Tasks with unique titles keep their recipe titles unchanged.
- Task ids, role assignments and handoff keys stay unchanged.


## US-11: Non-overlapping task bars in role lanes

As a participant, I want overlapping task spans in my role lane stacked on separate rows and grouped work steps to count their active work time, so that no task bar overlays another action in the timeline.

Acceptance criteria:
- Grouped work steps with busy substeps and passive wait phrases reserve their active work time in lane scheduling.
- Overlapping task spans in the same role lane are rendered in separate sub-rows and never overlay each other.


## US-13: Navigate the Gantt timeline quickly

As a planner, I want to zoom and pan the shared Gantt timeline directly so that I can inspect dense plans without losing the role labels.

Acceptance criteria:
- Zooming from 1× to 16× works with the compact zoom buttons at the right end of the legend, mouse wheel and pinch inside the timeline control, keeping the time under the pointer or pinch center in place.
- The timeline axis draws ruler-like major and minor minute ticks that resolve dynamically from hours down to minutes with the zoom scale.
- Dragging the timeline background pans it horizontally, while dragging a task bar or work step group still assigns the role.
- The lane labels on the left stay fixed and only the timeline axis and tracks move and zoom.
- The lane description column collapses to a narrow colored-dot rail to free timeline width, especially on phones, and remembers the chosen state.

## US-12: Pipeline repeated items with production rates

As a participant, I want batch-like tasks such as a Panierstraße to produce items at a rate so that frying can begin as soon as the first schnitzel is ready.

Acceptance criteria:
- Rated producer and consumer tasks overlap when their item counts match, and the handoff deadline is the first-item delivery at consumer start.
- When rates or item counts do not match, the consumer keeps the full dependency on the producer.
- The recipe editor authors and validates the rate, and the duration matches setup plus item count times minutes per item.


## US-14: See free and blocked waiting and appliance readiness

As a participant, I want to know whether a waiting period leaves room for other work and whether a tool is ready yet, so that I use my time well and never start on an appliance before it is ready.

Acceptance criteria:
- Heating, preheating, resting and passive process tasks appear as waiting with no busy time and do not block the participant lane.
- Other tasks can be scheduled and shown overlapping a waiting period; waiting without overlapping work or on a delivery is marked blocked.
- The legend, task pills and tooltips distinguish Arbeit, Warten (frei) and Warten (blockiert).
- A task using an appliance starts only after the appliance heat-up task has finished, and shared appliances do not overlap in the plan.
- Recipe authors can explicitly set an activity of busy or waiting on ingredients, preparation tasks, subtasks, steps, variants and processings.
