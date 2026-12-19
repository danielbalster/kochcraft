import { isBaseRecipe, normalizeText, recipeCategories, recipeCategory } from './recipes.ts';
import type { EquipmentItem, IngredientCatalogItem, ProcessingItem, Recipe } from './types.ts';

type RelationEntry = {
  id: string;
  similarIds?: string[];
  replacesIds?: string[];
};

export interface CatalogRelationGroups<T extends RelationEntry> {
  similar: T[];
  replaces: T[];
  replacedBy: T[];
}

export function normalizeRelationIds(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const seen = new Set<string>();
  const list: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string') continue;
    const id = entry.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    list.push(id);
  }
  return list.length ? list : undefined;
}

function uniqueResolved<T extends { id: string }>(
  ids: string[] | undefined,
  byId: Map<string, T>,
  excludeId: string,
  seen: Set<string>,
): T[] {
  const resolved: T[] = [];
  for (const id of ids ?? []) {
    if (id === excludeId || seen.has(id)) continue;
    const entry = byId.get(id);
    if (!entry) continue;
    seen.add(id);
    resolved.push(entry);
  }
  return resolved;
}

export function resolveCatalogRelations<T extends RelationEntry>(
  item: T,
  items: T[],
): CatalogRelationGroups<T> {
  const byId = new Map(items.map((entry) => [entry.id, entry]));
  const similarSeen = new Set<string>();
  const replacesSeen = new Set<string>();
  const replacedBySeen = new Set<string>();
  const similar = [
    ...uniqueResolved(item.similarIds, byId, item.id, similarSeen),
    ...items
      .filter((entry) => entry.id !== item.id && (entry.similarIds ?? []).includes(item.id))
      .map((entry) => entry.id)
      .flatMap((id) => uniqueResolved([id], byId, item.id, similarSeen)),
  ];
  const replaces = uniqueResolved(item.replacesIds, byId, item.id, replacesSeen);
  const replacedBy = items
    .filter((entry) => entry.id !== item.id && (entry.replacesIds ?? []).includes(item.id))
    .map((entry) => entry.id)
    .flatMap((id) => uniqueResolved([id], byId, item.id, replacedBySeen));
  return { similar, replaces, replacedBy };
}

export function resolveEquipmentProcessings(
  equipment: EquipmentItem,
  processing: ProcessingItem[],
): ProcessingItem[] {
  const byId = new Map(processing.map((entry) => [entry.id, entry]));
  return uniqueResolved(equipment.processingIds, byId, '', new Set<string>());
}

export function resolveRelatedRecipes(
  recipe: Recipe,
  allRecipes: Recipe[],
  limit = 4,
): Recipe[] {
  const byId = new Map(allRecipes.map((entry) => [entry.id, entry]));
  const explicit = uniqueResolved(recipe.relatedRecipeIds, byId, recipe.id, new Set<string>());
  if (explicit.length > 0) return explicit;

  const categoryTags = new Set(recipeCategories.flatMap((category) => [category.label, category.tag]));
  categoryTags.add('Basisrezepte');
  const currentTags = new Set(
    recipe.tags.filter((tag) => !categoryTags.has(tag)).map((tag) => normalizeText(tag)),
  );
  const currentIngredients = new Set(
    recipe.ingredients
      .map((ingredient) => ingredient.catalogId)
      .filter((id): id is string => Boolean(id)),
  );
  const currentCategory = recipeCategory(recipe).id;
  const currentIsBase = isBaseRecipe(recipe);

  const scored: { recipe: Recipe; score: number }[] = [];
  for (const candidate of allRecipes) {
    if (candidate.id === recipe.id) continue;
    if (!currentIsBase && isBaseRecipe(candidate)) continue;
    let score = 0;
    if (candidate.ingredients.some((ingredient) => ingredient.subRecipeId === recipe.id)) {
      score += 8;
    }
    if (recipeCategory(candidate).id === currentCategory) score += 2;
    const candidateTags = candidate.tags
      .filter((tag) => !categoryTags.has(tag))
      .map((tag) => normalizeText(tag));
    for (const tag of candidateTags) {
      if (currentTags.has(tag)) score += 1;
    }
    for (const ingredient of candidate.ingredients) {
      if (ingredient.catalogId && currentIngredients.has(ingredient.catalogId)) score += 2;
      if (ingredient.subRecipeId === recipe.id) score += 4;
    }
    if (score <= 0) continue;
    scored.push({ recipe: candidate, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const titleDiff = normalizeText(a.recipe.title || a.recipe.id).localeCompare(
      normalizeText(b.recipe.title || b.recipe.id),
      'de',
    );
    if (titleDiff !== 0) return titleDiff;
    return a.recipe.id.localeCompare(b.recipe.id);
  });

  return scored.slice(0, limit).map((entry) => entry.recipe);
}

export function similarIngredients(
  item: IngredientCatalogItem,
  ingredients: IngredientCatalogItem[],
): CatalogRelationGroups<IngredientCatalogItem> {
  return resolveCatalogRelations(item, ingredients);
}

export function similarEquipment(
  item: EquipmentItem,
  equipment: EquipmentItem[],
): CatalogRelationGroups<EquipmentItem> {
  return resolveCatalogRelations(item, equipment);
}
