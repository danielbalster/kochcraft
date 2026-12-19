# State: Menu

Status: implemented
Approval: pending user approval

## Current State

- Menus are managed at `/menue` with multiple named menus stored in the IndexedDB `menus` store; create, rename, duplicate, delete and summary cards with course/recipe counts, serving time and derived start-before-serving.
- The menu editor at `/menue/:id` manages ordered standard and custom courses, adds recipes through the dietary-filtered catalog picker, and configures each entry with portions, compiler selection and included sub-recipes without touching recipe state.
- The global scheduler resolves each entry through compiler and sub-recipe helpers, collects tasks with preparation subtasks and processings, derives global Chef and assistant roles, and schedules backwards from the serving anchor while respecting dependencies, lane busy time and single-capacity shared equipment. Lead time and holding waits are reflected in the plan.
- Solo mode uses a single Chef lane; the shared role view starts locally on the device with course/recipe grouped tasks, scaled ingredients, timeline with serving marker, check-offs, timers, alerts, wake lock, `Geliefert` handoffs and session resume.
- Team mode at `/menue/:id/assistenz` provides assistant count stepper, role previews, per-role QR cards with large display and local open actions. QR links use `#/menue/assistenz?d=<payload>` with a versioned compact payload covering menu name, serving time, courses, entry configuration, assistant count and role task assignments.
- The menu join route offers the existing camera scanner, manual fallback and German payload errors, then rebuilds the menu plan from payload and recipes and applies embedded role assignments.
- Recipe pages include `Zum Menü hinzufügen` for creating or choosing a menu and course; app navigation and the home page link to `/menue`.
- Targeted tests in `tests/menu.test.ts` cover solo coverage, team roles and overrides, backward serving alignment, lane/equipment conflicts, lane waits, payload round-trip and rejection, and applying payload role assignments.
- Type check, tests and production build pass.

## Open Questions

- Collect user feedback on menu scheduling details, equipment capacity assumptions and QR payload size with many recipes.

## Next Steps

- Review the implementation and approve the feature.
- Test menu planning, QR scanning and role sessions on real Android and iOS phones.
- Refine equipment capacity assumptions and holding-wait presentation based on user feedback.
