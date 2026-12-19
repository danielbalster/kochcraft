# Technical Design: Time Management

## Data

Recipe timing fields:

- `totalMinutes`: active cooking flow duration
- `leadTimeMinutes`: advance time before active cooking starts
- `bufferMinutes`: planning buffer

Phase fields:

- `id`
- `name` (German)
- `startMinute`
- `durationMinutes`
- optional `concurrent`

## Helpers

- `formatMinutes()` renders German labels such as minutes or hours and minutes.
- `layoutPhaseLanes()` sorts phases, assigns each phase to the first free lane, tracks lane ends and computes the total span.
- `FlowGraph` positions phase bars by percentage of total span, adds a patterned overlay for concurrent phases, draws axis ticks and renders a legend.

## Screen

`TimePlanPage` at `/rezept/:id/zeit`:

- Computes `startBefore = leadTimeMinutes + totalMinutes`.
- Shows four stat cards: total time, lead time, buffer and start before serving.
- Selects long preparation tasks as lead-time hints when lead time exists.
- Renders `FlowGraph` inside a card.
- Links back to ingredient check-in and forward to equipment selection.

## Flow Graph Rendering

- One row per lane; rows stack vertically with consistent height.
- Bars use absolute positioning with left offset and width derived from phase timing relative to the total span.
- Narrow bars keep a minimum visible width and truncate labels, while the legend retains full labels.
- Axis ticks are chosen from a small set of step sizes based on total duration, with the final tick anchored to the end.
- Phase colours cycle through a shared tone palette used by both bars and legend dots.
