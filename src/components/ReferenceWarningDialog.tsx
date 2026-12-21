import { Link } from 'react-router-dom';
import type { UserContentReference } from '../lib/types';

function referenceKindLabel(kind: UserContentReference['kind']): string {
  if (kind === 'menu') return 'Menü';
  if (kind === 'recipe') return 'Rezept';
  if (kind === 'ingredient') return 'Zutat';
  if (kind === 'equipment') return 'Gerät';
  if (kind === 'processing') return 'Processing';
  if (kind === 'unit') return 'Einheit';
  return 'Allergen';
}

export function ReferenceWarningDialog({
  title,
  references,
  onClose,
}: {
  title: string;
  references: UserContentReference[] | null;
  onClose: () => void;
}) {
  if (!references || references.length === 0) return null;
  return (
    <div
      className="settings-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="settings-dialog reference-warning-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reference-warning-heading"
      >
        <div className="settings-dialog-head">
          <div>
            <span className="eyebrow">Verweis-Schutz</span>
            <h2 id="reference-warning-heading">Löschen nicht möglich</h2>
          </div>
          <button type="button" className="button button-small button-ghost" onClick={onClose}>
            Schließen
          </button>
        </div>
        <p className="fine-print">
          „{title}“ wird noch verwendet. Löse zuerst diese Verweise oder entferne die verweisenden Einträge:
        </p>
        <ul className="reference-warning-list">
          {references.map((reference) => (
            <li key={`${reference.kind}:${reference.id}:${reference.detail}`}>
              <span className="pill pill-soft">{referenceKindLabel(reference.kind)}</span>
              <span className="reference-warning-copy">
                <strong>{reference.title}</strong>
                <span className="fine-print">{reference.detail}</span>
              </span>
              <Link to={reference.path} className="button button-small button-ghost" onClick={onClose}>
                Öffnen
              </Link>
            </li>
          ))}
        </ul>
        <div className="button-row">
          <button type="button" className="button button-small button-ghost" onClick={onClose}>
            Abbrechen
          </button>
        </div>
      </div>
    </div>
  );
}
