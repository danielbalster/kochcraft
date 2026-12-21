import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { CatalogRecipePicker } from '../components/CatalogRecipePicker';
import { CompilerEditor } from '../components/CompilerEditor';
import { DatabaseManager } from '../components/DatabaseManager';
import { EditIcon } from '../components/Icons';
import { ReferenceWarningDialog } from '../components/ReferenceWarningDialog';
import { UserContentOverview } from '../components/UserContentOverview';
import {
  EquipmentPicker,
  CommaListField,
  IdCheckboxPicker,
  PhaseListEditor,
  PreparationListEditor,
  StepListEditor,
  IngredientListEditor,
} from '../components/RecipeEditorForms';
import { deleteRecipeDraft, listRecipeDrafts, putRecipeDraft } from '../lib/db';
import { databaseUnitLabels } from '../lib/editorDatabase';
import {
  blobToCompressedDataUrl,
  createDraftFromRecipe,
  createEmptyRecipe,
  downloadBlob,
  downloadRecipeJson,
  duplicateDraft,
  imageFileName,
  imageExtension,
  isRecipeLike,
  normalizeImportedRecipe,
  safeFileSlug,
  seasonOptions,
  type DraftImage,
  type RecipeDraft,
} from '../lib/recipeEditor';
import { assetUrl, formatMinutes } from '../lib/recipes';
import { validateRecipe, validationSectionLabels, type ValidationIssue, type ValidationSection } from '../lib/recipeValidation';
import {
  allUserContentEntries,
  applyRecipeToUserContent,
  deleteUserContentItem,
  loadProjectContent,
} from '../lib/userContent';
import { useUserContent } from '../lib/useUserContent';
import type { EditorCollection, Recipe, SeasonTag, UserContentReference } from '../lib/types';
import { useEditorDatabase } from '../lib/useEditorDatabase';
import { useRecipes } from '../lib/useRecipes';

const sourceLabels: Record<RecipeDraft['source'], string> = {
  new: 'Neu',
  catalog: 'Katalog',
  import: 'Import',
};

type RecipeSectionTab =
  | 'basics'
  | 'media'
  | 'ingredients'
  | 'equipment'
  | 'phases'
  | 'preparation'
  | 'steps'
  | 'compiler'
  | 'export';

const recipeSectionTabs: {
  id: RecipeSectionTab;
  label: string;
  sections: ValidationSection[];
}[] = [
  { id: 'basics', label: 'Grunddaten', sections: ['basics'] },
  { id: 'media', label: 'Medien', sections: ['media'] },
  { id: 'ingredients', label: 'Zutaten', sections: ['ingredients'] },
  { id: 'equipment', label: 'Geräte', sections: ['equipment'] },
  { id: 'phases', label: 'Phasen', sections: ['phases'] },
  { id: 'preparation', label: 'Vorbereitung', sections: ['preparation'] },
  { id: 'steps', label: 'Schritte', sections: ['steps'] },
  { id: 'compiler', label: 'Food Compiler', sections: ['compiler'] },
  { id: 'export', label: 'Prüfen & Export', sections: [] },
];

function ImagePreview({ image }: { image: DraftImage }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!image.blob) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(image.blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [image.blob]);
  if (image.blob && url) {
    return <img src={url} alt={image.fileName} />;
  }
  if (!image.missing) {
    return <img src={assetUrl(image.path)} alt={image.fileName} />;
  }
  return <div className="media-placeholder">Bilddatei fehlt</div>;
}

export function EditorPage() {
  const { recipes } = useRecipes();
  const { database } = useEditorDatabase();
  const userContent = useUserContent();
  const [searchParams, setSearchParams] = useSearchParams();
  const [drafts, setDrafts] = useState<RecipeDraft[]>([]);
  const [draftsLoaded, setDraftsLoaded] = useState(false);
  const [view, setView] = useState<'recipes' | 'database' | 'changes'>('recipes');
  const [recipeTab, setRecipeTab] = useState<RecipeSectionTab>('basics');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [projectRecipeIds, setProjectRecipeIds] = useState<Set<string>>(new Set());
  const [databaseTarget, setDatabaseTarget] = useState<{
    collection: EditorCollection;
    id?: string;
  } | null>(null);
  const [deleteWarning, setDeleteWarning] = useState<{
    title: string;
    references: UserContentReference[];
  } | null>(null);
  const handledQueryRef = useRef<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadDrafts = () =>
      listRecipeDrafts<RecipeDraft>().then((entries) => {
        if (!mounted) return;
        const loaded = entries
          .map((entry) => entry.value)
          .filter((draft): draft is RecipeDraft => Boolean(draft && draft.id && draft.recipe))
          .sort((a, b) => b.updatedAt - a.updatedAt);
        setDrafts(loaded);
        setDraftsLoaded(true);
      });
    void loadDrafts();
    loadProjectContent()
      .then((project) => {
        if (mounted) setProjectRecipeIds(new Set(project.recipes.map((recipe) => recipe.id)));
      })
      .catch(() => undefined);
    const handleDraftsChanged = () => {
      void loadDrafts();
    };
    window.addEventListener('kochcraft:drafts-changed', handleDraftsChanged);
    return () => {
      mounted = false;
      window.removeEventListener('kochcraft:drafts-changed', handleDraftsChanged);
    };
  }, []);

  useEffect(() => {
    if (!draftsLoaded) return;
    for (const draft of drafts) {
      void putRecipeDraft(draft.id, draft);
    }
  }, [drafts, draftsLoaded]);

  useEffect(() => {
    setRecipeTab('basics');
  }, [activeId]);

  const databaseLoaded = Boolean(database);
  const catalog = database?.equipment ?? [];
  const unitLabels = database ? databaseUnitLabels(database) : [];

  const active = drafts.find((draft) => draft.id === activeId) ?? null;
  const draftTarget =
    active && projectRecipeIds.has(active.recipe.id)
      ? 'modified'
      : 'new';
  const activeProjectRecipe = Boolean(active && projectRecipeIds.has(active.recipe.id));

  const updateDraft = (id: string, mutator: (draft: RecipeDraft) => RecipeDraft) => {
    setDrafts((current) =>
      current.map((draft) => {
        if (draft.id !== id) return draft;
        const next = mutator(draft);
        return { ...next, updatedAt: Date.now(), recipeId: next.recipe.id || next.recipeId };
      }),
    );
  };

  const setRecipe = (patch: Partial<Recipe>) => {
    if (!active) return;
    updateDraft(active.id, (draft) => ({ ...draft, recipe: { ...draft.recipe, ...patch } }));
  };

  const openDraft = (id: string) => {
    setActiveId(id);
    setMessage(null);
  };

  const createNew = () => {
    const draft = createDraftFromRecipe(createEmptyRecipe(), 'new');
    setDrafts((current) => [draft, ...current]);
    setActiveId(draft.id);
    setMessage('Neuer Entwurf erstellt.');
  };

  const openRecipeInEditor = (recipeId: string) => {
    if (!recipeId) return;
    const recipe = recipes?.find((item) => item.id === recipeId);
    if (!recipe) {
      setMessage('Rezept nicht gefunden.');
      return;
    }
    const existing = drafts.find((draft) => draft.recipe.id === recipeId);
    if (existing) {
      setActiveId(existing.id);
      setView('recipes');
      setMessage(`"${recipe.title}" im Editor geöffnet.`);
      return;
    }
    const draft = createDraftFromRecipe(
      recipe,
      projectRecipeIds.has(recipeId) ? 'catalog' : 'new',
    );
    setDrafts((current) => [draft, ...current]);
    setActiveId(draft.id);
    setView('recipes');
    setMessage(`"${recipe.title}" als Entwurf geladen.`);
  };

  const loadCatalogRecipe = (recipeId: string) => {
    if (!recipeId) return;
    openRecipeInEditor(recipeId);
  };

  useEffect(() => {
    const queryKey = searchParams.toString();
    if (!queryKey || handledQueryRef.current === queryKey) return;
    if (!draftsLoaded || !recipes) return;
    const recipeParam = searchParams.get('rezept');
    if (recipeParam) {
      handledQueryRef.current = queryKey;
      openRecipeInEditor(recipeParam);
      const next = new URLSearchParams(searchParams);
      next.delete('rezept');
      setSearchParams(next, { replace: true });
      return;
    }
    if (searchParams.get('bereich') === 'datenbanken') {
      handledQueryRef.current = queryKey;
      const collectionParam = searchParams.get('sammlung');
      const entryParam = searchParams.get('eintrag') ?? undefined;
      const allowed: EditorCollection[] = [
        'ingredients',
        'equipment',
        'processing',
        'units',
        'allergens',
      ];
      const targetCollection = allowed.includes(collectionParam as EditorCollection)
        ? (collectionParam as EditorCollection)
        : 'ingredients';
      setDatabaseTarget({ collection: targetCollection, id: entryParam });
      setView('database');
      const next = new URLSearchParams(searchParams);
      next.delete('bereich');
      next.delete('sammlung');
      next.delete('eintrag');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, draftsLoaded, recipes, drafts, projectRecipeIds, setSearchParams]);

  const applyDraft = async () => {
    if (!active || issues.length > 0 || applying) return;
    setApplying(true);
    try {
      const imageByPath = new Map(active.images.map((image) => [image.path, image]));
      const images: string[] = [];
      for (const path of active.recipe.images) {
        const image = imageByPath.get(path);
        if (image?.blob) {
          images.push(await blobToCompressedDataUrl(image.blob));
        } else {
          images.push(path);
        }
      }
      const recipeToApply: Recipe = { ...active.recipe, images };
      const entry = await applyRecipeToUserContent(recipeToApply);
      setMessage(
        entry.status === 'modified'
          ? `"${recipeToApply.title}" als Änderung übernommen.`
          : `"${recipeToApply.title}" als eigenes Rezept übernommen.`,
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Übernehmen fehlgeschlagen.');
    } finally {
      setApplying(false);
    }
  };

  const removeProjectRecipe = async () => {
    if (!active) return;
    const title = active.recipe.title || active.recipe.id;
    const actionLabel = activeProjectRecipe ? 'ausblenden oder Änderung verwerfen' : 'löschen';
    if (!window.confirm(`"${title}" wirklich ${actionLabel}?`)) return;
    try {
      const result = await deleteUserContentItem('recipes', active.recipe.id);
      if (!result.ok && result.references.length > 0) {
        setDeleteWarning({ title, references: result.references });
        return;
      }
      if (!result.ok) {
        setMessage(`"${title}" konnte nicht geändert werden.`);
        return;
      }
      if (result.action === 'hidden') setMessage(`"${title}" aus dem Katalog ausgeblendet.`);
      else if (result.action === 'reverted') setMessage(`Änderung an "${title}" verworfen.`);
      else if (result.action === 'removed') setMessage(`"${title}" gelöscht.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Aktion fehlgeschlagen.');
    }
  };

  const duplicate = (id: string) => {
    const source = drafts.find((draft) => draft.id === id);
    if (!source) return;
    const copy = duplicateDraft(source);
    copy.recipeId = copy.recipe.id;
    setDrafts((current) => [copy, ...current]);
    setActiveId(copy.id);
    setMessage('Entwurf dupliziert.');
  };

  const remove = (id: string) => {
    if (!window.confirm('Diesen Entwurf wirklich löschen?')) return;
    setDrafts((current) => current.filter((draft) => draft.id !== id));
    if (activeId === id) setActiveId(null);
    void deleteRecipeDraft(id);
  };

  const importFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!isRecipeLike(parsed)) {
        setMessage('Die Datei enthält kein gültiges Rezept-JSON.');
        return;
      }
      const draft = createDraftFromRecipe(normalizeImportedRecipe(parsed), 'import');
      setDrafts((current) => [draft, ...current]);
      setActiveId(draft.id);
      setMessage(`Rezept "${parsed.title || parsed.id}" importiert. Fehlende Bilder können unten ergänzt werden.`);
    } catch {
      setMessage('Die Rezeptdatei konnte nicht gelesen werden.');
    }
  };

  const addImages = async (files: FileList) => {
    if (!active) return;
    const draftId = active.id;
    const recipeId = active.recipe.id;
    const existingNames = active.images.map((image) => image.fileName);
    const additions: DraftImage[] = [];
    for (const file of Array.from(files)) {
      const fileName = imageFileName(recipeId, file.name, [...existingNames, ...additions.map((entry) => entry.fileName)]);
      additions.push({
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        path: `media/recipes/${fileName}`,
        fileName,
        mimeType: file.type,
        blob: file,
      });
    }
    if (additions.length === 0) return;
    updateDraft(draftId, (draft) => ({
      ...draft,
      images: [...draft.images, ...additions],
      recipe: { ...draft.recipe, images: [...draft.recipe.images, ...additions.map((image) => image.path)] },
    }));
    setMessage(`${additions.length} Bild(er) hinzugefügt.`);
  };

  const attachImageFile = (imageId: string, file: File) => {
    if (!active) return;
    updateDraft(active.id, (draft) => ({
      ...draft,
      images: draft.images.map((image) =>
        image.id === imageId
          ? { ...image, blob: file, mimeType: file.type || `image/${imageExtension(file.type, file.name).slice(1)}`, missing: false }
          : image,
      ),
    }));
  };

  const removeImage = (imageId: string) => {
    if (!active) return;
    const image = active.images.find((entry) => entry.id === imageId);
    if (!image) return;
    updateDraft(active.id, (draft) => ({
      ...draft,
      images: draft.images.filter((entry) => entry.id !== imageId),
      recipe: { ...draft.recipe, images: draft.recipe.images.filter((path) => path !== image.path) },
    }));
  };

  const missingImages = useMemo(
    () => (active ? active.images.filter((image) => image.missing && !image.blob).map((image) => image.fileName) : []),
    [active],
  );
  const equipmentIds = useMemo(
    () => (databaseLoaded ? new Set(catalog.map((item) => item.id)) : undefined),
    [catalog, databaseLoaded],
  );
  const processingIds = useMemo(
    () => (databaseLoaded ? new Set((database?.processing ?? []).map((item) => item.id)) : undefined),
    [database, databaseLoaded],
  );
  const recipesById = useMemo(() => {
    if (!recipes && !active) return undefined;
    const map = new Map((recipes ?? []).map((recipe) => [recipe.id, recipe]));
    for (const draft of drafts) {
      if (draft.recipe.id && !map.has(draft.recipe.id)) map.set(draft.recipe.id, draft.recipe);
    }
    if (active) map.set(active.recipe.id, active.recipe);
    return map;
  }, [recipes, drafts, active]);
  const issues = useMemo(
    () =>
      active
        ? validateRecipe(active.recipe, { equipmentIds, processingIds, missingImages, recipesById })
        : [],
    [active, equipmentIds, processingIds, missingImages, recipesById],
  );
  const sectionIssues = (section: ValidationSection): ValidationIssue[] =>
    issues.filter((issue) => issue.section === section);

  const exportJson = () => {
    if (!active || issues.length > 0) return;
    downloadRecipeJson(active.recipe);
    setMessage('Rezept-JSON wurde heruntergeladen.');
  };

  const exportImages = () => {
    if (!active) return;
    const exportable = active.images.filter((image) => image.blob);
    if (exportable.length === 0) {
      setMessage('Keine hochgeladenen Bilder zum Exportieren vorhanden.');
      return;
    }
    for (const image of exportable) {
      if (image.blob) downloadBlob(image.fileName, image.blob);
    }
    setMessage(`${exportable.length} Bild(er) wurden heruntergeladen.`);
  };

  const copyIndexEntry = () => {
    if (!active) return;
    const entry = `${safeFileSlug(active.recipe.id || active.recipe.title || 'rezept')}.json`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(entry).then(
        () => setMessage('Index-Eintrag in die Zwischenablage kopiert.'),
        () => setMessage(`Index-Eintrag: ${entry}`),
      );
    } else {
      setMessage(`Index-Eintrag: ${entry}`);
    }
  };

  const renderIssues = (section: ValidationSection) => {
    const sectionList = sectionIssues(section);
    if (sectionList.length === 0) return null;
    return (
      <ul className="editor-issues" aria-label={`Probleme in ${validationSectionLabels[section]}`}>
        {sectionList.map((issue, index) => (
          <li key={index}>{issue.message}</li>
        ))}
      </ul>
    );
  };

  const ingredientOptions = active
    ? active.recipe.ingredients.map((ingredient) => ({ id: ingredient.id, label: ingredient.name || ingredient.id }))
    : [];
  const relatedRecipeOptions = useMemo(() => {
    if (!active) return [];
    const currentId = active.recipe.id;
    const options = new Map<string, string>();
    for (const recipe of recipes ?? []) options.set(recipe.id, recipe.title || recipe.id);
    for (const draft of drafts) {
      if (draft.recipe.id) options.set(draft.recipe.id, draft.recipe.title || draft.recipe.id);
    }
    return Array.from(options.entries())
      .filter(([id]) => id !== currentId)
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => a.label.localeCompare(b.label, 'de') || a.id.localeCompare(b.id));
  }, [active, recipes, drafts]);

  return (
    <div className="page page-editor">
      <BackLink to="/">Zur Startseite</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Rezept-Werkstatt</span>
        <h1>Rezept-Editor</h1>
        <p>
          Rezepte mit allen Abschnitten, Bildern und Food Compiler direkt im Browser pflegen, validieren und als JSON
          exportieren.
        </p>
      </header>

      {message ? (
        <div className="info-box" role="status">
          {message}
        </div>
      ) : null}

      <nav className="editor-view-tabs" aria-label="Editor-Bereiche">
        <button
          type="button"
          className={`category-chip${view === 'recipes' ? ' active' : ''}`}
          onClick={() => setView('recipes')}
        >
          Rezepte
        </button>
        <button
          type="button"
          className={`category-chip${view === 'database' ? ' active' : ''}`}
          onClick={() => setView('database')}
        >
          Datenbanken
          {database ? (
            <span className="category-chip-count">
              {database.ingredients.length + database.equipment.length + database.processing.length + database.units.length}
            </span>
          ) : null}
        </button>
        <button
          type="button"
          className={`category-chip${view === 'changes' ? ' active' : ''}`}
          onClick={() => setView('changes')}
        >
          Meine Änderungen
          {userContent.document ? (
            <span className="category-chip-count">{allUserContentEntries(userContent.document).length}</span>
          ) : null}
        </button>
      </nav>

      {view === 'changes' ? (
        <UserContentOverview
          onOpenRecipe={openRecipeInEditor}
          onOpenDatabaseEntry={(collection, id) => {
            setDatabaseTarget({ collection, id });
            setView('database');
            setMessage(null);
          }}
          onMessage={setMessage}
        />
      ) : view === 'database' ? (
        database ? (
          <DatabaseManager
            database={database}
            initialTarget={databaseTarget}
            onMessage={setMessage}
          />
        ) : (
          <p className="status-note">Datenbank wird geladen ...</p>
        )
      ) : (
      <div className="editor-workspace">
        <aside className="editor-sidebar">
          <section className="card editor-sidebar-card" aria-labelledby="draft-list-heading">
            <div className="editor-subhead">
              <h2 id="draft-list-heading">Entwürfe</h2>
              <button type="button" className="button button-small button-primary" onClick={createNew}>
                Neues Rezept
              </button>
            </div>

            <div className="editor-import-row">
              <label className="button button-small button-ghost editor-file-button">
                JSON importieren
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void importFile(file);
                    event.target.value = '';
                  }}
                />
              </label>
            </div>

            <CatalogRecipePicker recipes={recipes ?? []} onPick={loadCatalogRecipe} />

            {!draftsLoaded ? <p className="fine-print">Entwürfe werden geladen ...</p> : null}
            {draftsLoaded && drafts.length === 0 ? (
              <p className="fine-print">Noch keine Entwürfe. Lege ein neues Rezept an oder importiere eine JSON-Datei.</p>
            ) : null}
            <ul className="editor-draft-list">
              {drafts.map((draft) => (
                <li key={draft.id} className={`editor-draft-card${draft.id === activeId ? ' editor-draft-card-active' : ''}`}>
                  <button type="button" className="editor-draft-open" onClick={() => openDraft(draft.id)}>
                    <strong>{draft.recipe.title || draft.recipe.id || 'Ohne Titel'}</strong>
                    <span className="fine-print">
                      {sourceLabels[draft.source]} ·{' '}
                      {projectRecipeIds.has(draft.recipe.id)
                        ? 'Überschreibt Projekt-Rezept'
                        : 'Eigenes Rezept'}{' '}
                      · {new Date(draft.updatedAt).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })}
                    </span>
                  </button>
                  <div className="editor-draft-actions">
                    <button type="button" className="button button-small button-ghost" onClick={() => duplicate(draft.id)}>
                      Duplizieren
                    </button>
                    <button type="button" className="button button-small button-ghost" onClick={() => remove(draft.id)}>
                      Löschen
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </aside>

        <div className="editor-panel">
          {!active ? (
            <div className="card">
              <p className="fine-print">
                Wähle links einen Entwurf aus, erstelle ein neues Rezept, lade ein Katalogrezept oder importiere eine
                JSON-Datei.
              </p>
            </div>
          ) : (
            <>
              <nav className="editor-view-tabs editor-section-tabs" aria-label="Rezept-Bereiche">
                {recipeSectionTabs.map((tab) => {
                  const tabIssues =
                    tab.id === 'export'
                      ? issues.length
                      : issues.filter((issue) => tab.sections.includes(issue.section)).length;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      className={`category-chip${recipeTab === tab.id ? ' active' : ''}`}
                      aria-current={recipeTab === tab.id ? 'page' : undefined}
                      onClick={() => setRecipeTab(tab.id)}
                    >
                      {tab.label}
                      {tabIssues > 0 ? (
                        <span className="category-chip-count editor-tab-issues">{tabIssues}</span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>

              {recipeTab === 'basics' ? (
              <section className="card editor-section" aria-labelledby="editor-basics-heading">
                <div className="editor-section-head">
                  <h2 id="editor-basics-heading">Grunddaten</h2>
                  <div className="tag-row">
                    <span
                      className={`user-content-marker user-content-marker-${draftTarget === 'modified' ? 'modified' : 'new'}`}
                    >
                      {draftTarget === 'modified' ? 'Überschreibt Projekt-Rezept' : 'Eigenes Rezept'}
                    </span>
                    <span className="pill pill-soft">{formatMinutes(active.recipe.totalMinutes)}</span>
                  </div>
                </div>
                {renderIssues('basics')}
                <div className="form-grid">
                  <label className="field">
                    <span>Rezept-ID (automatisch)</span>
                    <input className="input" value={active.recipe.id} readOnly />
                  </label>
                  <label className="field">
                    <span>Titel</span>
                    <input
                      className="input"
                      value={active.recipe.title}
                      onChange={(event) => setRecipe({ title: event.target.value })}
                    />
                  </label>
                  <label className="field field-wide">
                    <span>Beschreibung</span>
                    <textarea
                      className="textarea"
                      rows={3}
                      value={active.recipe.description}
                      onChange={(event) => setRecipe({ description: event.target.value })}
                    />
                  </label>
                  <label className="field field-wide">
                    <span>Tags (Komma-getrennt)</span>
                    <CommaListField value={active.recipe.tags} onChange={(tags) => setRecipe({ tags })} />
                  </label>
                  <div className="field field-wide">
                    <span>Ähnliche Rezepte</span>
                    <IdCheckboxPicker
                      searchable
                      searchPlaceholder="Ähnliches Rezept suchen ..."
                      options={relatedRecipeOptions}
                      value={active.recipe.relatedRecipeIds ?? []}
                      onChange={(relatedRecipeIds) =>
                        setRecipe({ relatedRecipeIds: relatedRecipeIds.length ? relatedRecipeIds : undefined })
                      }
                    />
                  </div>
                  <label className="field">
                    <span>Portionen (Basis)</span>
                    <input
                      className="input"
                      type="number"
                      min={1}
                      value={active.recipe.servings}
                      onChange={(event) => setRecipe({ servings: Number(event.target.value) })}
                    />
                  </label>
                  <label className="field">
                    <span>Gesamtzeit (Min.)</span>
                    <input
                      className="input"
                      type="number"
                      value={active.recipe.totalMinutes}
                      onChange={(event) => setRecipe({ totalMinutes: Number(event.target.value) })}
                    />
                  </label>
                  <label className="field">
                    <span>Vorlauf (Min.)</span>
                    <input
                      className="input"
                      type="number"
                      value={active.recipe.leadTimeMinutes}
                      onChange={(event) => setRecipe({ leadTimeMinutes: Number(event.target.value) })}
                    />
                  </label>
                  <label className="field">
                    <span>Puffer (Min.)</span>
                    <input
                      className="input"
                      type="number"
                      value={active.recipe.bufferMinutes}
                      onChange={(event) => setRecipe({ bufferMinutes: Number(event.target.value) })}
                    />
                  </label>
                  <div className="field field-wide">
                    <span>Saisons</span>
                    <div className="check-picker">
                      {seasonOptions.map((season) => {
                        const checked = active.recipe.seasons.includes(season.value);
                        return (
                          <label className="checkbox-inline" key={season.value}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const nextSeasons: SeasonTag[] = checked
                                  ? active.recipe.seasons.filter((entry) => entry !== season.value)
                                  : season.value === 'all'
                                    ? ['all']
                                    : [
                                        ...active.recipe.seasons.filter((entry) => entry !== 'all'),
                                        season.value,
                                      ];
                                setRecipe({ seasons: nextSeasons.length ? nextSeasons : ['all'] });
                              }}
                            />
                            <span>{season.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
              ) : null}

              {recipeTab === 'media' ? (
              <section className="card editor-section" aria-labelledby="editor-media-heading">
                <div className="editor-section-head">
                  <h2 id="editor-media-heading">Medien</h2>
                  <label className="button button-small button-ghost editor-file-button">
                    Bilder hinzufügen
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(event) => {
                        if (event.target.files) void addImages(event.target.files);
                        event.target.value = '';
                      }}
                    />
                  </label>
                </div>
                {renderIssues('media')}
                {active.images.length === 0 ? <p className="fine-print">Noch keine Bilder.</p> : null}
                <div className="editor-media-grid">
                  {active.images.map((image) => (
                    <div className="editor-media-card" key={image.id}>
                      <div className="editor-media-preview">
                        <ImagePreview image={image} />
                      </div>
                      <div className="editor-media-copy">
                        <strong>{image.fileName}</strong>
                        <span className="fine-print">
                          {image.path}
                          {image.blob ? ' · bereit zum Export' : image.missing ? ' · Datei fehlt' : ' · Katalogbild'}
                        </span>
                      </div>
                      <div className="editor-media-actions">
                        {!image.blob ? (
                          <>
                            <label className="button button-small button-ghost editor-file-button">
                              {image.missing ? 'Datei wählen' : 'Ersetzen'}
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(event) => {
                                  const file = event.target.files?.[0];
                                  if (file) attachImageFile(image.id, file);
                                  event.target.value = '';
                                }}
                              />
                            </label>
                            {image.missing ? (
                              <button
                                type="button"
                                className="button button-small button-ghost"
                                onClick={() => removeImage(image.id)}
                              >
                                Entfernen
                              </button>
                            ) : null}
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="button button-small button-ghost"
                              onClick={() => image.blob && downloadBlob(image.fileName, image.blob)}
                            >
                              Bild exportieren
                            </button>
                            <button
                              type="button"
                              className="button button-small button-ghost"
                              onClick={() => removeImage(image.id)}
                            >
                              Entfernen
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <label className="field">
                  <span>Videos (Komma-getrennte Pfade, optional)</span>
                  <CommaListField
                    value={active.recipe.videos ?? []}
                    onChange={(videos) => setRecipe({ videos: videos.length ? videos : undefined })}
                  />
                </label>
              </section>
              ) : null}

              {recipeTab === 'ingredients' ? (
              <section className="card editor-section" aria-labelledby="editor-ingredients-heading">
                <h2 id="editor-ingredients-heading">Zutaten</h2>
                {renderIssues('ingredients')}
                <IngredientListEditor
                  ingredients={active.recipe.ingredients}
                  onChange={(ingredients) => setRecipe({ ingredients })}
                  ingredientCatalog={database?.ingredients ?? []}
                  allergens={database?.allergens ?? []}
                  units={unitLabels}
                  recipes={recipes ?? []}
                  currentRecipeId={active.recipe.id}
                  steps={active.recipe.steps}
                />
              </section>
              ) : null}

              {recipeTab === 'equipment' ? (
              <section className="card editor-section" aria-labelledby="editor-equipment-heading">
                <h2 id="editor-equipment-heading">Geräte</h2>
                {renderIssues('equipment')}
                <EquipmentPicker
                  value={active.recipe.equipment}
                  catalog={catalog}
                  steps={active.recipe.steps}
                  onChange={(equipment) => setRecipe({ equipment })}
                />
              </section>
              ) : null}

              {recipeTab === 'phases' ? (
              <section className="card editor-section" aria-labelledby="editor-phases-heading">
                <h2 id="editor-phases-heading">Phasen</h2>
                {renderIssues('phases')}
                <PhaseListEditor phases={active.recipe.phases} onChange={(phases) => setRecipe({ phases })} />
              </section>
              ) : null}

              {recipeTab === 'preparation' ? (
              <section className="card editor-section" aria-labelledby="editor-preparation-heading">
                <h2 id="editor-preparation-heading">Vorbereitung</h2>
                {renderIssues('preparation')}
                <PreparationListEditor
                  tasks={active.recipe.preparation}
                  onChange={(preparation) => setRecipe({ preparation })}
                  ingredientOptions={ingredientOptions}
                  catalog={catalog}
                  processings={database?.processing ?? []}
                  steps={active.recipe.steps}
                />
              </section>
              ) : null}

              {recipeTab === 'steps' ? (
              <section className="card editor-section" aria-labelledby="editor-steps-heading">
                <h2 id="editor-steps-heading">Schritte</h2>
                {renderIssues('steps')}
                <StepListEditor
                  steps={active.recipe.steps}
                  onChange={(steps) => setRecipe({ steps })}
                  phases={active.recipe.phases}
                  ingredients={active.recipe.ingredients}
                  catalog={catalog}
                  processing={database?.processing ?? []}
                  preparationOptions={active.recipe.preparation.map((task, taskIndex) => ({
                    id: task.id,
                    label: task.title.trim() || task.id || `Vorbereitung ${taskIndex + 1}`,
                  }))}
                  stepOptions={active.recipe.steps.map((step, stepIndex) => ({
                    id: step.id,
                    label: `Schritt ${stepIndex + 1}: ${step.title || step.id}`,
                  }))}
                />
              </section>
              ) : null}

              {recipeTab === 'compiler' ? (
              <section className="card editor-section" aria-labelledby="editor-compiler-heading">
                <div className="editor-section-head">
                  <h2 id="editor-compiler-heading">Food Compiler</h2>
                  {active.recipe.compiler ? <span className="pill pill-soft">aktiv</span> : null}
                </div>
                {renderIssues('compiler')}
                <CompilerEditor
                  recipe={active.recipe}
                  catalog={catalog}
                  ingredientCatalog={database?.ingredients ?? []}
                  allergens={database?.allergens ?? []}
                  units={unitLabels}
                  processing={database?.processing ?? []}
                  recipes={recipes ?? []}
                  onChange={(nextRecipe) =>
                    updateDraft(active.id, (draft) => ({ ...draft, recipe: nextRecipe }))
                  }
                />
              </section>
              ) : null}

              {recipeTab === 'export' ? (
              <section className="card editor-section" aria-labelledby="editor-export-heading">
                <div className="editor-section-head">
                  <h2 id="editor-export-heading">Prüfen &amp; Exportieren</h2>
                  <span className={`pill ${issues.length === 0 ? 'pill-mandatory' : 'pill-optional'}`}>
                    {issues.length === 0 ? 'bereit' : `${issues.length} Problem(e)`}
                  </span>
                </div>

                {issues.length > 0 ? (
                  <div className="info-box editor-validation-summary">
                    <strong>Vor dem Export bitte beheben:</strong>
                    <ul className="editor-issues">
                      {issues.map((issue, index) => (
                        <li key={index}>
                          {validationSectionLabels[issue.section]}: {issue.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="fine-print">
                    Die Validierung ist erfolgreich. Übernahme in die App, Export und Index-Eintrag sind bereit.
                  </p>
                )}

                <div className="button-row">
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={() => void applyDraft()}
                    disabled={issues.length > 0 || applying}
                  >
                    {applying ? 'Wird übernommen …' : 'Übernehmen'}
                  </button>
                  <button
                    type="button"
                    className="button button-ghost"
                    onClick={exportJson}
                    disabled={issues.length > 0}
                  >
                    Rezept-JSON exportieren
                  </button>
                  <button
                    type="button"
                    className="button button-ghost"
                    onClick={exportImages}
                    disabled={issues.length > 0}
                  >
                    Bilder exportieren
                  </button>
                  {activeProjectRecipe ? (
                    <button
                      type="button"
                      className="button button-ghost"
                      onClick={() => void removeProjectRecipe()}
                    >
                      Aus Katalog entfernen
                    </button>
                  ) : null}
                </div>

                <div className="editor-index-entry">
                  <label className="field">
                    <span>Index-Eintrag für public/data/recipes/index.json</span>
                    <input
                      className="input"
                      readOnly
                      value={`${safeFileSlug(active.recipe.id || active.recipe.title || 'rezept')}.json`}
                    />
                  </label>
                  <button type="button" className="button button-small button-ghost" onClick={copyIndexEntry}>
                    Index-Eintrag kopieren
                  </button>
                </div>
                <p className="fine-print">
                  JSON nach <code>public/data/recipes/</code> legen und die Bilddateien unter{' '}
                  <code>public/media/recipes/</code> ablegen.
                </p>
              </section>
              ) : null}

              <div className="recipe-footnote">
                <EditIcon width={17} height={17} />
                <span>Entwurf &quot;{active.recipe.title || active.recipe.id || 'Ohne Titel'}&quot; wird automatisch gespeichert.</span>
              </div>
            </>
          )}
        </div>
      </div>
      )}
      <ReferenceWarningDialog
        title={deleteWarning?.title ?? ''}
        references={deleteWarning?.references ?? null}
        onClose={() => setDeleteWarning(null)}
      />
    </div>
  );
}
