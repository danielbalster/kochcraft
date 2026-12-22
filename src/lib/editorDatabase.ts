import { getEditorDatabaseEntry, putEditorDatabaseEntry } from './db.ts';
import { normalizeVariationAxes } from './equipmentVariations.ts';
import { assetUrl } from './recipes.ts';
import { makeId } from './recipeEditor.ts';
import { normalizeRelationIds } from './relations.ts';
import type {
  AllergenItem,
  DatabaseItemMeta,
  EditorCollection,
  EditorDatabase,
  EquipmentContextRule,
  EquipmentItem,
  IngredientCatalogItem,
  MergeSummary,
  ProcessingItem,
  StoredAllergen,
  StoredEquipmentItem,
  StoredIngredient,
  StoredProcessingItem,
  StoredUnitItem,
  UnitItem,
} from './types';

export const DATABASE_FORMAT = 'kochcraft-editor-database';
export const EDITOR_DATABASE_SCHEMA_VERSION = 2;
const EDITOR_DATABASE_KEY = 'main';

export interface SeedFile {
  seedVersion: string;
  schemaVersion: number;
  contentSchemaVersion?: number;
  recipesVersion?: string;
}

export interface SeedDatabase {
  seedVersion: string;
  schemaVersion: number;
  contentSchemaVersion: number;
  recipesVersion: string;
  database: EditorDatabase;
}

type StoredItem = StoredIngredient | StoredEquipmentItem | StoredProcessingItem | StoredUnitItem | StoredAllergen;
type CollectionItemMap = {
  ingredients: StoredIngredient;
  equipment: StoredEquipmentItem;
  processing: StoredProcessingItem;
  units: StoredUnitItem;
  allergens: StoredAllergen;
};

type CollectionInputMap = {
  ingredients: IngredientCatalogItem;
  equipment: EquipmentItem;
  processing: ProcessingItem;
  units: UnitItem;
  allergens: AllergenItem;
};

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(assetUrl(path));
  if (!response.ok) throw new Error(`Request failed: ${path}`);
  return (await response.json()) as T;
}

async function fetchOptional<T>(path: string, fallback: T): Promise<T> {
  try {
    return await fetchJson<T>(path);
  } catch {
    return fallback;
  }
}

export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}

function stripMeta<T extends DatabaseItemMeta>(item: T): Omit<T, keyof DatabaseItemMeta> {
  const {
    updatedAt: _updatedAt,
    origin: _origin,
    modified: _modified,
    branchedFrom: _branchedFrom,
    userStatus: _userStatus,
    ...content
  } = item;
  return content;
}

export function itemSignature(item: StoredItem): string {
  return stableStringify(stripMeta(item));
}

export function stripDatabaseMeta<T>(item: T): Omit<T, keyof DatabaseItemMeta> {
  const {
    updatedAt: _updatedAt,
    origin: _origin,
    modified: _modified,
    branchedFrom: _branchedFrom,
    userStatus: _userStatus,
    ...content
  } = item as T & DatabaseItemMeta;
  return content as Omit<T, keyof DatabaseItemMeta>;
}

function withBranchName(item: StoredItem, suffix: string): StoredItem {
  if ('label' in item) return { ...item, label: `${item.label} ${suffix}` };
  return { ...item, name: `${item.name} ${suffix}` };
}

interface MergeCollectionResult<T extends StoredItem> {
  items: T[];
  added: number;
  updated: number;
  unchanged: number;
  branched: string[];
}

function mergeCollection<T extends StoredItem>(
  collection: EditorCollection,
  localItems: T[],
  incomingItems: T[],
  options: { seedMode: boolean; now: number },
): MergeCollectionResult<T> {
  const result = [...localItems];
  const byId = new Map(localItems.map((item) => [item.id, item]));
  const usedIds = new Set(localItems.map((item) => item.id));
  let added = 0;
  let updated = 0;
  let unchanged = 0;
  const branched: string[] = [];

  for (const incoming of incomingItems) {
    const local = byId.get(incoming.id);
    if (!local) {
      const nextItem = {
        ...incoming,
        origin: options.seedMode ? 'seed' : 'import',
        modified: options.seedMode ? false : true,
        updatedAt: options.now,
      } as T;
      result.push(nextItem);
      usedIds.add(nextItem.id);
      added += 1;
      continue;
    }
    if (itemSignature(local) === itemSignature(incoming)) {
      unchanged += 1;
      continue;
    }
    if (options.seedMode && local.origin === 'seed' && !local.modified) {
      const nextItem = {
        ...incoming,
        origin: 'seed',
        modified: false,
        updatedAt: options.now,
      } as T;
      const index = result.findIndex((item) => item.id === local.id);
      result[index] = nextItem;
      updated += 1;
      continue;
    }
    let suffixIndex = 2;
    let branchId = `${incoming.id}-variante-${suffixIndex}`;
    while (usedIds.has(branchId)) {
      suffixIndex += 1;
      branchId = `${incoming.id}-variante-${suffixIndex}`;
    }
    const branchItem = withBranchName(
      {
        ...incoming,
        id: branchId,
        origin: 'branch',
        modified: true,
        branchedFrom: incoming.id,
        updatedAt: options.now,
      } as T,
      `(Variante ${suffixIndex})`,
    ) as T;
    result.push(branchItem);
    usedIds.add(branchId);
    branched.push(`${collection}/${branchId}`);
  }

  return { items: result, added, updated, unchanged, branched };
}

export function mergeEditorDatabases(
  local: EditorDatabase,
  incoming: EditorDatabase,
  seedMode = false,
): { database: EditorDatabase; summary: MergeSummary } {
  const now = Date.now();
  const ingredients = mergeCollection('ingredients', local.ingredients, incoming.ingredients, { seedMode, now });
  const equipment = mergeCollection('equipment', local.equipment, incoming.equipment, { seedMode, now });
  const processing = mergeCollection('processing', local.processing, incoming.processing, { seedMode, now });
  const units = mergeCollection('units', local.units, incoming.units, { seedMode, now });
  const allergens = mergeCollection('allergens', local.allergens, incoming.allergens, { seedMode, now });
  const summary: MergeSummary = {
    added: ingredients.added + equipment.added + processing.added + units.added + allergens.added,
    updated: ingredients.updated + equipment.updated + processing.updated + units.updated + allergens.updated,
    unchanged:
      ingredients.unchanged + equipment.unchanged + processing.unchanged + units.unchanged + allergens.unchanged,
    branched: [
      ...ingredients.branched,
      ...equipment.branched,
      ...processing.branched,
      ...units.branched,
      ...allergens.branched,
    ],
  };
  return {
    database: {
      schemaVersion: Math.max(local.schemaVersion, incoming.schemaVersion, EDITOR_DATABASE_SCHEMA_VERSION),
      seedVersion: seedMode ? incoming.seedVersion : local.seedVersion,
      updatedAt: now,
      lastMerge: summary,
      ingredients: ingredients.items,
      equipment: equipment.items,
      processing: processing.items,
      units: units.items,
      allergens: allergens.items,
    },
    summary,
  };
}

function seedItem<T extends { id: string }>(item: T, now: number): T & DatabaseItemMeta {
  return { ...item, updatedAt: now, origin: 'seed', modified: false };
}

function createSeedDatabase(seedVersion: string, schemaVersion: number, seed: SeedDatabase['database']): EditorDatabase {
  return {
    schemaVersion,
    seedVersion,
    updatedAt: Date.now(),
    ingredients: seed.ingredients,
    equipment: seed.equipment,
    processing: seed.processing,
    units: seed.units,
    allergens: seed.allergens,
  };
}

let seedPromise: Promise<SeedDatabase> | null = null;

export function loadSeedDatabase(): Promise<SeedDatabase> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const [meta, ingredients, equipment, processing, units, allergens] = await Promise.all([
        fetchOptional<SeedFile>('data/editor/version.json', {
          seedVersion: '2026-12-21.4',
          schemaVersion: 2,
          contentSchemaVersion: 1,
          recipesVersion: '2026-12-21.2',
        }),
        fetchOptional<IngredientCatalogItem[]>('data/editor/ingredients.json', []),
        fetchOptional<{ equipment?: EquipmentItem[] }>('data/equipment.json', { equipment: [] }),
        fetchOptional<ProcessingItem[]>('data/editor/processing.json', []),
        fetchOptional<UnitItem[]>('data/editor/units.json', []),
        fetchOptional<AllergenItem[]>('data/editor/allergens.json', []),
      ]);
      const now = Date.now();
      return {
        seedVersion: meta.seedVersion,
        schemaVersion: meta.schemaVersion,
        contentSchemaVersion: meta.contentSchemaVersion ?? 1,
        recipesVersion: meta.recipesVersion ?? meta.seedVersion,
        database: {
          schemaVersion: meta.schemaVersion,
          seedVersion: meta.seedVersion,
          updatedAt: now,
          ingredients: ingredients.map((item) => seedItem(item, now)),
          equipment: (equipment.equipment ?? []).map((item) => seedItem(item, now)),
          processing: processing.map((item) => seedItem(item, now)),
          units: units.map((item) => seedItem(item, now)),
          allergens: allergens.map((item) => seedItem(item, now)),
        },
      };
    })();
  }
  return seedPromise;
}

let ensurePromise: Promise<EditorDatabase> | null = null;

function normalizeStoredDatabase(database: EditorDatabase): EditorDatabase {
  return {
    schemaVersion: database.schemaVersion ?? EDITOR_DATABASE_SCHEMA_VERSION,
    seedVersion: database.seedVersion ?? '',
    updatedAt: database.updatedAt ?? Date.now(),
    lastMerge: database.lastMerge,
    ingredients: Array.isArray(database.ingredients) ? database.ingredients : [],
    equipment: Array.isArray(database.equipment) ? database.equipment : [],
    processing: Array.isArray(database.processing) ? database.processing : [],
    units: Array.isArray(database.units) ? database.units : [],
    allergens: Array.isArray(database.allergens) ? database.allergens : [],
  };
}

export function ensureEditorDatabase(): Promise<EditorDatabase> {
  if (ensurePromise) return ensurePromise;
  ensurePromise = (async () => {
    const stored = await getEditorDatabaseEntry<EditorDatabase>(EDITOR_DATABASE_KEY);
    const seed = await loadSeedDatabase();
    if (!stored) {
      const database = createSeedDatabase(seed.seedVersion, seed.schemaVersion, seed.database);
      await putEditorDatabaseEntry(EDITOR_DATABASE_KEY, database);
      return database;
    }
    const normalized = normalizeStoredDatabase(stored);
    const needsSeedMerge =
      normalized.seedVersion !== seed.seedVersion || normalized.schemaVersion !== seed.schemaVersion;
    if (needsSeedMerge) {
      const { database, summary } = mergeEditorDatabases(normalized, seed.database, true);
      const next: EditorDatabase = {
        ...database,
        seedVersion: seed.seedVersion,
        schemaVersion: seed.schemaVersion,
        lastMerge: summary,
      };
      await putEditorDatabaseEntry(EDITOR_DATABASE_KEY, next);
      return next;
    }
    return normalized;
  })().finally(() => {
    ensurePromise = null;
  });
  return ensurePromise;
}

export async function saveEditorDatabase(database: EditorDatabase): Promise<EditorDatabase> {
  const next = { ...database, updatedAt: Date.now() };
  await putEditorDatabaseEntry(EDITOR_DATABASE_KEY, next);
  return next;
}

function normalizeContextRules(value: unknown): EquipmentContextRule[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const rules: EquipmentContextRule[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue;
    const record = entry as Record<string, unknown>;
    const id = typeof record.id === 'string' ? record.id.trim() : '';
    const keywords = Array.isArray(record.keywords)
      ? record.keywords
          .filter((keyword): keyword is string => typeof keyword === 'string' && keyword.trim().length > 0)
          .map((keyword) => keyword.trim())
      : [];
    const verbs = Array.isArray(record.verbs)
      ? record.verbs
          .filter((verb): verb is string => typeof verb === 'string' && verb.trim().length > 0)
          .map((verb) => verb.trim())
      : [];
    if (!id || keywords.length === 0) continue;
    rules.push({ id, keywords, ...(verbs.length ? { verbs } : {}) });
  }
  return rules.length ? rules : undefined;
}

function normalizeCollectionItem<T extends StoredItem>(
  collection: EditorCollection,
  value: unknown,
): T | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const now = Date.now();
  const meta = {
    updatedAt: typeof record.updatedAt === 'number' ? record.updatedAt : now,
    origin: (record.origin as DatabaseItemMeta['origin']) ?? ('import' as const),
    modified: typeof record.modified === 'boolean' ? record.modified : true,
    branchedFrom: typeof record.branchedFrom === 'string' ? record.branchedFrom : undefined,
  };
  if (collection === 'units') {
    const label = typeof record.label === 'string' ? record.label.trim() : '';
    if (!label) return null;
    return {
      id: typeof record.id === 'string' && record.id ? record.id : makeId('einheit'),
      label,
      ...meta,
    } as T;
  }
  const name = typeof record.name === 'string' ? record.name.trim() : '';
  if (!name) return null;
  const id =
    typeof record.id === 'string' && record.id
      ? record.id
      : makeId(
          collection === 'equipment'
            ? 'geraet'
            : collection === 'processing'
              ? 'verarbeitung'
              : collection === 'allergens'
                ? 'allergen'
                : 'zutat',
        );
  if (collection === 'allergens') {
    const item: StoredAllergen = {
      id,
      name,
      description: typeof record.description === 'string' ? record.description : undefined,
      note: typeof record.note === 'string' ? record.note : undefined,
      ...meta,
    };
    return item as T;
  }
  if (collection === 'ingredients') {
    const tags = Array.isArray(record.tags)
      ? record.tags.filter((tag): tag is string => typeof tag === 'string')
      : undefined;
    const dietFlag = (key: string): boolean | undefined =>
      typeof record[key] === 'boolean' ? (record[key] as boolean) : undefined;
    const item: StoredIngredient = {
      id,
      name,
      category: typeof record.category === 'string' ? record.category : undefined,
      defaultUnit: typeof record.defaultUnit === 'string' ? record.defaultUnit : undefined,
      preparation: typeof record.preparation === 'string' ? record.preparation : undefined,
      storage: typeof record.storage === 'string' ? record.storage : undefined,
      stock: typeof record.stock === 'string' ? record.stock : undefined,
      freshness: typeof record.freshness === 'string' ? record.freshness : undefined,
      cooling: typeof record.cooling === 'string' ? record.cooling : undefined,
      nutrition: typeof record.nutrition === 'string' ? record.nutrition : undefined,
      allergies: typeof record.allergies === 'string' ? record.allergies : undefined,
      background: typeof record.background === 'string' ? record.background : undefined,
      image: typeof record.image === 'string' ? record.image : undefined,
      imagePrompt: typeof record.imagePrompt === 'string' ? record.imagePrompt : undefined,
      tags: tags && tags.length ? tags : undefined,
      allergenIds: normalizeRelationIds(record.allergenIds),
      similarIds: normalizeRelationIds(record.similarIds),
      replacesIds: normalizeRelationIds(record.replacesIds),
      vegan: dietFlag('vegan'),
      vegetarian: dietFlag('vegetarian'),
      halal: dietFlag('halal'),
      kosher: dietFlag('kosher'),
      ...meta,
    };
    return item as T;
  }
  if (collection === 'equipment') {
    const item: StoredEquipmentItem = {
      id,
      name,
      type: typeof record.type === 'string' && record.type.trim() ? record.type.trim() : undefined,
      category: typeof record.category === 'string' ? record.category : 'Allgemein',
      description: typeof record.description === 'string' ? record.description : undefined,
      usage: typeof record.usage === 'string' ? record.usage : undefined,
      notes: typeof record.notes === 'string' ? record.notes : undefined,
      hygiene: typeof record.hygiene === 'string' ? record.hygiene : undefined,
      heatUpMinutes:
        typeof record.heatUpMinutes === 'number' && Number.isFinite(record.heatUpMinutes)
          ? record.heatUpMinutes
          : undefined,
      image: typeof record.image === 'string' ? record.image : undefined,
      imagePrompt: typeof record.imagePrompt === 'string' ? record.imagePrompt : undefined,
      similarIds: normalizeRelationIds(record.similarIds),
      replacesIds: normalizeRelationIds(record.replacesIds),
      autoReplacesIds: normalizeRelationIds(record.autoReplacesIds),
      contextualReplaces: normalizeContextRules(record.contextualReplaces),
      processingIds: normalizeRelationIds(record.processingIds),
      variations: normalizeVariationAxes(record.variations),
      ...meta,
    };
    return item as T;
  }
  const item: StoredProcessingItem = {
    id,
    name,
    category: typeof record.category === 'string' ? record.category : undefined,
    description: typeof record.description === 'string' ? record.description : undefined,
    note: typeof record.note === 'string' ? record.note : undefined,
    action: typeof record.action === 'string' && record.action.trim() ? record.action.trim() : undefined,
    activity: record.activity === 'busy' || record.activity === 'waiting' ? record.activity : undefined,
    ...meta,
  };
  return item as T;
}

export function parseImportedDatabase(input: unknown): EditorDatabase {
  let payload: unknown = input;
  if (typeof input === 'string') {
    payload = JSON.parse(input);
  }
  if (!payload || typeof payload !== 'object') {
    throw new Error('Ungültiges Datenbank-JSON.');
  }
  const record = payload as Record<string, unknown>;
  const now = Date.now();
  const mapItems = <T extends StoredItem>(collection: EditorCollection, value: unknown): T[] =>
    Array.isArray(value)
      ? value
          .map((entry) => normalizeCollectionItem<T>(collection, entry))
          .filter((entry): entry is T => entry !== null)
      : [];
  return {
    schemaVersion:
      typeof record.schemaVersion === 'number' ? record.schemaVersion : EDITOR_DATABASE_SCHEMA_VERSION,
    seedVersion: typeof record.seedVersion === 'string' ? record.seedVersion : '',
    updatedAt: now,
    ingredients: mapItems<StoredIngredient>('ingredients', record.ingredients),
    equipment: mapItems<StoredEquipmentItem>('equipment', record.equipment),
    processing: mapItems<StoredProcessingItem>('processing', record.processing),
    units: mapItems<StoredUnitItem>('units', record.units),
    allergens: mapItems<StoredAllergen>('allergens', record.allergens),
  };
}

export function exportDatabasePayload(database: EditorDatabase) {
  return {
    format: DATABASE_FORMAT,
    schemaVersion: database.schemaVersion,
    seedVersion: database.seedVersion,
    exportedAt: new Date().toISOString(),
    ingredients: database.ingredients,
    equipment: database.equipment,
    processing: database.processing,
    units: database.units,
    allergens: database.allergens,
  };
}

export function serializeEditorDatabase(database: EditorDatabase): string {
  return JSON.stringify(exportDatabasePayload(database), null, 2) + '\n';
}

export function updateDatabaseCollectionItem<C extends EditorCollection>(
  database: EditorDatabase,
  collection: C,
  item: CollectionItemMap[C],
  isNew: boolean,
): EditorDatabase {
  const now = Date.now();
  const stored = {
    ...item,
    updatedAt: now,
    origin: isNew || item.origin === 'local' ? 'local' : item.origin,
    modified: true,
  } as CollectionItemMap[C];
  const current = database[collection] as CollectionItemMap[C][];
  const exists = current.some((entry) => entry.id === stored.id);
  const next = exists ? current.map((entry) => (entry.id === stored.id ? stored : entry)) : [...current, stored];
  return { ...database, updatedAt: now, [collection]: next } as EditorDatabase;
}

export function removeDatabaseCollectionItem(
  database: EditorDatabase,
  collection: EditorCollection,
  id: string,
): EditorDatabase {
  const current = database[collection] as StoredItem[];
  return {
    ...database,
    updatedAt: Date.now(),
    [collection]: current.filter((entry) => entry.id !== id),
  } as EditorDatabase;
}

export function newCollectionItemId(collection: EditorCollection): string {
  const prefixes: Record<EditorCollection, string> = {
    ingredients: 'zutat',
    equipment: 'geraet',
    processing: 'verarbeitung',
    units: 'einheit',
    allergens: 'allergen',
  };
  return makeId(prefixes[collection]);
}

export function collectionLabel(collection: EditorCollection): string {
  const labels: Record<EditorCollection, string> = {
    ingredients: 'Zutaten',
    equipment: 'Geräte',
    processing: 'Processings',
    units: 'Einheiten',
    allergens: 'Allergene',
  };
  return labels[collection];
}

export function databaseUnitLabels(database: EditorDatabase): string[] {
  return database.units.map((unit) => unit.label);
}

export function mergeSummaryText(summary: MergeSummary | undefined): string {
  if (!summary) return '';
  const parts = [`${summary.added} neu`, `${summary.updated} aktualisiert`];
  if (summary.branched.length > 0) {
    parts.push(`${summary.branched.length} Konflikt(e) verzweigt`);
  }
  return parts.join(', ');
}

export type { CollectionInputMap, StoredItem };
