import { useState, type DragEvent } from 'react';
import { PlanGroupContent } from './PlanGroupContent';
import {
  deriveMenuLaneWaits,
  menuCustomizationLabel,
  menuDeliveriesForTask,
  menuHandoffsForTask,
  menuRoleById,
  menuRoleTasks,
  menuTaskActiveMinutes,
  menuTaskEndOffset,
  menuTaskScheduleActivity,
  menuTaskSpanMinutes,
  menuTaskWaitActivity,
  menuTaskWaitMinutes,
  menuTimeLabel,
} from '../lib/menus';
import { layoutTimelineRows } from '../lib/assistants';
import { formatMinutes } from '../lib/recipes';
import { timelineAxisTicks } from '../lib/timelineTicks';
import { useTimelineViewport } from '../lib/useTimelineViewport';
import type { AssistantTaskActivity, MenuPlan, MenuTask } from '../lib/types';

interface MenuPlanTimelineProps {
  plan: MenuPlan;
  onAssign: (taskKey: string, roleId: string) => void;
  onCommentChange?: (taskKey: string, comment: string) => void;
}

function activityLabel(activity: AssistantTaskActivity): string {
  if (activity === 'busy') return 'Arbeit';
  if (activity === 'blocked') return 'Warten (blockiert)';
  return 'Warten (frei)';
}

function taskTooltip(plan: MenuPlan, task: MenuTask, roleTasks: MenuTask[]): string {
  const roleName = (id: string) => menuRoleById(plan, id)?.name ?? id;
  const timeLabel = (offset: number) => menuTimeLabel(offset, plan.serveAt);
  const entry = plan.entries.find((item) => item.id === task.entryId);
  const entryLabels = entry
    ? entry.customizations
        .map((customization) => {
          const recipe = customization.guestId
            ? entry.guestRecipes?.[customization.guestId] ?? entry.recipe
            : entry.recipe;
          const label = menuCustomizationLabel(customization, recipe, plan.guests, {
            source: entry.sourceRecipe,
            entrySelection: entry.compilerSelection,
          });
          if (!label) return '';
          const warnings = customization.guestId ? entry.guestWarnings?.[customization.guestId] ?? [] : [];
          return warnings.length > 0 ? `${label} (${warnings.join(' · ')})` : label;
        })
        .filter(Boolean)
    : [];
  const deliveries = menuDeliveriesForTask(plan, task.key).map(
    (handoff) => `Liefern ${timeLabel(handoff.deadlineOffsetMinutes)} an ${roleName(handoff.toRoleId)}`,
  );
  return [
    `${entry ? `${entry.courseTitle}: ${entry.recipe.title}` : task.recipeId} – ${task.title}`,
    `Start ${timeLabel(task.startOffsetMinutes)}`,
    `Ende ${timeLabel(menuTaskEndOffset(task))}`,
    activityLabel(menuTaskScheduleActivity(task, roleTasks)),
    ...(task.substeps && task.substeps.length > 0
      ? [`Unterschritte: ${task.substeps.map((substep) => substep.title).join(', ')}`]
      : []),
    ...(entryLabels.length > 0 ? [`Teller-Label: ${entryLabels.join('; ')}`] : []),
    ...(task.comment ? [`Notiz: ${task.comment}`] : []),
    ...deliveries,
  ].join(' · ');
}

export function MenuPlanTimeline({ plan, onAssign, onCommentChange }: MenuPlanTimelineProps) {
  const [dragOverRole, setDragOverRole] = useState<string | null>(null);
  const [draggingTask, setDraggingTask] = useState<string | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set());
  const {
    zoom,
    viewportRef,
    scrollRef,
    viewportWidth,
    isPanning,
    labelsCollapsed,
    toggleLabels,
    changeZoom,
    scrollHandlers,
  } = useTimelineViewport();
  const toggleGroup = (taskKey: string) => {
    setCollapsedGroups((current) => {
      const next = new Set(current);
      if (next.has(taskKey)) next.delete(taskKey);
      else next.add(taskKey);
      return next;
    });
  };
  const timeLabel = (offset: number) => menuTimeLabel(offset, plan.serveAt);
  const minOffset = plan.tasks.reduce(
    (min, task) => Math.min(min, task.startOffsetMinutes),
    Math.min(0, -plan.startBeforeServeMinutes),
  );
  const total = Math.max(-minOffset, plan.startBeforeServeMinutes, 1);
  const axisWidth = viewportWidth > 0 ? viewportWidth : 480;
  const ticks = timelineAxisTicks(total, (axisWidth * zoom) / total, 'end');
  const roleName = (id: string) => menuRoleById(plan, id)?.name ?? id;
  const entryById = new Map(plan.entries.map((entry) => [entry.id, entry]));

  const offsetPercent = (offset: number) =>
    Math.max(0, Math.min(100, ((offset + total) / total) * 100));

  const spanStyle = (start: number, end: number, minWidth = 2.2) => {
    const left = offsetPercent(start);
    const right = offsetPercent(end);
    const width = Math.max(minWidth, Math.min(100 - left, right - left));
    return { left: `${left}%`, width: `${width}%` };
  };

  const handleDragStart = (event: DragEvent<HTMLDivElement>, task: MenuTask) => {
    event.dataTransfer.setData('text/plain', task.key);
    event.dataTransfer.effectAllowed = 'move';
    setDraggingTask(task.key);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>, roleId: string) => {
    event.preventDefault();
    const taskKey = event.dataTransfer.getData('text/plain') || draggingTask;
    setDragOverRole(null);
    setDraggingTask(null);
    if (taskKey) onAssign(taskKey, roleId);
  };

  const assignedKeys = new Set(plan.roles.flatMap((role) => role.taskKeys));
  const orderedTasks = [
    ...plan.roles.flatMap((role) => menuRoleTasks(plan, role.id)),
    ...plan.tasks.filter((task) => !assignedKeys.has(task.key)),
  ];
  const sortedTasks = [...orderedTasks].sort(
    (a, b) =>
      a.startOffsetMinutes - b.startOffsetMinutes ||
      roleName(a.roleId).localeCompare(roleName(b.roleId)) ||
      a.title.localeCompare(b.title),
  );

  const roleTone = (index: number) => (index % 5) + 1;
  const roleRows = plan.roles.map((role, roleIndex) => {
    const tasks = menuRoleTasks(plan, role.id);
    const rowLayout = layoutTimelineRows(
      tasks.map((task) => ({
        id: task.key,
        startMinutes: task.startOffsetMinutes,
        endMinutes: menuTaskEndOffset(task),
      })),
    );
    const waits = deriveMenuLaneWaits(plan, role.id).filter(
      (wait) => wait.reason === 'handoff' || wait.reason === 'holding',
    );
    const taskStates = new Map(
      tasks.map((task) => [
        task.key,
        {
          activity: menuTaskScheduleActivity(task, tasks),
          waitActivity: menuTaskWaitActivity(task, tasks),
        },
      ]),
    );
    const deliveries = plan.handoffs.filter((handoff) => handoff.fromRoleId === role.id);
    return {
      role,
      tasks,
      taskStates,
      rowLayout,
      tone: roleTone(roleIndex),
      waits,
      deliveries,
      height: rowLayout.rowCount * 46 + 8,
    };
  });
  const roleTaskLists = new Map(plan.roles.map((role) => [role.id, menuRoleTasks(plan, role.id)]));

  return (
    <div className="plan-timeline menu-plan-timeline">
      <div className="plan-timeline-toolbar">
        <span className="fine-print">
          {plan.serveAt
            ? `Uhrzeiten beziehen sich auf das Servieren um ${plan.serveAt} Uhr.`
            : 'Zeiten relativ zum Servieren. Lege eine Servierzeit fest, um Uhrzeiten anzuzeigen.'}{' '}
          Gruppen mit Unterschritten werden nur als Ganzes verschoben. Mausrad oder Pinch zoomt, Ziehen im
          Hintergrund verschiebt die Zeitleiste.
        </span>
      </div>

      <div
        className={`plan-timeline-body${labelsCollapsed ? ' plan-timeline-labels-collapsed' : ''}`}
        ref={viewportRef}
      >
        <div className="plan-timeline-labels">
          <div className="plan-lane-label plan-lane-label-axis">
            <button
              type="button"
              className="plan-labels-toggle"
              onClick={toggleLabels}
              aria-expanded={!labelsCollapsed}
              aria-label={
                labelsCollapsed
                  ? 'Spaltenbeschreibungen ausklappen'
                  : 'Spaltenbeschreibungen einklappen'
              }
              title={
                labelsCollapsed
                  ? 'Spaltenbeschreibungen ausklappen'
                  : 'Spaltenbeschreibungen einklappen'
              }
            >
              {labelsCollapsed ? '›' : '‹'}
            </button>
          </div>
          {roleRows.map(({ role, tasks, tone, height }) => {
            const label = `${role.name} · ${role.kind === 'chef' ? 'Du' : `${tasks.length} Aufgaben`}`;
            return (
              <div
                className={`plan-lane-label plan-lane-label-row${labelsCollapsed ? ' plan-lane-label-row-collapsed' : ''}`}
                key={role.id}
                style={{ height: `${height}px` }}
                title={labelsCollapsed ? label : undefined}
                aria-label={labelsCollapsed ? label : undefined}
              >
                <span className={`flow-dot flow-tone-${tone}`} aria-hidden="true" />
                {labelsCollapsed ? null : (
                  <div>
                    <strong>{role.name}</strong>
                    <span className="fine-print">
                      {role.kind === 'chef' ? 'Du' : `${tasks.length} Aufgaben`}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div
          className={`plan-timeline-scroll${isPanning ? ' plan-timeline-panning' : ''}`}
          ref={scrollRef}
          {...scrollHandlers}
        >
          <div className="plan-timeline-rows" style={{ width: `${zoom * 100}%` }}>
            <div className="plan-axis">
              <div className="plan-axis-line" />
              {ticks.map((tick) => {
                const left = total > 0 ? (tick.value / total) * 100 : 0;
                const isFirst = tick.major && left <= 0.001;
                const isLast = tick.major && left >= 99.999;
                return (
                  <span
                    key={tick.value}
                    className={`plan-tick${tick.major ? '' : ' plan-tick-minor'}${isFirst ? ' plan-tick-first' : ''}${isLast ? ' plan-tick-last' : ''}`}
                    style={{ left: `${left}%` }}
                    aria-hidden={tick.major ? undefined : true}
                  >
                    {tick.major ? (
                      <span className="plan-tick-label">{timeLabel(tick.value - total)}</span>
                    ) : null}
                  </span>
                );
              })}
            </div>

            {roleRows.map(({ role, tasks, taskStates, rowLayout, waits, deliveries, height }) => (
              <div
                className={`plan-lane-track${dragOverRole === role.id ? ' plan-lane-track-drop' : ''}`}
                key={role.id}
                role="group"
                aria-label={`Zeitspur ${role.name}`}
                style={{ height: `${height}px` }}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = 'move';
                  if (dragOverRole !== role.id) setDragOverRole(role.id);
                }}
                onDragLeave={(event) => {
                  if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
                    setDragOverRole((current) => (current === role.id ? null : current));
                  }
                }}
                onDrop={(event) => handleDrop(event, role.id)}
              >
                {waits.map((wait) => (
                  <span
                    key={wait.id}
                    className={`plan-lane-wait-${wait.reason === 'holding' ? 'holding' : 'handoff'} plan-lane-wait-${wait.activity}`}
                    style={spanStyle(wait.startMinutes, wait.endMinutes, 1.5)}
                    title={`${wait.label} · ${wait.activity === 'blocked' ? 'blockiert' : 'frei'} · ${timeLabel(wait.startMinutes)} bis ${timeLabel(wait.endMinutes)}`}
                  />
                ))}
                {tasks.map((task) => {
                  const start = task.startOffsetMinutes;
                  const end = menuTaskEndOffset(task);
                  const span = Math.max(menuTaskSpanMinutes(task), 0);
                  const active = menuTaskActiveMinutes(task);
                  const wait = menuTaskWaitMinutes(task);
                  const taskState = taskStates.get(task.key);
                  const activity = taskState?.activity ?? 'busy';
                  const waitActivity = taskState?.waitActivity;
                  const activePercent = span > 0 ? (active / span) * 100 : 100;
                  const waitPercent = span > 0 ? (wait / span) * 100 : 0;
                  const hasSubsteps = Boolean(task.substeps && task.substeps.length > 0);
                  const collapsed = collapsedGroups.has(task.key);
                  return (
                    <div
                      key={task.key}
                      className={`plan-lane-task${hasSubsteps ? ' plan-lane-task-group' : ` plan-lane-task-${activity}`}${hasSubsteps && collapsed ? ' plan-lane-task-collapsed' : ''}${draggingTask === task.key ? ' plan-lane-task-dragging' : ''}`}
                      style={{
                        ...spanStyle(start, end, hasSubsteps ? 6 : 3),
                        top: `${8 + (rowLayout.rows.get(task.key) ?? 0) * 46}px`,
                        bottom: 'auto',
                        height: '38px',
                      }}
                      draggable
                      onDragStart={(event) => handleDragStart(event, task)}
                      onDragEnd={() => {
                        setDraggingTask(null);
                        setDragOverRole(null);
                      }}
                      title={taskTooltip(plan, task, tasks)}
                    >
                      {!hasSubsteps ? (
                        <>
                          <span
                            className="plan-lane-task-active"
                            style={{ width: `${activePercent}%` }}
                          />
                          {wait > 0 ? (
                            <span
                              className={`plan-lane-task-wait${waitActivity === 'blocked' ? ' plan-lane-task-wait-blocked' : ''}`}
                              style={{ left: `${activePercent}%`, width: `${waitPercent}%` }}
                            />
                          ) : null}
                        </>
                      ) : null}
                      {hasSubsteps && task.substeps ? (
                        <PlanGroupContent
                          title={task.title}
                          substeps={task.substeps}
                          collapsed={collapsed}
                          blockedWait={waitActivity === 'blocked'}
                          onToggle={() => toggleGroup(task.key)}
                        />
                      ) : (
                        <span className="plan-lane-task-label">{task.title}</span>
                      )}
                    </div>
                  );
                })}
                {deliveries.map((handoff) => (
                  <span
                    key={handoff.id}
                    className="plan-lane-delivery"
                    style={{ left: `${offsetPercent(handoff.deadlineOffsetMinutes)}%` }}
                    title={`Liefern ${timeLabel(handoff.deadlineOffsetMinutes)} an ${roleName(handoff.toRoleId)}: ${handoff.label}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="plan-legend-row">
        <ul className="plan-legend" aria-label="Legende">
          <li>
            <span className="plan-legend-swatch plan-legend-busy" />
            Arbeit
          </li>
          <li>
            <span className="plan-legend-swatch plan-legend-wait-process" />
            Warten (frei – andere Arbeit möglich)
          </li>
          <li>
            <span className="plan-legend-swatch plan-legend-wait-blocked" />
            Warten (blockiert – nichts anderes bereit)
          </li>
          <li>
            <span className="plan-legend-swatch plan-legend-delivery" />
            Liefertermin
          </li>
        </ul>
        <div className="plan-zoom-controls" role="group" aria-label="Zeitplan-Zoom">
          <button
            type="button"
            className="button button-ghost plan-zoom-button"
            onClick={() => changeZoom(-0.5)}
            disabled={zoom <= 1}
            aria-label="Zeitplan verkleinern"
          >
            −
          </button>
          <span className="plan-zoom-value" aria-live="polite">
            {zoom}×
          </span>
          <button
            type="button"
            className="button button-ghost plan-zoom-button"
            onClick={() => changeZoom(0.5)}
            disabled={zoom >= 16}
            aria-label="Zeitplan vergrößern"
          >
            +
          </button>
        </div>
      </div>

      <details className="plan-assign" open>
        <summary>Aufgaben zuweisen ({orderedTasks.length})</summary>
        <p className="fine-print">
          Ziehe eine Aufgabe in die Spur einer Rolle oder wähle die Rolle direkt.{' '}
          {plan.serveAt
            ? `Uhrzeiten beziehen sich auf das Servieren um ${plan.serveAt} Uhr.`
            : 'Alle Zeiten beziehen sich auf den Servierzeitpunkt.'}
        </p>
        <ul className="plan-task-list">
          {sortedTasks.map((task) => {
            const entry = entryById.get(task.entryId);
            const taskLabels = entry
              ? entry.customizations
                  .map((customization) => {
                    const recipe = customization.guestId
                      ? entry.guestRecipes?.[customization.guestId] ?? entry.recipe
                      : entry.recipe;
                    return menuCustomizationLabel(customization, recipe, plan.guests, {
                      source: entry.sourceRecipe,
                      entrySelection: entry.compilerSelection,
                    });
                  })
                  .filter(Boolean)
              : [];
            const kindLabel = task.kind === 'preparation' ? 'Vorbereitung' : 'Kochen';
            const activity = menuTaskScheduleActivity(task, roleTaskLists.get(task.roleId) ?? [task]);
            const waitMinutes = menuTaskWaitMinutes(task);
            const deliveries = menuDeliveriesForTask(plan, task.key);
            const waitings = menuHandoffsForTask(plan, task.key);
            return (
              <li className="plan-task-row" key={task.key}>
                <div className="plan-task-main">
                  <div className="plan-task-title-row">
                    <strong>{task.title}</strong>
                    <span className={`pill ${activity === 'blocked' ? 'pill-blocked' : activity === 'waiting' ? 'pill-optional' : 'pill-soft'}`}>
                      {activity === 'blocked'
                        ? waitMinutes > 0
                          ? `Warten blockiert ${formatMinutes(Math.round(waitMinutes))}`
                          : 'Warten blockiert'
                        : activity === 'waiting'
                          ? waitMinutes > 0
                            ? `Warten frei ${formatMinutes(Math.round(waitMinutes))}`
                            : 'Warten frei'
                          : 'Arbeit'}
                    </span>
                    {task.substeps && task.substeps.length > 0 ? (
                      <span className="pill pill-soft">{task.substeps.length} Unterschritte</span>
                    ) : null}
                  </div>
                  <span className="fine-print">
                    {entry ? `${entry.courseTitle} · ${entry.recipe.title} · ` : ''}
                    {kindLabel} · Start {timeLabel(task.startOffsetMinutes)} · Ende{' '}
                    {timeLabel(menuTaskEndOffset(task))}
                  </span>
                  {task.substeps && task.substeps.length > 0 ? (
                    <ul className="plan-task-substeps">
                      {task.substeps.map((substep, index) => (
                        <li key={`${substep.id}-${index}`}>
                          <strong>{substep.title}</strong>
                          {typeof substep.durationMinutes === 'number' ? (
                            <span className="fine-print">
                              {formatMinutes(Math.round(substep.durationMinutes))}
                            </span>
                          ) : null}
                          {substep.instruction && substep.instruction !== substep.title ? (
                            <span className="fine-print">{substep.instruction}</span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {taskLabels.length > 0 ? (
                    <div className="menu-dish-labels">
                      {taskLabels.map((label) => (
                        <span className="pill pill-soft menu-dish-label" key={label}>
                          Teller-Label: {label}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {deliveries.map((handoff) => (
                    <span className="plan-task-delivery" key={handoff.id}>
                      Liefern {timeLabel(handoff.deadlineOffsetMinutes)} an{' '}
                      {roleName(handoff.toRoleId)}: {handoff.label}
                    </span>
                  ))}
                  {waitings.map((handoff) => (
                    <span className="plan-task-waiting" key={handoff.id}>
                      Wartet auf {roleName(handoff.fromRoleId)}: {handoff.label} · Lieferung{' '}
                      {timeLabel(handoff.deadlineOffsetMinutes)}
                    </span>
                  ))}
                  {onCommentChange ? (
                    <label className="plan-task-comment">
                      <span className="fine-print">Notiz zu diesem Schritt</span>
                      <textarea
                        className="textarea textarea-small"
                        rows={2}
                        value={task.comment ?? ''}
                        placeholder="Eigene Notiz für die Küche"
                        onChange={(event) => onCommentChange(task.key, event.target.value)}
                      />
                    </label>
                  ) : null}
                </div>
                <label className="plan-task-role">
                  <span className="fine-print">Rolle</span>
                  <select
                    className="select"
                    value={task.roleId}
                    onChange={(event) => onAssign(task.key, event.target.value)}
                  >
                    {plan.roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </label>
              </li>
            );
          })}
        </ul>
      </details>
    </div>
  );
}
