# Spec: Cooking Mode

## Purpose

Cooking mode guides the user step by step through the recipe with clear instructions, a large countdown timer, concurrent background timers and visual and acoustic alerts.

## Goals

- Present each step with phase, equipment, ingredient amounts, preparation form, appliance settings and duration.
- Keep time visible and reduce stress through a large countdown, a one-minute extension button and parallel timers that keep running.
- Tell the user when the current step or a background timer ends, both visually and acoustically, so cooking can be mostly hands-free.
- Require explicit confirmation that an action was performed or started.
- Resume progress when the user returns to the screen.

## Scope

In scope: step-by-step flow, step timers, concurrent background timers, minute extension, confirmations, alerts, variant-aware instructions, progress persistence, wake lock, finished screen and reset.

Out of scope: voice control, remote appliance control, and multi-recipe cooking sessions.

## Functional Requirements

### Step presentation

- The screen shows the current phase name, step number and total step count with a progress bar.
- The screen shows the step title and resolved instruction.
- Variant-capable steps show the active appliance variant label when a matching appliance is selected.
- Optional next-hint text guides the user on what comes next.
- Steps with tests show a `Prüfungen` checklist with labels, target badges and descriptions; each test can be confirmed and the primary confirmation action stays disabled until all tests are confirmed.
- Confirmed test ids persist with cooking progress and reset when advancing or restarting.
- Equipment names and equipment state settings are shown as chips and detail cards.
- Ingredients for the step show German names, scaled amounts for the chosen portions and the required prep form.
- The next step title appears below the confirmation action.

### Step timers

- Steps with a duration display a large numeric countdown in minutes and seconds.
- The countdown is based on an absolute end timestamp, so it continues accurately when the screen sleeps or the app is reopened.
- A progress track shows the remaining share of the step duration.
- A button labeled to add one minute extends the current timer by one minute while time keeps running.
- When the step timer reaches zero, the timer switches to an expired state with a visual pulse and shows the step's alert text.
- The user confirms the step with a large primary action to advance to the next step.

### Concurrent background timers

- A step can define a background timer for parallel work such as boiling potatoes.
- Confirming a background-timer step starts the timer and advances to the next step immediately.
- Running background timers appear in a dedicated list with label, remaining time and alert text when expired.
- Each running timer offers a one-minute extension and an acknowledge action.
- Expired background timers stay visible until acknowledged.
- Background timers continue to run and alert even after the last cooking step is confirmed.

### Alerts and next stage

- When a step timer or background timer expires, the app plays an acoustic alert and triggers vibration where available.
- When notification permission is granted, the app sends a system notification with the timer label and alert text.
- Expired timers use a distinct visual danger style and show the alert text, which describes the next action such as turning the steak or removing a pot from the heat.
- A notification-permission action is available in the cooking top bar while permission can still be requested.

### Equipment and portion awareness

- Selected equipment is read from per-recipe state and merged with mandatory equipment.
- Variant steps use the variant instruction, duration and equipment state.
- Ingredient amounts use the selected portion count and the recipe's base servings.

### Persistence and resume

- Cooking progress stores the current step index, current step timer end, alert flag, running background timers with notification flags, and the finished flag.
- Opening cooking mode without saved progress initializes the first step; a timed first step starts its timer.
- Reopening cooking mode restores the saved step, active timers and remaining time.
- While cooking is active, the app requests a screen wake lock and re-acquires it when the page becomes visible again.

### Finished state and reset

- After the final step is confirmed, the screen shows a German completion state with a success badge, recipe title, the dish image and actions to return to the recipe or restart cooking mode.
- Running background timers remain available on the completion screen.
- Restarting cooking mode asks for confirmation and resets progress to the first step.
- A top-bar action also offers a confirmed restart while cooking is active.

## Success Criteria

- Steak mit Kartoffeln starts the potato timer in parallel, then guides through waiting, pan heating, both searing sides and resting with the correct sub-timers.
- Adding a minute extends a running step or background timer without stopping the clock.
- Expired timers show a prominent visual state, play a tone, vibrate where available and send a system notification when permitted.
- Step confirmations advance the flow and start the next step timer.
- Steps with tests require every test to be confirmed before confirmation is possible; confirmed tests reset for the next step.
- With kitchen machine, air fryer, steamer, sous-vide unit or plancha selected, the adapted steps are displayed and timed accordingly.
- Reloading or reopening the page resumes the current step and remaining timer times.
- The cooking screen stays readable and operable on a mobile phone in both themes.
