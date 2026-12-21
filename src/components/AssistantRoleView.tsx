import { useEffect, useMemo, useRef, useState } from 'react';
import { BackLink } from './AppShell';
import { EquipmentTag, RefIcon, useCatalogRefs } from './CatalogRef';
import { StepTestChecklist } from './StepTestChecklist';
import { TaskSubstepList } from './TaskSubstepList';
import { BellIcon, CheckIcon, ClockIcon, PlusIcon, TimerIcon } from './Icons';
import { playAlertTone, primeAudio } from '../lib/audio';
import { notificationsSupported, notify, requestNotificationPermission } from '../lib/notifications';
import {
  deliveriesForTask,
  handoffsForTask,
  planDurationMinutes,
  roleById,
  roleTasks,
  roleTotalMinutes,
  taskById,
  taskEndOffset,
} from '../lib/assistants';
import {
  equipmentName,
  formatClock,
  formatMinutes,
  getIngredient,
  ingredientAmountLabel,
} from '../lib/recipes';
import { useAssistantSession } from '../lib/useAssistantSession';
import { useWakeLock } from '../lib/useWakeLock';
import type {
  AssistantPlan,
  AssistantSession,
  AssistantTask,
  EquipmentItem,
  Recipe,
  RunningTimer,
} from '../lib/types';

interface AssistantRoleViewProps {
  plan: AssistantPlan;
  recipe: Recipe;
  catalog: EquipmentItem[];
  roleId: string;
  sessionKey: string;
  scenarioHash: string;
  backTo: string;
  backLabel: string;
}

function offsetLabel(minutes: number): string {
  return `+${formatMinutes(minutes)}`;
}

function RoleTimeline({ plan, roleId }: { plan: AssistantPlan; roleId: string }) {
  const tasks = roleTasks(plan, roleId);
  const total = Math.max(planDurationMinutes(plan), 1);
  const roleName = (id: string) => roleById(plan, id)?.name ?? id;
  const deliveries = plan.handoffs.filter((handoff) => handoff.fromRoleId === roleId);
  const waitings = plan.handoffs.filter((handoff) => handoff.toRoleId === roleId);

  return (
    <section className="card assistant-timeline-card" aria-labelledby="assistant-timeline-heading">
      <div className="section-head">
        <h2 id="assistant-timeline-heading">Dein Zeitplan</h2>
        <span className="section-count">ab deinem Start</span>
      </div>
      {tasks.length === 0 ? (
        <p className="empty-note">Dieser Rolle sind keine Aufgaben zugeordnet.</p>
      ) : (
        <div className="assistant-timeline">
          {tasks.map((task) => {
            const left = (task.startOffsetMinutes / total) * 100;
            const duration = task.durationMinutes ?? 5;
            const width = Math.max((duration / total) * 100, 4);
            const taskDeliveries = deliveries.filter((handoff) => handoff.fromTaskId === task.id);
            const taskWaitings = waitings.filter((handoff) => handoff.toTaskId === task.id);
            return (
              <div className="assistant-timeline-row" key={task.id}>
                <div className="assistant-timeline-label">
                  <span>{task.title}</span>
                  <span className="fine-print">{offsetLabel(task.startOffsetMinutes)}</span>
                </div>
                <div className="assistant-timeline-track">
                  <div
                    className="assistant-timeline-bar"
                    style={{ left: `${left}%`, width: `${width}%` }}
                    title={`${task.title} · ${offsetLabel(task.startOffsetMinutes)}`}
                  />
                  {taskDeliveries.map((handoff) => (
                    <span
                      key={handoff.id}
                      className="assistant-timeline-marker assistant-timeline-marker-out"
                      style={{ left: `${Math.min(100, (handoff.deadlineOffsetMinutes / total) * 100)}%` }}
                      title={`Liefern an ${roleName(handoff.toRoleId)}: ${handoff.label}`}
                    />
                  ))}
                  {taskWaitings.map((handoff) => (
                    <span
                      key={handoff.id}
                      className="assistant-timeline-marker assistant-timeline-marker-in"
                      style={{ left: `${Math.min(100, (handoff.deadlineOffsetMinutes / total) * 100)}%` }}
                      title={`Warten auf ${roleName(handoff.fromRoleId)}: ${handoff.label}`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {deliveries.length > 0 ? (
        <div className="assistant-timeline-notes">
          <strong>Deine Lieferungen</strong>
          <ul>
            {deliveries.map((handoff) => (
              <li key={handoff.id}>
                <span className="assistant-deadline">{offsetLabel(handoff.deadlineOffsetMinutes)}</span>
                <span>
                  {handoff.label} an {roleName(handoff.toRoleId)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {waitings.length > 0 ? (
        <div className="assistant-timeline-notes">
          <strong>Du wartest auf</strong>
          <ul>
            {waitings.map((handoff) => (
              <li key={handoff.id}>
                <span className="assistant-deadline">{offsetLabel(handoff.deadlineOffsetMinutes)}</span>
                <span>
                  {roleName(handoff.fromRoleId)}: {handoff.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

export function AssistantRoleView({
  plan,
  recipe,
  catalog,
  roleId,
  sessionKey,
  scenarioHash,
  backTo,
  backLabel,
}: AssistantRoleViewProps) {
  const refs = useCatalogRefs();
  const role = roleById(plan, roleId);
  const roleTaskList = useMemo(() => roleTasks(plan, roleId), [plan, roleId]);
  const [now, setNow] = useState(() => Date.now());
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(
    () => (notificationsSupported() ? Notification.permission : 'unsupported'),
  );
  const alertedRef = useRef<Set<string>>(new Set());

  const createDefault = (): AssistantSession => ({
    key: sessionKey,
    scenarioHash,
    roleId,
    completedTaskIds: [],
    deliveredHandoffIds: [],
    backgroundTimers: [],
  });
  const { session, loaded, update, reset } = useAssistantSession(sessionKey, createDefault);

  const started = Boolean(session?.startedAt);
  const completedTaskIds = session?.completedTaskIds ?? [];
  const deliveredHandoffIds = session?.deliveredHandoffIds ?? [];
  const backgroundTimers = session?.backgroundTimers ?? [];
  const currentTask = roleTaskList.find((task) => !completedTaskIds.includes(task.id));
  const allDone = roleTaskList.length > 0 && completedTaskIds.length >= roleTaskList.length && !currentTask;

  useWakeLock(Boolean(loaded && started && (currentTask || backgroundTimers.length > 0)));

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const unlockAudio = () => primeAudio();
    window.addEventListener('pointerdown', unlockAudio);
    return () => window.removeEventListener('pointerdown', unlockAudio);
  }, []);

  useEffect(() => {
    if (!loaded || !session || !session.startedAt || !currentTask) return;
    if (currentTask.durationMinutes === undefined || currentTask.backgroundTimer) return;
    if (session.stepTimer?.taskId === currentTask.id) return;
    const taskId = currentTask.id;
    const endsAt = Date.now() + (currentTask.durationMinutes ?? 0) * 60000;
    update((current) => {
      if (current.stepTimer?.taskId === taskId) return current;
      return { ...current, stepTimer: { taskId, endsAt, alerted: false } };
    });
  }, [loaded, session, currentTask, update]);

  useEffect(() => {
    if (!session?.startedAt || !session.stepTimer) return;
    const timer = session.stepTimer;
    if (now < timer.endsAt || timer.alerted) return;
    const key = `step:${timer.taskId}:${timer.endsAt}`;
    if (alertedRef.current.has(key)) return;
    alertedRef.current.add(key);
    update((current) => {
      if (!current.stepTimer || current.stepTimer.endsAt !== timer.endsAt || current.stepTimer.alerted) {
        return current;
      }
      return { ...current, stepTimer: { ...current.stepTimer, alerted: true } };
    });
    const timedTask = taskById(plan, timer.taskId);
    playAlertTone();
    notify(
      `${timedTask?.title ?? 'Aufgabe'}: Zeit ist um`,
      timedTask?.alertText ?? 'Du kannst die Aufgabe jetzt abschließen.',
      `assistant-step-${timer.taskId}`,
    );
  }, [now, session?.startedAt, session?.stepTimer, plan, update]);

  useEffect(() => {
    if (!session) return;
    const due = session.backgroundTimers.filter((timer) => timer.endsAt <= now && !timer.notified);
    if (due.length === 0) return;
    const toFire = due.filter((timer) => {
      const key = `bg:${timer.id}:${timer.endsAt}`;
      if (alertedRef.current.has(key)) return false;
      alertedRef.current.add(key);
      return true;
    });
    const dueIds = due.map((timer) => timer.id);
    update((current) => ({
      ...current,
      backgroundTimers: current.backgroundTimers.map((timer) =>
        dueIds.includes(timer.id) ? { ...timer, notified: true } : timer,
      ),
    }));
    if (toFire.length > 0) {
      playAlertTone();
      const timer = toFire[0];
      notify(`${timer.label}: Zeit ist um`, timer.alertText ?? 'Der Timer ist abgelaufen.', `assistant-bg-${timer.id}`);
    }
  }, [now, session, update]);

  if (!loaded || !session) {
    return (
      <div className="page">
        <p className="status-note">Assistenz wird geladen ...</p>
      </div>
    );
  }

  if (!role) {
    return (
      <div className="page">
        <BackLink to="/">Zur Startseite</BackLink>
        <h1>Rolle nicht gefunden</h1>
        <p>Diese Rolle ist im Assistenzplan nicht enthalten.</p>
      </div>
    );
  }

  const startSession = () => {
    primeAudio();
    void requestNotificationPermission();
    update((current) => (current.startedAt ? current : { ...current, startedAt: Date.now() }));
  };

  const resetSession = () => {
    if (!window.confirm('Assistenz-Sitzung wirklich neu starten?')) return;
    primeAudio();
    reset();
    alertedRef.current.clear();
  };

  const enableNotifications = async () => {
    const granted = await requestNotificationPermission();
    setNotificationPermission(
      granted ? 'granted' : notificationsSupported() ? Notification.permission : 'unsupported',
    );
  };

  const toggleTask = (task: AssistantTask) => {
    if (!started) return;
    primeAudio();
    update((current) => {
      const done = current.completedTaskIds.includes(task.id);
      if (done) {
        return {
          ...current,
          completedTaskIds: current.completedTaskIds.filter((id) => id !== task.id),
        };
      }
      let timers = current.backgroundTimers;
      const background = task.backgroundTimer;
      if (background && !timers.some((timer) => timer.id === task.id)) {
        const newTimer: RunningTimer = {
          id: task.id,
          label: background.label,
          endsAt: Date.now() + background.minutes * 60000,
          alertText: background.alertText,
          notified: false,
        };
        timers = [...timers, newTimer];
      }
      return {
        ...current,
        completedTaskIds: [...current.completedTaskIds, task.id],
        stepTimer: current.stepTimer?.taskId === task.id ? undefined : current.stepTimer,
        backgroundTimers: timers,
      };
    });
  };

  const markDelivered = (handoffId: string) => {
    if (!started) return;
    primeAudio();
    update((current) => {
      if (current.deliveredHandoffIds.includes(handoffId)) return current;
      return { ...current, deliveredHandoffIds: [...current.deliveredHandoffIds, handoffId] };
    });
  };

  const addMinuteToStep = () => {
    primeAudio();
    update((current) => {
      if (!current.stepTimer) return current;
      return {
        ...current,
        stepTimer: {
          ...current.stepTimer,
          endsAt: current.stepTimer.endsAt + 60000,
          alerted: false,
        },
      };
    });
  };

  const addMinuteToBackground = (timerId: string) => {
    primeAudio();
    update((current) => ({
      ...current,
      backgroundTimers: current.backgroundTimers.map((timer) =>
        timer.id === timerId ? { ...timer, endsAt: timer.endsAt + 60000, notified: false } : timer,
      ),
    }));
  };

  const dismissBackground = (timerId: string) => {
    update((current) => ({
      ...current,
      backgroundTimers: current.backgroundTimers.filter((timer) => timer.id !== timerId),
    }));
  };

  const phaseNames = new Map(recipe.phases.map((phase) => [phase.id, phase.name]));

  const renderBackgroundTimers = () => {
    if (backgroundTimers.length === 0) return null;
    return (
      <section className="running-timers" aria-labelledby="assistant-running-timers-heading">
        <div className="section-head">
          <h2 id="assistant-running-timers-heading">Laufende Timer</h2>
          <span className="section-count">{backgroundTimers.length}</span>
        </div>
        <ul className="running-timer-list">
          {backgroundTimers.map((timer) => {
            const remaining = timer.endsAt - now;
            const expired = remaining <= 0;
            return (
              <li key={timer.id} className={`running-timer${expired ? ' running-timer-expired' : ''}`}>
                <div className="running-timer-main">
                  <span className="running-timer-icon" aria-hidden="true">
                    <TimerIcon width={20} height={20} />
                  </span>
                  <div className="running-timer-copy">
                    <strong>{timer.label}</strong>
                    {expired && timer.alertText ? <span>{timer.alertText}</span> : null}
                  </div>
                  <span className="running-timer-clock" aria-label={`Verbleibende Zeit für ${timer.label}`}>
                    {expired ? 'Zeit um' : formatClock(remaining)}
                  </span>
                </div>
                <div className="running-timer-actions">
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => addMinuteToBackground(timer.id)}
                  >
                    <PlusIcon width={16} height={16} />
                    +1 Min.
                  </button>
                  <button
                    type="button"
                    className="button button-small button-soft"
                    onClick={() => dismissBackground(timer.id)}
                  >
                    <CheckIcon width={16} height={16} />
                    Abhaken
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    );
  };

  return (
    <div className="page page-assistant">
      <div className="assistant-topbar">
        <BackLink to={backTo}>{backLabel}</BackLink>
        <div className="assistant-topbar-actions">
          {notificationPermission === 'default' ? (
            <button type="button" className="button button-small button-ghost" onClick={enableNotifications}>
              <BellIcon width={16} height={16} />
              Mitteilungen
            </button>
          ) : null}
          {started ? (
            <button type="button" className="button button-small button-ghost" onClick={resetSession}>
              Neu starten
            </button>
          ) : null}
        </div>
      </div>

      <section className="assistant-header card">
        <span className="eyebrow">{role.kind === 'chef' ? 'Chef-Modus' : 'Assistenz-Modus'}</span>
        <h1>{recipe.title}</h1>
        <div className="meta-row">
          <span>{plan.portions} Portionen</span>
          <span>
            <ClockIcon width={16} height={16} />
            {formatMinutes(roleTotalMinutes(plan, roleId))} für {role.name}
          </span>
          <span>{roleTaskList.length} Aufgaben</span>
        </div>
        <div className="tag-row">
          {plan.roles.map((entry) => (
            <span
              key={entry.id}
              className={`pill ${entry.id === roleId ? 'pill-mandatory' : 'pill-soft'}`}
            >
              {entry.name}
              {entry.id === roleId ? ' (Du)' : ''}
            </span>
          ))}
        </div>
      </section>

      {!started ? (
        <section className="card assistant-start-card" aria-labelledby="assistant-start-heading">
          <h2 id="assistant-start-heading">Bereit für deinen Part?</h2>
          <p>
            Ihr arbeitet in derselben Küche, deshalb startet jedes Gerät für sich. Dein Zeitplan und alle Timer
            laufen ab dem Moment, in dem du START drückst.
          </p>
          <div className="info-box">
            <strong>Rolle {role.name}:</strong> {roleTaskList.length} Aufgaben, davon{' '}
            {plan.handoffs.filter((handoff) => handoff.fromRoleId === roleId).length} Lieferungen an andere Rollen.
          </div>
          <button type="button" className="button button-primary button-large" onClick={startSession}>
            <TimerIcon width={20} height={20} />
            START – meine Aufgaben beginnen
          </button>
        </section>
      ) : null}

      {allDone ? (
        <section className="assistant-complete" aria-live="polite">
          <div className="finish-badge" aria-hidden="true">
            <CheckIcon width={36} height={36} />
          </div>
          <div>
            <h2>Deine Aufgaben sind erledigt</h2>
            <p>Alles für {role.name} ist abgehakt. Laufende Timer bleiben unten sichtbar.</p>
          </div>
        </section>
      ) : null}

      <RoleTimeline plan={plan} roleId={roleId} />

      <section className="section" aria-labelledby="assistant-tasks-heading">
        <div className="section-head">
          <h2 id="assistant-tasks-heading">Deine Aufgaben</h2>
          <span className="section-count">
            {completedTaskIds.filter((id) => roleTaskList.some((task) => task.id === id)).length} /{' '}
            {roleTaskList.length} erledigt
          </span>
        </div>
        {roleTaskList.length === 0 ? (
          <p className="empty-note">Für diese Rolle sind keine Aufgaben geplant.</p>
        ) : null}
        <ol className="assistant-task-list">
          {roleTaskList.map((task) => {
            const done = completedTaskIds.includes(task.id);
            const isCurrent = started && task.id === currentTask?.id;
            const waitingHandoffs = handoffsForTask(plan, task.id);
            const taskDeliveries = deliveriesForTask(plan, task.id);
            const equipmentRefs = task.equipmentIds.map((equipmentId) => ({
              id: equipmentId,
              name: equipmentName(catalog, equipmentId),
            }));
            const ingredients = task.ingredientIds
              .map((ingredientId) => {
                const ingredient = getIngredient(recipe, ingredientId);
                if (!ingredient) return null;
                const alternative = plan.ingredientChecks[ingredientId]?.alternative;
                return {
                  id: ingredientId,
                  name: ingredient.name,
                  image: refs.ingredientImage(ingredient),
                  amount: ingredientAmountLabel(ingredient, recipe.servings, plan.portions),
                  form: task.ingredientForms?.[ingredientId],
                  alternative,
                };
              })
              .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
            const hasStepTimer = isCurrent && task.durationMinutes !== undefined && !task.backgroundTimer;
            const stepTimer = session.stepTimer?.taskId === task.id ? session.stepTimer : undefined;
            const durationMs = (task.durationMinutes ?? 0) * 60000;
            const remainingMs = stepTimer ? Math.max(0, stepTimer.endsAt - now) : durationMs;
            const expired = Boolean(stepTimer && stepTimer.endsAt <= now);
            const timerFraction = durationMs > 0 ? Math.max(0, Math.min(1, remainingMs / durationMs)) : 0;
            const phaseName = task.phaseId ? phaseNames.get(task.phaseId) : undefined;

            return (
              <li
                key={task.id}
                className={`card assistant-task${done ? ' assistant-task-done' : ''}${isCurrent ? ' assistant-task-current' : ''}`}
              >
                <div className="assistant-task-head">
                  <button
                    type="button"
                    className={`assistant-task-check${done ? ' checked' : ''}`}
                    onClick={() => toggleTask(task)}
                    disabled={!started}
                    aria-pressed={done}
                    aria-label={done ? `${task.title} wieder öffnen` : `${task.title} als erledigt markieren`}
                  >
                    {done ? <CheckIcon width={18} height={18} /> : null}
                  </button>
                  <div className="assistant-task-copy">
                    <span className="eyebrow">
                      {task.kind === 'preparation' ? 'Vorbereitung' : phaseName ?? 'Kochen'}
                      {isCurrent ? ' · Jetzt dran' : ''}
                    </span>
                    <h3>{task.title}</h3>
                    <p>{task.instruction}</p>
                    <TaskSubstepList substeps={task.substeps} />
                    <StepTestChecklist tests={task.tests} />
                    <div className="meta-row">
                      {task.durationMinutes !== undefined ? (
                        <span>
                          <ClockIcon width={15} height={15} />
                          {formatMinutes(task.durationMinutes)}
                        </span>
                      ) : null}
                      <span className="pill pill-soft">ab {offsetLabel(task.startOffsetMinutes)}</span>
                      {task.kind === 'step' ? (
                        <span className="pill pill-soft">bis {offsetLabel(taskEndOffset(task))}</span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {equipmentRefs.length > 0 || task.equipmentState ? (
                  <div className="assistant-task-detail">
                    {equipmentRefs.length > 0 ? (
                      <div className="tag-row">
                        {equipmentRefs.map((item) => (
                          <EquipmentTag key={item.id} id={item.id} name={item.name} />
                        ))}
                      </div>
                    ) : null}
                    {task.equipmentState ? <span className="fine-print">{task.equipmentState}</span> : null}
                  </div>
                ) : null}

                {ingredients.length > 0 ? (
                  <ul className="step-ingredient-list assistant-ingredient-list">
                    {ingredients.map((ingredient) => (
                      <li key={ingredient.id}>
                        <span className="step-ingredient-name">
                          <RefIcon image={ingredient.image} label={ingredient.name} />
                          {ingredient.name}
                        </span>
                        <span className="step-ingredient-amount">{ingredient.amount}</span>
                        {ingredient.form ? <span className="step-ingredient-form">{ingredient.form}</span> : null}
                        {ingredient.alternative ? (
                          <span className="pill pill-soft">Alternative: {ingredient.alternative}</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}

                {taskDeliveries.length > 0 ? (
                  <div className="assistant-handoff-list">
                    {taskDeliveries.map((handoff) => (
                      <div className="assistant-delivery-note" key={handoff.id}>
                        <strong>Liefern bis {offsetLabel(handoff.deadlineOffsetMinutes)}</strong>
                        <span>
                          {handoff.label} an {roleById(plan, handoff.toRoleId)?.name ?? 'andere Rolle'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}

                {waitingHandoffs.length > 0 ? (
                  <div className="assistant-handoff-list">
                    {waitingHandoffs.map((handoff) => {
                      const delivered = deliveredHandoffIds.includes(handoff.id);
                      return (
                        <div
                          className={`assistant-handoff${delivered ? ' assistant-handoff-delivered' : ''}`}
                          key={handoff.id}
                        >
                          <div className="assistant-handoff-copy">
                            <strong>{handoff.label}</strong>
                            <span>
                              von {roleById(plan, handoff.fromRoleId)?.name ?? 'anderer Rolle'} · geplant{' '}
                              {offsetLabel(handoff.deadlineOffsetMinutes)}
                            </span>
                          </div>
                          <button
                            type="button"
                            className={`button button-small ${delivered ? 'button-soft' : 'button-primary'}`}
                            onClick={() => markDelivered(handoff.id)}
                            disabled={!started || delivered}
                          >
                            <CheckIcon width={16} height={16} />
                            {delivered ? 'Geliefert' : 'Geliefert'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {task.backgroundTimer && isCurrent ? (
                  <div className="concurrent-box">
                    <TimerIcon width={22} height={22} />
                    <div>
                      <strong>Paralleler Timer: {task.backgroundTimer.label}</strong>
                      <span>
                        Läuft {formatMinutes(task.backgroundTimer.minutes)} im Hintergrund weiter, während du mit der
                        nächsten Aufgabe beginnst.
                      </span>
                    </div>
                  </div>
                ) : null}

                {hasStepTimer ? (
                  <div className={`timer-display${expired ? ' timer-display-expired' : ''}`}>
                    <span className="timer-label">{expired ? 'Zeit abgelaufen' : 'Aufgaben-Timer'}</span>
                    <div className="timer-digits" aria-label={`Verbleibende Zeit: ${formatClock(remainingMs)}`}>
                      {formatClock(remainingMs)}
                    </div>
                    <div className="timer-track">
                      <div className="timer-fill" style={{ width: `${timerFraction * 100}%` }} />
                    </div>
                    {expired ? (
                      <p className="timer-alert" role="alert">
                        {task.alertText ?? 'Die Zeit für diese Aufgabe ist um.'}
                      </p>
                    ) : null}
                    <button type="button" className="button button-soft timer-add-button" onClick={addMinuteToStep}>
                      <PlusIcon width={18} height={18} />
                      1 Minute hinzufügen
                    </button>
                  </div>
                ) : null}

                {isCurrent ? (
                  <div className="cooking-confirm">
                    <button
                      type="button"
                      className="button button-primary button-large"
                      onClick={() => toggleTask(task)}
                    >
                      <CheckIcon width={20} height={20} />
                      {task.backgroundTimer ? 'Timer starten & erledigt' : 'Erledigt'}
                    </button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </section>

      {renderBackgroundTimers()}
    </div>
  );
}
