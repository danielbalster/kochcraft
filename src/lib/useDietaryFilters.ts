import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { getSetting, setSetting } from './db';
import { normalizeDietFlags } from './dietary';
import type { DietFlagKey } from './types';

const SETTING_KEY = 'dietaryFilters';
const CACHE_KEY = 'kochcraft-dietary-filters';

function readCache(): DietFlagKey[] {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    return normalizeDietFlags(JSON.parse(raw));
  } catch {
    return [];
  }
}

function writeCache(flags: DietFlagKey[]): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(flags));
  } catch {
    /* settings remain persisted in IndexedDB */
  }
}

let current: DietFlagKey[] = readCache();
let loadStarted = false;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): DietFlagKey[] {
  return current;
}

function setActiveFlags(next: DietFlagKey[]): void {
  const normalized = normalizeDietFlags(next);
  if (normalized.length === current.length && normalized.every((flag, index) => flag === current[index])) {
    return;
  }
  current = normalized;
  writeCache(current);
  void setSetting(SETTING_KEY, current);
  emit();
}

function ensureLoaded(): void {
  if (loadStarted) return;
  loadStarted = true;
  void getSetting<unknown>(SETTING_KEY, []).then((saved) => {
    const normalized = normalizeDietFlags(saved);
    if (normalized.length === current.length && normalized.every((flag, index) => flag === current[index])) {
      return;
    }
    current = normalized;
    writeCache(current);
    emit();
  });
}

export async function loadStoredDietaryFilters(): Promise<DietFlagKey[]> {
  const saved = await getSetting<unknown>(SETTING_KEY, []);
  const normalized = normalizeDietFlags(saved);
  setActiveFlags(normalized);
  loadStarted = true;
  return normalized;
}

export async function storeDietaryFilters(flags: DietFlagKey[]): Promise<DietFlagKey[]> {
  const normalized = normalizeDietFlags(flags);
  setActiveFlags(normalized);
  await setSetting(SETTING_KEY, normalized);
  loadStarted = true;
  return normalized;
}

export function useDietaryFilters() {
  const activeFlags = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    ensureLoaded();
  }, []);

  const toggleFlag = useCallback(
    (flag: DietFlagKey) => {
      setActiveFlags(
        activeFlags.includes(flag)
          ? activeFlags.filter((entry) => entry !== flag)
          : [...activeFlags, flag],
      );
    },
    [activeFlags],
  );

  const clearFlags = useCallback(() => {
    setActiveFlags([]);
  }, []);

  const setFlags = useCallback((flags: DietFlagKey[]) => {
    setActiveFlags(flags);
  }, []);

  return {
    activeFlags,
    hasActiveFilters: activeFlags.length > 0,
    toggleFlag,
    clearFlags,
    setFlags,
  };
}
