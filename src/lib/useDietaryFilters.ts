import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { getSetting, setSetting } from './db';
import { effectiveDietaryFlags, normalizeDietFlags } from './dietary';
import type { DietFlagKey } from './types';

const SETTING_KEY = 'dietaryFilters';
const ENABLED_SETTING_KEY = 'dietaryFilterEnabled';
const CACHE_KEY = 'kochcraft-dietary-filters';
const ENABLED_CACHE_KEY = 'kochcraft-dietary-enabled';

interface DietaryState {
  flags: DietFlagKey[];
  enabled: boolean;
}

function readCache(): DietFlagKey[] {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return [];
    return normalizeDietFlags(JSON.parse(raw));
  } catch {
    return [];
  }
}

function readEnabledCache(): boolean {
  try {
    const raw = localStorage.getItem(ENABLED_CACHE_KEY);
    return raw === null ? true : raw !== '0';
  } catch {
    return true;
  }
}

function writeCache(state: DietaryState): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(state.flags));
    localStorage.setItem(ENABLED_CACHE_KEY, state.enabled ? '1' : '0');
  } catch {
    /* settings remain persisted in IndexedDB */
  }
}

let current: DietaryState = { flags: readCache(), enabled: readEnabledCache() };
let loadStarted = false;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): DietaryState {
  return current;
}

function sameState(a: DietaryState, b: DietaryState): boolean {
  return (
    a.enabled === b.enabled &&
    a.flags.length === b.flags.length &&
    a.flags.every((flag, index) => flag === b.flags[index])
  );
}

function updateState(next: DietaryState): void {
  if (sameState(next, current)) return;
  current = next;
  writeCache(current);
  emit();
}

function setActiveFlags(next: DietFlagKey[]): void {
  updateState({ ...current, flags: normalizeDietFlags(next) });
}

function ensureLoaded(): void {
  if (loadStarted) return;
  loadStarted = true;
  void Promise.all([
    getSetting<unknown>(SETTING_KEY, []),
    getSetting<unknown>(ENABLED_SETTING_KEY, true),
  ]).then(([saved, savedEnabled]) => {
    const next: DietaryState = {
      flags: normalizeDietFlags(saved),
      enabled: savedEnabled !== false,
    };
    if (sameState(next, current)) return;
    current = next;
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
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    ensureLoaded();
  }, []);

  const activeFlags = effectiveDietaryFlags(state.enabled, state.flags);

  const toggleFlag = useCallback(
    (flag: DietFlagKey) => {
      setActiveFlags(
        current.flags.includes(flag)
          ? current.flags.filter((entry) => entry !== flag)
          : [...current.flags, flag],
      );
    },
    [],
  );

  const clearFlags = useCallback(() => {
    setActiveFlags([]);
  }, []);

  const setFlags = useCallback((flags: DietFlagKey[]) => {
    setActiveFlags(flags);
  }, []);

  const setEnabled = useCallback((enabled: boolean) => {
    updateState({ ...current, enabled });
    void setSetting(ENABLED_SETTING_KEY, enabled);
  }, []);

  return {
    activeFlags,
    selectedFlags: state.flags,
    enabled: state.enabled,
    hasActiveFilters: activeFlags.length > 0,
    toggleFlag,
    clearFlags,
    setFlags,
    setEnabled,
  };
}
