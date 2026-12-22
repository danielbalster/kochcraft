# Tasks: Assistants

## Specification

- [x] Run questionnaire and record decisions.
- [x] Write all six feature documents.
- [x] Register the feature in `specs/README.md` and `HANDOVER.md`.

## Implementation

- [x] Extend types with assistant plan, payload, session, lane waits, preparation subtasks and `RecipeState.assistantCount` / `assistantAssignments`.
- [x] Implement `src/lib/assistants.ts` plan derivation, subtask splitting with processings, scheduling, lane waits, busy/waiting helpers, role naming and handoffs.
- [x] Implement `src/lib/assistantPayload.ts` versioned encode/decode and validation.
- [x] Implement `src/lib/qr.ts` self-contained QR encoder and SVG renderer with tests.
- [x] Add `assistantSessions` store and helpers in `src/lib/db.ts` and session hook.
- [x] Implement `src/lib/assistantScanner.ts` native camera scanner lifecycle.
- [x] Build `AssistantsPage` setup with count stepper, role preview and per-role QR display.
- [x] Build `AssistantJoinPage` with scanner, manual fallback and payload role view.
- [x] Build shared `AssistantRoleView` with START, task list, timeline, timers and `Geliefert`.
- [x] Wire routes and entry points in `App.tsx`, recipe detail and app navigation.
- [x] Add German styles for setup, QR, join screen, role view and timeline in both themes.
- [x] Share time plan assistant count and task assignments with the assistant plan and QR payload.
- [x] Add editor preparation subtasks and editable processing action verbs.
- [x] Add targeted tests for plan determinism, grouped substeps, processings, scheduling, waits, handoffs, payload codec and QR encoder.
- [x] Group preparation work steps with Unterschritte into one non-transferable task with nested substeps.
- [x] Render collapsible groups with whole-group drag and assignment in Gantt timelines and show substep instructions in role views.
- [x] Show the zoomable Gantt timeline with assignment and reset on the assistants setup page.
- [x] Lead each role QR card with the QR code and show role information below.
- [x] Run type check, tests and production build; update state and request user review.
- [x] Support preparation and step dependency edges in the shared assistant scheduler across lanes.
- [x] Disambiguate duplicate preparation and step titles with `(Vorbereitung)` and `(Rezeptschritt)` suffixes and add a targeted test.
- [x] Group multi-action cooking steps, render neutral group frames with busy/waiting substeps and normalize combined salt and pepper seasoning to `Würzen` with targeted tests.
- [x] Derive grouped task activity and active minutes from substeps, tighten pure wait matching and add a regression test.
- [x] Stack overlapping task spans in role lanes into sub-rows in the Gantt timelines and add a regression test.
- [x] Add `ProductionRate` to preparation tasks, cooking steps, assistant tasks and menu tasks with editor fields, normalization and validation.
- [x] Implement pipeline overlap in assistant and menu schedulers with first-item handoff deadlines and hard-dependency fallback.
- [x] Seed production rates broadly for countable batch items and add targeted scheduler, validation and content tests.
- [x] Copy explicit `dependsOnStepIds` onto assistant tasks and keep concurrent or explicitly dependent steps free from sequential phase offsets, with a regression test for parallel steps across sequential phases.
- [x] Chain non-concurrent steps across sequential phases in the assistant scheduler so delayed preparation cannot overlap later baking or serving steps; add a regression test.
- [x] Remove duplicated generic preparation tasks from the new salmon and German companion recipes so task timelines do not repeat ingredient preparation.
- [x] Add wheel and pinch zoom, pointer-drag panning on non-draggable timeline background and a fixed lane label column to the shared Gantt timeline.
- [x] Raise timeline zoom to 16×, move compact zoom controls into the legend row and draw zoom-dependent minute ruler ticks with dynamic major and minor intervals.
- [x] Make the left lane description column collapsible to a narrow colored-dot rail with a header toggle, defaulting collapsed on narrow phone layouts and persisted locally.

## Three-State Activity and Tool Readiness Addition

- [x] Add explicit `activity` metadata, normalization and editor selectors across task, step, variant, ingredient requirement and processing sources.
- [x] Implement intrinsic busy/waiting classification with zero active minutes for heating and resting and schedule-derived free/blocked waiting helpers.
- [x] Add equipment readiness dependencies and full-span equipment occupancy to the assistant scheduler.
- [x] Update timeline bars, substep styles, wait classes, pills, tooltips and legend to Arbeit, Warten (frei) and Warten (blockiert).
- [x] Add targeted tests for activity classification, blocked versus free waiting, heating lanes, tool readiness and equipment gating; run type check, tests and build.
