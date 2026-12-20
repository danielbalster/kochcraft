import { Link, useParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { CompilerNotice } from '../components/CompilerNotice';
import { EquipmentTag, IngredientTag } from '../components/CatalogRef';
import { StepTestChecklist } from '../components/StepTestChecklist';
import { CheckIcon, ChevronRightIcon } from '../components/Icons';
import { primeAudio } from '../lib/audio';
import { requestNotificationPermission } from '../lib/notifications';
import { preparationChecklist } from '../lib/prepRequirements';
import {
  equipmentName,
  formatMinutes,
  getIngredient,
  getSelectedEquipment,
  resolveRecipeSteps,
} from '../lib/recipes';
import { useEquipment } from '../lib/useRecipes';
import { useFlowRecipe } from '../lib/useFlowRecipe';

export function PreparationPage() {
  const { id } = useParams();
  const catalog = useEquipment();
  const { recipe, state, loaded, update, ready, missingSlots } = useFlowRecipe(id);

  if (!loaded || !catalog) {
    return (
      <div className="page">
        <p className="status-note">Vorbereitung wird geladen ...</p>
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

  const done = state.preparationDone ?? {};
  const selectedEquipment = getSelectedEquipment(recipe, state.equipment, catalog ?? []);
  const checklist = preparationChecklist(recipe, catalog ?? [], selectedEquipment);
  const resolvedSteps = resolveRecipeSteps(recipe, selectedEquipment, catalog ?? []);
  const doneCount = checklist.filter((task) => done[task.id]).length;
  const portions = state.portions ?? recipe.servings;

  const toggleTask = (taskId: string) => {
    update((current) => {
      const currentDone = current.preparationDone ?? {};
      return {
        ...current,
        preparationDone: { ...currentDone, [taskId]: !currentDone[taskId] },
      };
    });
  };

  const prepareCooking = () => {
    primeAudio();
    void requestNotificationPermission();
  };

  return (
    <div className="page page-preparation">
      <BackLink to={`/rezept/${recipe.id}`}>Zurück zum Rezept</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Entspannt vorbereiten</span>
        <h1>Vorbereitung</h1>
        <p>
          Diese Aufgaben sind nicht zeitkritisch und lassen sich in Ruhe vorziehen – zum Beispiel am Vortag oder
          bevor der eigentliche Kochmodus startet.
        </p>
      </header>

      <section className="checkin-summary" aria-label="Fortschritt Vorbereitung">
        <div className="checkin-progress">
          <div className="checkin-progress-head">
            <strong>
              {doneCount} von {checklist.length} Aufgaben erledigt
            </strong>
            <span>
              {portions} {portions === 1 ? 'Portion' : 'Portionen'}
            </span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${(doneCount / Math.max(checklist.length, 1)) * 100}%` }}
            />
          </div>
        </div>
      </section>

      <ol className="prep-list">
        {checklist.map((task, index) => {
          const checked = Boolean(done[task.id]);
          const ingredients = (task.ingredientIds ?? [])
            .map((ingredientId) => getIngredient(recipe, ingredientId))
            .filter((ingredient): ingredient is NonNullable<typeof ingredient> => Boolean(ingredient));
          const equipment = (task.equipmentIds ?? []).map((equipmentId) => ({
            id: equipmentId,
            name: equipmentName(catalog ?? [], equipmentId),
          }));
          const targetStep = task.beforeStepId
            ? resolvedSteps.find((step) => step.id === task.beforeStepId)
            : undefined;
          return (
            <li key={task.id} className={`card prep-card${checked ? ' prep-card-done' : ''}`}>
              <label className="prep-check">
                <input
                  type="checkbox"
                  className="checkbox-input"
                  checked={checked}
                  onChange={() => toggleTask(task.id)}
                />
                <span className="checkbox-box" aria-hidden="true">
                  <CheckIcon width={15} height={15} />
                </span>
                <span className="prep-number">{index + 1}</span>
              </label>
              <div className="prep-copy">
                <div className="prep-title-row">
                  <h2>{task.title}</h2>
                  {task.durationMinutes ? <span className="pill pill-soft">{formatMinutes(task.durationMinutes)}</span> : null}
                </div>
                {task.description ? <p>{task.description}</p> : null}
                {targetStep ? <p className="fine-print">Bereit vor Schritt „{targetStep.title}“</p> : null}
                <StepTestChecklist tests={task.tests} />
                {ingredients.length > 0 || equipment.length > 0 ? (
                  <div className="prep-tags">
                    {ingredients.map((ingredient) => (
                      <IngredientTag key={ingredient.id} ingredient={ingredient} />
                    ))}
                    {equipment.map((item) => (
                      <EquipmentTag
                        key={item.id}
                        id={item.id}
                        name={item.name}
                        className="tag tag-outline"
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="page-actions">
        <Link to={`/rezept/${recipe.id}/geraete`} className="button button-ghost">
          Zurück zu den Geräten
        </Link>
        <Link to={`/rezept/${recipe.id}/kochen`} className="button button-primary" onClick={prepareCooking}>
          Weiter zum Kochmodus
          <ChevronRightIcon width={18} height={18} />
        </Link>
      </div>
    </div>
  );
}
