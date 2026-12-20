# Technical Design: Cooking Mode

## State Model

```ts
interface RunningTimer {
  id: string;
  label: string;
  endsAt: number;
  alertText?: string;
  notified?: boolean;
}

interface CookingProgress {
  stepIndex: number;
  stepTimerEndsAt?: number;
  stepTimerAlerted?: boolean;
  backgroundTimers: RunningTimer[];
  finished: boolean;
}
```

Stored at `recipeState[recipeId].cooking`.

## Initialization and Advancement

- `createInitialCooking(steps)` builds step zero and starts a step timer when the first step has a duration and no background timer.
- `advanceCooking(cooking, steps, nextIndex)` moves to the next step, starts its timer when timed, or marks the flow finished after the final step.
- Opening the cooking page without a saved cooking object initializes it through a guarded functional update.
- Confirming a step with a background timer adds a running timer for that step id and advances in one update.
- Resetting replaces the cooking object with a fresh initial state.

## Timer Behaviour

- A clock tick updates `now`; remaining time is `endsAt - now`.
- The current step countdown renders `formatClock(remainingMs)` with a progress track based on the step duration.
- Adding a minute adds to the stored end timestamp and resets alert flags.
- Expiry effects compare `now` with end timestamps, mark alerts in state, and fire audio, vibration and notification once per timer period. A local alerted-key set guards against duplicate firing within a render cycle.

## Step Resolution

`resolveStep(step, selectedEquipmentIds)` from the recipe helpers applies the first matching equipment variant. Resolved step fields drive the instruction, step timer duration, equipment state and variant label.

## Alerts

- `primeAudio()` creates/resumes the Web Audio context on user interaction; a cooking-page pointer listener keeps it unlocked.
- `playAlertTone()` plays a three-tone sequence and triggers `navigator.vibrate` when available.
- `notify()` uses the service worker registration's `showNotification`, falling back to the Notification constructor, when permission is granted.
- `requestNotificationPermission()` returns the permission result and is called from preparation handover and the top-bar action.

## Wake Lock

`useWakeLock(active)` requests a screen wake lock on supported browsers while cooking is active or background timers are running, re-acquires it when the page becomes visible and releases it on cleanup.

## Screen Layout

`CookingPage` at `/rezept/:id/kochen`:

- Top bar: back link to the recipe, notification action, restart action.
- Progress: phase eyebrow, step counter and progress track.
- Step card: title, variant pill, instruction, next hint, equipment cards, equipment state, ingredient list, background-timer notice, big timer or timer-expired alert, primary confirmation action and next-step preview.
- Running timers section reused on the active and finished screens.
- Finished card with completion badge, summary text, the dish's primary preview image (resolved through `assetUrl(recipe.images[0])` when present) and actions.
