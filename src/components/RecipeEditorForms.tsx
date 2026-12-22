import { useEffect, useRef, useState, type ReactNode } from 'react';
import { DIET_FLAG_ORDER, dietFlagLabels, recipeDietFlags } from '../lib/dietary';
import { makeId } from '../lib/recipeEditor';
import {
  COMMON_STEP_TESTS,
  STEP_TEST_KIND_LABELS,
  STEP_TEST_KIND_ORDER,
  createStepTestFromTemplate,
} from '../lib/stepTests';
import type {
  AllergenItem,
  BackgroundTimerDefinition,
  CompilerOptionStep,
  EquipmentItem,
  Ingredient,
  IngredientPrepRequirement,
  Phase,
  PreparationTask,
  ProductionRate,
  Recipe,
  RecipeEquipment,
  StepTest,
  StepTestKind,
  StepVariant,
  StoredIngredient,
  StoredProcessingItem,
  TaskActivity,
} from '../lib/types';

const CUSTOM_OPTION = '__custom__';

function ActivitySelect({
  value,
  onChange,
}: {
  value?: TaskActivity;
  onChange: (next: TaskActivity | undefined) => void;
}) {
  return (
    <select
      className="select"
      value={value ?? ''}
      onChange={(event) =>
        onChange(
          event.target.value === 'busy' || event.target.value === 'waiting'
            ? event.target.value
            : undefined,
        )
      }
    >
      <option value="">Automatisch</option>
      <option value="busy">Arbeit</option>
      <option value="waiting">Warten</option>
    </select>
  );
}

function moveEntry<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function useCollapsibleEntries() {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const open = (id: string) =>
    setExpanded((current) => {
      if (current.has(id)) return current;
      const next = new Set(current);
      next.add(id);
      return next;
    });
  const setAll = (ids: string[], value: boolean) =>
    setExpanded((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (value) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  return { expanded, toggle, open, setAll };
}

function CollapsibleEditorCard({
  open,
  onToggle,
  title,
  summary,
  actions,
  children,
  className,
}: {
  open: boolean;
  onToggle: () => void;
  title: string;
  summary?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`editor-row-card editor-collapsible-card${open ? ' editor-collapsible-open' : ''}${className ? ` ${className}` : ''}`}>
      <div className="editor-row-head editor-collapsible-head">
        <button type="button" className="editor-collapse-toggle" aria-expanded={open} onClick={onToggle}>
          <span className="editor-collapse-chevron" aria-hidden="true">
            {open ? '▾' : '▸'}
          </span>
          <span className="editor-collapse-title">{title}</span>
          {summary ? <span className="editor-collapse-summary">{summary}</span> : null}
        </button>
        {actions ? <div className="editor-row-actions">{actions}</div> : null}
      </div>
      {open ? <div className="editor-collapsible-body">{children}</div> : null}
    </div>
  );
}

function MoveButtons({
  index,
  total,
  label,
  onMove,
}: {
  index: number;
  total: number;
  label: string;
  onMove: (direction: -1 | 1) => void;
}) {
  return (
    <>
      <button
        type="button"
        className="button button-small button-ghost"
        onClick={() => onMove(-1)}
        disabled={index === 0}
        aria-label={`${label} nach oben verschieben`}
        title="Nach oben verschieben"
      >
        ↑
      </button>
      <button
        type="button"
        className="button button-small button-ghost"
        onClick={() => onMove(1)}
        disabled={index === total - 1}
        aria-label={`${label} nach unten verschieben`}
        title="Nach unten verschieben"
      >
        ↓
      </button>
    </>
  );
}

function CollapseAllButton({
  allOpen,
  onToggleAll,
}: {
  allOpen: boolean;
  onToggleAll: () => void;
}) {
  return (
    <button type="button" className="button button-small button-ghost" onClick={onToggleAll}>
      {allOpen ? 'Alle einklappen' : 'Alle ausklappen'}
    </button>
  );
}


export function CommaListField({
  value,
  onChange,
  placeholder,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [raw, setRaw] = useState(value.join(', '));
  const lastEmitted = useRef(value.join('\u0000'));
  useEffect(() => {
    const joined = value.join('\u0000');
    if (joined !== lastEmitted.current) {
      lastEmitted.current = joined;
      setRaw(value.join(', '));
    }
  }, [value]);
  return (
    <input
      type="text"
      className="input"
      value={raw}
      placeholder={placeholder}
      onChange={(event) => {
        setRaw(event.target.value);
        const parsed = event.target.value
          .split(',')
          .map((entry) => entry.trim())
          .filter(Boolean);
        lastEmitted.current = parsed.join('\u0000');
        onChange(parsed);
      }}
    />
  );
}

export function UnitField({
  value,
  units,
  onChange,
}: {
  value: string | undefined;
  units: string[];
  onChange: (next: string | undefined) => void;
}) {
  const current = value ?? '';
  const isCustomValue = current !== '' && !units.includes(current);
  const [customMode, setCustomMode] = useState(isCustomValue);
  if (!customMode && !isCustomValue) {
    return (
      <select
        className="select"
        value={current}
        onChange={(event) => {
          if (event.target.value === CUSTOM_OPTION) {
            onChange(undefined);
            setCustomMode(true);
            return;
          }
          onChange(event.target.value || undefined);
        }}
      >
        <option value="">– keine Einheit –</option>
        {units.map((unit) => (
          <option key={unit} value={unit}>
            {unit}
          </option>
        ))}
        <option value={CUSTOM_OPTION}>Benutzerdefiniert …</option>
      </select>
    );
  }
  return (
    <div className="editor-inline-row">
      <input
        className="input"
        placeholder="Eigene Einheit"
        value={current}
        onChange={(event) => onChange(event.target.value || undefined)}
      />
      <button
        type="button"
        className="button button-small button-ghost"
        onClick={() => {
          if (current && !units.includes(current)) onChange(undefined);
          setCustomMode(false);
        }}
      >
        Aus Liste
      </button>
    </div>
  );
}

export function ProcessingField({
  value,
  options,
  onChange,
}: {
  value: string | undefined;
  options: string[];
  onChange: (next: string | undefined) => void;
}) {
  const current = value ?? '';
  const isCustomValue = current !== '' && !options.includes(current);
  const [customMode, setCustomMode] = useState(isCustomValue);
  if (!customMode && !isCustomValue) {
    return (
      <select
        className="select"
        value={current}
        onChange={(event) => {
          if (event.target.value === CUSTOM_OPTION) {
            onChange(undefined);
            setCustomMode(true);
            return;
          }
          onChange(event.target.value || undefined);
        }}
      >
        <option value="">– keine Verarbeitung –</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
        <option value={CUSTOM_OPTION}>Benutzerdefiniert …</option>
      </select>
    );
  }
  return (
    <div className="editor-inline-row">
      <input
        className="input"
        placeholder="Eigene Verarbeitung"
        value={current}
        onChange={(event) => onChange(event.target.value || undefined)}
      />
      <button
        type="button"
        className="button button-small button-ghost"
        onClick={() => {
          if (current && !options.includes(current)) onChange(undefined);
          setCustomMode(false);
        }}
      >
        Aus Liste
      </button>
    </div>
  );
}

export function IdCheckboxPicker({
  options,
  value,
  onChange,
  emptyLabel = 'Keine Auswahl',
  searchable = false,
  searchPlaceholder = 'Suchen ...',
}: {
  options: { id: string; label: string }[];
  value: string[];
  onChange: (next: string[]) => void;
  emptyLabel?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
}) {
  const [filter, setFilter] = useState('');
  if (options.length === 0) {
    return <p className="fine-print">{emptyLabel}</p>;
  }
  const query = filter.trim().toLowerCase();
  const filteredOptions = searchable && query
    ? options.filter((option) => option.label.toLowerCase().includes(query))
    : options;
  const visibleOptions = searchable ? filteredOptions.slice(0, 60) : filteredOptions;
  const hiddenCount = filteredOptions.length - visibleOptions.length;
  return (
    <div className="id-picker">
      {searchable ? (
        <input
          className="input id-picker-search"
          type="search"
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
      ) : null}
      <div className="check-picker">
        {visibleOptions.map((option) => {
          const checked = value.includes(option.id);
          return (
            <label className="check-picker-item" key={option.id}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onChange(checked ? value.filter((id) => id !== option.id) : [...value, option.id])}
              />
              <span>{option.label}</span>
            </label>
          );
        })}
        {visibleOptions.length === 0 ? <p className="fine-print">Keine Treffer.</p> : null}
        {hiddenCount > 0 ? (
          <p className="fine-print">
            {hiddenCount} weitere Treffer – Suche eingrenzen, um sie anzuzeigen.
          </p>
        ) : null}
      </div>
    </div>
  );
}

type StepOption = { id: string; title: string };

type IngredientEditorProps = {
  ingredients: Ingredient[];
  onChange: (next: Ingredient[]) => void;
  ingredientCatalog?: StoredIngredient[];
  allergens?: AllergenItem[];
  units?: string[];
  recipes?: Recipe[];
  currentRecipeId?: string;
  steps?: StepOption[];
};

export function IngredientListEditor({
  ingredients,
  onChange,
  ingredientCatalog = [],
  allergens = [],
  units = [],
  recipes = [],
  currentRecipeId,
  steps = [],
}: IngredientEditorProps) {
  const collapse = useCollapsibleEntries();
  const keyOf = (ingredient: Ingredient, index: number) => ingredient.id || `__index_${index}`;
  const allIds = ingredients.map(keyOf);
  const allOpen = allIds.length > 0 && allIds.every((id) => collapse.expanded.has(id));
  const update = (index: number, patch: Partial<Ingredient>) => {
    onChange(ingredients.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  };
  const remove = (index: number) => onChange(ingredients.filter((_, itemIndex) => itemIndex !== index));
  const move = (index: number, direction: -1 | 1) => onChange(moveEntry(ingredients, index, direction));
  const add = () => {
    const id = makeId('zutat');
    collapse.open(id);
    onChange([...ingredients, { id, name: '', mandatory: true }]);
  };
  const updateRequirement = (index: number, patch: Partial<IngredientPrepRequirement>) => {
    const current = ingredients[index].prepRequirement;
    const merged: IngredientPrepRequirement = { label: '', ...(current ?? {}), ...patch };
    const label = merged.label.trim();
    const description = merged.description?.trim() ? merged.description : undefined;
    const beforeStepId = merged.beforeStepId?.trim() ? merged.beforeStepId : undefined;
    const next = label || description || merged.durationMinutes !== undefined || beforeStepId || merged.activity
      ? { label, description, durationMinutes: merged.durationMinutes, beforeStepId, activity: merged.activity }
      : undefined;
    update(index, { prepRequirement: next });
  };
  const catalogById = new Map(ingredientCatalog.map((item) => [item.id, item]));
  const subRecipeOptions = recipes
    .filter((recipe) => recipe.id !== currentRecipeId)
    .map((recipe) => ({ id: recipe.id, title: recipe.title || recipe.id }));
  const selectCatalog = (index: number, catalogId: string) => {
    if (!catalogId) {
      update(index, { catalogId: undefined });
      return;
    }
    const entry = catalogById.get(catalogId);
    if (!entry) return;
    const ingredient = ingredients[index];
    update(index, {
      catalogId: entry.id,
      name: entry.name,
      unit: ingredient.unit || entry.defaultUnit,
      vegan: entry.vegan,
      vegetarian: entry.vegetarian,
      halal: entry.halal,
      kosher: entry.kosher,
      allergenIds: entry.allergenIds,
    });
  };
  const selectSubRecipe = (index: number, subRecipeId: string) => {
    if (!subRecipeId) {
      update(index, { subRecipeId: undefined });
      return;
    }
    const target = recipes.find((recipe) => recipe.id === subRecipeId);
    if (!target) return;
    const ingredient = ingredients[index];
    const flags = recipeDietFlags(target);
    const allergenIds = [...new Set(target.ingredients.flatMap((entry) => entry.allergenIds ?? []))];
    update(index, {
      subRecipeId: target.id,
      name: ingredient.name || target.title,
      unit: ingredient.unit || 'Rezept',
      amount: ingredient.amount ?? 1,
      vegan: flags.vegan,
      vegetarian: flags.vegetarian,
      halal: flags.halal,
      kosher: flags.kosher,
      allergenIds: allergenIds.length > 0 ? allergenIds : undefined,
    });
  };
  return (
    <div className="editor-subsection">
      <div className="editor-subhead">
        <h4>Zutaten ({ingredients.length})</h4>
        <div className="editor-row-actions">
          {ingredients.length > 0 ? (
            <CollapseAllButton
              allOpen={allOpen}
              onToggleAll={() => collapse.setAll(allIds, !allOpen)}
            />
          ) : null}
          <button type="button" className="button button-small button-ghost" onClick={add}>
            Zutat hinzufügen
          </button>
        </div>
      </div>
      {ingredients.length > 0 ? (
        <p className="fine-print editor-collapse-hint">Zutat antippen, um sie aufzuklappen oder zu bearbeiten.</p>
      ) : (
        <p className="fine-print">Noch keine Zutaten.</p>
      )}
      <div className="editor-list">
        {ingredients.map((ingredient, index) => {
          const key = keyOf(ingredient, index);
          const catalogEntry = ingredient.catalogId ? catalogById.get(ingredient.catalogId) : undefined;
          const amountLabel =
            ingredient.amount !== undefined || ingredient.unit
              ? `${ingredient.amount ?? ''}${ingredient.amount !== undefined && ingredient.unit ? ' ' : ''}${ingredient.unit ?? ''}`.trim()
              : '';
          const summary = [
            amountLabel,
            ingredient.mandatory ? 'Pflicht' : 'Optional',
            ingredient.prepRequirement?.label ? `Vorbereitung: ${ingredient.prepRequirement.label}` : '',
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <CollapsibleEditorCard
              key={key}
              open={collapse.expanded.has(key)}
              onToggle={() => collapse.toggle(key)}
              title={ingredient.name.trim() || 'Zutat ohne Namen'}
              summary={summary}
              actions={
                <>
                  <MoveButtons
                    index={index}
                    total={ingredients.length}
                    label="Zutat"
                    onMove={(direction) => move(index, direction)}
                  />
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => remove(index)}
                  >
                    Entfernen
                  </button>
                </>
              }
            >
              <div className="form-grid form-grid-compact">
                <label className="field field-wide">
                  <span>Aus der Zutaten-Datenbank</span>
                  <select
                    className="select"
                    value={ingredient.catalogId ?? ''}
                    onChange={(event) => selectCatalog(index, event.target.value)}
                  >
                    <option value="">– eigene Zutat –</option>
                    {ingredientCatalog.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.name}
                        {entry.category ? ` · ${entry.category}` : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field field-wide">
                  <span>Basisrezept verknüpfen</span>
                  <select
                    className="select"
                    value={ingredient.subRecipeId ?? ''}
                    onChange={(event) => selectSubRecipe(index, event.target.value)}
                  >
                    <option value="">– kein Basisrezept –</option>
                    {ingredient.subRecipeId && !subRecipeOptions.some((option) => option.id === ingredient.subRecipeId) ? (
                      <option value={ingredient.subRecipeId}>{ingredient.subRecipeId} (unbekannt)</option>
                    ) : null}
                    {subRecipeOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.title}
                      </option>
                    ))}
                  </select>
                  <span className="fine-print">
                    Standardmäßig gilt das Basisrezept als fertig vorbereitet; im Rezept kann es mitgekocht werden.
                  </span>
                </label>
                <label className="field">
                  <span>Name</span>
                  <input className="input" value={ingredient.name} onChange={(e) => update(index, { name: e.target.value })} />
                </label>
                <label className="field">
                  <span>Menge</span>
                  <input
                    className="input"
                    type="number"
                    step="any"
                    value={ingredient.amount ?? ''}
                    onChange={(e) =>
                      update(index, { amount: e.target.value === '' ? undefined : Number(e.target.value) })
                    }
                  />
                </label>
                <label className="field">
                  <span>Einheit</span>
                  <UnitField
                    value={ingredient.unit}
                    units={units}
                    onChange={(unit) => update(index, { unit })}
                  />
                </label>
                <label className="field field-wide">
                  <span>Alternative (Komma-getrennt)</span>
                  <CommaListField
                    value={ingredient.alternatives ?? []}
                    onChange={(alternatives) => update(index, { alternatives: alternatives.length ? alternatives : undefined })}
                  />
                </label>
                <label className="field field-wide">
                  <span>Hinweis</span>
                  <input className="input" value={ingredient.note ?? ''} onChange={(e) => update(index, { note: e.target.value })} />
                </label>
                <label className="field">
                  <span>Vorbereitungszustand</span>
                  <input
                    className="input"
                    placeholder="z. B. Zimmertemperatur"
                    value={ingredient.prepRequirement?.label ?? ''}
                    onChange={(e) => updateRequirement(index, { label: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Wartezeit (Min.)</span>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    value={ingredient.prepRequirement?.durationMinutes ?? ''}
                    onChange={(e) =>
                      updateRequirement(index, {
                        durationMinutes: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Aktivität</span>
                  <ActivitySelect
                    value={ingredient.prepRequirement?.activity}
                    onChange={(activity) => updateRequirement(index, { activity })}
                  />
                </label>
                <label className="field field-wide">
                  <span>Beschreibung des Zustands</span>
                  <input
                    className="input"
                    value={ingredient.prepRequirement?.description ?? ''}
                    onChange={(e) => updateRequirement(index, { description: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Bereit vor Schritt</span>
                  <select
                    className="select"
                    value={ingredient.prepRequirement?.beforeStepId ?? ''}
                    onChange={(e) =>
                      updateRequirement(index, { beforeStepId: e.target.value || undefined })
                    }
                  >
                    <option value="">– Rezeptstart –</option>
                    {steps.map((step) => (
                      <option key={step.id} value={step.id}>
                        {step.title || step.id}
                      </option>
                    ))}
                  </select>
                </label>
                {DIET_FLAG_ORDER.map((flag) => {
                  const value = ingredient[flag];
                  return (
                    <label className="field" key={flag}>
                      <span>{dietFlagLabels[flag]}</span>
                      <select
                        className="select"
                        value={value === undefined ? '' : value ? 'true' : 'false'}
                        onChange={(event) =>
                          update(index, {
                            [flag]:
                              event.target.value === '' ? undefined : event.target.value === 'true',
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
                {allergens.length > 0 ? (
                  <details className="editor-details field-wide">
                    <summary>Allergene ({ingredient.allergenIds?.length ?? 0})</summary>
                    <IdCheckboxPicker
                      options={allergens.map((entry) => ({ id: entry.id, label: entry.name || entry.id }))}
                      value={ingredient.allergenIds ?? []}
                      onChange={(allergenIds) =>
                        update(index, { allergenIds: allergenIds.length ? allergenIds : undefined })
                      }
                    />
                  </details>
                ) : null}
                <label className="checkbox-inline">
                  <input
                    type="checkbox"
                    checked={ingredient.mandatory}
                    onChange={(e) => update(index, { mandatory: e.target.checked })}
                  />
                  <span>Pflichtzutat</span>
                </label>
              </div>
              {catalogEntry ? (
                <details className="editor-details">
                  <summary>Datenbankwissen zu {catalogEntry.name}</summary>
                  <dl className="editor-facts">
                    {catalogEntry.category ? (
                      <>
                        <dt>Kategorie</dt>
                        <dd>{catalogEntry.category}</dd>
                      </>
                    ) : null}
                    {catalogEntry.preparation ? (
                      <>
                        <dt>Zubereitung</dt>
                        <dd>{catalogEntry.preparation}</dd>
                      </>
                    ) : null}
                    {catalogEntry.storage ? (
                      <>
                        <dt>Lagerung</dt>
                        <dd>{catalogEntry.storage}</dd>
                      </>
                    ) : null}
                    {catalogEntry.freshness ? (
                      <>
                        <dt>Frische &amp; Haltbarkeit</dt>
                        <dd>{catalogEntry.freshness}</dd>
                      </>
                    ) : null}
                    {catalogEntry.cooling ? (
                      <>
                        <dt>Kühlung</dt>
                        <dd>{catalogEntry.cooling}</dd>
                      </>
                    ) : null}
                    {catalogEntry.allergies ? (
                      <>
                        <dt>Allergene / Unverträglichkeiten</dt>
                        <dd>{catalogEntry.allergies}</dd>
                      </>
                    ) : null}
                    {catalogEntry.allergenIds && catalogEntry.allergenIds.length > 0 ? (
                      <>
                        <dt>Allergen-Tags</dt>
                        <dd>
                          {catalogEntry.allergenIds
                            .map((id) => allergens.find((entry) => entry.id === id)?.name ?? id)
                            .join(', ')}
                        </dd>
                      </>
                    ) : null}
                    {catalogEntry.background ? (
                      <>
                        <dt>Hintergrund</dt>
                        <dd>{catalogEntry.background}</dd>
                      </>
                    ) : null}
                  </dl>
                </details>
              ) : null}
            </CollapsibleEditorCard>
          );
        })}
      </div>
    </div>
  );
}

export function EquipmentPicker({
  value,
  catalog,
  steps = [],
  onChange,
}: {
  value: RecipeEquipment[];
  catalog: EquipmentItem[];
  steps?: StepOption[];
  onChange: (next: RecipeEquipment[]) => void;
}) {
  const byId = new Map(value.map((item) => [item.id, item]));
  const knownIds = new Set(catalog.map((item) => item.id));
  const unknown = value.filter((item) => !knownIds.has(item.id));
  const toggle = (id: string) => {
    if (byId.has(id)) {
      onChange(value.filter((item) => item.id !== id));
    } else {
      onChange([...value, { id, mandatory: true }]);
    }
  };
  const setMandatory = (id: string, mandatory: boolean) => {
    onChange(value.map((item) => (item.id === id ? { ...item, mandatory } : item)));
  };
  const setHeatUp = (id: string, heatUpMinutes: number | undefined) => {
    onChange(
      value.map((item) =>
        item.id === id
          ? { ...item, heatUpMinutes: heatUpMinutes === undefined || Number.isNaN(heatUpMinutes) ? undefined : heatUpMinutes }
          : item,
      ),
    );
  };
  const setBeforeStep = (id: string, beforeStepId: string | undefined) => {
    onChange(
      value.map((item) =>
        item.id === id ? { ...item, beforeStepId: beforeStepId || undefined } : item,
      ),
    );
  };
  return (
    <div className="check-picker">
      {catalog.map((item) => {
        const selected = byId.get(item.id);
        return (
          <div className="check-picker-row" key={item.id}>
            <label className="check-picker-item">
              <input type="checkbox" checked={Boolean(selected)} onChange={() => toggle(item.id)} />
              <span>{item.name}</span>
            </label>
            {selected ? (
              <>
                <label className="checkbox-inline checkbox-inline-small">
                  <input
                    type="checkbox"
                    checked={selected.mandatory}
                    onChange={(event) => setMandatory(item.id, event.target.checked)}
                  />
                  <span>Pflicht</span>
                </label>
                <label className="editor-inline-row editor-heatup-field">
                  <span className="fine-print">
                    Vorheizen (Min.){item.heatUpMinutes !== undefined ? `, Standard ${item.heatUpMinutes}` : ''}
                  </span>
                  <input
                    className="input input-small"
                    type="number"
                    min={0}
                    placeholder={item.heatUpMinutes !== undefined ? String(item.heatUpMinutes) : '–'}
                    value={selected.heatUpMinutes ?? ''}
                    onChange={(event) =>
                      setHeatUp(item.id, event.target.value === '' ? undefined : Number(event.target.value))
                    }
                  />
                </label>
                <label className="editor-inline-row editor-heatup-field">
                  <span className="fine-print">Vorheizen vor Schritt</span>
                  <select
                    className="select select-small"
                    value={selected.beforeStepId ?? ''}
                    onChange={(event) => setBeforeStep(item.id, event.target.value || undefined)}
                  >
                    <option value="">– Rezeptstart –</option>
                    {steps.map((step) => (
                      <option key={step.id} value={step.id}>
                        {step.title || step.id}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : null}
          </div>
        );
      })}
      {unknown.map((item) => (
        <div className="check-picker-row" key={item.id}>
          <label className="check-picker-item">
            <input type="checkbox" checked onChange={() => toggle(item.id)} />
            <span>{item.id} (unbekannt)</span>
          </label>
          <label className="checkbox-inline checkbox-inline-small">
            <input
              type="checkbox"
              checked={item.mandatory}
              onChange={(event) => setMandatory(item.id, event.target.checked)}
            />
            <span>Pflicht</span>
          </label>
          <label className="editor-inline-row editor-heatup-field">
            <span className="fine-print">Vorheizen (Min.)</span>
            <input
              className="input input-small"
              type="number"
              min={0}
              value={item.heatUpMinutes ?? ''}
              onChange={(event) =>
                setHeatUp(item.id, event.target.value === '' ? undefined : Number(event.target.value))
              }
            />
          </label>
          <label className="editor-inline-row editor-heatup-field">
            <span className="fine-print">Vorheizen vor Schritt</span>
            <select
              className="select select-small"
              value={item.beforeStepId ?? ''}
              onChange={(event) => setBeforeStep(item.id, event.target.value || undefined)}
            >
              <option value="">– Rezeptstart –</option>
              {steps.map((step) => (
                <option key={step.id} value={step.id}>
                  {step.title || step.id}
                </option>
              ))}
            </select>
          </label>
        </div>
      ))}
    </div>
  );
}

export function PhaseListEditor({
  phases,
  onChange,
}: {
  phases: Phase[];
  onChange: (next: Phase[]) => void;
}) {
  const update = (index: number, patch: Partial<Phase>) =>
    onChange(phases.map((phase, itemIndex) => (itemIndex === index ? { ...phase, ...patch } : phase)));
  const remove = (index: number) => onChange(phases.filter((_, itemIndex) => itemIndex !== index));
  const add = () =>
    onChange([
      ...phases,
      { id: makeId('phase'), name: '', startMinute: 0, durationMinutes: 5 },
    ]);
  return (
    <div className="editor-subsection">
      <div className="editor-subhead">
        <h4>Phasen</h4>
        <button type="button" className="button button-small button-ghost" onClick={add}>
          Phase hinzufügen
        </button>
      </div>
      {phases.length === 0 ? <p className="fine-print">Noch keine Phasen.</p> : null}
      <div className="editor-list">
        {phases.map((phase, index) => (
          <div className="editor-row-card" key={index}>
            <div className="form-grid form-grid-compact">
              <label className="field">
                <span>Name</span>
                <input className="input" value={phase.name} onChange={(e) => update(index, { name: e.target.value })} />
              </label>
              <label className="field">
                <span>Start (Min.)</span>
                <input
                  className="input"
                  type="number"
                  value={phase.startMinute}
                  onChange={(e) => update(index, { startMinute: Number(e.target.value) })}
                />
              </label>
              <label className="field">
                <span>Dauer (Min.)</span>
                <input
                  className="input"
                  type="number"
                  value={phase.durationMinutes}
                  onChange={(e) => update(index, { durationMinutes: Number(e.target.value) })}
                />
              </label>
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={Boolean(phase.concurrent)}
                  onChange={(e) => update(index, { concurrent: e.target.checked })}
                />
                <span>Parallel</span>
              </label>
              <button type="button" className="button button-small button-ghost editor-remove" onClick={() => remove(index)}>
                Entfernen
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatRateTotal(minutes: number): string {
  return `${Number(minutes.toFixed(2))}`;
}

export function ProductionRateEditor({
  rate,
  durationMinutes,
  onChange,
}: {
  rate?: ProductionRate;
  durationMinutes?: number;
  onChange: (next: ProductionRate | undefined) => void;
}) {
  if (!rate) {
    const defaultCount = 4;
    return (
      <div className="field field-wide">
        <span>Produktionsrate</span>
        <div className="editor-row-actions">
          <span className="fine-print">Gleiche Stücke im Takt, z. B. Panierstraße oder Bratlinge.</span>
          <button
            type="button"
            className="button button-small button-ghost"
            onClick={() =>
              onChange({
                itemCount: defaultCount,
                minutesPerItem: durationMinutes ? durationMinutes / defaultCount : 1,
              })
            }
          >
            Produktionsrate hinzufügen
          </button>
        </div>
      </div>
    );
  }
  const setup = rate.setupMinutes ?? 0;
  const total = setup + rate.itemCount * rate.minutesPerItem;
  const update = (patch: Partial<ProductionRate>) => {
    const next: ProductionRate = { ...rate, ...patch };
    if (next.setupMinutes === undefined || next.setupMinutes <= 0) delete next.setupMinutes;
    onChange(next);
  };
  return (
    <div className="field field-wide">
      <span>Produktionsrate</span>
      <div className="form-grid form-grid-compact">
        <label className="field">
          <span>Stückzahl</span>
          <input
            className="input"
            type="number"
            min={1}
            step={1}
            value={rate.itemCount}
            onChange={(e) => update({ itemCount: Number(e.target.value) })}
          />
        </label>
        <label className="field">
          <span>Min. pro Stück</span>
          <input
            className="input"
            type="number"
            min={0}
            step="any"
            value={rate.minutesPerItem}
            onChange={(e) => update({ minutesPerItem: Number(e.target.value) })}
          />
        </label>
        <label className="field">
          <span>Rüstzeit (Min.)</span>
          <input
            className="input"
            type="number"
            min={0}
            step="any"
            value={rate.setupMinutes ?? ''}
            onChange={(e) => update({ setupMinutes: e.target.value === '' ? undefined : Number(e.target.value) })}
          />
        </label>
      </div>
      <div className="editor-row-actions">
        <span className="fine-print">
          Ergibt {formatRateTotal(total)} Min.
          {durationMinutes !== undefined && Math.abs(total - durationMinutes) > 0.01
            ? ` · Dauer ist ${durationMinutes} Min.`
            : ''}
        </span>
        <button type="button" className="button button-small button-ghost" onClick={() => onChange(undefined)}>
          Produktionsrate entfernen
        </button>
      </div>
    </div>
  );
}

export function PreparationListEditor({
  tasks,
  onChange,
  ingredientOptions,
  catalog,
  processings = [],
  steps = [],
  preparationOptions,
}: {
  tasks: PreparationTask[];
  onChange: (next: PreparationTask[]) => void;
  ingredientOptions: { id: string; label: string }[];
  catalog: EquipmentItem[];
  processings?: StoredProcessingItem[];
  steps?: StepOption[];
  preparationOptions?: { id: string; label: string }[];
}) {
  const collapse = useCollapsibleEntries();
  const subtaskCollapse = useCollapsibleEntries();
  const taskKey = (task: PreparationTask, index: number) => task.id || `__index_${index}`;
  const allTaskIds = tasks.map(taskKey);
  const allOpen = allTaskIds.length > 0 && allTaskIds.every((id) => collapse.expanded.has(id));
  const update = (index: number, patch: Partial<PreparationTask>) =>
    onChange(tasks.map((task, itemIndex) => (itemIndex === index ? { ...task, ...patch } : task)));
  const remove = (index: number) => onChange(tasks.filter((_, itemIndex) => itemIndex !== index));
  const move = (index: number, direction: -1 | 1) => onChange(moveEntry(tasks, index, direction));
  const add = () => {
    const id = makeId('vorbereitung');
    collapse.open(id);
    onChange([
      ...tasks,
      { id, title: '', description: '', durationMinutes: undefined },
    ]);
  };
  const updateSubtask = (
    taskIndex: number,
    subtaskIndex: number,
    patch: Partial<NonNullable<PreparationTask['subtasks']>[number]>,
  ) => {
    const task = tasks[taskIndex];
    const subtasks = (task.subtasks ?? []).map((subtask, index) =>
      index === subtaskIndex ? { ...subtask, ...patch } : subtask,
    );
    update(taskIndex, { subtasks });
  };
  const addSubtask = (taskIndex: number) => {
    const task = tasks[taskIndex];
    const subtaskId = makeId('teil');
    subtaskCollapse.open(`${taskKey(task, taskIndex)}:${subtaskId}`);
    update(taskIndex, {
      subtasks: [
        ...(task.subtasks ?? []),
        { id: subtaskId, title: '', processings: undefined },
      ],
    });
  };
  const removeSubtask = (taskIndex: number, subtaskIndex: number) => {
    const task = tasks[taskIndex];
    const subtasks = (task.subtasks ?? []).filter((_, index) => index !== subtaskIndex);
    update(taskIndex, { subtasks: subtasks.length ? subtasks : undefined });
  };
  const moveSubtask = (taskIndex: number, subtaskIndex: number, direction: -1 | 1) => {
    const task = tasks[taskIndex];
    if (!task.subtasks) return;
    update(taskIndex, { subtasks: moveEntry(task.subtasks, subtaskIndex, direction) });
  };
  const equipmentOptions = catalog.map((item) => ({ id: item.id, label: item.name }));
  const prepOptions = preparationOptions ?? tasks.map((task, index) => ({
    id: taskKey(task, index),
    label: task.title.trim() || task.id || `Vorbereitung ${index + 1}`,
  }));
  return (
    <div className="editor-subsection">
      <div className="editor-subhead">
        <h4>Vorbereitung ({tasks.length})</h4>
        <div className="editor-row-actions">
          {tasks.length > 0 ? (
            <CollapseAllButton
              allOpen={allOpen}
              onToggleAll={() => collapse.setAll(allTaskIds, !allOpen)}
            />
          ) : null}
          <button type="button" className="button button-small button-ghost" onClick={add}>
            Aufgabe hinzufügen
          </button>
        </div>
      </div>
      {tasks.length > 0 ? (
        <p className="fine-print editor-collapse-hint">Aufgabe antippen, um sie aufzuklappen oder zu bearbeiten.</p>
      ) : (
        <p className="fine-print">Noch keine Vorbereitungsaufgaben.</p>
      )}
      <div className="editor-list">
        {tasks.map((task, index) => {
          const key = taskKey(task, index);
          const beforeStep = task.beforeStepId ? steps.find((step) => step.id === task.beforeStepId) : undefined;
          const summary = [
            task.durationMinutes !== undefined ? `${task.durationMinutes} Min.` : '',
            task.beforeStepId
              ? `vor ${beforeStep?.title || task.beforeStepId}`
              : 'ohne Schrittbezug',
            task.dependsOnPreparationIds?.length
              ? `${task.dependsOnPreparationIds.length} Abhängigkeit(en)`
              : '',
            task.subtasks?.length ? `${task.subtasks.length} Unterschritte` : '',
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <CollapsibleEditorCard
              key={key}
              open={collapse.expanded.has(key)}
              onToggle={() => collapse.toggle(key)}
              title={task.title.trim() || 'Aufgabe ohne Titel'}
              summary={summary}
              actions={
                <>
                  <MoveButtons
                    index={index}
                    total={tasks.length}
                    label="Aufgabe"
                    onMove={(direction) => move(index, direction)}
                  />
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => remove(index)}
                  >
                    Entfernen
                  </button>
                </>
              }
            >
              <div className="form-grid form-grid-compact">
                <label className="field">
                  <span>Titel</span>
                  <input className="input" value={task.title} onChange={(e) => update(index, { title: e.target.value })} />
                </label>
                <label className="field">
                  <span>Dauer (Min.)</span>
                  <input
                    className="input"
                    type="number"
                    value={task.durationMinutes ?? ''}
                    onChange={(e) =>
                      update(index, { durationMinutes: e.target.value === '' ? undefined : Number(e.target.value) })
                    }
                  />
                </label>
                <label className="field">
                  <span>Aktivität</span>
                  <ActivitySelect
                    value={task.activity}
                    onChange={(activity) => update(index, { activity })}
                  />
                </label>
                <ProductionRateEditor
                  rate={task.productionRate}
                  durationMinutes={task.durationMinutes}
                  onChange={(productionRate) => update(index, { productionRate })}
                />
                <label className="field field-wide">
                  <span>Beschreibung</span>
                  <textarea
                    className="textarea"
                    rows={2}
                    value={task.description ?? ''}
                    onChange={(e) => update(index, { description: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Bereit vor Schritt</span>
                  <select
                    className="select"
                    value={task.beforeStepId ?? ''}
                    onChange={(e) => update(index, { beforeStepId: e.target.value || undefined })}
                  >
                    <option value="">– Rezeptstart –</option>
                    {steps.map((step) => (
                      <option key={step.id} value={step.id}>
                        {step.title || step.id}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="field field-wide">
                  <span>Abhängig von Vorbereitungen</span>
                  <IdCheckboxPicker
                    searchable
                    searchPlaceholder="Vorbereitung suchen ..."
                    options={prepOptions.filter((option) => option.id !== key)}
                    value={task.dependsOnPreparationIds ?? []}
                    onChange={(dependsOnPreparationIds) =>
                      update(index, {
                        dependsOnPreparationIds: dependsOnPreparationIds.length
                          ? dependsOnPreparationIds
                          : undefined,
                      })
                    }
                    emptyLabel="Keine weiteren Vorbereitungen vorhanden."
                  />
                </div>
                <details className="editor-details">
                  <summary>Prüfungen ({task.tests?.length ?? 0})</summary>
                  <TestListEditor
                    tests={task.tests ?? []}
                    onChange={(tests) => update(index, { tests })}
                  />
                </details>
                <div className="field field-wide">
                  <span>Zutaten</span>
                  <IdCheckboxPicker
                    options={ingredientOptions}
                    value={task.ingredientIds ?? []}
                    onChange={(ingredientIds) =>
                      update(index, { ingredientIds: ingredientIds.length ? ingredientIds : undefined })
                    }
                  />
                </div>
                <div className="field field-wide">
                  <span>Geräte</span>
                  <IdCheckboxPicker
                    options={equipmentOptions}
                    value={task.equipmentIds ?? []}
                    onChange={(equipmentIds) =>
                      update(index, { equipmentIds: equipmentIds.length ? equipmentIds : undefined })
                    }
                  />
                </div>
              </div>
              <div className="editor-subtasks">
                <div className="editor-subhead">
                  <span>Unterschritte</span>
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => addSubtask(index)}
                  >
                    Unterschritt hinzufügen
                  </button>
                </div>
                <p className="fine-print">
                  Unterschritte sind spezielle Instruktionen für den gesamten Arbeitsschritt. Im Zeitplan werden sie
                  als Gruppe angezeigt und nicht einzeln an andere Personen verteilt. Ohne eigene Unterschritte teilt
                  Kochcraft die Aufgabe automatisch über Processings in Aktionen auf.
                </p>
                {(task.subtasks ?? []).map((subtask, subtaskIndex) => {
                  const subtaskKey = `${key}:${subtask.id || subtaskIndex}`;
                  const subtaskSummary = [
                    subtask.durationMinutes !== undefined ? `${subtask.durationMinutes} Min.` : '',
                    subtask.processings?.[0] ?? '',
                  ]
                    .filter(Boolean)
                    .join(' · ');
                  return (
                    <CollapsibleEditorCard
                      key={subtaskKey}
                      className="editor-subtask-card"
                      open={subtaskCollapse.expanded.has(subtaskKey)}
                      onToggle={() => subtaskCollapse.toggle(subtaskKey)}
                      title={subtask.title.trim() || `Unterschritt ${subtaskIndex + 1}`}
                      summary={subtaskSummary}
                      actions={
                        <>
                          <MoveButtons
                            index={subtaskIndex}
                            total={(task.subtasks ?? []).length}
                            label="Unterschritt"
                            onMove={(direction) => moveSubtask(index, subtaskIndex, direction)}
                          />
                          <button
                            type="button"
                            className="button button-small button-ghost"
                            onClick={() => removeSubtask(index, subtaskIndex)}
                          >
                            Entfernen
                          </button>
                        </>
                      }
                    >
                      <div className="form-grid form-grid-compact">
                        <label className="field">
                          <span>Titel</span>
                          <input
                            className="input"
                            value={subtask.title}
                            onChange={(e) => updateSubtask(index, subtaskIndex, { title: e.target.value })}
                          />
                        </label>
                        <label className="field">
                          <span>Dauer (Min.)</span>
                          <input
                            className="input"
                            type="number"
                            value={subtask.durationMinutes ?? ''}
                            onChange={(e) =>
                              updateSubtask(index, subtaskIndex, {
                                durationMinutes: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                          />
                        </label>
                        <label className="field">
                          <span>Aktivität</span>
                          <ActivitySelect
                            value={subtask.activity}
                            onChange={(activity) => updateSubtask(index, subtaskIndex, { activity })}
                          />
                        </label>
                        <label className="field">
                          <span>Processing</span>
                          <select
                            className="select"
                            value={subtask.processings?.[0] ?? ''}
                            onChange={(e) =>
                              updateSubtask(index, subtaskIndex, {
                                processings: e.target.value ? [e.target.value] : undefined,
                              })
                            }
                          >
                            <option value="">– kein Processing –</option>
                            {processings.map((processing) => (
                              <option key={processing.id} value={processing.id}>
                                {processing.action
                                  ? `${processing.name} (${processing.action})`
                                  : processing.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="field field-wide">
                          <span>Beschreibung</span>
                          <textarea
                            className="textarea"
                            rows={2}
                            value={subtask.description ?? ''}
                            onChange={(e) =>
                              updateSubtask(index, subtaskIndex, {
                                description: e.target.value || undefined,
                              })
                            }
                          />
                        </label>
                        <details className="editor-details">
                          <summary>Prüfungen ({subtask.tests?.length ?? 0})</summary>
                          <TestListEditor
                            tests={subtask.tests ?? []}
                            onChange={(tests) => updateSubtask(index, subtaskIndex, { tests })}
                          />
                        </details>
                        <div className="field field-wide">
                          <span>Zutaten</span>
                          <IdCheckboxPicker
                            options={ingredientOptions}
                            value={subtask.ingredientIds ?? []}
                            onChange={(ingredientIds) =>
                              updateSubtask(index, subtaskIndex, {
                                ingredientIds: ingredientIds.length ? ingredientIds : undefined,
                              })
                            }
                          />
                        </div>
                        <div className="field field-wide">
                          <span>Geräte</span>
                          <IdCheckboxPicker
                            options={equipmentOptions}
                            value={subtask.equipmentIds ?? []}
                            onChange={(equipmentIds) =>
                              updateSubtask(index, subtaskIndex, {
                                equipmentIds: equipmentIds.length ? equipmentIds : undefined,
                              })
                            }
                          />
                        </div>
                      </div>
                    </CollapsibleEditorCard>
                  );
                })}
              </div>
            </CollapsibleEditorCard>
          );
        })}
      </div>
    </div>
  );
}

export function TestListEditor({
  tests,
  onChange,
  hint,
}: {
  tests: StepTest[];
  onChange: (next: StepTest[] | undefined) => void;
  hint?: string;
}) {
  const update = (index: number, patch: Partial<StepTest>) =>
    onChange(tests.map((test, itemIndex) => (itemIndex === index ? { ...test, ...patch } : test)));
  const remove = (index: number) => {
    const next = tests.filter((_, itemIndex) => itemIndex !== index);
    onChange(next.length ? next : undefined);
  };
  const addFromTemplate = (templateId: string) => {
    const template = COMMON_STEP_TESTS.find((entry) => entry.id === templateId);
    if (!template) return;
    onChange([...tests, createStepTestFromTemplate(template, makeId('pruefung'))]);
  };
  return (
    <div className="editor-tests">
      {hint ? <p className="fine-print">{hint}</p> : null}
      {tests.length === 0 && !hint ? <p className="fine-print">Noch keine Prüfungen.</p> : null}
      <div className="editor-list">
        {tests.map((test, index) => (
          <div className="editor-row-card" key={test.id || index}>
            <div className="form-grid form-grid-compact">
              <label className="field">
                <span>Art</span>
                <select
                  className="select"
                  value={test.kind}
                  onChange={(event) => update(index, { kind: event.target.value as StepTestKind })}
                >
                  {STEP_TEST_KIND_ORDER.map((kind) => (
                    <option key={kind} value={kind}>
                      {STEP_TEST_KIND_LABELS[kind]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field field-wide">
                <span>Bezeichnung</span>
                <input
                  className="input"
                  value={test.label}
                  onChange={(event) => update(index, { label: event.target.value })}
                />
              </label>
              <label className="field">
                <span>Zielwert (optional)</span>
                <input
                  className="input"
                  type="number"
                  step="any"
                  value={test.targetValue ?? ''}
                  onChange={(event) =>
                    update(index, {
                      targetValue: event.target.value === '' ? undefined : Number(event.target.value),
                    })
                  }
                />
              </label>
              <label className="field">
                <span>Einheit (optional)</span>
                <input
                  className="input"
                  placeholder="z. B. °C"
                  value={test.unit ?? ''}
                  onChange={(event) => update(index, { unit: event.target.value || undefined })}
                />
              </label>
              <label className="field field-wide">
                <span>Beschreibung</span>
                <textarea
                  className="textarea"
                  rows={2}
                  value={test.description ?? ''}
                  onChange={(event) => update(index, { description: event.target.value || undefined })}
                />
              </label>
              <button
                type="button"
                className="button button-small button-ghost editor-remove"
                onClick={() => remove(index)}
              >
                Entfernen
              </button>
            </div>
          </div>
        ))}
      </div>
      <label className="field field-wide">
        <span>Prüfung hinzufügen</span>
        <select
          className="select"
          value=""
          onChange={(event) => {
            addFromTemplate(event.target.value);
          }}
        >
          <option value="">– Vorlage wählen –</option>
          {COMMON_STEP_TESTS.map((template) => (
            <option key={template.id} value={template.id}>
              {template.label}
              {template.targetValue !== undefined
                ? ` (${template.targetValue}${template.unit ? ` ${template.unit}` : ''})`
                : ''}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function stepIngredients(step: CompilerOptionStep) {
  return step.ingredients ?? [];
}

export function StepListEditor({
  steps,
  onChange,
  phases,
  ingredients,
  catalog,
  processing = [],
  anchors,
  preparationOptions = [],
  stepOptions,
}: {
  steps: CompilerOptionStep[];
  onChange: (next: CompilerOptionStep[]) => void;
  phases: Phase[];
  ingredients: { id: string; name: string }[];
  catalog: EquipmentItem[];
  processing?: StoredProcessingItem[];
  anchors?: { id: string; title: string }[];
  preparationOptions?: { id: string; label: string }[];
  stepOptions?: { id: string; label: string }[];
}) {
  const collapse = useCollapsibleEntries();
  const keyOf = (step: CompilerOptionStep, index: number) => step.id || `__index_${index}`;
  const allIds = steps.map(keyOf);
  const allOpen = allIds.length > 0 && allIds.every((id) => collapse.expanded.has(id));
  const update = (index: number, patch: Partial<CompilerOptionStep>) =>
    onChange(steps.map((step, itemIndex) => (itemIndex === index ? { ...step, ...patch } : step)));
  const remove = (index: number) => onChange(steps.filter((_, itemIndex) => itemIndex !== index));
  const move = (index: number, direction: -1 | 1) => onChange(moveEntry(steps, index, direction));
  const add = () => {
    const id = makeId('schritt');
    collapse.open(id);
    onChange([
      ...steps,
      {
        id,
        phaseId: phases[0]?.id ?? '',
        title: '',
        instruction: '',
      },
    ]);
  };

  const ingredientOptions = ingredients.map((ingredient) => ({ id: ingredient.id, label: `${ingredient.name || ingredient.id}` }));
  const equipmentOptions = catalog.map((item) => ({ id: item.id, label: item.name }));
  const processingOptions = processing.map((item) => item.name);
  const stepDependencyOptions =
    stepOptions ??
    steps.map((step, index) => ({
      id: step.id,
      label: `Schritt ${index + 1}: ${step.title || step.id}`,
    }));

  return (
    <div className="editor-subsection">
      <div className="editor-subhead">
        <h4>Schritte ({steps.length})</h4>
        <div className="editor-row-actions">
          {steps.length > 0 ? (
            <CollapseAllButton allOpen={allOpen} onToggleAll={() => collapse.setAll(allIds, !allOpen)} />
          ) : null}
          <button type="button" className="button button-small button-ghost" onClick={add}>
            Schritt hinzufügen
          </button>
        </div>
      </div>
      {steps.length > 0 ? (
        <p className="fine-print editor-collapse-hint">Schritt antippen, um ihn aufzuklappen oder zu bearbeiten.</p>
      ) : (
        <p className="fine-print">Noch keine Schritte.</p>
      )}
      <div className="editor-list">
        {steps.map((step, index) => {
          const key = keyOf(step, index);
          const variants = step.variants ?? {};
          const variantKeys = Object.keys(variants);
          const uses = stepIngredients(step);
          const backgroundTimer = step.backgroundTimer;
          const phaseName = phases.find((phase) => phase.id === step.phaseId)?.name || step.phaseId;
          const dependencies = [
            (step.dependsOnStepIds?.length ?? 0) + (step.dependsOnPreparationIds?.length ?? 0),
          ][0];
          const summary = [
            step.title.trim() || 'Ohne Titel',
            phaseName,
            step.durationMinutes !== undefined ? `${step.durationMinutes} Min.` : '',
            step.concurrent ? 'parallel' : '',
            dependencies ? `${dependencies} Abhängigkeit(en)` : '',
          ]
            .filter(Boolean)
            .join(' · ');
          const updateUse = (useIndex: number, patch: { id?: string; form?: string }) => {
            const nextUses = uses.map((use, itemIndex) => (itemIndex === useIndex ? { ...use, ...patch } : use));
            update(index, { ingredients: nextUses });
          };
          const removeUse = (useIndex: number) => {
            const nextUses = uses.filter((_, itemIndex) => itemIndex !== useIndex);
            update(index, { ingredients: nextUses.length ? nextUses : undefined });
          };
          const addUse = () => {
            const first = ingredients[0]?.id ?? '';
            update(index, { ingredients: [...uses, { id: first }] });
          };
          const setVariant = (equipmentId: string, variant: StepVariant) =>
            update(index, { variants: { ...variants, [equipmentId]: variant } });
          const removeVariant = (equipmentId: string) => {
            const nextVariants = { ...variants };
            delete nextVariants[equipmentId];
            update(index, { variants: Object.keys(nextVariants).length ? nextVariants : undefined });
          };
          const renameVariant = (oldKey: string, newKey: string) => {
            if (!newKey || newKey === oldKey || variants[newKey]) return;
            const nextVariants: Record<string, StepVariant> = {};
            for (const [key, value] of Object.entries(variants)) {
              nextVariants[key === oldKey ? newKey : key] = value;
            }
            update(index, { variants: nextVariants });
          };
          const addVariant = () => {
            const available = catalog.find((item) => !variants[item.id]);
            if (!available) return;
            setVariant(available.id, { instruction: step.instruction, durationMinutes: step.durationMinutes, equipmentState: step.equipmentState });
          };
          const setBackgroundTimer = (timer: BackgroundTimerDefinition | undefined) => {
            update(index, { backgroundTimer: timer });
          };
          return (
            <CollapsibleEditorCard
              key={key}
              className="editor-step-card"
              open={collapse.expanded.has(key)}
              onToggle={() => collapse.toggle(key)}
              title={`Schritt ${index + 1}`}
              summary={summary}
              actions={
                <>
                  <MoveButtons
                    index={index}
                    total={steps.length}
                    label="Schritt"
                    onMove={(direction) => move(index, direction)}
                  />
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => remove(index)}
                  >
                    Entfernen
                  </button>
                </>
              }
            >
              <div className="form-grid form-grid-compact">
                <label className="field">
                  <span>Phase</span>
                  <select className="select" value={step.phaseId} onChange={(e) => update(index, { phaseId: e.target.value })}>
                    {phases.map((phase) => (
                      <option key={phase.id} value={phase.id}>
                        {phase.name || phase.id}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field field-wide">
                  <span>Titel</span>
                  <input className="input" value={step.title} onChange={(e) => update(index, { title: e.target.value })} />
                </label>
                <label className="field field-wide">
                  <span>Anleitung</span>
                  <textarea
                    className="textarea"
                    rows={3}
                    value={step.instruction}
                    onChange={(e) => update(index, { instruction: e.target.value })}
                  />
                </label>
                {anchors ? (
                  <label className="field">
                    <span>Einfügen nach</span>
                    <select
                      className="select"
                      value={step.afterStepId ?? ''}
                      onChange={(e) => update(index, { afterStepId: e.target.value || undefined })}
                    >
                      <option value="">am Ende</option>
                      {anchors.map((anchor) => (
                        <option key={anchor.id} value={anchor.id}>
                          {anchor.title || anchor.id}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}
                <label className="field">
                  <span>Dauer (Min.)</span>
                  <input
                    className="input"
                    type="number"
                    value={step.durationMinutes ?? ''}
                    onChange={(e) =>
                      update(index, { durationMinutes: e.target.value === '' ? undefined : Number(e.target.value) })
                    }
                  />
                </label>
                <ProductionRateEditor
                  rate={step.productionRate}
                  durationMinutes={step.durationMinutes}
                  onChange={(productionRate) => update(index, { productionRate })}
                />
                <label className="field">
                  <span>Aktivität</span>
                  <ActivitySelect
                    value={step.activity}
                    onChange={(activity) => update(index, { activity })}
                  />
                </label>
                <label className="field">
                  <span>Gerätezustand</span>
                  <input
                    className="input"
                    value={step.equipmentState ?? ''}
                    onChange={(e) => update(index, { equipmentState: e.target.value || undefined })}
                  />
                </label>
                <label className="field">
                  <span>Hinweis danach</span>
                  <input className="input" value={step.nextHint ?? ''} onChange={(e) => update(index, { nextHint: e.target.value || undefined })} />
                </label>
                <label className="field field-wide">
                  <span>Alarmtext</span>
                  <input className="input" value={step.alertText ?? ''} onChange={(e) => update(index, { alertText: e.target.value || undefined })} />
                </label>
                <label className="checkbox-inline">
                  <input
                    type="checkbox"
                    checked={Boolean(step.concurrent)}
                    onChange={(e) => update(index, { concurrent: e.target.checked || undefined })}
                  />
                  <span>Parallel möglich</span>
                </label>
                <div className="field field-wide">
                  <span>Benötigt Vorbereitungen</span>
                  <IdCheckboxPicker
                    searchable
                    searchPlaceholder="Vorbereitung suchen ..."
                    options={preparationOptions}
                    value={step.dependsOnPreparationIds ?? []}
                    onChange={(dependsOnPreparationIds) =>
                      update(index, {
                        dependsOnPreparationIds: dependsOnPreparationIds.length
                          ? dependsOnPreparationIds
                          : undefined,
                      })
                    }
                    emptyLabel="Keine Vorbereitungen vorhanden."
                  />
                </div>
                <div className="field field-wide">
                  <span>Abhängig von Schritten</span>
                  <IdCheckboxPicker
                    searchable
                    searchPlaceholder="Schritt suchen ..."
                    options={stepDependencyOptions.filter((option) => option.id !== key)}
                    value={step.dependsOnStepIds ?? []}
                    onChange={(dependsOnStepIds) =>
                      update(index, {
                        dependsOnStepIds: dependsOnStepIds.length ? dependsOnStepIds : undefined,
                      })
                    }
                    emptyLabel="Keine weiteren Schritte vorhanden."
                  />
                </div>
              </div>

              <details className="editor-details">
                <summary>Prüfungen ({step.tests?.length ?? 0})</summary>
                <TestListEditor
                  tests={step.tests ?? []}
                  onChange={(tests) => update(index, { tests })}
                />
              </details>

              <details className="editor-details">
                <summary>Zutaten im Schritt ({uses.length})</summary>
                <div className="editor-list">
                  {uses.map((use, useIndex) => (
                    <div className="editor-inline-row" key={useIndex}>
                      <select
                        className="select"
                        value={use.id}
                        onChange={(e) => updateUse(useIndex, { id: e.target.value })}
                      >
                        {ingredientOptions.map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      <ProcessingField
                        value={use.form}
                        options={processingOptions}
                        onChange={(form) => updateUse(useIndex, { form })}
                      />
                      <button type="button" className="button button-small button-ghost" onClick={() => removeUse(useIndex)}>
                        Entfernen
                      </button>
                    </div>
                  ))}
                  <button type="button" className="button button-small button-ghost" onClick={addUse}>
                    Zutatenverwendung hinzufügen
                  </button>
                </div>
              </details>

              <details className="editor-details">
                <summary>Geräte ({step.equipmentIds?.length ?? 0})</summary>
                <div className="field">
                  <IdCheckboxPicker
                    options={equipmentOptions}
                    value={step.equipmentIds ?? []}
                    onChange={(equipmentIds) => update(index, { equipmentIds: equipmentIds.length ? equipmentIds : undefined })}
                  />
                </div>
              </details>

              <details className="editor-details">
                <summary>Hintergrund-Timer {backgroundTimer ? `(${backgroundTimer.minutes} Min.)` : ''}</summary>
                <label className="checkbox-inline">
                  <input
                    type="checkbox"
                    checked={Boolean(backgroundTimer)}
                    onChange={(e) =>
                      setBackgroundTimer(e.target.checked ? { label: '', minutes: 10, alertText: '' } : undefined)
                    }
                  />
                  <span>Parallelen Timer starten</span>
                </label>
                {backgroundTimer ? (
                  <div className="form-grid form-grid-compact">
                    <label className="field">
                      <span>Bezeichnung</span>
                      <input
                        className="input"
                        value={backgroundTimer.label}
                        onChange={(e) => setBackgroundTimer({ ...backgroundTimer, label: e.target.value })}
                      />
                    </label>
                    <label className="field">
                      <span>Minuten</span>
                      <input
                        className="input"
                        type="number"
                        value={backgroundTimer.minutes}
                        onChange={(e) => setBackgroundTimer({ ...backgroundTimer, minutes: Number(e.target.value) })}
                      />
                    </label>
                    <label className="field field-wide">
                      <span>Alarmtext</span>
                      <input
                        className="input"
                        value={backgroundTimer.alertText ?? ''}
                        onChange={(e) => setBackgroundTimer({ ...backgroundTimer, alertText: e.target.value || undefined })}
                      />
                    </label>
                  </div>
                ) : null}
              </details>

              <details className="editor-details">
                <summary>Gerätevarianten ({variantKeys.length})</summary>
                <div className="editor-list">
                  {variantKeys.map((key) => {
                    const variant = variants[key];
                    return (
                      <div className="editor-row-card" key={key}>
                        <div className="form-grid form-grid-compact">
                          <label className="field">
                            <span>Gerät</span>
                            <select className="select" value={key} onChange={(e) => renameVariant(key, e.target.value)}>
                              {catalog.map((item) => (
                                <option key={item.id} value={item.id}>
                                  {item.name}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="field">
                            <span>Dauer (Min.)</span>
                            <input
                              className="input"
                              type="number"
                              value={variant.durationMinutes ?? ''}
                              onChange={(e) =>
                                setVariant(key, {
                                  ...variant,
                                  durationMinutes: e.target.value === '' ? undefined : Number(e.target.value),
                                })
                              }
                            />
                          </label>
                          <label className="field">
                            <span>Aktivität</span>
                            <ActivitySelect
                              value={variant.activity}
                              onChange={(activity) => setVariant(key, { ...variant, activity })}
                            />
                          </label>
                          <label className="field">
                            <span>Gerätezustand</span>
                            <input
                              className="input"
                              value={variant.equipmentState ?? ''}
                              onChange={(e) => setVariant(key, { ...variant, equipmentState: e.target.value || undefined })}
                            />
                          </label>
                          <label className="field field-wide">
                            <span>Anleitung</span>
                            <textarea
                              className="textarea"
                              rows={2}
                              value={variant.instruction}
                              onChange={(e) => setVariant(key, { ...variant, instruction: e.target.value })}
                            />
                          </label>
                          <details className="editor-details">
                            <summary>Prüfungen ({variant.tests?.length ?? 0})</summary>
                            <TestListEditor
                              tests={variant.tests ?? []}
                              onChange={(tests) => setVariant(key, { ...variant, tests })}
                              hint="Ohne eigene Prüfungen gelten die Prüfungen des Schritts."
                            />
                          </details>
                          <button
                            type="button"
                            className="button button-small button-ghost editor-remove"
                            onClick={() => removeVariant(key)}
                          >
                            Variante entfernen
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  <button type="button" className="button button-small button-ghost" onClick={addVariant}>
                    Variante hinzufügen
                  </button>
                </div>
              </details>
            </CollapsibleEditorCard>
          );
        })}
      </div>
    </div>
  );
}
