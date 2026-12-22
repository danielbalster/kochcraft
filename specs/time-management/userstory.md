# User Story: Time Management

## US-1: See the whole timing at a glance

As a home cook, I want total time, lead time, buffer and start time summarized so that I can plan when to begin.

Acceptance criteria:
- The summary shows total time, lead time, buffer and start-before-serving.
- Start-before-serving includes the lead time.
- Durations are formatted in German.
- Recipes without advance work indicate that no lead time is needed.

## US-2: Understand parallel work

As a home cook, I want to see which tasks run at the same time so that I can cook efficiently without stress.

Acceptance criteria:
- Concurrent phases appear on separate lanes in the flow graph.
- A legend names each phase with its duration.
- Parallel phases are marked visually and labeled as parallel.
- A time axis provides a sense of scale.

## US-3: Know what advance work is required

As a home cook, I want to see why a recipe needs lead time so that I can prepare in time.

Acceptance criteria:
- Recipes with long advance tasks show a lead-time hint.
- The hint names the task and its duration.
- Without long advance tasks, no lead-time hint is shown.

## US-4: Continue through the flow

As a home cook, I want clear previous and next actions so that I can move between check-in, time plan and equipment.

Acceptance criteria:
- A back action returns to ingredient check-in.
- A primary action continues to equipment selection.

## US-5: Add assistants in the time plan

As a master chef, I want to add assistants directly in the Zeitplan so that I see one lane per participant and the recipe's subtasks without leaving the timeline.

Acceptance criteria:
- A stepper adds or removes assistants starting from zero.
- With zero assistants the phase flow graph stays visible.
- With one or more assistants the timeline shows one lane each for Chef and the assistant roles.
- Preparation tasks appear as subtasks that can run in parallel, such as peeling and cutting.
- Preparation tasks and cooking steps with the same title are distinguished by `(Vorbereitung)` and `(Rezeptschritt)` labels.

## US-6: Delegate tasks by drag and assign

As a master chef, I want to drag tasks to an assistant lane or select their role so that I can balance the parallel work.

Acceptance criteria:
- Task bars can be dragged from one lane to another.
- Every task can be reassigned through a role selector.
- Reassignment updates start times, handoffs and wait gaps immediately.
- Assignments persist and carry over into the assistant roles and QR handoff.
- Automatic distribution can be restored.

## US-7: See start, delivery and waiting times

As a participant, I want tasks to show when they start, when they must be delivered and where time is busy or waiting, so that I know when to hand over or wait.

Acceptance criteria:
- Each task shows its start time and end time.
- Delivering tasks show the delivery deadline and receiving role.
- Busy work, free waiting where another task can run, and blocked waiting where nothing else is ready are visually distinct on task bars and substeps.
- Preheating and resting periods appear as free waiting and leave the participant lane available for other tasks; heating tasks carry no active minutes.
- Gaps waiting for a delivery or handover are highlighted as blocked unless another task overlaps them and are explained in the tooltip.
- A legend labels busy work, free waiting, blocked waiting and delivery deadlines.

## US-9: Navigate the Gantt timeline

As a planner, I want to zoom and pan the Gantt timeline directly so that I can inspect dense plans while keeping the lane labels visible.

Acceptance criteria:
- The timeline zooms from 1× to 16× with compact buttons at the right end of the legend, the mouse wheel or a pinch gesture inside the control, keeping the time under the pointer or pinch center in place.
- The timeline axis draws ruler-like labeled major ticks and unlabeled minor ticks that resolve dynamically from hours down to minutes with the zoom scale.
- Dragging or pointing on the timeline background pans horizontally, while dragging a task bar or work step group still assigns the role.
- Lane labels on the left stay fixed and only the timeline axis and tracks move and zoom.
- The lane description column collapses to a narrow colored-dot rail to free timeline width, especially on phones, and remembers the chosen state.

## US-8: Work steps with Unterschritten as collapsible groups

As a participant, I want a work step with Unterschritten to appear as one group in the Gantt timeline so that I see my whole task and its instructions without separately delegated pieces.

Acceptance criteria:
- A work step with Unterschritten is shown as a group bar with its nested Unterschritte when expanded.
- Groups can be collapsed and expanded.
- Unterschritte cannot be assigned or transferred to another person; they are special instructions for the whole work step.
- Dragging or assigning a group moves the whole group with all Unterschritte.
- Task list and role views show Unterschritte as instructions under the work step and only offer one role selector for the group.
