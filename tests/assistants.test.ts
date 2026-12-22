import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { validateRecipe } from '../src/lib/recipeValidation.ts';
import {
  applyRolePlan,
  buildAssistantPlan,
  clampAssistantCount,
  clampTimelineAssistantCount,
  deliveriesForTask,
  deriveLaneWaits,
  handoffsForTask,
  layoutTimelineRows,
  pipelineConsumerStart,
  pipelineProducerLatestStart,
  productionRateTotalMinutes,
  roleTasks,
  scheduleAssistantTasks,
  splitPreparationTask,
  taskActiveMinutes,
  taskActivity,
  taskEndOffset,
  taskScheduleActivity,
  taskSpanMinutes,
  taskWaitActivity,
  taskWaitMinutes,
} from '../src/lib/assistants.ts';
import type { AssistantScenario, AssistantTask, EquipmentItem, ProcessingItem, Recipe } from '../src/lib/types.ts';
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

test('disambiguates preparation and step tasks that share a title', () => {
  const plan = buildAssistantPlan({ recipe: sampleRecipe(), scenario: sampleScenario(1) });
  const titleOf = (id: string) => plan.tasks.find((task) => task.id === id)?.title;
  assert.equal(titleOf('prep:zutaten-vorbereiten'), 'Zutaten vorbereiten (Vorbereitung)');
  assert.equal(titleOf('step:zutaten'), 'Zutaten vorbereiten (Rezeptschritt)');
  assert.equal(titleOf('step:sauce'), 'Sauce kochen');
  assert.equal(titleOf('prep:zutaten-vorbereiten')?.includes('Rezeptschritt'), false);
});

test('groups cooking steps with derived substeps and combines seasoning as Würzen', () => {
  const recipe = sampleRecipe();
  recipe.steps = [
    {
      id: 'zutaten',
      phaseId: 'vorbereiten',
      title: 'Zutaten vorbereiten',
      instruction:
        'Schnitzel zwischen Folie dünn klopfen, salzen und pfeffern. Mehl, verquirlte Eier und Semmelbrösel in drei Teller geben.',
      durationMinutes: 12,
      equipmentIds: ['messer'],
      ingredients: [{ id: 'zwiebel' }],
    },
  ];
  const plan = buildAssistantPlan({ recipe, scenario: sampleScenario(1) });
  const step = plan.tasks.find((task) => task.id === 'step:zutaten');
  assert.ok(step?.substeps && step.substeps.length >= 2);
  assert.ok(step.substeps.some((substep) => substep.title === 'Schnitzel würzen'));
  assert.equal(step.substeps.some((substep) => /salzen|pfeffern/i.test(substep.title)), false);
  assert.equal(step.durationMinutes, 12);
  assert.equal(
    step.substeps.reduce((sum, substep) => sum + (substep.durationMinutes ?? 0), 0),
    12,
  );
  assert.equal(plan.tasks.some((task) => task.id.startsWith('step:zutaten:')), false);

  const decimalRecipe = sampleRecipe();
  decimalRecipe.steps = [
    {
      id: 'schneiden',
      phaseId: 'vorbereiten',
      title: 'Zucchini schneiden',
      instruction: 'Zucchini in 0,5 cm dicke Scheiben schneiden und salzen.',
      durationMinutes: 8,
    },
  ];
  const decimalPlan = buildAssistantPlan({ recipe: decimalRecipe, scenario: sampleScenario(1) });
  const decimalStep = decimalPlan.tasks.find((task) => task.id === 'step:schneiden');
  assert.ok(decimalStep?.substeps && decimalStep.substeps.length >= 2);
  assert.ok(decimalStep.substeps.some((substep) => substep.title.includes('0,5 cm')));
  assert.equal(decimalStep.substeps.some((substep) => substep.title === '0'), false);

  const seasoned = splitPreparationTask(
    {
      id: 'season',
      title: 'Fleisch vorbereiten',
      description: 'Fleisch salzen und pfeffern. Mit Salz und Pfeffer abschmecken.',
      durationMinutes: 8,
    },
    recipe,
  );
  assert.deepEqual(
    seasoned.map((subtask) => subtask.title),
    ['Fleisch würzen', 'Würzen'],
  );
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

test('targeted advance tasks reverse schedule from the dependent step', () => {
  const recipe: Recipe = {
    ...sampleRecipe(),
    id: 'test-bread',
    totalMinutes: 80,
    equipment: [{ id: 'backofen', mandatory: true }],
    phases: [
      { id: 'gehen', name: 'Gehen', startMinute: 0, durationMinutes: 60 },
      { id: 'backen', name: 'Backen', startMinute: 60, durationMinutes: 20 },
    ],
    preparation: [],
    steps: [
      {
        id: 'gehen',
        phaseId: 'gehen',
        title: 'Teig gehen lassen',
        instruction: 'Teig abgedeckt gehen lassen.',
        durationMinutes: 60,
      },
      {
        id: 'backen',
        phaseId: 'backen',
        title: 'Brot backen',
        instruction: 'Brot im Ofen backen.',
        durationMinutes: 20,
        equipmentIds: ['backofen'],
      },
    ],
  };
  const scenario: AssistantScenario = {
    ...sampleScenario(1),
    recipeId: recipe.id,
    equipmentIds: ['backofen'],
  };
  const plan = buildAssistantPlan({
    recipe,
    scenario,
    catalog: [{ id: 'backofen', name: 'Backofen', category: 'Backen', heatUpMinutes: 15 }],
  });
  const bakeStep = plan.tasks.find((task) => task.id === 'step:backen');
  const heatUp = plan.tasks.find((task) => task.id === 'prep:heatup:backofen');
  assert.ok(bakeStep);
  assert.ok(heatUp);
  assert.equal(heatUp.startOffsetMinutes, 45);
  assert.equal(heatUp.startOffsetMinutes + (heatUp.durationMinutes ?? 0), 60);
  assert.equal(bakeStep.startOffsetMinutes, 60);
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

function parallelRecipe(): Recipe {
  return {
    id: 'test-parallel',
    title: 'Test Parallel',
    description: 'Test',
    images: [],
    servings: 2,
    seasons: ['all'],
    tags: [],
    totalMinutes: 20,
    leadTimeMinutes: 0,
    bufferMinutes: 5,
    ingredients: [
      { id: 'kartoffeln', name: 'Kartoffeln', amount: 4, unit: 'Stück', mandatory: true },
      { id: 'zwiebeln', name: 'Zwiebeln', amount: 2, unit: 'Stück', mandatory: true },
    ],
    equipment: [
      { id: 'topf', mandatory: true },
      { id: 'herd', mandatory: true },
      { id: 'messer', mandatory: false },
    ],
    phases: [{ id: 'garen', name: 'Garen', startMinute: 0, durationMinutes: 20 }],
    preparation: [
      {
        id: 'kartoffeln-prep',
        title: 'Kartoffeln schälen und schneiden',
        description: 'Kartoffeln schälen, waschen und schneiden.',
        durationMinutes: 10,
        ingredientIds: ['kartoffeln'],
        equipmentIds: ['messer'],
      },
      {
        id: 'zwiebeln-prep',
        title: 'Zwiebeln schneiden',
        description: 'Zwiebeln fein würfeln.',
        durationMinutes: 4,
        ingredientIds: ['zwiebeln'],
      },
    ],
    steps: [
      {
        id: 'garen',
        phaseId: 'garen',
        title: 'Alles garen',
        instruction: 'Kartoffeln und Zwiebeln in den Topf geben und garen.',
        durationMinutes: 5,
        equipmentIds: ['topf', 'herd'],
        ingredients: [{ id: 'kartoffeln' }, { id: 'zwiebeln' }],
      },
    ],
  };
}

test('splitPreparationTask derives subtasks and honors explicit editable subtasks', () => {
  const recipe = parallelRecipe();
  const derived = splitPreparationTask(recipe.preparation[0], recipe);
  assert.equal(derived.length, 2);
  assert.deepEqual(
    derived.map((subtask) => subtask.title),
    ['Kartoffeln schälen', 'Kartoffeln schneiden'],
  );
  assert.equal(
    derived.reduce((sum, subtask) => sum + (subtask.durationMinutes ?? 0), 0),
    10,
  );

  const described = splitPreparationTask(
    {
      id: 'gemuese',
      title: 'Gemüse vorbereiten',
      description: 'Möhren schälen. Zwiebeln schneiden.',
      durationMinutes: 8,
      ingredientIds: ['kartoffeln'],
    },
    recipe,
  );
  assert.equal(described.length, 2);
  assert.equal(described[0].title, 'Möhren schälen');
  assert.equal(described[1].title, 'Zwiebeln schneiden');

  const processings: ProcessingItem[] = [
    { id: 'tournieren', name: 'tournieren', action: 'tournieren' },
    { id: 'waelzen', name: 'wälzen', action: 'wälzen' },
  ];
  const custom = splitPreparationTask(
    {
      id: 'custom',
      title: 'Möhren tournieren und wälzen',
      durationMinutes: 6,
      ingredientIds: ['kartoffeln'],
    },
    recipe,
    processings,
  );
  assert.deepEqual(
    custom.map((subtask) => subtask.title),
    ['Möhren tournieren', 'Möhren wälzen'],
  );

  const explicit = splitPreparationTask(
    {
      id: 'explicit',
      title: 'Gemüse vorbereiten',
      durationMinutes: 10,
      ingredientIds: ['kartoffeln'],
      subtasks: [
        {
          id: 'schaelen',
          title: 'Möhren schälen',
          durationMinutes: 4,
          processings: ['schaelen'],
          ingredientIds: ['kartoffeln'],
        },
        {
          id: 'schneiden',
          title: 'Möhren schneiden',
          processings: ['schneiden'],
          ingredientIds: ['kartoffeln'],
        },
      ],
    },
    recipe,
    processings,
  );
  assert.deepEqual(
    explicit.map((subtask) => [subtask.id, subtask.title, subtask.durationMinutes]),
    [
      ['schaelen', 'Möhren schälen', 4],
      ['schneiden', 'Möhren schneiden', 6],
    ],
  );
  assert.deepEqual(explicit[0].processings, ['schaelen']);
});

test('buildAssistantPlan keeps explicit subtasks, processings and task assignments', () => {
  const recipe = parallelRecipe();
  recipe.ingredients.push({ id: 'moehren', name: 'Möhren', amount: 2, unit: 'Stück', mandatory: true });
  recipe.preparation = [
    {
      id: 'gemuese',
      title: 'Gemüse vorbereiten',
      durationMinutes: 10,
      ingredientIds: ['moehren'],
      subtasks: [
        {
          id: 'schaelen',
          title: 'Möhren schälen',
          durationMinutes: 4,
          processings: ['schaelen'],
          ingredientIds: ['moehren'],
        },
        {
          id: 'schneiden',
          title: 'Möhren schneiden',
          durationMinutes: 6,
          processings: ['schneiden'],
          ingredientIds: ['moehren'],
        },
      ],
    },
  ];
  recipe.steps = [
    {
      id: 'garen',
      phaseId: 'garen',
      title: 'Möhren garen',
      instruction: 'Möhren in den Topf geben und garen.',
      durationMinutes: 5,
      equipmentIds: ['topf', 'herd'],
      ingredients: [{ id: 'moehren' }],
    },
  ];
  const plan = buildAssistantPlan({
    recipe,
    scenario: sampleScenario(1),
    taskAssignments: {
      'prep:gemuese': 'assist-1',
    },
  });
  const group = plan.tasks.find((task) => task.id === 'prep:gemuese');
  assert.ok(group);
  assert.deepEqual(
    group.substeps?.map((subtask) => [subtask.id, subtask.title, subtask.durationMinutes]),
    [
      ['schaelen', 'Möhren schälen', 4],
      ['schneiden', 'Möhren schneiden', 6],
    ],
  );
  assert.deepEqual(group.substeps?.[0].processings, ['schaelen']);
  assert.deepEqual(group.processingIds, ['schaelen', 'schneiden']);
  assert.equal(group.roleId, 'assist-1');
  assert.equal(group.durationMinutes, 10);
  assert.equal(plan.tasks.some((task) => task.parentTaskId), false);
  assert.equal(plan.tasks.some((task) => task.id === 'prep:gemuese:schaelen'), false);
  assert.ok(roleTasks(plan, 'assist-1').some((task) => task.id === 'prep:gemuese'));
  const assignedIds = plan.roles.flatMap((role) => role.taskIds);
  assert.equal(assignedIds.length, plan.tasks.length);
  assert.equal(new Set(assignedIds).size, plan.tasks.length);
  const handoff = plan.handoffs.find(
    (entry) => entry.fromTaskId === 'prep:gemuese' && entry.toTaskId === 'step:garen',
  );
  assert.ok(handoff);
  assert.equal(handoff.toRoleId, 'chef');
  const step = plan.tasks.find((task) => task.id === 'step:garen');
  assert.ok(step);
  assert.ok(step.startOffsetMinutes >= 10);
  assert.equal(handoff.deadlineOffsetMinutes, step.startOffsetMinutes);

  const legacyAssignmentPlan = buildAssistantPlan({
    recipe,
    scenario: sampleScenario(1),
    taskAssignments: { 'prep:gemuese:schneiden': 'assist-1' },
  });
  assert.equal(legacyAssignmentPlan.tasks.find((task) => task.id === 'prep:gemuese')?.roleId, 'assist-1');
  assert.equal(clampTimelineAssistantCount(0), 0);
  assert.equal(clampTimelineAssistantCount(99), 6);
});

test('task assignments reschedule lanes, derive delivery waits and expose busy and waiting states', () => {
  const recipe = parallelRecipe();
  const scenario = sampleScenario(1);
  const prepIds = ['prep:kartoffeln-prep', 'prep:zwiebeln-prep'];
  const assignments: Record<string, string> = {
    'step:garen': 'chef',
  };
  for (const id of prepIds) assignments[id] = 'assist-1';
  const plan = buildAssistantPlan({ recipe, scenario, taskAssignments: assignments });
  for (const id of prepIds) {
    const task = plan.tasks.find((entry) => entry.id === id);
    assert.ok(task);
    assert.equal(task.roleId, 'assist-1');
  }
  const step = plan.tasks.find((task) => task.id === 'step:garen');
  assert.ok(step);
  assert.equal(step.roleId, 'chef');
  const assistantTasks = roleTasks(plan, 'assist-1');
  const lastPrepEnd = Math.max(
    ...assistantTasks.map((task) => task.startOffsetMinutes + (task.durationMinutes ?? 0)),
  );
  assert.ok(step.startOffsetMinutes >= lastPrepEnd);

  const chefWaits = deriveLaneWaits(plan, 'chef');
  assert.ok(chefWaits.some((wait) => wait.reason === 'handoff' && wait.taskId === step.id));
  const potatoGroup = plan.tasks.find((entry) => entry.id === 'prep:kartoffeln-prep');
  assert.equal(potatoGroup?.substeps?.length, 2);
  assert.equal(potatoGroup?.substeps?.[0].title, 'Kartoffeln schälen');
  const deliveries = deliveriesForTask(plan, 'prep:kartoffeln-prep');
  assert.ok(deliveries.length > 0);
  assert.ok(deliveries.every((handoff) => handoff.deadlineOffsetMinutes >= step.startOffsetMinutes));

  const busyTask: AssistantTask = {
    id: 'busy',
    kind: 'preparation',
    sourceId: 'busy',
    roleId: 'chef',
    title: 'Kartoffeln schälen',
    instruction: 'Kartoffeln schälen.',
    durationMinutes: 5,
    startOffsetMinutes: 0,
    ingredientIds: [],
    equipmentIds: [],
  };
  const processTask: AssistantTask = {
    ...busyTask,
    id: 'process',
    title: 'Kartoffeln kochen',
    instruction: 'Kartoffeln aufsetzen und kochen.',
    durationMinutes: undefined,
    backgroundTimer: { label: 'Kartoffeln kochen', minutes: 20 },
  };
  const passiveTask: AssistantTask = {
    ...busyTask,
    id: 'passive',
    title: 'Teig gehen lassen',
    instruction: 'Teig abgedeckt gehen lassen.',
    durationMinutes: 60,
  };
  const breadingTask: AssistantTask = {
    ...busyTask,
    id: 'breading',
    title: 'Eiern',
    instruction: 'Schnitzel durch die verquirlten Eier ziehen.',
    durationMinutes: 1,
  };
  const restingTask: AssistantTask = {
    ...busyTask,
    id: 'resting',
    title: 'Zucchini salzen',
    instruction: 'Auf Küchenpapier 10 Minuten ziehen lassen.',
    durationMinutes: 10,
  };
  assert.equal(taskActivity(busyTask), 'busy');
  assert.equal(taskActivity(processTask), 'waiting');
  assert.equal(taskSpanMinutes(processTask), 20);
  assert.equal(taskActiveMinutes(processTask), 2);
  assert.equal(taskWaitMinutes(processTask), 18);
  assert.equal(taskActivity(passiveTask), 'waiting');
  assert.equal(taskActiveMinutes(passiveTask), 0);
  assert.equal(taskWaitMinutes(passiveTask), 60);
  assert.equal(taskActivity(breadingTask), 'busy');
  assert.equal(taskActivity(restingTask), 'waiting');
});

test('concurrent steps in sequential phases stay parallel unless explicitly dependent', () => {
  const recipe = sampleRecipe();
  recipe.preparation = [];
  recipe.phases = [
    { id: 'garen', name: 'Kartoffeln garen', startMinute: 0, durationMinutes: 18 },
    { id: 'pulpo', name: 'Pulpo schneiden', startMinute: 18, durationMinutes: 5 },
    { id: 'fertig', name: 'Anrichten', startMinute: 23, durationMinutes: 4 },
  ];
  recipe.steps = [
    {
      id: 'kartoffeln-garen',
      phaseId: 'garen',
      title: 'Kartoffeln garen',
      instruction: 'Kartoffeln garen.',
      durationMinutes: 18,
      concurrent: true,
    },
    {
      id: 'pulpo-vorbereiten',
      phaseId: 'pulpo',
      title: 'Pulpo schneiden',
      instruction: 'Pulpo schneiden.',
      durationMinutes: 5,
      concurrent: true,
    },
    {
      id: 'anrichten',
      phaseId: 'fertig',
      title: 'Anrichten',
      instruction: 'Alles anrichten.',
      durationMinutes: 4,
      dependsOnStepIds: ['kartoffeln-garen', 'pulpo-vorbereiten'],
    },
  ];
  const plan = buildAssistantPlan({
    recipe,
    scenario: sampleScenario(1),
    taskAssignments: {
      'step:kartoffeln-garen': 'chef',
      'step:pulpo-vorbereiten': 'assist-1',
    },
  });
  const byId = (id: string) => plan.tasks.find((task) => task.id === id)!;
  const kartoffeln = byId('step:kartoffeln-garen');
  const pulpo = byId('step:pulpo-vorbereiten');
  const anrichten = byId('step:anrichten');
  assert.equal(kartoffeln.startOffsetMinutes, 0);
  assert.equal(pulpo.startOffsetMinutes, 0);
  assert.deepEqual(anrichten.dependsOnStepIds, ['kartoffeln-garen', 'pulpo-vorbereiten']);
  assert.ok(anrichten.startOffsetMinutes >= kartoffeln.startOffsetMinutes + taskSpanMinutes(kartoffeln));
  assert.ok(anrichten.startOffsetMinutes >= pulpo.startOffsetMinutes + taskSpanMinutes(pulpo));
});

test('non-concurrent steps across sequential phases never overlap even when an earlier step is delayed', () => {
  const recipe = sampleRecipe();
  recipe.totalMinutes = 40;
  recipe.equipment = [
    { id: 'messer', mandatory: true },
    { id: 'backofen', mandatory: true },
  ];
  recipe.phases = [
    { id: 'vorbereiten', name: 'Vorbereiten', startMinute: 0, durationMinutes: 10 },
    { id: 'backen', name: 'Backen', startMinute: 10, durationMinutes: 25 },
    { id: 'fertig', name: 'Fertigstellen', startMinute: 35, durationMinutes: 5 },
  ];
  recipe.preparation = [
    {
      id: 'arbeitsplatz',
      title: 'Arbeitsplatz einrichten',
      description: 'Messer und Blech bereitstellen.',
      durationMinutes: 5,
      equipmentIds: ['messer'],
    },
  ];
  recipe.steps = [
    {
      id: 'vorbereiten',
      phaseId: 'vorbereiten',
      title: 'Teig vorbereiten',
      instruction: 'Teig ausrollen und füllen.',
      durationMinutes: 10,
      equipmentIds: ['messer'],
    },
    {
      id: 'backen',
      phaseId: 'backen',
      title: 'Im Ofen backen',
      instruction: 'Im Ofen goldbraun backen.',
      durationMinutes: 25,
      equipmentIds: ['backofen'],
    },
    {
      id: 'servieren',
      phaseId: 'fertig',
      title: 'Servieren',
      instruction: 'Warm servieren.',
      durationMinutes: 5,
    },
  ];
  const scenario: AssistantScenario = {
    ...sampleScenario(1),
    equipmentIds: ['messer', 'backofen'],
  };
  const plan = buildAssistantPlan({ recipe, scenario });
  const byId = (id: string) => plan.tasks.find((task) => task.id === id)!;
  const prepare = byId('step:vorbereiten');
  const bake = byId('step:backen');
  const serve = byId('step:servieren');
  assert.ok(bake.startOffsetMinutes >= prepare.startOffsetMinutes + taskSpanMinutes(prepare));
  assert.ok(serve.startOffsetMinutes >= bake.startOffsetMinutes + taskSpanMinutes(bake));
});

test('preparation and step dependencies constrain scheduling across lanes', () => {
  const recipe = sampleRecipe();
  recipe.preparation = [
    {
      id: 'prep-a',
      title: 'Prep A',
      durationMinutes: 5,
      ingredientIds: ['zwiebel'],
      equipmentIds: ['messer'],
    },
    {
      id: 'prep-b',
      title: 'Prep B',
      durationMinutes: 4,
      ingredientIds: ['butter'],
      equipmentIds: ['messer'],
      dependsOnPreparationIds: ['prep-a'],
    },
  ];
  recipe.steps = [
    {
      id: 's1',
      phaseId: 'garen',
      title: 'Schritt 1',
      instruction: 'Schritt eins.',
      durationMinutes: 5,
      equipmentIds: ['topf'],
      concurrent: true,
    },
    {
      id: 's2',
      phaseId: 'garen',
      title: 'Schritt 2',
      instruction: 'Schritt zwei.',
      durationMinutes: 5,
      equipmentIds: ['topf'],
      concurrent: true,
      dependsOnStepIds: ['s1'],
    },
    {
      id: 's3',
      phaseId: 'garen',
      title: 'Schritt 3',
      instruction: 'Schritt drei.',
      durationMinutes: 5,
      equipmentIds: ['topf'],
      dependsOnPreparationIds: ['prep-b'],
    },
  ];
  const plan = buildAssistantPlan({
    recipe,
    scenario: sampleScenario(1),
    taskAssignments: {
      'prep:prep-a': 'chef',
      'prep:prep-b': 'assist-1',
      'step:s1': 'assist-1',
      'step:s2': 'chef',
      'step:s3': 'assist-1',
    },
  });
  const byId = (id: string) => plan.tasks.find((task) => task.id === id)!;
  const prepA = byId('prep:prep-a');
  const prepB = byId('prep:prep-b');
  const step1 = byId('step:s1');
  const step2 = byId('step:s2');
  const step3 = byId('step:s3');
  assert.ok(prepB.startOffsetMinutes >= prepA.startOffsetMinutes + taskSpanMinutes(prepA));
  assert.ok(step2.startOffsetMinutes >= step1.startOffsetMinutes + taskSpanMinutes(step1));
  assert.ok(step3.startOffsetMinutes >= prepB.startOffsetMinutes + taskSpanMinutes(prepB));
});

test('grouped tasks derive activity and active time from their substeps', () => {
  const group: AssistantTask = {
    id: 'group',
    kind: 'step',
    sourceId: 'group',
    roleId: 'chef',
    title: 'Zutaten vorbereiten',
    instruction: 'Fleisch schneiden und anbraten. 45 Minuten schmoren lassen. Abkühlen lassen.',
    durationMinutes: 15,
    startOffsetMinutes: 0,
    ingredientIds: [],
    equipmentIds: [],
    substeps: [
      { id: '1', title: 'Fleisch schneiden', instruction: 'Fleisch schneiden', durationMinutes: 4, ingredientIds: [], equipmentIds: [] },
      { id: '2', title: 'Fleisch anbraten', instruction: 'Fleisch anbraten', durationMinutes: 3, ingredientIds: [], equipmentIds: [] },
      { id: '3', title: 'Schmoren lassen', instruction: '45 Minuten zugedeckt schmoren lassen', durationMinutes: 1, ingredientIds: [], equipmentIds: [] },
      { id: '4', title: 'Abkühlen lassen', instruction: 'Abkühlen lassen', durationMinutes: 7, ingredientIds: [], equipmentIds: [] },
    ],
  };
  assert.equal(taskActivity(group), 'busy');
  assert.equal(taskActiveMinutes(group), 8);
  assert.equal(taskWaitMinutes(group), 7);
});

test('steak and ale pie lane tasks never overlap in time or within a timeline row', () => {
  const recipe = {
    ...JSON.parse(readFileSync(join(process.cwd(), 'public', 'data', 'recipes', 'uk-steak-ale-pie.json'), 'utf8')),
  } as Recipe;
  const catalog = (JSON.parse(readFileSync(join(process.cwd(), 'public', 'data', 'equipment.json'), 'utf8')) as {
    equipment: EquipmentItem[];
  }).equipment;
  const equipmentIds = recipe.equipment.filter((entry) => entry.mandatory).map((entry) => entry.id);
  const plan = buildAssistantPlan({
    recipe,
    catalog,
    scenario: { ...sampleScenario(1), recipeId: recipe.id, equipmentIds },
  });
  const stepTask = plan.tasks.find((task) => task.id === 'step:vorbereiten');
  const workplaceTask = plan.tasks.find((task) => task.id === 'prep:arbeitsplatz-einrichten');
  assert.ok(stepTask);
  assert.ok(workplaceTask);
  assert.equal(taskActivity(stepTask), 'busy');
  assert.ok(taskActiveMinutes(stepTask) > 0);

  for (const role of plan.roles) {
    const tasks = roleTasks(plan, role.id);
    const busy = tasks.filter((task) => taskActiveMinutes(task) > 0);
    for (const [index, first] of busy.entries()) {
      for (const second of busy.slice(index + 1)) {
        const firstStart = first.startOffsetMinutes;
        const firstEnd = firstStart + taskActiveMinutes(first);
        const secondStart = second.startOffsetMinutes;
        const secondEnd = secondStart + taskActiveMinutes(second);
        assert.equal(
          firstStart < secondEnd && secondStart < firstEnd,
          false,
          `active overlap between ${first.id} and ${second.id}`,
        );
      }
    }

    const layout = layoutTimelineRows(
      tasks.map((task) => ({
        id: task.id,
        startMinutes: task.startOffsetMinutes,
        endMinutes: taskEndOffset(task),
      })),
    );
    for (const [index, first] of tasks.entries()) {
      for (const second of tasks.slice(index + 1)) {
        if (layout.rows.get(first.id) !== layout.rows.get(second.id)) continue;
        const firstStart = first.startOffsetMinutes;
        const firstEnd = taskEndOffset(first);
        const secondStart = second.startOffsetMinutes;
        const secondEnd = taskEndOffset(second);
        assert.equal(
          firstStart < secondEnd && secondStart < firstEnd,
          false,
          `timeline overlap between ${first.id} and ${second.id} in row ${layout.rows.get(first.id)}`,
        );
      }
    }
  }
});


test('production rates pipeline producer and consumer tasks and fall back without a matching rate', () => {
  const recipe = sampleRecipe();
  recipe.phases = [{ id: 'vorbereiten', name: 'Vorbereiten', startMinute: 0, durationMinutes: 30 }];
  recipe.preparation = [
    {
      id: 'panierstrasse',
      title: 'Panierstraße',
      durationMinutes: 10,
      productionRate: { itemCount: 4, minutesPerItem: 2, setupMinutes: 2 },
      ingredientIds: ['zwiebel'],
      equipmentIds: ['messer'],
    },
  ];
  recipe.steps = [
    {
      id: 'braten',
      phaseId: 'vorbereiten',
      title: 'Panierte Stücke braten',
      instruction: 'Panierte Stücke knusprig braten.',
      durationMinutes: 16,
      productionRate: { itemCount: 4, minutesPerItem: 4 },
      equipmentIds: ['topf', 'herd'],
      ingredients: [{ id: 'zwiebel' }],
    },
  ];
  const plan = buildAssistantPlan({
    recipe,
    scenario: sampleScenario(1),
    taskAssignments: { 'prep:panierstrasse': 'assist-1', 'step:braten': 'chef' },
  });
  const prep = plan.tasks.find((task) => task.id === 'prep:panierstrasse');
  const fry = plan.tasks.find((task) => task.id === 'step:braten');
  assert.ok(prep);
  assert.ok(fry);
  assert.deepEqual(prep.productionRate, { itemCount: 4, minutesPerItem: 2, setupMinutes: 2 });
  assert.equal(productionRateTotalMinutes(prep.productionRate!), 10);
  assert.equal(prep.startOffsetMinutes, 0);
  assert.equal(fry.startOffsetMinutes, 4);
  assert.ok(fry.startOffsetMinutes < taskEndOffset(prep));
  const handoff = plan.handoffs.find(
    (entry) => entry.fromTaskId === prep.id && entry.toTaskId === fry.id,
  );
  assert.ok(handoff);
  assert.equal(handoff.deadlineOffsetMinutes, fry.startOffsetMinutes);
  assert.equal(pipelineConsumerStart(prep.startOffsetMinutes, prep, fry), 4);
  assert.equal(pipelineProducerLatestStart(fry.startOffsetMinutes, prep, fry), 0);

  recipe.steps[0] = { ...recipe.steps[0], productionRate: undefined };
  const fallback = buildAssistantPlan({
    recipe,
    scenario: sampleScenario(1),
    taskAssignments: { 'prep:panierstrasse': 'assist-1', 'step:braten': 'chef' },
  });
  const fallbackStep = fallback.tasks.find((task) => task.id === 'step:braten');
  assert.ok(fallbackStep);
  assert.ok(fallbackStep.startOffsetMinutes >= 10);
});

test('production rate validation checks setup plus items against duration', () => {
  const recipe = sampleRecipe();
  recipe.preparation[0].durationMinutes = 10;
  recipe.preparation[0].productionRate = { itemCount: 4, minutesPerItem: 2, setupMinutes: 2 };
  recipe.steps[0].durationMinutes = 15;
  recipe.steps[0].productionRate = { itemCount: 4, minutesPerItem: 3, setupMinutes: 3 };
  const issues = validateRecipe(recipe);
  assert.equal(issues.length, 0);
  recipe.preparation[0].productionRate = { itemCount: 4, minutesPerItem: 2, setupMinutes: 4 };
  const messages = validateRecipe(recipe).map((issue) => issue.message).join(' | ');
  assert.match(messages, /Produktionsrate/);
  assert.match(messages, /Dauer ist aber 10 Minuten/);
});


test('distinguishes free waiting from blocked waiting and keeps heating out of the human lane', () => {
  const baseTask: AssistantTask = {
    id: 'base',
    kind: 'preparation',
    sourceId: 'base',
    roleId: 'chef',
    title: 'Zwiebeln schneiden',
    instruction: 'Zwiebeln schneiden.',
    durationMinutes: 5,
    startOffsetMinutes: 0,
    ingredientIds: [],
    equipmentIds: [],
  };
  const preheat: AssistantTask = {
    ...baseTask,
    id: 'preheat',
    title: 'Backofen vorheizen',
    instruction: 'Backofen auf 200 Grad vorheizen.',
    durationMinutes: 15,
    activity: 'waiting',
    equipmentIds: ['backofen'],
  };
  const explicitWait: AssistantTask = {
    ...baseTask,
    id: 'explicit-wait',
    title: 'Zwiebeln schneiden',
    instruction: 'Zwiebeln schneiden.',
    durationMinutes: 10,
    activity: 'waiting',
  };
  const explicitBusy: AssistantTask = {
    ...baseTask,
    id: 'explicit-busy',
    title: 'Teig ruhen lassen',
    instruction: 'Teig ruhen lassen.',
    durationMinutes: 10,
    activity: 'busy',
  };
  assert.equal(taskActivity(preheat), 'waiting');
  assert.equal(taskActiveMinutes(preheat), 0);
  assert.equal(taskActiveMinutes(explicitWait), 0);
  assert.equal(taskActivity(explicitBusy), 'busy');
  assert.equal(taskActiveMinutes(explicitBusy), 10);
  assert.equal(taskScheduleActivity(preheat, [preheat]), 'blocked');
  assert.equal(taskScheduleActivity(preheat, [preheat, baseTask]), 'waiting');
  assert.equal(taskWaitActivity(preheat, [preheat]), 'blocked');
  assert.equal(taskWaitActivity(preheat, [preheat, baseTask]), 'waiting');
});

test('scheduler lets other work fill heating waits and gates tool use until the tool is ready', () => {
  const preheat: AssistantTask = {
    id: 'prep:heatup:backofen',
    kind: 'preparation',
    sourceId: 'heatup:backofen',
    roleId: 'chef',
    title: 'Backofen vorheizen',
    instruction: 'Backofen vorheizen.',
    durationMinutes: 15,
    startOffsetMinutes: 0,
    earliestStartMinutes: 0,
    ingredientIds: [],
    equipmentIds: ['backofen'],
  };
  const stepA: AssistantTask = {
    id: 'step:a',
    kind: 'step',
    sourceId: 'a',
    roleId: 'chef',
    title: 'Gratin backen',
    instruction: 'Gratin im Ofen backen.',
    durationMinutes: 20,
    startOffsetMinutes: 0,
    earliestStartMinutes: 0,
    ingredientIds: [],
    equipmentIds: ['backofen'],
    concurrent: true,
  };
  const stepB: AssistantTask = {
    ...stepA,
    id: 'step:b',
    sourceId: 'b',
    roleId: 'assist-1',
    title: 'Brötchen aufbacken',
    instruction: 'Brötchen im Ofen aufbacken.',
    durationMinutes: 5,
  };
  const prep: AssistantTask = {
    id: 'prep:zwiebeln',
    kind: 'preparation',
    sourceId: 'zwiebeln',
    roleId: 'chef',
    title: 'Zwiebeln schneiden',
    instruction: 'Zwiebeln schneiden.',
    durationMinutes: 10,
    startOffsetMinutes: 0,
    earliestStartMinutes: 0,
    ingredientIds: [],
    equipmentIds: [],
  };
  const tasks = [preheat, stepA, stepB, prep];
  const roles = [
    { id: 'chef', name: 'Chef', kind: 'chef' as const, taskIds: [] },
    { id: 'assist-1', name: 'Assistenz 1', kind: 'assistant' as const, taskIds: [] },
  ];
  scheduleAssistantTasks(tasks, roles);
  const preheatTask = tasks.find((task) => task.id === preheat.id)!;
  const taskA = tasks.find((task) => task.id === stepA.id)!;
  const taskB = tasks.find((task) => task.id === stepB.id)!;
  const prepTask = tasks.find((task) => task.id === prep.id)!;
  assert.equal(preheatTask.startOffsetMinutes, 0);
  assert.ok(taskA.startOffsetMinutes >= 15);
  assert.ok(taskB.startOffsetMinutes >= 15);
  const firstOven = taskA.startOffsetMinutes <= taskB.startOffsetMinutes ? taskA : taskB;
  const secondOven = firstOven === taskA ? taskB : taskA;
  assert.ok(secondOven.startOffsetMinutes >= firstOven.startOffsetMinutes + (firstOven.durationMinutes ?? 0));
  assert.equal(prepTask.startOffsetMinutes, 0);
  assert.ok(taskScheduleActivity(preheatTask, [preheatTask, prepTask]) === 'waiting');
});
