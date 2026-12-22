import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyMenuRolePlan,
  buildMenuPlan,
  clampMenuAssistantCount,
  deriveMenuLaneWaits,
  formatServeOffset,
  menuCustomizationDetails,
  menuCustomizationLabel,
  menuFromScenario,
  menuGuestWarnings,
  normalizeMenuGuests,
  menuOffsetLabel,
  menuRoleStartOffset,
  menuRoleTasks,
  menuTaskActiveMinutes,
  menuTaskEndOffset,
  menuTaskSpanMinutes,
  menuTimeLabel,
  parseServeTime,
} from '../src/lib/menus.ts';
import {
  buildMenuLink,
  createMenuPayload,
  decodeMenuPayload,
  encodeMenuPayload,
  extractMenuCode,
} from '../src/lib/menuPayload.ts';
import { getMenuPhoto, listMenuPhotos, putMenuPhoto } from '../src/lib/db.ts';
import {
  cloneMenuPhotos,
  collectMenuPhotoIds,
  removeUnreferencedMenuPhotos,
} from '../src/lib/menuPhotos.ts';
import type { Menu, MenuPhotoRecord, Recipe } from '../src/lib/types.ts';

function recipeA(): Recipe {
  return {
    id: 'menu-salad',
    title: 'Menü-Salat',
    description: 'Test',
    images: [],
    servings: 2,
    seasons: ['all'],
    tags: [],
    totalMinutes: 10,
    leadTimeMinutes: 0,
    bufferMinutes: 0,
    ingredients: [
      { id: 'salat', name: 'Salat', amount: 100, unit: 'g', mandatory: true },
      { id: 'dressing', name: 'Dressing', amount: 2, unit: 'EL', mandatory: true },
    ],
    equipment: [
      { id: 'topf', mandatory: true },
      { id: 'herd', mandatory: true },
      { id: 'messer', mandatory: false },
    ],
    phases: [
      { id: 'zubereiten', name: 'Zubereiten', startMinute: 0, durationMinutes: 8 },
      { id: 'fertig', name: 'Fertigstellen', startMinute: 8, durationMinutes: 2 },
    ],
    preparation: [
      {
        id: 'salat-prep',
        title: 'Salat waschen und schneiden',
        description: 'Salat waschen, schneiden und abtropfen lassen.',
        durationMinutes: 8,
        ingredientIds: ['salat'],
        equipmentIds: ['messer'],
      },
    ],
    steps: [
      {
        id: 'mischen',
        phaseId: 'zubereiten',
        title: 'Salat mischen',
        instruction: 'Salat mit Dressing mischen.',
        durationMinutes: 6,
        equipmentIds: ['topf', 'herd'],
        ingredients: [{ id: 'salat' }, { id: 'dressing' }],
      },
      {
        id: 'anrichten',
        phaseId: 'fertig',
        title: 'Salat anrichten',
        instruction: 'Salat auf Tellern anrichten.',
        durationMinutes: 2,
      },
    ],
  };
}

function recipeB(): Recipe {
  return {
    id: 'menu-main',
    title: 'Menü-Hauptgang',
    description: 'Test',
    images: [],
    servings: 2,
    seasons: ['all'],
    tags: [],
    totalMinutes: 18,
    leadTimeMinutes: 0,
    bufferMinutes: 0,
    ingredients: [
      { id: 'kartoffeln', name: 'Kartoffeln', amount: 400, unit: 'g', mandatory: true },
      { id: 'steak', name: 'Steak', amount: 2, unit: 'Stück', mandatory: true },
    ],
    equipment: [
      { id: 'topf', mandatory: true },
      { id: 'herd', mandatory: true },
      { id: 'messer', mandatory: false },
    ],
    phases: [
      { id: 'garen', name: 'Garen', startMinute: 0, durationMinutes: 15 },
      { id: 'fertig', name: 'Fertigstellen', startMinute: 15, durationMinutes: 3 },
    ],
    preparation: [
      {
        id: 'kartoffeln-prep',
        title: 'Kartoffeln schälen und schneiden',
        description: 'Kartoffeln schälen, waschen und schneiden.',
        durationMinutes: 10,
        ingredientIds: ['kartoffeln'],
        equipmentIds: ['messer'],
      },
    ],
    steps: [
      {
        id: 'braten',
        phaseId: 'garen',
        title: 'Kartoffeln und Steak braten',
        instruction: 'Kartoffeln in der Pfanne braten und Steak anbraten.',
        durationMinutes: 15,
        equipmentIds: ['topf', 'herd'],
        ingredients: [{ id: 'kartoffeln' }, { id: 'steak' }],
      },
      {
        id: 'anrichten',
        phaseId: 'fertig',
        title: 'Hauptgang anrichten',
        instruction: 'Alles auf Tellern anrichten.',
        durationMinutes: 3,
      },
    ],
  };
}

function sampleMenu(assistantCount = 0): Menu {
  return {
    id: 'menu-test',
    name: 'Testmenü',
    serveAt: '18:30',
    assistantCount,
    taskAssignments: {},
    courses: [
      {
        id: 'course-salad',
        title: 'Salat',
        entries: [{ id: 'entry-a', recipeId: 'menu-salad', portions: 2 }],
      },
      {
        id: 'course-main',
        title: 'Hauptgang',
        entries: [{ id: 'entry-b', recipeId: 'menu-main', portions: 2 }],
      },
    ],
  };
}

function recipesById(): Map<string, Recipe> {
  return new Map([
    ['menu-salad', recipeA()],
    ['menu-main', recipeB()],
  ]);
}

test('solo menu plan uses a single Chef lane covering every task backwards from serving', () => {
  const plan = buildMenuPlan({ menu: sampleMenu(0), recipesById: recipesById() });
  assert.equal(plan.roles.length, 1);
  assert.equal(plan.roles[0].id, 'chef');
  assert.equal(plan.roles[0].taskKeys.length, plan.tasks.length);
  assert.equal(new Set(plan.roles[0].taskKeys).size, plan.tasks.length);
  assert.ok(plan.tasks.length > 0);
  for (const task of plan.tasks) {
    assert.equal(task.roleId, 'chef');
    assert.ok(task.startOffsetMinutes <= 0);
    assert.ok(menuTaskEndOffset(task) <= 0.001);
  }
  const latestEnd = Math.max(...plan.tasks.map((task) => menuTaskEndOffset(task)));
  assert.equal(latestEnd, 0);
  for (const entryId of ['entry-a', 'entry-b']) {
    const finalTask = plan.tasks.find((task) => task.entryId === entryId && task.sourceId === 'anrichten');
    assert.ok(finalTask);
    assert.ok(menuTaskEndOffset(finalTask) <= 0);
  }
  assert.ok(plan.startBeforeServeMinutes > 0);
  assert.equal(plan.serveAt, '18:30');

  const repeat = buildMenuPlan({ menu: sampleMenu(0), recipesById: recipesById() });
  assert.deepEqual(repeat, plan);
});

test('team menu plan fills requested assistant roles and honors task overrides', () => {
  const menu = sampleMenu(2);
  const plan = buildMenuPlan({ menu, recipesById: recipesById() });
  assert.equal(plan.roles.length, 3);
  assert.equal(plan.roles[0].id, 'chef');
  const assigned = plan.roles.flatMap((role) => role.taskKeys);
  assert.equal(assigned.length, plan.tasks.length);
  assert.equal(new Set(assigned).size, plan.tasks.length);
  for (const role of plan.roles.slice(1)) {
    assert.ok(role.taskKeys.length > 0);
  }

  const prepTask = plan.tasks.find((task) => task.kind === 'preparation');
  assert.ok(prepTask);
  const overrideMenu: Menu = {
    ...menu,
    taskAssignments: { [prepTask.key]: 'assist-2' },
  };
  const overridden = buildMenuPlan({ menu: overrideMenu, recipesById: recipesById() });
  const overriddenTask = overridden.tasks.find((task) => task.key === prepTask.key);
  assert.ok(overriddenTask);
  assert.equal(overriddenTask.roleId, 'assist-2');
  assert.ok(menuRoleTasks(overridden, 'assist-2').some((task) => task.key === prepTask.key));
  assert.equal(clampMenuAssistantCount(-1), 0);
  assert.equal(clampMenuAssistantCount(99), 6);
});

test('menu plan keeps preparation subtasks as non-assignable substeps of one group task', () => {
  const recipe = recipeA();
  recipe.preparation = [
    {
      id: 'gemuese',
      title: 'Gemüse vorbereiten',
      durationMinutes: 10,
      ingredientIds: ['salat'],
      subtasks: [
        { id: 'waschen', title: 'Salat waschen', durationMinutes: 4, ingredientIds: ['salat'] },
        { id: 'schneiden', title: 'Salat schneiden', durationMinutes: 6, ingredientIds: ['salat'] },
      ],
    },
  ];
  const menu: Menu = {
    id: 'menu-group',
    name: 'Gruppenmenü',
    assistantCount: 1,
    taskAssignments: {},
    courses: [{ id: 'course-a', title: 'Salat', entries: [{ id: 'entry-a', recipeId: 'menu-salad', portions: 2 }] }],
  };
  const recipes = new Map<string, Recipe>([['menu-salad', recipe]]);
  const plan = buildMenuPlan({ menu, recipesById: recipes });
  const group = plan.tasks.find((task) => task.key === 'entry-a:prep:gemuese');
  assert.ok(group);
  assert.deepEqual(
    group.substeps?.map((substep) => [substep.id, substep.title, substep.durationMinutes]),
    [
      ['waschen', 'Salat waschen', 4],
      ['schneiden', 'Salat schneiden', 6],
    ],
  );
  assert.equal(group.durationMinutes, 10);
  assert.equal(plan.tasks.some((task) => task.key.includes('prep:gemuese:')), false);
  assert.equal(plan.tasks.some((task) => task.parentTaskKey), false);
  const overridden = buildMenuPlan({
    menu: { ...menu, taskAssignments: { [group.key]: 'assist-1' } },
    recipesById: recipes,
  });
  const assignedGroup = overridden.tasks.find((task) => task.key === 'entry-a:prep:gemuese');
  assert.equal(assignedGroup?.roleId, 'assist-1');
  assert.ok(menuRoleTasks(overridden, 'assist-1').some((task) => task.key === group.key));
});

test('backward schedule avoids lane and shared equipment conflicts', () => {
  const plan = buildMenuPlan({ menu: sampleMenu(1), recipesById: recipesById() });

  const byRole = new Map<string, Array<{ start: number; end: number }>>();
  for (const task of plan.tasks) {
    const active = menuTaskActiveMinutes(task);
    if (active <= 0) continue;
    const list = byRole.get(task.roleId) ?? [];
    list.push({ start: task.startOffsetMinutes, end: task.startOffsetMinutes + active });
    byRole.set(task.roleId, list);
  }
  for (const intervals of byRole.values()) {
    const sorted = [...intervals].sort((a, b) => a.start - b.start);
    for (let index = 1; index < sorted.length; index += 1) {
      assert.ok(sorted[index].start >= sorted[index - 1].end - 0.001);
    }
  }

  const equipment = new Map<string, Array<{ start: number; end: number }>>();
  for (const task of plan.tasks) {
    const span = menuTaskSpanMinutes(task);
    if (span <= 0) continue;
    for (const equipmentId of task.equipmentIds) {
      const list = equipment.get(equipmentId) ?? [];
      list.push({ start: task.startOffsetMinutes, end: task.startOffsetMinutes + span });
      equipment.set(equipmentId, list);
    }
  }
  for (const [equipmentId, intervals] of equipment) {
    const sorted = [...intervals].sort((a, b) => a.start - b.start);
    for (let index = 1; index < sorted.length; index += 1) {
      assert.ok(
        sorted[index].start >= sorted[index - 1].end - 0.001,
        `overlap on ${equipmentId}`,
      );
    }
  }
});

test('lane waits expose holding time and role start offset anchors local timing', () => {
  const plan = buildMenuPlan({ menu: sampleMenu(1), recipesById: recipesById() });
  const assistantRole = plan.roles[1];
  if (assistantRole) {
    const tasks = menuRoleTasks(plan, assistantRole.id);
    assert.ok(tasks.length > 0);
    const start = menuRoleStartOffset(plan, assistantRole.id);
    assert.ok(start <= 0);
    const waits = deriveMenuLaneWaits(plan, assistantRole.id);
    assert.ok(waits.every((wait) => wait.endMinutes >= wait.startMinutes));
  }
});

test('menu payload round-trips courses, entry config, roles and task keys', () => {
  const menu = sampleMenu(2);
  menu.courses[0].entries[0] = {
    ...menu.courses[0].entries[0],
    compilerSelection: { sauce: ['knoblauch'] },
    includedSubRecipes: ['dressing-ref'],
  };
  const plan = buildMenuPlan({ menu, recipesById: recipesById() });
  const payload = createMenuPayload(plan, 'assist-1');
  const code = encodeMenuPayload(payload);
  const decoded = decodeMenuPayload(code);
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  assert.equal(decoded.payload.roleId, 'assist-1');
  assert.equal(decoded.payload.scenario.menuName, 'Testmenü');
  assert.equal(decoded.payload.scenario.serveAt, '18:30');
  assert.equal(decoded.payload.scenario.assistantCount, 2);
  assert.equal(decoded.payload.scenario.courses.length, 2);
  assert.deepEqual(decoded.payload.scenario.courses[0].entries[0].compilerSelection, {
    sauce: ['knoblauch'],
  });
  assert.deepEqual(decoded.payload.scenario.courses[0].entries[0].includedSubRecipes, [
    'dressing-ref',
  ]);
  assert.deepEqual(
    decoded.payload.roles.map((role) => [role.id, role.name, role.taskKeys]),
    plan.roles.map((role) => [role.id, role.name, role.taskKeys]),
  );

  const base = 'https://danielbalster.github.io/kochcraft/';
  const link = buildMenuLink(code, base);
  assert.ok(link.includes('#/menue/assistenz?d='));
  assert.equal(extractMenuCode(link), code);
  assert.equal(extractMenuCode(` ${code} `), code);
  assert.equal(extractMenuCode('kein gueltiger code !'), null);

  assert.equal(decodeMenuPayload('not-valid!!!').ok, false);
  const wrongVersion = Buffer.from(JSON.stringify({ v: 99 })).toString('base64url');
  const rejected = decodeMenuPayload(wrongVersion);
  assert.equal(rejected.ok, false);
  if (!rejected.ok) assert.match(rejected.error, /Version/);
});

test('menu task and role comments stay with the plan and round-trip through the payload', () => {
  const menu = sampleMenu(1);
  const base = buildMenuPlan({ menu, recipesById: recipesById() });
  const task = base.tasks.find((entry) => entry.kind === 'step');
  assert.ok(task);
  menu.taskComments = { [task.key]: 'Teller vorwärmen' };
  menu.roleComments = {
    chef: 'Am Ende sauber anrichten.',
    'assist-1': 'Bitte den Herd im Blick behalten.',
    'assist-9': 'Verwaiste Notiz',
  };
  const plan = buildMenuPlan({ menu, recipesById: recipesById() });
  assert.equal(plan.tasks.find((entry) => entry.key === task.key)?.comment, 'Teller vorwärmen');
  assert.equal(plan.roleComments.chef, 'Am Ende sauber anrichten.');
  assert.equal(plan.roleComments['assist-1'], 'Bitte den Herd im Blick behalten.');
  assert.equal(plan.roleComments['assist-9'], undefined);

  const payload = createMenuPayload(plan, 'assist-1');
  const decoded = decodeMenuPayload(encodeMenuPayload(payload));
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  assert.deepEqual(decoded.payload.scenario.taskComments, { [task.key]: 'Teller vorwärmen' });
  assert.deepEqual(decoded.payload.scenario.roleComments, {
    chef: 'Am Ende sauber anrichten.',
    'assist-1': 'Bitte den Herd im Blick behalten.',
  });

  const rebuiltMenu = menuFromScenario(decoded.payload.scenario);
  const rebuilt = applyMenuRolePlan(
    buildMenuPlan({ menu: rebuiltMenu, recipesById: recipesById() }),
    decoded.payload.roles,
  );
  assert.equal(rebuilt.tasks.find((entry) => entry.key === task.key)?.comment, 'Teller vorwärmen');
  assert.equal(rebuilt.roleComments['assist-1'], 'Bitte den Herd im Blick behalten.');
});

test('serve time helpers produce absolute clock labels around serving and wrap midnight', () => {
  assert.equal(parseServeTime('20:00'), 1200);
  assert.equal(parseServeTime('09:05'), 545);
  assert.equal(parseServeTime('24:00'), null);
  assert.equal(parseServeTime('20:60'), null);
  assert.equal(parseServeTime(''), null);
  assert.equal(parseServeTime(undefined), null);
  assert.equal(formatServeOffset('20:00', -90), '18:30');
  assert.equal(formatServeOffset('20:00', 0), '20:00');
  assert.equal(formatServeOffset('23:30', 60), '00:30');
  assert.equal(formatServeOffset(undefined, -30), null);
  assert.equal(menuTimeLabel(-30, '20:00'), '19:30');
  assert.equal(menuTimeLabel(-30, undefined), menuOffsetLabel(-30));
  assert.equal(menuTimeLabel(0, undefined), 'Servieren');
});

test('custom assistant names override derived role names and travel in the payload', () => {
  const menu: Menu = {
    ...sampleMenu(2),
    roleNames: {
      'assist-1': 'Anna',
      'assist-2': 'Ben',
      'assist-9': 'Verwaist',
    },
  };
  const plan = buildMenuPlan({ menu, recipesById: recipesById() });
  assert.deepEqual(
    plan.roles.map((role) => role.name),
    ['Chef', 'Anna', 'Ben'],
  );
  for (const handoff of plan.handoffs) {
    assert.ok(!handoff.label.includes('Assistenz'));
  }
  const payload = createMenuPayload(plan, 'assist-1');
  const decoded = decodeMenuPayload(encodeMenuPayload(payload));
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  assert.deepEqual(
    decoded.payload.roles.map((role) => role.name),
    ['Chef', 'Anna', 'Ben'],
  );
  const rebuilt = applyMenuRolePlan(
    buildMenuPlan({ menu: menuFromScenario(decoded.payload.scenario), recipesById: recipesById() }),
    decoded.payload.roles,
  );
  assert.deepEqual(
    rebuilt.roles.map((role) => role.name),
    ['Chef', 'Anna', 'Ben'],
  );
});

test('per-person recipe customizations label dishes and round-trip through the payload', () => {
  const menu = sampleMenu(0);
  menu.guests = [
    { id: 'guest-anna', name: 'Anna', dietFlags: ['vegetarian'], allergenIds: ['gluten'] },
    { id: 'guest-ben', name: 'Ben' },
    { id: 'guest-empty', name: 'Cara' },
  ];
  menu.courses[0].entries[0].customizations = [
    {
      id: 'c1',
      guestId: 'guest-anna',
      omitIngredientIds: ['salat'],
      extras: 'Thunfisch',
      note: 'ohne Dressing',
    },
    {
      id: 'c2',
      guestId: 'guest-ben',
      extras: 'Salami',
      note: 'gut durchgebacken',
    },
    { id: 'c3', guestId: 'guest-empty' },
  ];
  const plan = buildMenuPlan({ menu, recipesById: recipesById() });
  const entry = plan.entries.find((item) => item.id === 'entry-a');
  assert.ok(entry);
  assert.equal(entry.customizations.length, 3);
  assert.equal(plan.guests.length, 3);
  assert.equal(
    menuCustomizationLabel(entry.customizations[0], entry.recipe, plan.guests),
    'Anna: ohne Salat · mit Thunfisch · ohne Dressing',
  );
  assert.equal(
    menuCustomizationLabel(entry.customizations[1], entry.recipe, plan.guests),
    'Ben: mit Salami · gut durchgebacken',
  );
  assert.equal(menuCustomizationLabel(entry.customizations[2], entry.recipe, plan.guests), '');

  const payload = createMenuPayload(plan, 'chef');
  const decoded = decodeMenuPayload(encodeMenuPayload(payload));
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  assert.equal(decoded.payload.version, 4);
  assert.equal(decoded.payload.scenario.guests?.length, 3);
  assert.deepEqual(decoded.payload.scenario.guests?.[0].dietFlags, ['vegetarian']);
  assert.deepEqual(decoded.payload.scenario.guests?.[0].allergenIds, ['gluten']);
  const payloadEntry = decoded.payload.scenario.courses[0].entries[0];
  assert.equal(payloadEntry.customizations.length, 3);
  assert.equal(payloadEntry.customizations[0].guestId, 'guest-anna');
  assert.deepEqual(payloadEntry.customizations[0].omitIngredientIds, ['salat']);
  assert.equal(payloadEntry.customizations[0].extras, 'Thunfisch');
  assert.equal(payloadEntry.customizations[0].note, 'ohne Dressing');
  assert.equal(payloadEntry.customizations[1].guestId, 'guest-ben');

  const rebuiltMenu = menuFromScenario(decoded.payload.scenario);
  const rebuiltPlan = buildMenuPlan({ menu: rebuiltMenu, recipesById: recipesById() });
  const rebuiltEntry = rebuiltPlan.entries.find((item) => item.id === 'entry-a');
  assert.ok(rebuiltEntry);
  assert.equal(
    menuCustomizationLabel(rebuiltEntry.customizations[0], rebuiltEntry.recipe, rebuiltPlan.guests),
    'Anna: ohne Salat · mit Thunfisch · ohne Dressing',
  );
});

test('legacy free-text person names and payload v2/v3 migrate into guests', () => {
  const menu = sampleMenu(0);
  menu.courses[0].entries[0].customizations = [
    { id: 'c1', person: 'Anna', omitIngredientIds: ['salat'] },
    { id: 'c2', person: 'anna' },
    { id: 'c3', person: 'Ben', extras: 'Salami' },
  ];
  const normalized = normalizeMenuGuests(menu);
  assert.equal(normalized.guests?.length, 2);
  const genderNames = normalized.guests?.map((guest) => guest.name) ?? [];
  assert.ok(genderNames.includes('Anna'));
  assert.ok(genderNames.includes('Ben'));
  assert.ok(normalized.courses[0].entries[0].customizations?.every((item) => item.guestId && !item.person));
  assert.equal(
    normalized.courses[0].entries[0].customizations?.[0].guestId,
    normalized.courses[0].entries[0].customizations?.[1].guestId,
  );

  const legacyV2 = {
    v: 2,
    m: 'menu-old',
    n: 'Altes Menü',
    a: 0,
    role: 'chef',
    courses: [['c1', 'Hauptgang', [['e1', 'menu-main', 2, {}, [], [['c1', 'Anna', ['kartoffeln'], 'Käse', 'ohne Salz']]]]]],
    roles: [['chef', 'Chef', 1, []]],
  };
  const decoded = decodeMenuPayload(Buffer.from(JSON.stringify(legacyV2)).toString('base64url'));
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  assert.equal(decoded.payload.scenario.guests?.length, 1);
  assert.equal(decoded.payload.scenario.guests?.[0].name, 'Anna');
  const customization = decoded.payload.scenario.courses[0].entries[0].customizations[0];
  assert.equal(customization.guestId, decoded.payload.scenario.guests?.[0].id);
  assert.deepEqual(customization.omitIngredientIds, ['kartoffeln']);
  assert.equal(customization.extras, 'Käse');
});

test('guest preferences produce warnings and respect omitted ingredients', () => {
  const salad = recipeA();
  salad.ingredients = [
    {
      id: 'salat',
      name: 'Salat',
      amount: 100,
      unit: 'g',
      mandatory: true,
      vegan: true,
      vegetarian: true,
      halal: true,
      kosher: true,
    },
    {
      id: 'dressing',
      name: 'Dressing',
      amount: 2,
      unit: 'EL',
      mandatory: true,
      vegan: false,
      vegetarian: true,
      halal: true,
      kosher: true,
      allergenIds: ['gluten'],
    },
  ];
  const plantRecipeMap = new Map<string, Recipe>([
    ['menu-salad', salad],
    ['menu-main', recipeB()],
  ]);
  const menu = sampleMenu(0);
  menu.guests = [
    { id: 'g1', name: 'Anna', dietFlags: ['vegan'], allergenIds: ['gluten'] },
    { id: 'g2', name: 'Ben', dietFlags: ['vegetarian'], allergenIds: ['fish'] },
  ];
  const allergenList = [
    { id: 'gluten', name: 'Gluten' },
    { id: 'fish', name: 'Fisch' },
  ];
  const plan = buildMenuPlan({ menu, recipesById: plantRecipeMap, allergens: allergenList });
  assert.deepEqual(plan.entries[0].guestWarnings, {
    g1: ['Achtung: enthält Gluten', 'Achtung: nicht vegan'],
  });
  assert.deepEqual(plan.entries[1].guestWarnings, {
    g1: ['Achtung: nicht vegan'],
    g2: ['Achtung: nicht vegetarisch'],
  });

  menu.courses[0].entries[0].customizations = [
    { id: 'c1', guestId: 'g1', omitIngredientIds: ['dressing'] },
  ];
  const withOmission = buildMenuPlan({ menu, recipesById: plantRecipeMap, allergens: allergenList });
  assert.equal(withOmission.entries[0].guestWarnings, undefined);

  const omittedWarnings = menuGuestWarnings(
    menu.guests[0],
    salad,
    ['dressing'],
    allergenList,
  );
  assert.deepEqual(omittedWarnings, []);
  const dietWarnings = menuGuestWarnings(
    { id: 'g2', name: 'Ben', dietFlags: ['vegetarian'] },
    {
      ingredients: [
        { id: 'steak', name: 'Steak', mandatory: true, vegan: false, vegetarian: false, halal: false, kosher: false },
      ],
    },
    [],
    allergenList,
  );
  assert.deepEqual(dietWarnings, ['Achtung: nicht vegetarisch']);
});

test('personal compiler variation compiles a guest dish while the plan keeps the standard selection', () => {
  const source: Recipe = {
    ...recipeB(),
    id: 'menu-pasta',
    title: 'Pasta',
    compiler: {
      slots: [
        {
          id: 'nudel',
          name: 'Nudel',
          selection: 'single',
          required: true,
          options: [
            { id: 'penne', name: 'Penne', ingredients: [{ id: 'penne', name: 'Penne', amount: 100, unit: 'g', mandatory: true }] },
            { id: 'fusilli', name: 'Fusilli', ingredients: [{ id: 'fusilli', name: 'Fusilli', amount: 100, unit: 'g', mandatory: true }] },
          ],
        },
      ],
    },
  };
  const menu: Menu = {
    id: 'menu-pasta-test',
    name: 'Pastamenü',
    guests: [{ id: 'g-anna', name: 'Anna' }],
    assistantCount: 0,
    taskAssignments: {},
    courses: [
      {
        id: 'main',
        title: 'Hauptgang',
        entries: [
          {
            id: 'entry-pasta',
            recipeId: 'menu-pasta',
            portions: 2,
            compilerSelection: { nudel: ['penne'] },
            customizations: [
              { id: 'c1', guestId: 'g-anna', compilerSelection: { nudel: ['fusilli'] }, extras: 'extra Käse' },
            ],
          },
        ],
      },
    ],
  };
  const map = new Map<string, Recipe>([['menu-pasta', source]]);
  const plan = buildMenuPlan({ menu, recipesById: map });
  const entry = plan.entries[0];
  assert.ok(entry);
  assert.equal(entry.recipe.ingredients.some((ingredient) => ingredient.id === 'penne'), true);
  const guestRecipe = entry.guestRecipes?.['g-anna'];
  assert.ok(guestRecipe);
  assert.equal(guestRecipe.ingredients.some((ingredient) => ingredient.id === 'fusilli'), true);
  assert.equal(
    menuCustomizationLabel(entry.customizations[0], guestRecipe, plan.guests, {
      source: entry.sourceRecipe,
      entrySelection: entry.compilerSelection,
    }),
    'Anna: Fusilli · mit extra Käse',
  );
  const payload = createMenuPayload(plan, 'chef');
  const decoded = decodeMenuPayload(encodeMenuPayload(payload));
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  const decodedCustomization = decoded.payload.scenario.courses[0].entries[0].customizations[0];
  assert.deepEqual(decodedCustomization.compilerSelection, { nudel: ['fusilli'] });
  const rebuilt = buildMenuPlan({ menu: menuFromScenario(decoded.payload.scenario), recipesById: map });
  assert.equal(
    rebuilt.entries[0].guestRecipes?.['g-anna']?.ingredients.some((ingredient) => ingredient.id === 'fusilli'),
    true,
  );
});

test('targeted advance tasks schedule backwards from their dependent step', () => {
  const recipe: Recipe = {
    ...recipeB(),
    id: 'menu-bake',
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
  const menu: Menu = {
    id: 'menu-targeted',
    name: 'Backmenü',
    assistantCount: 0,
    taskAssignments: {},
    courses: [
      {
        id: 'course-bread',
        title: 'Hauptgang',
        entries: [{ id: 'entry-bread', recipeId: 'menu-bake', portions: 2 }],
      },
    ],
  };
  const plan = buildMenuPlan({
    menu,
    recipesById: new Map([['menu-bake', recipe]]),
    catalog: [{ id: 'backofen', name: 'Backofen', category: 'Backen', heatUpMinutes: 15 }],
  });
  const bakeStep = plan.tasks.find((task) => task.key === 'entry-bread:step:backen');
  const heatUp = plan.tasks.find((task) => task.key === 'entry-bread:prep:heatup:backofen');
  assert.ok(bakeStep);
  assert.ok(heatUp);
  assert.ok(Math.abs(menuTaskEndOffset(heatUp) - bakeStep.startOffsetMinutes) < 0.001);
  assert.ok(Math.abs(heatUp.startOffsetMinutes - (bakeStep.startOffsetMinutes - 15)) < 0.001);
  assert.equal(heatUp.activity, 'waiting');
  assert.equal(menuTaskActiveMinutes(heatUp), 0);
  assert.equal(plan.startBeforeServeMinutes, 80);
});

test('applyMenuRolePlan reproduces payload assignments and reschedules', () => {
  const plan = buildMenuPlan({ menu: sampleMenu(2), recipesById: recipesById() });
  const payload = createMenuPayload(plan, 'assist-1');
  const rebuilt = applyMenuRolePlan(plan, payload.roles);
  assert.deepEqual(
    rebuilt.roles.map((role) => [role.id, role.taskKeys]),
    plan.roles.map((role) => [role.id, role.taskKeys]),
  );

  const taskKey = plan.roles[1]?.taskKeys[0];
  assert.ok(taskKey);
  const swappedRoles = payload.roles.map((role) => {
    if (role.id === 'assist-1') {
      return { ...role, taskKeys: role.taskKeys.filter((key) => key !== taskKey) };
    }
    if (role.id === 'chef') {
      return { ...role, taskKeys: [...role.taskKeys, taskKey] };
    }
    return role;
  });
  const swapped = applyMenuRolePlan(plan, swappedRoles);
  const moved = swapped.tasks.find((task) => task.key === taskKey);
  assert.ok(moved);
  assert.equal(moved.roleId, 'chef');
  assert.ok(swapped.roles[0].taskKeys.includes(taskKey));
});

test('menu photo counts propagate through plan, scenario and payload with v2 compatibility', () => {
  const menu = sampleMenu(0);
  menu.courses[0].entries[0] = {
    ...menu.courses[0].entries[0],
    photos: [
      { id: 'photo-a', note: 'Sauce am Rand' },
      { id: 'photo-b' },
    ],
  };
  const plan = buildMenuPlan({ menu, recipesById: recipesById() });
  assert.equal(plan.entries[0].photoCount, 2);
  assert.equal(plan.entries[1].photoCount, 0);

  const code = encodeMenuPayload(createMenuPayload(plan, 'chef'));
  const decoded = decodeMenuPayload(code);
  assert.equal(decoded.ok, true);
  if (!decoded.ok) return;
  assert.equal(decoded.payload.version, 4);
  assert.equal(decoded.payload.scenario.courses[0].entries[0].photoCount, 2);
  assert.equal(decoded.payload.scenario.courses[1].entries[0].photoCount, undefined);

  const rebuilt = buildMenuPlan({
    menu: menuFromScenario(decoded.payload.scenario),
    recipesById: recipesById(),
  });
  assert.equal(rebuilt.entries[0].photoCount, 2);
  assert.equal(rebuilt.entries[1].photoCount, 0);

  const compactV2 = {
    v: 2,
    m: 'menu-old',
    n: 'Altes Menü',
    a: 0,
    role: 'chef',
    courses: [['c1', 'Hauptgang', [['e1', 'menu-main', 2, {}, [], []]]]],
    roles: [['chef', 'Chef', 1, []]],
  };
  const codeV2 = Buffer.from(JSON.stringify(compactV2)).toString('base64url');
  const decodedV2 = decodeMenuPayload(codeV2);
  assert.equal(decodedV2.ok, true);
  if (!decodedV2.ok) return;
  assert.equal(decodedV2.payload.scenario.courses[0].entries[0].photoCount, undefined);

  const invalidPhotoCount = {
    v: 3,
    m: 'menu-new',
    n: 'Neues Menü',
    a: 0,
    role: 'chef',
    courses: [['c1', 'Hauptgang', [['e1', 'menu-main', 2, {}, [], [], -1]]]],
    roles: [['chef', 'Chef', 1, []]],
  };
  const rejected = decodeMenuPayload(Buffer.from(JSON.stringify(invalidPhotoCount)).toString('base64url'));
  assert.equal(rejected.ok, false);
});

test('menu photo helpers collect references, clone records and clean up orphans', async () => {
  const record: MenuPhotoRecord = {
    id: 'photo-helper-src',
    menuId: 'menu-helper-src',
    blob: new Blob(['photo-bytes'], { type: 'image/jpeg' }),
    mimeType: 'image/jpeg',
    createdAt: 1,
  };
  await putMenuPhoto(record);
  const sourceMenu: Menu = {
    ...sampleMenu(0),
    id: 'menu-helper-src',
  };
  sourceMenu.courses[0].entries[0] = {
    ...sourceMenu.courses[0].entries[0],
    photos: [{ id: 'photo-helper-src', note: 'Kräuter oben' }],
  };
  assert.deepEqual([...collectMenuPhotoIds(sourceMenu)], ['photo-helper-src']);

  const cloned = await cloneMenuPhotos('menu-helper-src', 'menu-helper-dst', sourceMenu.courses[0].entries[0].photos);
  assert.equal(cloned.length, 1);
  assert.notEqual(cloned[0].id, 'photo-helper-src');
  assert.equal(cloned[0].note, 'Kräuter oben');
  const clonedRecord = await getMenuPhoto(cloned[0].id);
  assert.ok(clonedRecord);
  assert.equal(clonedRecord.menuId, 'menu-helper-dst');
  assert.equal(clonedRecord.mimeType, 'image/jpeg');
  assert.ok((await getMenuPhoto('photo-helper-src'))?.menuId === 'menu-helper-src');

  const withoutPhoto: Menu = {
    ...sourceMenu,
    courses: sourceMenu.courses.map((course) => ({
      ...course,
      entries: course.entries.map((entry) => ({ ...entry, photos: [] })),
    })),
  };
  await removeUnreferencedMenuPhotos('menu-helper-src', withoutPhoto);
  assert.equal(await getMenuPhoto('photo-helper-src'), undefined);
  assert.deepEqual(await listMenuPhotos('menu-helper-src'), []);
  assert.ok(await getMenuPhoto(cloned[0].id));
});

test('menu plan honors preparation and step dependencies across lanes', () => {
  const recipe = recipeA();
  recipe.preparation = [
    { id: 'prep-a', title: 'Prep A', durationMinutes: 5, ingredientIds: ['salat'] },
    {
      id: 'prep-b',
      title: 'Prep B',
      durationMinutes: 4,
      ingredientIds: ['dressing'],
      dependsOnPreparationIds: ['prep-a'],
    },
  ];
  recipe.steps = [
    {
      id: 'step-a',
      phaseId: 'zubereiten',
      title: 'Schritt A',
      instruction: 'A.',
      durationMinutes: 4,
      equipmentIds: ['topf'],
      concurrent: true,
    },
    {
      id: 'step-b',
      phaseId: 'zubereiten',
      title: 'Schritt B',
      instruction: 'B.',
      durationMinutes: 3,
      equipmentIds: ['topf'],
      concurrent: true,
      dependsOnStepIds: ['step-a'],
      dependsOnPreparationIds: ['prep-b'],
    },
  ];
  const menu: Menu = {
    id: 'menu-deps',
    name: 'Abhängigkeitsmenü',
    assistantCount: 1,
    taskAssignments: {
      'entry-d:prep:prep-a': 'chef',
      'entry-d:prep:prep-b': 'assist-1',
      'entry-d:step:step-a': 'assist-1',
      'entry-d:step:step-b': 'chef',
    },
    courses: [{ id: 'course-d', title: 'Gang', entries: [{ id: 'entry-d', recipeId: 'menu-salad', portions: 2 }] }],
  };
  const recipes = new Map<string, Recipe>([['menu-salad', recipe]]);
  const plan = buildMenuPlan({ menu, recipesById: recipes });
  const byKey = (key: string) => plan.tasks.find((task) => task.key === `entry-d:${key}`)!;
  const prepA = byKey('prep:prep-a');
  const prepB = byKey('prep:prep-b');
  const stepA = byKey('step:step-a');
  const stepB = byKey('step:step-b');
  assert.ok(prepA.startOffsetMinutes + menuTaskSpanMinutes(prepA) <= prepB.startOffsetMinutes);
  assert.ok(stepA.startOffsetMinutes + menuTaskSpanMinutes(stepA) <= stepB.startOffsetMinutes);
  assert.ok(prepB.startOffsetMinutes + menuTaskSpanMinutes(prepB) <= stepB.startOffsetMinutes);
});

test('menu scheduler pipelines rated preparation and cooking steps backwards from serving', () => {
  const main = recipeB();
  main.preparation[0] = {
    ...main.preparation[0],
    productionRate: { itemCount: 4, minutesPerItem: 2, setupMinutes: 2 },
  };
  main.steps[0] = {
    ...main.steps[0],
    productionRate: { itemCount: 4, minutesPerItem: 3, setupMinutes: 3 },
  };
  const menu = sampleMenu(2);
  const plan = buildMenuPlan({
    menu,
    recipesById: new Map([
      ['menu-salad', recipeA()],
      ['menu-main', main],
    ]),
  });
  const prep = plan.tasks.find((task) => task.entryId === 'entry-b' && task.kind === 'preparation');
  const step = plan.tasks.find((task) => task.entryId === 'entry-b' && task.sourceId === 'braten');
  assert.ok(prep);
  assert.ok(step);
  assert.ok(step.startOffsetMinutes < menuTaskEndOffset(prep));
  const handoff = plan.handoffs.find(
    (entry) => entry.fromTaskKey === prep.key && entry.toTaskKey === step.key,
  );
  assert.ok(handoff);
  assert.equal(handoff.deadlineOffsetMinutes, step.startOffsetMinutes);
  assert.ok(menuTaskEndOffset(step) <= 0.001);
});
