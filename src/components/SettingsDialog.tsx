import { useEffect } from 'react';
import { useAllergenSettings } from '../lib/useAllergenSettings';
import { useEditorDatabase } from '../lib/useEditorDatabase';
import { DietaryFilterBar } from './DietaryFilterBar';

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { database } = useEditorDatabase();
  const { enabled, excludedIds, toggleEnabled, setAllergenVisible, showAll } = useAllergenSettings();

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;
  const allergens = database?.allergens ?? [];
  const visibleCount = allergens.filter((entry) => !excludedIds.includes(entry.id)).length;

  return (
    <div
      className="settings-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="settings-dialog" role="dialog" aria-modal="true" aria-labelledby="settings-heading">
        <div className="settings-dialog-head">
          <div>
            <span className="eyebrow">Lokal auf diesem Gerät</span>
            <h2 id="settings-heading">Einstellungen</h2>
          </div>
          <button type="button" className="button button-small button-ghost" onClick={onClose}>
            Schließen
          </button>
        </div>

        <section className="settings-section" aria-label="Ernährungsfilter">
          <DietaryFilterBar />
        </section>

        <section className="settings-section" aria-label="Allergene">
          <div className="settings-section-head">
            <label className="checkbox-inline settings-master-toggle">
              <input type="checkbox" checked={enabled} onChange={toggleEnabled} />
              <span className="settings-section-title">Allergene</span>
            </label>
            {enabled && allergens.length > 0 ? (
              <span className="fine-print">
                {visibleCount} von {allergens.length} sichtbar
              </span>
            ) : null}
          </div>
          <p className="fine-print">
            Zeigt Allergene in Rezepten und bei Zutaten an. Du kannst festlegen, welche Allergene angezeigt werden.
          </p>
          {enabled ? (
            allergens.length > 0 ? (
              <>
                <div className="settings-allergen-actions">
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={showAll}
                    disabled={excludedIds.length === 0}
                  >
                    Alle auswählen
                  </button>
                </div>
                <ul className="settings-allergen-list">
                  {allergens.map((allergen) => (
                    <li key={allergen.id}>
                      <label className="settings-allergen-item">
                        <input
                          type="checkbox"
                          checked={!excludedIds.includes(allergen.id)}
                          onChange={(event) => setAllergenVisible(allergen.id, event.target.checked)}
                        />
                        <span>
                          <strong>{allergen.name}</strong>
                          {allergen.description ? <span className="fine-print">{allergen.description}</span> : null}
                          {allergen.note ? <span className="fine-print">Hinweis: {allergen.note}</span> : null}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="fine-print">Allergen-Datenbank wird geladen ...</p>
            )
          ) : null}
        </section>
      </div>
    </div>
  );
}
