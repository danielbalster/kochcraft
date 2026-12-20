import { DIET_FLAG_ORDER, dietFlagLabels } from '../lib/dietary';
import { useDietaryFilters } from '../lib/useDietaryFilters';

export function DietaryFilterBar({ title = 'Ernährungsfilter' }: { title?: string }) {
  const { selectedFlags, enabled, hasActiveFilters, toggleFlag, clearFlags, setEnabled } = useDietaryFilters();

  return (
    <section className="dietary-filter" aria-label={title}>
      <div className="dietary-filter-head">
        <label className="checkbox-inline settings-master-toggle">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
          />
          <span className="dietary-filter-label">{title}</span>
        </label>
        {enabled && hasActiveFilters ? (
          <button type="button" className="button button-small button-ghost" onClick={clearFlags}>
            Zurücksetzen
          </button>
        ) : null}
      </div>
      <div className={`dietary-filter-chips${enabled ? '' : ' dietary-filter-chips-disabled'}`}>
        {DIET_FLAG_ORDER.map((flag) => {
          const active = selectedFlags.includes(flag);
          return (
            <button
              key={flag}
              type="button"
              className={`chip-button dietary-chip${active ? ' chip-button-active' : ''}`}
              aria-pressed={active}
              disabled={!enabled}
              onClick={() => toggleFlag(flag)}
            >
              {dietFlagLabels[flag]}
            </button>
          );
        })}
      </div>
      {!enabled ? (
        <p className="fine-print">
          Der Ernährungsfilter ist aus. Es werden keine Ernährungs-Tags angezeigt und keine Ergebnisse gefiltert.
        </p>
      ) : hasActiveFilters ? (
        <p className="fine-print">
          Gilt für Rezepte und Zutaten. Es werden nur Einträge gezeigt, die alle aktiven Kriterien bestätigt erfüllen.
        </p>
      ) : (
        <p className="fine-print">Wähle Kriterien aus, um Rezepte und Zutaten danach zu filtern.</p>
      )}
    </section>
  );
}
