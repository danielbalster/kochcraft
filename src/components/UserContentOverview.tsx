import { useEffect, useMemo, useState } from 'react';
import {
  USER_CONTENT_COLLECTIONS,
  allUserContentEntries,
  collectionKindLabel,
  collectionLabel,
  deleteUserContentItem,
  downloadUserContentExport,
  entryTitle,
  importSummaryText,
  importUserContentJson,
  loadProjectContent,
  reconcileSummaryText,
  reconcileUserContentNow,
  restoreUserContentItem,
  revertUserContentOverride,
  type ProjectContentData,
} from '../lib/userContent';
import { useConflictDialogControl, useUserContent } from '../lib/useUserContent';
import { normalizeText } from '../lib/recipes';
import type {
  UserContentCollection,
  UserContentDatabaseCollection,
  UserContentReference,
  UserContentStatus,
} from '../lib/types';
import { ReferenceWarningDialog } from './ReferenceWarningDialog';

const statusLabels: Record<UserContentStatus, string> = {
  new: 'Neu',
  modified: 'Geändert',
  deleted: 'Gelöscht',
};

function projectItemFor(
  project: ProjectContentData | null,
  collection: UserContentCollection,
  id: string,
): unknown {
  if (!project) return undefined;
  if (collection === 'recipes') return project.recipes.find((recipe) => recipe.id === id);
  return (project.database[collection] as { id: string }[]).find((item) => item.id === id);
}

export function UserContentOverview({
  onOpenRecipe,
  onOpenDatabaseEntry,
  onMessage,
}: {
  onOpenRecipe: (recipeId: string) => void;
  onOpenDatabaseEntry: (collection: UserContentDatabaseCollection, id: string) => void;
  onMessage: (message: string) => void;
}) {
  const snapshot = useUserContent();
  const { openDialog } = useConflictDialogControl();
  const [project, setProject] = useState<ProjectContentData | null>(null);
  const [kind, setKind] = useState<'all' | UserContentCollection>('all');
  const [status, setStatus] = useState<'all' | UserContentStatus>('all');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState<{ title: string; references: UserContentReference[] } | null>(null);

  useEffect(() => {
    let active = true;
    loadProjectContent()
      .then((loaded) => {
        if (active) setProject(loaded);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const document = snapshot.document;
  const entries = useMemo(() => {
    if (!document) return [];
    const token = normalizeText(query.trim());
    return allUserContentEntries(document)
      .map(({ collection, entry }) => {
        const projectItem = projectItemFor(project, collection, entry.id);
        return {
          collection,
          entry,
          title: entryTitle(collection, entry, projectItem),
          baseTitle: projectItem ? entryTitle(collection, { id: entry.id }, projectItem) : '',
        };
      })
      .filter((item) => {
        if (kind !== 'all' && item.collection !== kind) return false;
        if (status !== 'all' && item.entry.status !== status) return false;
        if (token && !normalizeText(`${item.title} ${item.entry.id}`).includes(token)) return false;
        return true;
      })
      .sort(
        (a, b) =>
          a.collection.localeCompare(b.collection) ||
          a.title.localeCompare(b.title, 'de') ||
          a.entry.id.localeCompare(b.entry.id),
      );
  }, [document, kind, status, query, project]);

  if (!document) {
    return (
      <div className="user-content-overview">
        <p className="status-note">Änderungen werden geladen ...</p>
      </div>
    );
  }

  const exportChanges = async () => {
    downloadUserContentExport(document);
    onMessage('Änderungen als JSON exportiert.');
  };

  const importChanges = async (file: File) => {
    setBusy(true);
    try {
      const text = await file.text();
      const { summary, reconciliation } = await importUserContentJson(text);
      onMessage(
        `Änderungen importiert: ${importSummaryText(summary)}. Abgleich: ${reconcileSummaryText(reconciliation)}.`,
      );
    } catch (error) {
      onMessage(error instanceof Error ? error.message : 'Die Änderungsdatei konnte nicht importiert werden.');
    } finally {
      setBusy(false);
    }
  };

  const runReconcile = async () => {
    setBusy(true);
    try {
      const summary = await reconcileUserContentNow();
      onMessage(`Abgleich abgeschlossen: ${reconcileSummaryText(summary)}.`);
    } catch (error) {
      onMessage(error instanceof Error ? error.message : 'Abgleich fehlgeschlagen.');
    } finally {
      setBusy(false);
    }
  };

  const openEntry = (collection: UserContentCollection, id: string, entryStatus: UserContentStatus) => {
    if (entryStatus === 'deleted') return;
    if (collection === 'recipes') {
      onOpenRecipe(id);
      return;
    }
    onOpenDatabaseEntry(collection, id);
  };

  const removeNew = async (collection: UserContentCollection, id: string, title: string) => {
    if (!window.confirm(`„${title}“ wirklich löschen?`)) return;
    try {
      const result = await deleteUserContentItem(collection, id);
      if (!result.ok && result.references.length > 0) {
        setWarning({ title, references: result.references });
        return;
      }
      onMessage(result.ok ? `„${title}“ gelöscht.` : `„${title}“ konnte nicht gelöscht werden.`);
    } catch (error) {
      onMessage(error instanceof Error ? error.message : `„${title}“ konnte nicht gelöscht werden.`);
    }
  };

  const revertOverride = async (collection: UserContentCollection, id: string, title: string) => {
    if (!window.confirm(`Änderung an „${title}“ verwerfen und den Projektzustand wiederherstellen?`)) return;
    try {
      const ok = await revertUserContentOverride(collection, id);
      onMessage(ok ? `Änderung an „${title}“ verworfen.` : `Keine Änderung zum Verwerfen gefunden.`);
    } catch (error) {
      onMessage(error instanceof Error ? error.message : `Änderung an „${title}“ konnte nicht verworfen werden.`);
    }
  };

  const restoreHidden = async (collection: UserContentCollection, id: string, title: string) => {
    try {
      const ok = await restoreUserContentItem(collection, id);
      onMessage(ok ? `„${title}“ wiederhergestellt.` : `„${title}“ konnte nicht wiederhergestellt werden.`);
    } catch (error) {
      onMessage(error instanceof Error ? error.message : `„${title}“ konnte nicht wiederhergestellt werden.`);
    }
  };

  const lastReconcile = document.lastReconcile;

  return (
    <div className="user-content-overview">
      <section className="card editor-section">
        <div className="editor-section-head">
          <div>
            <h2>Meine Änderungen</h2>
            <p className="fine-print">
              Eigene Rezepte, Überschreibungen und ausgeblendete Projekt-Einträge liegen lokal im Browser und werden
              mit den Projektinhalten zusammengeführt.
            </p>
          </div>
          <div className="button-row">
            <button type="button" className="button button-small button-primary" onClick={() => void exportChanges()}>
              Änderungen exportieren
            </button>
            <label className="button button-small button-ghost editor-file-button">
              Änderungen importieren
              <input
                type="file"
                accept="application/json,.json"
                disabled={busy}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void importChanges(file);
                  event.target.value = '';
                }}
              />
            </label>
            <button
              type="button"
              className="button button-small button-ghost"
              onClick={() => void runReconcile()}
              disabled={busy}
            >
              Abgleich prüfen
            </button>
          </div>
        </div>

        {snapshot.conflict ? (
          <div className="info-box">
            <strong>Inkompatible Änderungen:</strong> {snapshot.conflict.affected} Einträge passen nicht zur aktuellen
            Schema-Version.{' '}
            <button type="button" className="button button-small button-ghost" onClick={openDialog}>
              Dialog öffnen
            </button>
          </div>
        ) : null}

        {lastReconcile ? (
          <div className="info-box">
            <strong>Letzter Abgleich:</strong> {reconcileSummaryText(lastReconcile)}
            {lastReconcile.details && lastReconcile.details.length > 0 ? (
              <details className="editor-details">
                <summary>Details ({lastReconcile.details.length})</summary>
                <ul className="editor-issues">
                  {lastReconcile.details.map((detail, index) => (
                    <li key={index}>{detail}</li>
                  ))}
                </ul>
              </details>
            ) : null}
          </div>
        ) : null}

        <div className="changes-filters">
          <label className="field">
            <span>Suche</span>
            <input
              className="input"
              type="search"
              placeholder="Name oder ID suchen ..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Art</span>
            <select className="select" value={kind} onChange={(event) => setKind(event.target.value as typeof kind)}>
              <option value="all">Alle Arten</option>
              {USER_CONTENT_COLLECTIONS.map((collection) => (
                <option key={collection} value={collection}>
                  {collectionLabel(collection)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Status</span>
            <select
              className="select"
              value={status}
              onChange={(event) => setStatus(event.target.value as typeof status)}
            >
              <option value="all">Alle Status</option>
              <option value="new">Neu</option>
              <option value="modified">Geändert</option>
              <option value="deleted">Gelöscht</option>
            </select>
          </label>
        </div>

        <p className="fine-print">
          {entries.length} von {allUserContentEntries(document).length} Änderung(en)
        </p>

        {entries.length === 0 ? (
          <p className="fine-print">
            {allUserContentEntries(document).length === 0
              ? 'Noch keine eigenen Änderungen vorhanden.'
              : 'Keine Änderungen für die aktuellen Filter gefunden.'}
          </p>
        ) : (
          <ul className="changes-list">
            {entries.map(({ collection, entry, title, baseTitle }) => (
              <li key={`${collection}:${entry.id}`} className="changes-item">
                <div className="changes-item-copy">
                  <span className={`pill user-content-status-${entry.status}`}>{statusLabels[entry.status]}</span>
                  <span className="pill pill-soft">{collectionKindLabel(collection)}</span>
                  <strong>{title || entry.id}</strong>
                  <span className="fine-print">
                    {entry.id}
                    {entry.status === 'modified' && baseTitle && baseTitle !== title
                      ? ` · basiert auf ${baseTitle}`
                      : ''}
                    {entry.branchedFrom ? ` · verzweigt von ${entry.branchedFrom}` : ''}
                  </span>
                </div>
                <div className="changes-item-actions">
                  {entry.status !== 'deleted' ? (
                    <button
                      type="button"
                      className="button button-small button-ghost"
                      onClick={() => openEntry(collection, entry.id, entry.status)}
                    >
                      Öffnen
                    </button>
                  ) : null}
                  {entry.status === 'new' ? (
                    <button
                      type="button"
                      className="button button-small button-ghost"
                      onClick={() => void removeNew(collection, entry.id, title || entry.id)}
                    >
                      Entfernen
                    </button>
                  ) : null}
                  {entry.status === 'modified' ? (
                    <button
                      type="button"
                      className="button button-small button-ghost"
                      onClick={() => void revertOverride(collection, entry.id, title || entry.id)}
                    >
                      Änderung verwerfen
                    </button>
                  ) : null}
                  {entry.status === 'deleted' ? (
                    <button
                      type="button"
                      className="button button-small button-ghost"
                      onClick={() => void restoreHidden(collection, entry.id, title || entry.id)}
                    >
                      Wiederherstellen
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <ReferenceWarningDialog
        title={warning?.title ?? ''}
        references={warning?.references ?? null}
        onClose={() => setWarning(null)}
      />
    </div>
  );
}
