import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { parseImportedDatabase } from '../src/lib/editorDatabase.ts';
import { normalizeImportedRecipe } from '../src/lib/recipeEditor.ts';
import { validateRecipe } from '../src/lib/recipeValidation.ts';
import {
  normalizeRelationIds,
  resolveCatalogRelations,
  resolveEquipmentProcessings,
  resolveRelatedRecipes,
} from '../src/lib/relations.ts';
import type {
  EditorDatabase,
  EquipmentItem,
  IngredientCatalogItem,
  ProcessingItem,
  Recipe,
} from '../src/lib/types.ts';

function recipes(): Recipe[] {
  const dir = join(process.cwd(), 'public', 'data', 'recipes');
  const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as { recipes: string[] };
  return index.recipes.map((file) => JSON.parse(readFileSync(join(dir, file), 'utf8')) as Recipe);
}

function seedIngredients(): IngredientCatalogItem[] {
  return JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'editor', 'ingredients.json'), 'utf8'),
  ) as IngredientCatalogItem[];
}

function seedEquipment(): EquipmentItem[] {
  return (
    JSON.parse(readFileSync(join(process.cwd(), 'public', 'data', 'equipment.json'), 'utf8')) as {
      equipment: EquipmentItem[];
    }
  ).equipment;
}

function seedProcessing(): ProcessingItem[] {
  return JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'editor', 'processing.json'), 'utf8'),
  ) as ProcessingItem[];
}

function recipe(overrides: Partial<Recipe> & Pick<Recipe, 'id' | 'title'>): Recipe {
  return {
    description: 'Testbeschreibung',
    images: [],
    servings: 2,
    seasons: ['all'],
    tags: [],
    totalMinutes: 10,
    leadTimeMinutes: 0,
    bufferMinutes: 0,
    ingredients: [],
    equipment: [],
    phases: [],
    preparation: [],
    steps: [],
    ...overrides,
  };
}

test('normalizeRelationIds trims, deduplicates and drops empty entries', () => {
  assert.deepEqual(normalizeRelationIds([' a ', 'a', '', 3, 'b']), ['a', 'b']);
  assert.equal(normalizeRelationIds([]), undefined);
  assert.equal(normalizeRelationIds('a'), undefined);
});

test('resolveRelatedRecipes prefers explicit ids and falls back deterministically', () => {
  const current = recipe({
    id: 'current',
    title: 'Aktuell',
    tags: ['Italienische Evergreens', 'Vegetarisch', 'Pasta'],
    ingredients: [{ id: 'i1', catalogId: 'tomate', name: 'Tomate', mandatory: true }],
  });
  const explicit = recipe({ id: 'explicit', title: 'Explizit' });
  const similar = recipe({
    id: 'similar',
    title: 'Ähnlich',
    tags: ['Italienische Evergreens', 'Vegetarisch', 'Pasta'],
    ingredients: [{ id: 'i2', catalogId: 'tomate', name: 'Tomate', mandatory: true }],
  });
  const base = recipe({
    id: 'base',
    title: 'Basis',
    tags: ['Basisrezepte'],
    ingredients: [{ id: 'i3', catalogId: 'tomate', name: 'Tomate', mandatory: true }],
  });
  const other = recipe({ id: 'other', title: 'Andere', tags: ['Asiatische Küche'] });

  const withExplicit = resolveRelatedRecipes({ ...current, relatedRecipeIds: ['explicit', 'missing', 'current'] }, [
    current,
    explicit,
    similar,
    other,
  ]);
  assert.deepEqual(withExplicit.map((entry) => entry.id), ['explicit']);

  const derived = resolveRelatedRecipes(current, [current, similar, base, other]);
  assert.deepEqual(derived.map((entry) => entry.id), ['similar']);

  const baseParent = recipe({
    id: 'parent',
    title: 'Eltern',
    tags: ['Deutsche Klassiker'],
    ingredients: [{ id: 'i4', subRecipeId: 'base', name: 'Basis', mandatory: true }],
  });
  const otherBase = recipe({ id: 'other-base', title: 'Andere Basis', tags: ['Basisrezepte'] });
  const baseRelated = resolveRelatedRecipes(base, [base, baseParent, otherBase]);
  assert.equal(baseRelated[0]?.id, 'parent');
  assert.ok(baseRelated.some((entry) => entry.id === 'other-base'));
});

test('resolveCatalogRelations resolves bidirectional similarity and directional replacements', () => {
  const items: IngredientCatalogItem[] = [
    { id: 'a', name: 'A', similarIds: ['b', 'missing', 'a'], replacesIds: ['c'] },
    { id: 'b', name: 'B', similarIds: ['d'] },
    { id: 'c', name: 'C', replacesIds: ['e'] },
    { id: 'd', name: 'D', similarIds: ['b'] },
    { id: 'e', name: 'E' },
  ];
  const relations = resolveCatalogRelations(items[1], items);
  assert.deepEqual(relations.similar.map((entry) => entry.id), ['d', 'a']);
  assert.deepEqual(relations.replaces, []);
  assert.deepEqual(relations.replacedBy, []);

  const target = resolveCatalogRelations(items[2], items);
  assert.deepEqual(target.replaces.map((entry) => entry.id), ['e']);
  assert.deepEqual(target.replacedBy.map((entry) => entry.id), ['a']);
  const replaced = resolveCatalogRelations(items[4], items);
  assert.deepEqual(replaced.replacedBy.map((entry) => entry.id), ['c']);
});

test('resolveEquipmentProcessings keeps order and ignores unknown ids', () => {
  const equipment: EquipmentItem = {
    id: 'tool',
    name: 'Werkzeug',
    category: 'Vorbereitung',
    processingIds: ['schneiden', 'missing', 'hacken', 'schneiden'],
  };
  const processing: ProcessingItem[] = [
    { id: 'hacken', name: 'hacken' },
    { id: 'schneiden', name: 'schneiden' },
  ];
  assert.deepEqual(
    resolveEquipmentProcessings(equipment, processing).map((entry) => entry.id),
    ['schneiden', 'hacken'],
  );
});

test('import normalization and validation cover relation fields', () => {
  const database = parseImportedDatabase({
    ingredients: [{ id: 'a', name: 'A', similarIds: [' b ', 'b', ''], replacesIds: ['c'] }],
    equipment: [{ id: 'tool', name: 'Tool', similarIds: ['tool2'], processingIds: ['cut', 'cut'] }],
  }) as EditorDatabase;
  assert.deepEqual(database.ingredients[0]?.similarIds, ['b']);
  assert.deepEqual(database.ingredients[0]?.replacesIds, ['c']);
  assert.deepEqual(database.equipment[0]?.similarIds, ['tool2']);
  assert.deepEqual(database.equipment[0]?.processingIds, ['cut']);

  const normalized = normalizeImportedRecipe(
    recipe({ id: 'r', title: 'R', relatedRecipeIds: [' s ', 's', ''] }),
  );
  assert.deepEqual(normalized.relatedRecipeIds, ['s']);

  const recipesById = new Map<string, Recipe>([
    ['r', normalized],
    ['other', recipe({ id: 'other', title: 'Other' })],
  ]);
  const issues = validateRecipe(
    { ...normalized, relatedRecipeIds: ['other', 'other', 'r', 'missing'] },
    { recipesById },
  ).filter((issue) => issue.section === 'basics');
  assert.equal(issues.length, 3);
  assert.ok(issues.some((issue) => issue.message.includes('mehrfach')));
  assert.ok(issues.some((issue) => issue.message.includes('selbst')));
  assert.ok(issues.some((issue) => issue.message.includes('nicht vorhanden')));
});

test('seed data relation links are valid and populated', () => {
  const allRecipes = recipes();
  const recipeIds = new Set(allRecipes.map((entry) => entry.id));
  for (const entry of allRecipes) {
    assert.ok(entry.relatedRecipeIds && entry.relatedRecipeIds.length > 0, `${entry.id} needs related recipes`);
    assert.equal(new Set(entry.relatedRecipeIds).size, entry.relatedRecipeIds.length, `${entry.id} has duplicate related ids`);
    for (const relatedId of entry.relatedRecipeIds) {
      assert.notEqual(relatedId, entry.id, `${entry.id} must not relate to itself`);
      assert.ok(recipeIds.has(relatedId), `${entry.id} relates to unknown recipe ${relatedId}`);
    }
  }

  const ingredients = seedIngredients();
  const ingredientIds = new Set(ingredients.map((entry) => entry.id));
  const resolvedIngredientIds = new Set<string>();
  for (const entry of ingredients) {
    for (const key of ['similarIds', 'replacesIds'] as const) {
      const ids = entry[key] ?? [];
      assert.equal(new Set(ids).size, ids.length, `${entry.id} ${key} has duplicates`);
      for (const id of ids) {
        assert.notEqual(id, entry.id, `${entry.id} ${key} links to itself`);
        assert.ok(ingredientIds.has(id), `${entry.id} ${key} links to unknown ${id}`);
        resolvedIngredientIds.add(entry.id);
        resolvedIngredientIds.add(id);
      }
    }
  }
  for (const entry of ingredients) {
    assert.ok(resolvedIngredientIds.has(entry.id), `${entry.id} needs at least one ingredient relation`);
  }

  const equipment = seedEquipment();
  const equipmentIds = new Set(equipment.map((entry) => entry.id));
  const processingIds = new Set(seedProcessing().map((entry) => entry.id));
  const resolvedEquipmentIds = new Set<string>();
  for (const entry of equipment) {
    assert.ok(entry.processingIds && entry.processingIds.length > 0, `${entry.id} needs processings`);
    assert.equal(new Set(entry.processingIds).size, entry.processingIds.length, `${entry.id} has duplicate processings`);
    for (const processingId of entry.processingIds) {
      assert.ok(processingIds.has(processingId), `${entry.id} links unknown processing ${processingId}`);
    }
    for (const key of ['similarIds', 'replacesIds'] as const) {
      for (const id of entry[key] ?? []) {
        assert.notEqual(id, entry.id, `${entry.id} ${key} links to itself`);
        assert.ok(equipmentIds.has(id), `${entry.id} ${key} links to unknown ${id}`);
        resolvedEquipmentIds.add(entry.id);
        resolvedEquipmentIds.add(id);
      }
    }
  }
  for (const entry of equipment) {
    assert.ok(resolvedEquipmentIds.has(entry.id), `${entry.id} needs at least one equipment relation`);
  }
});
