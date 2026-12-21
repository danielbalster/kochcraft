import { effectiveLeadTimeMinutes } from './prepRequirements.ts';
import type {
  CompilerOption,
  CompilerOptionStep,
  CompilerPreset,
  CompilerSlot,
  CookingStep,
  Ingredient,
  Phase,
  PreparationTask,
  Recipe,
  RecipeEquipment,
} from './types';

export type CompilerSelection = Record<string, string[]>;

export interface CompilerSummary {
  ingredientCount: number;
  mandatoryEquipmentCount: number;
  preparationCount: number;
  stepCount: number;
  totalMinutes: number;
  leadTimeMinutes: number;
}

export function hasCompiler(recipe: Recipe): boolean {
  return Boolean(recipe.compiler && recipe.compiler.slots.length > 0);
}

function validOptionIds(slot: CompilerSlot): Set<string> {
  return new Set(slot.options.map((option) => option.id));
}

function normalizeSlotSelection(slot: CompilerSlot, raw: string[]): string[] {
  const valid = validOptionIds(slot);
  let ids = Array.from(new Set(raw.filter((id) => valid.has(id))));
  if (slot.selection === 'single') {
    ids = ids.slice(0, 1);
  }
  if (slot.maxSelections !== undefined && slot.maxSelections >= 0) {
    ids = ids.slice(0, slot.maxSelections);
  }
  return ids;
}

export function defaultCompilerSelection(recipe: Recipe): CompilerSelection {
  const selection: CompilerSelection = {};
  if (!recipe.compiler) return selection;
  for (const slot of recipe.compiler.slots) {
    selection[slot.id] = normalizeSlotSelection(slot, slot.defaultOptionIds ?? []);
  }
  return selection;
}

export function resolveCompilerSelection(recipe: Recipe, stored?: CompilerSelection): CompilerSelection {
  const resolved: CompilerSelection = {};
  if (!recipe.compiler) return resolved;
  for (const slot of recipe.compiler.slots) {
    const hasStored = Boolean(stored && Object.prototype.hasOwnProperty.call(stored, slot.id));
    const raw = hasStored ? (stored?.[slot.id] ?? []) : (slot.defaultOptionIds ?? []);
    resolved[slot.id] = normalizeSlotSelection(slot, raw);
  }
  return resolved;
}

export function slotSelectionSatisfied(slot: CompilerSlot, optionIds: string[]): boolean {
  if (slot.selection === 'single') {
    if (slot.required && optionIds.length === 0) return false;
    return optionIds.length <= 1;
  }
  const minimum = slot.minSelections ?? 0;
  if (optionIds.length < minimum) return false;
  if (slot.maxSelections !== undefined && optionIds.length > slot.maxSelections) return false;
  return true;
}

export function missingRequiredSlots(recipe: Recipe, selection: CompilerSelection): CompilerSlot[] {
  if (!recipe.compiler) return [];
  return recipe.compiler.slots.filter(
    (slot) => !slotSelectionSatisfied(slot, selection[slot.id] ?? []),
  );
}

export function isCompilerSelectionReady(recipe: Recipe, selection: CompilerSelection): boolean {
  if (!hasCompiler(recipe)) return true;
  return missingRequiredSlots(recipe, selection).length === 0;
}

export function applyCompilerPreset(
  recipe: Recipe,
  preset: CompilerPreset,
  current: CompilerSelection,
): CompilerSelection {
  if (!recipe.compiler) return {};
  const resolved = resolveCompilerSelection(recipe, current);
  const next: CompilerSelection = { ...resolved };
  for (const slot of recipe.compiler.slots) {
    const presetIds = preset.selection[slot.id];
    if (presetIds === undefined) continue;
    next[slot.id] = normalizeSlotSelection(slot, presetIds);
  }
  return next;
}

export function isCompilerPresetActive(
  recipe: Recipe,
  preset: CompilerPreset,
  selection: CompilerSelection,
): boolean {
  if (!recipe.compiler) return false;
  for (const slot of recipe.compiler.slots) {
    const presetIds = preset.selection[slot.id];
    if (presetIds === undefined) continue;
    const currentIds = new Set(selection[slot.id] ?? []);
    const expectedIds = new Set(normalizeSlotSelection(slot, presetIds));
    if (currentIds.size !== expectedIds.size) return false;
    for (const id of expectedIds) {
      if (!currentIds.has(id)) return false;
    }
  }
  return true;
}

function mergeIngredients(base: Ingredient[], additions: Ingredient[] | undefined): Ingredient[] {
  if (!additions || additions.length === 0) return base;
  const next: Ingredient[] = base.map((ingredient) => ({
    ...ingredient,
    alternatives: ingredient.alternatives ? [...ingredient.alternatives] : undefined,
    prepRequirement: ingredient.prepRequirement ? { ...ingredient.prepRequirement } : undefined,
  }));
  for (const addition of additions) {
    const index = next.findIndex((ingredient) => ingredient.id === addition.id);
    const copy: Ingredient = {
      ...addition,
      alternatives: addition.alternatives ? [...addition.alternatives] : undefined,
      prepRequirement: addition.prepRequirement ? { ...addition.prepRequirement } : undefined,
    };
    if (index === -1) {
      next.push(copy);
    } else {
      next[index] = { ...next[index], ...copy };
    }
  }
  return next;
}

function mergeEquipment(base: RecipeEquipment[], additions: RecipeEquipment[] | undefined): RecipeEquipment[] {
  if (!additions || additions.length === 0) return base;
  const next = base.map((item) => ({ ...item }));
  for (const addition of additions) {
    const index = next.findIndex((item) => item.id === addition.id);
    if (index === -1) {
      next.push({ ...addition });
    } else {
      next[index] = {
        ...next[index],
        mandatory: next[index].mandatory || addition.mandatory,
        heatUpMinutes: next[index].heatUpMinutes ?? addition.heatUpMinutes,
        beforeStepId: next[index].beforeStepId ?? addition.beforeStepId,
      };
    }
  }
  return next;
}

function mergeById<T extends { id: string }>(base: T[], additions: T[] | undefined): T[] {
  if (!additions || additions.length === 0) return base;
  const next = base.map((item) => ({ ...item }));
  for (const addition of additions) {
    const index = next.findIndex((item) => item.id === addition.id);
    if (index === -1) {
      next.push({ ...addition });
    } else {
      next[index] = { ...next[index], ...addition };
    }
  }
  return next;
}

function insertOptionStep(
  steps: CookingStep[],
  step: CompilerOptionStep,
  lastAfterAnchor: Map<string, string>,
): void {
  const { afterStepId, ...plainStep } = step;
  const copy: CookingStep = {
    ...plainStep,
    ingredients: plainStep.ingredients ? plainStep.ingredients.map((use) => ({ ...use })) : undefined,
    equipmentIds: plainStep.equipmentIds ? [...plainStep.equipmentIds] : undefined,
    dependsOnStepIds: plainStep.dependsOnStepIds ? [...plainStep.dependsOnStepIds] : undefined,
    dependsOnPreparationIds: plainStep.dependsOnPreparationIds
      ? [...plainStep.dependsOnPreparationIds]
      : undefined,
    tests: plainStep.tests ? plainStep.tests.map((test) => ({ ...test })) : undefined,
    variants: plainStep.variants
      ? Object.fromEntries(
          Object.entries(plainStep.variants).map(([key, variant]) => [
            key,
            {
              ...variant,
              tests: variant.tests ? variant.tests.map((test) => ({ ...test })) : undefined,
            },
          ]),
        )
      : undefined,
  };
  if (!afterStepId) {
    steps.push(copy);
    return;
  }
  const anchorId = lastAfterAnchor.get(afterStepId) ?? afterStepId;
  const anchorIndex = steps.findIndex((item) => item.id === anchorId);
  if (anchorIndex === -1) {
    steps.push(copy);
  } else {
    steps.splice(anchorIndex + 1, 0, copy);
  }
  lastAfterAnchor.set(afterStepId, copy.id);
}

function applyOption(
  state: {
    ingredients: Ingredient[];
    equipment: RecipeEquipment[];
    preparation: PreparationTask[];
    phases: Phase[];
    steps: CookingStep[];
    lastAfterAnchor: Map<string, string>;
  },
  option: CompilerOption,
): void {
  state.ingredients = mergeIngredients(state.ingredients, option.ingredients);
  if (option.omitIngredientIds && option.omitIngredientIds.length > 0) {
    const omitted = new Set(option.omitIngredientIds);
    state.ingredients = state.ingredients.filter((ingredient) => !omitted.has(ingredient.id));
  }
  state.equipment = mergeEquipment(state.equipment, option.equipment);
  state.preparation = mergeById(state.preparation, option.preparation);
  state.phases = mergeById(state.phases, option.phases);
  if (option.steps && option.steps.length > 0) {
    for (const step of option.steps) {
      insertOptionStep(state.steps, step, state.lastAfterAnchor);
    }
  }
  if (option.omitStepIds && option.omitStepIds.length > 0) {
    const omitted = new Set(option.omitStepIds);
    state.steps = state.steps.filter((step) => !omitted.has(step.id));
  }
}

export function compileRecipe(recipe: Recipe, selection?: CompilerSelection): Recipe {
  if (!hasCompiler(recipe)) return recipe;
  const effective = resolveCompilerSelection(recipe, selection);
  const state = {
    ingredients: recipe.ingredients.map((ingredient) => ({
      ...ingredient,
      alternatives: ingredient.alternatives ? [...ingredient.alternatives] : undefined,
      prepRequirement: ingredient.prepRequirement ? { ...ingredient.prepRequirement } : undefined,
    })),
    equipment: recipe.equipment.map((item) => ({ ...item })),
    preparation: recipe.preparation.map((task) => ({
      ...task,
      ingredientIds: task.ingredientIds ? [...task.ingredientIds] : undefined,
      equipmentIds: task.equipmentIds ? [...task.equipmentIds] : undefined,
      tests: task.tests ? task.tests.map((test) => ({ ...test })) : undefined,
      subtasks: task.subtasks
        ? task.subtasks.map((subtask) => ({
            ...subtask,
            tests: subtask.tests ? subtask.tests.map((test) => ({ ...test })) : undefined,
          }))
        : undefined,
    })),
    phases: recipe.phases.map((phase) => ({ ...phase })),
    steps: recipe.steps.map((step) => ({
      ...step,
      ingredients: step.ingredients ? step.ingredients.map((use) => ({ ...use })) : undefined,
      equipmentIds: step.equipmentIds ? [...step.equipmentIds] : undefined,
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
    })),
    lastAfterAnchor: new Map<string, string>(),
  };

  let timingChanged = false;

  for (const slot of recipe.compiler!.slots) {
    const selectedIds = effective[slot.id] ?? [];
    for (const optionId of selectedIds) {
      const option = slot.options.find((entry) => entry.id === optionId);
      if (!option) continue;
      applyOption(state, option);
      if ((option.phases && option.phases.length > 0) || (option.steps ?? []).some((step) => step.durationMinutes !== undefined)) {
        timingChanged = true;
      }
    }
  }

  let totalMinutes = recipe.totalMinutes;
  if (timingChanged && state.phases.length > 0) {
    const phaseEnd = state.phases.reduce(
      (max, phase) => Math.max(max, phase.startMinute + phase.durationMinutes),
      0,
    );
    if (phaseEnd > 0) totalMinutes = phaseEnd;
  }

  const { compiler: _compiler, ...base } = recipe;
  const leadTimeMinutes = effectiveLeadTimeMinutes({
    ...recipe,
    ingredients: state.ingredients,
    equipment: state.equipment,
    phases: state.phases,
    preparation: state.preparation,
    steps: state.steps,
  });
  return {
    ...base,
    images: [...recipe.images],
    videos: recipe.videos ? [...recipe.videos] : undefined,
    seasons: [...recipe.seasons],
    tags: [...recipe.tags],
    ingredients: state.ingredients,
    equipment: state.equipment,
    phases: state.phases,
    preparation: state.preparation,
    steps: state.steps,
    totalMinutes,
    leadTimeMinutes,
  };
}

export function compilerSummary(recipe: Recipe, selection?: CompilerSelection): CompilerSummary {
  const compiled = hasCompiler(recipe) ? compileRecipe(recipe, selection) : recipe;
  return {
    ingredientCount: compiled.ingredients.length,
    mandatoryEquipmentCount: compiled.equipment.filter((item) => item.mandatory).length,
    preparationCount: compiled.preparation.length,
    stepCount: compiled.steps.length,
    totalMinutes: compiled.totalMinutes,
    leadTimeMinutes: compiled.leadTimeMinutes,
  };
}
