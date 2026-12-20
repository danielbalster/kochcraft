import { useEffect } from 'react';
import { checkForAppUpdate, useAppUpdate } from '../lib/appUpdate';
import { useAllergenSettings } from '../lib/useAllergenSettings';
import { useEditorDatabase } from '../lib/useEditorDatabase';
import { DietaryFilterBar } from './DietaryFilterBar';
import { UpdateIcon } from './Icons';

function updateStatusMessage(status: ReturnType<typeof useAppUpdate>['status']): string | null {
  switch (status) {
    case 'checking':
      return 'Suche nach einer neuen Version …';
    case 'up-to-date':
      return 'Du hast bereits die neueste Version.';
    case 'updating':
      return 'Neue Version gefunden. Die App wird aktualisiert und neu geladen …';
    case 'unsupported':
      return 'In dieser Umgebung ist keine Aktualisierung über den Server möglich.';
    case 'error':
      return 'Update-Prüfung fehlgeschlagen. Bitte prüfe deine Internetverbindung und versuche es erneut.';
    default:
      return null;
  }
}

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { database } = useEditorDatabase();
  const appUpdate = useAppUpdate();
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
  const updateBusy = appUpdate.status === 'checking' || appUpdate.status === 'updating';
  const updateMessage = updateStatusMessage(appUpdate.status);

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

        <section className="settings-section" aria-label="App aktualisieren">
          <span className="settings-section-title">App aktualisieren</span>
          <p className="fine-print">
            Lädt die neueste Version von Kochcraft vom Server. Deine lokalen Einstellungen, Fortschritte und Rezepte
            bleiben erhalten.
          </p>
          <div className="settings-update-row">
            <button
              type="button"
              className="button button-small button-ghost"
              onClick={() => void checkForAppUpdate()}
              disabled={updateBusy}
            >
              <UpdateIcon width={17} height={17} />
              {appUpdate.status === 'checking'
                ? 'Suche nach Update …'
                : appUpdate.status === 'updating'
                  ? 'Wird aktualisiert …'
                  : 'Nach Update suchen'}
            </button>
            {updateMessage ? (
              <p
                className={`fine-print settings-update-status${appUpdate.status === 'error' ? ' settings-update-status-error' : ''}`}
                role={appUpdate.status === 'error' ? 'alert' : 'status'}
                aria-live="polite"
              >
                {updateMessage}
              </p>
            ) : null}
          </div>
          {updateBusy ? (
            <div
              className="settings-update-progress"
              role="progressbar"
              aria-label="Update wird geprüft und geladen"
            >
              <span className="settings-update-progress-bar" />
            </div>
          ) : null}
        </section>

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
