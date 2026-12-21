import { ingredientMatchesDiet } from './dietary.ts';
import { normalizeText } from './recipes.ts';
import type {
  DietFlagKey,
  EditorDatabase,
  EquipmentItem,
  Ingredient,
  IngredientCatalogItem,
} from './types';

export type CatalogInfoKind = 'ingredient' | 'equipment';

export interface CatalogInfoHit {
  kind: CatalogInfoKind;
  id: string;
  name: string;
  category?: string;
  preview?: string;
  image?: string;
  tags: string[];
  path: string;
}

export function catalogInfoKindLabel(kind: CatalogInfoKind): string {
  return kind === 'ingredient' ? 'Zutat' : 'Gerät';
}

export function catalogInfoPath(kind: CatalogInfoKind, id: string): string {
  return `/${kind === 'ingredient' ? 'zutat' : 'geraet'}/${encodeURIComponent(id)}`;
}

export function ingredientCatalogSearchText(item: IngredientCatalogItem): string {
  return normalizeText(
    [item.id, item.name, item.category ?? '', ...(item.tags ?? [])].join(' '),
  );
}

export function equipmentCatalogSearchText(item: EquipmentItem): string {
  const variationParts: string[] = [];
  for (const axis of item.variations ?? []) {
    variationParts.push(axis.label, ...axis.options);
    if (axis.notes) {
      variationParts.push(...Object.keys(axis.notes), ...Object.values(axis.notes));
    }
  }
  return normalizeText([item.id, item.name, item.type ?? '', item.category, ...variationParts].join(' '));
}

function matchesTokens(haystack: string, tokens: string[]): boolean {
  return tokens.every((token) => haystack.includes(token));
}

export function searchCatalogInfo(
  database: EditorDatabase,
  query: string,
  activeFlags: DietFlagKey[] = [],
): CatalogInfoHit[] {
  const tokens = normalizeText(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const ingredients = database.ingredients
    .filter(
      (item) =>
        item.name.trim().length > 0 &&
        ingredientMatchesDiet(item, activeFlags) &&
        matchesTokens(ingredientCatalogSearchText(item), tokens),
    )
    .map<CatalogInfoHit>((item) => ({
      kind: 'ingredient',
      id: item.id,
      name: item.name,
      category: item.category,
      preview: item.background ?? item.preparation ?? item.storage ?? item.stock,
      image: item.image,
      tags: item.tags ?? [],
      path: catalogInfoPath('ingredient', item.id),
    }));

  const equipment = database.equipment
    .filter(
      (item) => item.name.trim().length > 0 && matchesTokens(equipmentCatalogSearchText(item), tokens),
    )
    .map<CatalogInfoHit>((item) => ({
      kind: 'equipment',
      id: item.id,
      name: item.name,
      category: item.category,
      preview: item.description ?? item.usage ?? item.notes ?? item.hygiene,
      image: item.image,
      tags: [],
      path: catalogInfoPath('equipment', item.id),
    }));

  return [...ingredients, ...equipment].sort(
    (a, b) => a.name.localeCompare(b.name, 'de') || a.kind.localeCompare(b.kind),
  );
}

export function resolveIngredientCatalogEntry(
  ingredient: Pick<Ingredient, 'catalogId' | 'name'>,
  database: EditorDatabase,
): IngredientCatalogItem | undefined {
  if (ingredient.catalogId) {
    const byId = database.ingredients.find((item) => item.id === ingredient.catalogId);
    if (byId) return byId;
  }
  const normalizedName = normalizeText(ingredient.name.trim());
  if (!normalizedName) return undefined;
  return database.ingredients.find((item) => normalizeText(item.name.trim()) === normalizedName);
}
