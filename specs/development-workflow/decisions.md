# Decisions: Development Workflow

## D-001: Six-document feature format

Status: Accepted

Decision: Every feature uses `spec.md`, `decisions.md`, `state.md`, `techdesign.md`, `userstory.md` and `tasks.md` inside `specs/<feature>/`.

Consequences: Purpose, rationale, current state, implementation design, user value and progress are always available in predictable places.

## D-002: Skill-driven feature workflow

Status: Accepted

Decision: Encode the workflow in the `spec-driven-development` skill at `.agents/skills/spec-driven-development/SKILL.md` and expose it through a symlink at `.kilo/skills/spec-driven-development/SKILL.md`.

Consequences: The agent loads a single authoritative workflow for questionnaires, document maintenance, approval and handover.

## D-003: AGENTS.md as project entry point

Status: Accepted

Decision: `AGENTS.md` summarizes non-negotiable rules, project layout, commands and the handover read order, and points to the spec-driven-development skill.

Consequences: Every session starts with the same rules and knows where to find feature-specific guidance.

## D-004: Handover through present-state files

Status: Accepted

Decision: Use `HANDOVER.md` for the current session entry point, `specs/README.md` as the feature index and each feature's `state.md` for detailed status.

Consequences: A fresh session can load current state from a small read set without scanning git history.

## D-005: Explicit user approval gate

Status: Accepted

Decision: Track approval in feature state files and require explicit user approval before marking a feature approved or shipped.

Consequences: The agent cannot treat its own implementation as final; the user retains control over feature completion.

## D-006: Questionnaire mode for new and changed features

Status: Accepted

Decision: The skill begins new or changed feature work with a focused questionnaire, proposes defaults and converts answers into documents before implementation.

Consequences: Requirements are clarified early and the documents stay aligned with the user's intent.

## D-007: Documentation keeps current truth

Status: Accepted

Decision: Documentation records successes and present state without failure logs, operational metrics or historical narrative.

Consequences: Documents stay concise and durable while git provides history.

## D-008: Bilingual policy

Status: Accepted

Decision: Application and content are German; all engineering documents, skills and code-level communication are English.

Consequences: End users get a natural German experience and developers get a consistent engineering language.

## D-009: Lean verification

Status: Accepted

Decision: Prefer type checking and production builds as primary automated verification and add targeted tests only where behavior is subtle.

Consequences: Tooling overhead stays low while changes remain checked.
