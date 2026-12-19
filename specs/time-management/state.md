# State: Time Management

Status: implemented
Approval: pending user approval

## Current State

- Time plan screen with summary cards for total time, lead time, buffer and start-before-serving.
- Lead-time hint listing long advance preparation tasks with duration and target step.
- Compact horizontal flow graph with lanes for overlapping phases, axis ticks, concurrent pattern and phase legend; advance tasks such as preheating are reverse-scheduled from their target step and can sit inside the active timeline when no lead is needed.
- Assistant stepper in the time plan persists the assistant count with the recipe state; zero assistants keeps the phase graph, one or more assistants show Chef and assistant lanes.
- Preparation tasks become subtasks via explicit editable recipe subtasks or deterministic splitting with built-in German action verbs and editable `Processings` actions.
- Lane timeline shows task bars with start and end times, busy work and process wait fills, handoff wait gaps, delivery deadline markers and a legend.
- Tasks can be dragged between lanes or reassigned with a role selector; assignments persist and feed the shared assistant plan and QR payload.
- Automatic distribution reset restores derived role assignment.
- Processings reference entries carry editable action verbs and preparation subtasks are editable in the recipe editor.
- Navigation back to ingredients, forward to equipment selection and into the assistants QR setup.
- Targeted tests cover subtask derivation, explicit subtasks, processings vocabulary, assignments, scheduling, handoffs, waits and busy/waiting classification.

## Open Questions

- Collect user feedback on subtask splitting granularity and drag interaction on touch devices.

## Next Steps

- Review the time plan assistant lanes and approve the updated time management specification.
