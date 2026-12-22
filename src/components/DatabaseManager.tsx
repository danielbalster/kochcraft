import { useEffect, useMemo, useState } from 'react';
import {
  collectionLabel,
  databaseUnitLabels,
  exportDatabasePayload,
  mergeSummaryText,
  newCollectionItemId,
  parseImportedDatabase,
  removeDatabaseCollectionItem,
  updateDatabaseCollectionItem,
} from '../lib/editorDatabase';
import { DietBadges } from './DietBadges';
import { ingredientMatchesDiet } from '../lib/dietary';
import { variationAxisId } from '../lib/equipmentVariations';
import { downloadBlob } from '../lib/recipeEditor';
import { normalizeText } from '../lib/recipes';
import {
  applyDatabaseItemToUserContent,
  deleteUserContentItem,
  importSummaryText,
  mergeImportedEditorDatabase,
} from '../lib/userContent';
import { useDietaryFilters } from '../lib/useDietaryFilters';
import type {
  EditorCollection,
  EditorDatabase,
  StoredAllergen,
  StoredEquipmentItem,
  StoredIngredient,
  StoredProcessingItem,
  StoredUnitItem,
  UserContentReference,
  EquipmentVariationAxis,
} from '../lib/types';
import { RefIcon } from './CatalogRef';
import { ImagePickerField } from './ImagePickerField';
import { CommaListField, IdCheckboxPicker, UnitField } from './RecipeEditorForms';
import { ReferenceWarningDialog } from './ReferenceWarningDialog';

const collections: EditorCollection[] = ['ingredients', 'equipment', 'processing', 'units', 'allergens'];

type StoredAny = StoredIngredient | StoredEquipmentItem | StoredProcessingItem | StoredUnitItem | StoredAllergen;

function displayName(item: StoredAny): string {
  return 'label' in item ? item.label : item.name;
}

function defaultUnitForUnits(units: string[]): string | undefined {
  return units.includes('Stück') ? 'Stück' : undefined;
}

function variationNotesText(notes?: Record<string, string>): string {
  return Object.entries(notes ?? {})
    .map(([key, note]) => `${key}: ${note}`)
    .join('\n');
}

function parseVariationNotes(raw: string): Record<string, string> | undefined {
  const notes: Record<string, string> = {};
  for (const line of raw.split('\n')) {
    const separator = line.indexOf(':');
    if (separator <= 0) continue;
    const key = line.slice(0, separator).trim();
    const note = line.slice(separator + 1).trim();
    if (key && note) notes[key] = note;
  }
  return Object.keys(notes).length > 0 ? notes : undefined;
}

function VariationAxesEditor({
  axes,
  onChange,
}: {
  axes: EquipmentVariationAxis[];
  onChange: (next: EquipmentVariationAxis[] | undefined) => void;
}) {
  const updateAxis = (index: number, patch: Partial<EquipmentVariationAxis>) => {
    onChange(axes.map((axis, axisIndex) => (axisIndex === index ? { ...axis, ...patch } : axis)));
  };
  const removeAxis = (index: number) => onChange(axes.filter((_, axisIndex) => axisIndex !== index));
  const addAxis = () => {
    const used = new Set(axes.map((axis) => axis.id));
    let index = axes.length + 1;
    let id = variationAxisId('Neues Merkmal', index - 1);
    while (used.has(id)) {
      index += 1;
      id = variationAxisId('Neues Merkmal', index - 1);
    }
    onChange([...axes, { id, label: 'Neues Merkmal', options: [] }]);
  };
  return (
    <div className="field field-wide">
      <span>Variationen</span>
      <div className="database-variation-list">
        {axes.map((axis, index) => (
          <div className="database-variation-axis" key={axis.id}>
            <div className="form-grid form-grid-compact">
              <label className="field">
                <span>Merkmal</span>
                <input
                  className="input"
                  value={axis.label}
                  onChange={(event) => updateAxis(index, { label: event.target.value })}
                />
              </label>
              <label className="field">
                <span>Optionen</span>
                <CommaListField
                  value={axis.options}
                  placeholder="Option 1, Option 2"
                  onChange={(options) => updateAxis(index, { options })}
                />
              </label>
              <label className="field">
                <span>Standard</span>
                <select
                  className="select"
                  value={axis.defaultOption ?? ''}
                  onChange={(event) => updateAxis(index, { defaultOption: event.target.value || undefined })}
                >
                  <option value="">Erste Option</option>
                  {axis.options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field field-wide">
                <span>Hinweise (Wert: Hinweis pro Zeile)</span>
                <textarea
                  className="textarea"
                  rows={3}
                  value={variationNotesText(axis.notes)}
                  onChange={(event) => updateAxis(index, { notes: parseVariationNotes(event.target.value) })}
                />
              </label>
            </div>
            <button type="button" className="button button-ghost button-small" onClick={() => removeAxis(index)}>
              Merkmal entfernen
            </button>
          </div>
        ))}
        <button type="button" className="button button-ghost button-small" onClick={addAxis}>
          Merkmal hinzufügen
        </button>
      </div>
    </div>
  );
}

export function DatabaseManager({
  database: sourceDatabase,
  initialTarget,
  onMessage,
}: {
  database: EditorDatabase;
  initialTarget?: { collection: EditorCollection; id?: string } | null;
  onMessage: (message: string) => void;
}) {
  const [database, setDatabase] = useState<EditorDatabase>(sourceDatabase);
  const [collection, setCollection] = useState<EditorCollection>('ingredients');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [warning, setWarning] = useState<{ title: string; references: UserContentReference[] } | null>(null);
  const { activeFlags, hasActiveFilters } = useDietaryFilters();

  useEffect(() => {
    setDatabase(sourceDatabase);
  }, [sourceDatabase]);

  useEffect(() => {
    if (!initialTarget) return;
    setCollection(initialTarget.collection);
    setFilter('');
    if (initialTarget.id) setSelectedId(initialTarget.id);
  }, [initialTarget]);

  const items = database[collection] as StoredAny[];
  const selected = items.find((item) => item.id === selectedId) ?? null;
  const unitLabels = useMemo(() => databaseUnitLabels(database), [database]);

  useEffect(() => {
    if (!selectedId || !items.some((item) => item.id === selectedId)) {
      setSelectedId(items[0]?.id ?? null);
    }
  }, [collection, items, selectedId]);

  const visibleItems = useMemo(() => {
    const query = normalizeText(filter.trim());
    const dietItems =
      collection === 'ingredients' && activeFlags.length > 0
        ? items.filter((item) => ingredientMatchesDiet(item as StoredIngredient, activeFlags))
        : items;
    if (!query) return dietItems;
    return dietItems.filter((item) => {
      const haystack = [
        displayName(item),
        'category' in item ? item.category ?? '' : '',
        'tags' in item && item.tags ? item.tags.join(' ') : '',
      ].join(' ');
      return normalizeText(haystack).includes(query);
    });
  }, [items, filter, collection, activeFlags]);

  const persistItem = (collectionName: EditorCollection, item: StoredAny, isNew: boolean) => {
    const now = Date.now();
    const userStatus = isNew || item.userStatus === 'new' ? 'new' : 'modified';
    const optimistic = {
      ...item,
      updatedAt: now,
      origin: isNew || item.origin === 'local' || item.origin === 'branch' ? 'local' : item.origin,
      modified: true,
      userStatus,
    } as StoredAny;
    setDatabase((current) => updateDatabaseCollectionItem(current, collectionName, optimistic as never, isNew));
    void applyDatabaseItemToUserContent(collectionName, optimistic as unknown as Record<string, unknown>).catch(
      (error) => {
        setDatabase(sourceDatabase);
        onMessage(error instanceof Error ? error.message : 'Speichern fehlgeschlagen.');
      },
    );
  };

  const patchSelected = (patch: Record<string, unknown>) => {
    if (!selected) return;
    persistItem(collection, { ...selected, ...patch } as StoredAny, false);
  };

  const addItem = () => {
    const now = Date.now();
    const id = newCollectionItemId(collection);
    let item: StoredAny;
    if (collection === 'ingredients') {
      item = {
        id,
        name: 'Neue Zutat',
        defaultUnit: defaultUnitForUnits(unitLabels),
        updatedAt: now,
        origin: 'local',
        modified: true,
        userStatus: 'new',
      };
    } else if (collection === 'equipment') {
      item = {
        id,
        name: 'Neues Gerät',
        category: 'Allgemein',
        updatedAt: now,
        origin: 'local',
        modified: true,
        userStatus: 'new',
      };
    } else if (collection === 'processing') {
      item = {
        id,
        name: 'Neues Processing',
        category: '',
        updatedAt: now,
        origin: 'local',
        modified: true,
        userStatus: 'new',
      };
    } else if (collection === 'allergens') {
      item = {
        id,
        name: 'Neues Allergen',
        description: '',
        note: '',
        updatedAt: now,
        origin: 'local',
        modified: true,
        userStatus: 'new',
      };
    } else {
      item = {
        id,
        label: 'Neue Einheit',
        updatedAt: now,
        origin: 'local',
        modified: true,
        userStatus: 'new',
      };
    }
    persistItem(collection, item, true);
    setSelectedId(id);
  };

  const requestDelete = async (collectionName: EditorCollection, item: StoredAny) => {
    const title = displayName(item) || 'Eintrag';
    if (item.userStatus === 'modified') {
      if (!window.confirm(`Änderung an "${title}" verwerfen und den Projektzustand wiederherstellen?`)) return;
      const result = await deleteUserContentItem(collectionName, item.id);
      if (!result.ok && result.references.length > 0) {
        setWarning({ title, references: result.references });
        return;
      }
      onMessage(result.ok ? `Änderung an "${title}" verworfen.` : `Keine Änderung zum Verwerfen gefunden.`);
      return;
    }
    const isOwn = item.userStatus === 'new';
    const question = isOwn
      ? `"${title}" wirklich löschen?`
      : `"${title}" aus dem Katalog ausblenden?`;
    if (!window.confirm(question)) return;
    const result = await deleteUserContentItem(collectionName, item.id);
    if (!result.ok && result.references.length > 0) {
      setWarning({ title, references: result.references });
      return;
    }
    if (!result.ok) {
      onMessage(`"${title}" konnte nicht geändert werden.`);
      return;
    }
    if (result.action === 'hidden' || result.action === 'removed') {
      setDatabase((current) => removeDatabaseCollectionItem(current, collectionName, item.id));
      const rest = (database[collectionName] as StoredAny[]).filter((entry) => entry.id !== item.id);
      if (selectedId === item.id) setSelectedId(rest[0]?.id ?? null);
      onMessage(result.action === 'hidden' ? `"${title}" ausgeblendet.` : `"${title}" gelöscht.`);
      return;
    }
    onMessage(`"${title}" verarbeitet.`);
  };

  const removeSelected = () => {
    if (!selected) return;
    void requestDelete(collection, selected);
  };

  const exportDatabase = () => {
    const payload = exportDatabasePayload(database);
    const blob = new Blob([JSON.stringify(payload, null, 2) + '\n'], { type: 'application/json' });
    downloadBlob('kochcraft-datenbank.json', blob);
    onMessage('Datenbank als JSON exportiert.');
  };

  const importDatabase = async (file: File) => {
    try {
      const text = await file.text();
      const incoming = parseImportedDatabase(text);
      const summary = await mergeImportedEditorDatabase(incoming);
      onMessage(`Datenbank zusammengeführt: ${importSummaryText(summary)}.`);
    } catch {
      onMessage('Die Datenbankdatei konnte nicht gelesen werden.');
    }
  };

  const addUnit = () => {
    const now = Date.now();
    const id = newCollectionItemId('units');
    persistItem(
      'units',
      {
        id,
        label: 'Neue Einheit',
        updatedAt: now,
        origin: 'local',
        modified: true,
        userStatus: 'new',
      },
      true,
    );
  };

  const patchUnit = (unit: StoredUnitItem, label: string) => {
    persistItem('units', { ...unit, label }, false);
  };

  const removeUnit = (unit: StoredUnitItem) => {
    void requestDelete('units', unit);
  };

  const lastMerge = database.lastMerge;
  const ingredientRelationOptions = selected
    ? database.ingredients
        .filter((item) => item.id !== selected.id)
        .map((item) => ({ id: item.id, label: item.name || item.id }))
    : [];
  const equipmentRelationOptions = selected
    ? database.equipment
        .filter((item) => item.id !== selected.id)
        .map((item) => ({ id: item.id, label: item.name || item.id }))
    : [];
  const processingRelationOptions = database.processing.map((item) => ({
    id: item.id,
    label: `${item.name || item.id}${item.action ? ` (${item.action})` : ''}`,
  }));
  const allergenOptions = database.allergens.map((item) => ({
    id: item.id,
    label: item.name || item.id,
  }));

  return (
    <div className="database-manager">
      <section className="card editor-section">
        <div className="editor-section-head">
          <div>
            <h2>Datenbanken</h2>
            <p className="fine-print">
              Zutaten, Geräte, Processings, Einheiten und Allergene liegen im Browser (IndexedDB) und lassen sich als JSON
              exportieren und zusammenführen. Processings beschreiben Tätigkeiten wie schälen, schneiden oder garen
              und steuern die automatische Aufteilung in Unterschritte. Maschinenschnittstelle:{' '}
              <code>window.kochcraft</code> (siehe <code>help()</code>).
            </p>
          </div>
          <div className="button-row">
            <button type="button" className="button button-small button-primary" onClick={exportDatabase}>
              Datenbank exportieren
            </button>
            <label className="button button-small button-ghost editor-file-button">
              Datenbank importieren
              <input
                type="file"
                accept="application/json,.json"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void importDatabase(file);
                  event.target.value = '';
                }}
              />
            </label>
          </div>
        </div>

        {lastMerge ? (
          <div className="info-box">
            <strong>Letzte Zusammenführung:</strong> {mergeSummaryText(lastMerge)}
            {lastMerge.branched.length > 0 ? (
              <details className="editor-details">
                <summary>Verzweigte Einträge ({lastMerge.branched.length})</summary>
                <ul className="editor-issues">
                  {lastMerge.branched.map((entry) => (
                    <li key={entry}>{entry}</li>
                  ))}
                </ul>
              </details>
            ) : null}
          </div>
        ) : null}

        <div className="database-tabs" role="tablist" aria-label="Datenbankbereiche">
          {collections.map((entry) => (
            <button
              key={entry}
              type="button"
              role="tab"
              aria-selected={collection === entry}
              className={`category-chip${collection === entry ? ' active' : ''}`}
              onClick={() => {
                setCollection(entry);
                setFilter('');
              }}
            >
              {collectionLabel(entry)}
              <span className="category-chip-count">{(database[entry] as unknown[]).length}</span>
            </button>
          ))}
        </div>

        {collection === 'units' ? (
          <div className="editor-subsection">
            <div className="editor-subhead">
              <h4>Einheiten</h4>
              <button type="button" className="button button-small button-ghost" onClick={addUnit}>
                Einheit hinzufügen
              </button>
            </div>
            <div className="editor-list">
              {(database.units as StoredUnitItem[]).map((unit) => (
                <div className="editor-inline-row" key={unit.id}>
                  <input
                    className="input"
                    value={unit.label}
                    onChange={(event) => patchUnit(unit, event.target.value)}
                  />
                  <span className="fine-print">ID: {unit.id}</span>
                  <button type="button" className="button button-small button-ghost" onClick={() => removeUnit(unit)}>
                    Entfernen
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="database-layout">
            <div className="database-list-column">
              <div className="editor-subhead">
                <input
                  className="input"
                  type="search"
                  placeholder="Einträge filtern ..."
                  aria-label="Einträge filtern"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                />
                <button type="button" className="button button-small button-primary" onClick={addItem}>
                  Neu
                </button>
              </div>
              {collection === 'ingredients' && hasActiveFilters ? (
                <p className="fine-print">
                  {activeFlags.length} aktive(r) Ernährungsfilter – es werden nur bestätigte Zutaten angezeigt.
                </p>
              ) : null}
              <ul className="database-item-list">
                {visibleItems.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`database-item${item.id === selectedId ? ' database-item-active' : ''}`}
                      onClick={() => setSelectedId(item.id)}
                    >
                      <strong className="database-item-name">
                        {collection === 'ingredients' || collection === 'equipment' ? (
                          <RefIcon
                            image={(item as StoredIngredient | StoredEquipmentItem).image}
                            label={displayName(item)}
                          />
                        ) : null}
                        {displayName(item) || 'Ohne Namen'}
                      </strong>
                      <span className="fine-print">
                        {'category' in item && item.category ? item.category : item.id}
                        {item.branchedFrom ? ' · Variante' : ''}
                        {item.userStatus ? (
                          <span className={`user-content-marker user-content-marker-${item.userStatus}`}>
                            {item.userStatus === 'new' ? 'Eigene' : 'Geändert'}
                          </span>
                        ) : null}
                      </span>
                      {collection === 'ingredients' ? (
                        <DietBadges flags={item as StoredIngredient} showUnknown />
                      ) : null}
                    </button>
                  </li>
                ))}
                {visibleItems.length === 0 ? (
                  <li className="fine-print">
                    {collection === 'ingredients' && hasActiveFilters
                      ? 'Keine passenden Zutaten für die aktiven Ernährungsfilter.'
                      : 'Keine Einträge.'}
                  </li>
                ) : null}
              </ul>
            </div>

            <div className="database-edit-column">
              {!selected ? (
                <p className="fine-print">Wähle einen Eintrag aus oder lege einen neuen an.</p>
              ) : (
                <>
                  <div className="editor-subhead">
                    <h4>
                      {collection === 'ingredients'
                        ? 'Zutat bearbeiten'
                        : collection === 'equipment'
                          ? 'Gerät bearbeiten'
                          : collection === 'allergens'
                            ? 'Allergen bearbeiten'
                            : 'Processing bearbeiten'}
                    </h4>
                    <div className="editor-row-actions">
                      <span className="fine-print">
                        ID: {selected.id}
                        {selected.userStatus ? (
                          <span className={`user-content-marker user-content-marker-${selected.userStatus}`}>
                            {selected.userStatus === 'new' ? 'Eigene' : 'Geändert'}
                          </span>
                        ) : null}
                      </span>
                      <button type="button" className="button button-small button-ghost" onClick={removeSelected}>
                        {selected.userStatus === 'modified' ? 'Verwerfen' : 'Entfernen'}
                      </button>
                    </div>
                  </div>

                  {collection === 'ingredients' ? (
                    <div className="form-grid form-grid-compact">
                      <label className="field">
                        <span>Name</span>
                        <input
                          className="input"
                          value={(selected as StoredIngredient).name}
                          onChange={(event) => patchSelected({ name: event.target.value })}
                        />
                      </label>
                      <label className="field">
                        <span>Kategorie</span>
                        <input
                          className="input"
                          value={(selected as StoredIngredient).category ?? ''}
                          onChange={(event) => patchSelected({ category: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field">
                        <span>Standard-Einheit</span>
                        <UnitField
                          value={(selected as StoredIngredient).defaultUnit}
                          units={unitLabels}
                          onChange={(defaultUnit) => patchSelected({ defaultUnit })}
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Tags (Komma-getrennt)</span>
                        <CommaListField
                          value={(selected as StoredIngredient).tags ?? []}
                          onChange={(tags) => patchSelected({ tags: tags.length ? tags : undefined })}
                        />
                      </label>
                      {(['vegan', 'vegetarian', 'halal', 'kosher'] as const).map((flag) => {
                        const label =
                          flag === 'vegan'
                            ? 'Vegan'
                            : flag === 'vegetarian'
                              ? 'Vegetarisch'
                              : flag === 'halal'
                                ? 'Halal'
                                : 'Kosher';
                        const value = (selected as StoredIngredient)[flag];
                        return (
                          <label className="field" key={flag}>
                            <span>{label}</span>
                            <select
                              className="select"
                              value={value === undefined ? '' : value ? 'true' : 'false'}
                              onChange={(event) =>
                                patchSelected({
                                  [flag]:
                                    event.target.value === ''
                                      ? undefined
                                      : event.target.value === 'true',
                                })
                              }
                            >
                              <option value="">Ungeprüft</option>
                              <option value="true">Ja</option>
                              <option value="false">Nein</option>
                            </select>
                          </label>
                        );
                      })}
                      <p className="fine-print field-wide">
                        Ernährungsflags gelten für die Filterung von Rezepten und Zutaten. Ungeprüfte Einträge werden bei
                        aktiven Filtern streng ausgeblendet.
                      </p>
                      <label className="field field-wide">
                        <span>Zubereitung / Vorbereitung</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredIngredient).preparation ?? ''}
                          onChange={(event) => patchSelected({ preparation: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Lagerung</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredIngredient).storage ?? ''}
                          onChange={(event) => patchSelected({ storage: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Bevorratung / Vorrat</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredIngredient).stock ?? ''}
                          onChange={(event) => patchSelected({ stock: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Frische / Haltbarkeit</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredIngredient).freshness ?? ''}
                          onChange={(event) => patchSelected({ freshness: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Kühlung / Einfrieren</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredIngredient).cooling ?? ''}
                          onChange={(event) => patchSelected({ cooling: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Nährwerte</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredIngredient).nutrition ?? ''}
                          onChange={(event) => patchSelected({ nutrition: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Allergene / Unverträglichkeiten (Freitext)</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredIngredient).allergies ?? ''}
                          onChange={(event) => patchSelected({ allergies: event.target.value || undefined })}
                        />
                      </label>
                      <div className="field field-wide">
                        <span>Allergene aus der Datenbank</span>
                        <IdCheckboxPicker
                          options={allergenOptions}
                          emptyLabel="Noch keine Allergene in der Datenbank."
                          value={(selected as StoredIngredient).allergenIds ?? []}
                          onChange={(allergenIds) =>
                            patchSelected({ allergenIds: allergenIds.length ? allergenIds : undefined })
                          }
                        />
                      </div>
                      <label className="field field-wide">
                        <span>Geschichte &amp; Hintergrund</span>
                        <textarea
                          className="textarea"
                          rows={3}
                          value={(selected as StoredIngredient).background ?? ''}
                          onChange={(event) => patchSelected({ background: event.target.value || undefined })}
                        />
                      </label>
                      <ImagePickerField
                        fieldWide
                        label="Bild"
                        alt={(selected as StoredIngredient).name}
                        value={(selected as StoredIngredient).image}
                        onChange={(image) => patchSelected({ image })}
                      />
                      <label className="field field-wide">
                        <span>Bild-Prompt</span>
                        <textarea
                          className="textarea"
                          rows={3}
                          value={(selected as StoredIngredient).imagePrompt ?? ''}
                          onChange={(event) => patchSelected({ imagePrompt: event.target.value || undefined })}
                        />
                      </label>
                      <div className="field field-wide">
                        <span>Ähnliche Zutaten</span>
                        <IdCheckboxPicker
                          searchable
                          searchPlaceholder="Ähnliche Zutat suchen ..."
                          options={ingredientRelationOptions}
                          value={(selected as StoredIngredient).similarIds ?? []}
                          onChange={(similarIds) =>
                            patchSelected({ similarIds: similarIds.length ? similarIds : undefined })
                          }
                        />
                      </div>
                      <div className="field field-wide">
                        <span>Ersetzt Zutaten</span>
                        <IdCheckboxPicker
                          searchable
                          searchPlaceholder="Ersetzbare Zutat suchen ..."
                          options={ingredientRelationOptions}
                          value={(selected as StoredIngredient).replacesIds ?? []}
                          onChange={(replacesIds) =>
                            patchSelected({ replacesIds: replacesIds.length ? replacesIds : undefined })
                          }
                        />
                      </div>
                    </div>
                  ) : null}

                  {collection === 'equipment' ? (
                    <div className="form-grid form-grid-compact">
                      <label className="field">
                        <span>Name</span>
                        <input
                          className="input"
                          value={(selected as StoredEquipmentItem).name}
                          onChange={(event) => patchSelected({ name: event.target.value })}
                        />
                      </label>
                      <label className="field">
                        <span>Kategorie</span>
                        <input
                          className="input"
                          value={(selected as StoredEquipmentItem).category}
                          onChange={(event) => patchSelected({ category: event.target.value })}
                        />
                      </label>
                      <label className="field">
                        <span>Typ</span>
                        <input
                          className="input"
                          value={(selected as StoredEquipmentItem).type ?? ''}
                          onChange={(event) => patchSelected({ type: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field">
                        <span>Vorheizen (Min.)</span>
                        <input
                          className="input"
                          type="number"
                          min={0}
                          value={(selected as StoredEquipmentItem).heatUpMinutes ?? ''}
                          onChange={(event) =>
                            patchSelected({
                              heatUpMinutes: event.target.value === '' ? undefined : Number(event.target.value),
                            })
                          }
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Beschreibung</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredEquipmentItem).description ?? ''}
                          onChange={(event) => patchSelected({ description: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Einsatz / Zweck</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredEquipmentItem).usage ?? ''}
                          onChange={(event) => patchSelected({ usage: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Pflege &amp; Hinweise</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredEquipmentItem).notes ?? ''}
                          onChange={(event) => patchSelected({ notes: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Hygiene &amp; Reinigung</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredEquipmentItem).hygiene ?? ''}
                          onChange={(event) => patchSelected({ hygiene: event.target.value || undefined })}
                        />
                      </label>
                      <ImagePickerField
                        fieldWide
                        label="Bild"
                        alt={(selected as StoredEquipmentItem).name}
                        value={(selected as StoredEquipmentItem).image}
                        onChange={(image) => patchSelected({ image })}
                      />
                      <label className="field field-wide">
                        <span>Bild-Prompt</span>
                        <textarea
                          className="textarea"
                          rows={3}
                          value={(selected as StoredEquipmentItem).imagePrompt ?? ''}
                          onChange={(event) => patchSelected({ imagePrompt: event.target.value || undefined })}
                        />
                      </label>
                      <div className="field field-wide">
                        <span>Ähnliche Geräte</span>
                        <IdCheckboxPicker
                          searchable
                          searchPlaceholder="Ähnliches Gerät suchen ..."
                          options={equipmentRelationOptions}
                          value={(selected as StoredEquipmentItem).similarIds ?? []}
                          onChange={(similarIds) =>
                            patchSelected({ similarIds: similarIds.length ? similarIds : undefined })
                          }
                        />
                      </div>
                      <div className="field field-wide">
                        <span>Ersetzt Geräte</span>
                        <IdCheckboxPicker
                          searchable
                          searchPlaceholder="Ersetzbares Gerät suchen ..."
                          options={equipmentRelationOptions}
                          value={(selected as StoredEquipmentItem).replacesIds ?? []}
                          onChange={(replacesIds) =>
                            patchSelected({ replacesIds: replacesIds.length ? replacesIds : undefined })
                          }
                        />
                      </div>
                      <div className="field field-wide">
                        <span>Mögliche Verarbeitungen</span>
                        <IdCheckboxPicker
                          searchable
                          searchPlaceholder="Processing suchen ..."
                          options={processingRelationOptions}
                          value={(selected as StoredEquipmentItem).processingIds ?? []}
                          onChange={(processingIds) =>
                            patchSelected({ processingIds: processingIds.length ? processingIds : undefined })
                          }
                        />
                      </div>
                      <VariationAxesEditor
                        axes={(selected as StoredEquipmentItem).variations ?? []}
                        onChange={(variations) =>
                          patchSelected({ variations: variations && variations.length ? variations : undefined })
                        }
                      />
                    </div>
                  ) : null}

                  {collection === 'allergens' ? (
                    <div className="form-grid form-grid-compact">
                      <label className="field">
                        <span>Name</span>
                        <input
                          className="input"
                          value={(selected as StoredAllergen).name}
                          onChange={(event) => patchSelected({ name: event.target.value })}
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Beschreibung</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredAllergen).description ?? ''}
                          onChange={(event) => patchSelected({ description: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Hinweis</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredAllergen).note ?? ''}
                          onChange={(event) => patchSelected({ note: event.target.value || undefined })}
                        />
                      </label>
                    </div>
                  ) : null}

                  {collection === 'processing' ? (
                    <div className="form-grid form-grid-compact">
                      <label className="field">
                        <span>Name</span>
                        <input
                          className="input"
                          value={(selected as StoredProcessingItem).name}
                          onChange={(event) => patchSelected({ name: event.target.value })}
                        />
                      </label>
                      <label className="field">
                        <span>Kategorie</span>
                        <input
                          className="input"
                          value={(selected as StoredProcessingItem).category ?? ''}
                          onChange={(event) => patchSelected({ category: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field">
                        <span>Tätigkeit (Verb)</span>
                        <input
                          className="input"
                          placeholder="z. B. schneiden"
                          value={(selected as StoredProcessingItem).action ?? ''}
                          onChange={(event) => patchSelected({ action: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field">
                        <span>Aktivität</span>
                        <select
                          className="select"
                          value={(selected as StoredProcessingItem).activity ?? ''}
                          onChange={(event) =>
                            patchSelected({
                              activity:
                                event.target.value === 'busy' || event.target.value === 'waiting'
                                  ? event.target.value
                                  : undefined,
                            })
                          }
                        >
                          <option value="">Automatisch</option>
                          <option value="busy">Arbeit</option>
                          <option value="waiting">Warten</option>
                        </select>
                      </label>
                      <label className="field field-wide">
                        <span>Beschreibung</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredProcessingItem).description ?? ''}
                          onChange={(event) => patchSelected({ description: event.target.value || undefined })}
                        />
                      </label>
                      <label className="field field-wide">
                        <span>Hinweis</span>
                        <textarea
                          className="textarea"
                          rows={2}
                          value={(selected as StoredProcessingItem).note ?? ''}
                          onChange={(event) => patchSelected({ note: event.target.value || undefined })}
                        />
                      </label>
                    </div>
                  ) : null}
                </>
              )}
            </div>
          </div>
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
