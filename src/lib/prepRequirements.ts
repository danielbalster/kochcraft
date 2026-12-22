import {
  adaptTextToEquipmentReplacements,
  equipmentName,
  getSelectedEquipment,
  mapEquipmentIdsWithReplacements,
  recipeEquipmentReplacements,
  resolveRecipePhases,
  resolveRecipeSteps,
  resolveRecipeTotalMinutes,
  stepStartOffsets,
} from './recipes.ts';
import type {
  CookingStep,
  EquipmentItem,
  Phase,
  PreparationTask,
  Recipe,
  RecipeEquipment,
} from './types';

export const PREPARATION_HOUSEWORK_THRESHOLD_MINUTES = 60;

export function isEquipmentHeatUpTask(task: {
  title: string;
  description?: string;
  instruction?: string;
}): boolean {
  const text = `${task.title} ${task.description ?? ''} ${task.instruction ?? ''}`.toLowerCase();
  return /vorheiz|aufheiz/.test(text);
}

export function effectiveHeatUpMinutes(
  entry: RecipeEquipment,
  catalogItem?: EquipmentItem,
): number | undefined {
  const value = entry.heatUpMinutes !== undefined ? entry.heatUpMinutes : catalogItem?.heatUpMinutes;
  if (value === undefined || !Number.isFinite(value) || value <= 0) return undefined;
  return value;
}

export function firstStepUsingEquipment(
  recipe: Recipe,
  equipmentId: string,
  selectedEquipmentIds?: string[],
  catalog: EquipmentItem[] = [],
): string | undefined {
  const selected = selectedEquipmentIds ?? [equipmentId];
  for (const step of resolveRecipeSteps(recipe, selected, catalog)) {
    if (step.equipmentIds?.includes(equipmentId)) return step.id;
    if (step.variants && Object.prototype.hasOwnProperty.call(step.variants, equipmentId)) {
      return step.id;
    }
  }
  return undefined;
}

export function firstStepUsingIngredient(recipe: Recipe, ingredientId: string): string | undefined {
  for (const step of recipe.steps) {
    if (step.ingredients?.some((entry) => entry.id === ingredientId)) return step.id;
  }
  return undefined;
}

export function prepTaskBeforeStepId(task: PreparationTask): string | undefined {
  const value = task.beforeStepId?.trim();
  return value ? value : undefined;
}

export function prepTaskTargetStartMinutes(
  recipe: Recipe,
  task: PreparationTask,
  offsets?: Map<string, number>,
): number {
  const beforeStepId = prepTaskBeforeStepId(task);
  if (!beforeStepId) return 0;
  const map = offsets ?? stepStartOffsets(recipe);
  return map.get(beforeStepId) ?? 0;
}

export function prepTaskTargetStep(recipe: Recipe, task: PreparationTask): CookingStep | undefined {
  const beforeStepId = prepTaskBeforeStepId(task);
  if (!beforeStepId) return undefined;
  return recipe.steps.find((step) => step.id === beforeStepId);
}

export interface AdvanceTaskTiming {
  targetStartMinutes: number;
  startMinutes: number;
  endMinutes: number;
}

export function advanceTaskTiming(
  recipe: Recipe,
  task: PreparationTask,
  offsets?: Map<string, number>,
): AdvanceTaskTiming {
  const duration = Math.max(0, task.durationMinutes ?? 0);
  const targetStartMinutes = prepTaskTargetStartMinutes(recipe, task, offsets);
  return {
    targetStartMinutes,
    startMinutes: targetStartMinutes - duration,
    endMinutes: targetStartMinutes,
  };
}

export function ingredientPrepTasks(recipe: Recipe): PreparationTask[] {
  const tasks: PreparationTask[] = [];
  for (const ingredient of recipe.ingredients) {
    const requirement = ingredient.prepRequirement;
    if (!requirement) continue;
    const label = requirement.label?.trim();
    if (!label) continue;
    const beforeStepId =
      requirement.beforeStepId?.trim() || firstStepUsingIngredient(recipe, ingredient.id);
    tasks.push({
      id: `ingredient-prep:${ingredient.id}`,
      title: `${ingredient.name}: ${label}`,
      description: requirement.description,
      durationMinutes: requirement.durationMinutes,
      ...(requirement.activity ? { activity: requirement.activity } : {}),
      ingredientIds: [ingredient.id],
      ...(beforeStepId ? { beforeStepId } : {}),
    });
  }
  return tasks;
}

export function heatUpTasks(
  recipe: Recipe,
  catalog: EquipmentItem[] = [],
  selectedEquipmentIds?: string[],
): PreparationTask[] {
  const selectedList = selectedEquipmentIds ?? getSelectedEquipment(recipe, undefined, catalog);
  const selected = new Set(selectedList);
  const catalogById = new Map(catalog.map((item) => [item.id, item]));
  const explicitHeatUps = new Set<string>();
  for (const task of recipe.preparation) {
    const title = task.title.toLowerCase();
    if (!title.includes('vorheiz') && !title.includes('aufheiz')) continue;
    for (const equipmentId of task.equipmentIds ?? []) explicitHeatUps.add(equipmentId);
  }
  const tasks: PreparationTask[] = [];
  for (const entry of recipe.equipment) {
    if (!selected.has(entry.id)) continue;
    if (explicitHeatUps.has(entry.id)) continue;
    const minutes = effectiveHeatUpMinutes(entry, catalogById.get(entry.id));
    if (minutes === undefined) continue;
    const beforeStepId =
      entry.beforeStepId?.trim() || firstStepUsingEquipment(recipe, entry.id, selectedList, catalog);
    tasks.push({
      id: `heatup:${entry.id}`,
      title: `${equipmentName(catalog, entry.id)} vorheizen`,
      durationMinutes: minutes,
      activity: 'waiting',
      equipmentIds: [entry.id],
      ...(beforeStepId ? { beforeStepId } : {}),
    });
  }
  const declaredIds = new Set(recipe.equipment.map((entry) => entry.id));
  for (const equipmentId of selectedList) {
    if (declaredIds.has(equipmentId) || explicitHeatUps.has(equipmentId)) continue;
    const catalogItem = catalogById.get(equipmentId);
    const minutes = effectiveHeatUpMinutes({ id: equipmentId, mandatory: false }, catalogItem);
    if (minutes === undefined) continue;
    const beforeStepId = firstStepUsingEquipment(recipe, equipmentId, selectedList, catalog);
    if (!beforeStepId) continue;
    tasks.push({
      id: `heatup:${equipmentId}`,
      title: `${equipmentName(catalog, equipmentId)} vorheizen`,
      durationMinutes: minutes,
      activity: 'waiting',
      equipmentIds: [equipmentId],
      beforeStepId,
    });
  }
  return tasks;
}

export function advanceTasks(
  recipe: Recipe,
  catalog: EquipmentItem[] = [],
  selectedEquipmentIds?: string[],
): PreparationTask[] {
  return [...heatUpTasks(recipe, catalog, selectedEquipmentIds), ...ingredientPrepTasks(recipe)];
}

export function preparationChecklist(
  recipe: Recipe,
  catalog: EquipmentItem[] = [],
  selectedEquipmentIds?: string[],
): PreparationTask[] {
  const selected = selectedEquipmentIds ?? getSelectedEquipment(recipe, undefined, catalog);
  const rawSelected = getSelectedEquipment(recipe, selected);
  const replacements = recipeEquipmentReplacements(recipe, catalog, rawSelected);
  const adaptTask = (task: PreparationTask): PreparationTask => {
    if (replacements.size === 0) return task;
    return {
      ...task,
      title: adaptTextToEquipmentReplacements(task.title, replacements, catalog),
      description: task.description
        ? adaptTextToEquipmentReplacements(task.description, replacements, catalog)
        : undefined,
      equipmentIds: mapEquipmentIdsWithReplacements(task.equipmentIds, replacements),
      subtasks: task.subtasks?.map((subtask) => ({
        ...subtask,
        title: adaptTextToEquipmentReplacements(subtask.title, replacements, catalog),
        description: subtask.description
          ? adaptTextToEquipmentReplacements(subtask.description, replacements, catalog)
          : undefined,
        equipmentIds: mapEquipmentIdsWithReplacements(subtask.equipmentIds, replacements),
      })),
    };
  };
  const normalizeHeatTaskTarget = (task: PreparationTask): PreparationTask => {
    if (task.beforeStepId?.trim() || !isEquipmentHeatUpTask(task)) return task;
    for (const equipmentId of task.equipmentIds ?? []) {
      const stepId = firstStepUsingEquipment(recipe, equipmentId, selected, catalog);
      if (stepId) return { ...task, beforeStepId: stepId };
    }
    return task;
  };
  return [
    ...heatUpTasks(recipe, catalog, selected),
    ...recipe.preparation.map(normalizeHeatTaskTarget),
    ...ingredientPrepTasks(recipe),
  ].map(adaptTask);
}

export function effectiveLeadTimeMinutes(
  recipe: Recipe,
  catalog: EquipmentItem[] = [],
  selectedEquipmentIds?: string[],
): number {
  const offsets = stepStartOffsets(recipe, selectedEquipmentIds, catalog);
  let lead = Math.max(0, recipe.leadTimeMinutes);
  for (const task of leadTimeTasks(recipe, catalog, selectedEquipmentIds)) {
    const duration = task.durationMinutes ?? 0;
    if (duration <= 0) continue;
    const target = prepTaskTargetStartMinutes(recipe, task, offsets);
    lead = Math.max(lead, Math.max(0, duration - target));
  }
  return lead;
}

export function leadTimeTasks(
  recipe: Recipe,
  catalog: EquipmentItem[] = [],
  selectedEquipmentIds?: string[],
): PreparationTask[] {
  return preparationChecklist(recipe, catalog, selectedEquipmentIds).filter((task) => {
    const duration = task.durationMinutes ?? 0;
    if (duration <= 0) return false;
    if (task.id.startsWith('heatup:') || task.id.startsWith('ingredient-prep:')) return true;
    return duration >= PREPARATION_HOUSEWORK_THRESHOLD_MINUTES;
  });
}

export function flowPhasesWithLead(
  recipe: Recipe,
  advance: PreparationTask[],
  leadMinutes: number,
  selectedEquipmentIds?: string[],
  catalog: EquipmentItem[] = [],
): { phases: Phase[]; totalMinutes: number } {
  const offsets = stepStartOffsets(recipe, selectedEquipmentIds, catalog);
  const basePhases = resolveRecipePhases(recipe, selectedEquipmentIds);
  const baseTotalMinutes = resolveRecipeTotalMinutes(recipe, selectedEquipmentIds);
  const leadPhases: Phase[] = advance
    .filter((task) => (task.durationMinutes ?? 0) > 0)
    .map((task) => {
      const timing = advanceTaskTiming(recipe, task, offsets);
      return {
        id: `lead:${task.id}`,
        name: task.title,
        startMinute: Math.max(0, leadMinutes + timing.startMinutes),
        durationMinutes: task.durationMinutes ?? 0,
      };
    });
  if (leadMinutes <= 0 && leadPhases.length === 0) {
    return { phases: basePhases, totalMinutes: baseTotalMinutes };
  }
  const shifted = basePhases.map((phase) => ({
    ...phase,
    startMinute: phase.startMinute + leadMinutes,
  }));
  const totalMinutes = Math.max(
    leadMinutes + baseTotalMinutes,
    ...leadPhases.map((phase) => phase.startMinute + phase.durationMinutes),
  );
  return {
    phases: [...leadPhases, ...shifted],
    totalMinutes,
  };
}
