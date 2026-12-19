import { CheckIcon } from './Icons';
import { stepTestTargetLabel } from '../lib/stepTests';
import type { StepTest } from '../lib/types';

interface StepTestChecklistProps {
  tests?: StepTest[];
  checkedIds?: string[];
  onToggle?: (testId: string) => void;
  interactive?: boolean;
}

export function StepTestChecklist({
  tests,
  checkedIds = [],
  onToggle,
  interactive = false,
}: StepTestChecklistProps) {
  if (!tests || tests.length === 0) return null;
  return (
    <div className="step-tests">
      <span className="detail-label">Prüfungen</span>
      <ul className="step-test-list">
        {tests.map((test) => {
          const checked = checkedIds.includes(test.id);
          const target = stepTestTargetLabel(test);
          const body = (
            <>
              <span className="step-test-check" aria-hidden="true">
                {checked ? <CheckIcon width={14} height={14} /> : null}
              </span>
              <span className="step-test-copy">
                <span className="step-test-title">
                  <strong>{test.label}</strong>
                  {target ? <span className="step-test-target">{target}</span> : null}
                </span>
                {test.description ? (
                  <span className="step-test-description">{test.description}</span>
                ) : null}
              </span>
            </>
          );
          return (
            <li key={test.id} className={`step-test-item${checked ? ' step-test-done' : ''}`}>
              {interactive ? (
                <label className="step-test-toggle">
                  <input
                    type="checkbox"
                    className="checkbox-input"
                    checked={checked}
                    onChange={() => onToggle?.(test.id)}
                  />
                  {body}
                </label>
              ) : (
                <div className="step-test-static">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
