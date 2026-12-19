# State: Menu

Status: implemented
Approval: pending user approval

## Current State

- Menus are managed at `/menue` with multiple named menus stored in the IndexedDB `menus` store; create, rename, duplicate, delete and summary cards with course/recipe counts, serving time and derived start-before-serving.
- The menu editor at `/menue/:id` manages ordered standard and custom courses, adds recipes through the dietary-filtered catalog picker, and configures each entry with portions, compiler selection and included sub-recipes without touching recipe state.
- The global scheduler resolves each entry through compiler and sub-recipe helpers, collects tasks with preparation subtasks and processings, derives global Chef and assistant roles, and schedules backwards from the serving anchor while respecting dependencies, lane busy time and single-capacity shared equipment. Lead time, targeted advance tasks (preheating and ingredient states ending at their dependent step start) and holding waits are reflected in the plan. The timeline supports 1×–4× zoom with horizontal scrolling.
- When a serving clock time is set, the timeline axis, tooltips, task list, delivery and waiting labels, plan summary, role cards and shared role view show absolute clock times derived from serving (wrapping past midnight); without it the plan keeps relative serving offsets and the role view uses relative local-start times.
- Assistant roles can be renamed with real names in the menu editor and team setup; custom names are saved with the menu, shown in lanes, handoffs, role cards and role views, carried in the QR payload role names and filtered when the assistant count shrinks. Chef stays `Chef`.
- Solo mode uses a single Chef lane; the shared role view starts locally on the device with course/recipe grouped tasks, scaled ingredients, timeline with serving marker, check-offs, timers, alerts, wake lock, `Geliefert` handoffs and session resume.
- Team mode at `/menue/:id/assistenz` provides assistant count stepper, role previews, per-role QR cards with large display and local open actions. QR links use `#/menue/assistenz?d=<payload>` with a versioned compact payload covering menu name, serving time, courses, entry configuration, assistant count, role task assignments and task/role comments.
- Custom comments per task/step and per role (Chef and assistants) are editable in the menu timeline task list, menu role section and team setup role cards, saved with the menu, shown in timeline tooltips, role cards and the shared role view, and carried through the QR payload so participant devices see the same notes.
- Per-person recipe customizations are attached to each menu entry with person name, ingredients to leave out from the resolved recipe, free-text special ingredients and note; the resulting `Teller-Label` appears on entry cards, in timeline tooltips and task list rows, on role cards and in the shared role view recipe groups, and a dedicated plate-label overview prints only the labels via its print action. Customizations are saved with the menu, cloned on duplication and carried in QR payload version 2.
- The menu join route offers the existing camera scanner, manual fallback and German payload errors, then rebuilds the menu plan with comments from payload and recipes and applies embedded role assignments.
- Recipe pages include `Zum Menü hinzufügen` for creating or choosing a menu and course; app navigation and the home page link to `/menue`.
- Targeted tests in `tests/menu.test.ts` cover solo coverage, team roles and overrides, backward serving alignment, lane/equipment conflicts, lane waits, payload round-trip and rejection, comment preservation and payload round-trip, per-person customization labels and payload round-trip, serve-time clock helpers including midnight wrap, custom assistant names through plan and payload, and applying payload role assignments.
- Type check, tests and production build pass.

## Open Questions

- Collect user feedback on menu scheduling details, equipment capacity assumptions and QR payload size with many recipes.

## Next Steps

- Review the implementation and approve the feature.
- Test menu planning, QR scanning and role sessions on real Android and iOS phones.
- Refine equipment capacity assumptions and holding-wait presentation based on user feedback.
