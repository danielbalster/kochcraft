import { equipmentName, getSelectedEquipment } from './recipes.ts';
import type {
  EquipmentItem,
  Phase,
  PreparationTask,
  Recipe,
  RecipeEquipment,
} from './types';

export const PREPARATION_HOUSEWORK_THRESHOLD_MINUTES = 60;

export function effectiveHeatUpMinutes(
  entry: RecipeEquipment,
  catalogItem?: EquipmentItem,
): number | undefined {
  const value = entry.heatUpMinutes !== undefined ? entry.heatUpMinutes : catalogItem?.heatUpMinutes;
  if (value === undefined || !Number.isFinite(value) || value <= 0) return undefined;
  return value;
}

export function ingredientPrepTasks(recipe: Recipe): PreparationTask[] {
  const tasks: PreparationTask[] = [];
  for (const ingredient of recipe.ingredients) {
    const requirement = ingredient.prepRequirement;
    if (!requirement) continue;
    const label = requirement.label?.trim();
    if (!label) continue;
    tasks.push({
      id: `ingredient-prep:${ingredient.id}`,
      title: `${ingredient.name}: ${label}`,
      description: requirement.description,
      durationMinutes: requirement.durationMinutes,
      ingredientIds: [ingredient.id],
    });
  }
  return tasks;
}

export function heatUpTasks(
  recipe: Recipe,
  catalog: EquipmentItem[] = [],
  selectedEquipmentIds?: string[],
): PreparationTask[] {
  const selected = new Set(selectedEquipmentIds ?? getSelectedEquipment(recipe));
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
    tasks.push({
      id: `heatup:${entry.id}`,
      title: `${equipmentName(catalog, entry.id)} vorheizen`,
      durationMinutes: minutes,
      equipmentIds: [entry.id],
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
  return [
    ...heatUpTasks(recipe, catalog, selectedEquipmentIds),
    ...recipe.preparation,
    ...ingredientPrepTasks(recipe),
  ];
}

export function effectiveLeadTimeMinutes(
  recipe: Recipe,
  catalog: EquipmentItem[] = [],
  selectedEquipmentIds?: string[],
): number {
  let lead = Math.max(0, recipe.leadTimeMinutes);
  for (const task of advanceTasks(recipe, catalog, selectedEquipmentIds)) {
    lead = Math.max(lead, task.durationMinutes ?? 0);
  }
  for (const task of recipe.preparation) {
    const duration = task.durationMinutes ?? 0;
    if (duration >= PREPARATION_HOUSEWORK_THRESHOLD_MINUTES) {
      lead = Math.max(lead, duration);
    }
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
): { phases: Phase[]; totalMinutes: number } {
  if (leadMinutes <= 0) {
    return { phases: recipe.phases, totalMinutes: recipe.totalMinutes };
  }
  const leadPhases: Phase[] = advance
    .filter((task) => (task.durationMinutes ?? 0) > 0)
    .map((task) => ({
      id: `lead:${task.id}`,
      name: task.title,
      startMinute: Math.max(0, leadMinutes - (task.durationMinutes ?? 0)),
      durationMinutes: task.durationMinutes ?? 0,
    }));
  const shifted = recipe.phases.map((phase) => ({
    ...phase,
    startMinute: phase.startMinute + leadMinutes,
  }));
  return {
    phases: [...leadPhases, ...shifted],
    totalMinutes: leadMinutes + recipe.totalMinutes,
  };
}
