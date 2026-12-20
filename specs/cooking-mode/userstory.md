# User Story: Cooking Mode

## US-1: Follow each cooking step clearly

As a home cook, I want each step to show what equipment, ingredients, amounts and settings to use so that I can cook mostly hands-free.

Acceptance criteria:
- The step shows phase, title and instruction.
- Equipment and equipment settings are visible.
- Ingredient names, scaled amounts and preparation forms are listed.
- The next step title is previewed.

## US-2: Keep time with a large countdown

As a home cook, I want a big countdown timer for the current step so that I can see remaining time from across the kitchen.

Acceptance criteria:
- Timed steps show a large digits countdown.
- A progress track reflects remaining time.
- I can add one minute without stopping the timer.
- When time is up, the timer changes visually and shows the alert text.

## US-3: Run parallel tasks without stress

As a home cook, I want concurrent tasks such as boiling potatoes to keep running in the background while I follow other steps.

Acceptance criteria:
- Confirming a parallel action starts a background timer and advances to the next step.
- Running timers show their label and remaining time.
- Each running timer can be extended or acknowledged.
- Expired timers stay visible until acknowledged.
- Background timers keep running and alert after the final step.

## US-4: Be alerted when something needs attention

As a home cook, I want visual and acoustic alerts when a timer ends so that I do not miss the next action.

Acceptance criteria:
- Expiry triggers a visual alert and an audio tone.
- The device vibrates where supported.
- A system notification is sent when permission is granted.
- Alert text describes the next action, such as turning the steak.
- Alerts fire once per timer expiry.

## US-5: Continue with appliance variants

As an appliance owner, I want my selected appliance's instructions to appear in cooking mode.

Acceptance criteria:
- Variant instructions, durations and equipment settings are used.
- The active variant appliance is labeled.
- The step timer uses the variant duration.

## US-6: Resume cooking later

As a home cook, I want my current step and timers restored when I reopen the app.

Acceptance criteria:
- Step progress and running timers are stored locally.
- Remaining time is accurate after reload.
- Expired timers show their alert state after resume.

## US-7: Finish and restart

As a home cook, I want a clear completion screen and the option to restart.

Acceptance criteria:
- After the last step, a German completion screen appears.
- The completion screen presents the image of the finished dish when one is available.
- Running background timers remain usable.
- I can return to the recipe or restart cooking mode with confirmation.
