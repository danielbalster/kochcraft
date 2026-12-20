import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeEditorDatabases, parseImportedDatabase } from '../src/lib/editorDatabase.ts';
import { seededShuffle } from '../src/lib/recipes.ts';
import type { EditorDatabase } from '../src/lib/types.ts';

function database(overrides: Partial<EditorDatabase> = {}): EditorDatabase {
  return {
    schemaVersion: 1,
    seedVersion: 'v1',
    updatedAt: 1,
    ingredients: [],
    equipment: [],
    processing: [],
    units: [],
    allergens: [],
    ...overrides,
  };
}

test('seed merge updates unmodified items and branches conflicting local items', () => {
  const local = database({
    ingredients: [
      { id: 'salz', name: 'Salz', updatedAt: 1, origin: 'seed', modified: false },
      { id: 'pfeffer', name: 'Mein Pfeffer', updatedAt: 2, origin: 'seed', modified: true },
    ],
  });
  const seed = database({
    seedVersion: 'v2',
    ingredients: [
      { id: 'salz', name: 'Speisesalz', updatedAt: 3, origin: 'seed', modified: false },
      { id: 'pfeffer', name: 'Pfeffer', updatedAt: 3, origin: 'seed', modified: false },
      { id: 'zucker', name: 'Zucker', updatedAt: 3, origin: 'seed', modified: false },
    ],
  });

  const { database: merged, summary } = mergeEditorDatabases(local, seed, true);

  assert.equal(summary.updated, 1);
  assert.equal(summary.added, 1);
  assert.equal(summary.branched.length, 1);
  assert.equal(merged.seedVersion, 'v2');
  assert.equal(merged.ingredients.find((item) => item.id === 'salz')?.name, 'Speisesalz');
  assert.equal(merged.ingredients.find((item) => item.id === 'pfeffer')?.name, 'Mein Pfeffer');
  const branch = merged.ingredients.find((item) => item.branchedFrom === 'pfeffer');
  assert.ok(branch);
  assert.match(branch.id, /^pfeffer-variante-\d+$/);
  assert.equal(branch.name, 'Pfeffer (Variante 2)');
  assert.equal(merged.ingredients.find((item) => item.id === 'zucker')?.name, 'Zucker');
});

test('import merge branches conflicting items without overwriting local data', () => {
  const local = database({
    units: [{ id: 'gramm', label: 'g', updatedAt: 1, origin: 'local', modified: true }],
  });
  const incoming = parseImportedDatabase({
    units: [
      { id: 'gramm', label: 'Gramm' },
      { id: 'liter', label: 'l' },
    ],
  });
  const { database: merged, summary } = mergeEditorDatabases(local, incoming, false);

  assert.equal(summary.branched.length, 1);
  assert.equal(merged.units.find((item) => item.id === 'gramm')?.label, 'g');
  assert.equal(merged.units.find((item) => item.branchedFrom === 'gramm')?.label, 'Gramm (Variante 2)');
  assert.equal(merged.units.find((item) => item.id === 'liter')?.label, 'l');
});

test('import and merge cover the allergen collection', () => {
  const incoming = parseImportedDatabase({
    allergens: [{ id: 'gluten', name: 'Glutenhaltiges Getreide', description: 'Beschreibung', note: 'Hinweis' }],
  });
  assert.equal(incoming.allergens.length, 1);
  assert.equal(incoming.allergens[0].description, 'Beschreibung');
  assert.equal(incoming.allergens[0].note, 'Hinweis');

  const { database: merged, summary } = mergeEditorDatabases(database(), incoming, false);
  assert.equal(summary.added, 1);
  assert.equal(merged.allergens[0].id, 'gluten');
});

test('seeded shuffle is deterministic and keeps all items', () => {
  const items = Array.from({ length: 20 }, (_, index) => index);
  const first = seededShuffle(items, 42);
  const second = seededShuffle(items, 42);
  assert.deepEqual(first, second);
  assert.equal(first.length, items.length);
  assert.deepEqual([...first].sort((a, b) => a - b), items);
  assert.notDeepEqual(first, items);
});
