# Technical Design: Development Workflow

## Files

- `AGENTS.md` — project rules, read order, commands, layout and skill pointer.
- `.agents/skills/spec-driven-development/SKILL.md` — canonical workflow instructions in the Agent Skills format.
- `.kilo/skills/spec-driven-development/SKILL.md` — symlink to the canonical skill.
- `specs/README.md` — feature index with status and approval overview.
- `specs/<feature>/` — feature document set.
- `HANDOVER.md` — current project snapshot and resume instructions.

## Feature Document Templates

### spec.md

- Purpose, Goals, Scope, Functional Requirements, Success Criteria.

### decisions.md

- Numbered decisions with Status, Decision and Consequences.

### state.md

- Status, Approval, Current State, Open Questions, Next Steps.

### techdesign.md

- Stack or architecture, data models, helpers, components, screens, interactions.

### userstory.md

- Numbered user stories with role, goal, benefit and acceptance criteria.

### tasks.md

- Checkbox task list reflecting completed and open work.

## Status Vocabulary

Feature lifecycle status in `state.md`:

- `draft` — questionnaire in progress or documents being written.
- `specified` — documents complete, implementation not started.
- `in progress` — implementation underway.
- `implemented` — implementation complete, awaiting approval.

Approval field:

- `pending user approval` — the user has not yet approved.
- `approved` — the user explicitly approved the feature.
- `shipped` — approved and released.

## Session Start Protocol

1. Read `AGENTS.md`.
2. Read `HANDOVER.md`.
3. Read `specs/README.md`.
4. Read the documents of the feature in focus.
5. Continue from the recorded next steps or handle the user's new request through the skill.

## Session Close Protocol

Triggered when the user asks to close the session or hand over.

1. Update `state.md` and `tasks.md` for each touched feature.
2. Update `decisions.md` and other documents when behavior or design changed.
3. Update the status table in `specs/README.md`.
4. Rewrite `HANDOVER.md` with current focus, status, open points and next steps.
5. Keep wording in present tense without historical narrative.
6. Stop without starting new work.

## Questionnaire Protocol

- Read existing context first.
- Group questions by topic: problem, users, scope, behavior, data, interfaces, design, acceptance.
- Offer proposed defaults.
- Summarize answers into documents and confirm assumptions with the user.
- Ask for spec approval before large implementation when the feature is new or changes direction.

## Approval Protocol

- When implementation of a feature is ready, set status to `implemented` and approval to `pending user approval`.
- Ask the user to review and approve.
- Change approval to `approved` or `shipped` only after explicit user confirmation.
