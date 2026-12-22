import { taskActivity } from '../lib/assistants';
import { formatMinutes } from '../lib/recipes';
import type { TaskSubstep } from '../lib/types';

export function PlanGroupContent({
  title,
  substeps,
  collapsed,
  onToggle,
  blockedWait = false,
}: {
  title: string;
  substeps: TaskSubstep[];
  collapsed: boolean;
  onToggle: () => void;
  blockedWait?: boolean;
}) {
  return (
    <>
      <div className="plan-lane-task-head">
        <button
          type="button"
          className="plan-group-toggle"
          aria-expanded={!collapsed}
          aria-label={collapsed ? `Unterschritte von „${title}“ einblenden` : `Unterschritte von „${title}“ ausblenden`}
          onClick={(event) => {
            event.stopPropagation();
            onToggle();
          }}
          onMouseDown={(event) => event.stopPropagation()}
          onDragStart={(event) => {
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          {collapsed ? '▸' : '▾'}
        </button>
        <span className="plan-lane-task-label">{title}</span>
        {collapsed ? <span className="plan-group-count">{substeps.length}</span> : null}
      </div>
      {!collapsed ? (
        <div className="plan-lane-substeps">
          {substeps.map((substep, index) => {
            const duration =
              typeof substep.durationMinutes === 'number' && substep.durationMinutes > 0
                ? substep.durationMinutes
                : 1;
            const detail = [
              substep.title,
              typeof substep.durationMinutes === 'number'
                ? formatMinutes(Math.round(substep.durationMinutes))
                : '',
              substep.instruction && substep.instruction !== substep.title ? substep.instruction : '',
            ]
              .filter(Boolean)
              .join(' · ');
            const intrinsicActivity = taskActivity(substep);
            const activity =
              intrinsicActivity === 'busy' ? 'busy' : blockedWait ? 'blocked' : 'waiting';
            return (
              <span
                key={`${substep.id}-${index}`}
                className={`plan-lane-substep plan-lane-substep-${activity}`}
                style={{ flexGrow: duration, flexBasis: 0 }}
                title={detail}
              >
                <span className="plan-lane-substep-label">{substep.title}</span>
              </span>
            );
          })}
        </div>
      ) : null}
    </>
  );
}
