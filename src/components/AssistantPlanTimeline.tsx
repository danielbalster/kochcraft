import { useState, type DragEvent } from 'react';
import { PlanGroupContent } from './PlanGroupContent';
import {
  deliveriesForTask,
  deriveLaneWaits,
  handoffsForTask,
  layoutTimelineRows,
  planDurationMinutes,
  roleById,
  roleTasks,
  taskActiveMinutes,
  taskEndOffset,
  taskScheduleActivity,
  taskSpanMinutes,
  taskWaitActivity,
  taskWaitMinutes,
} from '../lib/assistants';
import { formatMinutes } from '../lib/recipes';
import { timelineAxisTicks } from '../lib/timelineTicks';
import type { AssistantPlan, AssistantTask, AssistantTaskActivity } from '../lib/types';
import { useTimelineViewport } from '../lib/useTimelineViewport';

interface AssistantPlanTimelineProps {
  plan: AssistantPlan;
  phaseNames?: Map<string, string>;
  onAssign: (taskId: string, roleId: string) => void;
}

function offsetLabel(minutes: number): string {
  return `+${formatMinutes(Math.round(minutes))}`;
}

function activityLabel(activity: AssistantTaskActivity): string {
  if (activity === 'busy') return 'Arbeit';
  if (activity === 'blocked') return 'Warten (blockiert)';
  return 'Warten (frei)';
}

function taskTooltip(plan: AssistantPlan, task: AssistantTask, roleTasks: AssistantTask[]): string {
  const roleName = (id: string) => roleById(plan, id)?.name ?? id;
  const deliveries = deliveriesForTask(plan, task.id).map(
    (handoff) => `Liefern bis ${offsetLabel(handoff.deadlineOffsetMinutes)} an ${roleName(handoff.toRoleId)}`,
  );
  const parts = [
    task.title,
    `Start ${offsetLabel(task.startOffsetMinutes)}`,
    `Ende ${offsetLabel(taskEndOffset(task))}`,
    activityLabel(taskScheduleActivity(task, roleTasks)),
    ...(task.substeps && task.substeps.length > 0
      ? [`Unterschritte: ${task.substeps.map((substep) => substep.title).join(', ')}`]
      : []),
    ...deliveries,
  ];
  return parts.join(' · ');
}

export function AssistantPlanTimeline({
  plan,
  phaseNames,
  onAssign,
}: AssistantPlanTimelineProps) {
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
  const toggleGroup = (taskId: string) => {
    setCollapsedGroups((current) => {
      const next = new Set(current);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };
  const total = Math.max(planDurationMinutes(plan), 1);
  const axisWidth = viewportWidth > 0 ? viewportWidth : 480;
  const ticks = timelineAxisTicks(total, (axisWidth * zoom) / total, 'start');
  const roleName = (id: string) => roleById(plan, id)?.name ?? id;

  const spanStyle = (start: number, end: number, minWidth = 2.2) => {
    const left = Math.max(0, Math.min(99, (start / total) * 100));
    const rawWidth = ((end - start) / total) * 100;
    const width = Math.max(minWidth, Math.min(100 - left, rawWidth));
    return { left: `${left}%`, width: `${width}%` };
  };

  const handleDragStart = (event: DragEvent<HTMLDivElement>, task: AssistantTask) => {
    event.dataTransfer.setData('text/plain', task.id);
    event.dataTransfer.effectAllowed = 'move';
    setDraggingTask(task.id);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>, roleId: string) => {
    event.preventDefault();
    const taskId = event.dataTransfer.getData('text/plain') || draggingTask;
    setDragOverRole(null);
    setDraggingTask(null);
    if (taskId) onAssign(taskId, roleId);
  };

  const assignedIds = new Set(plan.roles.flatMap((role) => role.taskIds));
  const orderedTasks = [
    ...plan.roles.flatMap((role) => roleTasks(plan, role.id)),
    ...plan.tasks.filter((task) => !assignedIds.has(task.id)),
  ];
  const sortedTasks = [...orderedTasks].sort(
    (a, b) =>
      a.startOffsetMinutes - b.startOffsetMinutes ||
      roleName(a.roleId).localeCompare(roleName(b.roleId)) ||
      a.title.localeCompare(b.title),
  );
  const roleRows = plan.roles.map((role, roleIndex) => {
    const tasks = roleTasks(plan, role.id);
    const rowLayout = layoutTimelineRows(
      tasks.map((task) => ({
        id: task.id,
        startMinutes: task.startOffsetMinutes,
        endMinutes: taskEndOffset(task),
      })),
    );
    const handoffWaits = deriveLaneWaits(plan, role.id).filter(
      (wait) => wait.reason === 'handoff',
    );
    const taskStates = new Map(
      tasks.map((task) => [
        task.id,
        {
          activity: taskScheduleActivity(task, tasks),
          waitActivity: taskWaitActivity(task, tasks),
        },
      ]),
    );
    const deliveries = plan.handoffs.filter((handoff) => handoff.fromRoleId === role.id);
    return {
      role,
      tasks,
      taskStates,
      rowLayout,
      handoffWaits,
      deliveries,
      tone: (roleIndex % 5) + 1,
      height: rowLayout.rowCount * 46 + 8,
    };
  });
  const roleTaskLists = new Map(plan.roles.map((role) => [role.id, roleTasks(plan, role.id)]));

  return (
    <div className="plan-timeline">
      <div className="plan-timeline-toolbar">
        <span className="fine-print">
          Zeiten beziehen sich auf den Kochstart. Aufgaben lassen sich per Ziehen oder Auswahl einer Rolle zuweisen;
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
                const left = (tick.value / total) * 100;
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
                      <span className="plan-tick-label">
                        {tick.value === 0 ? '0' : formatMinutes(Math.round(tick.value))}
                      </span>
                    ) : null}
                  </span>
                );
              })}
            </div>

            {roleRows.map(({ role, tasks, taskStates, rowLayout, handoffWaits, deliveries, height }) => (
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
                {handoffWaits.map((wait) => (
                  <span
                    key={wait.id}
                    className={`plan-lane-wait-handoff plan-lane-wait-${wait.activity}`}
                    style={spanStyle(wait.startMinutes, wait.endMinutes, 1.5)}
                    title={`${wait.label} · ${wait.activity === 'blocked' ? 'blockiert' : 'frei'} · ${offsetLabel(wait.startMinutes)} bis ${offsetLabel(wait.endMinutes)}`}
                  />
                ))}
                {tasks.map((task) => {
                  const start = task.startOffsetMinutes;
                  const end = taskEndOffset(task);
                  const span = Math.max(taskSpanMinutes(task), 0);
                  const active = taskActiveMinutes(task);
                  const wait = taskWaitMinutes(task);
                  const taskState = taskStates.get(task.id);
                  const activity = taskState?.activity ?? 'busy';
                  const waitActivity = taskState?.waitActivity;
                  const activePercent = span > 0 ? (active / span) * 100 : 100;
                  const waitPercent = span > 0 ? (wait / span) * 100 : 0;
                  const hasSubsteps = Boolean(task.substeps && task.substeps.length > 0);
                  const collapsed = collapsedGroups.has(task.id);
                  return (
                    <div
                      key={task.id}
                      className={`plan-lane-task${hasSubsteps ? ' plan-lane-task-group' : ` plan-lane-task-${activity}`}${hasSubsteps && collapsed ? ' plan-lane-task-collapsed' : ''}${draggingTask === task.id ? ' plan-lane-task-dragging' : ''}`}
                      style={{
                        ...spanStyle(start, end, hasSubsteps ? 6 : 3),
                        top: `${8 + (rowLayout.rows.get(task.id) ?? 0) * 46}px`,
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
                          onToggle={() => toggleGroup(task.id)}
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
                    style={{
                      left: `${Math.max(0, Math.min(100, (handoff.deadlineOffsetMinutes / total) * 100))}%`,
                    }}
                    title={`Liefern bis ${offsetLabel(handoff.deadlineOffsetMinutes)} an ${roleName(handoff.toRoleId)}: ${handoff.label}`}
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
          Ziehe eine Aufgabe in die Spur einer Rolle oder wähle die Rolle direkt. Jede Aufgabe zeigt Start,
          Ende und Lieferzeit an die nächste Person.
        </p>
        <ul className="plan-task-list">
          {sortedTasks.map((task) => {
            const phaseName = task.phaseId ? phaseNames?.get(task.phaseId) : undefined;
            const kindLabel =
              task.kind === 'preparation' ? 'Vorbereitung' : phaseName ?? 'Kochen';
            const activity = taskScheduleActivity(task, roleTaskLists.get(task.roleId) ?? [task]);
            const waitMinutes = taskWaitMinutes(task);
            const deliveries = deliveriesForTask(plan, task.id);
            const waitings = handoffsForTask(plan, task.id);
            return (
              <li className="plan-task-row" key={task.id}>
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
                    {kindLabel} · Start {offsetLabel(task.startOffsetMinutes)} · Ende{' '}
                    {offsetLabel(taskEndOffset(task))}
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
                  {deliveries.map((handoff) => (
                    <span className="plan-task-delivery" key={handoff.id}>
                      Liefern bis {offsetLabel(handoff.deadlineOffsetMinutes)} an{' '}
                      {roleName(handoff.toRoleId)}: {handoff.label}
                    </span>
                  ))}
                  {waitings.map((handoff) => (
                    <span className="plan-task-waiting" key={handoff.id}>
                      Wartet auf {roleName(handoff.fromRoleId)}: {handoff.label} · Lieferung bis{' '}
                      {offsetLabel(handoff.deadlineOffsetMinutes)}
                    </span>
                  ))}
                </div>
                <label className="plan-task-role">
                  <span className="fine-print">Rolle</span>
                  <select
                    className="select"
                    value={task.roleId}
                    onChange={(event) => onAssign(task.id, event.target.value)}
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
