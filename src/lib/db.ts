import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AssistantSession,
  CookingHistoryEntry,
  Menu,
  MenuPhotoRecord,
  MenuRoleSession,
  RecipeState,
} from './types';

interface KochcraftDB extends DBSchema {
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
  assistantSessions: {
    key: string;
    value: AssistantSession;
  };
  menus: {
    key: string;
    value: Menu;
  };
  menuRoleSessions: {
    key: string;
    value: MenuRoleSession;
  };
  menuPhotos: {
    key: string;
    value: MenuPhotoRecord;
  };
  userContent: {
    key: string;
    value: unknown;
  };
  cookingHistory: {
    key: string;
    value: CookingHistoryEntry;
  };
}

const DB_NAME = 'kochcraft';
const DB_VERSION = 7;

let dbPromise: Promise<IDBPDatabase<KochcraftDB>> | null = null;

const memory: {
  settings: Map<string, unknown>;
  recipeState: Map<string, RecipeState>;
  recipeDrafts: Map<string, unknown>;
  editorDatabase: Map<string, unknown>;
  assistantSessions: Map<string, AssistantSession>;
  menus: Map<string, Menu>;
  menuRoleSessions: Map<string, MenuRoleSession>;
  menuPhotos: Map<string, MenuPhotoRecord>;
  userContent: Map<string, unknown>;
  cookingHistory: Map<string, CookingHistoryEntry>;
} = {
  settings: new Map(),
  recipeState: new Map(),
  recipeDrafts: new Map(),
  editorDatabase: new Map(),
  assistantSessions: new Map(),
  menus: new Map(),
  menuRoleSessions: new Map(),
  menuPhotos: new Map(),
  userContent: new Map(),
  cookingHistory: new Map(),
};

function openDatabase(): Promise<IDBPDatabase<KochcraftDB>> {
  if (!dbPromise) {
    dbPromise = openDB<KochcraftDB>(DB_NAME, DB_VERSION, {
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
        if (!database.objectStoreNames.contains('assistantSessions')) {
          database.createObjectStore('assistantSessions');
        }
        if (!database.objectStoreNames.contains('menus')) {
          database.createObjectStore('menus');
        }
        if (!database.objectStoreNames.contains('menuRoleSessions')) {
          database.createObjectStore('menuRoleSessions');
        }
        if (!database.objectStoreNames.contains('menuPhotos')) {
          database.createObjectStore('menuPhotos');
        }
        if (!database.objectStoreNames.contains('userContent')) {
          database.createObjectStore('userContent');
        }
        if (!database.objectStoreNames.contains('cookingHistory')) {
          database.createObjectStore('cookingHistory');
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

export async function getUserContentEntry<T>(key: string): Promise<T | undefined> {
  if (!hasIdb()) {
    return memory.userContent.get(key) as T | undefined;
  }
  try {
    const database = await openDatabase();
    return (await database.get('userContent', key)) as T | undefined;
  } catch {
    return memory.userContent.get(key) as T | undefined;
  }
}

export async function putUserContentEntry(key: string, value: unknown): Promise<void> {
  memory.userContent.set(key, value);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.put('userContent', value, key);
  } catch {
    memory.userContent.set(key, value);
  }
}

export async function getAssistantSession(key: string): Promise<AssistantSession | undefined> {
  if (!hasIdb()) {
    return memory.assistantSessions.get(key);
  }
  try {
    const database = await openDatabase();
    return await database.get('assistantSessions', key);
  } catch {
    return memory.assistantSessions.get(key);
  }
}

export async function putAssistantSession(session: AssistantSession): Promise<void> {
  memory.assistantSessions.set(session.key, session);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.put('assistantSessions', session, session.key);
  } catch {
    memory.assistantSessions.set(session.key, session);
  }
}

export async function deleteAssistantSession(key: string): Promise<void> {
  memory.assistantSessions.delete(key);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.delete('assistantSessions', key);
  } catch {
    memory.assistantSessions.delete(key);
  }
}

export async function listMenus(): Promise<Menu[]> {
  if (!hasIdb()) {
    return Array.from(memory.menus.values()).map((menu) => ({ ...menu }));
  }
  try {
    const database = await openDatabase();
    const values = await database.getAll('menus');
    return values.map((menu) => ({ ...menu }));
  } catch {
    return Array.from(memory.menus.values()).map((menu) => ({ ...menu }));
  }
}

export async function getMenu(id: string): Promise<Menu | undefined> {
  if (!hasIdb()) {
    const menu = memory.menus.get(id);
    return menu ? { ...menu } : undefined;
  }
  try {
    const database = await openDatabase();
    return await database.get('menus', id);
  } catch {
    const menu = memory.menus.get(id);
    return menu ? { ...menu } : undefined;
  }
}

export async function putMenu(menu: Menu): Promise<void> {
  memory.menus.set(menu.id, menu);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.put('menus', menu, menu.id);
  } catch {
    memory.menus.set(menu.id, menu);
  }
}

export async function deleteMenu(id: string): Promise<void> {
  memory.menus.delete(id);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.delete('menus', id);
  } catch {
    memory.menus.delete(id);
  }
}

export async function getMenuRoleSession(key: string): Promise<MenuRoleSession | undefined> {
  if (!hasIdb()) {
    return memory.menuRoleSessions.get(key);
  }
  try {
    const database = await openDatabase();
    return await database.get('menuRoleSessions', key);
  } catch {
    return memory.menuRoleSessions.get(key);
  }
}

export async function putMenuRoleSession(session: MenuRoleSession): Promise<void> {
  memory.menuRoleSessions.set(session.key, session);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.put('menuRoleSessions', session, session.key);
  } catch {
    memory.menuRoleSessions.set(session.key, session);
  }
}

export async function deleteMenuRoleSession(key: string): Promise<void> {
  memory.menuRoleSessions.delete(key);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.delete('menuRoleSessions', key);
  } catch {
    memory.menuRoleSessions.delete(key);
  }
}

export async function getMenuPhoto(id: string): Promise<MenuPhotoRecord | undefined> {
  if (!hasIdb()) {
    return memory.menuPhotos.get(id);
  }
  try {
    const database = await openDatabase();
    return await database.get('menuPhotos', id);
  } catch {
    return memory.menuPhotos.get(id);
  }
}

export async function putMenuPhoto(record: MenuPhotoRecord): Promise<void> {
  memory.menuPhotos.set(record.id, record);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.put('menuPhotos', record, record.id);
  } catch {
    memory.menuPhotos.set(record.id, record);
  }
}

export async function listMenuPhotos(menuId: string): Promise<MenuPhotoRecord[]> {
  if (!hasIdb()) {
    return Array.from(memory.menuPhotos.values()).filter((record) => record.menuId === menuId);
  }
  try {
    const database = await openDatabase();
    const records = await database.getAll('menuPhotos');
    return records.filter((record) => record.menuId === menuId);
  } catch {
    return Array.from(memory.menuPhotos.values()).filter((record) => record.menuId === menuId);
  }
}

export async function deleteMenuPhoto(id: string): Promise<void> {
  memory.menuPhotos.delete(id);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.delete('menuPhotos', id);
  } catch {
    memory.menuPhotos.delete(id);
  }
}

export async function deleteMenuPhotosForMenu(menuId: string): Promise<void> {
  const ids = Array.from(memory.menuPhotos.values())
    .filter((record) => record.menuId === menuId)
    .map((record) => record.id);
  if (hasIdb()) {
    try {
      const database = await openDatabase();
      const records = await database.getAll('menuPhotos');
      const idsInDb = records.filter((record) => record.menuId === menuId).map((record) => record.id);
      for (const id of new Set([...ids, ...idsInDb])) {
        memory.menuPhotos.delete(id);
        await database.delete('menuPhotos', id);
      }
      return;
    } catch {
      // fall through to memory cleanup
    }
  }
  for (const id of ids) memory.menuPhotos.delete(id);
}


function cloneHistoryEntry(entry: CookingHistoryEntry): CookingHistoryEntry {
  return { ...entry, items: entry.items.map((item) => ({ ...item })) };
}

function sortHistoryEntries(entries: CookingHistoryEntry[]): CookingHistoryEntry[] {
  return [...entries].sort((a, b) => b.completedAt - a.completedAt || a.id.localeCompare(b.id));
}

export async function listCookingHistory(): Promise<CookingHistoryEntry[]> {
  if (!hasIdb()) {
    return sortHistoryEntries(Array.from(memory.cookingHistory.values()).map(cloneHistoryEntry));
  }
  try {
    const database = await openDatabase();
    const values = await database.getAll('cookingHistory');
    return sortHistoryEntries(values.map(cloneHistoryEntry));
  } catch {
    return sortHistoryEntries(Array.from(memory.cookingHistory.values()).map(cloneHistoryEntry));
  }
}

export async function getCookingHistoryEntry(id: string): Promise<CookingHistoryEntry | undefined> {
  if (!hasIdb()) {
    const entry = memory.cookingHistory.get(id);
    return entry ? cloneHistoryEntry(entry) : undefined;
  }
  try {
    const database = await openDatabase();
    const entry = await database.get('cookingHistory', id);
    return entry ? cloneHistoryEntry(entry) : undefined;
  } catch {
    const entry = memory.cookingHistory.get(id);
    return entry ? cloneHistoryEntry(entry) : undefined;
  }
}

export async function putCookingHistoryEntry(entry: CookingHistoryEntry): Promise<void> {
  const stored = cloneHistoryEntry(entry);
  memory.cookingHistory.set(stored.id, stored);
  if (!hasIdb()) return;
  try {
    const database = await openDatabase();
    await database.put('cookingHistory', stored, stored.id);
  } catch {
    memory.cookingHistory.set(stored.id, stored);
  }
}
