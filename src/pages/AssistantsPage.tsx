import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { CompilerNotice } from '../components/CompilerNotice';
import { AssistantPlanTimeline } from '../components/AssistantPlanTimeline';
import { RefIcon, useCatalogRefs } from '../components/CatalogRef';
import { ChefIcon, ClockIcon, MinusIcon, PlusIcon, QrCodeIcon, UsersIcon } from '../components/Icons';
import {
  MAX_ASSISTANTS,
  MIN_ASSISTANTS,
  buildAssistantPlan,
  clampAssistantCount,
  roleTasks,
  roleTotalMinutes,
} from '../lib/assistants';
import {
  buildAssistantLink,
  createAssistantPayload,
  encodeAssistantPayload,
} from '../lib/assistantPayload';
import { qrSvgDataUri } from '../lib/qr';
import { formatMinutes, getIngredient, getSelectedEquipment, resolveRecipePhases } from '../lib/recipes';
import type { AssistantScenario } from '../lib/types';
import { useEquipmentCatalog } from '../lib/useRecipes';
import { useFlowRecipe } from '../lib/useFlowRecipe';
import { useProcessings } from '../lib/useProcessings';

interface QrEntry {
  roleId: string;
  name: string;
  code: string;
  link: string;
  image?: string;
  error?: string;
}

export function AssistantsPage() {
  const { id } = useParams();
  const catalogData = useEquipmentCatalog();
  const processings = useProcessings();
  const refs = useCatalogRefs();
  const { recipe, state, loaded, update, ready, missingSlots } = useFlowRecipe(id);
  const [fullscreenRole, setFullscreenRole] = useState<string | null>(null);

  const portions = recipe ? state.portions ?? recipe.servings : 1;
  const assistantCount = clampAssistantCount(state.assistantCount ?? MIN_ASSISTANTS);

  const scenario = useMemo<AssistantScenario | null>(() => {
    if (!recipe) return null;
    return {
      recipeId: recipe.id,
      portions,
      equipmentIds: getSelectedEquipment(recipe, state.equipment, catalogData?.equipment ?? []),
      compilerSelection: state.compilerSelection ?? {},
      includedSubRecipes: state.includedSubRecipes ?? [],
      ingredientChecks: state.ingredients ?? {},
      assistantCount,
    };
  }, [
    recipe,
    portions,
    state.equipment,
    state.compilerSelection,
    state.includedSubRecipes,
    state.ingredients,
    assistantCount,
    catalogData,
  ]);

  const plan = useMemo(() => {
    if (!recipe || !catalogData || !scenario) return null;
    return buildAssistantPlan({
      recipe,
      catalog: catalogData.equipment,
      processings,
      scenario,
      taskAssignments: state.assistantAssignments,
    });
  }, [recipe, catalogData, processings, scenario, state.assistantAssignments]);

  const qrEntries = useMemo<QrEntry[]>(() => {
    if (!plan) return [];
    const baseUrl = `${window.location.origin}${import.meta.env.BASE_URL}`;
    return plan.roles.map((role) => {
      try {
        const payload = createAssistantPayload(plan, role.id);
        const code = encodeAssistantPayload(payload);
        const link = buildAssistantLink(code, baseUrl);
        return {
          roleId: role.id,
          name: role.name,
          code,
          link,
          image: qrSvgDataUri(link, { pixelSize: 280, label: `QR-Code für ${role.name}` }),
        };
      } catch {
        return {
          roleId: role.id,
          name: role.name,
          code: '',
          link: '',
          error: 'Der QR-Code für diese Rolle ist zu groß. Reduziere die Optionen oder die Assistentenzahl.',
        };
      }
    });
  }, [plan]);

  if (!loaded || !catalogData) {
    return (
      <div className="page">
        <p className="status-note">Assistenz-Planung wird geladen ...</p>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="page">
        <BackLink to="/">Zur Startseite</BackLink>
        <h1>Rezept nicht gefunden</h1>
        <p>Dieses Rezept ist nicht in der Sammlung vorhanden.</p>
      </div>
    );
  }

  if (!ready) {
    return <CompilerNotice recipe={recipe} missingSlots={missingSlots} />;
  }

  if (!plan || !scenario) {
    return (
      <div className="page">
        <p className="status-note">Assistenz-Planung wird vorbereitet ...</p>
      </div>
    );
  }

  const changeCount = (delta: number) => {
    const nextCount = clampAssistantCount(assistantCount + delta);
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

  const catalog = catalogData.equipment;
  const selectedEquipment = getSelectedEquipment(recipe, state.equipment, catalog);
  const phaseNames = new Map(resolveRecipePhases(recipe, selectedEquipment).map((phase) => [phase.id, phase.name]));
  const hasAssignments = Object.keys(state.assistantAssignments ?? {}).length > 0;

  const activeEntry = fullscreenRole ? qrEntries.find((entry) => entry.roleId === fullscreenRole) : undefined;

  return (
    <div className="page page-assistants">
      <BackLink to={`/rezept/${recipe.id}`}>Zurück zum Rezept</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Assistenz</span>
        <h1>Mit Assistenten kochen</h1>
        <p>
          Teile {recipe.title} in typische Küchenrollen auf. Jede Rolle bekommt einen eigenen QR-Code mit ihrer
          Aufgabe, ihren Zutaten und ihrem Zeitplan – ohne Abgleich zwischen den Geräten.
        </p>
      </header>

      <section className="card assistant-setup-card" aria-labelledby="assistant-count-heading">
        <div className="assistant-setup-row">
          <div>
            <h2 id="assistant-count-heading">Anzahl Assistenten</h2>
            <p className="fine-print">
              Du kochst als Chef mit. Zusätzliche Personen übernehmen Vorbereitung und parallele Aufgaben.
            </p>
          </div>
          <div className="stepper">
            <button
              type="button"
              className="stepper-button"
              onClick={() => changeCount(-1)}
              aria-label="Weniger Assistenten"
              disabled={assistantCount <= MIN_ASSISTANTS}
            >
              <MinusIcon width={18} height={18} />
            </button>
            <span className="stepper-value" aria-live="polite">
              {assistantCount}
            </span>
            <button
              type="button"
              className="stepper-button"
              onClick={() => changeCount(1)}
              aria-label="Mehr Assistenten"
              disabled={assistantCount >= MAX_ASSISTANTS}
            >
              <PlusIcon width={18} height={18} />
            </button>
          </div>
        </div>

        <div className="tag-row">
          <span className="pill pill-mandatory">{plan.roles[0]?.name ?? 'Chef'} (Du)</span>
          {plan.roles.slice(1).map((role) => (
            <span className="pill pill-soft" key={role.id}>
              {role.name}
            </span>
          ))}
          <span className="pill pill-soft">{portions} Portionen</span>
          <span className="pill pill-soft">{plan.handoffs.length} Übergaben</span>
        </div>

        <div className="info-box">
          <strong>So läuft es ab:</strong> Jeder scannt den QR-Code seiner Rolle mit dem Handy oder in der App unter
          „Assistenz“. Jedes Gerät startet mit einem eigenen START-Knopf. Abhängigkeiten werden mit „Geliefert“
          lokal bestätigt, weil alle in derselben Küche stehen.
        </div>
      </section>

      <section className="section" aria-labelledby="assistant-timeline-heading">
        <div className="section-head">
          <div>
            <h2 id="assistant-timeline-heading">Zeitplan</h2>
            <p className="section-note">
              Chef und Assistenten auf gemeinsamen Spuren: Aufgaben, Gruppen mit Unterschritten, Arbeits- und
              Wartezeiten sowie Liefertermine im Überblick.
            </p>
          </div>
          {hasAssignments ? (
            <button type="button" className="button button-small button-ghost" onClick={resetAssignments}>
              Zuweisung zurücksetzen
            </button>
          ) : null}
        </div>
        <div className="card">
          <AssistantPlanTimeline plan={plan} phaseNames={phaseNames} onAssign={assignTask} />
        </div>
      </section>

      <section className="section" aria-labelledby="assistant-roles-heading">
        <div className="section-head">
          <h2 id="assistant-roles-heading">Rollen und QR-Codes</h2>
          <span className="section-count">{plan.roles.length} Rollen</span>
        </div>
        <div className="assistant-role-grid">
          {plan.roles.map((role) => {
            const entry = qrEntries.find((item) => item.roleId === role.id);
            const tasks = roleTasks(plan, role.id);
            return (
              <article className="card assistant-role-card" key={role.id}>
                {entry?.error ? (
                  <p className="info-box" role="alert">
                    {entry.error}
                  </p>
                ) : entry?.image ? (
                  <div className="assistant-qr-frame">
                    <img src={entry.image} alt={`QR-Code für ${role.name}`} width={240} height={240} />
                  </div>
                ) : null}
                <div className="assistant-role-card-head">
                  <span className="assistant-role-icon" aria-hidden="true">
                    {role.kind === 'chef' ? <ChefIcon width={20} height={20} /> : <UsersIcon width={20} height={20} />}
                  </span>
                  <div>
                    <span className="eyebrow">{role.kind === 'chef' ? 'Chef' : 'Assistenz'}</span>
                    <h3>{role.name}</h3>
                  </div>
                </div>
                <div className="meta-row">
                  <span>
                    <ClockIcon width={15} height={15} />
                    {formatMinutes(roleTotalMinutes(plan, role.id))}
                  </span>
                  <span>{tasks.length} Aufgaben</span>
                </div>
                <ul className="assistant-role-task-list">
                  {tasks.slice(0, 5).map((task) => {
                    const taskImages = [
                      ...task.equipmentIds.map((equipmentId) => refs.equipmentImage(equipmentId)),
                      ...task.ingredientIds.map((ingredientId) => {
                        const ingredient = getIngredient(recipe, ingredientId);
                        return ingredient ? refs.ingredientImage(ingredient) : undefined;
                      }),
                    ].filter((image): image is string => Boolean(image));
                    return (
                      <li key={task.id}>
                        <span className="assistant-role-task-title">
                          {taskImages.slice(0, 3).map((image, index) => (
                            <RefIcon key={index} image={image} />
                          ))}
                          {task.title}
                        </span>
                        <span className="fine-print">+{formatMinutes(task.startOffsetMinutes)}</span>
                      </li>
                    );
                  })}
                  {tasks.length > 5 ? <li className="fine-print">und {tasks.length - 5} weitere ...</li> : null}
                  {tasks.length === 0 ? <li className="fine-print">Keine Aufgaben zugeordnet.</li> : null}
                </ul>
                <div className="button-row">
                  {entry?.code ? (
                    <>
                      <button
                        type="button"
                        className="button button-small button-primary"
                        onClick={() => setFullscreenRole(role.id)}
                      >
                        <QrCodeIcon width={16} height={16} />
                        Groß anzeigen
                      </button>
                      <Link
                        to={`/assistenz?d=${encodeURIComponent(entry.code)}`}
                        className="button button-small button-ghost"
                      >
                        Hier öffnen
                      </Link>
                    </>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {activeEntry ? (
        <div
          className="qr-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`QR-Code für ${activeEntry.name}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setFullscreenRole(null);
          }}
        >
          <div className="qr-overlay-card">
            <span className="eyebrow">Assistenz-Rolle</span>
            <h2>{activeEntry.name}</h2>
            {activeEntry.image ? (
              <div className="assistant-qr-frame assistant-qr-frame-large">
                <img src={activeEntry.image} alt={`QR-Code für ${activeEntry.name}`} />
              </div>
            ) : (
              <p className="info-box">{activeEntry.error}</p>
            )}
            <p className="fine-print">
              Mit der Handy-Kamera scannen oder in Kochcraft unter „Assistenz“ den Scanner öffnen.
            </p>
            <button type="button" className="button button-primary" onClick={() => setFullscreenRole(null)}>
              Schließen
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
