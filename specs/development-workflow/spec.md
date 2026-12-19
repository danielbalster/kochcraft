# Spec: Development Workflow

## Purpose

Define how Kochcraft is developed across many sessions with spec-driven development, clear feature documentation, explicit user approval and fast session handover.

## Goals

- Keep every feature documented in a consistent structure.
- Let the user start a questionnaire for a new feature or a change to an existing feature through the spec-driven-development skill.
- Ensure features are only considered final or shipped after explicit user approval.
- Let a fresh session quickly understand the current project and feature state.
- Enforce language and documentation rules across sessions.

## Scope

In scope: feature specification format, skill workflow, questionnaire flow, approval gate, session start and close protocols, handover files, language policy and documentation rules.

Out of scope: replacing git history, automated release approvals, and external issue trackers.

## Functional Requirements

### Feature document set

Every feature lives in `specs/<feature>/` and contains:

- `spec.md` — purpose, goals, scope, functional requirements and success criteria.
- `decisions.md` — accepted decisions with status and consequences.
- `state.md` — current status, approval status, implemented state, open questions and next steps.
- `techdesign.md` — concrete architecture, data structures, components and interactions.
- `userstory.md` — user stories with acceptance criteria.
- `tasks.md` — checkbox task list reflecting current progress.

### Skill

- A skill named `spec-driven-development` exists at `.agents/skills/spec-driven-development/SKILL.md` in the Agent Skills standard format.
- The skill is exposed to the Kilo skill loader through a symlink at `.kilo/skills/spec-driven-development/SKILL.md`.
- `AGENTS.md` points to the skill and requires its use for feature work and session handover.
- The skill supports starting a questionnaire for a new feature, modifying an existing feature, checking feature status and closing a session.

### Questionnaire flow

- For a new feature, the skill asks focused questions about purpose, user value, scope, behavior, data, edge cases and acceptance criteria, then creates the complete feature document set with draft status.
- For a change to an existing feature, the skill reads the existing documents, asks focused questions about the change, updates all affected documents and records decisions.
- Questions are concise and grouped; the skill proposes sensible defaults and avoids asking for information already present in the project.

### Approval gate

- Every feature carries an approval status in `state.md`.
- Implementation completion sets the feature to awaiting user approval.
- A feature is marked approved or shipped only after explicit user approval.
- The agent asks the user for review and approval before treating a feature as final.

### Session handover

- `HANDOVER.md` is the primary entry point for a fresh session and summarizes current focus, feature status, open points and next actions.
- `specs/README.md` indexes all features with status and approval.
- When the user asks to close the session, the skill updates touched feature documents, the feature index and `HANDOVER.md`, then stops without starting new work.
- A fresh session reads `AGENTS.md`, `HANDOVER.md`, `specs/README.md` and the documents of the feature in focus before acting.
- Handover text describes the present state and next steps without historical narrative.

### Rules

- The application and all user-facing content are German.
- Documentation, specs, skills, code identifiers and commit messages are English.
- Documentation records successes and current state, not failures or known issues.
- Documentation avoids hardcoded operational numbers such as file sizes, checksums or operation durations.
- Documentation avoids historical facts; git carries history.
- Testing and tooling stay lean and focused on meaningful verification.

## Success Criteria

- A new feature can be specified by answering a questionnaire, producing all required documents.
- An existing feature can be modified through the same skill with all documents kept in sync.
- Feature status and approval are visible in feature state files and the feature index.
- A fresh session can resume work by reading the handover document and feature index.
- Closing a session leaves accurate current state for the next session.
