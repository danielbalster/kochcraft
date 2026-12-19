import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  equipmentReplacements,
  getSelectedEquipment,
  resolveRecipePhases,
  resolveRecipeSteps,
  resolveRecipeTotalMinutes,
  stepStartOffsets,
} from '../src/lib/recipes.ts';
import type { EquipmentItem, Recipe } from '../src/lib/types.ts';

const recipeDir = join(process.cwd(), 'public', 'data', 'recipes');

function loadRecipe(id: string): Recipe {
  return JSON.parse(readFileSync(join(recipeDir, `${id}.json`), 'utf8')) as Recipe;
}

function loadCatalog(): EquipmentItem[] {
  return (
    JSON.parse(readFileSync(join(process.cwd(), 'public', 'data', 'equipment.json'), 'utf8')) as {
      equipment: EquipmentItem[];
    }
  ).equipment;
}

test('catalog declares the grill and teppan alternatives and their replacements', () => {
  const catalog = loadCatalog();
  const byId = new Map(catalog.map((item) => [item.id, item]));
  for (const id of ['gasgrill', 'holzkohlegrill', 'teppan']) {
    const item = byId.get(id);
    assert.ok(item, `${id} should exist`);
    assert.ok(item?.hygiene && item.hygiene.length > 0, `${id} needs a hygiene note`);
    assert.ok(item?.processingIds && item.processingIds.length > 0, `${id} needs processings`);
  }
  assert.ok(byId.get('plancha')?.replacesIds?.includes('pfanne'));
  assert.ok(byId.get('teppan')?.replacesIds?.includes('pfanne'));
  assert.ok(byId.get('airfryer')?.replacesIds?.includes('backofen'));
  assert.equal(byId.get('airfryer')?.replacesIds?.includes('pfanne'), false);
  assert.ok(byId.get('kuechenmaschine')?.replacesIds?.includes('topf'));
  assert.ok(byId.get('kuechenmaschine')?.replacesIds?.includes('herd'));
});

test('equipment replacements supersede base tools and restore mandatory ones when unticked', () => {
  const catalog = loadCatalog();
  const recipe = loadRecipe('wk-amerikanisch-pancakes');
  assert.equal(getSelectedEquipment(recipe, undefined, catalog).includes('pfanne'), true);

  const withPlancha = getSelectedEquipment(recipe, ['plancha'], catalog);
  assert.ok(withPlancha.includes('plancha'));
  assert.equal(withPlancha.includes('pfanne'), false);
  assert.ok(withPlancha.includes('herd'));

  const restored = getSelectedEquipment(recipe, [], catalog);
  assert.ok(restored.includes('pfanne'));

  const ofengemuese = loadRecipe('ofengemuese-mit-feta');
  const withAirfryer = getSelectedEquipment(ofengemuese, ['airfryer'], catalog);
  assert.ok(withAirfryer.includes('airfryer'));
  assert.equal(withAirfryer.includes('backofen'), false);
  assert.equal(withAirfryer.includes('backblech'), false);

  const replacements = equipmentReplacements(catalog, ['backofen', 'airfryer']);
  assert.equal(replacements.get('backofen'), 'airfryer');
});

test('plancha and teppan flow variants replace preheat and frying for pancakes', () => {
  const catalog = loadCatalog();
  const recipe = loadRecipe('wk-amerikanisch-pancakes');

  const baseSteps = resolveRecipeSteps(recipe, getSelectedEquipment(recipe, undefined, catalog), catalog);
  assert.deepEqual(baseSteps.map((step) => step.id), ['teig', 'quellen', 'erhitzen', 'ausbacken', 'servieren']);

  for (const key of ['plancha', 'teppan']) {
    const selected = getSelectedEquipment(recipe, [key], catalog);
    const steps = resolveRecipeSteps(recipe, selected, catalog);
    assert.deepEqual(steps.map((step) => step.id), ['teig', 'quellen', `${key}-ausbacken`, 'servieren']);
    const adapted = steps.find((step) => step.id === `${key}-ausbacken`);
    assert.equal(adapted?.equipmentIds?.includes(key), true);
    assert.match(adapted?.instruction ?? '', /große, wärmespeichernde Fläche/);
    const phases = resolveRecipePhases(recipe, selected);
    assert.match(phases[1]?.name ?? '', /Plancha|Teppan/);
    assert.equal(resolveRecipeTotalMinutes(recipe, selected), 33);
    const offsets = stepStartOffsets(recipe, selected, catalog);
    assert.equal(offsets.has(`${key}-ausbacken`), true);
  }
});

test('kartoffelpuffer flow variants adapt plancha, teppan and air fryer with their own equipment', () => {
  const catalog = loadCatalog();
  const recipe = loadRecipe('de-kartoffelpuffer');
  for (const key of ['plancha', 'teppan', 'airfryer']) {
    const selected = getSelectedEquipment(recipe, [key], catalog);
    const steps = resolveRecipeSteps(recipe, selected, catalog);
    assert.deepEqual(steps.map((step) => step.id), ['vorbereiten', `${key}-garen`, 'servieren']);
    assert.equal(steps[1]?.equipmentIds?.includes(key), true);
    assert.equal(selected.includes('pfanne'), false);
    if (key === 'airfryer') {
      assert.equal(selected.includes('herd'), false);
      assert.match(steps[1]?.equipmentState ?? '', /190 °C/);
    } else {
      assert.equal(selected.includes('herd'), true);
    }
  }
});

test('air fryer supersedes oven and baking tray and adapts steps and phases', () => {
  const catalog = loadCatalog();
  const recipe = loadRecipe('ofengemuese-mit-feta');
  const selected = getSelectedEquipment(recipe, ['airfryer'], catalog);
  assert.equal(selected.includes('backofen'), false);
  assert.equal(selected.includes('backblech'), false);
  const steps = resolveRecipeSteps(recipe, selected, catalog);
  const garen = steps.find((step) => step.id === 'im-ofen-garen');
  assert.deepEqual(garen?.equipmentIds, ['airfryer']);
  assert.match(garen?.instruction ?? '', /Airfryer-Korb/);
  assert.equal(garen?.variantEquipmentId, 'airfryer');
  assert.equal(resolveRecipePhases(recipe, selected)[0]?.name, 'Im Heißluftfritteusen-Korb garen');
});

test('kitchen machine flow variant merges soup steps and supersedes pot, stove and blender', () => {
  const catalog = loadCatalog();
  const recipe = loadRecipe('kuerbissuppe-mit-ingwer');
  const baseSteps = resolveRecipeSteps(recipe, getSelectedEquipment(recipe, undefined, catalog), catalog);
  assert.deepEqual(baseSteps.map((step) => step.id), ['gemuese-anduensten', 'koecheln', 'puerieren', 'servieren']);

  const selected = getSelectedEquipment(recipe, ['kuechenmaschine'], catalog);
  assert.ok(selected.includes('kuechenmaschine'));
  assert.equal(selected.includes('topf'), false);
  assert.equal(selected.includes('herd'), false);
  assert.equal(selected.includes('stabmixer'), false);

  const steps = resolveRecipeSteps(recipe, selected, catalog);
  assert.deepEqual(steps.map((step) => step.id), ['kuechenmaschine-anduensten', 'kuechenmaschine-garen-puerieren', 'servieren']);
  assert.deepEqual(steps[0]?.equipmentIds, ['kuechenmaschine']);
  assert.match(steps[1]?.instruction ?? '', /höchster Stufe/);
  assert.equal(resolveRecipeTotalMinutes(recipe, selected), 26);
  const offsets = stepStartOffsets(recipe, selected, catalog);
  assert.equal(offsets.get('kuechenmaschine-garen-puerieren'), 4);
  assert.equal(offsets.get('servieren'), 22);
});

test('grill flow variants replace pan steps and step variants map replaced equipment', () => {
  const catalog = loadCatalog();
  const steak = loadRecipe('steak-mit-kartoffeln');
  const selected = getSelectedEquipment(steak, ['gasgrill'], catalog);
  assert.equal(selected.includes('pfanne'), false);
  const steps = resolveRecipeSteps(steak, selected, catalog);
  assert.deepEqual(
    steps.map((step) => step.id),
    ['kartoffeln-aufsetzen', 'steak-vorbereiten', 'gasgrill-vorheizen', 'gasgrill-steak-grillen', 'steak-ruhen'],
  );
  assert.equal(steps[2]?.equipmentIds?.includes('gasgrill'), true);
  assert.equal(resolveRecipePhases(steak, selected).find((phase) => phase.id === 'pfanne')?.name, 'Gasgrill vorheizen');

  const okonomiyaki = loadRecipe('as-okonomiyaki');
  const planchaSelected = getSelectedEquipment(okonomiyaki, ['plancha'], catalog);
  const resolved = resolveRecipeSteps(okonomiyaki, planchaSelected, catalog);
  const garen = resolved.find((step) => step.id === 'garen');
  assert.equal(garen?.equipmentIds?.includes('plancha'), true);
  assert.equal(garen?.equipmentIds?.includes('pfanne'), false);
});
