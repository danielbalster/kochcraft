import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { validateRecipe } from '../src/lib/recipeValidation.ts';
import { recipeCategories, recipeCategory, recipeEquipmentIds, recipeMatchesCategory } from '../src/lib/recipes.ts';
import type { Recipe } from '../src/lib/types.ts';

const recipeDir = join(process.cwd(), 'public', 'data', 'recipes');
const mediaDir = join(process.cwd(), 'public', 'media', 'recipes');

function loadRecipes(): { recipes: Recipe[]; files: string[] } {
  const index = JSON.parse(readFileSync(join(recipeDir, 'index.json'), 'utf8')) as { recipes: string[] };
  const recipes = index.recipes.map((file) => JSON.parse(readFileSync(join(recipeDir, file), 'utf8')) as Recipe);
  return { recipes, files: index.recipes };
}

test('all recipes are valid and reference existing media', () => {
  const equipmentCatalog = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'equipment.json'), 'utf8'),
  ) as { equipment: { id: string }[] };
  const equipmentIds = new Set(equipmentCatalog.equipment.map((item) => item.id));
  const images = new Set(readdirSync(mediaDir));
  const { recipes, files } = loadRecipes();
  const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const onDisk = readdirSync(recipeDir).filter((file) => file.endsWith('.json') && file !== 'index.json');
  assert.deepEqual([...files].sort(), onDisk.sort(), 'every recipe file is listed in index.json');

  for (const recipe of recipes) {
    const issues = validateRecipe(recipe, { equipmentIds, recipesById });
    assert.deepEqual(issues, [], `${recipe.id} should be valid: ${JSON.stringify(issues)}`);
    assert.ok(recipe.images.length > 0, `${recipe.id} should have an image`);
    for (const image of recipe.images) {
      assert.ok(images.has(image.split('/').pop() ?? ''), `${recipe.id} image ${image} should exist`);
    }
  }
});

test('every requested category has the required recipe count with 3/4 vegetarian and 1/4 meat or fish', () => {
  const { recipes } = loadRecipes();
  const required = recipeCategories.filter(
    (category) =>
      category.id !== 'more' &&
      category.id !== 'bread' &&
      category.id !== 'base-recipes' &&
      category.id !== 'blitzschnell' &&
      category.id !== 'kuechenmaschine' &&
      category.id !== 'heissluft' &&
      category.id !== 'kalte-kueche',
  );
  for (const category of required) {
    const inCategory = recipes.filter((recipe) => recipeCategory(recipe).id === category.id);
    const minimum = category.id === 'world' ? 10 : 20;
    assert.ok(inCategory.length >= minimum, `${category.label} should have at least ${minimum} recipes (has ${inCategory.length})`);
    if (category.id === 'bread') continue;
    const vegetarian = inCategory.filter((recipe) => recipe.tags.includes('Vegetarisch')).length;
    const animal = inCategory.filter((recipe) => recipe.tags.includes('Fleisch') || recipe.tags.includes('Fisch')).length;
    assert.equal(vegetarian + animal, inCategory.length, `${category.label} recipes need a diet tag`);
    assert.ok(vegetarian >= inCategory.length * 0.7, `${category.label} should be about 3/4 vegetarian`);
    assert.ok(animal >= inCategory.length * 0.2, `${category.label} should include about 1/4 fish or meat recipes`);
    assert.ok(vegetarian > animal * 2, `${category.label} should be predominantly vegetarian`);
  }
});

test('search categories for kitchen machine, air fryer and cold kitchen are populated without leaving cuisines', () => {
  const { recipes } = loadRecipes();
  const kitchenMachine = recipeCategories.find((category) => category.id === 'kuechenmaschine');
  const airFryer = recipeCategories.find((category) => category.id === 'heissluft');
  const coldKitchen = recipeCategories.find((category) => category.id === 'kalte-kueche');
  assert.equal(kitchenMachine?.label, 'Küchenmaschine (mit Kochfunktion)');
  assert.equal(airFryer?.label, 'Heißluft (Heißluftfritteuse)');
  assert.equal(coldKitchen?.label, 'Kalte Küche');

  const inKitchenMachine = recipes.filter((recipe) => recipeMatchesCategory(recipe, 'kuechenmaschine'));
  assert.ok(inKitchenMachine.length >= 6, 'kitchen machine category should list the machine recipes');
  for (const id of ['weihnachts-chutney', 'bolognese-pflanzlich', 'feine-quarkbaellchen', 'kartoffelsuppe-vegetarisch', 'one-pot-pasta-vegetarisch', 'sauerkraut-apfel-auflauf']) {
    const recipe = inKitchenMachine.find((entry) => entry.id === id);
    assert.ok(recipe, `${id} should appear in the kitchen machine category`);
    assert.equal(recipe.equipment.some((item) => item.id === 'kuechenmaschine' && item.mandatory), true);
  }

  const inAirFryer = recipes.filter((recipe) => recipeMatchesCategory(recipe, 'heissluft'));
  assert.ok(inAirFryer.length >= 10, 'air fryer category should list suitable recipes');
  for (const id of ['wk-suesskartoffelpommes', 'as-reisblatt-fruehlingsrollen', 'in-tandoori-chicken', 'de-kartoffelpuffer']) {
    assert.ok(inAirFryer.some((recipe) => recipe.id === id), `${id} should appear in the air fryer category`);
  }

  const inColdKitchen = recipes.filter((recipe) => recipeMatchesCategory(recipe, 'kalte-kueche'));
  assert.ok(inColdKitchen.length >= 20, 'cold kitchen category should list many cold dishes');
  for (const id of ['gr-bauernsalat', 'ar-hummus', 'es-aioli', 'it-tiramisu', 'de-gurkensalat']) {
    assert.ok(inColdKitchen.some((recipe) => recipe.id === id), `${id} should appear in the cold kitchen category`);
  }
  for (const recipe of inColdKitchen) {
    const hotEquipment = recipe.equipment.filter((item) =>
      ['herd', 'backofen', 'mikrowelle', 'gasgrill', 'holzkohlegrill', 'dampfgarer', 'sousvide', 'airfryer', 'fritteuse'].includes(item.id),
    );
    assert.deepEqual(hotEquipment, [], `${recipe.id} should not require hot equipment in cold kitchen`);
  }

  const german = recipes.filter((recipe) => recipeMatchesCategory(recipe, 'german'));
  assert.ok(german.some((recipe) => recipe.id === 'de-gurkensalat'), 'cuisine categories stay intact');
});

test('fish and meat ingredients provide replacement alternatives', () => {
  const { recipes } = loadRecipes();
  const proteinPattern =
    /fleisch|hack|hähnchen|haehnchen|kalb|rind|schwein|lamm|fisch|forelle|lachs|seezunge|kabeljau|garnele|vongole|muschel|schellfisch|guanciale|speck|schinken|sardelle|surimi|salami|prosciutto/i;
  const isProtein = (name: string) => !/brühe|fond|sauce|öl/i.test(name) && proteinPattern.test(name);
  const check = (recipeId: string, ingredient: { name: string; alternatives?: string[] }) => {
    assert.ok(
      ingredient.alternatives && ingredient.alternatives.length > 0,
      `${recipeId}: ${ingredient.name} needs replacement alternatives`,
    );
  };
  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients.filter((entry) => isProtein(entry.name))) {
      check(recipe.id, ingredient);
    }
    for (const slot of recipe.compiler?.slots ?? []) {
      for (const option of slot.options) {
        for (const ingredient of (option.ingredients ?? []).filter((entry) => isProtein(entry.name))) {
          check(`${recipe.id}/${option.id}`, ingredient);
        }
      }
    }
  }
});

test('pizza references a dough sub-recipe with dough preparation steps and appliances are brand-neutral', () => {
  const { recipes } = loadRecipes();
  const pizza = recipes.find((recipe) => recipe.id === 'pizza');
  assert.ok(pizza, 'pizza recipe should exist');
  const doughReference = pizza.ingredients.find((ingredient) => ingredient.subRecipeId);
  assert.ok(doughReference?.subRecipeId, 'pizza should reference its dough as a sub-recipe');
  assert.ok(pizza.tags.includes('Food Compiler'));
  assert.equal(pizza.steps.some((step) => step.id.startsWith('teig-')), false, 'dough steps belong to the sub-recipe');
  const dough = recipes.find((recipe) => recipe.id === doughReference.subRecipeId);
  assert.ok(dough, 'pizza dough sub-recipe should exist');
  assert.ok(dough.tags.includes('Basisrezepte'));
  const stepIds = dough.steps.map((step) => step.id);
  assert.ok(stepIds.includes('teig-hefe'), 'dough sub-recipe should dissolve the yeast');
  assert.ok(stepIds.includes('teig-kneten'), 'dough sub-recipe should knead the dough');
  assert.ok(stepIds.includes('teig-gehen'), 'dough sub-recipe should let the dough rise');
  assert.equal(dough.steps.find((step) => step.id === 'teig-kneten')?.variants?.kuechenmaschine !== undefined, true);

  const equipment = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'equipment.json'), 'utf8'),
  ) as { equipment: { id: string; name: string }[] };
  const equipmentText = JSON.stringify(equipment);
  const brandPattern = new RegExp(['thermo', 'mix'].join(''), 'i');
  assert.equal(brandPattern.test(equipmentText), false, 'equipment catalog should not contain brand names');
  assert.ok(equipment.equipment.some((item) => item.id === 'kuechenmaschine'));
  assert.ok(equipment.equipment.some((item) => item.id === 'dampfgarer'));
  assert.ok(equipment.equipment.some((item) => item.id === 'sousvide'));
  assert.ok(equipment.equipment.some((item) => item.id === 'plancha'));
  assert.ok(equipment.equipment.some((item) => item.id === 'airfryer'));
  for (const recipe of recipes) {
    assert.equal(brandPattern.test(JSON.stringify(recipe)), false, `${recipe.id} should not contain brand names`);
  }
});

test('bread section exists and provides a compiler recipe', () => {
  const { recipes } = loadRecipes();
  const bread = recipes.filter((recipe) => recipe.tags.includes('Brot backen'));
  assert.ok(bread.length >= 10, 'bread section should contain a set of bread recipes');
  const compilerBread = bread.find((recipe) => recipe.id === 'brot-backen');
  assert.ok(compilerBread?.compiler, 'bread recipes should include a Food Compiler');
});

test('Blitzschnell category provides microwave broccoli and equipment catalog lists the microwave', () => {
  const { recipes } = loadRecipes();
  const category = recipeCategories.find((entry) => entry.id === 'blitzschnell');
  assert.ok(category, 'Blitzschnell category should exist');
  const quick = recipes.filter((recipe) => recipeCategory(recipe).id === 'blitzschnell');
  const broccoli = quick.find((recipe) => recipe.id === 'blitzschnell-brokkoli');
  assert.ok(broccoli, 'microwave broccoli recipe should exist');
  assert.ok(broccoli.equipment.some((item) => item.id === 'mikrowelle'), 'broccoli should use the microwave');
  const equipment = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'equipment.json'), 'utf8'),
  ) as { equipment: { id: string; name: string }[] };
  assert.ok(equipment.equipment.some((item) => item.id === 'mikrowelle'));
  assert.ok(equipment.equipment.some((item) => item.id === 'mikrowellengeschirr'));
});

test('Auflauf compiler offers noodle and potato bases with sauce, cheese, vegetables and protein options', () => {
  const { recipes } = loadRecipes();
  const auflauf = recipes.find((recipe) => recipe.id === 'auflauf');
  assert.ok(auflauf?.compiler, 'Auflauf compiler should exist');
  const slots = new Map(auflauf.compiler.slots.map((slot) => [slot.id, slot]));
  assert.deepEqual(slots.get('base')?.options.map((option) => option.id), ['nudeln', 'kartoffeln']);
  assert.ok((slots.get('sauce')?.options.length ?? 0) >= 4, 'sauce variations should be available');
  assert.ok((slots.get('cheese')?.options.length ?? 0) >= 4, 'cheese variations should be available');
  assert.ok((slots.get('vegetables')?.options.length ?? 0) >= 8, 'many vegetable options should be available');
  assert.ok(slots.get('protein')?.options.some((option) => option.id === 'hackfleisch'));
  assert.ok(slots.get('protein')?.options.some((option) => option.id === 'tofu'));
});

test('Gulasch compiler covers European meat, fruit and liquid variations with presets', () => {
  const { recipes } = loadRecipes();
  const gulasch = recipes.find((recipe) => recipe.id === 'gulasch');
  assert.ok(gulasch?.compiler, 'Gulasch compiler should exist');
  const slots = new Map(gulasch.compiler.slots.map((slot) => [slot.id, slot]));
  const meatIds = (slots.get('fleisch')?.options ?? []).map((option) => option.id);
  assert.deepEqual(meatIds, ['rind', 'schwein', 'wildschwein', 'reh', 'hirsch', 'lamm', 'seitan']);
  const extraIds = (slots.get('obst')?.options ?? []).map((option) => option.id);
  for (const id of ['paprika', 'tomaten', 'tomatenmark', 'pflaumen', 'mandeln']) {
    assert.ok(extraIds.includes(id), `obst slot should offer ${id}`);
  }
  const schoossIds = (slots.get('schooss')?.options ?? []).map((option) => option.id);
  for (const id of ['wasser-essig', 'rotwein', 'rinderbruehe', 'bier', 'gemuesebruehe']) {
    assert.ok(schoossIds.includes(id), `schooss slot should offer ${id}`);
  }
  const presetIds = (gulasch.compiler.presets ?? []).map((preset) => preset.id);
  for (const id of ['gulasch-ungarisch', 'gulasch-csabai', 'gulasch-erdaepfel', 'gulaschsuppe', 'wildgulasch-reh', 'wildgulasch-hirsch', 'wildschwein-bier', 'lamm-pflaumen-mandeln', 'gulasch-vegetarisch']) {
    assert.ok(presetIds.includes(id), `preset ${id} should exist`);
  }
});

test('Spanish tapas category provides at least 30 tapas and a Tapas Food Compiler', () => {
  const { recipes } = loadRecipes();
  const category = recipeCategories.find((entry) => entry.id === 'tapas');
  assert.ok(category, 'Spanische Tapas category should exist');
  const tapas = recipes.filter((recipe) => recipeCategory(recipe).id === 'tapas');
  const compiler = tapas.find((recipe) => recipe.id === 'tapas');
  assert.ok(compiler?.compiler, 'Tapas compiler should exist');
  assert.ok(tapas.filter((recipe) => recipe.id !== 'tapas').length >= 39, 'at least 39 tapas recipes should exist');
  assert.ok(tapas.some((recipe) => recipe.id === 'es-albondigas'));
  assert.ok(tapas.some((recipe) => recipe.id === 'es-patatas-fritas'));
  for (const id of ['es-lagrimas-de-pollo', 'es-alitas-de-pollo', 'es-tortilla-espanola', 'es-jamon-serrano', 'es-jamon-iberico', 'es-aceitunas', 'es-aioli', 'es-mojo-verde', 'es-mojo-rojo']) {
    assert.ok(tapas.some((recipe) => recipe.id === id), `${id} should exist in the tapas category`);
  }
  const slots = new Map(compiler.compiler.slots.map((slot) => [slot.id, slot]));
  assert.ok((slots.get('tapas')?.options.length ?? 0) >= 10, 'compiler should offer many tapa options');
  assert.ok((slots.get('tapas')?.maxSelections ?? 0) >= 5, 'compiler should allow a full tapas platter');
  const equipment = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'equipment.json'), 'utf8'),
  ) as { equipment: { id: string }[] };
  assert.ok(equipment.equipment.some((item) => item.id === 'cazuela'));
  assert.ok(equipment.equipment.some((item) => item.id === 'tortillapfanne'));
});

test('referenced recipe equipment is declared and part of the recipe equipment set', () => {
  const { recipes } = loadRecipes();
  for (const recipe of recipes) {
    const declared = new Set(recipe.equipment.map((item) => item.id));
    for (const slot of recipe.compiler?.slots ?? []) {
      for (const option of slot.options) {
        for (const item of option.equipment ?? []) declared.add(item.id);
      }
    }
    const collectStep = (step: { equipmentIds?: string[]; variants?: Record<string, unknown> }, target: string[]) => {
      target.push(...(step.equipmentIds ?? []), ...Object.keys(step.variants ?? {}));
    };
    const referenced: string[] = [];
    const baseReferenced: string[] = [];
    recipe.steps.forEach((step) => {
      collectStep(step, referenced);
      collectStep(step, baseReferenced);
    });
    recipe.preparation.forEach((task) => {
      const ids = task.equipmentIds ?? [];
      referenced.push(...ids);
      baseReferenced.push(...ids);
    });
    for (const slot of recipe.compiler?.slots ?? []) {
      for (const option of slot.options) {
        (option.steps ?? []).forEach((step) => collectStep(step, referenced));
        for (const task of option.preparation ?? []) referenced.push(...(task.equipmentIds ?? []));
      }
    }
    for (const [key, flowVariant] of Object.entries(recipe.flowVariants ?? {})) {
      referenced.push(key);
      baseReferenced.push(key);
      for (const step of flowVariant.steps ?? []) {
        referenced.push(...(step.equipmentIds ?? []));
        baseReferenced.push(...(step.equipmentIds ?? []));
        for (const variant of Object.values(step.variants ?? {})) {
          referenced.push(...(variant.equipmentIds ?? []));
        }
      }
    }
    for (const id of referenced) {
      assert.ok(declared.has(id), `${recipe.id}: referenced equipment ${id} is not declared`);
    }
    const relevant = new Set(recipeEquipmentIds(recipe));
    for (const item of recipe.equipment) {
      assert.ok(relevant.has(item.id), `${recipe.id}: declared equipment ${item.id} is missing from recipeEquipmentIds`);
    }
    for (const id of baseReferenced) {
      assert.ok(relevant.has(id), `${recipe.id}: referenced equipment ${id} is missing from recipeEquipmentIds`);
    }
  }
});

test('every ingredient in the seed database is used by at least one recipe', () => {
  const catalog = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'editor', 'ingredients.json'), 'utf8'),
  ) as { id: string }[];
  const { recipes } = loadRecipes();
  const used = new Set<string>();
  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      if (ingredient.catalogId) used.add(ingredient.catalogId);
    }
    for (const slot of recipe.compiler?.slots ?? []) {
      for (const option of slot.options) {
        for (const ingredient of option.ingredients ?? []) {
          if (ingredient.catalogId) used.add(ingredient.catalogId);
        }
      }
    }
  }
  const unused = catalog.filter((item) => !used.has(item.id)).map((item) => item.id);
  assert.deepEqual(unused, [], `unused seed ingredients: ${unused.join(', ')}`);
});

test('recipe ingredient catalog references exist in the seed database', () => {
  const catalog = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'editor', 'ingredients.json'), 'utf8'),
  ) as { id: string }[];
  const catalogIds = new Set(catalog.map((item) => item.id));
  const { recipes } = loadRecipes();
  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      if (ingredient.catalogId) {
        assert.ok(catalogIds.has(ingredient.catalogId), `${recipe.id}: ingredient ${ingredient.name} references unknown catalog id ${ingredient.catalogId}`);
      }
    }
    for (const slot of recipe.compiler?.slots ?? []) {
      for (const option of slot.options) {
        for (const ingredient of option.ingredients ?? []) {
          if (ingredient.catalogId) {
            assert.ok(catalogIds.has(ingredient.catalogId), `${recipe.id}/${option.id}: ingredient ${ingredient.name} references unknown catalog id ${ingredient.catalogId}`);
          }
        }
      }
    }
  }
});

test('validation reports unknown, self and cyclic dependency references', () => {
  const recipe = {
    id: 'dep-test',
    title: 'Abhängigkeitstest',
    description: 'Test',
    images: [],
    servings: 2,
    seasons: ['all'],
    tags: [],
    totalMinutes: 10,
    leadTimeMinutes: 0,
    bufferMinutes: 0,
    ingredients: [{ id: 'i1', name: 'Zutat', mandatory: true }],
    equipment: [{ id: 'messer', mandatory: true }],
    phases: [{ id: 'p1', name: 'Phase', startMinute: 0, durationMinutes: 10 }],
    preparation: [
      { id: 'prep-a', title: 'A', durationMinutes: 2, dependsOnPreparationIds: ['prep-b'] },
      { id: 'prep-b', title: 'B', durationMinutes: 2, dependsOnPreparationIds: ['prep-a'] },
      { id: 'prep-c', title: 'C', dependsOnPreparationIds: ['prep-c', 'unbekannt'] },
    ],
    steps: [
      {
        id: 's1',
        phaseId: 'p1',
        title: 'S1',
        instruction: 'X',
        dependsOnStepIds: ['s2', 'unbekannt'],
        dependsOnPreparationIds: ['unbekannt-prep'],
      },
      {
        id: 's2',
        phaseId: 'p1',
        title: 'S2',
        instruction: 'Y',
        dependsOnStepIds: ['s1'],
      },
    ],
  } as unknown as Recipe;
  const messages = validateRecipe(recipe).map((issue) => issue.message).join(' | ');
  assert.match(messages, /Vorbereitungs-Abhängigkeitszyklus/);
  assert.match(messages, /darf nicht von sich selbst abhängen/);
  assert.match(messages, /unbekannte Vorbereitung/);
  assert.match(messages, /Schritt-Abhängigkeitszyklus/);
  assert.match(messages, /unbekannten Schritt/);
});

test('seed recipes carry production rates where items are produced in batches', () => {
  const { recipes } = loadRecipes();
  const rated = recipes.filter(
    (recipe) =>
      (recipe.preparation ?? []).some((task) => task.productionRate) ||
      recipe.steps.some((step) => step.productionRate),
  );
  assert.ok(rated.length >= 30, `expected broad seed production rates, got ${rated.length}`);
  const schnitzelIds = [
    'de-wiener-schnitzel',
    'de-haehnchen-schnitzel',
    'de-sellerie-schnitzel',
    'de-zucchini-schnitzel',
    'de-gemueseschnitzel',
  ];
  for (const id of schnitzelIds) {
    const recipe = recipes.find((entry) => entry.id === id);
    assert.ok(recipe, `${id} exists`);
    const panier = recipe.preparation.find((task) => task.id === 'panierstrasse');
    assert.equal(panier?.productionRate?.itemCount, 4, `${id} Panierstraße produces four items`);
    const fryStep = recipe.steps.find((step) => step.productionRate);
    assert.equal(fryStep?.productionRate?.itemCount, 4, `${id} frying step consumes four items`);
  }
  const frikadellen = recipes.find((entry) => entry.id === 'de-frikadellen');
  const formStep = frikadellen?.steps.find((step) => step.id === 'frikadellen-formen');
  const fryStep = frikadellen?.steps.find((step) => step.id === 'frikadellen-braten');
  assert.equal(formStep?.productionRate?.itemCount, 8);
  assert.equal(fryStep?.productionRate?.itemCount, 8);
});

test('workspace setup is the first preparation task and not duplicated in ingredient prep', () => {
  const { recipes } = loadRecipes();
  const withWorkspace = recipes.filter((recipe) =>
    (recipe.preparation ?? []).some((task) => task.title === 'Arbeitsplatz einrichten'),
  );
  assert.ok(withWorkspace.length >= 200, `expected broad workspace setup coverage, got ${withWorkspace.length}`);
  for (const recipe of withWorkspace) {
    const preparation = recipe.preparation ?? [];
    assert.equal(
      preparation[0]?.title,
      'Arbeitsplatz einrichten',
      `${recipe.id} starts preparation with Arbeitsplatz einrichten`,
    );
    for (const task of preparation) {
      if (task.title === 'Zutaten vorbereiten') {
        assert.equal(
          (task.description ?? '').includes('Arbeitsfläche und Geräte bereitstellen'),
          false,
          `${recipe.id} ingredient prep does not repeat workspace setup`,
        );
      }
    }
  }
});
