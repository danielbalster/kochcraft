import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  DIET_FLAG_ORDER,
  combineDietFlags,
  effectiveDietaryFlags,
  filterCompilerSelectionByDiet,
  ingredientMatchesDiet,
  recipeDietFlags,
  recipeMatchesDiet,
} from '../src/lib/dietary.ts';
import type { Ingredient, Recipe } from '../src/lib/types.ts';

const recipeDir = join(process.cwd(), 'public', 'data', 'recipes');

function loadRecipes(): Recipe[] {
  const index = JSON.parse(readFileSync(join(recipeDir, 'index.json'), 'utf8')) as { recipes: string[] };
  return index.recipes.map((file) => JSON.parse(readFileSync(join(recipeDir, file), 'utf8')) as Recipe);
}

function loadCatalogIngredients(): Ingredient[] {
  return JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'editor', 'ingredients.json'), 'utf8'),
  ) as Ingredient[];
}

function assertFlags(item: Record<string, unknown>, label: string) {
  for (const flag of DIET_FLAG_ORDER) {
    assert.equal(typeof item[flag], 'boolean', `${label} should have a boolean ${flag} flag`);
  }
  if (item.vegan === true) {
    assert.equal(item.vegetarian, true, `${label}: vegan implies vegetarian`);
  }
}

test('every catalog ingredient and recipe ingredient carries all dietary flags', () => {
  const catalog = loadCatalogIngredients();
  assert.ok(catalog.length > 0);
  for (const item of catalog) {
    assertFlags(item as unknown as Record<string, unknown>, `catalog/${item.id}`);
  }
  let total = 0;
  for (const recipe of loadRecipes()) {
    for (const ingredient of recipe.ingredients) {
      assertFlags(ingredient as unknown as Record<string, unknown>, `${recipe.id}/${ingredient.id}`);
      total += 1;
    }
    for (const slot of recipe.compiler?.slots ?? []) {
      for (const option of slot.options) {
        for (const ingredient of option.ingredients ?? []) {
          assertFlags(ingredient as unknown as Record<string, unknown>, `${recipe.id}/${option.id}/${ingredient.id}`);
          total += 1;
        }
      }
    }
  }
  assert.ok(total > 0);
});

test('disabled dietary filters suppress active criteria', () => {
  assert.deepEqual(effectiveDietaryFlags(true, ['vegan', 'halal']), ['vegan', 'halal']);
  assert.deepEqual(effectiveDietaryFlags(false, ['vegan', 'halal']), []);
});

test('recipe dietary flags require every ingredient to confirm the flag', () => {
  const confirmed = { vegan: true, vegetarian: true, halal: true, kosher: true };
  const dairy = { vegan: false, vegetarian: true, halal: true, kosher: true };
  const unknown = {};
  const recipe = {
    ingredients: [
      { id: 'a', name: 'A', mandatory: true, ...confirmed },
      { id: 'b', name: 'B', mandatory: true, ...dairy },
    ],
  } satisfies Pick<Recipe, 'ingredients'>;
  assert.deepEqual(recipeDietFlags(recipe), { vegan: false, vegetarian: true, halal: true, kosher: true });
  assert.equal(recipeMatchesDiet(recipe, ['vegan']), false);
  assert.equal(recipeMatchesDiet(recipe, ['vegetarian', 'halal']), true);
  assert.equal(recipeMatchesDiet(recipe, []), true);

  const unverified = { ingredients: [{ id: 'u', name: 'U', mandatory: true, ...unknown }] };
  assert.equal(recipeMatchesDiet(unverified, ['vegetarian']), false);
  assert.deepEqual(combineDietFlags([confirmed, unknown]), { vegan: false, vegetarian: false, halal: false, kosher: false });
  assert.equal(ingredientMatchesDiet(unknown as Ingredient, ['vegan']), false);
});

test('compiler options incompatible with active dietary filters are removed from selections', () => {
  const recipe = {
    id: 'demo',
    title: 'Demo',
    description: '',
    images: [],
    servings: 2,
    seasons: ['all'],
    tags: [],
    totalMinutes: 10,
    leadTimeMinutes: 0,
    bufferMinutes: 0,
    ingredients: [],
    equipment: [],
    phases: [],
    preparation: [],
    steps: [],
    compiler: {
      slots: [
        {
          id: 'protein',
          name: 'Protein',
          selection: 'single',
          required: true,
          defaultOptionIds: ['tofu'],
          options: [
            { id: 'tofu', name: 'Tofu', ingredients: [{ id: 't', name: 'Tofu', mandatory: true, vegan: true, vegetarian: true, halal: true, kosher: true }] },
            { id: 'beef', name: 'Rind', ingredients: [{ id: 'b', name: 'Rind', mandatory: true, vegan: false, vegetarian: false, halal: false, kosher: false }] },
          ],
        },
      ],
    },
  } satisfies Recipe;

  assert.deepEqual(filterCompilerSelectionByDiet(recipe, { protein: ['beef'] }, ['vegetarian']), { protein: ['tofu'] });
  assert.deepEqual(filterCompilerSelectionByDiet(recipe, { protein: ['beef'] }, []), { protein: ['beef'] });
});

test('equipment catalog provides hygiene notes and general kitchen hygiene rules', () => {
  const catalog = JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'equipment.json'), 'utf8'),
  ) as { equipment: { id: string; hygiene?: string }[]; hygieneRules?: string[] };
  assert.ok(catalog.equipment.length > 0);
  for (const item of catalog.equipment) {
    assert.ok(typeof item.hygiene === 'string' && item.hygiene.length > 20, `${item.id} should have a hygiene note`);
  }
  assert.ok(Array.isArray(catalog.hygieneRules) && catalog.hygieneRules.length >= 5);
});
