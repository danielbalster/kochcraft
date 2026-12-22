# Spec: Time Management

## Purpose

Time management shows how a recipe fits into the user's schedule by combining a compact flow graph with key timings, and lets the user parallelize the recipe with assistants directly in the time plan.

## Goals

- Show a compact visual overview of concurrent and sequential phases.
- Show total active time, required advance lead time, buffer and when to start before serving.
- Make parallel work such as boiling potatoes while searing steak immediately understandable.
- Let the user add assistants directly in the time plan, see one lane per chef and assistant, and delegate tasks and work step groups by drag-and-drop or role selection.
- Show when each task can start and when it must be delivered to the next person, and highlight busy and waiting times.

## Scope

In scope: time summary cards, compact phase flow graph, phase legend, lead-time hint, assistant count control in the time plan, per-role lanes with task bars and grouped work steps with Unterschritten, subtitle derivation from preparation tasks and editable processings, group collapse and expand, drag-and-drop and select-based task and group assignment, start and delivery times, busy and waiting highlighting, shared task assignment persistence and assistant plan integration.

Out of scope: calendar integration, scheduling reminders, automatic timeline editing during cooking, and live inter-device sync.

## Functional Requirements

### Time summary

- The screen shows the recipe's total active cooking time.
- The screen shows the recipe's lead time, describing advance work such as soaking overnight.
- The screen shows the recipe's buffer time.
- The screen shows the time to start before serving, calculated as lead time plus total active time.
- Durations use German time labels, including hours and minutes where needed.

### Lead-time hint

- When a recipe has advance lead time or targeted advance tasks, the screen lists preparation tasks that require advance work together with their duration and target step.
- Without lead time, the summary indicates that no advance start is needed.

### Compact flow graph

- Without assistants, phases from the recipe timeline are plotted on a horizontal time axis.
- Each phase bar starts at its offset and spans its duration.
- Advance tasks such as preheating are placed backwards from their target step and appear as phase bars at that position, including inside the active timeline when no lead time is needed.
- Overlapping phases are placed on separate lanes so concurrent work is visible at the same time.
- Concurrent phases carry a visual pattern and a parallel label in the legend.
- The legend lists each phase with its name, duration and parallel marker where applicable.
- A time axis with labeled ticks shows the overall scale.

### Assistant delegation in the time plan

- A stepper in the time plan adds or removes assistants in addition to the chef, from zero assistants to the maximum assistant count, and persists the count with the recipe state.
- With zero assistants, the time plan keeps the phase flow graph and explains that assistants reveal tasks and groups with Unterschritten.
- With one or more assistants, the timeline shows one lane per participant: `Chef` plus the derived assistant roles.
- Preparation tasks and cooking steps with Unterschritten become one work step group. Explicit preparation Unterschritte from the recipe editor are used as authored; otherwise multi-action preparation tasks and cooking steps are split deterministically into action clauses using the editable `Processings` reference database and the built-in German cooking-action vocabulary. Applying salt and pepper together is always normalized to a single `Würzen` action.
- Unterschritte are special instructions for the whole work step. They are shown inside the group and cannot be assigned or transferred to another person individually.
- Work step groups collapse and expand in the Gantt timeline, showing the work step title and its nested Unterschritte when expanded. Group bars use a neutral frame while each nested Unterschritt is rendered in its own busy or waiting style. Overlapping task spans within a lane stack in sub-rows.
- The Gantt timeline zooms from 1× to 16× with compact buttons at the right end of the legend, the mouse wheel or a pinch gesture inside the control, keeping the time under the pointer or pinch center in place. Its axis draws a minute ruler with labeled major ticks and unlabeled minor ticks that resolve from hours down to minutes with scale. Dragging or pointing on the timeline background pans horizontally without interrupting draggable task bars and work step groups. The lane labels on the left stay fixed while only the timeline axis and tracks move and zoom. The lane description column can collapse into a narrow rail with only the colored lane dots, defaults collapsed on narrow phone layouts and remembers the choice.
- Groups are moved and assigned only as a whole; dragging or selecting a role moves the entire work step with all Unterschritte.
- Cooking steps and work step groups appear with title, start time, end time and activity state; preparation tasks and cooking steps that share a title are labeled `(Vorbereitung)` and `(Rezeptschritt)` to stay distinct.
- Explicit dependencies between preparation tasks and between steps are respected across lanes, including preparation tasks required by a step, on top of same-phase step order and ingredient handoffs.
- Preparation tasks and cooking steps with a production rate and matching item count pipeline: the consumer starts once the first item is ready and overlaps the producer while items arrive at the rated cadence.
- Every task shows when it can start and, when another participant depends on it, when it must be delivered to the next person.
- Tasks and groups can be dragged from one lane to another or reassigned through a role selector in the task list.
- Task assignments persist with the recipe state, drive the assistant plan, and are handed to the assistants QR payload so delegated work carries over to the role views.
- A reset action restores the automatic role assignment.

### Busy and waiting times

- Busy activity covers hands-on work such as peeling, cutting, stirring, mixing or cleaning.
- Waiting (free) activity covers passive time where the participant can do something else: preheating and appliance heat-up, baking, simmering, resting, proofing, soaking or machine processes. Waiting tasks do not reserve human lane availability, so other ready work can overlap them; they still occupy their appliance.
- Blocked waiting covers time where a participant waits and nothing else is ready, including delivery or handover gaps and holding until serving, and passive waits with no overlapping work in the same lane.
- Recipe items can declare explicit `activity` (`busy` or `waiting`); otherwise heating, resting and passive process verbs classify as waiting while active actions classify as busy. Generated heat-up tasks are waiting with zero active minutes.
- Appliances cannot be used before they are ready: every task using a tool waits for that tool's heat-up task to finish before starting.
- Busy, free waiting and blocked waiting portions of task bars, substep segments and lane wait gaps are visually distinct and labeled in the legend.
- Grouped work steps derive their busy or waiting state and active time from their substeps, so mixed steps keep active work time in scheduling.
- Overlapping task spans in a role lane are stacked on separate sub-rows so bars never overlay each other.
- Wait gaps name the dependency they wait for in their tooltip and task details.

### Navigation

- The screen links back to the recipe detail and ingredient check-in.
- The primary action continues to equipment selection.
- The screen links to the assistants setup for QR role handoff.

## Success Criteria

- Steak mit Kartoffeln shows the potato phase running in parallel with preparation, pan heating, searing and resting.
- Total, lead, buffer and start-before-serving values match the recipe definition.
- Recipes with overnight soaking show the lead-time hint and a start-before-serving value that includes the lead time.
- Adding assistants in the time plan shows a lane per chef and assistant with preparation work step groups and cooking steps.
- Moving a task or group to another lane updates the schedule, delivery times and wait gaps and persists across reloads; groups move as a whole.
- Busy work and waiting-for-process or waiting-for-handoff periods are visually distinguishable in both themes.
- The flow graph and lane timeline remain readable on narrow mobile screens and in both themes.
