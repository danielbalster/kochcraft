# User Story: Menu

## US-1: Compose a menu

As a home cook, I want to compose a named menu from recipes arranged by course, so that I can plan a complete multi-course meal.

Acceptance criteria:
- `/menue` lists saved menus and allows creating, renaming, duplicating and deleting them.
- Standard courses such as Vorspeise, Salat, Hauptgang and Dessert are offered, and custom courses can be added and reordered.
- Recipes are added to a course through the catalog picker with search and the active dietary filters.
- Entries can be reordered, moved between courses and removed; the menu persists across reloads.

## US-2: Configure each menu recipe

As a home cook, I want to set portions and compiler choices per menu recipe, so that each course matches my plan without changing the recipe itself.

Acceptance criteria:
- Each entry stores its own portions and, where applicable, compiler selection and included sub-recipes.
- The menu preview and scheduler use the entry's compiled recipe.
- Changing an entry's configuration updates the plan.
- The recipe's own saved flow state is not overwritten.

## US-3: Global backwards timeline

As a home cook, I want one timeline across all menu recipes backwards from the serving time, so that I know when to start and what runs in parallel.

Acceptance criteria:
- All entries finish their final active work at serving time; lead-time work is placed earlier.
- Dependencies, participant lanes and shared single-capacity equipment do not conflict; tools are used only after their heat-up task has finished and shared equipment never overlaps over its full span.
- The plan shows start-before-serving, busy work, free waiting where another task can run, and blocked waiting where nothing else is ready, with negative offsets to serving and clock times when a serving time is set.
- Changing serving time, entries or assignments recomputes the schedule immediately.

## US-4: Cook the menu alone

As a home cook without helpers, I want a single Chef lane with all tasks, timers and check-offs, so that I can follow the whole menu from one device.

Acceptance criteria:
- Without assistants the plan shows one Chef lane covering every task of every course.
- Starting opens the shared role view as Chef with tasks grouped by course and recipe.
- Tasks show instructions, scaled ingredients, equipment and duration; check-offs and timed tasks work with alerts and wake lock.
- The session resumes after reload, and entries link to their individual recipe flows.

## US-5: Delegate the menu to assistants

As a master chef, I want to split the menu work across Chef and assistant roles and adjust assignments, so that the team shares the workload across all courses.

Acceptance criteria:
- An assistant count stepper adds up to the maximum number of assistants, with deterministic balanced roles across the whole menu.
- The global timeline shows Chef and assistant lanes with busy and waiting times.
- Tasks and work step groups can be dragged between lanes or reassigned by selector; groups with Unterschritten collapse and expand and move only as a whole, and assignments persist and drive handoffs and the QR payload.
- Reset restores the automatic assignment.

## US-6: Hand each role a QR code

As a master chef, I want a QR code per role with the full menu scenario, so that every helper opens exactly their part of the menu on their phone without setup or sync.

Acceptance criteria:
- Each role card shows a scannable QR link to `#/menue/assistenz?d=<payload>` and can be shown large.
- Scanning in the app or with the phone camera opens the role view with the same menu, entries, portions and assignments as the master.
- Invalid, incomplete or outdated links show a German error and keep manual fallback options available.
- The join screen works with the in-app scanner, manual paste and phone-camera fallback like in Assistants.

## US-7: Work through a menu role view

As a participant, I want to press START on my device and work through my menu tasks with timeline, timers and delivery confirmations, so that the team stays coordinated offline.

Acceptance criteria:
- START begins a local session; timeline, deadlines and serving marker are shown relative to that start.
- Tasks appear grouped by course and recipe with instruction, scaled ingredients, equipment and duration.
- Dependent tasks show `Geliefert` with delivering role and planned time; delivering lanes show matching delivery markers.
- Check-offs, delivered confirmations and running timers survive reloads and work offline.

## US-8: Add a recipe to a menu from the recipe page

As a user browsing a recipe, I want to add it directly to a menu, so that I can assemble a menu while discovering dishes.

Acceptance criteria:
- Recipe detail offers `Zum Menü hinzufügen`.
- The user chooses an existing menu and course or creates a new menu.
- The recipe appears as a configured entry in that menu.

## US-9: Leave custom comments for steps and roles

As a menu planner, I want to save custom notes per step and per assistant role, so that kitchen-specific instructions travel with the menu and reach everyone.

Acceptance criteria:
- Each task in the global timeline task list has a comment field; each role on the menu page and team setup has a role comment field.
- Comments are saved with the menu, survive reloads and appear in the timeline tooltip, role cards and shared role view.
- The shared role view shows the role comment prominently and task comments on the matching task cards.
- Comments are embedded in the QR payload and appear identically on participant devices.
- Removing assistants drops their role comments; clearing a field removes the comment.

## US-10: Zoom the timeline and see exact clock times

As a menu planner, I want to zoom and horizontally scroll the global timeline and see absolute clock times when I set a serving time, so that everyone knows exactly when to start, deliver and finish.

Acceptance criteria:
- The global timeline offers compact zoom controls from 1× to 16× at the right end of the legend, and zooms with the mouse wheel or a pinch gesture inside the control while keeping the time under the pointer or pinch center in place.
- The timeline axis draws ruler-like ticks with labeled major marks and smaller unlabeled minor marks that become finer with zoom, resolving from hours down to minutes.
- Dragging the timeline background pans it horizontally, while dragging a task or work step group still assigns roles; the lane labels on the left stay fixed and only the timeline moves and zooms.
- The lane description column can collapse to a narrow colored-dot rail to give the timeline more room, especially on phones, and remembers the chosen state.
- With a serving time such as `20:00`, timeline axis labels, tooltips, task list start/end times, delivery and waiting deadlines, role cards and the role view show absolute clock times derived from serving, including crossing midnight.
- Without a serving time, relative offsets to serving remain in the plan and relative times from local start remain in the role view.
- The plan summary shows the absolute start clock time when a serving time is set.

## US-11: Rename assistants for a menu

As a master chef, I want to rename the menu's assistant roles with real names, so that every lane, handoff and phone clearly shows who is meant.

Acceptance criteria:
- Assistant roles can be renamed in the menu editor and in the team QR setup; Chef stays `Chef`.
- Custom names are saved with the menu and appear in lanes, role selectors, handoff labels, role cards and role views.
- QR payloads carry the custom names so participant devices show the same names.
- Removing assistants drops their custom names; clearing a name falls back to the derived role name.

## US-12: Manage guests with food preferences

As a host, I want to maintain the guests of a menu once with their dietary preferences and allergens, so that I do not repeat the same information on every recipe.

Acceptance criteria:
- The top section `Gäste & Essgewohnheiten` of the menu editor lets me add, rename and remove guests.
- Each guest can be tagged with `vegan`, `vegetarian`, `halal`, `kosher` and any allergens from the allergen database.
- Removing a guest removes their customizations across entries after confirmation when they are customized somewhere.
- Guests, preferences and customizations are saved with the menu, cloned on duplication and carried through the QR payload; legacy person names become guests on load.

## US-13: Customize a recipe per guest and label the dish

As a host, I want to customize a menu recipe for an individual guest – choosing their own compiler variation, leaving out ingredients, adding special ingredients and noting requests – so that the right plate is clearly labelled and served.

Acceptance criteria:
- `Anpassungen pro Person` is the first section in the entry settings, above the standard `Food Compiler` variation, `Basisrezepte` and reference photos.
- Each customization selects a guest from the menu guest list and offers the same compiler slot choices as a personal variation for compiler recipes; without an own variation the guest uses the entry's standard selection.
- A customization such as `Anna: Fusilli · Tomatensauce · ohne Zwiebeln · mit Thunfisch` appears as a dish label on the entry card, in timeline tooltips and task list rows, on role cards and in the shared role view for that recipe.
- A dedicated plate-label overview lists all customizations by course, recipe, guest, variation, details and warnings; `Teller-Labels drucken` prints only the labels.
- Customizing one guest does not change the recipe, tasks, timing or equipment of the plan for the rest of the menu.

## US-14: Warn about food preference conflicts

As a host, I want the menu to flag dishes that conflict with a guest's allergens or dietary preferences, so that I can adapt the dish for that guest before serving.

Acceptance criteria:
- Every guest with preferences is checked against every menu entry, using the guest's personalized dish when customized (personal variation and omitted ingredients applied) and the entry recipe otherwise.
- Conflicting allergens and unmet dietary preferences produce German warnings such as `Achtung: enthält Gluten` or `Achtung: nicht vegetarisch`.
- Warnings appear on the customization card, the entry card for affected guests, the guest section's conflict summary, the plate-label overview, role cards and the shared role view.
- Warnings are informational and never block saving, scheduling or serving.


## US-15: Distinguish free and blocked waiting in the menu timeline

As a menu planner, I want preheating, resting and passive process waits to appear as free waiting that leaves participants available for other work, and blocked waits to be clearly marked, so that I can assign helpers efficiently.

Acceptance criteria:
- Heating, preheating, resting and passive process tasks do not block a participant lane and are not counted as active work.
- When another active task overlaps a waiting period in the lane it is shown as free waiting; without overlapping work or while waiting for deliveries or serving it is shown as blocked.
- Legend, task pills, tooltips and bars label Arbeit, Warten (frei) and Warten (blockiert).
- Tasks using an appliance start only after its heat-up task and never overlap another task on the same single-capacity appliance.
