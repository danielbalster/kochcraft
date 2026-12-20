# Decisions: Cooking Mode

## D-001: Timestamp-based timers

Status: Accepted

Decision: Store timer end times as absolute epoch milliseconds and derive remaining time from the current clock.

Consequences: Timers remain accurate across re-renders, background tabs, screen sleep and app restarts without accumulating drift.

## D-002: Persist cooking progress in recipe state

Status: Accepted

Decision: Store step index, current timer end, alert flag, running background timers and finished flag in `recipeState[recipeId].cooking`.

Consequences: The user can close and reopen the app mid-recipe and continue at the same step with active timers.

## D-003: Background timers as a separate list

Status: Accepted

Decision: Model parallel work as explicit background timers with id, label, end time, alert text and notified flag.

Consequences: Concurrent actions run independently from the main step flow, multiple timers can coexist and each can be extended or acknowledged separately.

## D-004: Confirmation advances the step

Status: Accepted

Decision: The primary action confirms the current step; for a background-timer step it starts the timer and advances immediately, otherwise it advances to the next step and starts the next step timer when present.

Consequences: The user always controls progression, and concurrent work starts when the user confirms the action was started.

## D-005: One-minute extension keeps the clock running

Status: Accepted

Decision: The add-minute action increases the timer end time by one minute and clears alert flags without pausing the timer.

Consequences: The user can buy time under pressure without interrupting the countdown model.

## D-006: Layered alert feedback

Status: Accepted

Decision: Alert on expiry through a visual danger state, a Web Audio tone sequence, vibration when available and a system notification when permission is granted.

Consequences: The alert reaches the user across different phone states; visual feedback is always available.

## D-007: Request notification permission on user gesture

Status: Accepted

Decision: Request notification permission when the user leaves preparation for cooking mode, and offer an in-context action in the cooking top bar while permission is still undecided.

Consequences: Permission requests occur on a clear user action and can be enabled later if skipped.

## D-008: Screen wake lock during active timers

Status: Accepted

Decision: Request a screen wake lock while cooking is active or background timers are running, and re-request on visibility change.

Consequences: The screen stays available during hands-free cooking where the platform supports wake locks; timers remain correct regardless.

## D-009: Shared timer tick

Status: Accepted

Decision: Use one shared clock tick in the cooking screen to update all timer displays and trigger expiry effects.

Consequences: All timers stay synchronized and the effect logic remains simple.

## D-010: Explicit reset with confirmation

Status: Accepted

Decision: Provide restart actions on the active and finished screens guarded by a confirmation prompt.

Consequences: Accidental taps do not discard cooking progress.

## D-011: Dish image on the completion screen

Status: Accepted

Decision: Show the recipe's primary preview image on the finished screen when the recipe provides one.

Consequences: The completed cooking ends with a visual presentation of the dish; recipes without an image keep the text-only completion card.
