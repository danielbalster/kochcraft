import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { CompilerNotice } from '../components/CompilerNotice';
import { RefIcon, useCatalogRefs } from '../components/CatalogRef';
import { AssistantPlanTimeline } from '../components/AssistantPlanTimeline';
import { ChevronRightIcon, ClockIcon, MinusIcon, PlusIcon, TimerIcon, UsersIcon } from '../components/Icons';
import { FlowGraph } from '../components/FlowGraph';
import {
  MAX_ASSISTANTS,
  MIN_ASSISTANTS,
  MIN_TIMELINE_ASSISTANTS,
  buildAssistantPlan,
  clampTimelineAssistantCount,
  planDurationMinutes,
} from '../lib/assistants';
import {
  effectiveLeadTimeMinutes,
  flowPhasesWithLead,
  leadTimeTasks,
} from '../lib/prepRequirements';
import {
  formatMinutes,
  getIngredient,
  getSelectedEquipment,
  resolveRecipePhases,
  resolveRecipeSteps,
  resolveRecipeTotalMinutes,
} from '../lib/recipes';
import type { AssistantScenario } from '../lib/types';
import { useEquipmentCatalog } from '../lib/useRecipes';
import { useFlowRecipe } from '../lib/useFlowRecipe';
import { useProcessings } from '../lib/useProcessings';

export function TimePlanPage() {
  const { id } = useParams();
  const catalogData = useEquipmentCatalog();
  const processings = useProcessings();
  const refs = useCatalogRefs();
  const { recipe, state, loaded, ready, missingSlots, update } = useFlowRecipe(id);
  const timelineCount = clampTimelineAssistantCount(
    state.assistantCount ?? MIN_TIMELINE_ASSISTANTS,
  );
  const portions = recipe ? state.portions ?? recipe.servings : 1;
  const scenario = useMemo<AssistantScenario | null>(() => {
    if (!recipe) return null;
    return {
      recipeId: recipe.id,
      portions,
      equipmentIds: getSelectedEquipment(recipe, state.equipment, catalogData?.equipment ?? []),
      compilerSelection: state.compilerSelection ?? {},
      includedSubRecipes: state.includedSubRecipes ?? [],
      ingredientChecks: state.ingredients ?? {},
      assistantCount: Math.max(MIN_ASSISTANTS, timelineCount),
    };
  }, [
    recipe,
    portions,
    state.equipment,
    state.compilerSelection,
    state.includedSubRecipes,
    state.ingredients,
    timelineCount,
    catalogData,
  ]);
  const plan = useMemo(() => {
    if (!recipe || !catalogData || !scenario || timelineCount === 0) return null;
    return buildAssistantPlan({
      recipe,
      catalog: catalogData.equipment,
      processings,
      scenario,
      taskAssignments: state.assistantAssignments,
    });
  }, [recipe, catalogData, processings, scenario, state.assistantAssignments, timelineCount]);

  if (!loaded || !catalogData) {
    return (
      <div className="page">
        <p className="status-note">Zeitplan wird geladen ...</p>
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
  const selectedEquipment = getSelectedEquipment(recipe, state.equipment, catalog);
  const leadTimeMinutes = effectiveLeadTimeMinutes(recipe, catalog, selectedEquipment);
  const totalMinutes = resolveRecipeTotalMinutes(recipe, selectedEquipment);
  const startBefore = leadTimeMinutes + totalMinutes;
  const leadTasks = leadTimeTasks(recipe, catalog, selectedEquipment);
  const flow = flowPhasesWithLead(recipe, leadTasks, leadTimeMinutes, selectedEquipment, catalog);
  const phases = resolveRecipePhases(recipe, selectedEquipment);
  const resolvedSteps = resolveRecipeSteps(recipe, selectedEquipment, catalog);
  const phaseNames = new Map(phases.map((phase) => [phase.id, phase.name]));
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
  const hasAssignments = Object.keys(state.assistantAssignments ?? {}).length > 0;

  const changeCount = (delta: number) => {
    const nextCount = clampTimelineAssistantCount(timelineCount + delta);
    update((current) => {
      const assignments = current.assistantAssignments ?? {};
      const validRoleIds = new Set([
        'chef',
        ...Array.from({ length: nextCount }, (_, index) => `assist-${index + 1}`),
      ]);
      const filtered = Object.fromEntries(
        Object.entries(assignments).filter(([, roleId]) => validRoleIds.has(roleId)),
      );
      return {
        ...current,
        assistantCount: nextCount,
        assistantAssignments: Object.keys(filtered).length > 0 ? filtered : undefined,
      };
    });
  };

  const assignTask = (taskId: string, roleId: string) => {
    update((current) => ({
      ...current,
      assistantAssignments: {
        ...(current.assistantAssignments ?? {}),
        [taskId]: roleId,
      },
    }));
  };

  const resetAssignments = () => {
    update((current) => ({ ...current, assistantAssignments: undefined }));
  };

  return (
    <div className="page page-timeplan">
      <BackLink to={`/rezept/${recipe.id}`}>Zurück zum Rezept</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Zeitmanagement</span>
        <h1>Zeitplan</h1>
        <p>Der kompakte Ablauf für {recipe.title}: Gesamtzeit, Vorlauf und Puffer auf einen Blick.</p>
      </header>

      <section className="stat-grid" aria-label="Zeitübersicht">
        <article className="stat-card stat-card-accent">
          <span className="stat-label">Gesamtzeit</span>
          <strong>{formatMinutes(totalMinutes)}</strong>
          <span className="stat-hint">aktive Kochzeit</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">
            <ClockIcon width={16} height={16} /> Vorlauf
          </span>
          <strong>{formatMinutes(leadTimeMinutes)}</strong>
          <span className="stat-hint">{leadTimeMinutes > 0 ? 'vorher beginnen' : 'nicht nötig'}</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">Puffer</span>
          <strong>{formatMinutes(recipe.bufferMinutes)}</strong>
          <span className="stat-hint">für entspanntes Timing</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">
            <TimerIcon width={16} height={16} /> Start vor dem Servieren
          </span>
          <strong>{formatMinutes(startBefore)}</strong>
          <span className="stat-hint">inklusive Vorlauf</span>
        </article>
      </section>

      {leadTimeMinutes > 0 || leadTasks.length > 0 ? (
        <div className="info-box">
          <strong>{leadTimeMinutes > 0 ? 'Vorlauf:' : 'Rechtzeitig vorbereiten:'}</strong>{' '}
          {leadTasks.length > 0
            ? leadTasks.map((task, index) => (
                <span key={task.id}>
                  {index > 0 ? ', ' : ''}
                  {leadTaskImages(task).map((image, imageIndex) => (
                    <RefIcon key={imageIndex} image={image} />
                  ))}
                  {leadTaskLabel(task)}
                </span>
              ))
            : 'Vor dem Kochen vorbereiten und einplanen.'}
        </div>
      ) : null}

      <section className="card plan-assistants-card" aria-labelledby="plan-assistants-heading">
        <div className="assistant-setup-row">
          <div>
            <h2 id="plan-assistants-heading">
              <UsersIcon width={20} height={20} /> Mit Assistenten parallelisieren
            </h2>
            <p className="fine-print">
              Füge Assistenten hinzu, um Aufgaben auf eigene Spuren zu verteilen. Gruppen mit Unterschritten werden
              nur als Ganzes verschoben und zugewiesen.
            </p>
          </div>
          <div className="stepper">
            <button
              type="button"
              className="stepper-button"
              onClick={() => changeCount(-1)}
              aria-label="Weniger Assistenten"
              disabled={timelineCount <= MIN_TIMELINE_ASSISTANTS}
            >
              <MinusIcon width={18} height={18} />
            </button>
            <span className="stepper-value" aria-live="polite">
              {timelineCount}
            </span>
            <button
              type="button"
              className="stepper-button"
              onClick={() => changeCount(1)}
              aria-label="Mehr Assistenten"
              disabled={timelineCount >= MAX_ASSISTANTS}
            >
              <PlusIcon width={18} height={18} />
            </button>
          </div>
        </div>
        {plan ? (
          <div className="tag-row">
            <span className="pill pill-mandatory">{plan.roles[0]?.name ?? 'Chef'} (Du)</span>
            {plan.roles.slice(1).map((role) => (
              <span className="pill pill-soft" key={role.id}>
                {role.name}
              </span>
            ))}
            <span className="pill pill-soft">{plan.tasks.length} Aufgaben</span>
            <span className="pill pill-soft">{plan.handoffs.length} Übergaben</span>
            <span className="pill pill-soft">fertig in {formatMinutes(planDurationMinutes(plan))}</span>
          </div>
        ) : (
          <p className="fine-print">
            Ohne Assistenten zeigt der Zeitplan die Hauptphasen. Mit Assistenten erscheinen einzelne Aufgaben und
            Gruppen mit Unterschritten samt Arbeits- und Wartezeiten.
          </p>
        )}
        <div className="button-row">
          {hasAssignments ? (
            <button type="button" className="button button-small button-ghost" onClick={resetAssignments}>
              Automatisch verteilen
            </button>
          ) : null}
          <Link to={`/rezept/${recipe.id}/assistenz`} className="button button-small button-ghost">
            Assistenz-Rollen &amp; QR-Codes
          </Link>
        </div>
      </section>

      <section className="card flow-card" aria-labelledby="flow-graph-heading">
        <div className="section-head">
          <h2 id="flow-graph-heading">
            {timelineCount === 0 ? 'Ablauf' : 'Ablauf mit Assistenten'}
          </h2>
          <span className="section-count">
            {plan ? formatMinutes(planDurationMinutes(plan)) : formatMinutes(flow.totalMinutes)}
          </span>
        </div>
        {timelineCount === 0 || !plan ? (
          <>
            <p className="fine-print">
              Hauptphasen auf einer Zeitachse. Füge oben Assistenten hinzu, um Aufgaben und Gruppen mit Unterschritten
              auf Assistenten zu verteilen.
            </p>
            <FlowGraph phases={flow.phases} totalMinutes={flow.totalMinutes} />
          </>
        ) : (
          <>
            <p className="fine-print">
              Spuren für Chef und Assistenten mit Aufgaben, Gruppen mit Unterschritten, Start- und Lieferzeiten sowie
              markierten Arbeits- und Wartezeiten.
            </p>
            <AssistantPlanTimeline plan={plan} phaseNames={phaseNames} onAssign={assignTask} />
          </>
        )}
      </section>

      <div className="page-actions">
        <Link to={`/rezept/${recipe.id}/zutaten`} className="button button-ghost">
          Zurück zu den Zutaten
        </Link>
        <Link to={`/rezept/${recipe.id}/geraete`} className="button button-primary">
          Weiter zu den Geräten
          <ChevronRightIcon width={18} height={18} />
        </Link>
      </div>
    </div>
  );
}
