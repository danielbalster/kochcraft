import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { RecipeState } from './types';

interface DeepCuisineDB extends DBSchema {
  settings: {
    key: string;
    value: unknown;
  };
  recipeState: {
    key: string;
    value: RecipeState;
  };
  recipeDrafts: {
    key: string;
    value: unknown;
  };
  editorDatabase: {
    key: string;
    value: unknown;
  };
}

const DB_NAME = 'deepcuisine';
const DB_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<DeepCuisineDB>> | null = null;

const memory: {
  settings: Map<string, unknown>;
  recipeState: Map<string, RecipeState>;
  recipeDrafts: Map<string, unknown>;
  editorDatabase: Map<string, unknown>;
} = {
  settings: new Map(),
  recipeState: new Map(),
  recipeDrafts: new Map(),
  editorDatabase: new Map(),
};

function openDatabase(): Promise<IDBPDatabase<DeepCuisineDB>> {
  if (!dbPromise) {
    dbPromise = openDB<DeepCuisineDB>(DB_NAME, DB_VERSION, {
      upgrade(database) {
        if (!database.objectStoreNames.contains('settings')) {
          database.createObjectStore('settings');
        }
        if (!database.objectStoreNames.contains('recipeState')) {
          database.createObjectStore('recipeState');
        }
        if (!database.objectStoreNames.contains('recipeDrafts')) {
          database.createObjectStore('recipeDrafts');
        }
        if (!database.objectStoreNames.contains('editorDatabase')) {
          database.createObjectStore('editorDatabase');
        }
      },
    });
  }
  return dbPromise;
}

function hasIdb(): boolean {
  return typeof indexedDB !== 'undefined';
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  if (!hasIdb()) {
    return memory.settings.has(key) ? (memory.settings.get(key) as T) : fallback;
  }
  try {
    const database = await openDatabase();
    const value = await database.get('settings', key);
    return value === undefined ? fallback : (value as T);
  } catch {
    return memory.settings.has(key) ? (memory.settings.get(key) as T) : fallback;
  }
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  memory.settings.set(key, value);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.put('settings', value, key);
  } catch {
    memory.settings.set(key, value);
  }
}

export async function getRecipeState(recipeId: string): Promise<RecipeState> {
  if (!hasIdb()) {
    return memory.recipeState.get(recipeId) ?? {};
  }
  try {
    const database = await openDatabase();
    return (await database.get('recipeState', recipeId)) ?? {};
  } catch {
    return memory.recipeState.get(recipeId) ?? {};
  }
}

export async function putRecipeState(recipeId: string, state: RecipeState): Promise<void> {
  memory.recipeState.set(recipeId, state);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.put('recipeState', state, recipeId);
  } catch {
    memory.recipeState.set(recipeId, state);
  }
}

export async function getRecipeDraft<T>(id: string): Promise<T | undefined> {
  if (!hasIdb()) {
    return memory.recipeDrafts.get(id) as T | undefined;
  }
  try {
    const database = await openDatabase();
    return (await database.get('recipeDrafts', id)) as T | undefined;
  } catch {
    return memory.recipeDrafts.get(id) as T | undefined;
  }
}

export async function putRecipeDraft(id: string, value: unknown): Promise<void> {
  memory.recipeDrafts.set(id, value);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.put('recipeDrafts', value, id);
  } catch {
    memory.recipeDrafts.set(id, value);
  }
}

export async function listRecipeDrafts<T>(): Promise<{ id: string; value: T }[]> {
  if (!hasIdb()) {
    return Array.from(memory.recipeDrafts.entries()).map(([id, value]) => ({ id, value: value as T }));
  }
  try {
    const database = await openDatabase();
    const [keys, values] = await Promise.all([
      database.getAllKeys('recipeDrafts'),
      database.getAll('recipeDrafts'),
    ]);
    return keys.map((key, index) => ({ id: String(key), value: values[index] as T }));
  } catch {
    return Array.from(memory.recipeDrafts.entries()).map(([id, value]) => ({ id, value: value as T }));
  }
}

export async function deleteRecipeDraft(id: string): Promise<void> {
  memory.recipeDrafts.delete(id);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.delete('recipeDrafts', id);
  } catch {
    memory.recipeDrafts.delete(id);
  }
}

export async function getEditorDatabaseEntry<T>(key: string): Promise<T | undefined> {
  if (!hasIdb()) {
    return memory.editorDatabase.get(key) as T | undefined;
  }
  try {
    const database = await openDatabase();
    return (await database.get('editorDatabase', key)) as T | undefined;
  } catch {
    return memory.editorDatabase.get(key) as T | undefined;
  }
}

export async function putEditorDatabaseEntry(key: string, value: unknown): Promise<void> {
  memory.editorDatabase.set(key, value);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.put('editorDatabase', value, key);
  } catch {
    memory.editorDatabase.set(key, value);
  }
}
