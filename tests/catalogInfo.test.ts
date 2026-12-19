import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  catalogInfoKindLabel,
  catalogInfoPath,
  resolveIngredientCatalogEntry,
  searchCatalogInfo,
} from '../src/lib/catalogInfo.ts';
import type { EditorDatabase, EquipmentItem, IngredientCatalogItem } from '../src/lib/types.ts';

function seedDatabase(): EditorDatabase {
  const ingredients = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'editor', 'ingredients.json'), 'utf8'),
  ) as IngredientCatalogItem[];
  const equipment = (
    JSON.parse(readFileSync(join(process.cwd(), 'public', 'data', 'equipment.json'), 'utf8')) as {
      equipment: EquipmentItem[];
    }
  ).equipment;
  const stamp = { updatedAt: 1, origin: 'seed' as const, modified: false };
  return {
    schemaVersion: 1,
    seedVersion: 'test',
    updatedAt: 1,
    ingredients: ingredients.map((item) => ({ ...item, ...stamp })),
    equipment: equipment.map((item) => ({ ...item, ...stamp })),
    processing: [],
    units: [],
  };
}

test('catalog search matches ingredient and equipment identity fields', () => {
  const database = seedDatabase();
  const eggHits = searchCatalogInfo(database, 'Eier');
  assert.ok(eggHits.some((hit) => hit.kind === 'ingredient' && hit.id === 'eier'));
  assert.ok(eggHits.every((hit) => hit.kind === 'ingredient' || hit.kind === 'equipment'));

  const panHits = searchCatalogInfo(database, 'Pfanne');
  assert.ok(panHits.some((hit) => hit.kind === 'equipment' && hit.id === 'pfanne'));
});

test('catalog search does not surface entries for recipe terms or descriptive mentions', () => {
  const database = seedDatabase();
  assert.deepEqual(searchCatalogInfo(database, 'pancakes'), []);

  const custom = seedDatabase();
  custom.ingredients.push({
    id: 'test-zutat',
    name: 'Testzutat',
    category: 'Testkategorie',
    preparation: 'Passt zu Pancakes und Pfannkuchen.',
    updatedAt: 1,
    origin: 'local',
    modified: true,
  });
  assert.deepEqual(searchCatalogInfo(custom, 'pancakes'), []);
  assert.equal(searchCatalogInfo(custom, 'testkategorie')[0]?.id, 'test-zutat');
});

test('catalog search applies active dietary filters to ingredients only', () => {
  const database = seedDatabase();
  const all = searchCatalogInfo(database, 'Eier');
  assert.ok(all.some((hit) => hit.id === 'eier'));
  const vegan = searchCatalogInfo(database, 'Eier', ['vegan']);
  assert.ok(!vegan.some((hit) => hit.kind === 'ingredient'));
  const equipment = searchCatalogInfo(database, 'Pfanne', ['vegan']);
  assert.ok(equipment.some((hit) => hit.kind === 'equipment' && hit.id === 'pfanne'));
});

test('catalog info paths, labels and ingredient resolution are consistent', () => {
  assert.equal(catalogInfoKindLabel('ingredient'), 'Zutat');
  assert.equal(catalogInfoKindLabel('equipment'), 'Gerät');
  assert.equal(catalogInfoPath('ingredient', 'eier'), '/zutat/eier');
  assert.equal(catalogInfoPath('equipment', 'pfanne'), '/geraet/pfanne');

  const database = seedDatabase();
  assert.equal(
    resolveIngredientCatalogEntry({ catalogId: 'weizenmehl', name: 'Mehl' }, database)?.id,
    'weizenmehl',
  );
  assert.equal(resolveIngredientCatalogEntry({ name: 'Eier' }, database)?.id, 'eier');
  assert.equal(resolveIngredientCatalogEntry({ name: 'Unbekannt' }, database), undefined);
});
