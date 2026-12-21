import { Link, useParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { CompilerNotice } from '../components/CompilerNotice';
import { EquipmentRef } from '../components/CatalogRef';
import { CheckIcon, ChevronRightIcon, InfoIcon } from '../components/Icons';
import { catalogInfoPath } from '../lib/catalogInfo';
import {
  equipmentVariationSummary,
  resolveVariationSelection,
  variationOptionNote,
} from '../lib/equipmentVariations';
import {
  assetUrl,
  equipmentAdaptsRecipe,
  equipmentName,
  getMandatoryEquipmentIds,
  getSelectedEquipment,
  recipeEquipmentReplacements,
  recipeRelevantEquipmentIds,
} from '../lib/recipes';
import { useEquipmentCatalog } from '../lib/useRecipes';
import { useFlowRecipe } from '../lib/useFlowRecipe';

export function EquipmentPage() {
  const { id } = useParams();
  const catalogData = useEquipmentCatalog();
  const { recipe, state, loaded, update, ready, missingSlots } = useFlowRecipe(id);

  if (!loaded || !catalogData) {
    return (
      <div className="page">
        <p className="status-note">Geräte werden geladen ...</p>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="page">
        <BackLink to="/">Zur Startseite</BackLink>
        <h1>Rezept nicht gefunden</h1>
      </div>
    );
  }

  if (!ready) {
    return <CompilerNotice recipe={recipe} missingSlots={missingSlots} />;
  }

  const catalog = catalogData.equipment;
  const hygieneRules = catalogData.hygieneRules ?? [];
  const mandatoryIds = getMandatoryEquipmentIds(recipe);
  const rawSelected = getSelectedEquipment(recipe, state.equipment);
  const replacements = recipeEquipmentReplacements(recipe, catalog, rawSelected);
  const selected = getSelectedEquipment(recipe, state.equipment, catalog);
  const relevantIds = new Set(recipeRelevantEquipmentIds(recipe, catalog));
  const adaptiveIds = new Set<string>();
  for (const item of catalog) {
    if (relevantIds.has(item.id) && equipmentAdaptsRecipe(recipe, item, catalog)) {
      adaptiveIds.add(item.id);
    }
  }
  const adaptiveItems = catalog.filter((item) => adaptiveIds.has(item.id));
  const categories: { name: string; items: typeof catalog }[] = [];
  for (const item of catalog) {
    if (!relevantIds.has(item.id)) continue;
    let category = categories.find((entry) => entry.name === item.category);
    if (!category) {
      category = { name: item.category, items: [] };
      categories.push(category);
    }
    category.items.push(item);
  }

  const toggleEquipment = (equipmentId: string) => {
    if (mandatoryIds.includes(equipmentId) || replacements.has(equipmentId)) return;
    update((current) => {
      const currentSelection = getSelectedEquipment(recipe, current.equipment);
      const nextSelection = currentSelection.includes(equipmentId)
        ? currentSelection.filter((value) => value !== equipmentId)
        : [...currentSelection, equipmentId];
      return { ...current, equipment: nextSelection };
    });
  };

  const variationState = state.equipmentVariations ?? {};

  const setEquipmentVariation = (equipmentId: string, axisId: string, value: string) => {
    update((current) => {
      const currentMap = current.equipmentVariations ?? {};
      return {
        ...current,
        equipmentVariations: {
          ...currentMap,
          [equipmentId]: { ...(currentMap[equipmentId] ?? {}), [axisId]: value },
        },
      };
    });
  };

  const variantsAvailable = adaptiveIds.size > 0;

  return (
    <div className="page page-equipment">
      <BackLink to={`/rezept/${recipe.id}`}>Zurück zum Rezept</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Küchenausstattung</span>
        <h1>Geräte auswählen</h1>
        <p>
          Für {recipe.title} werden nur die passenden Geräte angezeigt. Pflichtgeräte sind bereits angehakt, optionale
          Geräte kannst du ergänzen. Wählst du ein Alternativgerät wie Plancha, Teppan, Küchenmaschine,
          Brotschneidemaschine oder Moulinette, ersetzt es die Geräte, die es ablöst – und das Rezept passt Ablauf und
          Schritte automatisch an.
        </p>
      </header>

      {hygieneRules.length > 0 ? (
        <section className="card hygiene-rules" aria-labelledby="hygiene-rules-heading">
          <h2 id="hygiene-rules-heading">Küchenhygiene: Regeln &amp; Best Practices</h2>
          <ul>
            {hygieneRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {variantsAvailable ? (
        <div className="info-box">
          <strong>Geräteabhängige Schritte:</strong> Mit{' '}
          {adaptiveItems.map((item, index) => (
            <span key={item.id}>
              {index > 0 ? ', ' : ''}
              <EquipmentRef id={item.id} name={item.name} />
            </span>
          ))}{' '}
          werden Ablauf und Kochschritte angepasst.{' '}
          {catalog.some((item) => adaptiveIds.has(item.id) && selected.includes(item.id))
            ? 'Eine passende Anpassung ist aktiv.'
            : 'Wähle ein passendes Gerät, um die Anpassung zu nutzen.'}
        </div>
      ) : null}

      <div className="equipment-categories">
        {categories.map((category) => (
          <section className="card equipment-category" key={category.name}>
            <h2>{category.name}</h2>
            <ul className="equipment-list">
              {category.items.map((item) => {
                const mandatory = mandatoryIds.includes(item.id);
                const supersededBy = replacements.get(item.id);
                const checked = selected.includes(item.id);
                const enhances = adaptiveIds.has(item.id);
                const replaces = (item.replacesIds ?? []).filter(
                  (replacedId) => replacedId !== item.id && relevantIds.has(replacedId),
                );
                return (
                  <li key={item.id}>
                    <div className="equipment-row-main">
                      <label className={`equipment-row${mandatory && !supersededBy ? ' equipment-row-mandatory' : ''}`}>
                        <input
                          type="checkbox"
                          className="checkbox-input"
                          checked={checked}
                          disabled={Boolean(mandatory) || Boolean(supersededBy)}
                          onChange={() => toggleEquipment(item.id)}
                        />
                        <span className="checkbox-box" aria-hidden="true">
                          <CheckIcon width={15} height={15} />
                        </span>
                        {item.image ? (
                          <img className="catalog-thumb" src={assetUrl(item.image)} alt="" loading="lazy" />
                        ) : null}
                        <span className="equipment-name">{item.name}</span>
                        {mandatory && !supersededBy ? <span className="pill pill-mandatory">Pflicht</span> : null}
                        {supersededBy ? (
                          <span className="pill pill-soft">
                            ersetzt durch
                            <EquipmentRef id={supersededBy} name={equipmentName(catalog, supersededBy)} />
                          </span>
                        ) : null}
                        {replaces.length > 0 ? (
                          <span className="pill pill-soft">
                            ersetzt
                            {replaces.slice(0, 3).map((replacedId, index) => (
                              <span className="ref-inline" key={replacedId}>
                                {index > 0 ? ',' : null}
                                <EquipmentRef id={replacedId} name={equipmentName(catalog, replacedId)} />
                              </span>
                            ))}
                            {replaces.length > 3 ? ' u. a.' : null}
                          </span>
                        ) : null}
                        {!mandatory && enhances ? <span className="pill pill-soft">passt Schritte an</span> : null}
                        {checked && item.variations?.length ? (
                          <span className="pill pill-soft">
                            {equipmentVariationSummary(item, variationState[item.id])}
                          </span>
                        ) : null}
                      </label>
                      <Link
                        to={catalogInfoPath('equipment', item.id)}
                        className="info-link-button"
                        aria-label={`Infoseite zu ${item.name} öffnen`}
                        title="Infoseite öffnen"
                      >
                        <InfoIcon width={16} height={16} />
                        <span>Info</span>
                      </Link>
                    </div>
                    {checked && !supersededBy && item.variations?.length ? (
                      <div className="equipment-variations">
                        {item.variations.map((axis) => {
                          const selection = resolveVariationSelection(item, variationState[item.id]);
                          const value = selection[axis.id] ?? axis.options[0] ?? '';
                          const note = value ? variationOptionNote(axis, value) : undefined;
                          return (
                            <label className="equipment-variation-field" key={axis.id}>
                              <span>{axis.label}</span>
                              <select
                                className="select select-small"
                                value={value}
                                onChange={(event) =>
                                  setEquipmentVariation(item.id, axis.id, event.target.value)
                                }
                              >
                                {axis.options.map((option) => (
                                  <option key={option} value={option}>
                                    {option}
                                  </option>
                                ))}
                              </select>
                              {note ? <span className="fine-print">{note}</span> : null}
                            </label>
                          );
                        })}
                      </div>
                    ) : null}
                    {item.hygiene ? (
                      <details className="equipment-hygiene">
                        <summary>Hygiene &amp; Reinigung</summary>
                        <p>{item.hygiene}</p>
                      </details>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <div className="page-actions">
        <Link to={`/rezept/${recipe.id}/zeit`} className="button button-ghost">
          Zurück zum Zeitplan
        </Link>
        <Link to={`/rezept/${recipe.id}/vorbereitung`} className="button button-primary">
          Weiter zur Vorbereitung
          <ChevronRightIcon width={18} height={18} />
        </Link>
      </div>
    </div>
  );
}
