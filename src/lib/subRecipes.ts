import { effectiveLeadTimeMinutes } from './prepRequirements.ts';
import type {
  CookingStep,
  Ingredient,
  Phase,
  PreparationTask,
  Recipe,
  RecipeEquipment,
} from './types';

export const SUB_RECIPE_TAG = 'Basisrezepte';

export interface SubRecipeReference {
  ingredient: Ingredient;
  target?: Recipe;
  included: boolean;
}

export function isSubRecipe(recipe: Recipe): boolean {
  return recipe.tags.includes(SUB_RECIPE_TAG);
}

export function subRecipeIngredients(recipe: Recipe): Ingredient[] {
  return recipe.ingredients.filter((ingredient) => Boolean(ingredient.subRecipeId));
}

export function collectSubRecipeIds(recipe: Recipe): string[] {
  const ids = new Set<string>();
  for (const ingredient of recipe.ingredients) {
    if (ingredient.subRecipeId) ids.add(ingredient.subRecipeId);
  }
  for (const slot of recipe.compiler?.slots ?? []) {
    for (const option of slot.options) {
      for (const ingredient of option.ingredients ?? []) {
        if (ingredient.subRecipeId) ids.add(ingredient.subRecipeId);
      }
    }
  }
  return Array.from(ids);
}

export function findSubRecipeCycle(startId: string, recipesById: Map<string, Recipe>): string[] | null {
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const stack: string[] = [];

  const visit = (id: string): string[] | null => {
    if (visiting.has(id)) {
      const start = stack.indexOf(id);
      return [...stack.slice(Math.max(0, start)), id];
    }
    if (visited.has(id)) return null;
    const recipe = recipesById.get(id);
    if (!recipe) return null;
    visiting.add(id);
    stack.push(id);
    for (const reference of collectSubRecipeIds(recipe)) {
      const cycle = visit(reference);
      if (cycle) return cycle;
    }
    stack.pop();
    visiting.delete(id);
    visited.add(id);
    return null;
  };

  return visit(startId);
}

interface ResolveContext {
  included: Set<string>;
  recipesById: Map<string, Recipe>;
}

interface ResolvedNode {
  ingredients: Ingredient[];
  equipment: RecipeEquipment[];
  preparation: PreparationTask[];
  phases: Phase[];
  steps: CookingStep[];
  totalMinutes: number;
  leadTimeMinutes: number;
}

function roundAmount(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function cloneIngredient(ingredient: Ingredient, id: string, scale: number, idPrefix: string): Ingredient {
  const requirement = ingredient.prepRequirement ? { ...ingredient.prepRequirement } : undefined;
  if (requirement?.beforeStepId && idPrefix) {
    requirement.beforeStepId = `${idPrefix}${requirement.beforeStepId}`;
  }
  const copy: Ingredient = {
    ...ingredient,
    id,
    alternatives: ingredient.alternatives ? [...ingredient.alternatives] : undefined,
    prepRequirement: requirement,
  };
  if (ingredient.amount !== undefined) {
    copy.amount = roundAmount(ingredient.amount * scale);
  }
  return copy;
}

function mergeEquipment(base: RecipeEquipment[], additions: RecipeEquipment[]): RecipeEquipment[] {
  const next = base.map((item) => ({ ...item }));
  for (const addition of additions) {
    const existing = next.find((item) => item.id === addition.id);
    if (existing) {
      existing.mandatory = existing.mandatory || addition.mandatory;
      existing.heatUpMinutes = existing.heatUpMinutes ?? addition.heatUpMinutes;
      existing.beforeStepId = existing.beforeStepId ?? addition.beforeStepId;
    } else {
      next.push({ ...addition });
    }
  }
  return next;
}

function resolveNode(
  recipe: Recipe,
  context: ResolveContext,
  idPrefix: string,
  scale: number,
  labelPrefix: string,
  stack: string[],
): ResolvedNode {
  const ingredients: Ingredient[] = [];
  const blocks: ResolvedNode[] = [];
  const expandedRefs = new Set<string>();

  for (const ingredient of recipe.ingredients) {
    const fullId = `${idPrefix}${ingredient.id}`;
    const subRecipeId = ingredient.subRecipeId;
    if (subRecipeId && context.included.has(fullId)) {
      const target = context.recipesById.get(subRecipeId);
      if (target && target.id !== recipe.id && !stack.includes(target.id)) {
        const factor = (ingredient.amount ?? 1) * scale;
        const child = resolveNode(
          target,
          context,
          `${fullId}:`,
          factor,
          `${target.title}: `,
          [...stack, recipe.id],
        );
        ingredients.push(...child.ingredients);
        blocks.push(child);
        expandedRefs.add(ingredient.id);
        continue;
      }
    }
    ingredients.push(cloneIngredient(ingredient, fullId, scale, idPrefix));
  }

  const ownEnd = recipe.phases.length > 0
    ? recipe.phases.reduce((max, phase) => Math.max(max, phase.startMinute + phase.durationMinutes), 0)
    : recipe.totalMinutes;
  const blocksDuration = blocks.reduce((sum, block) => sum + block.totalMinutes, 0);

  const phases: Phase[] = [];
  let offset = 0;
  for (const block of blocks) {
    for (const phase of block.phases) {
      phases.push({ ...phase, startMinute: phase.startMinute + offset });
    }
    offset += block.totalMinutes;
  }
  for (const phase of recipe.phases) {
    phases.push({
      ...phase,
      id: `${idPrefix}${phase.id}`,
      name: `${labelPrefix}${phase.name}`,
      startMinute: phase.startMinute + blocksDuration,
    });
  }

  const steps: CookingStep[] = [];
  for (const block of blocks) steps.push(...block.steps);
  for (const step of recipe.steps) {
    steps.push({
      ...step,
      id: `${idPrefix}${step.id}`,
      phaseId: `${idPrefix}${step.phaseId}`,
      ingredients: step.ingredients
        ? step.ingredients
            .filter((use) => !expandedRefs.has(use.id))
            .map((use) => ({ ...use, id: `${idPrefix}${use.id}` }))
        : undefined,
      equipmentIds: step.equipmentIds ? [...step.equipmentIds] : undefined,
      dependsOnStepIds: step.dependsOnStepIds
        ? step.dependsOnStepIds.map((ref) => `${idPrefix}${ref}`)
        : undefined,
      dependsOnPreparationIds: step.dependsOnPreparationIds
        ? step.dependsOnPreparationIds.map((ref) => `${idPrefix}${ref}`)
        : undefined,
      tests: step.tests ? step.tests.map((test) => ({ ...test })) : undefined,
      variants: step.variants
        ? Object.fromEntries(
            Object.entries(step.variants).map(([key, variant]) => [
              key,
              {
                ...variant,
                tests: variant.tests ? variant.tests.map((test) => ({ ...test })) : undefined,
              },
            ]),
          )
        : undefined,
      backgroundTimer: step.backgroundTimer ? { ...step.backgroundTimer } : undefined,
    });
  }

  const preparation: PreparationTask[] = [];
  for (const block of blocks) preparation.push(...block.preparation);
  for (const task of recipe.preparation) {
    preparation.push({
      ...task,
      id: `${idPrefix}${task.id}`,
      title: `${labelPrefix}${task.title}`,
      ingredientIds: task.ingredientIds
        ? task.ingredientIds
            .filter((id) => !expandedRefs.has(id))
            .map((id) => `${idPrefix}${id}`)
        : undefined,
      equipmentIds: task.equipmentIds ? [...task.equipmentIds] : undefined,
      beforeStepId: task.beforeStepId ? `${idPrefix}${task.beforeStepId}` : undefined,
      dependsOnPreparationIds: task.dependsOnPreparationIds
        ? task.dependsOnPreparationIds.map((ref) => `${idPrefix}${ref}`)
        : undefined,
      tests: task.tests ? task.tests.map((test) => ({ ...test })) : undefined,
      subtasks: task.subtasks
        ? task.subtasks.map((subtask) => ({
            ...subtask,
            tests: subtask.tests ? subtask.tests.map((test) => ({ ...test })) : undefined,
          }))
        : undefined,
    });
  }

  let equipment: RecipeEquipment[] = recipe.equipment.map((item) => ({
    ...item,
    beforeStepId: item.beforeStepId ? `${idPrefix}${item.beforeStepId}` : undefined,
  }));
  for (const block of blocks) {
    equipment = mergeEquipment(equipment, block.equipment);
  }

  let leadTimeMinutes = effectiveLeadTimeMinutes({
    ...recipe,
    ingredients,
    equipment,
    phases,
    preparation,
    steps,
  });
  for (const block of blocks) {
    leadTimeMinutes = Math.max(leadTimeMinutes, block.leadTimeMinutes);
  }

  return {
    ingredients,
    equipment,
    preparation,
    phases,
    steps,
    totalMinutes: blocksDuration + ownEnd,
    leadTimeMinutes,
  };
}

export function resolveSubRecipes(
  recipe: Recipe,
  includedIngredientIds: string[] | undefined,
  recipesById: Map<string, Recipe>,
): Recipe {
  const included = new Set(includedIngredientIds ?? []);
  if (included.size === 0) return recipe;

  const hasValidInclusion = recipe.ingredients.some((ingredient) => {
    if (!ingredient.subRecipeId || !included.has(ingredient.id)) return false;
    const target = recipesById.get(ingredient.subRecipeId);
    return Boolean(target && target.id !== recipe.id);
  });
  if (!hasValidInclusion) return recipe;

  const resolved = resolveNode(recipe, { included, recipesById }, '', 1, '', [recipe.id]);
  return {
    ...recipe,
    images: [...recipe.images],
    videos: recipe.videos ? [...recipe.videos] : undefined,
    seasons: [...recipe.seasons],
    tags: [...recipe.tags],
    ingredients: resolved.ingredients,
    equipment: resolved.equipment,
    phases: resolved.phases,
    preparation: resolved.preparation,
    steps: resolved.steps,
    totalMinutes: resolved.totalMinutes,
    leadTimeMinutes: resolved.leadTimeMinutes,
  };
}
