import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { searchCatalogInfo } from '../src/lib/catalogInfo.ts';
import { parseImportedDatabase } from '../src/lib/editorDatabase.ts';
import {
  equipmentVariationSummary,
  normalizeVariationAxes,
  resolveVariationSelection,
  variationAxisId,
  variationOptionNote,
} from '../src/lib/equipmentVariations.ts';
import type { EditorDatabase, EquipmentItem, EquipmentVariationAxis } from '../src/lib/types.ts';

function loadCatalog(): EquipmentItem[] {
  return (
    JSON.parse(readFileSync(join(process.cwd(), 'public', 'data', 'equipment.json'), 'utf8')) as {
      equipment: EquipmentItem[];
    }
  ).equipment;
}

function containerEntry(): EquipmentItem {
  const entry = loadCatalog().find((item) => item.id === 'behaelter');
  assert.ok(entry, 'behaelter should exist in the equipment catalog');
  return entry;
}

function axis(item: EquipmentItem, id: string): EquipmentVariationAxis {
  const found = item.variations?.find((entry) => entry.id === id);
  assert.ok(found, `${id} axis should exist`);
  return found;
}

test('behaelter seed entry declares type, variation axes and GN typical uses', () => {
  const item = containerEntry();
  assert.equal(item.type, 'Behälter');
  assert.ok(item.imagePrompt && item.imagePrompt.length > 40);
  assert.equal(item.image, 'media/equipment/behaelter.webp');
  assert.ok(item.hygiene && item.hygiene.length > 20);
  assert.ok(item.similarIds?.includes('schuessel'));

  const klass = axis(item, 'class');
  assert.deepEqual(klass.options, ['Gastronorm', 'Frischhaltedose', 'Vorratsdose']);
  const size = axis(item, 'size');
  for (const option of ['GN 1/2@65mm', 'GN 1/2@20mm', 'GN 1/6@100mm', '0.5l', '1l', '1.5l']) {
    assert.ok(size.options.includes(option), `${option} should be a size option`);
  }
  for (const depth of ['20mm', '40mm', '65mm', '100mm']) {
    assert.ok(size.options.some((option) => option.endsWith(`@${depth}`)), `${depth} depth should be offered`);
  }
  assert.deepEqual(axis(item, 'material').options, ['Edelstahl', 'Plastik', 'Glas']);

  assert.match(variationOptionNote(size, 'GN 1/2@65mm') ?? '', /Aufläufe, Lasagne, Braten/);
  assert.match(variationOptionNote(size, 'GN 1/2@65mm') ?? '', /Standardtiefe/);
  assert.match(variationOptionNote(size, 'GN 1/9@100mm') ?? '', /Kräuter, Gewürze, Toppings/);
  assert.match(variationOptionNote(size, 'GN 1/6@20mm') ?? '', /Mise en Place/);
  assert.match(variationOptionNote(size, 'GN 1/6@20mm') ?? '', /Panierstraße/);
});

test('normalizeVariationAxes trims, deduplicates and drops empty parts', () => {
  const axes = normalizeVariationAxes([
    {
      label: ' Klasse ',
      options: [' Gastronorm ', 'Gastronorm', '', 3],
      notes: { ' Gastronorm ': ' Für Backofen ', '': 'ignored' },
    },
    { id: 'size', options: [] },
    { label: 'Größe', options: ['1l', '1l', '2l'] },
    { id: 'klasse', label: 'Material', options: ['Glas'] },
  ]);
  assert.deepEqual(axes, [
    {
      id: 'klasse',
      label: 'Klasse',
      options: ['Gastronorm'],
      notes: { Gastronorm: 'Für Backofen' },
    },
    { id: 'grosse', label: 'Größe', options: ['1l', '2l'] },
    { id: 'klasse-2', label: 'Material', options: ['Glas'] },
  ]);
  assert.equal(normalizeVariationAxes(null), undefined);
  assert.equal(normalizeVariationAxes([]), undefined);
  assert.equal(variationAxisId('Größe'), 'grosse');
});

test('variation selection falls back to first options and ignores unknown values', () => {
  const item = containerEntry();
  assert.deepEqual(resolveVariationSelection(item), {
    class: 'Gastronorm',
    size: 'GN 1/2@20mm',
    material: 'Edelstahl',
  });
  assert.deepEqual(
    resolveVariationSelection(item, { class: 'Vorratsdose', size: 'Unbekannt', material: undefined }),
    {
      class: 'Vorratsdose',
      size: 'GN 1/2@20mm',
      material: 'Edelstahl',
    },
  );
  assert.equal(
    equipmentVariationSummary(item, { class: 'Frischhaltedose', size: '1l', material: 'Glas' }),
    'Frischhaltedose · 1l · Glas',
  );
});

test('catalog search matches equipment type and variation options', () => {
  const catalog = loadCatalog();
  const stamp = { updatedAt: 1, origin: 'seed' as const, modified: false };
  const database: EditorDatabase = {
    schemaVersion: 2,
    seedVersion: 'test',
    updatedAt: 1,
    ingredients: [],
    equipment: catalog.map((item) => ({ ...item, ...stamp })),
    processing: [],
    units: [],
    allergens: [],
  };
  const hits = searchCatalogInfo(database, 'Gastronorm');
  assert.ok(hits.some((hit) => hit.kind === 'equipment' && hit.id === 'behaelter'));
  assert.ok(searchCatalogInfo(database, 'Frischhaltedose').some((hit) => hit.id === 'behaelter'));
  assert.ok(searchCatalogInfo(database, 'Behälter').some((hit) => hit.id === 'behaelter'));
});

test('database import normalizes equipment type and variations', () => {
  const database = parseImportedDatabase({
    schemaVersion: 2,
    equipment: [
      {
        id: 'behaelter',
        name: 'Behälter',
        type: ' Behälter ',
        category: 'Vorbereitung',
        variations: [
          { id: 'material', label: 'Material', options: [' Glas ', 'Glas', ''] },
          { label: 'Größe', options: [] },
        ],
      },
    ],
  });
  const item = database.equipment[0];
  assert.equal(item.type, 'Behälter');
  assert.deepEqual(item.variations, [{ id: 'material', label: 'Material', options: ['Glas'] }]);
});
