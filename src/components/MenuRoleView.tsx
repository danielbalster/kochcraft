import { useEffect, useMemo, useRef, useState } from 'react';
import { BackLink } from './AppShell';
import { EquipmentTag, RefIcon, useCatalogRefs } from './CatalogRef';
import { MenuPhotoImage } from './MenuPhotoImage';
import { StepTestChecklist } from './StepTestChecklist';
import { StarRating } from './StarRating';
import { TaskSubstepList } from './TaskSubstepList';
import { BellIcon, CheckIcon, ClockIcon, PlusIcon, TimerIcon } from './Icons';
import { playAlertTone, primeAudio } from '../lib/audio';
import {
  createMenuHistoryEntry,
  historyItemRating,
  newCookingHistoryId,
  useCookingHistory,
} from '../lib/cookingHistory';
import { notificationsSupported, notify, requestNotificationPermission } from '../lib/notifications';
import {
  menuCustomizationLabel,
  menuDeliveriesForTask,
  menuHandoffsForTask,
  menuRoleById,
  menuRoleStartOffset,
  menuRoleTasks,
  menuRoleTotalMinutes,
  menuTaskByKey,
  menuTaskEndOffset,
  menuTimeLabel,
} from '../lib/menus';
import {
  equipmentName,
  formatClock,
  formatMinutes,
  getIngredient,
  ingredientAmountLabel,
} from '../lib/recipes';
import { getMenu } from '../lib/db';
import { useMenuRoleSession } from '../lib/useMenuRoleSession';
import { useWakeLock } from '../lib/useWakeLock';
import type {
  EquipmentItem,
  MenuPhotoRef,
  MenuPlan,
  MenuRoleSession,
  MenuTask,
  RunningTimer,
} from '../lib/types';

interface MenuRoleViewProps {
  plan: MenuPlan;
  catalog: EquipmentItem[];
  roleId: string;
  sessionKey: string;
  scenarioHash: string;
  backTo: string;
  backLabel: string;
}

function RoleTimeline({ plan, roleId }: { plan: MenuPlan; roleId: string }) {
  const tasks = menuRoleTasks(plan, roleId);
  const roleStart = menuRoleStartOffset(plan, roleId);
  const roleSpan = tasks.reduce((max, task) => Math.max(max, menuTaskEndOffset(task) - roleStart), 0);
  const total = Math.max(-roleStart, roleSpan, 1);
  const roleName = (id: string) => menuRoleById(plan, id)?.name ?? id;
  const deliveries = plan.handoffs.filter((handoff) => handoff.fromRoleId === roleId);
  const waitings = plan.handoffs.filter((handoff) => handoff.toRoleId === roleId);
  const local = (minutes: number) => minutes - roleStart;
  const localLabel = (minutes: number) => `+${formatMinutes(Math.max(0, Math.round(local(minutes))))}`;
  const labelFor = (minutes: number) =>
    plan.serveAt ? menuTimeLabel(minutes, plan.serveAt) : localLabel(minutes);

  return (
    <section className="card assistant-timeline-card" aria-labelledby="menu-timeline-heading">
      <div className="section-head">
        <h2 id="menu-timeline-heading">Dein Menü-Zeitplan</h2>
        <span className="section-count">{plan.serveAt ? 'geplante Uhrzeiten' : 'ab deinem Start'}</span>
      </div>
      <p className="fine-print">
        Geplantes Servieren: <strong>{labelFor(0)}</strong>
        {plan.serveAt ? ' Uhr' : ' nach deinem Start'}.
      </p>
      {tasks.length === 0 ? (
        <p className="empty-note">Dieser Rolle sind keine Aufgaben zugeordnet.</p>
      ) : (
        <div className="assistant-timeline">
          {tasks.map((task) => {
            const start = local(task.startOffsetMinutes);
            const span = Math.max(menuTaskEndOffset(task) - task.startOffsetMinutes, 1);
            const left = Math.max(0, Math.min(100, (start / total) * 100));
            const width = Math.max((span / total) * 100, 4);
            const taskDeliveries = deliveries.filter((handoff) => handoff.fromTaskKey === task.key);
            const taskWaitings = waitings.filter((handoff) => handoff.toTaskKey === task.key);
            return (
              <div className="assistant-timeline-row" key={task.key}>
                <div className="assistant-timeline-label">
                  <span>{task.title}</span>
                  <span className="fine-print">{labelFor(task.startOffsetMinutes)}</span>
                </div>
                <div className="assistant-timeline-track">
                  <div
                    className="assistant-timeline-bar"
                    style={{ left: `${left}%`, width: `${Math.min(100 - left, width)}%` }}
                    title={`${task.title} · ${labelFor(task.startOffsetMinutes)}`}
                  />
                  {taskDeliveries.map((handoff) => (
                    <span
                      key={handoff.id}
                      className="assistant-timeline-marker assistant-timeline-marker-out"
                      style={{
                        left: `${Math.max(0, Math.min(100, (local(handoff.deadlineOffsetMinutes) / total) * 100))}%`,
                      }}
                      title={`Liefern an ${roleName(handoff.toRoleId)}: ${handoff.label}`}
                    />
                  ))}
                  {taskWaitings.map((handoff) => (
                    <span
                      key={handoff.id}
                      className="assistant-timeline-marker assistant-timeline-marker-in"
                      style={{
                        left: `${Math.max(0, Math.min(100, (local(handoff.deadlineOffsetMinutes) / total) * 100))}%`,
                      }}
                      title={`Warten auf ${roleName(handoff.fromRoleId)}: ${handoff.label}`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
          <div className="assistant-timeline-row">
            <div className="assistant-timeline-label">
              <span>Servieren</span>
              <span className="fine-print">{labelFor(0)}</span>
            </div>
            <div className="assistant-timeline-track">
              <span
                className="assistant-timeline-marker assistant-timeline-marker-serving"
                style={{ left: `${Math.max(0, Math.min(100, (local(0) / total) * 100))}%` }}
                title="Servierzeitpunkt"
              />
            </div>
          </div>
        </div>
      )}

      {deliveries.length > 0 ? (
        <div className="assistant-timeline-notes">
          <strong>Deine Lieferungen</strong>
          <ul>
            {deliveries.map((handoff) => (
              <li key={handoff.id}>
                <span className="assistant-deadline">{labelFor(handoff.deadlineOffsetMinutes)}</span>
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
                <span className="assistant-deadline">{labelFor(handoff.deadlineOffsetMinutes)}</span>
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

export function MenuRoleView({
  plan,
  catalog,
  roleId,
  sessionKey,
  scenarioHash,
  backTo,
  backLabel,
}: MenuRoleViewProps) {
  const refs = useCatalogRefs();
  const role = menuRoleById(plan, roleId);
  const roleTaskList = useMemo(() => menuRoleTasks(plan, roleId), [plan, roleId]);
  const roleStart = menuRoleStartOffset(plan, roleId);
  const [now, setNow] = useState(() => Date.now());
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(
    () => (notificationsSupported() ? Notification.permission : 'unsupported'),
  );
  const [localPhotosByEntry, setLocalPhotosByEntry] = useState<Record<string, MenuPhotoRef[]>>({});
  const [localMenuLoaded, setLocalMenuLoaded] = useState(false);
  const [enlargedPhoto, setEnlargedPhoto] = useState<{ photo: MenuPhotoRef; title: string } | null>(null);
  const alertedRef = useRef<Set<string>>(new Set());
  const historyRecordedRef = useRef<string | null>(null);

  const createDefault = (): MenuRoleSession => ({
    key: sessionKey,
    scenarioHash,
    roleId,
    completedTaskKeys: [],
    deliveredHandoffIds: [],
    servedEntryIds: [],
    backgroundTimers: [],
  });
  const { session, loaded, update, reset } = useMenuRoleSession(sessionKey, createDefault);
  const {
    entries: historyEntries,
    recordEntry: recordHistory,
    setRating: setHistoryRating,
  } = useCookingHistory();

  const started = Boolean(session?.startedAt);
  const completedTaskKeys = session?.completedTaskKeys ?? [];
  const deliveredHandoffIds = session?.deliveredHandoffIds ?? [];
  const servedEntryIds = session?.servedEntryIds ?? [];
  const backgroundTimers = session?.backgroundTimers ?? [];
  const currentTask = roleTaskList.find((task) => !completedTaskKeys.includes(task.key));
  const allDone = roleTaskList.length > 0 && completedTaskKeys.length >= roleTaskList.length && !currentTask;
  const allServed =
    plan.entries.length > 0 && plan.entries.every((entry) => servedEntryIds.includes(entry.id));
  const menuComplete = started && allDone && allServed;
  const historyEntry = session?.historyEntryId
    ? historyEntries.find((entry) => entry.id === session.historyEntryId)
    : undefined;

  useEffect(() => {
    let active = true;
    setLocalPhotosByEntry({});
    setLocalMenuLoaded(false);
    getMenu(plan.menuId)
      .then((localMenu) => {
        if (!active) return;
        const map: Record<string, MenuPhotoRef[]> = {};
        for (const course of localMenu?.courses ?? []) {
          for (const entry of course.entries) {
            if (entry.photos && entry.photos.length > 0) {
              map[entry.id] = entry.photos;
            }
          }
        }
        setLocalPhotosByEntry(map);
        setLocalMenuLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setLocalPhotosByEntry({});
        setLocalMenuLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [plan.menuId]);

  const localOffset = (minutes: number) => minutes - roleStart;
  const localLabel = (minutes: number) => `+${formatMinutes(Math.max(0, Math.round(localOffset(minutes))))}`;
  const timeLabel = (minutes: number) =>
    plan.serveAt ? menuTimeLabel(minutes, plan.serveAt) : localLabel(minutes);

  useEffect(() => {
    historyRecordedRef.current = null;
  }, [sessionKey]);

  useEffect(() => {
    if (!loaded || !session) return;
    if (session.historyEntryId) {
      historyRecordedRef.current = session.historyEntryId;
      return;
    }
    if (!session.startedAt || !menuComplete) return;
    if (historyRecordedRef.current) return;
    const entryId = newCookingHistoryId();
    historyRecordedRef.current = entryId;
    recordHistory(
      createMenuHistoryEntry({
        id: entryId,
        menuId: plan.menuId,
        title: plan.menuName,
        completedAt: Date.now(),
        recipes: plan.entries.map((entry) => ({
          id: entry.id,
          recipeId: entry.recipeId,
          title: entry.recipe.title,
          courseTitle: entry.courseTitle,
        })),
      }),
    );
    update((current) => (current.historyEntryId ? current : { ...current, historyEntryId: entryId }));
  }, [loaded, session, menuComplete, plan, recordHistory, update]);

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
    if (session.stepTimer?.taskKey === currentTask.key) return;
    const taskKey = currentTask.key;
    const endsAt = Date.now() + (currentTask.durationMinutes ?? 0) * 60000;
    update((current) => {
      if (current.stepTimer?.taskKey === taskKey) return current;
      return { ...current, stepTimer: { taskKey, endsAt, alerted: false } };
    });
  }, [loaded, session, currentTask, update]);

  useEffect(() => {
    if (!session?.startedAt || !session.stepTimer) return;
    const timer = session.stepTimer;
    if (now < timer.endsAt || timer.alerted) return;
    const alertKey = `step:${timer.taskKey}:${timer.endsAt}`;
    if (alertedRef.current.has(alertKey)) return;
    alertedRef.current.add(alertKey);
    update((current) => {
      if (!current.stepTimer || current.stepTimer.endsAt !== timer.endsAt || current.stepTimer.alerted) {
        return current;
      }
      return { ...current, stepTimer: { ...current.stepTimer, alerted: true } };
    });
    const timedTask = menuTaskByKey(plan, timer.taskKey);
    playAlertTone();
    notify(
      `${timedTask?.title ?? 'Aufgabe'}: Zeit ist um`,
      timedTask?.alertText ?? 'Du kannst die Aufgabe jetzt abschließen.',
      `menu-step-${timer.taskKey}`,
    );
  }, [now, session?.startedAt, session?.stepTimer, plan, update]);

  useEffect(() => {
    if (!session) return;
    const due = session.backgroundTimers.filter((timer) => timer.endsAt <= now && !timer.notified);
    if (due.length === 0) return;
    const toFire = due.filter((timer) => {
      const alertKey = `bg:${timer.id}:${timer.endsAt}`;
      if (alertedRef.current.has(alertKey)) return false;
      alertedRef.current.add(alertKey);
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
      notify(`${timer.label}: Zeit ist um`, timer.alertText ?? 'Der Timer ist abgelaufen.', `menu-bg-${timer.id}`);
    }
  }, [now, session, update]);

  if (!loaded || !session) {
    return (
      <div className="page">
        <p className="status-note">Menü-Ansicht wird geladen ...</p>
      </div>
    );
  }

  if (!role) {
    return (
      <div className="page">
        <BackLink to="/menue">Zu den Menüs</BackLink>
        <h1>Rolle nicht gefunden</h1>
        <p>Diese Rolle ist im Menüplan nicht enthalten.</p>
      </div>
    );
  }

  const startSession = () => {
    primeAudio();
    void requestNotificationPermission();
    update((current) => (current.startedAt ? current : { ...current, startedAt: Date.now() }));
  };

  const resetSession = () => {
    if (!window.confirm('Menü-Sitzung wirklich neu starten?')) return;
    primeAudio();
    reset();
    alertedRef.current.clear();
    historyRecordedRef.current = null;
  };

  const enableNotifications = async () => {
    const granted = await requestNotificationPermission();
    setNotificationPermission(
      granted ? 'granted' : notificationsSupported() ? Notification.permission : 'unsupported',
    );
  };

  const toggleTask = (task: MenuTask) => {
    if (!started) return;
    primeAudio();
    update((current) => {
      const done = current.completedTaskKeys.includes(task.key);
      if (done) {
        return {
          ...current,
          completedTaskKeys: current.completedTaskKeys.filter((key) => key !== task.key),
        };
      }
      let timers = current.backgroundTimers;
      const background = task.backgroundTimer;
      if (background && !timers.some((timer) => timer.id === task.key)) {
        const newTimer: RunningTimer = {
          id: task.key,
          label: background.label,
          endsAt: Date.now() + background.minutes * 60000,
          alertText: background.alertText,
          notified: false,
        };
        timers = [...timers, newTimer];
      }
      return {
        ...current,
        completedTaskKeys: [...current.completedTaskKeys, task.key],
        stepTimer: current.stepTimer?.taskKey === task.key ? undefined : current.stepTimer,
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

  const toggleServed = (entryId: string) => {
    if (!started) return;
    primeAudio();
    update((current) => {
      const list = current.servedEntryIds ?? [];
      const done = list.includes(entryId);
      return {
        ...current,
        servedEntryIds: done ? list.filter((id) => id !== entryId) : [...list, entryId],
      };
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

  const renderBackgroundTimers = () => {
    if (backgroundTimers.length === 0) return null;
    return (
      <section className="running-timers" aria-labelledby="menu-running-timers-heading">
        <div className="section-head">
          <h2 id="menu-running-timers-heading">Laufende Timer</h2>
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

  const courseGroups = plan.entries
    .map((entry) => ({
      entry,
      tasks: roleTaskList.filter((task) => task.entryId === entry.id),
    }))
    .filter((group) => group.tasks.length > 0);

  return (
    <div className="page page-assistant page-menu-role">
      <div className="assistant-topbar">
        <BackLink to={backTo}>{backLabel}</BackLink>
        <div className="assistant-topbar-actions">
          <button
            type="button"
            className="button button-small button-soft"
            onClick={() =>
              document.getElementById('service-phase')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }
          >
            Service!
          </button>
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
        <h1>{plan.menuName}</h1>
        <div className="meta-row">
          <span>{plan.entries.length} Rezepte</span>
          <span>
            <ClockIcon width={16} height={16} />
            {formatMinutes(menuRoleTotalMinutes(plan, roleId))} für {role.name}
          </span>
          <span>{roleTaskList.length} Aufgaben</span>
          {plan.serveAt ? <span>Servieren um {plan.serveAt} Uhr</span> : null}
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

      {plan.roleComments?.[roleId] ? (
        <div className="info-box menu-role-comment">
          <strong>Hinweis zu deiner Rolle:</strong> {plan.roleComments[roleId]}
        </div>
      ) : null}

      {!started ? (
        <section className="card assistant-start-card" aria-labelledby="menu-start-heading">
          <h2 id="menu-start-heading">Bereit für deinen Part im Menü?</h2>
          <p>
            {plan.serveAt
              ? `Die angezeigten Uhrzeiten richten sich nach dem geplanten Servieren um ${plan.serveAt} Uhr. Deine Timer laufen ab dem Moment, in dem du START drückst.`
              : 'Ihr arbeitet in derselben Küche, deshalb startet jedes Gerät für sich. Dein Menü-Zeitplan, der Servierzeitpunkt und alle Timer laufen ab dem Moment, in dem du START drückst.'}
          </p>
          <div className="info-box">
            <strong>Rolle {role.name}:</strong> {roleTaskList.length} Aufgaben, davon{' '}
            {plan.handoffs.filter((handoff) => handoff.fromRoleId === roleId).length} Lieferungen an andere Rollen.{' '}
            {plan.serveAt ? `Geplantes Servieren um ${plan.serveAt} Uhr.` : `Geplantes Servieren bei ${localLabel(0)}.`}
          </div>
          <button type="button" className="button button-primary button-large" onClick={startSession}>
            <TimerIcon width={20} height={20} />
            START – meine Aufgaben beginnen
          </button>
        </section>
      ) : null}

      {menuComplete ? (
        <section className="assistant-complete menu-complete" aria-live="polite">
          <div className="assistant-complete-head">
            <div className="finish-badge" aria-hidden="true">
              <CheckIcon width={36} height={36} />
            </div>
            <div>
              <h2>Menü abgeschlossen</h2>
              <p>
                „{plan.menuName}“ ist komplett serviert. Behalte deinen Eindruck zu den Gerichten fest.
              </p>
            </div>
          </div>
          <ul className="menu-complete-ratings">
            {plan.entries.map((entry) => (
              <li key={entry.id}>
                <div>
                  <span className="eyebrow">{entry.courseTitle}</span>
                  <strong>{entry.recipe.title}</strong>
                </div>
                <StarRating
                  value={historyItemRating(historyEntry, entry.id)}
                  label={`${entry.recipe.title} bewerten`}
                  onChange={(value) => {
                    if (session?.historyEntryId) setHistoryRating(session.historyEntryId, entry.id, value);
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : allDone ? (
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

      <section id="service-phase" className="card menu-service-section" aria-labelledby="menu-service-heading">
        <div className="section-head">
          <div>
            <span className="eyebrow">Anrichten &amp; Servieren</span>
            <h2 id="menu-service-heading">Service!</h2>
          </div>
          <span className="section-count">{plan.entries.length} Gerichte</span>
        </div>
        <p className="fine-print">
          Referenzfotos für das Anrichten und Dekorieren der Teller. Bestätige jedes Gericht lokal mit „Serviert“.
        </p>
        <div className="menu-service-list">
          {plan.entries.map((entry) => {
            const photoRefs = localPhotosByEntry[entry.id] ?? [];
            const hasLocalPhotos = localMenuLoaded && photoRefs.length > 0;
            const hasRemotePhotos = entry.photoCount > 0;
            const served = servedEntryIds.includes(entry.id);
            const labels = entry.customizations
              .map((customization) => {
                const recipe = customization.guestId
                  ? entry.guestRecipes?.[customization.guestId] ?? entry.recipe
                  : entry.recipe;
                const label = menuCustomizationLabel(customization, recipe, plan.guests, {
                  source: entry.sourceRecipe,
                  entrySelection: entry.compilerSelection,
                });
                const warnings = customization.guestId ? entry.guestWarnings?.[customization.guestId] ?? [] : [];
                return {
                  id: customization.id,
                  label,
                  warnings,
                };
              })
              .filter((item) => item.label.length > 0);
            return (
              <article
                className={`menu-service-dish${served ? ' menu-service-dish-served' : ''}`}
                key={entry.id}
              >
                <div className="menu-service-dish-head">
                  <div>
                    <span className="eyebrow">
                      {entry.courseTitle} · {entry.portions} Portionen
                    </span>
                    <h3>{entry.recipe.title}</h3>
                  </div>
                  <button
                    type="button"
                    className={`button button-small ${served ? 'button-soft' : 'button-primary'}`}
                    onClick={() => toggleServed(entry.id)}
                    disabled={!started}
                    aria-pressed={served}
                    aria-label={
                      served
                        ? `${entry.recipe.title} wieder als offen markieren`
                        : `${entry.recipe.title} als serviert markieren`
                    }
                  >
                    <CheckIcon width={16} height={16} />
                    {served ? 'Serviert' : 'Serviert markieren'}
                  </button>
                </div>
                {labels.length > 0 ? (
                  <div className="menu-dish-labels">
                    {labels.map((item) => (
                      <span className="pill pill-soft menu-dish-label" key={item.id}>
                        Teller-Label: {item.label}
                        {item.warnings.length > 0 ? ` · ${item.warnings.join(' · ')}` : ''}
                      </span>
                    ))}
                  </div>
                ) : null}
                {!localMenuLoaded ? (
                  <p className="fine-print">Referenzfotos werden geladen ...</p>
                ) : hasLocalPhotos ? (
                  <ul className="menu-service-photos">
                    {photoRefs.map((photo, index) => (
                      <li className="menu-service-photo" key={photo.id}>
                        <button
                          type="button"
                          className="menu-service-photo-button"
                          onClick={() => setEnlargedPhoto({ photo, title: entry.recipe.title })}
                          aria-label={`Referenzfoto ${index + 1} für ${entry.recipe.title} vergrößern`}
                        >
                          <MenuPhotoImage
                            photoId={photo.id}
                            alt={`Referenzfoto ${index + 1} für ${entry.recipe.title}`}
                          />
                        </button>
                        {photo.note?.trim() ? (
                          <p className="menu-service-photo-note">{photo.note.trim()}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : hasRemotePhotos ? (
                  <p className="info-box menu-service-photo-hint">
                    Referenzfotos auf dem Gerät mit dem Menü verfügbar.
                  </p>
                ) : (
                  <p className="fine-print">Keine Referenzfotos für dieses Gericht.</p>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <RoleTimeline plan={plan} roleId={roleId} />

      {courseGroups.map((group) => (
        <section
          className="section menu-task-group"
          key={group.entry.id}
          aria-labelledby={`menu-group-${group.entry.id}`}
        >
          <div className="section-head">
            <div>
              <span className="eyebrow">
                {group.entry.courseTitle} · {group.entry.portions} Portionen
              </span>
              <h2 id={`menu-group-${group.entry.id}`}>{group.entry.recipe.title}</h2>
            </div>
            <span className="section-count">{group.tasks.length} Aufgaben</span>
          </div>
          {group.entry.customizations.length > 0 ? (
            <div className="info-box menu-dish-labels-box">
              <strong>Angepasste Teller für dieses Rezept:</strong>
              <ul className="menu-dish-label-list">
                {group.entry.customizations
                  .map((customization) => {
                    const recipe = customization.guestId
                      ? group.entry.guestRecipes?.[customization.guestId] ?? group.entry.recipe
                      : group.entry.recipe;
                    return {
                      id: customization.id,
                      label: menuCustomizationLabel(customization, recipe, plan.guests, {
                        source: group.entry.sourceRecipe,
                        entrySelection: group.entry.compilerSelection,
                      }),
                      warnings: customization.guestId
                        ? group.entry.guestWarnings?.[customization.guestId] ?? []
                        : [],
                    };
                  })
                  .filter((item) => item.label.length > 0)
                  .map((item) => (
                    <li key={item.id}>
                      <span className="pill pill-soft menu-dish-label">
                        Teller-Label: {item.label}
                        {item.warnings.length > 0 ? ` · ${item.warnings.join(' · ')}` : ''}
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
          ) : null}
          <ol className="assistant-task-list">
            {group.tasks.map((task) => {
              const done = completedTaskKeys.includes(task.key);
              const isCurrent = started && task.key === currentTask?.key;
              const waitingHandoffs = menuHandoffsForTask(plan, task.key);
              const taskDeliveries = menuDeliveriesForTask(plan, task.key);
              const equipmentRefs = task.equipmentIds.map((equipmentId) => ({
                id: equipmentId,
                name: equipmentName(catalog, equipmentId),
              }));
              const recipe = group.entry.recipe;
              const ingredients = task.ingredientIds
                .map((ingredientId) => {
                  const ingredient = getIngredient(recipe, ingredientId);
                  if (!ingredient) return null;
                  return {
                    id: ingredientId,
                    name: ingredient.name,
                    image: refs.ingredientImage(ingredient),
                    amount: ingredientAmountLabel(ingredient, recipe.servings, group.entry.portions),
                    form: task.ingredientForms?.[ingredientId],
                  };
                })
                .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
              const hasStepTimer = isCurrent && task.durationMinutes !== undefined && !task.backgroundTimer;
              const stepTimer = session.stepTimer?.taskKey === task.key ? session.stepTimer : undefined;
              const durationMs = (task.durationMinutes ?? 0) * 60000;
              const remainingMs = stepTimer ? Math.max(0, stepTimer.endsAt - now) : durationMs;
              const expired = Boolean(stepTimer && stepTimer.endsAt <= now);
              const timerFraction = durationMs > 0 ? Math.max(0, Math.min(1, remainingMs / durationMs)) : 0;
              const phaseName = task.phaseId
                ? recipe.phases.find((phase) => phase.id === task.phaseId)?.name
                : undefined;

              return (
                <li
                  key={task.key}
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
                      {task.comment ? (
                        <div className="assistant-task-comment">
                          <strong>Notiz:</strong> {task.comment}
                        </div>
                      ) : null}
                      <div className="meta-row">
                        {task.durationMinutes !== undefined ? (
                          <span>
                            <ClockIcon width={15} height={15} />
                            {formatMinutes(task.durationMinutes)}
                          </span>
                        ) : null}
                        <span className="pill pill-soft">ab {timeLabel(task.startOffsetMinutes)}</span>
                        <span className="pill pill-soft">bis {timeLabel(menuTaskEndOffset(task))}</span>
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
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {taskDeliveries.length > 0 ? (
                    <div className="assistant-handoff-list">
                      {taskDeliveries.map((handoff) => (
                        <div className="assistant-delivery-note" key={handoff.id}>
                          <strong>Liefern bis {timeLabel(handoff.deadlineOffsetMinutes)}</strong>
                          <span>
                            {handoff.label} an {menuRoleById(plan, handoff.toRoleId)?.name ?? 'andere Rolle'}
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
                                von {menuRoleById(plan, handoff.fromRoleId)?.name ?? 'anderer Rolle'} · geplant{' '}
                                {timeLabel(handoff.deadlineOffsetMinutes)}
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
                          Läuft {formatMinutes(task.backgroundTimer.minutes)} im Hintergrund weiter, während du mit
                          der nächsten Aufgabe beginnst.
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
      ))}

      {renderBackgroundTimers()}

      {enlargedPhoto ? (
        <div
          className="qr-overlay menu-photo-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Referenzfoto für ${enlargedPhoto.title}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setEnlargedPhoto(null);
          }}
        >
          <div className="qr-overlay-card menu-photo-overlay-card">
            <span className="eyebrow">{enlargedPhoto.title}</span>
            <div className="menu-photo-overlay-image">
              <MenuPhotoImage photoId={enlargedPhoto.photo.id} alt={`Referenzfoto für ${enlargedPhoto.title}`} />
            </div>
            {enlargedPhoto.photo.note?.trim() ? (
              <p className="menu-service-photo-note">{enlargedPhoto.photo.note.trim()}</p>
            ) : null}
            <button type="button" className="button button-primary" onClick={() => setEnlargedPhoto(null)}>
              Schließen
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
