import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { compileRecipe, defaultCompilerSelection } from '../src/lib/foodCompiler.ts';
import {
  findSubRecipeCycle,
  isSubRecipe,
  resolveSubRecipes,
  subRecipeIngredients,
  SUB_RECIPE_TAG,
} from '../src/lib/subRecipes.ts';
import { dailySuggestionRecipes, recipeCategories, recipeCategory, searchRecipes } from '../src/lib/recipes.ts';
import { validateRecipe } from '../src/lib/recipeValidation.ts';
import type { Recipe } from '../src/lib/types.ts';

function makeSubRecipe(): Recipe {
  return {
    id: 'basis-sauce',
    title: 'Basis-Sauce',
    description: 'Test-Sauce',
    images: [],
    servings: 4,
    seasons: ['all'],
    tags: [SUB_RECIPE_TAG],
    totalMinutes: 10,
    leadTimeMinutes: 0,
    bufferMinutes: 5,
    ingredients: [
      { id: 'tomate', name: 'Tomaten', amount: 400, unit: 'g', mandatory: true },
      { id: 'salz', name: 'Salz', mandatory: false },
    ],
    equipment: [{ id: 'topf', mandatory: true }],
    phases: [{ id: 'sauce', name: 'Sauce kochen', startMinute: 0, durationMinutes: 10 }],
    preparation: [
      { id: 'sauce-vorbereiten', title: 'Sauce vorbereiten', durationMinutes: 5, ingredientIds: ['tomate'] },
    ],
    steps: [
      {
        id: 'sauce-kochen',
        phaseId: 'sauce',
        title: 'Sauce kochen',
        instruction: 'Sauce kochen.',
        durationMinutes: 10,
        ingredients: [{ id: 'tomate' }],
      },
    ],
  };
}

function makeParentRecipe(): Recipe {
  return {
    id: 'basis-elternteil',
    title: 'Elternrezept',
    description: 'Test',
    images: [],
    servings: 2,
    seasons: ['all'],
    tags: [],
    totalMinutes: 20,
    leadTimeMinutes: 0,
    bufferMinutes: 5,
    ingredients: [
      { id: 'pasta', name: 'Pasta', amount: 200, unit: 'g', mandatory: true },
      { id: 'sauce', subRecipeId: 'basis-sauce', name: 'Sauce', amount: 0.5, unit: 'Rezept', mandatory: true },
    ],
    equipment: [{ id: 'topf', mandatory: false }],
    phases: [{ id: 'kochen', name: 'Kochen', startMinute: 0, durationMinutes: 20 }],
    preparation: [
      { id: 'zutaten', title: 'Zutaten vorbereiten', ingredientIds: ['pasta', 'sauce'] },
    ],
    steps: [
      {
        id: 'nudeln-kochen',
        phaseId: 'kochen',
        title: 'Nudeln kochen',
        instruction: 'Nudeln kochen.',
        durationMinutes: 12,
        ingredients: [{ id: 'pasta' }],
      },
      {
        id: 'sauce-erhitzen',
        phaseId: 'kochen',
        title: 'Sauce erhitzen',
        instruction: 'Sauce erhitzen.',
        durationMinutes: 8,
        ingredients: [{ id: 'sauce' }],
      },
    ],
  };
}

test('pre-made sub-recipes stay unchanged in the parent recipe', () => {
  const parent = makeParentRecipe();
  const recipesById = new Map([[parent.id, parent], ['basis-sauce', makeSubRecipe()]]);
  const resolved = resolveSubRecipes(parent, [], recipesById);
  assert.equal(resolved, parent);
  assert.deepEqual(
    resolved.ingredients.map((ingredient) => ingredient.id),
    ['pasta', 'sauce'],
  );
});

test('including a sub-recipe merges ingredients, equipment, prep, phases and steps', () => {
  const parent = makeParentRecipe();
  const recipesById = new Map([[parent.id, parent], ['basis-sauce', makeSubRecipe()]]);
  const resolved = resolveSubRecipes(parent, ['sauce'], recipesById);

  assert.deepEqual(
    resolved.ingredients.map((ingredient) => ingredient.id),
    ['pasta', 'sauce:tomate', 'sauce:salz'],
  );
  const tomato = resolved.ingredients.find((ingredient) => ingredient.id === 'sauce:tomate');
  assert.equal(tomato?.amount, 200);
  assert.equal(tomato?.name, 'Tomaten');

  assert.deepEqual(
    resolved.equipment.map((item) => item.id),
    ['topf'],
  );
  assert.equal(resolved.equipment[0].mandatory, true);

  assert.deepEqual(
    resolved.preparation.map((task) => task.id),
    ['sauce:sauce-vorbereiten', 'zutaten'],
  );
  assert.equal(resolved.preparation[0].title, 'Basis-Sauce: Sauce vorbereiten');
  assert.deepEqual(resolved.preparation[0].ingredientIds, ['sauce:tomate']);

  assert.deepEqual(
    resolved.phases.map((phase) => [phase.id, phase.name, phase.startMinute, phase.durationMinutes]),
    [
      ['sauce:sauce', 'Basis-Sauce: Sauce kochen', 0, 10],
      ['kochen', 'Kochen', 10, 20],
    ],
  );
  assert.deepEqual(
    resolved.steps.map((step) => step.id),
    ['sauce:sauce-kochen', 'nudeln-kochen', 'sauce-erhitzen'],
  );
  assert.equal(resolved.steps[0].phaseId, 'sauce:sauce');
  assert.deepEqual(resolved.steps[0].ingredients, [{ id: 'sauce:tomate' }]);
  assert.equal(resolved.steps[2].phaseId, 'kochen');
  assert.equal(resolved.totalMinutes, 30);
});

test('nested sub-recipes resolve recursively and cycles are skipped', () => {
  const parent = makeParentRecipe();
  const middle: Recipe = {
    ...makeSubRecipe(),
    id: 'basis-mitte',
    title: 'Mitte',
    ingredients: [
      { id: 'sauce', subRecipeId: 'basis-sauce', name: 'Sauce', amount: 1, unit: 'Rezept', mandatory: true },
    ],
  };
  parent.ingredients = [
    { id: 'pasta', name: 'Pasta', amount: 200, unit: 'g', mandatory: true },
    { id: 'mitte', subRecipeId: 'basis-mitte', name: 'Mitte', amount: 1, unit: 'Rezept', mandatory: true },
  ];
  const recipesById = new Map([
    [parent.id, parent],
    [middle.id, middle],
    ['basis-sauce', makeSubRecipe()],
  ]);

  const resolved = resolveSubRecipes(parent, ['mitte', 'mitte:sauce'], recipesById);
  assert.deepEqual(
    resolved.ingredients.map((ingredient) => ingredient.id),
    ['pasta', 'mitte:sauce:tomate', 'mitte:sauce:salz'],
  );
  assert.equal(resolved.totalMinutes, 40);

  const cyclicA: Recipe = {
    ...makeSubRecipe(),
    id: 'zyklus-a',
    title: 'A',
    ingredients: [{ id: 'b', subRecipeId: 'zyklus-b', name: 'B', amount: 1, unit: 'Rezept', mandatory: true }],
  };
  const cyclicB: Recipe = {
    ...makeSubRecipe(),
    id: 'zyklus-b',
    title: 'B',
    ingredients: [{ id: 'a', subRecipeId: 'zyklus-a', name: 'A', amount: 1, unit: 'Rezept', mandatory: true }],
  };
  const cycleMap = new Map([
    [cyclicA.id, cyclicA],
    [cyclicB.id, cyclicB],
  ]);
  assert.deepEqual(findSubRecipeCycle('zyklus-a', cycleMap), ['zyklus-a', 'zyklus-b', 'zyklus-a']);
  const cyclicResolved = resolveSubRecipes(cyclicA, ['b', 'b:a'], cycleMap);
  assert.ok(cyclicResolved.steps.length > 0);
});

test('sub-recipes are categorized under Basisrezepte and excluded from daily suggestion', () => {
  const baseCategory = recipeCategories.find((category) => category.id === 'base-recipes');
  assert.ok(baseCategory);
  assert.equal(baseCategory.label, 'Basisrezepte');
  const base = makeSubRecipe();
  const normal = makeParentRecipe();
  assert.equal(isSubRecipe(base), true);
  assert.equal(isSubRecipe(normal), false);
  assert.equal(recipeCategory(base).id, 'base-recipes');
  assert.equal(searchRecipes([base, normal], 'sauce').length > 0, true);
  const suggestions = dailySuggestionRecipes([base, normal], new Date('2026-06-15T12:00:00Z'));
  assert.deepEqual(suggestions.map((recipe) => recipe.id), ['basis-elternteil']);
  assert.deepEqual(subRecipeIngredients(makeParentRecipe()).map((ingredient) => ingredient.id), ['sauce']);
});

test('seed recipes resolve included sub-recipes with official content', () => {
  const recipeDir = join(process.cwd(), 'public', 'data', 'recipes');
  const index = JSON.parse(readFileSync(join(recipeDir, 'index.json'), 'utf8')) as { recipes: string[] };
  const all = index.recipes.map(
    (file) => JSON.parse(readFileSync(join(recipeDir, file), 'utf8')) as Recipe,
  );
  const recipesById = new Map(all.map((recipe) => [recipe.id, recipe]));

  const pizza = recipesById.get('pizza');
  assert.ok(pizza?.compiler, 'pizza compiler recipe should exist');
  const compiledPizza = compileRecipe(pizza, defaultCompilerSelection(pizza));
  const preMade = resolveSubRecipes(compiledPizza, [], recipesById);
  assert.equal(preMade.ingredients.some((ingredient) => ingredient.subRecipeId === 'pizzateig'), true);
  assert.equal(preMade.steps.some((step) => step.id.startsWith('teig-')), false);

  const withDough = resolveSubRecipes(compiledPizza, ['pizzateig'], recipesById);
  assert.equal(withDough.ingredients.some((ingredient) => ingredient.id === 'pizzateig:teig-mehl'), true);
  assert.equal(withDough.ingredients.some((ingredient) => ingredient.id === 'pizzateig'), false);
  assert.ok(withDough.phases.some((phase) => phase.name.startsWith('Pizzateig: ')));
  assert.ok(withDough.steps.some((step) => step.id === 'pizzateig:teig-kneten'));
  assert.ok(withDough.totalMinutes > compiledPizza.totalMinutes);

  const pomodoro = recipesById.get('it-spaghetti-pomodoro');
  assert.ok(pomodoro);
  const withSauce = resolveSubRecipes(pomodoro, ['sauce'], recipesById);
  assert.equal(withSauce.ingredients.some((ingredient) => ingredient.id === 'sauce:tomate'), true);
  assert.equal(withSauce.steps.some((step) => step.id === 'sauce:sauce'), true);
});

test('validation reports unknown, self-referencing and cyclic sub-recipe links', () => {
  const parent = makeParentRecipe();
  const sub = makeSubRecipe();
  const recipesById = new Map([[parent.id, parent], [sub.id, sub]]);
  assert.deepEqual(validateRecipe(parent, { recipesById }), []);

  const unknown = makeParentRecipe();
  unknown.ingredients[1] = { ...unknown.ingredients[1], subRecipeId: 'gibt-es-nicht' };
  const unknownIssues = validateRecipe(unknown, { recipesById });
  assert.ok(unknownIssues.some((issue) => issue.message.includes('unbekanntes Basisrezept')));

  const self = makeParentRecipe();
  self.ingredients[1] = { ...self.ingredients[1], subRecipeId: self.id };
  const selfIssues = validateRecipe(self, { recipesById: new Map([[self.id, self], [sub.id, sub]]) });
  assert.ok(selfIssues.some((issue) => issue.message.includes('auf sich selbst')));

  const cyclicA: Recipe = {
    ...sub,
    id: 'zyklus-a',
    ingredients: [{ id: 'b', subRecipeId: 'zyklus-b', name: 'B', mandatory: true }],
  };
  const cyclicB: Recipe = {
    ...sub,
    id: 'zyklus-b',
    ingredients: [{ id: 'a', subRecipeId: 'zyklus-a', name: 'A', mandatory: true }],
  };
  const cycleIssues = validateRecipe(cyclicA, {
    recipesById: new Map([
      [cyclicA.id, cyclicA],
      [cyclicB.id, cyclicB],
    ]),
  });
  assert.ok(cycleIssues.some((issue) => issue.message.includes('Basisrezept-Zyklus')));
});
