import type { CompilerOption, CompilerPreset, DietFlagKey, DietFlags, Ingredient, Recipe } from './types';

export const DIET_FLAG_ORDER: DietFlagKey[] = ['vegan', 'vegetarian', 'halal', 'kosher'];

export const dietFlagLabels: Record<DietFlagKey, string> = {
  vegan: 'Vegan',
  vegetarian: 'Vegetarisch',
  halal: 'Halal',
  kosher: 'Kosher',
};

export type RequiredDietFlags = Record<DietFlagKey, boolean>;

export function isDietFlagKey(value: unknown): value is DietFlagKey {
  return typeof value === 'string' && (DIET_FLAG_ORDER as string[]).includes(value);
}

export function normalizeDietFlags(value: unknown): DietFlagKey[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<DietFlagKey>();
  const result: DietFlagKey[] = [];
  for (const entry of value) {
    if (isDietFlagKey(entry) && !seen.has(entry)) {
      seen.add(entry);
      result.push(entry);
    }
  }
  return DIET_FLAG_ORDER.filter((flag) => seen.has(flag));
}

export function combineDietFlags(flagsList: DietFlags[]): RequiredDietFlags {
  const combined: RequiredDietFlags = { vegan: true, vegetarian: true, halal: true, kosher: true };
  for (const flags of flagsList) {
    for (const flag of DIET_FLAG_ORDER) {
      if (flags[flag] !== true) combined[flag] = false;
    }
  }
  return combined;
}

export function effectiveDietaryFlags(enabled: boolean, flags: DietFlagKey[]): DietFlagKey[] {
  return enabled ? flags : [];
}

export function ingredientMatchesDiet(ingredient: DietFlags, activeFlags: DietFlagKey[]): boolean {
  return activeFlags.every((flag) => ingredient[flag] === true);
}

export function ingredientHasAnyDietData(ingredient: DietFlags): boolean {
  return DIET_FLAG_ORDER.some((flag) => ingredient[flag] !== undefined);
}

export function recipeDietFlags(recipe: Pick<Recipe, 'ingredients'>): RequiredDietFlags {
  if (!recipe.ingredients || recipe.ingredients.length === 0) {
    return { vegan: false, vegetarian: false, halal: false, kosher: false };
  }
  return combineDietFlags(recipe.ingredients);
}

export function recipeMatchesDiet(recipe: Pick<Recipe, 'ingredients'>, activeFlags: DietFlagKey[]): boolean {
  if (activeFlags.length === 0) return true;
  const flags = recipeDietFlags(recipe);
  return activeFlags.every((flag) => flags[flag]);
}

export function filterRecipesByDiet(recipes: Recipe[], activeFlags: DietFlagKey[]): Recipe[] {
  if (activeFlags.length === 0) return recipes;
  return recipes.filter((recipe) => recipeMatchesDiet(recipe, activeFlags));
}

export function compilerOptionMatchesDiet(option: CompilerOption, activeFlags: DietFlagKey[]): boolean {
  if (activeFlags.length === 0) return true;
  return (option.ingredients ?? []).every((ingredient) => ingredientMatchesDiet(ingredient, activeFlags));
}

export function filterCompilerSelectionByDiet(
  recipe: Recipe,
  selection: Record<string, string[]>,
  activeFlags: DietFlagKey[],
): Record<string, string[]> {
  if (!recipe.compiler || activeFlags.length === 0) return selection;
  const filtered: Record<string, string[]> = {};
  for (const slot of recipe.compiler.slots) {
    const chosen = selection[slot.id] ?? [];
    const compatible = chosen.filter((optionId) => {
      const option = slot.options.find((entry) => entry.id === optionId);
      return option ? compilerOptionMatchesDiet(option, activeFlags) : false;
    });
    if (compatible.length === chosen.length) {
      filtered[slot.id] = chosen;
      continue;
    }
    const fallbackDefaults = (slot.defaultOptionIds ?? []).filter((optionId) => {
      const option = slot.options.find((entry) => entry.id === optionId);
      return option ? compilerOptionMatchesDiet(option, activeFlags) : false;
    });
    filtered[slot.id] = compatible.length > 0 ? compatible : fallbackDefaults;
  }
  return filtered;
}

export function compilerPresetMatchesDiet(
  recipe: Recipe,
  preset: CompilerPreset,
  activeFlags: DietFlagKey[],
): boolean {
  if (!recipe.compiler || activeFlags.length === 0) return true;
  for (const slot of recipe.compiler.slots) {
    const presetIds = preset.selection[slot.id];
    if (!presetIds) continue;
    for (const optionId of presetIds) {
      const option = slot.options.find((entry) => entry.id === optionId);
      if (option && !compilerOptionMatchesDiet(option, activeFlags)) return false;
    }
  }
  return true;
}

export function ingredientDietBadges(flags: RequiredDietFlags | DietFlags): { flag: DietFlagKey; label: string }[] {
  const result: { flag: DietFlagKey; label: string }[] = [];
  for (const flag of DIET_FLAG_ORDER) {
    if (flags[flag] !== true) continue;
    if (flag === 'vegetarian' && flags.vegan === true) continue;
    result.push({ flag, label: dietFlagLabels[flag] });
  }
  return result;
}

export function ingredientFlagsFromDraft(ingredient: Ingredient): DietFlags {
  return {
    vegan: ingredient.vegan,
    vegetarian: ingredient.vegetarian,
    halal: ingredient.halal,
    kosher: ingredient.kosher,
  };
}
