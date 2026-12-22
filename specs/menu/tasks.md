# Tasks: Menu

## Specification

- [x] Run questionnaire and record decisions.
- [x] Write all six feature documents.
- [x] Register the feature in `specs/README.md` and `HANDOVER.md`.

## Implementation

- [x] Extend types with menu, course, entry, global task, handoff, lane wait, role plan, payload and role session types.
- [x] Add `menus` and `menuRoleSessions` stores, helpers and hooks in `src/lib/db.ts`, `src/lib/useMenus.ts` and `src/lib/useMenuRoleSession.ts`.
- [x] Implement `src/lib/menus.ts` entry resolution, task collection, global role derivation, backward scheduling with lane and equipment constraints, waits, handoffs and role plan application.
- [x] Implement `src/lib/menuPayload.ts` versioned encode/decode and validation.
- [x] Build `MenusPage` with menu list, create, rename, duplicate and delete.
- [x] Build `MenuPage` with serving time, course and entry management, catalog picker, per-entry configuration, assistant count stepper, global timeline and task assignment list.
- [x] Build `MenuPlanTimeline` with negative serving offsets, drag-and-drop and selector assignment, busy/wait/holding bars and delivery markers.
- [x] Build `MenuAssistantsPage` with role previews, per-role QR cards and large display.
- [x] Build `MenuJoinPage` with scanner, manual fallback, payload errors and shared role view.
- [x] Build `MenuRoleView` with START, course/recipe grouped tasks, scaled ingredients, timeline, timers, alerts, wake lock, `Geliefert` and session resume.
- [x] Wire routes `/menue`, `/menue/:id`, `/menue/:id/assistenz` and `/menue/assistenz` in `App.tsx`.
- [x] Add navigation and home entry points and the `Zum Menü hinzufügen` action on recipe pages.
- [x] Add German styles for menu list, editor, global timeline, QR setup, join screen and role view in both themes.
- [x] Add targeted tests for backward scheduling, lane and equipment constraints, role assignment and overrides, payload codec and solo coverage.
- [x] Run type check, tests and production build; update state and request user review.
- [x] Inherit disambiguated preparation and step titles from the shared assistant plan in menu tasks.

## Comments Addition

- [x] Extend menu, task, plan, scenario and payload types with task comments and role comments.
- [x] Store and filter comments in menu plan derivation, scenario conversion and role plan application.
- [x] Encode and validate task and role comments in the compact QR payload.
- [x] Add task comment fields to the global timeline task list and role comment fields to the menu page and team setup role cards.
- [x] Display role comments and task comments in the shared menu role view.
- [x] Add styles and targeted tests for comment persistence and payload round-trip.
- [x] Run type check, tests and production build; update state and request user review.

## Timeline Zoom, Clock Times and Assistant Names Addition

- [x] Add serve-time parsing and absolute clock label helpers including midnight wrapping.
- [x] Add zoom controls and horizontal scrolling wrapper to the global timeline.
- [x] Lead team role QR cards with the QR code and show role information below.
- [x] Show absolute clock times in the timeline axis, tooltips, task list, delivery and waiting labels, plan summary, role cards and shared role view when a serving time is set.
- [x] Add custom assistant role names to the menu model, plan derivation and QR payload role names.
- [x] Add assistant name inputs to the menu editor and team setup role cards and filter removed roles on count shrink.
- [x] Duplicate menus with cloned comments and custom names.
- [x] Add styles and targeted tests for clock helpers and custom assistant names.
- [x] Run type check, tests and production build; update state and request user review.

## Per-Person Customizations and Dish Labels Addition

- [x] Add per-entry customization types, cloning and German label/detail helpers using resolved recipe ingredient names.
- [x] Add the customization editor to per-entry settings with person name, omit-ingredient checkboxes, special ingredients and note.
- [x] Show dish labels on entry cards, timeline tooltips and task list rows, assistant role cards and the shared role view.
- [x] Add the plate-label overview and print-only label printing on the menu page.
- [x] Carry customizations in the versioned QR payload (version 2) and rebuild them on participant devices.
- [x] Clone customizations when duplicating menus.
- [x] Add styles and targeted tests for customization labels and payload round-trip.
- [x] Run type check, tests and production build; update state and request user review.

## Menu-Wide Guests, Personal Variations and Preferences Addition

- [x] Add `MenuGuest` types, `Menu.guests`, guest-referenced customizations with personal compiler selections and guest fields in plan/scenario types.
- [x] Add guest cloning, normalization and legacy person-name migration helpers in `src/lib/menus.ts`.
- [x] Add per-guest recipe resolution, variation detail/label helpers and allergen/dietary conflict helpers using existing allergen and dietary libraries.
- [x] Add the `Gäste & Essgewohnheiten` section at the top of the menu editor and guest selection with preference conflict summaries.
- [x] Move `Anpassungen pro Person` to the top of entry settings and add guest picker, personal compiler variation controls and conflict warnings.
- [x] Show variation details and warnings on entry cards, timeline/task list, role cards, shared role view and the plate-label overview.
- [x] Bump the QR payload to version 4 with guests, guest references and personal variations; migrate versions 2 and 3 on decode.
- [x] Clone guests on menu duplication and clean up customizations when a guest is removed.
- [x] Add styles and targeted tests for guests, personal variations, conflict warnings, migration and payload round-trip.
- [x] Run type check, tests and production build; update state and request user review.
- [x] Group menu preparation work steps with Unterschritte and render them as collapsible, whole-group Gantt groups.
- [x] Honor explicit preparation and step dependency fields in menu backward scheduling.
- [x] Derive grouped task activity from substeps and stack overlapping task bars in the menu Gantt timeline into sub-rows.
- [x] Support production-rate pipelining and first-item handoff deadlines in the backward menu scheduler.
- [x] Add wheel and pinch zoom, pointer-drag panning on non-draggable timeline background and a fixed lane label column to the shared Gantt timeline.
- [x] Raise timeline zoom to 16×, move compact zoom controls into the legend row and draw zoom-dependent minute ruler ticks with dynamic major and minor intervals.
- [x] Make the left lane description column collapsible to a narrow colored-dot rail with a header toggle, defaulting collapsed on narrow phone layouts and persisted locally.

- [x] Carry explicit `activity` metadata on menu tasks and derive free versus blocked waiting states for tasks and lane waits.
- [x] Add equipment heat-up readiness dependencies for every task using an appliance and enforce full-span equipment occupancy including heating and passive process time.
- [x] Update menu timeline bars, substeps, lane waits, pills, tooltips and legend to Arbeit, Warten (frei) and Warten (blockiert).
- [x] Add targeted menu tests for heating activity, zero active time and tool readiness; run type check, tests and build.
