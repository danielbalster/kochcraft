import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { getSetting, setSetting } from './db';

const ENABLED_SETTING = 'allergensEnabled';
const EXCLUDED_SETTING = 'allergenExclusions';
const ENABLED_CACHE = 'kochcraft-allergens-enabled';
const EXCLUDED_CACHE = 'kochcraft-allergen-exclusions';

interface AllergenSettingsState {
  enabled: boolean;
  excludedIds: string[];
}

function readEnabledCache(): boolean {
  try {
    return localStorage.getItem(ENABLED_CACHE) === '1';
  } catch {
    return false;
  }
}

function readExcludedCache(): string[] {
  try {
    const raw = localStorage.getItem(EXCLUDED_CACHE);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === 'string') : [];
  } catch {
    return [];
  }
}

function writeCache(state: AllergenSettingsState): void {
  try {
    localStorage.setItem(ENABLED_CACHE, state.enabled ? '1' : '0');
    localStorage.setItem(EXCLUDED_CACHE, JSON.stringify(state.excludedIds));
  } catch {
    /* settings remain persisted in IndexedDB */
  }
}

let current: AllergenSettingsState = {
  enabled: readEnabledCache(),
  excludedIds: readExcludedCache(),
};
let loadStarted = false;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): AllergenSettingsState {
  return current;
}

function sameState(a: AllergenSettingsState, b: AllergenSettingsState): boolean {
  return a.enabled === b.enabled && a.excludedIds.length === b.excludedIds.length &&
    a.excludedIds.every((id, index) => id === b.excludedIds[index]);
}

function updateState(next: AllergenSettingsState): void {
  if (sameState(next, current)) return;
  current = next;
  writeCache(current);
  emit();
}

function ensureLoaded(): void {
  if (loadStarted) return;
  loadStarted = true;
  void Promise.all([
    getSetting<unknown>(ENABLED_SETTING, false),
    getSetting<unknown>(EXCLUDED_SETTING, []),
  ]).then(([enabled, excluded]) => {
    const normalized: AllergenSettingsState = {
      enabled: enabled === true,
      excludedIds: Array.isArray(excluded)
        ? [...new Set(excluded.filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0))]
        : [],
    };
    if (sameState(normalized, current)) return;
    current = normalized;
    writeCache(current);
    emit();
  });
}

export function useAllergenSettings() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    ensureLoaded();
  }, []);

  const setEnabled = useCallback(
    (enabled: boolean) => {
      const next = { ...current, enabled };
      updateState(next);
      void setSetting(ENABLED_SETTING, enabled);
    },
    [],
  );

  const toggleEnabled = useCallback(() => {
    setEnabled(!current.enabled);
  }, [setEnabled]);

  const setExcludedIds = useCallback((excludedIds: string[]) => {
    const next = { ...current, excludedIds: [...new Set(excludedIds)] };
    updateState(next);
    void setSetting(EXCLUDED_SETTING, next.excludedIds);
  }, []);

  const setAllergenVisible = useCallback(
    (id: string, visible: boolean) => {
      const excluded = new Set(current.excludedIds);
      if (visible) excluded.delete(id);
      else excluded.add(id);
      setExcludedIds([...excluded]);
    },
    [setExcludedIds],
  );

  const showAll = useCallback(() => {
    setExcludedIds([]);
  }, [setExcludedIds]);

  return {
    enabled: state.enabled,
    excludedIds: state.excludedIds,
    setEnabled,
    toggleEnabled,
    setAllergenVisible,
    setExcludedIds,
    showAll,
    isVisible: (id: string) => !state.excludedIds.includes(id),
  };
}
