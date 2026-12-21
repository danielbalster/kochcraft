import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildProjectHashes,
  discardIncompatibleUserContent,
  exportUserContentPayload,
  findReferences,
  isSchemaCompatible,
  mergeUserContentDocuments,
  migrateLegacyDatabaseToUserContent,
  parseImportedUserContent,
  projectVersionOf,
  reconcileUserContent,
  recipeSignature,
  resolveDatabase,
  resolveRecipes,
  serializeUserContentDocument,
  databaseItemSignature,
  type ProjectContentData,
  type ProjectManifest,
} from '../src/lib/userContent.ts';
import type {
  EditorDatabase,
  EquipmentItem,
  IngredientCatalogItem,
  Menu,
  ProcessingItem,
  Recipe,
  UnitItem,
  UserContentDocument,
  UserContentEntry,
} from '../src/lib/types.ts';

const manifest: ProjectManifest = {
  seedVersion: 'db-v1',
  schemaVersion: 2,
  contentSchemaVersion: 1,
  recipesVersion: 'rec-v1',
};

function recipe(id: string, title = id, overrides: Partial<Recipe> = {}): Recipe {
  return {
    id,
    title,
    description: 'Beschreibung',
    images: [],
    servings: 2,
    seasons: ['all'],
    tags: ['Deutsche Klassiker'],
    totalMinutes: 20,
    leadTimeMinutes: 0,
    bufferMinutes: 5,
    ingredients: [{ id: 'ing-1', name: 'Salz', mandatory: true }],
    equipment: [{ id: 'messer', mandatory: true }],
    phases: [{ id: 'phase-1', name: 'Kochen', startMinute: 0, durationMinutes: 20 }],
    preparation: [],
    steps: [
      {
        id: 'step-1',
        phaseId: 'phase-1',
        title: 'Schritt',
        instruction: 'Alles machen.',
        durationMinutes: 20,
        equipmentIds: ['messer'],
      },
    ],
    ...overrides,
  };
}

function ingredient(id: string, name = id, overrides: Partial<IngredientCatalogItem> = {}): IngredientCatalogItem {
  return { id, name, ...overrides };
}

function equipment(id: string, name = id, overrides: Partial<EquipmentItem> = {}): EquipmentItem {
  return { id, name, category: 'Allgemein', ...overrides };
}

function projectDatabase(overrides: Partial<EditorDatabase> = {}): EditorDatabase {
  return {
    schemaVersion: 2,
    seedVersion: 'db-v1',
    updatedAt: 1,
    ingredients: [
      { ...ingredient('salz', 'Salz'), updatedAt: 1, origin: 'seed', modified: false },
      { ...ingredient('pfeffer', 'Pfeffer'), updatedAt: 1, origin: 'seed', modified: false },
    ],
    equipment: [{ ...equipment('messer', 'Messer'), updatedAt: 1, origin: 'seed', modified: false }],
    processing: [
      {
        id: 'schneiden',
        name: 'Schneiden',
        ...{ updatedAt: 1, origin: 'seed', modified: false },
      },
    ],
    units: [{ id: 'gramm', label: 'g', updatedAt: 1, origin: 'seed', modified: false }],
    allergens: [{ id: 'gluten', name: 'Gluten', updatedAt: 1, origin: 'seed', modified: false }],
    ...overrides,
  };
}

function project(overrides: Partial<ProjectContentData> = {}): ProjectContentData {
  return {
    recipes: [recipe('r1', 'Schnitzel'), recipe('r2', 'Gulasch')],
    database: projectDatabase(),
    manifest,
    ...overrides,
  };
}

function document(overrides: Partial<UserContentDocument> = {}): UserContentDocument {
  return {
    format: 'kochcraft-user-content',
    schemaVersion: 1,
    projectVersion: projectVersionOf(manifest),
    updatedAt: 1,
    recipes: [],
    ingredients: [],
    equipment: [],
    processing: [],
    units: [],
    allergens: [],
    ...overrides,
  };
}

test('resolution blends new, modified and deleted recipes and database entries', () => {
  const projectData = project();
  const modifiedRecipe = recipe('r1', 'Mein Schnitzel');
  const newRecipe = recipe('mein-cordon-bleu', 'Mein Cordon Bleu');
  const doc = document({
    recipes: [
      { id: 'r1', status: 'modified', updatedAt: 2, item: modifiedRecipe },
      { id: 'r2', status: 'deleted', updatedAt: 2 },
      { id: 'mein-cordon-bleu', status: 'new', updatedAt: 2, item: newRecipe },
    ],
    ingredients: [
      { id: 'salz', status: 'modified', updatedAt: 2, item: ingredient('salz', 'Meersalz') },
      { id: 'pfeffer', status: 'deleted', updatedAt: 2 },
      { id: 'kurzuma', status: 'new', updatedAt: 2, item: ingredient('kurzuma', 'Kurkuma') },
    ],
  });

  const recipes = resolveRecipes(projectData.recipes, doc);
  assert.equal(recipes.length, 2);
  assert.equal(recipes.find((item) => item.id === 'r1')?.title, 'Mein Schnitzel');
  assert.equal(recipes.find((item) => item.id === 'r2'), undefined);
  assert.equal(recipes.find((item) => item.id === 'mein-cordon-bleu')?.title, 'Mein Cordon Bleu');

  const database = resolveDatabase(projectData.database, doc);
  assert.equal(database.ingredients.find((item) => item.id === 'salz')?.name, 'Meersalz');
  assert.equal(database.ingredients.find((item) => item.id === 'salz')?.userStatus, 'modified');
  assert.equal(database.ingredients.find((item) => item.id === 'pfeffer'), undefined);
  assert.equal(database.ingredients.find((item) => item.id === 'kurzuma')?.userStatus, 'new');
  assert.equal(database.equipment.length, 1);
});

test('legacy editor database user entries migrate into the user content layer', () => {
  const projectData = project();
  const legacy = projectDatabase({
    ingredients: [
      { ...ingredient('salz'), updatedAt: 5, origin: 'seed', modified: false },
      { ...ingredient('pfeffer', 'Mein Pfeffer'), updatedAt: 5, origin: 'seed', modified: true },
      { ...ingredient('zitrone', 'Zitrone'), updatedAt: 5, origin: 'local', modified: true },
      { ...ingredient('salz-variante-2', 'Salz (Variante 2)'), updatedAt: 5, origin: 'branch', modified: true, branchedFrom: 'salz' },
    ],
  });
  const doc = migrateLegacyDatabaseToUserContent(legacy, projectData, 10);
  assert.equal(doc.ingredients.length, 3);
  assert.equal(doc.ingredients.find((entry) => entry.id === 'pfeffer')?.status, 'modified');
  assert.equal(doc.ingredients.find((entry) => entry.id === 'pfeffer')?.baseSignature, databaseItemSignature(projectData.database.ingredients[1]));
  assert.equal(doc.ingredients.find((entry) => entry.id === 'zitrone')?.status, 'new');
  assert.equal(doc.ingredients.find((entry) => entry.id === 'salz-variante-2')?.status, 'new');
  assert.equal(doc.ingredients.find((entry) => entry.id === 'salz'), undefined);
});

test('reconciliation keeps unchanged overrides and branches conflicts on project updates', () => {
  const projectData = project();
  const baseProject = projectData.recipes[0];
  const unchangedDoc = document({
    recipes: [
      {
        id: 'r1',
        status: 'modified',
        updatedAt: 2,
        baseSignature: recipeSignature(baseProject),
        baseVersion: 'db-v1',
        item: recipe('r1', 'Mein Schnitzel'),
      },
    ],
  });
  const same = reconcileUserContent(projectData, unchangedDoc, 20);
  assert.equal(same.summary.kept, 1);
  assert.equal(same.summary.branched.length, 0);
  assert.equal(same.document.recipes[0].status, 'modified');
  assert.equal(same.document.recipes[0].item?.title, 'Mein Schnitzel');

  const changedProject = project({
    recipes: [recipe('r1', 'Schnitzel neu'), recipe('r2', 'Gulasch')],
  });
  const conflict = reconcileUserContent(changedProject, unchangedDoc, 21);
  assert.equal(conflict.summary.branched.length, 1);
  const branch = conflict.document.recipes.find((entry) => entry.status === 'new');
  assert.ok(branch);
  assert.notEqual(branch.id, 'r1');
  assert.equal(branch.branchedFrom, 'r1');
  assert.equal(branch.item?.title, 'Mein Schnitzel (Variante 2)');
  assert.equal(conflict.document.recipes.find((entry) => entry.id === 'r1'), undefined);
  const effective = resolveRecipes(changedProject.recipes, conflict.document);
  assert.equal(effective.find((item) => item.id === 'r1')?.title, 'Schnitzel neu');
  assert.equal(effective.find((item) => item.id === branch.id)?.title, 'Mein Schnitzel (Variante 2)');
});

test('reconciliation branches new collisions, disappeared overrides and stale deletions', () => {
  const projectData = project({
    database: projectDatabase({
      ingredients: [
        { ...ingredient('salz', 'Salz'), updatedAt: 1, origin: 'seed', modified: false },
        { ...ingredient('zucker', 'Zucker'), updatedAt: 1, origin: 'seed', modified: false },
      ],
    }),
  });
  const doc = document({
    ingredients: [
      {
        id: 'pfeffer',
        status: 'modified',
        updatedAt: 2,
        baseSignature: 'old',
        item: ingredient('pfeffer', 'Mein Pfeffer'),
      },
      { id: 'zucker', status: 'new', updatedAt: 2, item: ingredient('zucker', 'Mein Zucker') },
      { id: 'milsch', status: 'deleted', updatedAt: 2 },
    ],
  });
  const result = reconcileUserContent(projectData, doc, 30);
  const branchedPfeffer = result.document.ingredients.find((entry) => entry.branchedFrom === 'pfeffer');
  assert.ok(branchedPfeffer);
  assert.equal(branchedPfeffer.id, 'pfeffer-variante-2');
  assert.equal(branchedPfeffer.status, 'new');
  assert.match(branchedPfeffer.item?.name ?? '', /\(Variante 2\)$/);
  const branchedZucker = result.document.ingredients.find((entry) => entry.branchedFrom === 'zucker');
  assert.ok(branchedZucker);
  assert.equal(branchedZucker.id, 'zucker-variante-2');
  assert.equal(result.document.ingredients.find((entry) => entry.id === 'milsch'), undefined);
  assert.equal(result.summary.removed, 1);
  assert.equal(result.summary.branched.length, 2);
});

test('reconciliation reports added and updated project items via stored hashes', () => {
  const oldProject = project();
  const oldHashes = buildProjectHashes(oldProject);
  const newProject = project({
    recipes: [recipe('r1', 'Schnitzel geändert'), recipe('r2', 'Gulasch'), recipe('r3', 'Neu')],
  });
  const doc = document({ projectHashes: oldHashes });
  const result = reconcileUserContent(newProject, doc, 40);
  assert.equal(result.summary.added, 1);
  assert.equal(result.summary.updated, 1);
  assert.equal(result.changed, true);
  assert.equal(result.document.projectVersion, projectVersionOf(manifest));
  assert.equal(result.document.lastReconcile?.added, 1);
});

test('findReferences lists referencing recipes, database entries and menus', () => {
  const recipes = [
    recipe('r1', 'Hauptgericht', {
      relatedRecipeIds: ['ziel-rezept'],
      ingredients: [
        { id: 'i1', name: 'Mehl', mandatory: true, catalogId: 'mehl', unit: 'g', allergenIds: ['gluten'] },
        { id: 'i2', name: 'Sauce', mandatory: true, subRecipeId: 'ziel-rezept' },
      ],
      preparation: [
        {
          id: 'p1',
          title: 'Vorbereiten',
          subtasks: [{ id: 's1', title: 'Schneiden', processings: ['schneiden'] }],
        },
      ],
    }),
  ];
  const database = projectDatabase({
    ingredients: [
      { ...ingredient('mehl', 'Mehl', { allergenIds: ['gluten'], similarIds: ['ziel-zutat'] }), updatedAt: 1, origin: 'seed', modified: false },
    ],
    equipment: [
      {
        ...equipment('messer', 'Messer', { similarIds: ['ziel-geraet'], processingIds: ['schneiden'] }),
        updatedAt: 1,
        origin: 'seed',
        modified: false,
      },
    ],
    units: [{ id: 'gramm', label: 'g', updatedAt: 1, origin: 'seed', modified: false }],
  });
  const menus: Menu[] = [
    {
      id: 'menu-1',
      name: 'Abendmenü',
      courses: [{ id: 'c1', title: 'Hauptgang', entries: [{ id: 'e1', recipeId: 'ziel-rezept', portions: 2 }] }],
      assistantCount: 0,
      taskAssignments: {},
    },
  ];

  const recipeRefs = findReferences('recipes', 'ziel-rezept', recipes, database, menus);
  assert.ok(recipeRefs.some((ref) => ref.kind === 'recipe' && ref.id === 'r1' && ref.detail.includes('Ähnliches')));
  assert.ok(recipeRefs.some((ref) => ref.kind === 'recipe' && ref.detail.includes('Basisrezept')));
  assert.ok(recipeRefs.some((ref) => ref.kind === 'menu' && ref.id === 'menu-1' && ref.path === '/menue/menu-1'));

  const ingredientRefs = findReferences('ingredients', 'mehl', recipes, database);
  assert.ok(ingredientRefs.some((ref) => ref.kind === 'recipe' && ref.id === 'r1'));
  const similarIngredientRefs = findReferences('ingredients', 'ziel-zutat', recipes, database);
  assert.ok(similarIngredientRefs.some((ref) => ref.kind === 'ingredient' && ref.id === 'mehl'));

  const equipmentRefs = findReferences('equipment', 'messer', recipes, database);
  assert.ok(equipmentRefs.some((ref) => ref.kind === 'recipe' && ref.id === 'r1'));

  const processingRefs = findReferences('processing', 'schneiden', recipes, database);
  assert.ok(processingRefs.some((ref) => ref.kind === 'equipment' && ref.id === 'messer'));
  assert.ok(processingRefs.some((ref) => ref.kind === 'recipe' && ref.id === 'r1'));

  const unitRefs = findReferences('units', 'gramm', recipes, database);
  assert.ok(unitRefs.some((ref) => ref.kind === 'recipe' && ref.id === 'r1'));

  const allergenRefs = findReferences('allergens', 'gluten', recipes, database);
  assert.ok(allergenRefs.some((ref) => ref.kind === 'recipe' && ref.id === 'r1'));
  assert.ok(allergenRefs.some((ref) => ref.kind === 'ingredient' && ref.id === 'mehl'));
});

test('export and import round-trip with embedded media and conflict branching', () => {
  const local = document({
    ingredients: [
      {
        id: 'salz',
        status: 'modified',
        updatedAt: 2,
        baseSignature: 'base',
        item: ingredient('salz', 'Meersalz', { image: 'data:image/webp;base64,AAAA' }),
      },
    ],
    recipes: [
      {
        id: 'mein-rezept',
        status: 'new',
        updatedAt: 2,
        item: recipe('mein-rezept', 'Mein Rezept', { images: ['data:image/webp;base64,BBBB'] }),
      },
    ],
  });
  const json = serializeUserContentDocument(local);
  const parsed = parseImportedUserContent(json);
  assert.equal(parsed.ingredients[0].item?.name, 'Meersalz');
  assert.equal(parsed.ingredients[0].item?.image, 'data:image/webp;base64,AAAA');
  assert.equal(parsed.recipes[0].item?.images[0], 'data:image/webp;base64,BBBB');

  const payload = exportUserContentPayload(local);
  assert.equal(payload.format, 'kochcraft-user-content');
  assert.equal(payload.schemaVersion, 1);

  const incoming = parseImportedUserContent({
    format: 'kochcraft-user-content',
    schemaVersion: 1,
    projectVersion: projectVersionOf(manifest),
    ingredients: [
      { id: 'salz', status: 'modified', updatedAt: 3, item: ingredient('salz', 'Salz importiert') },
      { id: 'pfeffer', status: 'deleted', updatedAt: 3 },
      { id: 'zitrone', status: 'new', updatedAt: 3, item: ingredient('zitrone', 'Zitrone') },
    ],
    recipes: [],
    equipment: [],
    processing: [],
    units: [],
    allergens: [],
  });
  const merged = mergeUserContentDocuments(local, incoming, 50);
  assert.equal(merged.summary.added, 2);
  assert.equal(merged.summary.branched.length, 1);
  assert.equal(merged.document.ingredients.find((entry) => entry.id === 'salz')?.item?.name, 'Meersalz');
  const branch = merged.document.ingredients.find((entry) => entry.branchedFrom === 'salz');
  assert.ok(branch);
  assert.equal(branch.id, 'salz-variante-2');
  assert.equal(branch.status, 'new');
  assert.equal(branch.item?.name, 'Salz importiert (Variante 2)');
  assert.equal(merged.document.ingredients.find((entry) => entry.id === 'pfeffer')?.status, 'deleted');
  assert.equal(merged.document.ingredients.find((entry) => entry.id === 'zitrone')?.status, 'new');

  const equal = mergeUserContentDocuments(local, local, 51);
  assert.equal(equal.summary.unchanged, 2);
  assert.equal(equal.summary.branched.length, 0);
});

test('user content import rejects invalid documents with German errors', () => {
  assert.throws(() => parseImportedUserContent('{kaputt'), /Ungültiges JSON/);
  assert.throws(() => parseImportedUserContent({ format: 'falsch' }), /Ungültiges Format/);
  assert.throws(
    () => parseImportedUserContent({ format: 'kochcraft-user-content', schemaVersion: 99 }),
    /Inkompatible Schema-Version/,
  );
  assert.throws(
    () =>
      parseImportedUserContent({
        format: 'kochcraft-user-content',
        schemaVersion: 1,
        ingredients: [{ id: 'x', status: 'modified' }],
      }),
    /keinen Inhalt/,
  );
  assert.throws(
    () =>
      parseImportedUserContent({
        format: 'kochcraft-user-content',
        schemaVersion: 1,
        recipes: [{ id: 'x', status: 'new', item: { id: 'x' } }],
      }),
    /Ungültiges Rezept/,
  );
});

test('hard schema conflicts are detected and discarded after confirmation', () => {
  const projectData = project();
  const doc = document({ schemaVersion: 0, ingredients: [{ id: 'salz', status: 'deleted', updatedAt: 2 }] });
  assert.equal(isSchemaCompatible(doc, manifest), false);
  const result = discardIncompatibleUserContent(doc, projectData, 60);
  assert.equal(result.summary.discarded, 1);
  assert.equal(result.document.schemaVersion, manifest.contentSchemaVersion);
  assert.equal(result.document.ingredients.length, 0);
  assert.equal(isSchemaCompatible(result.document, manifest), true);
  assert.equal(result.document.lastReconcile?.discarded, 1);
});
