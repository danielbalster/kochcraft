# State: Menu

Status: implemented
Approval: pending user approval

## Menu-Wide Guests, Personal Variations and Preferences Extension

- Menus store a menu-wide guest list in a `Gäste & Essgewohnheiten` section at the top of the editor, with name, dietary flags (`vegan`, `vegetarian`, `halal`, `kosher`) and allergen tags from the editor database; guests can be added, renamed and removed with confirmation when used, and per-guest conflict summaries list conflicting menu dishes.
- Customizations reference a guest from the list; `Anpassungen pro Person` is the first section in entry settings, above the standard compiler variation, base recipes and reference photos.
- Each customization can carry its own compiler slot selection (personal variation) while the entry-level selection remains the standard variation for the plan; omission lists, labels and conflict checks use the guest's resolved recipe.
- Guest preference conflicts (allergens and dietary flags) are computed against each guest's resolved dish minus omitted ingredients and shown on customization cards, entry cards, the guest section, the plate-label overview, role cards and the shared role view.
- QR payload version 4 carries guests, guest references and personal compiler selections; versions 2 and 3 decode by migrating free-text person names into guests. Menus with legacy person names normalize to guests on load, and duplication clones guests and personal selections.
- The base Menu feature below is implemented and pending user approval.

## Current State

- Menus are managed at `/menue` with multiple named menus stored in the IndexedDB `menus` store; create, rename, duplicate, delete and summary cards with course/recipe counts, serving time and derived start-before-serving.
- The menu editor at `/menue/:id` manages ordered standard and custom courses, adds recipes through the dietary-filtered catalog picker, and configures each entry with portions, compiler selection and included sub-recipes without touching recipe state.
- The global scheduler resolves each entry through compiler and sub-recipe helpers, collects tasks with grouped preparation work steps, production rates and processings, derives global Chef and assistant roles, and schedules backwards from the serving anchor while respecting dependencies, rated producer/consumer pipelines, lane active time, full-span single-capacity equipment occupancy and equipment heat-up readiness. Activities distinguish busy work, free waiting (heating, resting and passive processes where the lane stays available for other work) and blocked waiting (handoffs, holding until serving or waits with no overlapping lane work); timeline bars, lane waits, pills, tooltips and legend show Arbeit, Warten (frei) and Warten (blockiert). Lead time, targeted advance tasks (preheating and ingredient states ending at their dependent step start) and holding waits are reflected in the plan. The timeline supports 1×–16× zoom via compact buttons at the right of the legend, mouse wheel and pinch, pointer-drag panning on the background, dynamic ruler ticks that resolve from hours down to minutes with scale, and keeps the lane labels fixed on the left while only the timeline moves; dragging bars or groups still assigns roles. The left lane description column collapses to a narrow colored-dot rail via a header toggle, defaults collapsed on narrow phone layouts and remembers the chosen state. Team role QR cards show the QR code first with role information below.
- When a serving clock time is set, the timeline axis, tooltips, task list, delivery and waiting labels, plan summary, role cards and shared role view show absolute clock times derived from serving (wrapping past midnight); without it the plan keeps relative serving offsets and the role view uses relative local-start times.
- Assistant roles can be renamed with real names in the menu editor and team setup; custom names are saved with the menu, shown in lanes, handoffs, role cards and role views, carried in the QR payload role names and filtered when the assistant count shrinks. Chef stays `Chef`.
- Solo mode uses a single Chef lane; the shared role view starts locally on the device with course/recipe grouped tasks, scaled ingredients, timeline with serving marker, check-offs, timers, alerts, wake lock, `Geliefert` handoffs and session resume.
- Team mode at `/menue/:id/assistenz` provides assistant count stepper, role previews, per-role QR cards with large display and local open actions. QR links use `#/menue/assistenz?d=<payload>` with a versioned compact payload covering menu name, serving time, courses, entry configuration, assistant count, role task assignments and task/role comments.
- Same-named preparation tasks and cooking steps inherit the `(Vorbereitung)` and `(Rezeptschritt)` disambiguation suffixes from the shared assistant plan.
- Grouped work steps, including multi-action cooking steps, are rendered as collapsible neutral Gantt frames with nested Unterschritte in their own busy or waiting style, moved, assigned, commented and handed off as a whole; grouped activity derives from substeps and overlapping task spans stack in sub-rows so bars never overlay. Custom comments per task/step and per role (Chef and assistants) are editable in the menu timeline task list, menu role section and team setup role cards, saved with the menu, shown in timeline tooltips, role cards and the shared role view, and carried through the QR payload so participant devices see the same notes.
- Per-person recipe customizations are attached to each menu entry with person name, ingredients to leave out from the resolved recipe, free-text special ingredients and note; the resulting `Teller-Label` appears on entry cards, in timeline tooltips and task list rows, on role cards and in the shared role view recipe groups, and a dedicated plate-label overview prints only the labels via its print action. Customizations are saved with the menu, cloned on duplication and carried in QR payload version 2.
- The menu join route offers the existing camera scanner, manual fallback and German payload errors, then rebuilds the menu plan with comments from payload and recipes and applies embedded role assignments.
- Recipe pages include `Zum Menü hinzufügen` for creating or choosing a menu and course; app navigation and the home page link to `/menue`.
- Targeted tests in `tests/menu.test.ts` cover solo coverage, team roles and overrides, backward serving alignment, lane/equipment conflicts, lane waits, three-state activity and heat-up readiness, payload round-trip and rejection, comment preservation and payload round-trip, per-person customization labels and payload round-trip, serve-time clock helpers including midnight wrap, custom assistant names through plan and payload, and applying payload role assignments.
- Type check, tests and production build pass.

## Open Questions

- Collect user feedback on menu scheduling details, equipment capacity assumptions and QR payload size with many recipes.

## Next Steps

- Review the menu-wide guest list, personal compiler variations, preference conflict warnings, section reordering and QR payload version 4 and approve the feature.
- Test menu planning, QR scanning and role sessions on real Android and iOS phones.
- Refine equipment capacity assumptions and holding-wait presentation based on user feedback.
