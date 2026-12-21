import { StepTestChecklist } from './StepTestChecklist';
import { formatMinutes } from '../lib/recipes';
import type { TaskSubstep } from '../lib/types';

export function TaskSubstepList({ substeps }: { substeps: TaskSubstep[] | undefined }) {
  if (!substeps || substeps.length === 0) return null;
  return (
    <div className="task-substeps">
      <strong>Unterschritte für diesen Arbeitsschritt</strong>
      <ol className="task-substeps-list">
        {substeps.map((substep, index) => (
          <li key={`${substep.id}-${index}`}>
            <div className="task-substeps-head">
              <span>{substep.title}</span>
              {typeof substep.durationMinutes === 'number' ? (
                <span className="fine-print">{formatMinutes(Math.round(substep.durationMinutes))}</span>
              ) : null}
            </div>
            {substep.instruction && substep.instruction !== substep.title ? (
              <p>{substep.instruction}</p>
            ) : null}
            <StepTestChecklist tests={substep.tests} />
          </li>
        ))}
      </ol>
    </div>
  );
}
