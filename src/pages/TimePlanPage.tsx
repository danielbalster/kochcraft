import { Link, useParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { CompilerNotice } from '../components/CompilerNotice';
import { ChevronRightIcon, ClockIcon, TimerIcon } from '../components/Icons';
import { FlowGraph } from '../components/FlowGraph';
import {
  effectiveLeadTimeMinutes,
  flowPhasesWithLead,
  leadTimeTasks,
} from '../lib/prepRequirements';
import { formatMinutes, getSelectedEquipment } from '../lib/recipes';
import { useEquipmentCatalog } from '../lib/useRecipes';
import { useFlowRecipe } from '../lib/useFlowRecipe';

export function TimePlanPage() {
  const { id } = useParams();
  const catalogData = useEquipmentCatalog();
  const { recipe, state, loaded, ready, missingSlots } = useFlowRecipe(id);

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
  const selectedEquipment = getSelectedEquipment(recipe, state.equipment);
  const leadTimeMinutes = effectiveLeadTimeMinutes(recipe, catalog, selectedEquipment);
  const startBefore = leadTimeMinutes + recipe.totalMinutes;
  const leadTasks = leadTimeTasks(recipe, catalog, selectedEquipment);
  const flow = flowPhasesWithLead(recipe, leadTasks, leadTimeMinutes);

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
          <strong>{formatMinutes(recipe.totalMinutes)}</strong>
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

      {leadTimeMinutes > 0 ? (
        <div className="info-box">
          <strong>Vorlauf:</strong>{' '}
          {leadTasks.length > 0
            ? leadTasks.map((task) => `${task.title} (${formatMinutes(task.durationMinutes ?? 0)})`).join(', ')
            : 'Vor dem Kochen vorbereiten und einplanen.'}
        </div>
      ) : null}

      <section className="card flow-card" aria-labelledby="flow-graph-heading">
        <div className="section-head">
          <h2 id="flow-graph-heading">Ablauf</h2>
          <span className="section-count">{formatMinutes(flow.totalMinutes)}</span>
        </div>
        <FlowGraph phases={flow.phases} totalMinutes={flow.totalMinutes} />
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
