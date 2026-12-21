import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  clampHistoryRating,
  createMenuHistoryEntry,
  createRecipeHistoryEntry,
  formatHistoryDate,
  historyItemRating,
  latestRecipeRatings,
  withHistoryItemRating,
} from '../src/lib/cookingHistory.ts';
import {
  getCookingHistoryEntry,
  listCookingHistory,
  putCookingHistoryEntry,
} from '../src/lib/db.ts';

test('history ratings are clamped to zero through five stars', () => {
  assert.equal(clampHistoryRating(-2), 0);
  assert.equal(clampHistoryRating(0), 0);
  assert.equal(clampHistoryRating(3.4), 3);
  assert.equal(clampHistoryRating(5), 5);
  assert.equal(clampHistoryRating(9), 5);
  assert.equal(clampHistoryRating(Number.NaN), 0);
});

test('recipe history entries contain one rateable recipe item', () => {
  const entry = createRecipeHistoryEntry({
    id: 'hist-recipe',
    recipeId: 'schnitzel',
    title: 'Wiener Schnitzel',
    completedAt: 100,
  });
  assert.equal(entry.kind, 'recipe');
  assert.equal(entry.recipeId, 'schnitzel');
  assert.equal(entry.title, 'Wiener Schnitzel');
  assert.equal(entry.completedAt, 100);
  assert.deepEqual(entry.items, [
    { id: 'schnitzel', recipeId: 'schnitzel', title: 'Wiener Schnitzel', rating: 0 },
  ]);
});

test('menu history entries keep each menu dish rateable by entry id', () => {
  const entry = createMenuHistoryEntry({
    id: 'hist-menu',
    menuId: 'menu-1',
    title: 'Sonntagsmenü',
    completedAt: 200,
    recipes: [
      { id: 'entry-a', recipeId: 'salat', title: 'Salat', courseTitle: 'Vorspeise' },
      { id: 'entry-b', recipeId: 'braten', title: 'Braten', courseTitle: 'Hauptgang' },
    ],
  });
  assert.equal(entry.kind, 'menu');
  assert.equal(entry.menuId, 'menu-1');
  assert.equal(entry.items.length, 2);
  assert.equal(entry.items[1].id, 'entry-b');
  assert.equal(entry.items[1].courseTitle, 'Hauptgang');
});

test('history ratings update one item and clamp the value', () => {
  const entry = createMenuHistoryEntry({
    id: 'hist-rate',
    menuId: 'menu-1',
    title: 'Menü',
    recipes: [
      { id: 'a', recipeId: 'r1', title: 'Gericht A' },
      { id: 'b', recipeId: 'r2', title: 'Gericht B' },
    ],
  });
  const rated = withHistoryItemRating(entry, 'b', 7);
  assert.equal(historyItemRating(entry, 'b'), 0);
  assert.equal(historyItemRating(rated, 'b'), 5);
  assert.equal(historyItemRating(rated, 'a'), 0);
  assert.equal(withHistoryItemRating(rated, 'b', 4).items[1].rating, 4);
});

test('history persists entries and lists newest first', async () => {
  const older = createRecipeHistoryEntry({
    id: 'hist-old',
    recipeId: 'alt',
    title: 'Alt',
    completedAt: 1000,
  });
  const newer = createMenuHistoryEntry({
    id: 'hist-new',
    menuId: 'm1',
    title: 'Neu',
    completedAt: 2000,
    recipes: [{ id: 'e1', recipeId: 'r1', title: 'Gericht' }],
  });
  await putCookingHistoryEntry(older);
  await putCookingHistoryEntry(newer);
  const listed = await listCookingHistory();
  const filtered = listed.filter((entry) => entry.id === 'hist-old' || entry.id === 'hist-new');
  assert.deepEqual(
    filtered.map((entry) => entry.id),
    ['hist-new', 'hist-old'],
  );
  const stored = await getCookingHistoryEntry('hist-new');
  assert.equal(stored?.title, 'Neu');
  assert.equal(formatHistoryDate(2000).length > 0, true);
});

test('latest recipe ratings pick the newest positive rating per recipe across entries', () => {
  const older = createRecipeHistoryEntry({
    id: 'hist-r1',
    recipeId: 'r1',
    title: 'Alt',
    completedAt: 100,
  });
  const newer = createMenuHistoryEntry({
    id: 'hist-r2',
    menuId: 'm1',
    title: 'Menü',
    completedAt: 200,
    recipes: [
      { id: 'e1', recipeId: 'r1', title: 'Alt' },
      { id: 'e2', recipeId: 'r2', title: 'Neu' },
    ],
  });
  const ratedOlder = withHistoryItemRating(older, 'r1', 3);
  const ratedNewer = withHistoryItemRating(withHistoryItemRating(newer, 'e1', 5), 'e2', 4);
  const unrated = createRecipeHistoryEntry({
    id: 'hist-r3',
    recipeId: 'r3',
    title: 'Ohne',
    completedAt: 300,
  });
  const ratings = latestRecipeRatings([ratedOlder, ratedNewer, unrated]);
  assert.equal(ratings.get('r1'), 5);
  assert.equal(ratings.get('r2'), 4);
  assert.equal(ratings.has('r3'), false);
});
