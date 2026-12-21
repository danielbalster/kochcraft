import { Link, useParams } from 'react-router-dom';
import { AddToMenuPanel } from '../components/AddToMenuPanel';
import { RecipeAllergens } from '../components/AllergenSummary';
import { BackLink } from '../components/AppShell';
import { IngredientRef, RefIcon, useCatalogRefs } from '../components/CatalogRef';
import { CompilerPanel } from '../components/CompilerPanel';
import { DietBadges } from '../components/DietBadges';
import { FavoriteButton } from '../components/FavoriteButton';
import { RecipeCard } from '../components/RecipeCard';
import { SubRecipePanel } from '../components/SubRecipePanel';
import { ChefIcon, ChevronRightIcon, ClockIcon, MinusIcon, PlusIcon, TimerIcon, UsersIcon } from '../components/Icons';
import {
  assetUrl,
  formatMinutes,
  getIngredient,
  getMandatoryEquipmentIds,
  getSelectedEquipment,
  recipeSeasonsLabel,
  resolveRecipeSteps,
  resolveRecipeTotalMinutes,
} from '../lib/recipes';
import { primeAudio } from '../lib/audio';
import { recipeDietFlags, recipeMatchesDiet } from '../lib/dietary';
import { effectiveLeadTimeMinutes, leadTimeTasks } from '../lib/prepRequirements';
import { resolveRelatedRecipes } from '../lib/relations';
import { useDietaryFilters } from '../lib/useDietaryFilters';
import { requestNotificationPermission } from '../lib/notifications';
import { useEquipmentCatalog, useRecipes } from '../lib/useRecipes';
import { useFlowRecipe } from '../lib/useFlowRecipe';
import { useUserContentStatus, userContentStatusLabel } from '../lib/useUserContent';

export function RecipePage() {
  const { id } = useParams();
  const catalogData = useEquipmentCatalog();
  const refs = useCatalogRefs();
  const { recipes: allRecipes } = useRecipes();
  const recipeUserStatus = useUserContentStatus('recipes', id);
  const recipeUserMarker = userContentStatusLabel(recipeUserStatus);
  const { activeFlags, hasActiveFilters, clearFlags } = useDietaryFilters();
  const {
    recipe,
    source,
    state,
    loaded,
    update,
    selection,
    ready,
    missingSlots,
    isCompiler,
    updateSelection,
    subRecipeRefs,
    toggleSubRecipe,
  } = useFlowRecipe(id);
  const portions = recipe ? state.portions ?? recipe.servings : 1;

  if (!loaded || !catalogData) {
    return (
      <div className="page">
        <p className="status-note">Rezept wird geladen ...</p>
      </div>
    );
  }

  if (!recipe || !source) {
    return (
      <div className="page">
        <BackLink to="/">Zur Startseite</BackLink>
        <h1>Rezept nicht gefunden</h1>
        <p>Dieses Rezept ist nicht in der Sammlung vorhanden.</p>
      </div>
    );
  }

  const mandatoryEquipment = getMandatoryEquipmentIds(recipe);
  const equipmentCount = mandatoryEquipment.length;
  const catalog = catalogData.equipment;
  const selectedEquipment = getSelectedEquipment(recipe, state.equipment, catalog);
  const leadTimeMinutes = effectiveLeadTimeMinutes(recipe, catalog, selectedEquipment);
  const hasLeadTime = leadTimeMinutes > 0;
  const leadTasks = leadTimeTasks(recipe, catalog, selectedEquipment);
  const resolvedSteps = resolveRecipeSteps(recipe, selectedEquipment, catalog);
  const totalMinutes = resolveRecipeTotalMinutes(recipe, selectedEquipment);
  const stepTitles = new Map(resolvedSteps.map((step) => [step.id, step.title]));
  const leadTaskLabel = (task: (typeof leadTasks)[number]) => {
    const targetTitle = task.beforeStepId ? stepTitles.get(task.beforeStepId) : undefined;
    const target = targetTitle ? ` vor „${targetTitle}“` : '';
    return `${task.title} (${formatMinutes(task.durationMinutes ?? 0)})${target}`;
  };
  const leadTaskImages = (task: (typeof leadTasks)[number]) =>
    [
      ...(task.equipmentIds ?? []).map((equipmentId) => refs.equipmentImage(equipmentId)),
      ...(task.ingredientIds ?? []).map((ingredientId) => {
        const ingredient = getIngredient(recipe, ingredientId);
        return ingredient ? refs.ingredientImage(ingredient) : undefined;
      }),
    ].filter((image): image is string => Boolean(image));
  const ingredientRequirements = recipe.ingredients.filter(
    (ingredient) => Boolean(ingredient.prepRequirement?.label?.trim()),
  );
  const relatedRecipes = allRecipes ? resolveRelatedRecipes(source, allRecipes) : [];

  const changePortions = (delta: number) => {
    if (!loaded) return;
    update({ portions: Math.max(1, Math.min(12, portions + delta)) });
  };

  const prepareCooking = () => {
    primeAudio();
    void requestNotificationPermission();
  };

  const flowLinks = [
    {
      to: `/rezept/${recipe.id}/zutaten`,
      number: 1,
      title: 'Zutaten prüfen',
      text: 'Mengen auf deine Portionen anpassen und Vorhandenes abhaken.',
      icon: <ChefIcon width={20} height={20} />,
    },
    {
      to: `/rezept/${recipe.id}/zeit`,
      number: 2,
      title: 'Zeitplan ansehen',
      text: 'Ablauf, Vorlauf und Puffer kompakt im Blick.',
      icon: <TimerIcon width={20} height={20} />,
    },
    {
      to: `/rezept/${recipe.id}/geraete`,
      number: 3,
      title: 'Geräte wählen',
      text: 'Pflichtgeräte sind vorausgewählt. Alternativgeräte lösen Basisgeräte ab und passen Ablauf und Schritte an.',
      icon: <ChefIcon width={20} height={20} />,
    },
    {
      to: `/rezept/${recipe.id}/vorbereitung`,
      number: 4,
      title: 'Vorbereitung',
      text: 'Unkritische Aufgaben entspannt vorziehen.',
      icon: <ChefIcon width={20} height={20} />,
    },
    {
      to: `/rezept/${recipe.id}/assistenz`,
      number: 5,
      title: 'Mit Assistenten kochen',
      text: 'Rollen aufteilen und per QR-Code auf die Handys verteilen.',
      icon: <UsersIcon width={20} height={20} />,
    },
    {
      to: `/rezept/${recipe.id}/kochen`,
      number: 6,
      title: 'Kochen starten',
      text: 'Schritt für Schritt mit großem Timer und Hinweisen.',
      icon: <TimerIcon width={20} height={20} />,
      primary: true,
      onClick: prepareCooking,
    },
  ];

  return (
    <div className="page page-recipe">
      <BackLink to="/">Alle Rezepte</BackLink>

      <article className="recipe-detail">
        <div className="recipe-gallery">
          {recipe.images.map((image, index) => (
            <img
              key={image}
              src={assetUrl(image)}
              alt={`${recipe.title} – Bild ${index + 1}`}
              className="recipe-hero-image"
              loading={index === 0 ? 'eager' : 'lazy'}
            />
          ))}
          {recipe.videos?.map((video) => (
            <video key={video} src={assetUrl(video)} controls playsInline className="recipe-video" />
          ))}
        </div>

        <div className="recipe-intro">
          <div className="tag-row">
            {recipeUserMarker ? (
              <span className={`user-content-marker user-content-marker-${recipeUserStatus}`}>
                {recipeUserMarker}
              </span>
            ) : null}
            {recipe.tags.map((tag) => (
              <span className="tag" key={tag}>
                {tag}
              </span>
            ))}
            {isCompiler ? <span className="tag tag-compiler">Food Compiler</span> : null}
          </div>
          <div className="recipe-title-row">
            <h1>{recipe.title}</h1>
            <FavoriteButton recipeId={recipe.id} className="favorite-button-detail" />
          </div>
          <DietBadges flags={recipeDietFlags(recipe)} className="diet-badges-detail" />
          {hasActiveFilters && !recipeMatchesDiet(recipe, activeFlags) ? (
            <div className="info-box">
              <strong>Ernährungsfilter:</strong> Dieses Rezept erfüllt nicht alle aktiven Kriterien.{' '}
              <button type="button" className="button button-small button-ghost" onClick={clearFlags}>
                Filter zurücksetzen
              </button>
            </div>
          ) : null}
          <p className="recipe-description">{recipe.description}</p>
          <RecipeAllergens recipe={recipe} />

          <div className="meta-row meta-row-large">
            <span>
              <ClockIcon width={18} height={18} />
              {formatMinutes(totalMinutes)}
            </span>
            <span>
              <TimerIcon width={18} height={18} />
              {hasLeadTime ? `Vorlauf ${formatMinutes(leadTimeMinutes)}` : 'Kein Vorlauf'}
            </span>
            <span>{recipeSeasonsLabel(recipe)}</span>
          </div>

          {leadTasks.length > 0 ? (
            <div className="info-box">
              <strong>{hasLeadTime ? 'Vorlauf einplanen:' : 'Rechtzeitig vorbereiten:'}</strong>{' '}
              {leadTasks.map((task, index) => (
                <span key={task.id}>
                  {index > 0 ? ', ' : ''}
                  {leadTaskImages(task).map((image, imageIndex) => (
                    <RefIcon key={imageIndex} image={image} />
                  ))}
                  {leadTaskLabel(task)}
                </span>
              ))}
            </div>
          ) : null}

          {ingredientRequirements.length > 0 ? (
            <div className="info-box">
              <strong>Zutaten vorbereiten:</strong>{' '}
              {ingredientRequirements.map((ingredient, index) => {
                const requirement = ingredient.prepRequirement!;
                const duration = requirement.durationMinutes
                  ? ` (${formatMinutes(requirement.durationMinutes)})`
                  : '';
                return (
                  <span key={ingredient.id}>
                    {index > 0 ? ', ' : ''}
                    <IngredientRef ingredient={ingredient} />: {requirement.label}
                    {duration}
                  </span>
                );
              })}
            </div>
          ) : null}

          <section className="portion-box" aria-labelledby="portion-heading">
            <div>
              <h2 id="portion-heading">Portionen</h2>
              <p className="fine-print">Alle Mengen passen sich automatisch an.</p>
            </div>
            <div className="stepper">
              <button
                type="button"
                className="stepper-button"
                onClick={() => changePortions(-1)}
                aria-label="Portion verringern"
                disabled={portions <= 1}
              >
                <MinusIcon width={18} height={18} />
              </button>
              <span className="stepper-value" aria-live="polite">
                {portions}
              </span>
              <button
                type="button"
                className="stepper-button"
                onClick={() => changePortions(1)}
                aria-label="Portion erhöhen"
                disabled={portions >= 12}
              >
                <PlusIcon width={18} height={18} />
              </button>
            </div>
          </section>
        </div>
      </article>

      <AddToMenuPanel
        recipeId={recipe.id}
        portions={portions}
        compilerSelection={state.compilerSelection}
        includedSubRecipes={state.includedSubRecipes}
      />

      {isCompiler && source.compiler ? (
        <CompilerPanel
          recipe={source}
          compiled={recipe}
          selection={selection}
          ready={ready}
          missingSlots={missingSlots}
          onSelectionChange={updateSelection}
        />
      ) : null}

      {ready ? (
        <SubRecipePanel
          references={subRecipeRefs}
          servings={recipe.servings}
          portions={portions}
          onToggle={toggleSubRecipe}
        />
      ) : null}

      {ready ? (
        <section className="section" aria-labelledby="flow-heading">
          <div className="section-head">
            <h2 id="flow-heading">So läuft das Kochen</h2>
            <span className="section-count">
              {recipe.ingredients.length} Zutaten · {equipmentCount} Pflichtgeräte
            </span>
          </div>
          <ol className="flow-steps">
            {flowLinks.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className={`flow-step-card${item.primary ? ' flow-step-card-primary' : ''}`}
                  onClick={item.onClick}
                >
                  <span className="flow-step-number">{item.number}</span>
                  <span className="flow-step-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="flow-step-copy">
                    <strong>{item.title}</strong>
                    <span>{item.text}</span>
                  </span>
                  <ChevronRightIcon width={18} height={18} />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {relatedRecipes.length > 0 ? (
        <section className="section related-recipes" aria-labelledby="related-recipes-heading">
          <div className="section-head">
            <h2 id="related-recipes-heading">Ähnliche Rezepte</h2>
            <span className="section-count">{relatedRecipes.length} Vorschläge</span>
          </div>
          <div className="recipe-grid">
            {relatedRecipes.map((related) => (
              <RecipeCard key={related.id} recipe={related} />
            ))}
          </div>
        </section>
      ) : null}

      <div className="recipe-footnote">
        <UsersIcon width={17} height={17} />
        <span>
          Grundrezept für {recipe.servings} Portionen. Aktuell ausgewählt: {portions}{' '}
          {portions === 1 ? 'Portion' : 'Portionen'}.
        </span>
      </div>
    </div>
  );
}
