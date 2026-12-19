import { formatMinutes, layoutPhaseLanes } from '../lib/recipes';
import type { Phase } from '../lib/types';

export function flowAxisTicks(totalMinutes: number): { value: number; label: string }[] {
  const total = Math.max(totalMinutes, 1);
  const step = total <= 15 ? 5 : total <= 45 ? 10 : total <= 120 ? 30 : total <= 240 ? 60 : Math.ceil(total / 8);
  const values: number[] = [];
  for (let value = 0; value < total; value += step) {
    values.push(value);
  }
  values.push(total);
  return values.map((value) => ({ value, label: value === 0 ? '0' : formatMinutes(value) }));
}

export function FlowGraph({ phases, totalMinutes }: { phases: Phase[]; totalMinutes: number }) {
  const { lanes, laneCount, totalMinutes: phaseTotal } = layoutPhaseLanes(phases);
  const total = Math.max(totalMinutes, phaseTotal, 1);
  const ticks = flowAxisTicks(total);

  return (
    <div className="flow-graph">
      <div className="flow-rows" aria-label={`Ablauf über ${formatMinutes(phaseTotal)}`}>
        {Array.from({ length: laneCount }, (_, lane) => (
          <div className="flow-row" key={lane}>
            {lanes
              .filter((entry) => entry.lane === lane)
              .map(({ phase }, index) => {
                const tone = (phases.findIndex((entry) => entry.id === phase.id) % 5) + 1;
                const width = Math.max((phase.durationMinutes / total) * 100, 3);
                return (
                  <div
                    key={`${phase.id}-${index}`}
                    className={`flow-bar flow-tone-${tone}${phase.concurrent ? ' flow-bar-concurrent' : ''}`}
                    style={{
                      left: `${(phase.startMinute / total) * 100}%`,
                      width: `${width}%`,
                    }}
                    title={`${phase.name}: ${formatMinutes(phase.durationMinutes)}`}
                  >
                    <span>{phase.name}</span>
                  </div>
                );
              })}
          </div>
        ))}
      </div>
      <div className="flow-axis">
        <div className="flow-axis-line" />
        {ticks.map((tick, index) => {
          const left = (tick.value / total) * 100;
          const isFirst = index === 0;
          const isLast = index === ticks.length - 1;
          return (
            <span
              key={tick.value}
              className={`flow-tick${isFirst ? ' flow-tick-first' : ''}${isLast ? ' flow-tick-last' : ''}`}
              style={{ left: `${left}%` }}
            >
              {tick.label}
            </span>
          );
        })}
      </div>
      <ul className="flow-legend">
        {phases.map((phase, index) => (
          <li key={phase.id}>
            <span className={`flow-dot flow-tone-${(index % 5) + 1}`} />
            <span className="flow-legend-name">{phase.name}</span>
            <span className="flow-legend-time">{formatMinutes(phase.durationMinutes)}</span>
            {phase.concurrent ? <span className="pill pill-soft">parallel</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
