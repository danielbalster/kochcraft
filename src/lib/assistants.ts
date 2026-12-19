import { compileRecipe, hasCompiler, isCompilerSelectionReady, resolveCompilerSelection } from './foodCompiler.ts';
import { preparationChecklist } from './prepRequirements.ts';
import { getSelectedEquipment, normalizeText, resolveStep } from './recipes.ts';
import { resolveSubRecipes } from './subRecipes.ts';
import type {
  AssistantHandoff,
  AssistantPlan,
  AssistantRole,
  AssistantScenario,
  AssistantTask,
  EquipmentItem,
  Recipe,
} from './types';

export const MIN_ASSISTANTS = 1;
export const MAX_ASSISTANTS = 6;
export const ASSISTANT_PLAN_VERSION = 1;

type TaskCategory = 'prep' | 'parallel' | 'oven' | 'sauce' | 'stove' | 'general';

const CATEGORY_NAMES: Partial<Record<TaskCategory, string>> = {
  prep: 'Vorbereitung',
  parallel: 'Beilage',
  oven: 'Ofen',
  sauce: 'Sauce',
};

const POOL_CATEGORIES: TaskCategory[] = ['prep', 'parallel', 'oven', 'sauce'];

const OVEN_EQUIPMENT = new Set(['backofen', 'ofen', 'airfryer', 'dampfgarer', 'mikrowelle', 'grill', 'pizzaofen']);
const STOVE_EQUIPMENT = new Set(['herd', 'topf', 'pfanne', 'plancha', 'fritteuse', 'grillpfanne', 'bratpfanne', 'kochfeld']);

export interface BuildAssistantPlanInput {
  recipe: Recipe;
  catalog?: EquipmentItem[];
  scenario: AssistantScenario;
}

export function clampAssistantCount(value: number): number {
  if (!Number.isFinite(value)) return MIN_ASSISTANTS;
  return Math.max(MIN_ASSISTANTS, Math.min(MAX_ASSISTANTS, Math.round(value)));
}

export function resolveAssistantRecipe(
  source: Recipe,
  recipesById: Map<string, Recipe>,
  scenario: AssistantScenario,
): Recipe {
  let resolved = source;
  if (hasCompiler(source)) {
    const selection = resolveCompilerSelection(source, scenario.compilerSelection);
    if (isCompilerSelectionReady(source, selection)) {
      resolved = compileRecipe(source, selection);
    }
  }
  return resolveSubRecipes(resolved, scenario.includedSubRecipes, recipesById);
}

function hasAnyEquipment(equipmentIds: string[], set: Set<string>): boolean {
  return equipmentIds.some((id) => set.has(id));
}

function classifyTask(task: AssistantTask, phaseName: string, isFinal: boolean): TaskCategory {
  if (isFinal) return 'general';
  if (task.kind === 'preparation') return 'prep';
  if (task.concurrent || task.backgroundTimer) return 'parallel';
  const text = normalizeText(`${task.title} ${task.instruction}`);
  if (task.phaseId && normalizeText(phaseName).includes('vorbereit')) return 'prep';
  if (/(sauce|sosse|dressing|marinade|dip|gewurz)/.test(text)) return 'sauce';
  if (hasAnyEquipment(task.equipmentIds, OVEN_EQUIPMENT)) return 'oven';
  if (hasAnyEquipment(task.equipmentIds, STOVE_EQUIPMENT)) return 'stove';
  if (
    task.equipmentIds.length > 0 &&
    hasAnyEquipment(task.equipmentIds, new Set(['messer', 'schneidebrett', 'schussel', 'reibe', 'sieb']))
  ) {
    return 'prep';
  }
  return 'general';
}

function totalDuration(tasks: AssistantTask[]): number {
  return tasks.reduce((sum, task) => sum + (task.durationMinutes ?? 0), 0);
}

function uniqueName(base: string, used: Set<string>): string {
  if (!used.has(base)) return base;
  let suffix = 2;
  while (used.has(`${base} ${suffix}`)) suffix += 1;
  return `${base} ${suffix}`;
}

function uniqueLaneName(base: string, lanes: LaneDraft[]): string {
  const names = new Set(lanes.map((lane) => lane.name));
  const clean = base.replace(/ \d+$/, '');
  let suffix = 2;
  let candidate = `${clean} ${suffix}`;
  while (names.has(candidate)) {
    suffix += 1;
    candidate = `${clean} ${suffix}`;
  }
  return candidate;
}

interface LaneDraft {
  name: string;
  category: TaskCategory;
  tasks: AssistantTask[];
}

function splitTasksBalanced(tasks: AssistantTask[]): [AssistantTask[], AssistantTask[]] {
  const sorted = [...tasks].sort(
    (a, b) => a.startOffsetMinutes - b.startOffsetMinutes || b.id.localeCompare(a.id),
  );
  const left: AssistantTask[] = [];
  const right: AssistantTask[] = [];
  let leftLoad = 0;
  let rightLoad = 0;
  for (const task of sorted) {
    if (leftLoad <= rightLoad) {
      left.push(task);
      leftLoad += task.durationMinutes ?? 1;
    } else {
      right.push(task);
      rightLoad += task.durationMinutes ?? 1;
    }
  }
  return [left, right];
}

function mergeLanes(lanes: LaneDraft[]): void {
  if (lanes.length <= 1) return;
  const ranked = lanes
    .map((lane, index) => ({ lane, index, duration: totalDuration(lane.tasks) }))
    .sort((a, b) => a.duration - b.duration || a.index - b.index);
  const first = ranked[0];
  const second = ranked[1];
  const keep = first.duration > second.duration ? first : second;
  const merged: LaneDraft = {
    name: keep.lane.name,
    category: keep.lane.category,
    tasks: [...first.lane.tasks, ...second.lane.tasks].sort(
      (a, b) => a.startOffsetMinutes - b.startOffsetMinutes || a.id.localeCompare(b.id),
    ),
  };
  const removeIndexes = new Set([first.index, second.index]);
  const next = lanes.filter((_, index) => !removeIndexes.has(index));
  next.splice(Math.min(first.index, second.index), 0, merged);
  lanes.splice(0, lanes.length, ...next);
}

function buildTasks(recipe: Recipe, catalog: EquipmentItem[], scenario: AssistantScenario): {
  tasks: AssistantTask[];
  finalPhaseId?: string;
  lastStepId?: string;
} {
  const selectedEquipment = getSelectedEquipment(recipe, scenario.equipmentIds);
  const checklist = preparationChecklist(recipe, catalog, selectedEquipment);
  const tasks: AssistantTask[] = [];

  for (const preparation of checklist) {
    tasks.push({
      id: `prep:${preparation.id}`,
      kind: 'preparation',
      sourceId: preparation.id,
      roleId: '',
      title: preparation.title,
      instruction: preparation.description ?? preparation.title,
      durationMinutes: preparation.durationMinutes,
      startOffsetMinutes: 0,
      ingredientIds: preparation.ingredientIds ?? [],
      equipmentIds: preparation.equipmentIds ?? [],
    });
  }

  const phaseCursors = new Map<string, number>();
  for (const phase of recipe.phases) phaseCursors.set(phase.id, phase.startMinute);
  let fallbackCursor = 0;

  for (const step of recipe.steps) {
    const resolved = resolveStep(step, selectedEquipment);
    const duration = resolved.durationMinutes ?? 0;
    const phase = recipe.phases.find((entry) => entry.id === step.phaseId);
    let startOffset = 0;
    if (phase) {
      const cursor = Math.max(phase.startMinute, phaseCursors.get(phase.id) ?? phase.startMinute);
      startOffset = cursor;
      phaseCursors.set(phase.id, cursor + duration);
    } else {
      startOffset = fallbackCursor;
      fallbackCursor += duration;
    }
    const ingredientForms: Record<string, string> = {};
    for (const ingredient of step.ingredients ?? []) {
      if (ingredient.form) ingredientForms[ingredient.id] = ingredient.form;
    }
    tasks.push({
      id: `step:${step.id}`,
      kind: 'step',
      sourceId: step.id,
      roleId: '',
      title: resolved.title,
      instruction: resolved.instruction,
      phaseId: step.phaseId,
      durationMinutes: resolved.durationMinutes,
      startOffsetMinutes: startOffset,
      ingredientIds: (step.ingredients ?? []).map((ingredient) => ingredient.id),
      ingredientForms: Object.keys(ingredientForms).length > 0 ? ingredientForms : undefined,
      equipmentIds: resolved.equipmentIds ?? [],
      equipmentState: resolved.equipmentState,
      backgroundTimer: step.backgroundTimer,
      alertText: step.alertText,
      nextHint: step.nextHint,
      concurrent: step.concurrent,
    });
  }

  const finalPhaseId =
    recipe.phases.length > 1
      ? recipe.phases[recipe.phases.length - 1].id
      : undefined;
  const lastStepId = recipe.steps.length > 0 ? `step:${recipe.steps[recipe.steps.length - 1].id}` : undefined;
  return { tasks, finalPhaseId, lastStepId };
}

export function buildAssistantPlan(input: BuildAssistantPlanInput): AssistantPlan {
  const { recipe, catalog = [], scenario } = input;
  const assistantCount = clampAssistantCount(scenario.assistantCount);
  const normalizedScenario: AssistantScenario = {
    ...scenario,
    recipeId: recipe.id,
    assistantCount,
  };
  const { tasks, finalPhaseId, lastStepId } = buildTasks(recipe, catalog, normalizedScenario);
  const phaseNames = new Map(recipe.phases.map((phase) => [phase.id, phase.name]));
  const finalPhaseNameMatch = recipe.phases.length > 1 && /(fertig|servier|anricht)/i.test(recipe.phases[recipe.phases.length - 1].name);

  const chefTasks: AssistantTask[] = [];
  const buckets = new Map<TaskCategory, AssistantTask[]>();
  for (const category of POOL_CATEGORIES) buckets.set(category, []);

  const finalTaskIds = new Set<string>();
  for (const task of tasks) {
    const phaseName = task.phaseId ? phaseNames.get(task.phaseId) ?? '' : '';
    const isFinalStep =
      task.kind === 'step' &&
      (task.phaseId
        ? (finalPhaseId !== undefined && task.phaseId === finalPhaseId) ||
          (finalPhaseNameMatch && task.phaseId === recipe.phases[recipe.phases.length - 1].id)
        : task.id === lastStepId);
    if (isFinalStep && !/(vorbereit)/i.test(phaseName)) {
      finalTaskIds.add(task.id);
    }
    const category = classifyTask(task, phaseName, finalTaskIds.has(task.id));
    if (!finalTaskIds.has(task.id) && POOL_CATEGORIES.includes(category)) {
      buckets.get(category)!.push(task);
    } else {
      chefTasks.push(task);
    }
  }

  const lanes: LaneDraft[] = [];
  for (const category of POOL_CATEGORIES) {
    const laneTasks = buckets.get(category) ?? [];
    if (laneTasks.length === 0) continue;
    lanes.push({ name: CATEGORY_NAMES[category] ?? 'Assistenz', category, tasks: laneTasks });
  }

  while (lanes.length > assistantCount) {
    mergeLanes(lanes);
  }

  const movableChefTasks = () =>
    chefTasks.filter((task) => !finalTaskIds.has(task.id));

  while (lanes.length < assistantCount) {
    const splittable = lanes
      .map((lane, index) => ({ lane, index, duration: totalDuration(lane.tasks) }))
      .filter((entry) => entry.lane.tasks.length > 1)
      .sort((a, b) => b.duration - a.duration || b.lane.tasks.length - a.lane.tasks.length || a.index - b.index)[0];
    if (splittable) {
      const [left, right] = splitTasksBalanced(splittable.lane.tasks);
      const newName = uniqueLaneName(splittable.lane.name, lanes);
      splittable.lane.tasks = left;
      lanes.push({ name: newName, category: splittable.lane.category, tasks: right });
      continue;
    }
    const movable = movableChefTasks().sort(
      (a, b) => (b.durationMinutes ?? 0) - (a.durationMinutes ?? 0) || a.id.localeCompare(b.id),
    );
    const moved = movable[0];
    const newName = uniqueName(`Assistenz ${lanes.length + 1}`, new Set(lanes.map((lane) => lane.name)));
    if (moved) {
      chefTasks.splice(chefTasks.indexOf(moved), 1);
      lanes.push({ name: newName, category: 'general', tasks: [moved] });
    } else {
      lanes.push({ name: newName, category: 'general', tasks: [] });
    }
  }

  const chefRole: AssistantRole = { id: 'chef', name: 'Chef', kind: 'chef', taskIds: [] };
  const roles: AssistantRole[] = [chefRole];
  const usedNames = new Set<string>(['Chef']);
  for (let index = 0; index < lanes.length; index += 1) {
    const name = uniqueName(lanes[index].name, usedNames);
    usedNames.add(name);
    roles.push({
      id: `assist-${index + 1}`,
      name,
      kind: 'assistant',
      taskIds: [],
    });
  }

  for (const task of chefTasks) task.roleId = 'chef';
  lanes.forEach((lane, index) => {
    const roleId = `assist-${index + 1}`;
    for (const task of lane.tasks) task.roleId = roleId;
  });

  const taskOrder = new Map(tasks.map((task, index) => [task.id, index]));

  for (const role of roles) {
    const roleTaskList = tasks.filter((task) => task.roleId === role.id);
    const prepTasks = roleTaskList.filter((task) => task.kind === 'preparation');
    let prepCursor = 0;
    for (const prep of prepTasks) {
      prep.startOffsetMinutes = prepCursor;
      prepCursor += prep.durationMinutes ?? 0;
    }
  }

  const ingredientNames = new Map(recipe.ingredients.map((ingredient) => [ingredient.id, ingredient.name]));
  const handoffs = deriveHandoffs(tasks, roles, ingredientNames);
  sortRoleTaskIds(roles, tasks, taskOrder);

  return {
    version: ASSISTANT_PLAN_VERSION,
    ...normalizedScenario,
    roles,
    tasks,
    handoffs,
  };
}

export function deriveHandoffs(
  tasks: AssistantTask[],
  roles: AssistantRole[],
  ingredientNames: Map<string, string>,
): AssistantHandoff[] {
  const roleLookup = new Map(roles.map((role) => [role.id, role]));
  const order = new Map(tasks.map((task, index) => [task.id, index]));
  const producers = new Map<string, AssistantTask[]>();
  for (const task of tasks) {
    if (task.kind !== 'preparation') continue;
    for (const ingredientId of task.ingredientIds) {
      const list = producers.get(ingredientId) ?? [];
      list.push(task);
      producers.set(ingredientId, list);
    }
  }

  const handoffMap = new Map<
    string,
    { fromTask: AssistantTask; toTask: AssistantTask; ingredientIds: string[] }
  >();
  const stepTasks = tasks
    .filter((task) => task.kind === 'step')
    .sort(
      (a, b) =>
        a.startOffsetMinutes - b.startOffsetMinutes ||
        (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
    );
  for (const step of stepTasks) {
    for (const ingredientId of step.ingredientIds) {
      const producing = producers.get(ingredientId) ?? [];
      for (const producer of producing) {
        if (producer.roleId === step.roleId) continue;
        const key = `${producer.id}->${step.id}`;
        const existing = handoffMap.get(key);
        if (existing) {
          if (!existing.ingredientIds.includes(ingredientId)) existing.ingredientIds.push(ingredientId);
        } else {
          handoffMap.set(key, { fromTask: producer, toTask: step, ingredientIds: [ingredientId] });
        }
      }
    }
  }

  return Array.from(handoffMap.entries())
    .map(([key, entry]) => {
      const fromRole = roleLookup.get(entry.fromTask.roleId);
      const names = entry.ingredientIds
        .map((id) => ingredientNames.get(id) ?? id)
        .filter((name, index, list) => list.indexOf(name) === index);
      const nameLabel = names.length > 2 ? `${names.slice(0, 2).join(', ')} u. a.` : names.join(', ');
      const fromEnd = entry.fromTask.startOffsetMinutes + (entry.fromTask.durationMinutes ?? 0);
      return {
        id: `handoff:${key}`,
        fromRoleId: entry.fromTask.roleId,
        toRoleId: entry.toTask.roleId,
        fromTaskId: entry.fromTask.id,
        toTaskId: entry.toTask.id,
        label: `${nameLabel} von ${fromRole?.name ?? 'Assistenz'}`,
        deadlineOffsetMinutes: Math.max(fromEnd, entry.toTask.startOffsetMinutes),
        ingredientIds: [...entry.ingredientIds],
      };
    })
    .sort((a, b) => a.deadlineOffsetMinutes - b.deadlineOffsetMinutes || a.id.localeCompare(b.id));
}

function sortRoleTaskIds(
  roles: AssistantRole[],
  tasks: AssistantTask[],
  order: Map<string, number>,
): void {
  for (const role of roles) {
    const ids = new Set(role.taskIds);
    const roleTaskList = tasks.filter((task) => ids.has(task.id) || task.roleId === role.id);
    role.taskIds = roleTaskList
      .sort(
        (a, b) =>
          a.startOffsetMinutes - b.startOffsetMinutes ||
          (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
      )
      .map((task) => task.id);
  }
}

export function applyRolePlan(
  plan: AssistantPlan,
  roles: Array<Pick<AssistantRole, 'id' | 'name' | 'kind' | 'taskIds'>>,
  ingredientNames: Map<string, string>,
): AssistantPlan {
  const tasks = plan.tasks.map((task) => ({ ...task }));
  const known = new Set(tasks.map((task) => task.id));
  const assigned = new Set<string>();
  const nextRoles: AssistantRole[] = roles.map((role) => ({
    id: role.id,
    name: role.name,
    kind: role.kind,
    taskIds: role.taskIds.filter((id) => {
      if (!known.has(id) || assigned.has(id)) return false;
      assigned.add(id);
      return true;
    }),
  }));
  let chef = nextRoles.find((role) => role.id === 'chef' || role.kind === 'chef');
  if (!chef) {
    chef = { id: 'chef', name: 'Chef', kind: 'chef', taskIds: [] };
    nextRoles.unshift(chef);
  }
  for (const task of tasks) {
    if (assigned.has(task.id)) continue;
    chef.taskIds.push(task.id);
    assigned.add(task.id);
  }
  const roleForTask = new Map<string, string>();
  for (const role of nextRoles) {
    for (const taskId of role.taskIds) roleForTask.set(taskId, role.id);
  }
  for (const task of tasks) {
    task.roleId = roleForTask.get(task.id) ?? chef.id;
  }
  for (const role of nextRoles) {
    const prepTasks = role.taskIds
      .map((id) => tasks.find((task) => task.id === id))
      .filter((task): task is AssistantTask => Boolean(task && task.kind === 'preparation'));
    let prepCursor = 0;
    for (const prep of prepTasks) {
      prep.startOffsetMinutes = prepCursor;
      prepCursor += prep.durationMinutes ?? 0;
    }
  }
  const order = new Map(tasks.map((task, index) => [task.id, index]));
  for (const role of nextRoles) {
    const ids = new Set(role.taskIds);
    role.taskIds = tasks
      .filter((task) => ids.has(task.id))
      .sort(
        (a, b) =>
          a.startOffsetMinutes - b.startOffsetMinutes ||
          (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
      )
      .map((task) => task.id);
  }
  const handoffs = deriveHandoffs(tasks, nextRoles, ingredientNames);
  return { ...plan, roles: nextRoles, tasks, handoffs };
}

export function roleById(plan: AssistantPlan, roleId: string): AssistantRole | undefined {
  return plan.roles.find((role) => role.id === roleId);
}

export function taskById(plan: AssistantPlan, taskId: string): AssistantTask | undefined {
  return plan.tasks.find((task) => task.id === taskId);
}

export function roleTasks(plan: AssistantPlan, roleId: string): AssistantTask[] {
  const role = roleById(plan, roleId);
  if (!role) return [];
  const map = new Map(plan.tasks.map((task) => [task.id, task]));
  return role.taskIds.map((id) => map.get(id)).filter((task): task is AssistantTask => Boolean(task));
}

export function roleTotalMinutes(plan: AssistantPlan, roleId: string): number {
  return totalDuration(roleTasks(plan, roleId));
}

export function taskEndOffset(task: AssistantTask): number {
  return task.startOffsetMinutes + (task.durationMinutes ?? 0);
}

export function planDurationMinutes(plan: AssistantPlan): number {
  return plan.tasks.reduce((max, task) => Math.max(max, taskEndOffset(task)), 0);
}

export function handoffsForRole(plan: AssistantPlan, roleId: string): AssistantHandoff[] {
  return plan.handoffs.filter((handoff) => handoff.toRoleId === roleId);
}

export function deliveriesForRole(plan: AssistantPlan, roleId: string): AssistantHandoff[] {
  return plan.handoffs.filter((handoff) => handoff.fromRoleId === roleId);
}

export function handoffsForTask(plan: AssistantPlan, taskId: string): AssistantHandoff[] {
  return plan.handoffs.filter((handoff) => handoff.toTaskId === taskId);
}

export function deliveriesForTask(plan: AssistantPlan, taskId: string): AssistantHandoff[] {
  return plan.handoffs.filter((handoff) => handoff.fromTaskId === taskId);
}
