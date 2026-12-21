import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import {
  getCookingHistoryEntry,
  listCookingHistory,
  putCookingHistoryEntry,
} from './db.ts';
import type { CookingHistoryEntry, CookingHistoryItem } from './types';

export const HISTORY_RATING_MAX = 5;

export function clampHistoryRating(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(HISTORY_RATING_MAX, Math.round(value)));
}

export function newCookingHistoryId(): string {
  return `hist-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function sortHistoryEntries(entries: CookingHistoryEntry[]): CookingHistoryEntry[] {
  return [...entries].sort((a, b) => b.completedAt - a.completedAt || a.id.localeCompare(b.id));
}

export function createRecipeHistoryEntry(input: {
  id?: string;
  recipeId: string;
  title: string;
  completedAt?: number;
}): CookingHistoryEntry {
  return {
    id: input.id ?? newCookingHistoryId(),
    kind: 'recipe',
    title: input.title,
    completedAt: input.completedAt ?? Date.now(),
    recipeId: input.recipeId,
    items: [
      {
        id: input.recipeId,
        recipeId: input.recipeId,
        title: input.title,
        rating: 0,
      },
    ],
  };
}

export function createMenuHistoryEntry(input: {
  id?: string;
  menuId: string;
  title: string;
  completedAt?: number;
  recipes: { id: string; recipeId: string; title: string; courseTitle?: string }[];
}): CookingHistoryEntry {
  return {
    id: input.id ?? newCookingHistoryId(),
    kind: 'menu',
    title: input.title,
    completedAt: input.completedAt ?? Date.now(),
    menuId: input.menuId,
    items: input.recipes.map((recipe) => ({
      id: recipe.id,
      recipeId: recipe.recipeId,
      title: recipe.title,
      courseTitle: recipe.courseTitle,
      rating: 0,
    })),
  };
}

export function withHistoryItemRating(
  entry: CookingHistoryEntry,
  itemId: string,
  rating: number,
): CookingHistoryEntry {
  const normalized = clampHistoryRating(rating);
  return {
    ...entry,
    items: entry.items.map((item) =>
      item.id === itemId ? { ...item, rating: normalized } : item,
    ),
  };
}

export function historyItemRating(
  entry: CookingHistoryEntry | undefined,
  itemId: string,
): number {
  return entry?.items.find((item) => item.id === itemId)?.rating ?? 0;
}

export function latestRecipeRatings(entries: CookingHistoryEntry[]): Map<string, number> {
  const ratings = new Map<string, number>();
  for (const entry of sortHistoryEntries(entries)) {
    for (const item of entry.items) {
      const rating = clampHistoryRating(item.rating);
      if (rating > 0 && !ratings.has(item.recipeId)) {
        ratings.set(item.recipeId, rating);
      }
    }
  }
  return ratings;
}

export function formatHistoryDate(timestamp: number): string {
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

let current: CookingHistoryEntry[] = [];
let loadStarted = false;
let loaded = false;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): CookingHistoryEntry[] {
  return current;
}

function getLoadedSnapshot(): boolean {
  return loaded;
}

function normalizeEntry(entry: CookingHistoryEntry): CookingHistoryEntry {
  return {
    ...entry,
    items: entry.items.map((item) => ({
      ...item,
      rating: clampHistoryRating(item.rating ?? 0),
    })),
  };
}

function ensureLoaded(): void {
  if (loadStarted) return;
  loadStarted = true;
  void listCookingHistory()
    .then((stored) => {
      const byId = new Map(stored.map((entry) => [entry.id, normalizeEntry(entry)]));
      for (const entry of current) byId.set(entry.id, entry);
      current = sortHistoryEntries(Array.from(byId.values()));
      loaded = true;
      emit();
    })
    .catch(() => {
      loaded = true;
      emit();
    });
}

function commitHistoryEntry(entry: CookingHistoryEntry): void {
  const normalized = normalizeEntry(entry);
  current = sortHistoryEntries([...current.filter((item) => item.id !== normalized.id), normalized]);
  emit();
  void putCookingHistoryEntry(normalized);
}

function applyRating(entryId: string, itemId: string, rating: number): void {
  const existing = current.find((entry) => entry.id === entryId);
  if (existing) {
    const next = withHistoryItemRating(existing, itemId, rating);
    if (next.items.every((item, index) => item.rating === existing.items[index]?.rating)) return;
    current = sortHistoryEntries(current.map((entry) => (entry.id === entryId ? next : entry)));
    emit();
    void putCookingHistoryEntry(next);
    return;
  }
  void getCookingHistoryEntry(entryId).then((stored) => {
    if (!stored) return;
    const next = withHistoryItemRating(normalizeEntry(stored), itemId, rating);
    current = sortHistoryEntries([...current.filter((entry) => entry.id !== next.id), next]);
    emit();
    void putCookingHistoryEntry(next);
  });
}

export function useCookingHistory() {
  const entries = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const isLoaded = useSyncExternalStore(subscribe, getLoadedSnapshot, getLoadedSnapshot);

  useEffect(() => {
    ensureLoaded();
  }, []);

  const recordEntry = useCallback((entry: CookingHistoryEntry) => {
    commitHistoryEntry(entry);
  }, []);

  const setRating = useCallback((entryId: string, itemId: string, rating: number) => {
    applyRating(entryId, itemId, rating);
  }, []);

  return { entries, loaded: isLoaded, recordEntry, setRating };
}

export function historyItemsWithRating(entry: CookingHistoryEntry): CookingHistoryItem[] {
  return entry.items;
}

export function useRecipeRatings(): Map<string, number> {
  const entries = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  useEffect(() => {
    ensureLoaded();
  }, []);
  return useMemo(() => latestRecipeRatings(entries), [entries]);
}
