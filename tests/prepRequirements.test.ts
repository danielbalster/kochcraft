import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { compileRecipe } from '../src/lib/foodCompiler.ts';
import {
  advanceTasks,
  effectiveHeatUpMinutes,
  effectiveLeadTimeMinutes,
  flowPhasesWithLead,
  heatUpTasks,
  ingredientPrepTasks,
  leadTimeTasks,
  preparationChecklist,
} from '../src/lib/prepRequirements.ts';
import { validateRecipe } from '../src/lib/recipeValidation.ts';
import type { EquipmentItem, Recipe } from '../src/lib/types.ts';

const catalog: EquipmentItem[] = [
  { id: 'backofen', name: 'Backofen', category: 'Backen', heatUpMinutes: 15 },
  { id: 'plancha', name: 'Plancha-Grillplatte', category: 'Kochen', heatUpMinutes: 10 },
];

function sampleRecipe(): Recipe {
  return {
    id: 'test',
    title: 'Testrezept',
    description: 'Test',
    images: [],
    servings: 2,
    seasons: ['all'],
    tags: [],
    totalMinutes: 20,
    leadTimeMinutes: 0,
    bufferMinutes: 5,
    ingredients: [
      { id: 'butter', name: 'Butter', mandatory: true, prepRequirement: { label: 'Zimmertemperatur', durationMinutes: 30 } },
      { id: 'salz', name: 'Salz', mandatory: true },
    ],
    equipment: [
      { id: 'backofen', mandatory: true },
      { id: 'plancha', mandatory: false },
    ],
    phases: [{ id: 'backen', name: 'Backen', startMinute: 0, durationMinutes: 20 }],
    preparation: [{ id: 'vorbereiten', title: 'Zutaten bereitstellen', durationMinutes: 10 }],
    steps: [{ id: 's1', phaseId: 'backen', title: 'Backen', instruction: 'Backen.', durationMinutes: 20 }],
  };
}

test('effective heat-up prefers recipe override and disables on zero', () => {
  const oven = catalog[0];
  assert.equal(effectiveHeatUpMinutes({ id: 'backofen', mandatory: true }, oven), 15);
  assert.equal(effectiveHeatUpMinutes({ id: 'backofen', mandatory: true, heatUpMinutes: 20 }, oven), 20);
  assert.equal(effectiveHeatUpMinutes({ id: 'backofen', mandatory: true, heatUpMinutes: 0 }, oven), undefined);
  assert.equal(effectiveHeatUpMinutes({ id: 'plancha', mandatory: true }, undefined), undefined);
});

test('heat-up tasks respect selection and explicit preheat tasks', () => {
  const recipe = sampleRecipe();
  const mandatoryOnly = heatUpTasks(recipe, catalog);
  assert.deepEqual(mandatoryOnly.map((task) => task.id), ['heatup:backofen']);
  assert.equal(mandatoryOnly[0].title, 'Backofen vorheizen');
  assert.equal(mandatoryOnly[0].durationMinutes, 15);

  const withPlancha = heatUpTasks(recipe, catalog, ['backofen', 'plancha']);
  assert.deepEqual(withPlancha.map((task) => task.id), ['heatup:backofen', 'heatup:plancha']);

  const explicit = sampleRecipe();
  explicit.preparation.push({ id: 'ofen', title: 'Backofen vorheizen', durationMinutes: 10, equipmentIds: ['backofen'] });
  assert.deepEqual(heatUpTasks(explicit, catalog).map((task) => task.id), []);
});

test('ingredient requirements generate tasks and merge into checklist order', () => {
  const recipe = sampleRecipe();
  const ingredientTasks = ingredientPrepTasks(recipe);
  assert.deepEqual(ingredientTasks, [
    {
      id: 'ingredient-prep:butter',
      title: 'Butter: Zimmertemperatur',
      description: undefined,
      durationMinutes: 30,
      ingredientIds: ['butter'],
    },
  ]);

  const checklist = preparationChecklist(recipe, catalog);
  assert.deepEqual(checklist.map((task) => task.id), [
    'heatup:backofen',
    'vorbereiten',
    'ingredient-prep:butter',
  ]);
  assert.deepEqual(advanceTasks(recipe, catalog).map((task) => task.id), [
    'heatup:backofen',
    'ingredient-prep:butter',
  ]);
});

test('effective lead time derives from advance tasks with manual value as floor', () => {
  const recipe = sampleRecipe();
  assert.equal(effectiveLeadTimeMinutes(recipe, catalog), 30);
  assert.equal(effectiveLeadTimeMinutes({ ...recipe, leadTimeMinutes: 45 }, catalog), 45);
  assert.equal(effectiveLeadTimeMinutes({ ...recipe, ingredients: [{ id: 'salz', name: 'Salz', mandatory: true }] }, catalog), 15);
  assert.equal(effectiveLeadTimeMinutes(recipe, [], ['backofen']), 30);

  const longPrep = sampleRecipe();
  longPrep.ingredients = [{ id: 'salz', name: 'Salz', mandatory: true }];
  longPrep.preparation.push({ id: 'weichen', title: 'Einweichen', durationMinutes: 90 });
  assert.equal(effectiveLeadTimeMinutes(longPrep, catalog), 90);
});

test('lead time tasks include only advance-relevant tasks', () => {
  const recipe = sampleRecipe();
  recipe.preparation.push({ id: 'weichen', title: 'Einweichen', durationMinutes: 90 });
  assert.deepEqual(leadTimeTasks(recipe, catalog).map((task) => task.id), [
    'heatup:backofen',
    'weichen',
    'ingredient-prep:butter',
  ]);
});

test('flow phases shift recipe phases and place advance tasks in the lead segment', () => {
  const recipe = sampleRecipe();
  const lead = 30;
  const flow = flowPhasesWithLead(recipe, leadTimeTasks(recipe, catalog), lead);
  assert.equal(flow.totalMinutes, 50);
  assert.deepEqual(flow.phases.map((phase) => phase.id), [
    'lead:heatup:backofen',
    'lead:ingredient-prep:butter',
    'backen',
  ]);
  const oven = flow.phases[0];
  assert.equal(oven.startMinute, 15);
  assert.equal(oven.durationMinutes, 15);
  assert.equal(flow.phases[2].startMinute, 30);
  assert.equal(flowPhasesWithLead(recipe, [], 0).totalMinutes, 20);
});

test('compiler derives lead time from option requirements', () => {
  const recipe = sampleRecipe();
  recipe.ingredients = [{ id: 'salz', name: 'Salz', mandatory: true }];
  recipe.equipment = [{ id: 'topf', mandatory: true }];
  recipe.compiler = {
    slots: [
      {
        id: 'basis',
        name: 'Basis',
        selection: 'single',
        required: true,
        defaultOptionIds: ['a'],
        options: [
          {
            id: 'a',
            name: 'A',
            ingredients: [
              {
                id: 'reis',
                name: 'Reis',
                mandatory: true,
                prepRequirement: { label: 'Abspülen', durationMinutes: 45 },
              },
            ],
          },
        ],
      },
    ],
  };
  const compiled = compileRecipe(recipe);
  assert.equal(compiled.leadTimeMinutes, 45);
});

test('validation reports requirement and heat-up errors', () => {
  const recipe = sampleRecipe();
  recipe.ingredients[0].prepRequirement = { label: ' ', durationMinutes: -5 };
  recipe.equipment[0].heatUpMinutes = -3;
  const issues = validateRecipe(recipe);
  const messages = issues.map((issue) => issue.message).join(' | ');
  assert.match(messages, /Bezeichnung für den Vorbereitungszustand/);
  assert.match(messages, /Wartezeit von Zutat "Butter"/);
  assert.match(messages, /Vorheizzeit von "backofen"/);
});

test('seed catalog and recipes carry prep requirements', () => {
  const equipment = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'equipment.json'), 'utf8'),
  ) as { equipment: EquipmentItem[] };
  const oven = equipment.equipment.find((item) => item.id === 'backofen');
  assert.ok(oven?.heatUpMinutes && oven.heatUpMinutes > 0);
  const plancha = equipment.equipment.find((item) => item.id === 'plancha');
  assert.ok(plancha?.heatUpMinutes && plancha.heatUpMinutes > 0);

  const hummus = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'recipes', 'ar-hummus.json'), 'utf8'),
  ) as Recipe;
  assert.equal(hummus.ingredients.find((ingredient) => ingredient.id === 'kichererbsen')?.prepRequirement?.label, 'Abtropfen');
  const kaesekuchen = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'recipes', 'de-kaesekuchen.json'), 'utf8'),
  ) as Recipe;
  assert.equal(kaesekuchen.ingredients.find((ingredient) => ingredient.id === 'butter')?.prepRequirement?.label, 'Zimmertemperatur');
});
