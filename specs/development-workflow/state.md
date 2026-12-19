# State: Development Workflow

Status: implemented
Approval: pending user approval

## Current State

- `AGENTS.md` defines project rules, read order, commands and skill pointer.
- Spec-driven-development skill exists at `.agents/skills/spec-driven-development/SKILL.md` and is exposed through a symlink at `.kilo/skills/spec-driven-development/SKILL.md`.
- Skill covers new-feature questionnaire, feature modification, document maintenance, approval gate, status checks and session close handover.
- Feature documents exist for app shell, recipe catalog, ingredient check-in, time management, equipment mode, preparation mode, cooking mode, recipe editor and development workflow.
- `HANDOVER.md` and `specs/README.md` provide fresh-session entry points.
- Approval status is recorded in every feature's `state.md`.

## Open Questions

- None.

## Next Steps

- Collect user review and approval for the development workflow specification and infrastructure.
- Use the skill for all upcoming feature work and session closures.
