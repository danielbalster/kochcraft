import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyRolePlan,
  buildAssistantPlan,
  clampAssistantCount,
  handoffsForTask,
  roleTasks,
} from '../src/lib/assistants.ts';
import type { AssistantScenario, Recipe } from '../src/lib/types.ts';
import {
  buildAssistantLink,
  createAssistantPayload,
  decodeAssistantPayload,
  encodeAssistantPayload,
  extractAssistantCode,
  payloadHash,
} from '../src/lib/assistantPayload.ts';

function sampleRecipe(): Recipe {
  return {
    id: 'test-pasta',
    title: 'Test-Pasta',
    description: 'Test',
    images: [],
    servings: 4,
    seasons: ['all'],
    tags: [],
    totalMinutes: 39,
    leadTimeMinutes: 0,
    bufferMinutes: 5,
    ingredients: [
      { id: 'zwiebel', name: 'Zwiebel', amount: 2, unit: 'Stück', mandatory: true },
      { id: 'butter', name: 'Butter', amount: 30, unit: 'g', mandatory: true },
      { id: 'nudeln', name: 'Nudeln', amount: 400, unit: 'g', mandatory: true },
    ],
    equipment: [
      { id: 'topf', mandatory: true },
      { id: 'herd', mandatory: true },
      { id: 'messer', mandatory: false },
    ],
    phases: [
      { id: 'vorbereiten', name: 'Vorbereiten', startMinute: 0, durationMinutes: 15 },
      { id: 'garen', name: 'Garen', startMinute: 15, durationMinutes: 20 },
      { id: 'fertig', name: 'Fertigstellen', startMinute: 35, durationMinutes: 4 },
    ],
    preparation: [
      {
        id: 'zutaten-vorbereiten',
        title: 'Zutaten vorbereiten',
        description: 'Zwiebeln würfeln.',
        durationMinutes: 10,
        ingredientIds: ['zwiebel', 'nudeln'],
        equipmentIds: ['messer'],
      },
    ],
    steps: [
      {
        id: 'zutaten',
        phaseId: 'vorbereiten',
        title: 'Zutaten vorbereiten',
        instruction: 'Zwiebeln fein würfeln.',
        durationMinutes: 15,
        equipmentIds: ['messer'],
        ingredients: [{ id: 'zwiebel', form: 'gewürfelt' }],
      },
      {
        id: 'sauce',
        phaseId: 'garen',
        title: 'Sauce kochen',
        instruction: 'Butter schmelzen und Zwiebeln anschwitzen.',
        durationMinutes: 15,
        equipmentIds: ['topf', 'herd'],
        ingredients: [{ id: 'butter' }, { id: 'zwiebel' }],
      },
      {
        id: 'nudeln',
        phaseId: 'garen',
        title: 'Nudeln kochen',
        instruction: 'Nudeln in Salzwasser garen.',
        durationMinutes: 20,
        equipmentIds: ['topf', 'herd'],
        ingredients: [{ id: 'nudeln' }],
      },
      {
        id: 'anrichten',
        phaseId: 'fertig',
        title: 'Anrichten',
        instruction: 'Alles auf Tellern anrichten.',
        durationMinutes: 2,
      },
    ],
  };
}

function sampleScenario(assistantCount = 2): AssistantScenario {
  return {
    recipeId: 'test-pasta',
    portions: 2,
    equipmentIds: ['topf', 'herd', 'messer'],
    compilerSelection: {},
    includedSubRecipes: [],
    ingredientChecks: {},
    assistantCount,
  };
}

test('buildAssistantPlan creates deterministic role plan covering every task once', () => {
  const recipe = sampleRecipe();
  const plan = buildAssistantPlan({ recipe, scenario: sampleScenario(2) });
  assert.equal(plan.roles.length, 3);
  assert.equal(plan.roles[0].id, 'chef');
  const assignedIds = plan.roles.flatMap((role) => role.taskIds);
  assert.equal(assignedIds.length, plan.tasks.length);
  assert.equal(new Set(assignedIds).size, plan.tasks.length);
  for (const task of plan.tasks) {
    assert.ok(assignedIds.includes(task.id));
  }
  assert.ok(plan.roles.some((role) => role.name === 'Vorbereitung'));
  assert.ok(plan.roles.some((role) => role.name === 'Sauce'));

  const repeat = buildAssistantPlan({ recipe, scenario: sampleScenario(2) });
  assert.deepEqual(repeat, plan);
});

test('assistant roles always fill the requested count when tasks exist', () => {
  const recipe = sampleRecipe();
  const plan = buildAssistantPlan({ recipe, scenario: sampleScenario(4) });
  assert.equal(plan.roles.length, 5);
  const assistantRoles = plan.roles.slice(1);
  assert.ok(assistantRoles.every((role) => role.taskIds.length > 0));
  assert.equal(clampAssistantCount(0), 1);
  assert.equal(clampAssistantCount(99), 6);
  assert.equal(clampAssistantCount(Number.NaN), 1);
});

test('derived handoffs connect preparation tasks to dependent steps across roles', () => {
  const recipe = sampleRecipe();
  const plan = buildAssistantPlan({ recipe, scenario: sampleScenario(2) });
  const chefHandoffs = plan.handoffs.filter((handoff) => handoff.toRoleId === 'chef');
  assert.ok(chefHandoffs.length > 0, 'chef waits on prepared noodles');
  const noodleStep = plan.tasks.find((task) => task.id === 'step:nudeln');
  assert.ok(noodleStep);
  const waiting = handoffsForTask(plan, 'step:nudeln');
  assert.ok(waiting.length > 0);
  assert.ok(waiting.every((handoff) => handoff.fromRoleId !== 'chef'));
  assert.ok(plan.handoffs.some((handoff) => handoff.toRoleId !== handoff.fromRoleId));
});

test('payload round-trips scenario and role plan assignments', () => {
  const recipe = sampleRecipe();
  const plan = buildAssistantPlan({ recipe, scenario: sampleScenario(2) });
  const payload = createAssistantPayload(plan, 'assist-1');
  const code = encodeAssistantPayload(payload);
  const decoded = decodeAssistantPayload(code);
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  assert.equal(decoded.payload.roleId, 'assist-1');
  assert.equal(decoded.payload.scenario.recipeId, 'test-pasta');
  assert.equal(decoded.payload.scenario.portions, 2);
  assert.equal(decoded.payload.scenario.assistantCount, 2);
  assert.deepEqual(
    decoded.payload.roles.map((role) => [role.id, role.name, role.taskIds]),
    plan.roles.map((role) => [role.id, role.name, role.taskIds]),
  );

  const base = 'https://danielbalster.github.io/kochcraft/';
  const link = buildAssistantLink(code, base);
  assert.equal(extractAssistantCode(link), code);
  assert.equal(extractAssistantCode(`  ${code}  `), code);
  assert.equal(extractAssistantCode('kein gueltiger code !'), null);
  assert.equal(payloadHash(code), payloadHash(code));
  assert.match(payloadHash(code), /^[0-9a-f]{8}$/);
});

test('payload keeps ingredient alternatives and rejects broken inputs', () => {
  const recipe = sampleRecipe();
  const scenario = sampleScenario(1);
  scenario.ingredientChecks = {
    zwiebel: { checked: true, alternative: 'Schalotte' },
    butter: { checked: true },
    nudeln: { checked: false },
  };
  const plan = buildAssistantPlan({ recipe, scenario });
  const code = encodeAssistantPayload(createAssistantPayload(plan, 'chef'));
  const decoded = decodeAssistantPayload(code);
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  assert.deepEqual(decoded.payload.scenario.ingredientChecks, {
    zwiebel: { checked: true, alternative: 'Schalotte' },
    butter: { checked: true },
  });

  assert.equal(decodeAssistantPayload('not-valid!!!').ok, false);
  const oldVersion = Buffer.from(JSON.stringify({ v: 99 })).toString('base64url');
  const wrongVersion = decodeAssistantPayload(oldVersion);
  assert.equal(wrongVersion.ok, false);
  if (!wrongVersion.ok) assert.match(wrongVersion.error, /Version/);
});

test('applyRolePlan keeps payload assignments and reassigns unknown tasks to the chef', () => {
  const recipe = sampleRecipe();
  const plan = buildAssistantPlan({ recipe, scenario: sampleScenario(2) });
  const payload = createAssistantPayload(plan, 'assist-1');
  const names = new Map(recipe.ingredients.map((ingredient) => [ingredient.id, ingredient.name]));
  const reassigned = applyRolePlan(plan, payload.roles, names);
  assert.deepEqual(
    reassigned.roles.map((role) => [role.id, role.taskIds]),
    plan.roles.map((role) => [role.id, role.taskIds]),
  );
  const assistant = roleTasks(reassigned, 'assist-1');
  assert.ok(assistant.length > 0);
  assert.equal(reassigned.roles[0].id, 'chef');
  assert.ok(roleTasks(reassigned, 'chef').some((task) => task.kind === 'step'));
});
