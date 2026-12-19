import { Link, useParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { CompilerNotice } from '../components/CompilerNotice';
import { CheckIcon, ChevronRightIcon, InfoIcon } from '../components/Icons';
import { catalogInfoPath } from '../lib/catalogInfo';
import {
  equipmentName,
  getMandatoryEquipmentIds,
  getSelectedEquipment,
  recipeEquipmentIds,
  recipeHasVariants,
  variantEquipmentIds,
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
  const selected = getSelectedEquipment(recipe, state.equipment);
  const relevantIds = new Set(recipeEquipmentIds(recipe));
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
    if (mandatoryIds.includes(equipmentId)) return;
    update((current) => {
      const currentSelection = getSelectedEquipment(recipe, current.equipment);
      const nextSelection = currentSelection.includes(equipmentId)
        ? currentSelection.filter((value) => value !== equipmentId)
        : [...currentSelection, equipmentId];
      return { ...current, equipment: nextSelection };
    });
  };

  const variantIds = variantEquipmentIds(recipe);
  const variantsAvailable = recipeHasVariants(recipe);

  return (
    <div className="page page-equipment">
      <BackLink to={`/rezept/${recipe.id}`}>Zurück zum Rezept</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Küchenausstattung</span>
        <h1>Geräte auswählen</h1>
        <p>
          Für {recipe.title} werden nur die passenden Geräte angezeigt. Pflichtgeräte sind bereits angehakt, optionale
          Geräte kannst du ergänzen – manche Rezepte passen ihre Schritte dann automatisch an.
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
          {variantIds.map((variantId) => equipmentName(catalog, variantId)).join(' oder ')} werden die Kochschritte
          angepasst.{' '}
          {variantIds.some((variantId) => selected.includes(variantId))
            ? 'Eine passende Variante ist aktiv.'
            : 'Wähle ein passendes Gerät, um die Variante zu nutzen.'}
        </div>
      ) : null}

      <div className="equipment-categories">
        {categories.map((category) => (
          <section className="card equipment-category" key={category.name}>
            <h2>{category.name}</h2>
            <ul className="equipment-list">
              {category.items.map((item) => {
                const mandatory = mandatoryIds.includes(item.id);
                const checked = selected.includes(item.id);
                const enhances = variantIds.includes(item.id);
                return (
                  <li key={item.id}>
                    <div className="equipment-row-main">
                      <label className={`equipment-row${mandatory ? ' equipment-row-mandatory' : ''}`}>
                        <input
                          type="checkbox"
                          className="checkbox-input"
                          checked={checked}
                          disabled={mandatory}
                          onChange={() => toggleEquipment(item.id)}
                        />
                        <span className="checkbox-box" aria-hidden="true">
                          <CheckIcon width={15} height={15} />
                        </span>
                        <span className="equipment-name">{item.name}</span>
                        {mandatory ? <span className="pill pill-mandatory">Pflicht</span> : null}
                        {!mandatory && enhances ? <span className="pill pill-soft">passt Schritte an</span> : null}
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
