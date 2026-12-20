import type { AllergenItem, Ingredient, Recipe } from './types';

export const ALLERGEN_ORDER_FALLBACK = [
  'gluten',
  'crustaceans',
  'eggs',
  'fish',
  'peanuts',
  'soybeans',
  'milk',
  'nuts',
  'celery',
  'mustard',
  'sesame',
  'sulphites',
  'lupins',
  'molluscs',
];

export function normalizeAllergenIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string') continue;
    const id = entry.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    result.push(id);
  }
  return result;
}

export function recipeAllergenIds(recipe: Pick<Recipe, 'ingredients'>): string[] {
  const seen = new Set<string>();
  for (const ingredient of recipe.ingredients ?? []) {
    for (const id of ingredient.allergenIds ?? []) seen.add(id);
  }
  return orderAllergenIds([...seen]);
}

export function ingredientAllergenIds(ingredient: Pick<Ingredient, 'allergenIds'>): string[] {
  return normalizeAllergenIds(ingredient.allergenIds);
}

export function orderAllergenIds(ids: string[], allergens: AllergenItem[] = []): string[] {
  const order = allergens.length > 0 ? allergens.map((item) => item.id) : ALLERGEN_ORDER_FALLBACK;
  const index = new Map(order.map((id, position) => [id, position]));
  return [...new Set(ids)].sort((a, b) => {
    const positionA = index.get(a) ?? Number.MAX_SAFE_INTEGER;
    const positionB = index.get(b) ?? Number.MAX_SAFE_INTEGER;
    if (positionA !== positionB) return positionA - positionB;
    return a.localeCompare(b);
  });
}

export function visibleAllergenIds(ids: string[], excludedIds: string[]): string[] {
  if (excludedIds.length === 0) return ids;
  const excluded = new Set(excludedIds);
  return ids.filter((id) => !excluded.has(id));
}

export function allergenNames(ids: string[], allergens: AllergenItem[]): string[] {
  const byId = new Map(allergens.map((item) => [item.id, item]));
  return orderAllergenIds(ids, allergens)
    .map((id) => byId.get(id)?.name)
    .filter((name): name is string => Boolean(name));
}

export function summarizeAllergens(ids: string[], allergens: AllergenItem[]): string {
  return allergenNames(ids, allergens).join(', ');
}
