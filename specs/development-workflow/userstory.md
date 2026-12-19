# User Story: Development Workflow

## US-1: Start a new feature with a questionnaire

As the project owner, I want to trigger a questionnaire for a new feature so that the idea becomes a complete specification before implementation.

Acceptance criteria:
- The skill asks focused questions about purpose, scope, behavior, data and acceptance.
- All six feature documents are created under `specs/<feature>/`.
- Decisions and open questions are recorded.
- The feature starts with an explicit status and pending approval.

## US-2: Modify an existing feature

As the project owner, I want to modify an existing feature through the same skill so that all documents stay consistent.

Acceptance criteria:
- Existing documents are read before questions are asked.
- Questions focus on the requested change.
- Specification, decisions, technical design, user stories, tasks and state are updated together.
- The feature returns to pending approval when behavior changes.

## US-3: Approve features explicitly

As the project owner, I want features to require my approval before they are considered final or shipped.

Acceptance criteria:
- Completed implementation leaves approval pending.
- The agent asks for review and approval.
- Approval status changes only after explicit confirmation.

## US-4: Close a session and resume later

As the project owner, I want to close a session at any time and continue later in a fresh session with full context.

Acceptance criteria:
- Asking to close the session updates touched feature state, tasks and handover files.
- A fresh session can read `AGENTS.md`, `HANDOVER.md`, `specs/README.md` and feature documents to resume.
- Handover content describes current state and next steps without historical logs.

## US-5: Keep documentation clean

As the project owner, I want documentation to stay concise and truthful so that it remains useful over time.

Acceptance criteria:
- Only successes and current state are recorded.
- No hardcoded operational metrics such as file sizes, checksums or operation durations are documented.
- No historical narrative or changelog is kept outside git.
- Application content is German; engineering documents are English.
