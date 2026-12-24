import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildQuizRound, type QuizSource } from '../src/lib/quiz.ts';

function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSource(): QuizSource {
  const ingredientNames = [
    'Mehl',
    'Tomate',
    'Käse',
    'Zwiebel',
    'Knoblauch',
    'Basilikum',
    'Olivenöl',
    'Kartoffel',
    'Karotte',
    'Sahne',
  ];
  const ingredients = ingredientNames.map((name, index) => ({
    id: `ingredient-${index}`,
    name,
    image: `media/ingredients/${index}.webp`,
  }));
  const equipmentNames = [
    'Messer',
    'Schneidebrett',
    'Pfanne',
    'Topf',
    'Backofen',
    'Backblech',
    'Schüssel',
    'Sieb',
  ];
  const equipment = equipmentNames.map((name, index) => ({
    id: `equipment-${index}`,
    name,
    image: `media/equipment/${index}.webp`,
  }));
  const recipes = [
    { title: 'Pizza', ingredients: ['Mehl', 'Tomate', 'Käse', 'Basilikum'], equipment: ['equipment-4', 'equipment-5'] },
    { title: 'Suppe', ingredients: ['Kartoffel', 'Karotte', 'Zwiebel', 'Sahne'], equipment: ['equipment-3', 'equipment-0'] },
    { title: 'Salat', ingredients: ['Tomate', 'Olivenöl', 'Basilikum', 'Knoblauch'], equipment: ['equipment-6', 'equipment-7'] },
    { title: 'Pfannkuchen', ingredients: ['Mehl', 'Käse', 'Sahne', 'Zwiebel'], equipment: ['equipment-2', 'equipment-6'] },
    { title: 'Ofengemüse', ingredients: ['Karotte', 'Kartoffel', 'Olivenöl', 'Knoblauch'], equipment: ['equipment-4', 'equipment-5'] },
    { title: 'Auflauf', ingredients: ['Käse', 'Sahne', 'Mehl', 'Tomate'], equipment: ['equipment-4', 'equipment-2'] },
  ].map((recipe, index) => ({
    id: `recipe-${index}`,
    title: recipe.title,
    images: [`media/recipes/${index}.webp`],
    ingredients: recipe.ingredients.map((name, ingredientIndex) => ({
      name,
      id: `r${index}-i${ingredientIndex}`,
    })),
    equipment: recipe.equipment.map((id) => ({ id, mandatory: true })),
  }));
  return { recipes, ingredients, equipment };
}

test('quiz round has ten questions with four unique options and a valid answer', () => {
  const source = makeSource();
  const round = buildQuizRound(source, 10, seededRng(42));
  assert.equal(round.length, 10);
  assert.equal(new Set(round.map((question) => question.id)).size, 10);
  for (const question of round) {
    assert.equal(question.options.length, 4, `${question.id} needs four options`);
    assert.equal(new Set(question.options.map((option) => option.toLowerCase())).size, 4);
    assert.ok(question.correctIndex >= 0 && question.correctIndex < 4);
    assert.equal(question.options[question.correctIndex], question.correctAnswer);
    assert.ok(question.prompt.length > 0);
    assert.ok(question.explanation.length > 0);
  }
});

test('quiz round mixes all question kinds and respects recipe facts', () => {
  const source = makeSource();
  const round = buildQuizRound(source, 24, seededRng(7));
  const kinds = new Set(round.map((question) => question.kind));
  assert.deepEqual(
    [...kinds].sort(),
    ['equipment-image', 'equipment-required', 'ingredient-image', 'ingredient-in', 'ingredient-out', 'recipe-image'],
  );

  for (const question of round) {
    if (question.kind === 'ingredient-in' || question.kind === 'ingredient-out' || question.kind === 'equipment-required') {
      const recipe = source.recipes.find((entry) => entry.title === question.focus?.title);
      assert.ok(recipe, `${question.id} needs a recipe focus`);
      if (question.kind === 'ingredient-in') {
        assert.ok(recipe.ingredients.some((ingredient) => ingredient.name === question.correctAnswer));
      } else if (question.kind === 'ingredient-out') {
        assert.ok(!recipe.ingredients.some((ingredient) => ingredient.name === question.correctAnswer));
      } else {
        const names = recipe.equipment.map(
          (entry) => source.equipment.find((item) => item.id === entry.id)?.name,
        );
        assert.ok(names.includes(question.correctAnswer));
      }
    }
    if (question.kind === 'recipe-image') {
      assert.ok(source.recipes.some((recipe) => recipe.title === question.correctAnswer && recipe.images.includes(question.image ?? '')));
    }
    if (question.kind === 'ingredient-image') {
      assert.ok(source.ingredients.some((item) => item.name === question.correctAnswer && item.image === question.image));
    }
    if (question.kind === 'equipment-image') {
      assert.ok(source.equipment.some((item) => item.name === question.correctAnswer && item.image === question.image));
    }
  }
});

test('quiz round generation is deterministic with a seeded random source', () => {
  const source = makeSource();
  const first = buildQuizRound(source, 10, seededRng(99));
  const second = buildQuizRound(source, 10, seededRng(99));
  assert.deepEqual(first, second);
});

test('quiz round is empty without usable source data', () => {
  assert.deepEqual(buildQuizRound({ recipes: [], ingredients: [], equipment: [] }, 10, seededRng(1)), []);
});
