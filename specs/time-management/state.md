# State: Time Management

Status: implemented
Approval: pending user approval

## Current State

- Time plan screen with summary cards for total time, lead time, buffer and start-before-serving.
- Lead-time hint listing long advance preparation tasks with duration and target step.
- Compact horizontal flow graph with lanes for overlapping phases, axis ticks, concurrent pattern and phase legend; advance tasks such as preheating are reverse-scheduled from their target step and can sit inside the active timeline when no lead is needed.
- Assistant stepper in the time plan persists the assistant count with the recipe state; zero assistants keeps the phase graph, one or more assistants show Chef and assistant lanes.
- Preparation tasks and cooking steps with matching production rates pipeline so the consumer begins when the first item is ready and overlaps the producer;
- Preparation tasks and multi-action cooking steps with explicit Unterschritte or deterministic splitting via built-in German action verbs and editable `Processings` actions become one grouped work step with nested substeps; substeps are non-transferable instructions, not separate assignable tasks. Combined salt and pepper seasoning is normalized to `Würzen`.
- Lane timeline shows task bars and neutral group frames with nested substeps in their own busy or waiting style, collapsed into stacked sub-rows when task spans overlap so bars never overlay, collapse/expand controls, start and end times, busy work and process wait fills, handoff wait gaps, delivery deadline markers and a legend; groups move and assign only as a whole; grouped task activity and active minutes derive from their substeps. The shared timeline zooms from 1× to 16× via compact buttons at the right of the legend, mouse wheel or pinch, draws dynamic ruler ticks that resolve from hours down to minutes with scale, pans horizontally by dragging the background without interrupting draggable task bars and groups, and keeps lane labels fixed on the left while only the timeline moves. The left lane description column collapses to a narrow colored-dot rail via a header toggle, defaults collapsed on narrow phone layouts and remembers the chosen state.
- Preparation tasks and cooking steps that normalize to the same title are disambiguated with `(Vorbereitung)` and `(Rezeptschritt)` suffixes in bars, tooltips and the task list.
- Tasks and groups can be dragged between lanes or reassigned with a role selector; assignments persist and feed the shared assistant plan and QR payload.
- Non-concurrent cooking steps stay strictly ordered across sequential phases, so a delayed preparation step cannot overlap baking or serving steps; later phases start from the real end of the previous step.
- Automatic distribution reset restores derived role assignment.
- Processings reference entries carry editable action verbs and an optional activity type, and preparation Unterschritte are editable in the recipe editor with activity selectors.
- Activities distinguish busy work, free waiting (heating, resting and machine processes where another task can run) and blocked waiting (nothing else ready, handoffs and holding until serving). Heat-up tasks are waiting with zero active time, tool use waits for the tool heat-up to finish, and full-span equipment occupancy is enforced in the scheduler.
- The Gantt legend, task pills, tooltips and bar fills label Arbeit, Warten (frei) and Warten (blockiert).
- Navigation back to ingredients, forward to equipment selection and into the assistants QR setup.
- Targeted tests cover substep derivation, explicit Unterschritte, processings vocabulary, grouped work steps, whole-group assignments, scheduling, handoffs, waits, three-state activity classification and tool-readiness gating.

## Open Questions

- Collect user feedback on subtask splitting granularity and drag interaction on touch devices.

## Next Steps

- Review the time plan assistant lanes and approve the updated time management specification.
