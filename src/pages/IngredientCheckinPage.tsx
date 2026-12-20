import { Link, useParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { CompilerNotice } from '../components/CompilerNotice';
import { DietBadges } from '../components/DietBadges';
import { AllergenTags } from '../components/AllergenSummary';
import { SubRecipePanel } from '../components/SubRecipePanel';
import { RefIcon, useCatalogRefs } from '../components/CatalogRef';
import { CheckIcon, ChevronRightIcon, InfoIcon } from '../components/Icons';
import { catalogInfoPath, resolveIngredientCatalogEntry } from '../lib/catalogInfo';
import { ingredientMatchesDiet } from '../lib/dietary';
import { assetUrl, formatMinutes, ingredientAmountLabel } from '../lib/recipes';
import { useDietaryFilters } from '../lib/useDietaryFilters';
import { useEditorDatabase } from '../lib/useEditorDatabase';
import type { Ingredient, IngredientCheck } from '../lib/types';
import { useFlowRecipe } from '../lib/useFlowRecipe';

export function IngredientCheckinPage() {
  const { id } = useParams();
  const { database } = useEditorDatabase();
  const refs = useCatalogRefs();
  const { activeFlags, hasActiveFilters } = useDietaryFilters();
  const {
    recipe,
    state,
    loaded,
    update,
    ready,
    missingSlots,
    subRecipeRefs,
    toggleSubRecipe,
  } = useFlowRecipe(id);

  if (!loaded) {
    return (
      <div className="page">
        <p className="status-note">Zutaten werden geladen ...</p>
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

  const portions = state.portions ?? recipe.servings;
  const checks = state.ingredients ?? {};
  const isChecked = (entry: IngredientCheck | undefined) => Boolean(entry?.checked || entry?.alternative);
  const visibleIngredients = recipe.ingredients.filter((ingredient) => ingredientMatchesDiet(ingredient, activeFlags));
  const hiddenCount = recipe.ingredients.length - visibleIngredients.length;
  const visibleSubRecipeRefs = subRecipeRefs.filter((reference) =>
    visibleIngredients.some((ingredient) => ingredient.id === reference.ingredient.id),
  );
  const checkedCount = visibleIngredients.filter((ingredient) => isChecked(checks[ingredient.id])).length;
  const missingMandatory = visibleIngredients.filter(
    (ingredient) => ingredient.mandatory && !isChecked(checks[ingredient.id]),
  ).length;
  const optionalCount = visibleIngredients.filter((ingredient) => !ingredient.mandatory).length;

  const toggleIngredient = (ingredient: Ingredient) => {
    update((current) => {
      const currentChecks = current.ingredients ?? {};
      const existing = currentChecks[ingredient.id];
      const wasChecked = Boolean(existing?.checked || existing?.alternative);
      return {
        ...current,
        ingredients: {
          ...currentChecks,
          [ingredient.id]: wasChecked ? { checked: false } : { checked: true },
        },
      };
    });
  };

  const chooseAlternative = (ingredient: Ingredient, alternative: string) => {
    update((current) => {
      const currentChecks = current.ingredients ?? {};
      const existing = currentChecks[ingredient.id];
      if (existing?.alternative === alternative) {
        return {
          ...current,
          ingredients: { ...currentChecks, [ingredient.id]: { checked: false } },
        };
      }
      return {
        ...current,
        ingredients: { ...currentChecks, [ingredient.id]: { checked: true, alternative } },
      };
    });
  };

  return (
    <div className="page page-checkin">
      <BackLink to={`/rezept/${recipe.id}`}>Zurück zum Rezept</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Einkauf & Vorrat</span>
        <h1>Zutaten prüfen</h1>
        <p>
          {recipe.title} für {portions} {portions === 1 ? 'Portion' : 'Portionen'}. Hake ab, was du zu Hause hast –
          Alternativen sind direkt auswählbar.
        </p>
      </header>

      {hasActiveFilters && hiddenCount > 0 ? (
        <div className="info-box">
          <strong>Ernährungsfilter:</strong> {hiddenCount}{' '}
          {hiddenCount === 1 ? 'Zutat ist' : 'Zutaten sind'} ausgeblendet, weil sie die aktiven Kriterien nicht
          bestätigt erfüllen.
        </div>
      ) : null}

      <section className="checkin-summary" aria-label="Fortschritt Zutatencheck">
        <div className="checkin-progress">
          <div className="checkin-progress-head">
            <strong>
              {checkedCount} von {visibleIngredients.length} vorhanden
            </strong>
            <span>{missingMandatory === 0 ? 'Alle Pflichtzutaten dabei' : `${missingMandatory} Pflichtzutaten fehlen`}</span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${(checkedCount / Math.max(visibleIngredients.length, 1)) * 100}%` }}
            />
          </div>
        </div>
        <div className="summary-chips">
          <span className="pill">Pflicht</span>
          <span className="pill pill-soft">{optionalCount} optional</span>
        </div>
      </section>

      <SubRecipePanel
        references={visibleSubRecipeRefs}
        servings={recipe.servings}
        portions={portions}
        onToggle={toggleSubRecipe}
      />

      <ul className="ingredient-list">
        {visibleIngredients.map((ingredient) => {
          const entry = checks[ingredient.id];
          const checked = isChecked(entry);
          const activeAlternative = entry?.alternative;
          const displayName = activeAlternative ?? ingredient.name;
          const catalogEntry = database ? resolveIngredientCatalogEntry(ingredient, database) : undefined;
          return (
            <li key={ingredient.id} className={`ingredient-item${checked ? ' ingredient-item-checked' : ''}`}>
              <div className="ingredient-row-main">
                <label className="ingredient-main">
                <input
                  type="checkbox"
                  className="checkbox-input"
                  checked={checked}
                  onChange={() => toggleIngredient(ingredient)}
                />
                <span className="checkbox-box" aria-hidden="true">
                  <CheckIcon width={15} height={15} />
                </span>
                {catalogEntry?.image ? (
                  <img className="catalog-thumb" src={assetUrl(catalogEntry.image)} alt="" loading="lazy" />
                ) : null}
                <span className="ingredient-copy">
                  <span className="ingredient-name-line">
                    <span className="ingredient-name">{displayName}</span>
                    {activeAlternative ? <span className="pill pill-soft">Alternative</span> : null}
                    {ingredient.subRecipeId ? <span className="pill pill-soft">Basisrezept</span> : null}
                    {ingredient.prepRequirement?.label?.trim() ? (
                      <span className="pill pill-soft" title={ingredient.prepRequirement.description}>
                        {ingredient.prepRequirement.label}
                        {ingredient.prepRequirement.durationMinutes
                          ? ` · ${formatMinutes(ingredient.prepRequirement.durationMinutes)}`
                          : ''}
                      </span>
                    ) : null}
                    <span className={`pill ${ingredient.mandatory ? 'pill-mandatory' : 'pill-optional'}`}>
                      {ingredient.mandatory ? 'Pflicht' : 'Optional'}
                    </span>
                    <DietBadges flags={ingredient} showUnknown />
                    <AllergenTags allergenIds={ingredient.allergenIds} />
                  </span>
                  <span className="ingredient-meta">
                    <span className="ingredient-amount">{ingredientAmountLabel(ingredient, recipe.servings, portions)}</span>
                    {ingredient.note ? <span>{ingredient.note}</span> : null}
                  </span>
                </span>
                </label>
                {catalogEntry ? (
                  <Link
                    to={catalogInfoPath('ingredient', catalogEntry.id)}
                    className="info-link-button"
                    aria-label={`Infoseite zu ${catalogEntry.name} öffnen`}
                    title="Infoseite öffnen"
                  >
                    <InfoIcon width={16} height={16} />
                    <span>Info</span>
                  </Link>
                ) : null}
              </div>

              {ingredient.alternatives && ingredient.alternatives.length > 0 ? (
                <div className="alternative-row">
                  <span className="alternative-label">Alternative:</span>
                  {ingredient.alternatives.map((alternative) => {
                    const alternativeImage = refs.ingredientImage(alternative);
                    return (
                      <button
                        type="button"
                        key={alternative}
                        className={`chip-button${alternativeImage ? ' chip-button-ref' : ''}${
                          activeAlternative === alternative ? ' chip-button-active' : ''
                        }`}
                        aria-pressed={activeAlternative === alternative}
                        onClick={() => chooseAlternative(ingredient, alternative)}
                      >
                        <RefIcon image={alternativeImage} label={alternative} />
                        {alternative}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      <div className="page-actions">
        <Link to={`/rezept/${recipe.id}`} className="button button-ghost">
          Zurück
        </Link>
        <Link to={`/rezept/${recipe.id}/zeit`} className="button button-primary">
          Weiter zum Zeitplan
          <ChevronRightIcon width={18} height={18} />
        </Link>
      </div>
    </div>
  );
}
