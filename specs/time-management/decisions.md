# Decisions: Time Management

## D-001: Derive start-before-serving from lead plus total

Status: Accepted

Decision: Define recipe timing with total active minutes, lead-time minutes and buffer minutes, and derive the start-before-serving duration as lead time plus total time.

Consequences: Recipe files stay free of redundant derived values and the displayed total stays consistent.

## D-002: Phases define the timeline

Status: Accepted

Decision: Store phases with an id, German name, start minute, duration and optional concurrent flag.

Consequences: The flow graph is data-driven and can express overlapping work without special-case UI code.

## D-003: Lane layout computed from overlaps

Status: Accepted

Decision: Sort phases by start time and place each phase on the first lane whose previous phase ends at or before the new phase starts.

Consequences: Concurrent phases never overlap visually, while sequential phases reuse the same lane for a compact graph.

## D-004: Bar graph plus legend

Status: Accepted

Decision: Show phase bars on a time axis and pair them with a legend listing phase names, durations and parallel labels.

Consequences: The graph stays compact on mobile screens while detailed labels remain readable in the legend.

## D-005: Lead-time hint from preparation tasks

Status: Accepted

Decision: Surface long preparation tasks as the lead-time explanation by filtering preparation tasks whose duration spans a long advance period.

Consequences: Users see what the lead time is for, such as soaking chickpeas overnight, without duplicating text in the recipe schema.

## D-006: Read-only plan screen

Status: Accepted

Decision: The time plan is an overview before cooking; live timers and confirmations live in cooking mode.

Consequences: Each screen has a clear responsibility and the plan remains quick to scan.
