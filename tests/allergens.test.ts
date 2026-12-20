import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  recipeAllergenIds,
  orderAllergenIds,
  visibleAllergenIds,
} from '../src/lib/allergens.ts';
import type { AllergenItem, IngredientCatalogItem, Recipe } from '../src/lib/types.ts';

const recipeDir = join(process.cwd(), 'public', 'data', 'recipes');

function loadAllergens(): AllergenItem[] {
  return JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'editor', 'allergens.json'), 'utf8'),
  ) as AllergenItem[];
}

function loadCatalog(): IngredientCatalogItem[] {
  return JSON.parse(
    readFileSync(join(process.cwd(), 'public', 'data', 'editor', 'ingredients.json'), 'utf8'),
  ) as IngredientCatalogItem[];
}

function loadRecipes(): Recipe[] {
  const index = JSON.parse(readFileSync(join(recipeDir, 'index.json'), 'utf8')) as { recipes: string[] };
  return index.recipes.map((file) => JSON.parse(readFileSync(join(recipeDir, file), 'utf8')) as Recipe);
}

test('seed allergen database contains the fourteen EU allergens with text fields', () => {
  const allergens = loadAllergens();
  assert.equal(allergens.length, 14);
  assert.equal(new Set(allergens.map((item) => item.id)).size, 14);
  for (const allergen of allergens) {
    assert.ok(allergen.name.trim().length > 0, `${allergen.id} needs a name`);
    assert.ok((allergen.description ?? '').trim().length > 0, `${allergen.id} needs a description`);
    assert.ok((allergen.note ?? '').trim().length > 0, `${allergen.id} needs a note`);
  }
  assert.deepEqual(
    allergens.map((item) => item.id),
    [
      'gluten',
      'crustaceans',
      'eggs',
      'fish',
      'peanuts',
      'soybeans',
      'milk',
      'nuts',
      'celery',
      'mustard',
      'sesame',
      'sulphites',
      'lupins',
      'molluscs',
    ],
  );
});

test('catalog and recipe ingredients reference valid allergen tags', () => {
  const allergenIds = new Set(loadAllergens().map((item) => item.id));
  const catalog = loadCatalog();
  const byId = new Map(catalog.map((item) => [item.id, item]));
  const assertValid = (ids: string[] | undefined, label: string) => {
    for (const id of ids ?? []) {
      assert.ok(allergenIds.has(id), `${label} references unknown allergen ${id}`);
    }
  };
  for (const item of catalog) assertValid(item.allergenIds, `catalog/${item.id}`);

  assert.deepEqual(byId.get('weizenmehl')?.allergenIds, ['gluten']);
  assert.deepEqual(byId.get('milch')?.allergenIds, ['milk']);
  assert.deepEqual(byId.get('eier')?.allergenIds, ['eggs']);
  assert.deepEqual(byId.get('erdnuesse')?.allergenIds, ['peanuts']);
  assert.deepEqual(byId.get('senf')?.allergenIds, ['mustard']);
  assert.deepEqual(byId.get('sesam')?.allergenIds, ['sesame']);
  assert.deepEqual(byId.get('walnuss')?.allergenIds, ['nuts']);
  assert.deepEqual(byId.get('sojasauce')?.allergenIds, ['soybeans', 'gluten']);
  assert.deepEqual(byId.get('sellerie-knolle')?.allergenIds, ['celery']);
  assert.deepEqual(byId.get('fisch')?.allergenIds, ['fish']);

  let count = 0;
  for (const recipe of loadRecipes()) {
    for (const ingredient of recipe.ingredients) {
      assertValid(ingredient.allergenIds, `${recipe.id}/${ingredient.id}`);
      count += 1;
    }
    for (const slot of recipe.compiler?.slots ?? []) {
      for (const option of slot.options) {
        for (const ingredient of option.ingredients ?? []) {
          assertValid(ingredient.allergenIds, `${recipe.id}/${option.id}/${ingredient.id}`);
        }
      }
    }
  }
  assert.ok(count > 0);
});

test('recipes derive a combined allergen list from tagged ingredients', () => {
  const recipes = loadRecipes();
  const omelett = recipes.find((recipe) => recipe.id === 'de-omelett');
  assert.ok(omelett);
  assert.deepEqual(recipeAllergenIds(omelett), ['eggs', 'milk']);

  const vongole = recipes.find((recipe) => recipe.id === 'it-spaghetti-vongole');
  assert.ok(vongole);
  const vongoleIds = recipeAllergenIds(vongole);
  assert.ok(vongoleIds.includes('gluten'));
  assert.ok(vongoleIds.includes('molluscs'));
  assert.ok(vongoleIds.includes('sulphites'));

  assert.deepEqual(orderAllergenIds(['milk', 'gluten', 'eggs']), ['gluten', 'eggs', 'milk']);
  assert.deepEqual(visibleAllergenIds(['gluten', 'eggs', 'milk'], ['milk']), ['gluten', 'eggs']);
});
