export type QuizQuestionKind =
  | 'recipe-image'
  | 'ingredient-image'
  | 'equipment-image'
  | 'ingredient-in'
  | 'ingredient-out'
  | 'equipment-required';

export interface QuizRecipe {
  id: string;
  title: string;
  images: string[];
  ingredients: { name: string }[];
  equipment: { id: string }[];
}

export interface QuizIngredient {
  id: string;
  name: string;
  image?: string;
}

export interface QuizEquipment {
  id: string;
  name: string;
  image?: string;
}

export interface QuizSource {
  recipes: QuizRecipe[];
  ingredients: QuizIngredient[];
  equipment: QuizEquipment[];
}

export interface QuizQuestion {
  id: string;
  kind: QuizQuestionKind;
  prompt: string;
  image?: string;
  focus?: { title: string; image?: string };
  options: string[];
  correctIndex: number;
  correctAnswer: string;
  explanation: string;
}

export const DEFAULT_QUIZ_LENGTH = 10;

const QUIZ_KINDS: QuizQuestionKind[] = [
  'recipe-image',
  'ingredient-image',
  'equipment-image',
  'ingredient-in',
  'ingredient-out',
  'equipment-required',
];

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function uniqueNames(names: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const name of names) {
    const trimmed = name.trim();
    const key = normalize(trimmed);
    if (!trimmed || seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

export function shuffleWithRng<T>(list: T[], rng: () => number): T[] {
  const result = [...list];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

function pickRandom<T>(list: T[], rng: () => number): T {
  return list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
}

function buildOptions(
  correct: string,
  distractorPool: string[],
  rng: () => number,
): { options: string[]; correctIndex: number } | null {
  const correctKey = normalize(correct);
  const distractors = uniqueNames(distractorPool).filter((name) => normalize(name) !== correctKey);
  if (distractors.length < 3) return null;
  const picked = shuffleWithRng(distractors, rng).slice(0, 3);
  const options = shuffleWithRng([correct, ...picked], rng);
  return { options, correctIndex: options.indexOf(correct) };
}

interface QuizContext {
  recipes: QuizRecipe[];
  ingredients: QuizIngredient[];
  equipment: QuizEquipment[];
  recipeTitles: string[];
  recipeImagePool: QuizRecipe[];
  ingredientsWithImage: QuizIngredient[];
  equipmentWithImage: QuizEquipment[];
  ingredientNames: string[];
  equipmentNames: string[];
  equipmentNameById: Map<string, string>;
}

function buildContext(source: QuizSource): QuizContext {
  const recipes = source.recipes.filter((recipe) => recipe.id && recipe.title.trim());
  const ingredients = source.ingredients.filter((item) => item.id && item.name.trim());
  const equipment = source.equipment.filter((item) => item.id && item.name.trim());
  return {
    recipes,
    ingredients,
    equipment,
    recipeTitles: uniqueNames(recipes.map((recipe) => recipe.title)),
    recipeImagePool: recipes.filter((recipe) => recipe.images.some((image) => image.trim())),
    ingredientsWithImage: ingredients.filter((item) => (item.image ?? '').trim()),
    equipmentWithImage: equipment.filter((item) => (item.image ?? '').trim()),
    ingredientNames: uniqueNames(ingredients.map((item) => item.name)),
    equipmentNames: uniqueNames(equipment.map((item) => item.name)),
    equipmentNameById: new Map(equipment.map((item) => [item.id, item.name])),
  };
}

function recipeIngredientNames(recipe: QuizRecipe): string[] {
  return uniqueNames(recipe.ingredients.map((ingredient) => ingredient.name));
}

function recipeEquipmentNames(recipe: QuizRecipe, context: QuizContext): string[] {
  return uniqueNames(
    recipe.equipment
      .map((entry) => context.equipmentNameById.get(entry.id))
      .filter((name): name is string => Boolean(name)),
  );
}

function recipeFocus(recipe: QuizRecipe): { title: string; image?: string } {
  return { title: recipe.title, image: recipe.images.find((image) => image.trim()) };
}

function pickUnused<T>(pool: T[], used: Set<string>, keyOf: (item: T) => string, rng: () => number): T | null {
  if (pool.length === 0) return null;
  const fresh = pool.filter((item) => !used.has(keyOf(item)));
  const chosen = pickRandom(fresh.length > 0 ? fresh : pool, rng);
  used.add(keyOf(chosen));
  return chosen;
}

function buildQuestion(
  kind: QuizQuestionKind,
  context: QuizContext,
  rng: () => number,
  used: Set<string>,
): Omit<QuizQuestion, 'id'> | null {
  switch (kind) {
    case 'recipe-image': {
      const recipe = pickUnused(context.recipeImagePool, used, (item) => item.id, rng);
      if (!recipe) return null;
      const image = recipe.images.find((entry) => entry.trim());
      if (!image) return null;
      const built = buildOptions(recipe.title, context.recipeTitles, rng);
      if (!built) return null;
      return {
        kind,
        prompt: 'Welches Gericht ist auf dem Bild zu sehen?',
        image,
        ...built,
        correctAnswer: recipe.title,
        explanation: `Das Bild zeigt ${recipe.title}.`,
      };
    }
    case 'ingredient-image': {
      const ingredient = pickUnused(context.ingredientsWithImage, used, (item) => item.id, rng);
      if (!ingredient || !ingredient.image) return null;
      const built = buildOptions(ingredient.name, context.ingredientNames, rng);
      if (!built) return null;
      return {
        kind,
        prompt: 'Welche Zutat ist auf dem Bild zu sehen?',
        image: ingredient.image,
        ...built,
        correctAnswer: ingredient.name,
        explanation: `Abgebildet ist ${ingredient.name}.`,
      };
    }
    case 'equipment-image': {
      const equipment = pickUnused(context.equipmentWithImage, used, (item) => item.id, rng);
      if (!equipment || !equipment.image) return null;
      const built = buildOptions(equipment.name, context.equipmentNames, rng);
      if (!built) return null;
      return {
        kind,
        prompt: 'Welches Küchengerät ist auf dem Bild zu sehen?',
        image: equipment.image,
        ...built,
        correctAnswer: equipment.name,
        explanation: `Abgebildet ist ${equipment.name}.`,
      };
    }
    case 'ingredient-in': {
      const candidates = context.recipes.filter(
        (recipe) => recipeIngredientNames(recipe).length >= 1 && recipe.images.some((image) => image.trim()),
      );
      const recipe = pickUnused(candidates, used, (item) => item.id, rng);
      if (!recipe) return null;
      const inRecipe = recipeIngredientNames(recipe);
      const inRecipeKeys = new Set(inRecipe.map(normalize));
      const outside = context.ingredientNames.filter((name) => !inRecipeKeys.has(normalize(name)));
      if (outside.length < 3) return null;
      const correct = pickRandom(inRecipe, rng);
      const built = buildOptions(correct, outside, rng);
      if (!built) return null;
      return {
        kind,
        prompt: 'Welche Zutat gehört in dieses Rezept?',
        focus: recipeFocus(recipe),
        ...built,
        correctAnswer: correct,
        explanation: `${correct} ist Teil von ${recipe.title}.`,
      };
    }
    case 'ingredient-out': {
      const candidates = context.recipes.filter(
        (recipe) => recipeIngredientNames(recipe).length >= 3 && recipe.images.some((image) => image.trim()),
      );
      const recipe = pickUnused(candidates, used, (item) => item.id, rng);
      if (!recipe) return null;
      const inRecipe = recipeIngredientNames(recipe);
      const inRecipeKeys = new Set(inRecipe.map(normalize));
      const outside = context.ingredientNames.filter((name) => !inRecipeKeys.has(normalize(name)));
      if (outside.length === 0) return null;
      const correct = pickRandom(outside, rng);
      const built = buildOptions(correct, inRecipe, rng);
      if (!built) return null;
      return {
        kind,
        prompt: 'Welche Zutat gehört NICHT in dieses Rezept?',
        focus: recipeFocus(recipe),
        ...built,
        correctAnswer: correct,
        explanation: `${correct} steht nicht im Rezept für ${recipe.title}.`,
      };
    }
    case 'equipment-required': {
      const candidates = context.recipes.filter(
        (recipe) =>
          recipeEquipmentNames(recipe, context).length >= 1 && recipe.images.some((image) => image.trim()),
      );
      const recipe = pickUnused(candidates, used, (item) => item.id, rng);
      if (!recipe) return null;
      const required = recipeEquipmentNames(recipe, context);
      const requiredKeys = new Set(required.map(normalize));
      const unusedEquipment = context.equipmentNames.filter((name) => !requiredKeys.has(normalize(name)));
      if (unusedEquipment.length < 3) return null;
      const correct = pickRandom(required, rng);
      const built = buildOptions(correct, unusedEquipment, rng);
      if (!built) return null;
      return {
        kind,
        prompt: 'Welches Gerät wird für dieses Rezept benötigt?',
        focus: recipeFocus(recipe),
        ...built,
        correctAnswer: correct,
        explanation: `Für ${recipe.title} brauchst du ${correct}.`,
      };
    }
    default:
      return null;
  }
}

export function buildQuizRound(
  source: QuizSource,
  count = DEFAULT_QUIZ_LENGTH,
  rng: () => number = Math.random,
): QuizQuestion[] {
  const context = buildContext(source);
  const questions: QuizQuestion[] = [];
  const usedByKind = new Map<QuizQuestionKind, Set<string>>();
  const availableKinds: QuizQuestionKind[] = [];

  for (const kind of QUIZ_KINDS) {
    const used = new Set<string>();
    usedByKind.set(kind, used);
    if (buildQuestion(kind, context, rng, new Set()) !== null) {
      availableKinds.push(kind);
    }
  }
  if (availableKinds.length === 0) return [];

  const deck: QuizQuestionKind[] = [];
  while (deck.length < count) {
    deck.push(...shuffleWithRng(availableKinds, rng));
  }

  for (const kind of deck.slice(0, count)) {
    const used = usedByKind.get(kind) ?? new Set<string>();
    const question = buildQuestion(kind, context, rng, used);
    if (!question) continue;
    questions.push({ ...question, id: `${kind}-${questions.length}` });
  }
  return questions;
}
