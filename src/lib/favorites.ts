import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { getSetting, setSetting } from './db';

const SETTING_KEY = 'favorites';
const CACHE_KEY = 'kochcraft-favorites';

function normalizeFavorites(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const ids = value.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0);
  return Array.from(new Set(ids));
}

function readCache(): string[] {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? normalizeFavorites(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

function writeCache(ids: string[]): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(ids));
  } catch {
    /* settings remain persisted in IndexedDB */
  }
}

let current: string[] = readCache();
let loadStarted = false;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): string[] {
  return current;
}

function sameFavorites(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

function updateFavorites(next: string[]): void {
  const normalized = normalizeFavorites(next);
  if (sameFavorites(normalized, current)) return;
  current = normalized;
  writeCache(current);
  emit();
  void setSetting(SETTING_KEY, current);
}

function ensureLoaded(): void {
  if (loadStarted) return;
  loadStarted = true;
  void getSetting<unknown>(SETTING_KEY, []).then((saved) => {
    const next = normalizeFavorites(saved);
    if (sameFavorites(next, current)) return;
    current = next;
    writeCache(current);
    emit();
  });
}

function toggleFavorite(recipeId: string): void {
  updateFavorites(
    current.includes(recipeId) ? current.filter((id) => id !== recipeId) : [...current, recipeId],
  );
}

export function useFavorites() {
  const favorites = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    ensureLoaded();
  }, []);

  const isFavorite = useCallback((recipeId: string) => favorites.includes(recipeId), [favorites]);

  return { favorites, isFavorite, toggleFavorite };
}
