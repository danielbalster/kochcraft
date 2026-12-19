import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAssistantPlan } from '../src/lib/assistants.ts';
import { buildMenuPlan } from '../src/lib/menus.ts';
import { normalizeImportedRecipe } from '../src/lib/recipeEditor.ts';
import { validateRecipe } from '../src/lib/recipeValidation.ts';
import { resolveStep } from '../src/lib/recipes.ts';
import {
  COMMON_STEP_TESTS,
  createStepTestFromTemplate,
  stepTestTargetLabel,
} from '../src/lib/stepTests.ts';
import type { Menu, Recipe, StepTest } from '../src/lib/types.ts';

function testEntry(): StepTest {
  return {
    id: 'pruefung-kerntemperatur',
    kind: 'temperature',
    label: 'Kerntemperatur',
    description: 'Die Kerntemperatur im Inneren hat mindestens 60 °C erreicht.',
    targetValue: 60,
    unit: '°C',
  };
}

function sampleRecipe(): Recipe {
  return {
    id: 'test-steak',
    title: 'Teststeak',
    description: 'Test',
    images: [],
    servings: 2,
    seasons: ['all'],
    tags: ['Fleisch'],
    totalMinutes: 20,
    leadTimeMinutes: 0,
    bufferMinutes: 5,
    ingredients: [
      { id: 'steak', name: 'Rindersteak', amount: 2, unit: 'Stk.', mandatory: true },
      { id: 'teig', name: 'Teig', mandatory: true },
    ],
    equipment: [
      { id: 'pfanne', mandatory: true },
      { id: 'herd', mandatory: true },
    ],
    phases: [
      { id: 'garen', name: 'Garen', startMinute: 0, durationMinutes: 15 },
      { id: 'fertig', name: 'Fertigstellen', startMinute: 15, durationMinutes: 5 },
    ],
    preparation: [
      {
        id: 'teig-gehen',
        title: 'Teig gehen lassen',
        description: 'Teig abgedeckt 60 Minuten gehen lassen.',
        durationMinutes: 10,
        tests: [
          {
            id: 'pruefung-volumenprobe',
            kind: 'volume',
            label: 'Volumenprobe',
            description: 'Der Teig hat sich im Volumen verdoppelt.',
            targetValue: 2,
            unit: '×',
          },
        ],
      },
    ],
    steps: [
      {
        id: 'braten',
        phaseId: 'garen',
        title: 'Steak braten',
        instruction: 'Steak von beiden Seiten braten.',
        durationMinutes: 10,
        equipmentIds: ['pfanne', 'herd'],
        tests: [testEntry()],
        variants: {
          pfanne: {
            instruction: 'Steak in der Pfanne braten.',
            durationMinutes: 8,
            tests: [
              {
                id: 'pruefung-variante',
                kind: 'visual',
                label: 'Optische Prüfung',
                description: 'Die Oberfläche ist goldbraun.',
              },
            ],
          },
        },
      },
      {
        id: 'anrichten',
        phaseId: 'fertig',
        title: 'Anrichten',
        instruction: 'Steak anrichten.',
        durationMinutes: 2,
      },
    ],
  };
}

test('common step test templates cover the supported kinds and target labels', () => {
  const kinds = new Set(COMMON_STEP_TESTS.map((template) => template.kind));
  for (const kind of ['consistency', 'temperature', 'toothpick', 'visual', 'volume', 'peaks', 'custom']) {
    assert.ok(kinds.has(kind as never), `template for ${kind} should exist`);
  }
  const temperature = COMMON_STEP_TESTS.find((template) => template.kind === 'temperature')!;
  const created = createStepTestFromTemplate(temperature, 't1');
  assert.equal(created.label, 'Kerntemperatur');
  assert.equal(stepTestTargetLabel(created), '≥ 60 °C');
  assert.equal(stepTestTargetLabel({ id: 't2', kind: 'volume', label: 'Volumen', targetValue: 2, unit: '×' }), '2 ×');
  assert.equal(stepTestTargetLabel({ id: 't3', kind: 'custom', label: 'Eigen' }), undefined);
});

test('resolveStep applies variant tests and falls back to step tests', () => {
  const recipe = sampleRecipe();
  const step = recipe.steps[0];
  const withVariant = resolveStep(step, ['pfanne']);
  assert.equal(withVariant.tests?.[0].id, 'pruefung-variante');
  const withoutVariant = resolveStep(step, []);
  assert.equal(withoutVariant.tests?.[0].id, 'pruefung-kerntemperatur');
});

test('validation reports malformed step and preparation tests', () => {
  const recipe = sampleRecipe();
  recipe.steps[0].tests = [
    { id: 'dup', kind: 'custom', label: '' },
    { id: 'dup', kind: 'temperature', label: 'Kerntemperatur', targetValue: -5 },
  ];
  recipe.preparation[0].tests = [{ id: '', kind: 'custom', label: '' }];
  const issues = validateRecipe(recipe).map((issue) => issue.message).join(' | ');
  assert.match(issues, /Prüfungs-ID "dup"/);
  assert.match(issues, /braucht eine Bezeichnung/);
  assert.match(issues, /Zielwert von Prüfung/);
  assert.match(issues, /Prüfung in Aufgabe "Teig gehen lassen" hat keine ID/);
});

test('import normalization keeps and cleans step tests', () => {
  const recipe = sampleRecipe() as unknown as Record<string, unknown>;
  const normalized = normalizeImportedRecipe({
    ...recipe,
    steps: [
      {
        id: 'braten',
        phaseId: 'garen',
        title: 'Braten',
        instruction: 'Braten.',
        tests: [
          { id: 't1', kind: 'temperature', label: ' Kerntemperatur ', description: ' Text ', targetValue: 60, unit: ' °C ' },
          { id: 't2', kind: 'unknown', label: 'Eigene Prüfung' },
          { label: '' },
        ],
        variants: {
          pfanne: {
            instruction: 'In der Pfanne.',
            tests: [{ id: 'v1', kind: 'visual', label: 'Optische Prüfung' }],
          },
        },
      },
    ],
  } as Recipe);
  const tests = normalized.steps[0].tests;
  assert.equal(tests?.length, 2);
  assert.equal(tests?.[0].label, 'Kerntemperatur');
  assert.equal(tests?.[0].unit, '°C');
  assert.equal(tests?.[1].kind, 'custom');
  assert.equal(normalized.steps[0].variants?.pfanne.tests?.[0].kind, 'visual');
});

test('assistant plans and menu plans carry step and preparation tests', () => {
  const recipe = sampleRecipe();
  const plan = buildAssistantPlan({
    recipe,
    scenario: {
      recipeId: recipe.id,
      portions: 2,
      equipmentIds: ['pfanne', 'herd'],
      compilerSelection: {},
      includedSubRecipes: [],
      ingredientChecks: {},
      assistantCount: 1,
    },
  });
  const stepTask = plan.tasks.find((task) => task.id === 'step:braten');
  assert.equal(stepTask?.tests?.[0].id, 'pruefung-variante');
  const prepTask = plan.tasks.find((task) => task.kind === 'preparation');
  assert.equal(prepTask?.tests?.[0].kind, 'volume');

  const menu: Menu = {
    id: 'menu-test',
    name: 'Testmenü',
    assistantCount: 0,
    taskAssignments: {},
    courses: [
      { id: 'main', title: 'Hauptgang', entries: [{ id: 'entry', recipeId: recipe.id, portions: 2 }] },
    ],
  };
  const menuPlan = buildMenuPlan({ menu, recipesById: new Map([[recipe.id, recipe]]) });
  const menuStepTask = menuPlan.tasks.find((task) => task.kind === 'step' && task.sourceId === 'braten');
  assert.equal(menuStepTask?.tests?.[0].id, 'pruefung-variante');
  const menuPrepTask = menuPlan.tasks.find((task) => task.kind === 'preparation');
  assert.equal(menuPrepTask?.tests?.[0].kind, 'volume');
});

test('seed recipes carry common tests where applicable', async () => {
  const { readFileSync } = await import('node:fs');
  const { join } = await import('node:path');
  const load = (id: string) =>
    JSON.parse(readFileSync(join(process.cwd(), 'public', 'data', 'recipes', `${id}.json`), 'utf8')) as Recipe;

  const steak = load('steak-mit-kartoffeln');
  const steakTest = steak.steps.find((step) => step.id === 'steak-seite-2')?.tests?.find(
    (entry) => entry.kind === 'temperature',
  );
  assert.equal(steakTest?.targetValue, 60);
  assert.equal(steakTest?.unit, '°C');

  const bread = load('brot-backen');
  assert.ok(bread.steps.find((step) => step.id === 'gehen')?.tests?.some((entry) => entry.kind === 'volume'));
  assert.ok(bread.steps.find((step) => step.id === 'backen')?.tests?.some((entry) => entry.kind === 'toothpick'));

  const cake = load('de-kaesekuchen');
  assert.ok(cake.steps.find((step) => step.id === 'backen')?.tests?.some((entry) => entry.kind === 'toothpick'));

  const souffle = load('fr-souffle-au-fromage');
  assert.ok(
    souffle.steps.find((step) => step.id === 'eischnee-schlagen')?.tests?.some((entry) => entry.kind === 'peaks'),
  );

  const pancakes = load('de-apfel-pfannkuchen');
  const consistency = pancakes.steps.find((step) => step.id === 'teig-anruehren')?.tests?.find(
    (entry) => entry.kind === 'consistency',
  );
  assert.match(consistency?.description ?? '', /nicht zu flüssig/);

  const croissant = load('de-apfelkuchen');
  assert.ok(croissant.steps.find((step) => step.id === 'backen')?.tests?.some((entry) => entry.kind === 'visual'));
});
