import { DIET_FLAG_ORDER, dietFlagLabels } from '../lib/dietary';
import { useDietaryFilters } from '../lib/useDietaryFilters';

export function DietaryFilterBar({ title = 'Ernährungsfilter' }: { title?: string }) {
  const { activeFlags, hasActiveFilters, toggleFlag, clearFlags } = useDietaryFilters();

  return (
    <section className="dietary-filter" aria-label={title}>
      <div className="dietary-filter-head">
        <span className="dietary-filter-label">{title}</span>
        {hasActiveFilters ? (
          <button type="button" className="button button-small button-ghost" onClick={clearFlags}>
            Zurücksetzen
          </button>
        ) : null}
      </div>
      <div className="dietary-filter-chips">
        {DIET_FLAG_ORDER.map((flag) => {
          const active = activeFlags.includes(flag);
          return (
            <button
              key={flag}
              type="button"
              className={`chip-button dietary-chip${active ? ' chip-button-active' : ''}`}
              aria-pressed={active}
              onClick={() => toggleFlag(flag)}
            >
              {dietFlagLabels[flag]}
            </button>
          );
        })}
      </div>
      {hasActiveFilters ? (
        <p className="fine-print">
          Gilt für Rezepte und Zutaten. Es werden nur Einträge gezeigt, die alle aktiven Kriterien bestätigt erfüllen.
        </p>
      ) : null}
    </section>
  );
}
