# State: Assistants

Status: implemented
Approval: pending user approval

## Current State

- Recipe detail links to the assistants setup at `/rezept/:id/assistenz` and the header links to the join screen at `/assistenz`.
- The recipe time plan adds assistants, shows Chef and assistant lanes, groups preparation and multi-action cooking work steps with explicit or derived Unterschritte and lets the user drag or select tasks and groups onto roles; group substeps are instructions only with their own busy or waiting style inside a neutral group frame, combined salt and pepper seasoning is normalized to `Würzen`, and assignments and assistant count persist in recipe state and feed the assistant plan.
- The app derives deterministic typical roles (`Chef`, `Vorbereitung`, `Beilage`, `Ofen`, `Sauce`, fallback `Assistenz N`) with shared scheduling, dependency-driven start offsets, handoff deadlines and busy/process/handoff waiting times; explicit step dependencies are carried through to the plan, concurrent and explicitly dependent steps are scheduled by the dependency graph rather than sequential phase metadata, non-concurrent steps stay ordered across sequential phases even when an earlier step is delayed by lane occupancy, preparation tasks with a target step (preheating, ingredient states) are placed backwards from that step start; grouped tasks derive activity and active minutes from their substeps, and overlapping task spans in a role lane stack in sub-rows so bars never overlay. Production rates pipeline consecutive rated tasks with matching item counts, allowing consumers to start at first-item readiness with first-item handoff deadlines.
- Duplicate task titles across preparation tasks and cooking steps are disambiguated with `(Vorbereitung)` and `(Rezeptschritt)` suffixes across assistant, time plan and menu views.
- The setup shows the assistant count stepper, the shared zoomable Gantt timeline with collapsible work step groups, nested substeps, whole-group drag/select assignment and reset, role preview honoring time plan assignments, and per-role QR cards that lead with the QR code and show role information below, with large display and per-role actions to open a role on the same device. The shared Gantt timeline zooms from 1× to 16× via compact buttons at the right of the legend, mouse wheel or pinch, draws dynamic ruler ticks that resolve from hours down to minutes with scale, pans horizontally by dragging its background without interrupting draggable task bars or groups, and keeps lane labels fixed on the left while only the timeline moves. The left lane description column collapses to a narrow colored-dot rail via a header toggle, defaults collapsed on narrow phone layouts and remembers the chosen state.
- A self-contained byte-mode QR encoder generates SVG codes for the full scenario payload with plan role assignments, ingredient choices and alternatives; payloads stay compact across the seed recipes.
- The join screen offers an in-app camera scanner using `getUserMedia` and native `BarcodeDetector`, with German error guidance, manual link paste and phone camera fallback.
- The shared role view provides local START, role overview, relative timeline with task bars and delivery markers, task list with scaled ingredients and alternatives, check-offs, step and background timers, alerts, notifications, wake lock, `Geliefert` confirmations and local session persistence.
- Assistant session state stores payload scenario hash, role, start time, completed tasks, delivered handoffs, step timer and background timers in the `assistantSessions` IndexedDB store; assistant count and task assignments save in recipe state.
- Activities distinguish busy work, free waiting (heating, resting and passive processes that leave the lane free for other tasks) and blocked waiting (nothing else ready, handoffs and holding waits). Heating tasks have zero active minutes, every task using an appliance waits for its heat-up task, and equipment occupancy covers full spans in the scheduler. Timeline bars, substeps, lane waits, pills, tooltips and the legend use Arbeit, Warten (frei) and Warten (blockiert).
- Targeted tests cover plan determinism, role filling, grouped substeps/processings, whole-group assignments, scheduling, waits, three-state activity, tool readiness, handoffs, payload codec and QR matrix output.
- Type check, tests and production build pass.

## Open Questions

- Collect user feedback on subtask granularity, processings vocabulary and mobile scanner behavior after testing on real phones.

## Next Steps

- Test QR scanning, role views and delegated timeline assignments on Android Chrome and iOS Safari devices.
- Refine processing action verbs and split heuristics based on recipe feedback.
