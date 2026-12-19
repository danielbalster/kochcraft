# Technical Design: Assistants

## Architecture / Data

### Types (`src/lib/types.ts`)

- `AssistantTaskKind = 'preparation' | 'step'`.
- `AssistantTask`: `id`, `kind`, `sourceId`, `roleId`, `title`, `instruction`, optional `phaseId`, `durationMinutes`, `startOffsetMinutes`, `ingredientIds`, `equipmentIds`.
- `AssistantHandoff`: `id`, `fromRoleId`, `toRoleId`, `fromTaskId`, `toTaskId`, `label`, `deadlineOffsetMinutes` and `ingredientIds`.
- `AssistantRole`: `id`, `name`, `kind: 'chef' | 'assistant'`, ordered `taskIds`.
- `AssistantPlan`: `version`, `recipeId`, `portions`, `equipmentIds`, `compilerSelection`, `includedSubRecipes`, `ingredientChecks`, `assistantCount`, `roles`, `tasks`, `handoffs`.
- `AssistantScenarioPayload`: compact encoded form of the plan plus the target `roleId`.
- `AssistantSession`: `key`, `scenarioHash`, `roleId`, `startedAt?`, `completedTaskIds`, `deliveredHandoffIds`, `stepTimer?: { taskId: string; endsAt: number; alerted: boolean }`, `backgroundTimers: RunningTimer[]`.
- `RecipeState` gains `assistantCount?: number`.

### Plan derivation (`src/lib/assistants.ts`)

Pure, deterministic helpers:

- `buildAssistantPlan(input)`: takes the resolved flow recipe, portions, merged preparation checklist, selected equipment ids, ingredient check state and assistant count, and returns an `AssistantPlan`.
- Task collection merges generated preparation tasks and explicit preparation tasks from `preparationChecklist(...)` with cooking steps. Preparation task ids are prefixed to avoid colliding with step ids.
- Classification uses phase membership, concurrent flags, background timers, equipment ids (`backofen`, `airfryer`, `dampfgarer`, `herd`, `topf`, `pfanne`, `messer`, `schneidebrett`) and title/instruction keywords for preparation, stove, oven, side and sauce lanes.
- Lane balancing assigns tasks to the chef lane and assistant lanes by cumulative duration, phase proximity and ingredient overlap, guaranteeing every task has exactly one role. Unused assistant lanes receive split preparation or side tasks; fallback names are `Assistenz N`.
- Offsets derive from recipe phase `startMinute` values; tasks without phase timing follow the cumulative duration of previous tasks in their role.
- `deriveHandoffs(plan)`: creates handoffs when a role's cooking step uses ingredient ids prepared by another role's task or follows a task-assigned dependency. Deadlines use the dependent task's start offset, clamped to at least the delivering task end offset.

### Payload codec (`src/lib/assistantPayload.ts`)

- Versioned compact object with short keys. Encodes to JSON, compresses obvious redundancy by storing ids and a task list once, then encodes with base64url.
- `encodeAssistantPayload(payload)` and `decodeAssistantPayload(raw)`; decode validates version, shape and required ids and returns a typed result or a German error code.
- Plan is rebuilt deterministically from recipe plus payload scenario data; payload embeds the derived plan so an assistant device matches the master's assignment even if seed content changes.
- Ingredient check state includes checked flags and selected alternatives so the assistant sees the same ingredient selection.

### QR encoder (`src/lib/qr.ts`)

- Self-contained byte-mode QR encoder: data encoding, version selection, Reed-Solomon error correction, block interleaving, mask selection and SVG output.
- `encodeQrMatrix(text, options)` returns the module matrix; `renderQrSvg(text, options)` returns an SVG string with quiet zone and white background.
- Tested against known QR vectors and payload round-trips.

### Persistence (`src/lib/db.ts`)

- Bump the `kochcraft` database version and add the `assistantSessions` object store keyed by session key.
- Helpers `getAssistantSession`, `putAssistantSession`, `deleteAssistantSession` mirror the existing store pattern with in-memory fallback.
- Session key: `<roleId>:<scenarioHash>`, where the scenario hash is derived from the encoded payload so every role and scenario stays separate on a device.
- `useAssistantSession` hook loads and exposes update and reset helpers analogous to `useRecipeState`.

### Apps shell and routing (`src/App.tsx`)

- `/rezept/:id/assistenz` renders `AssistantsPage`.
- `/assistenz` renders `AssistantJoinPage`, reads the `d` query parameter through `useSearchParams` and shows either the join screen or the role view.
- `applyRolePlan` reconciles the embedded payload roles with the locally rebuilt plan so a device reproduces the master's assignment even when content heuristics differ.
- HashRouter keeps the route in the URL hash so the QR link is a plain hash link on the static host.

## Helpers and Components

- `src/lib/assistants.ts` — plan derivation, handoffs, timeline offsets and role naming.
- `src/lib/assistantPayload.ts` — payload encode/decode and validation.
- `src/lib/qr.ts` — self-contained QR matrix and SVG renderer.
- `src/lib/assistantScanner.ts` — camera lifecycle, `BarcodeDetector` feature detection and decode loop, cleanup.
- `src/pages/AssistantsPage.tsx` — assistant count stepper, role plan preview, per-role QR cards with large display mode, entry to the chef role view.
- `src/pages/AssistantJoinPage.tsx` — join screen with scanner, manual paste and link fallback, or role view when a payload is present.
- `src/components/AssistantRoleView.tsx` — shared role view: header, START gate, timeline, task list with checks, timers, delivery markers and `Geliefert` controls.
- `src/components/AssistantQrScanner.tsx` — camera preview, scan state, German error states and cancel action.

## Screens and Interactions

- Recipe detail adds a flow link to the assistants setup and keeps the existing cooking flow unchanged.
- Assistants setup shows the portion-aware role split, lets the master change the assistant count, renders one QR card per role with scannable SVG and a fullscreen display, and offers `Als Chef starten` to open the chef role view on the same device.
- Join screen explains the QR handoff in German, opens the camera on `QR-Code scannen`, keeps a manual link/payload field and notes that scanning with the phone camera works as a fallback. Invalid payloads show a German error and keep the fallback visible.
- Role view preview before START shows role name, participant list, ordered tasks, ingredients and timeline with deadlines. START sets `startedAt` and switches to the active view.
- Active role view shows the current and upcoming tasks, checkboxes, timers reusing `audio.ts`, `notifications.ts` and `useWakeLock.ts`, delivery markers for the role's own outputs and `Geliefert` buttons on dependent tasks waiting for another role.
- Timeline uses relative offsets from the device's own start and marks phase segments, task spans and handoff deadlines; it reuses styling conventions from `FlowGraph`.
- All visible text is German; screens are mobile-first and styled in `src/styles/global.css` with existing CSS custom properties for both themes.

## Persistence

- Assistant count saves into `RecipeState.assistantCount` through `useRecipeState`.
- Role sessions save into the `assistantSessions` IndexedDB store with in-memory fallback.
- Timers store absolute end timestamps so reloads and screen sleep preserve remaining time.
- Existing recipe state continues to provide portions, equipment, compiler selection, included sub-recipes and ingredient check-in choices.
