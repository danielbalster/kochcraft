---
name: spec-driven-development
description: Run Deep Cuisine's spec-driven workflow — start a questionnaire for a new or existing feature, create and maintain specs/<feature>/{spec,decisions,state,techdesign,userstory,tasks}.md, enforce user approval before features are final, and handle session close handover.
enabled: true
version: 1.0.0
author: dbalster
---

# Spec-Driven Development Skill

Use this skill for every feature in Deep Cuisine: new features, changes to existing features, status checks, approval reviews and session close handover.

## Session Start (always)

Before answering or acting on feature work, read:

1. `AGENTS.md`
2. `HANDOVER.md`
3. `specs/README.md`
4. The documents of the feature in focus, if any.

Then continue from the recorded current state or handle the user's request through one of the modes below.

## Modes

### 1. New Feature Questionnaire

Trigger: the user asks for a new feature or says they want to use the skill for a new feature.

Steps:

1. Check whether a related feature already exists in `specs/` and read it.
2. Ask a focused questionnaire. Group questions by topic and propose sensible defaults:
   - Problem and user value: what should the user be able to do, and why?
   - Scope and non-goals: what belongs to this feature and what does not?
   - User flow and behavior: screens, actions, states, feedback.
   - Data and persistence: what is stored, where, and how does it relate to recipes or state?
   - Interfaces and integration: which other features or shared components are affected?
   - Constraints: German UI text, offline behavior, themes, mobile use, audio, notifications.
   - Acceptance criteria: how will the user recognize success?
3. Use the `question` tool when available for discrete choices; otherwise ask concise numbered questions in plain text. Do not ask questions the codebase already answers.
4. Summarize answers and assumptions. Ask for confirmation only where an assumption could change the design substantially.
5. Create `specs/<feature>/` with all six documents using the templates below.
6. Set `state.md` to `Status: draft` while the questionnaire is still open, then `Status: specified` and `Approval: pending user approval` once the documents are complete.
7. Set the spec tasks that describe the specification itself as done; keep implementation tasks open.
8. Update `specs/README.md` and `HANDOVER.md`.
9. Ask the user whether to start implementation or refine the spec further. Only implement after the spec direction is clear.

Naming: use lowercase kebab-case feature folders, for example `recipe-editor`, `ingredient-checkin`.

### 2. Modify Existing Feature

Trigger: the user asks to change, extend or refine an existing feature.

Steps:

1. Read all six documents of the feature and check related features.
2. Ask focused questions about the requested change, its effect on existing behavior, data and other features, and its acceptance criteria. Propose defaults.
3. Update all affected documents:
   - `spec.md` for behavior and scope.
   - `decisions.md` for new or superseded decisions.
   - `techdesign.md` for design and data changes.
   - `userstory.md` for user-facing stories and acceptance criteria.
   - `tasks.md` for new and reworked tasks.
   - `state.md` for current state, open questions and next steps.
4. If behavior changes, set `state.md` approval back to `pending user approval`.
5. Update `specs/README.md` and `HANDOVER.md`.
6. Implement only when the change is clear and requested, keeping code, data and documents in sync.

### 3. Implement Specified Tasks

Trigger: the user asks to implement or continue a feature.

Steps:

1. Read the feature documents and confirm the tasks to execute.
2. Keep implementation aligned with `spec.md`, `decisions.md` and `techdesign.md`.
3. Update `techdesign.md` and `decisions.md` whenever implementation changes the design.
4. Keep UI text and recipe content German; keep code identifiers and documents English.
5. Update `tasks.md` checkboxes as work completes and keep `state.md` current.
6. Verify with the project commands from `AGENTS.md` (type check and build) and any targeted checks that add value.
7. When implementation is complete, set `Status: implemented` and `Approval: pending user approval`. Ask the user for review and approval before treating the feature as final, approved or shipped.

### 4. Status Check

Trigger: the user asks where the project or a feature stands.

Steps:

1. Read `HANDOVER.md`, `specs/README.md` and the relevant `state.md` files.
2. Report current status, implemented behavior, open questions and next steps concisely.
3. Do not change files unless the user asks.

### 5. Close Session / Handover

Trigger: the user asks to close the session, hand over, pause or continue later.

Steps:

1. Identify every feature touched in the session.
2. Update each touched feature's `state.md` and `tasks.md` to match reality; update `spec.md`, `decisions.md`, `techdesign.md` and `userstory.md` where behavior or design changed.
3. Rewrite `HANDOVER.md` with:
   - current focus
   - feature status table
   - what exists and works
   - open questions needing user input
   - recommended next steps
   - how to resume in a fresh session
4. Update the status table in `specs/README.md`.
5. Keep language in the present tense; describe current state and next steps, not a diary.
6. Do not start new implementation work. Stop after the handover update.

## Approval Gate (mandatory)

- Never mark a feature `approved` or `shipped` without explicit user approval.
- Never describe a feature as final or shipped while its approval is pending.
- After implementation, state that the feature awaits review and ask for approval.
- Record approval changes in `state.md`; when approved, set `Approval: approved` (or `shipped` once released) and update `specs/README.md`.

## Document Templates

### `spec.md`

```markdown
# Spec: <Feature Name>

## Purpose
## Goals
## Scope
In scope: ...
Out of scope: ...

## Functional Requirements
### <Area>
- ...

## Success Criteria
- ...
```

### `decisions.md`

```markdown
# Decisions: <Feature Name>

## D-001: <Title>
Status: Accepted | Proposed | Superseded

Decision: ...

Consequences: ...
```

### `state.md`

```markdown
# State: <Feature Name>

Status: draft | specified | in progress | implemented
Approval: pending user approval | approved | shipped

## Current State
- ...

## Open Questions
- ...

## Next Steps
- ...
```

### `techdesign.md`

```markdown
# Technical Design: <Feature Name>

## Architecture / Data
## Helpers and Components
## Screens and Interactions
## Persistence
```

### `userstory.md`

```markdown
# User Story: <Feature Name>

## US-1: <Title>
As a ..., I want ..., so that ...

Acceptance criteria:
- ...
```

### `tasks.md`

```markdown
# Tasks: <Feature Name>

- [ ] ...
- [x] ...
```

## Documentation Rules

- Application text and recipe content are German.
- Specs, skills, AGENTS.md, README, code identifiers and engineering notes are English.
- Record successes and current state; do not document failures, known issues or bug logs.
- Do not hardcode operational numbers such as file sizes, checksums or operation durations.
- Do not document historical facts or changelogs; git carries history.
- Keep documents concise, concrete and in the present tense.
- Keep testing and tooling lean; prefer type checking and production builds plus targeted checks where subtle behavior matters.
- Update documents whenever behavior, data, design or status changes.
