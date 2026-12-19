import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  applyCompilerPreset,
  compileRecipe,
  defaultCompilerSelection,
  hasCompiler,
  isCompilerPresetActive,
  isCompilerSelectionReady,
  resolveCompilerSelection,
} from '../src/lib/foodCompiler.ts';
import { validateRecipe } from '../src/lib/recipeValidation.ts';
import type { Recipe } from '../src/lib/types.ts';

function sampleRecipe(): Recipe {
  return {
    id: 'testrezept',
    title: 'Testrezept',
    description: 'Test',
    images: [],
    servings: 2,
    seasons: ['all'],
    tags: [],
    totalMinutes: 15,
    leadTimeMinutes: 0,
    bufferMinutes: 5,
    ingredients: [
      { id: 'basis', name: 'Basis', amount: 100, unit: 'g', mandatory: true },
      { id: 'gewuerz', name: 'Gewürz', mandatory: true },
    ],
    equipment: [{ id: 'topf', mandatory: true }],
    phases: [
      { id: 'kochen', name: 'Kochen', startMinute: 0, durationMinutes: 10 },
      { id: 'fertig', name: 'Fertig', startMinute: 10, durationMinutes: 5 },
    ],
    preparation: [],
    steps: [
      { id: 'kochen-start', phaseId: 'kochen', title: 'Kochen', instruction: 'Kochen.', durationMinutes: 10 },
      { id: 'anrichten', phaseId: 'fertig', title: 'Anrichten', instruction: 'Anrichten.', durationMinutes: 5 },
    ],
    compiler: {
      guidance: [{ id: 'g1', title: 'Tipp', text: 'Text' }],
      presets: [
        {
          id: 'klassisch',
          name: 'Klassisch',
          description: 'Basis pur',
          selection: { sauce: ['sosse-a'], extras: [] },
        },
      ],
      slots: [
        {
          id: 'sauce',
          name: 'Sauce',
          selection: 'single',
          required: true,
          defaultOptionIds: ['sosse-a'],
          options: [
            {
              id: 'sosse-a',
              name: 'Sauce A',
              ingredients: [{ id: 'sauce', name: 'Sauce A', amount: 50, unit: 'ml', mandatory: true }],
            },
            {
              id: 'sosse-b',
              name: 'Sauce B',
              ingredients: [
                { id: 'sauce', name: 'Sauce B', amount: 80, unit: 'ml', mandatory: true },
                { id: 'extra-zutat', name: 'Extra', amount: 10, unit: 'g', mandatory: false },
              ],
              equipment: [{ id: 'pfanne', mandatory: true }],
              omitIngredientIds: ['gewuerz'],
              phases: [{ id: 'ziehen', name: 'Ziehen', startMinute: 15, durationMinutes: 10 }],
              preparation: [
                {
                  id: 'lange-vorbereitung',
                  title: 'Einlegen',
                  durationMinutes: 90,
                },
              ],
              steps: [
                {
                  id: 'sosse-b-vorbereiten',
                  afterStepId: 'kochen-start',
                  phaseId: 'kochen',
                  title: 'Sauce B vorbereiten',
                  instruction: 'Sauce B vorbereiten.',
                  durationMinutes: 3,
                },
                {
                  id: 'sosse-b-fertigstellen',
                  afterStepId: 'kochen-start',
                  phaseId: 'ziehen',
                  title: 'Sauce B ziehen lassen',
                  instruction: 'Sauce B ziehen lassen.',
                  durationMinutes: 10,
                },
              ],
            },
          ],
        },
        {
          id: 'extras',
          name: 'Extras',
          selection: 'multi',
          maxSelections: 2,
          defaultOptionIds: ['extra-a'],
          options: [
            {
              id: 'extra-a',
              name: 'Extra A',
              ingredients: [{ id: 'extra-a', name: 'Extra A', amount: 20, unit: 'g', mandatory: false }],
              steps: [
                {
                  id: 'extra-a-step',
                  afterStepId: 'anrichten',
                  phaseId: 'fertig',
                  title: 'Extra A ergänzen',
                  instruction: 'Extra A ergänzen.',
                  durationMinutes: 1,
                },
              ],
            },
            { id: 'extra-b', name: 'Extra B' },
            { id: 'extra-c', name: 'Extra C' },
          ],
        },
        {
          id: 'pflicht-ohne-default',
          name: 'Pflicht',
          selection: 'single',
          required: true,
          options: [{ id: 'einzige', name: 'Einzige' }],
        },
      ],
    },
  };
}

test('default and resolved selection respect defaults, validity and limits', () => {
  const recipe = sampleRecipe();
  const defaults = defaultCompilerSelection(recipe);
  assert.deepEqual(defaults.sauce, ['sosse-a']);
  assert.deepEqual(defaults.extras, ['extra-a']);
  assert.deepEqual(defaults['pflicht-ohne-default'], []);

  const resolved = resolveCompilerSelection(recipe, {
    sauce: ['unbekannt'],
    extras: ['extra-a', 'extra-b', 'extra-c'],
  });
  assert.deepEqual(resolved.sauce, []);
  assert.deepEqual(resolved.extras, ['extra-a', 'extra-b']);
  assert.deepEqual(resolved['pflicht-ohne-default'], []);

  const explicitEmpty = resolveCompilerSelection(recipe, { extras: [] });
  assert.deepEqual(explicitEmpty.extras, []);
  assert.deepEqual(explicitEmpty.sauce, ['sosse-a']);
});

test('selection readiness requires required slots', () => {
  const recipe = sampleRecipe();
  const defaults = defaultCompilerSelection(recipe);
  assert.equal(isCompilerSelectionReady(recipe, defaults), false);
  const resolved = resolveCompilerSelection(recipe, { ...defaults, 'pflicht-ohne-default': ['einzige'] });
  assert.equal(isCompilerSelectionReady(recipe, resolved), true);
});

test('compile merges ingredients, equipment, steps, timing and strips compiler', () => {
  const recipe = sampleRecipe();
  const selection = {
    sauce: ['sosse-b'],
    extras: ['extra-a'],
    'pflicht-ohne-default': ['einzige'],
  };
  const compiled = compileRecipe(recipe, selection);
  assert.equal(compiled.compiler, undefined);
  assert.equal(hasCompiler(compiled), false);

  const sauce = compiled.ingredients.find((ingredient) => ingredient.id === 'sauce');
  assert.equal(sauce?.name, 'Sauce B');
  assert.equal(sauce?.amount, 80);
  assert.equal(compiled.ingredients.some((ingredient) => ingredient.id === 'gewuerz'), false);
  assert.equal(compiled.ingredients.some((ingredient) => ingredient.id === 'extra-zutat'), true);

  const pfanne = compiled.equipment.find((item) => item.id === 'pfanne');
  assert.equal(pfanne?.mandatory, true);
  assert.equal(compiled.phases.some((phase) => phase.id === 'ziehen'), true);
  assert.equal(compiled.preparation.some((task) => task.id === 'lange-vorbereitung'), true);

  const stepIds = compiled.steps.map((step) => step.id);
  assert.deepEqual(stepIds, [
    'kochen-start',
    'sosse-b-vorbereiten',
    'sosse-b-fertigstellen',
    'anrichten',
    'extra-a-step',
  ]);

  assert.equal(compiled.totalMinutes, 25);
  assert.equal(compiled.leadTimeMinutes, 90);
});

test('presets set mentioned slots and report active state', () => {
  const recipe = sampleRecipe();
  const current = resolveCompilerSelection(recipe, { extras: ['extra-b'], 'pflicht-ohne-default': ['einzige'] });
  const preset = recipe.compiler!.presets![0];
  const next = applyCompilerPreset(recipe, preset, current);
  assert.deepEqual(next.sauce, ['sosse-a']);
  assert.deepEqual(next.extras, []);
  assert.deepEqual(next['pflicht-ohne-default'], ['einzige']);
  assert.equal(isCompilerPresetActive(recipe, preset, next), true);
  assert.equal(isCompilerPresetActive(recipe, preset, current), false);
});

test('seed compiler recipes are valid and compile with defaults', () => {
  const recipeDir = join(process.cwd(), 'public', 'data', 'recipes');
  const index = JSON.parse(readFileSync(join(recipeDir, 'index.json'), 'utf8')) as { recipes: string[] };
  const equipmentCatalog = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'equipment.json'), 'utf8'),
  ) as { equipment: { id: string }[] };
  const equipmentIds = new Set(equipmentCatalog.equipment.map((item) => item.id));
  const compilerFiles = index.recipes.filter((file) => {
    const recipe = JSON.parse(readFileSync(join(recipeDir, file), 'utf8')) as Recipe;
    return hasCompiler(recipe);
  });
  assert.equal(compilerFiles.length, 10);

  for (const file of compilerFiles) {
    const recipe = JSON.parse(readFileSync(join(recipeDir, file), 'utf8')) as Recipe;
    const issues = validateRecipe(recipe, { equipmentIds });
    assert.deepEqual(issues, [], `${file} should be valid: ${JSON.stringify(issues)}`);
    const selection = resolveCompilerSelection(recipe);
    assert.equal(isCompilerSelectionReady(recipe, selection), true, `${file} defaults should be ready`);
    const compiled = compileRecipe(recipe, selection);
    assert.equal(compiled.compiler, undefined);
    assert.ok(compiled.ingredients.length > 0, `${file} should have ingredients`);
    assert.ok(compiled.steps.length > 0, `${file} should have steps`);
    for (const step of compiled.steps) {
      assert.ok(
        compiled.phases.some((phase) => phase.id === step.phaseId),
        `${file} step ${step.id} phase ${step.phaseId} should exist`,
      );
    }
    const allImagesPresent = readdirSync(join(process.cwd(), 'public', 'media', 'recipes'));
    for (const image of recipe.images) {
      assert.ok(allImagesPresent.includes(image.split('/').pop() ?? ''), `${file} image ${image} should exist`);
    }
  }
});
