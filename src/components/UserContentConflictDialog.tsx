import { useState } from 'react';
import {
  allUserContentEntries,
  collectionKindLabel,
  confirmUserContentSchemaConflict,
  downloadUserContentExport,
  entryTitle,
  reconcileSummaryText,
} from '../lib/userContent';
import { useConflictDialogControl, useUserContent } from '../lib/useUserContent';

export function UserContentConflictDialog() {
  const snapshot = useUserContent();
  const { open: conflictOpen, closeDialog } = useConflictDialogControl();
  const open = conflictOpen;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const conflict = snapshot.conflict;
  if (!open || !conflict) return null;
  const entries = allUserContentEntries(conflict.document);

  const confirm = async () => {
    if (
      !window.confirm(
        'Alle inkompatiblen Änderungen endgültig verwerfen? Exportiere sie vorher, falls du sie behalten möchtest.',
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await confirmUserContentSchemaConflict();
      closeDialog();
    } catch (confirmError) {
      setError(confirmError instanceof Error ? confirmError.message : 'Verwerfen fehlgeschlagen.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="settings-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeDialog();
      }}
    >
      <div
        className="settings-dialog schema-conflict-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="schema-conflict-heading"
      >
        <div className="settings-dialog-head">
          <div>
            <span className="eyebrow">Projekt-Update</span>
            <h2 id="schema-conflict-heading">Änderungen nicht mehr kompatibel</h2>
          </div>
          <button type="button" className="button button-small button-ghost" onClick={closeDialog} disabled={busy}>
            Später
          </button>
        </div>
        <p>
          Die Projektinhalte verwenden jetzt Schema-Version {conflict.manifest.contentSchemaVersion}. Deine Änderungen
          wurden mit Version {conflict.document.schemaVersion} erstellt und können nicht automatisch übernommen werden.
        </p>
        <p className="fine-print">
          Du kannst deine Änderungen vor dem Verwerfen als JSON exportieren. Die Projektinhalte bleiben in jedem Fall
          nutzbar.
        </p>
        {entries.length > 0 ? (
          <div className="schema-conflict-affected">
            <strong>Betroffene Änderungen ({entries.length})</strong>
            <ul className="editor-issues schema-conflict-list">
              {entries.map(({ collection, entry }) => (
                <li key={`${collection}:${entry.id}`}>
                  {collectionKindLabel(collection)}: {entryTitle(collection, entry)}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="fine-print">Es sind keine eigenen Änderungen betroffen.</p>
        )}
        {error ? (
          <p className="fine-print settings-update-status-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="button-row">
          <button
            type="button"
            className="button button-small button-ghost"
            onClick={() => downloadUserContentExport(conflict.document)}
            disabled={busy}
          >
            Änderungen exportieren
          </button>
          <button
            type="button"
            className="button button-small button-primary"
            onClick={() => void confirm()}
            disabled={busy}
          >
            {busy ? 'Wird verworfen …' : 'Inkompatible Änderungen verwerfen'}
          </button>
        </div>
        {conflict.document.lastReconcile ? (
          <p className="fine-print">Letzter Abgleich: {reconcileSummaryText(conflict.document.lastReconcile)}</p>
        ) : null}
      </div>
    </div>
  );
}
