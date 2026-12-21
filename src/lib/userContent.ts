import { getEditorDatabaseEntry, getUserContentEntry, listMenus, putUserContentEntry } from './db.ts';
import {
  loadSeedDatabase,
  parseImportedDatabase,
  stableStringify,
  stripDatabaseMeta,
} from './editorDatabase.ts';
import { isRecipeLike, makeId, normalizeImportedRecipe } from './recipeEditor.ts';
import { loadEquipmentCatalog, loadRecipes } from './recipes.ts';
import type {
  AllergenItem,
  EditorCollection,
  EditorDatabase,
  EquipmentCatalog,
  EquipmentItem,
  IngredientCatalogItem,
  Menu,
  ProcessingItem,
  Recipe,
  RecipeEquipment,
  SeasonTag,
  UnitItem,
  UserContentCollection,
  UserContentDatabaseCollection,
  UserContentDocument,
  UserContentEntry,
  UserContentReconcileSummary,
  UserContentReference,
  UserContentStatus,
} from './types.ts';

export const USER_CONTENT_FORMAT = 'kochcraft-user-content';
export const USER_CONTENT_KEY = 'main';
export const USER_CONTENT_SCHEMA_VERSION = 1;
export const USER_CONTENT_CHANGED_EVENT = 'kochcraft:user-content-changed';
export const LEGACY_DATABASE_CHANGED_EVENT = 'kochcraft:database-changed';

export const DATABASE_COLLECTIONS: UserContentDatabaseCollection[] = [
  'ingredients',
  'equipment',
  'processing',
  'units',
  'allergens',
];

export const USER_CONTENT_COLLECTIONS: UserContentCollection[] = [
  'recipes',
  ...DATABASE_COLLECTIONS,
];

export interface ProjectManifest {
  seedVersion: string;
  schemaVersion: number;
  contentSchemaVersion: number;
  recipesVersion: string;
}

export interface ProjectContentData {
  recipes: Recipe[];
  database: EditorDatabase;
  manifest: ProjectManifest;
}

export interface UserContentConflictState {
  document: UserContentDocument;
  manifest: ProjectManifest;
  affected: number;
}

export interface UserContentSnapshot {
  revision: number;
  document: UserContentDocument | null;
  statuses: Map<string, UserContentStatus>;
  conflict: UserContentConflictState | null;
  conflictDialogOpen: boolean;
}

export interface UserContentDeleteResult {
  ok: boolean;
  action: 'removed' | 'reverted' | 'hidden' | 'none';
  references: UserContentReference[];
}

export interface UserContentImportSummary {
  added: number;
  updated: number;
  unchanged: number;
  branched: string[];
}

export interface UserContentExportPayload {
  format: typeof USER_CONTENT_FORMAT;
  schemaVersion: number;
  projectVersion: string;
  exportedAt: string;
  recipes: UserContentEntry<Recipe>[];
  ingredients: UserContentEntry<IngredientCatalogItem>[];
  equipment: UserContentEntry<EquipmentItem>[];
  processing: UserContentEntry<ProcessingItem>[];
  units: UserContentEntry<UnitItem>[];
  allergens: UserContentEntry<AllergenItem>[];
}

type DatabaseCollectionItem = IngredientCatalogItem | EquipmentItem | ProcessingItem | UnitItem | AllergenItem;
type CollectionEntry =
  | UserContentEntry<Recipe>
  | UserContentEntry<IngredientCatalogItem>
  | UserContentEntry<EquipmentItem>
  | UserContentEntry<ProcessingItem>
  | UserContentEntry<UnitItem>
  | UserContentEntry<AllergenItem>;

export function projectVersionOf(manifest: ProjectManifest): string {
  return `${manifest.seedVersion}/${manifest.recipesVersion}`;
}

export function isSchemaCompatible(document: UserContentDocument, manifest: ProjectManifest): boolean {
  return document.schemaVersion === manifest.contentSchemaVersion;
}

export function hashString(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function recipeSignature(recipe: Recipe): string {
  return stableStringify(recipe);
}

export function databaseItemSignature(item: unknown): string {
  return stableStringify(stripDatabaseMeta(item as object));
}

export function itemContentSignature(collection: UserContentCollection, item: unknown): string {
  return collection === 'recipes'
    ? recipeSignature(item as Recipe)
    : databaseItemSignature(item);
}

export function emptyUserContentDocument(
  manifest: ProjectManifest,
  now = Date.now(),
): UserContentDocument {
  return {
    format: USER_CONTENT_FORMAT,
    schemaVersion: manifest.contentSchemaVersion,
    projectVersion: projectVersionOf(manifest),
    updatedAt: now,
    recipes: [],
    ingredients: [],
    equipment: [],
    processing: [],
    units: [],
    allergens: [],
  };
}

export function entriesOf(document: UserContentDocument, collection: UserContentCollection): CollectionEntry[] {
  return document[collection] as CollectionEntry[];
}

export function allUserContentEntries(
  document: UserContentDocument,
): { collection: UserContentCollection; entry: CollectionEntry }[] {
  const result: { collection: UserContentCollection; entry: CollectionEntry }[] = [];
  for (const collection of USER_CONTENT_COLLECTIONS) {
    for (const entry of entriesOf(document, collection)) {
      result.push({ collection, entry });
    }
  }
  return result;
}

export function userContentStatusMap(document: UserContentDocument | null): Map<string, UserContentStatus> {
  const map = new Map<string, UserContentStatus>();
  if (!document) return map;
  for (const { collection, entry } of allUserContentEntries(document)) {
    map.set(`${collection}:${entry.id}`, entry.status);
  }
  return map;
}

export function userContentEntryStatus(
  document: UserContentDocument | null,
  collection: UserContentCollection,
  id: string,
): UserContentStatus | undefined {
  if (!document) return undefined;
  return (document[collection] as CollectionEntry[]).find((entry) => entry.id === id)?.status;
}

export function normalizeUserContentDocument(raw: UserContentDocument): UserContentDocument {
  const result: UserContentDocument = {
    format: USER_CONTENT_FORMAT,
    schemaVersion: typeof raw.schemaVersion === 'number' ? raw.schemaVersion : USER_CONTENT_SCHEMA_VERSION,
    projectVersion: typeof raw.projectVersion === 'string' ? raw.projectVersion : '',
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    lastReconcile: raw.lastReconcile,
    projectHashes: raw.projectHashes,
    recipes: Array.isArray(raw.recipes) ? raw.recipes : [],
    ingredients: Array.isArray(raw.ingredients) ? raw.ingredients : [],
    equipment: Array.isArray(raw.equipment) ? raw.equipment : [],
    processing: Array.isArray(raw.processing) ? raw.processing : [],
    units: Array.isArray(raw.units) ? raw.units : [],
    allergens: Array.isArray(raw.allergens) ? raw.allergens : [],
  };
  return result;
}

export function buildProjectHashes(
  project: Pick<ProjectContentData, 'recipes' | 'database'>,
): Partial<Record<UserContentCollection, Record<string, string>>> {
  const hashes: Partial<Record<UserContentCollection, Record<string, string>>> = {
    recipes: {},
  };
  for (const recipe of project.recipes) {
    hashes.recipes![recipe.id] = hashString(recipeSignature(recipe));
  }
  for (const collection of DATABASE_COLLECTIONS) {
    const map: Record<string, string> = {};
    for (const item of project.database[collection] as { id: string }[]) {
      map[item.id] = hashString(databaseItemSignature(item));
    }
    hashes[collection] = map;
  }
  return hashes;
}

function legacyItemIsUserContent(item: { origin?: string; modified?: boolean; branchedFrom?: string }): boolean {
  return (
    item.origin === 'local' ||
    item.origin === 'import' ||
    item.origin === 'branch' ||
    item.modified === true ||
    Boolean(item.branchedFrom)
  );
}

export function migrateLegacyDatabaseToUserContent(
  legacy: EditorDatabase | undefined,
  project: Pick<ProjectContentData, 'recipes' | 'database' | 'manifest'>,
  now = Date.now(),
): UserContentDocument {
  const document = emptyUserContentDocument(project.manifest, now);
  document.projectHashes = buildProjectHashes(project);
  if (!legacy) return document;
  for (const collection of DATABASE_COLLECTIONS) {
    const projectItems = new Map(
      (project.database[collection] as { id: string }[]).map((item) => [item.id, item]),
    );
    const legacyItems = Array.isArray(legacy[collection]) ? (legacy[collection] as (DatabaseCollectionItem & {
      origin?: string;
      modified?: boolean;
      branchedFrom?: string;
      updatedAt?: number;
    })[]) : [];
    for (const legacyItem of legacyItems) {
      if (!legacyItem || typeof legacyItem.id !== 'string' || !legacyItem.id) continue;
      const projectItem = projectItems.get(legacyItem.id);
      const userAuthored = legacyItemIsUserContent(legacyItem);
      if (!projectItem) {
        if (!userAuthored) continue;
        const entry: UserContentEntry<DatabaseCollectionItem> = {
          id: legacyItem.id,
          status: 'new',
          updatedAt: typeof legacyItem.updatedAt === 'number' ? legacyItem.updatedAt : now,
          branchedFrom: legacyItem.branchedFrom,
          item: stripDatabaseMeta(legacyItem) as DatabaseCollectionItem,
        };
        (document[collection] as UserContentEntry<DatabaseCollectionItem>[]).push(entry);
        continue;
      }
      if (!userAuthored) continue;
      if (databaseItemSignature(legacyItem) === databaseItemSignature(projectItem)) continue;
      const entry: UserContentEntry<DatabaseCollectionItem> = {
        id: legacyItem.id,
        status: 'modified',
        updatedAt: typeof legacyItem.updatedAt === 'number' ? legacyItem.updatedAt : now,
        baseSignature: databaseItemSignature(projectItem),
        baseVersion: project.manifest.seedVersion,
        branchedFrom: legacyItem.branchedFrom,
        item: stripDatabaseMeta(legacyItem) as DatabaseCollectionItem,
      };
      (document[collection] as UserContentEntry<DatabaseCollectionItem>[]).push(entry);
    }
  }
  return document;
}

export function resolveRecipes(
  projectRecipes: Recipe[],
  document: UserContentDocument | null,
): Recipe[] {
  if (!document) return [...projectRecipes];
  const entries = document.recipes ?? [];
  const entryById = new Map(entries.map((entry) => [entry.id, entry]));
  const projectIds = new Set(projectRecipes.map((recipe) => recipe.id));
  const result: Recipe[] = [];
  for (const recipe of projectRecipes) {
    const entry = entryById.get(recipe.id);
    if (!entry) {
      result.push(recipe);
      continue;
    }
    if (entry.status === 'deleted') continue;
    if (entry.status === 'modified' && entry.item) {
      result.push(entry.item);
      continue;
    }
    if (entry.status === 'modified' && !entry.item) {
      result.push(recipe);
      continue;
    }
    result.push(recipe);
  }
  const newEntries = entries
    .filter((entry) => entry.status === 'new' && entry.item && !projectIds.has(entry.id))
    .sort((a, b) => a.id.localeCompare(b.id));
  for (const entry of newEntries) {
    if (entry.item) result.push(entry.item);
  }
  const modifiedWithoutProject = entries
    .filter((entry) => entry.status === 'modified' && entry.item && !projectIds.has(entry.id))
    .sort((a, b) => a.id.localeCompare(b.id));
  for (const entry of modifiedWithoutProject) {
    if (entry.item) result.push(entry.item);
  }
  return result;
}

function effectiveDatabaseItem<T extends { id: string }>(
  entry: UserContentEntry<T>,
  now: number,
): T {
  const meta = {
    updatedAt: entry.updatedAt || now,
    origin: entry.branchedFrom ? ('branch' as const) : ('local' as const),
    modified: true,
    branchedFrom: entry.branchedFrom,
    userStatus: entry.status === 'new' ? ('new' as const) : ('modified' as const),
  };
  return { ...(entry.item as T), ...meta } as T;
}

function resolveDatabaseCollection<T extends { id: string }>(
  projectItems: T[],
  entries: UserContentEntry<T>[],
  now: number,
): T[] {
  const entryById = new Map(entries.map((entry) => [entry.id, entry]));
  const projectIds = new Set(projectItems.map((item) => item.id));
  const result: T[] = [];
  for (const item of projectItems) {
    const entry = entryById.get(item.id);
    if (!entry) {
      result.push(item);
      continue;
    }
    if (entry.status === 'deleted') continue;
    if (entry.status === 'modified' && entry.item) {
      result.push(effectiveDatabaseItem(entry, now));
      continue;
    }
    result.push(item);
  }
  const appended = entries
    .filter((entry) => entry.item && entry.status !== 'deleted' && !projectIds.has(entry.id))
    .filter((entry) => entry.status === 'new' || entry.status === 'modified')
    .sort((a, b) => a.id.localeCompare(b.id));
  for (const entry of appended) {
    if (entry.item) result.push(effectiveDatabaseItem(entry, now));
  }
  return result;
}

export function resolveDatabase(
  projectDatabase: EditorDatabase,
  document: UserContentDocument | null,
): EditorDatabase {
  if (!document) return projectDatabase;
  const now = document.updatedAt || Date.now();
  return {
    schemaVersion: projectDatabase.schemaVersion,
    seedVersion: projectDatabase.seedVersion,
    updatedAt: now,
    lastMerge: projectDatabase.lastMerge,
    ingredients: resolveDatabaseCollection(projectDatabase.ingredients, document.ingredients ?? [], now) as EditorDatabase['ingredients'],
    equipment: resolveDatabaseCollection(projectDatabase.equipment, document.equipment ?? [], now) as EditorDatabase['equipment'],
    processing: resolveDatabaseCollection(projectDatabase.processing, document.processing ?? [], now) as EditorDatabase['processing'],
    units: resolveDatabaseCollection(projectDatabase.units, document.units ?? [], now) as EditorDatabase['units'],
    allergens: resolveDatabaseCollection(projectDatabase.allergens, document.allergens ?? [], now) as EditorDatabase['allergens'],
  };
}

function suffixItem<T extends { id: string }>(collection: UserContentCollection, item: T, suffix: string): T {
  if (collection === 'recipes') return { ...item, title: `${(item as unknown as Recipe).title} ${suffix}` };
  if (collection === 'units') return { ...item, label: `${(item as unknown as UnitItem).label} ${suffix}` };
  return { ...item, name: `${(item as unknown as { name: string }).name} ${suffix}` };
}

function nextDatabaseVariantId(baseId: string, usedIds: Set<string>): { id: string; suffix: string } {
  let index = 2;
  let id = `${baseId}-variante-${index}`;
  while (usedIds.has(id)) {
    index += 1;
    id = `${baseId}-variante-${index}`;
  }
  return { id, suffix: `(Variante ${index})` };
}

function nextRecipeVariant(
  baseRecipe: Recipe,
  usedIds: Set<string>,
  usedTitles: Set<string>,
  generateId: () => string = () => makeId('rezept'),
): { id: string; suffix: string } {
  let id = generateId();
  while (usedIds.has(id)) id = generateId();
  usedIds.add(id);
  let index = 2;
  let suffix = `(Variante ${index})`;
  while (usedTitles.has(`${baseRecipe.title} ${suffix}`)) {
    index += 1;
    suffix = `(Variante ${index})`;
  }
  usedTitles.add(`${baseRecipe.title} ${suffix}`);
  return { id, suffix };
}

function branchDatabaseEntry<T extends { id: string }>(
  collection: UserContentCollection,
  entry: UserContentEntry<T>,
  usedIds: Set<string>,
  now: number,
): UserContentEntry<T> {
  const { id, suffix } = nextDatabaseVariantId(entry.id, usedIds);
  usedIds.add(id);
  const item = entry.item ? { ...suffixItem(collection, entry.item, suffix), id } : undefined;
  return {
    id,
    status: 'new',
    updatedAt: now,
    branchedFrom: entry.id,
    ...(item ? { item } : {}),
  };
}

function branchRecipeEntry(
  entry: UserContentEntry<Recipe>,
  usedIds: Set<string>,
  usedTitles: Set<string>,
  now: number,
): UserContentEntry<Recipe> {
  const baseRecipe =
    entry.item ??
    ({
      id: entry.id,
      title: entry.id,
    } as Recipe);
  const { id, suffix } = nextRecipeVariant(baseRecipe, usedIds, usedTitles);
  const item = entry.item ? { ...suffixItem('recipes', entry.item, suffix), id } : undefined;
  return {
    id,
    status: 'new',
    updatedAt: now,
    branchedFrom: entry.id,
    ...(item ? { item } : {}),
  };
}

function projectItemCollections(
  project: Pick<ProjectContentData, 'recipes' | 'database'>,
): { recipes: Map<string, Recipe> } & Record<UserContentDatabaseCollection, Map<string, DatabaseCollectionItem>> {
  const result = {
    recipes: new Map(project.recipes.map((recipe) => [recipe.id, recipe])),
    ingredients: new Map<string, DatabaseCollectionItem>(
      project.database.ingredients.map((item) => [item.id, item]),
    ),
    equipment: new Map<string, DatabaseCollectionItem>(
      project.database.equipment.map((item) => [item.id, item]),
    ),
    processing: new Map<string, DatabaseCollectionItem>(
      project.database.processing.map((item) => [item.id, item]),
    ),
    units: new Map<string, DatabaseCollectionItem>(project.database.units.map((item) => [item.id, item])),
    allergens: new Map<string, DatabaseCollectionItem>(
      project.database.allergens.map((item) => [item.id, item]),
    ),
  };
  return result;
}

function countProjectChanges(
  oldHashes: Partial<Record<UserContentCollection, Record<string, string>>> | undefined,
  newHashes: Partial<Record<UserContentCollection, Record<string, string>>>,
): { added: number; updated: number } {
  let added = 0;
  let updated = 0;
  if (!oldHashes) return { added, updated };
  for (const collection of USER_CONTENT_COLLECTIONS) {
    const oldMap = oldHashes[collection];
    if (!oldMap) continue;
    const newMap = newHashes[collection] ?? {};
    for (const [id, nextHash] of Object.entries(newMap)) {
      const previous = oldMap[id];
      if (previous === undefined) added += 1;
      else if (previous !== nextHash) updated += 1;
    }
  }
  return { added, updated };
}

export interface ReconcileResult {
  document: UserContentDocument;
  summary: UserContentReconcileSummary;
  changed: boolean;
}

export function reconcileUserContent(
  project: Pick<ProjectContentData, 'recipes' | 'database' | 'manifest'>,
  inputDocument: UserContentDocument,
  now = Date.now(),
): ReconcileResult {
  const document = normalizeUserContentDocument(structuredClone(inputDocument));
  const projectMaps = projectItemCollections(project);
  const newHashes = buildProjectHashes(project);
  const projectChangeCounts = countProjectChanges(document.projectHashes, newHashes);
  const summary: UserContentReconcileSummary = {
    added: projectChangeCounts.added,
    updated: projectChangeCounts.updated,
    kept: 0,
    branched: [],
    removed: 0,
    at: now,
  };
  const details: string[] = [];

  const recipeUsedIds = new Set<string>([
    ...project.recipes.map((recipe) => recipe.id),
    ...document.recipes.map((entry) => entry.id),
  ]);
  const recipeUsedTitles = new Set<string>([
    ...project.recipes.map((recipe) => recipe.title),
    ...document.recipes
      .filter((entry) => entry.item)
      .map((entry) => entry.item!.title),
  ]);
  const nextRecipes: UserContentEntry<Recipe>[] = [];
  for (const entry of document.recipes) {
    if (entry.status === 'new') {
      if (projectMaps.recipes.has(entry.id)) {
        const branch = branchRecipeEntry(entry, recipeUsedIds, recipeUsedTitles, now);
        nextRecipes.push(branch);
        summary.branched.push(`recipes/${branch.id}`);
        details.push(`Rezept „${entry.item?.title ?? entry.id}“ zu neuer ID verzweigt.`);
        continue;
      }
      nextRecipes.push(entry);
      summary.kept += 1;
      continue;
    }
    if (entry.status === 'deleted') {
      if (projectMaps.recipes.has(entry.id)) {
        nextRecipes.push(entry);
        summary.kept += 1;
      } else {
        summary.removed += 1;
        details.push(`Verstecktes Rezept „${entry.id}“ existiert im Projekt nicht mehr.`);
      }
      continue;
    }
    const projectItem = projectMaps.recipes.get(entry.id);
    if (!entry.item) {
      summary.removed += 1;
      continue;
    }
    if (!projectItem) {
      const branch = branchRecipeEntry(entry, recipeUsedIds, recipeUsedTitles, now);
      nextRecipes.push(branch);
      summary.branched.push(`recipes/${branch.id}`);
      details.push(`Geändertes Rezept „${entry.item.title}“ zu neuer ID verzweigt.`);
      continue;
    }
    const currentSignature = recipeSignature(projectItem);
    if (!entry.baseSignature || entry.baseSignature === currentSignature) {
      nextRecipes.push({
        ...entry,
        baseSignature: currentSignature,
        baseVersion: project.manifest.seedVersion,
      });
      summary.kept += 1;
    } else {
      const branch = branchRecipeEntry(entry, recipeUsedIds, recipeUsedTitles, now);
      nextRecipes.push(branch);
      summary.branched.push(`recipes/${branch.id}`);
      details.push(`Rezept „${entry.item.title}“ wurde im Projekt geändert und als Variante verzweigt.`);
    }
  }
  document.recipes = nextRecipes;

  for (const collection of DATABASE_COLLECTIONS) {
    const projectMap = projectMaps[collection];
    const entries = document[collection] as UserContentEntry<DatabaseCollectionItem>[];
    const usedIds = new Set<string>([
      ...projectMap.keys(),
      ...entries.map((entry) => entry.id),
    ]);
    const nextEntries: UserContentEntry<DatabaseCollectionItem>[] = [];
    for (const entry of entries) {
      if (entry.status === 'new') {
        if (projectMap.has(entry.id)) {
          const branch = branchDatabaseEntry(collection, entry, usedIds, now);
          nextEntries.push(branch);
          summary.branched.push(`${collection}/${branch.id}`);
          details.push(`Eintrag „${entry.id}“ in ${collectionLabel(collection)} zu neuer ID verzweigt.`);
          continue;
        }
        nextEntries.push(entry);
        summary.kept += 1;
        continue;
      }
      if (entry.status === 'deleted') {
        if (projectMap.has(entry.id)) {
          nextEntries.push(entry);
          summary.kept += 1;
        } else {
          summary.removed += 1;
          details.push(`Versteckter Eintrag „${entry.id}“ in ${collectionLabel(collection)} existiert nicht mehr.`);
        }
        continue;
      }
      const projectItem = projectMap.get(entry.id);
      if (!entry.item) {
        summary.removed += 1;
        continue;
      }
      if (!projectItem) {
        const branch = branchDatabaseEntry(collection, entry, usedIds, now);
        nextEntries.push(branch);
        summary.branched.push(`${collection}/${branch.id}`);
        details.push(`Geänderter Eintrag „${entry.id}“ in ${collectionLabel(collection)} zu neuer ID verzweigt.`);
        continue;
      }
      const currentSignature = databaseItemSignature(projectItem);
      if (!entry.baseSignature || entry.baseSignature === currentSignature) {
        nextEntries.push({
          ...entry,
          baseSignature: currentSignature,
          baseVersion: project.manifest.seedVersion,
        });
        summary.kept += 1;
      } else {
        const branch = branchDatabaseEntry(collection, entry, usedIds, now);
        nextEntries.push(branch);
        summary.branched.push(`${collection}/${branch.id}`);
        details.push(
          `Eintrag „${entry.id}“ in ${collectionLabel(collection)} wurde im Projekt geändert und als Variante verzweigt.`,
        );
      }
    }
    (document[collection] as UserContentEntry<DatabaseCollectionItem>[]) = nextEntries;
  }

  if (details.length > 0) summary.details = details;

  const nextProjectVersion = projectVersionOf(project.manifest);
  const entriesChanged =
    stableStringify(projectEntriesState(inputDocument)) !== stableStringify(projectEntriesState(document));
  const hashesChanged = stableStringify(inputDocument.projectHashes ?? null) !== stableStringify(newHashes);
  const changed =
    entriesChanged ||
    hashesChanged ||
    inputDocument.projectVersion !== nextProjectVersion ||
    inputDocument.schemaVersion !== project.manifest.contentSchemaVersion;
  document.projectVersion = nextProjectVersion;
  document.projectHashes = newHashes;
  if (changed) {
    document.updatedAt = now;
    document.lastReconcile = summary;
  }
  return { document: changed ? document : inputDocument, summary, changed };
}

function projectEntriesState(document: UserContentDocument): Record<string, unknown> {
  return {
    recipes: document.recipes,
    ingredients: document.ingredients,
    equipment: document.equipment,
    processing: document.processing,
    units: document.units,
    allergens: document.allergens,
  };
}

export function discardIncompatibleUserContent(
  document: UserContentDocument,
  project: Pick<ProjectContentData, 'recipes' | 'database' | 'manifest'>,
  now = Date.now(),
): { document: UserContentDocument; summary: UserContentReconcileSummary } {
  const discarded = allUserContentEntries(document).length;
  const next = emptyUserContentDocument(project.manifest, now);
  next.projectHashes = buildProjectHashes(project);
  const summary: UserContentReconcileSummary = {
    added: 0,
    updated: 0,
    kept: 0,
    branched: [],
    removed: 0,
    discarded,
    details: discarded > 0 ? [`${discarded} inkompatible Änderung(en) verworfen.`] : undefined,
    at: now,
  };
  next.lastReconcile = summary;
  return { document: next, summary };
}

function entriesEqual(a: CollectionEntry, b: CollectionEntry, collection: UserContentCollection): boolean {
  if (a.id !== b.id || a.status !== b.status) return false;
  if (!a.item && !b.item) return true;
  if (!a.item || !b.item) return false;
  return itemContentSignature(collection, a.item) === itemContentSignature(collection, b.item);
}

export function mergeUserContentDocuments(
  local: UserContentDocument,
  imported: UserContentDocument,
  now = Date.now(),
): { document: UserContentDocument; summary: UserContentImportSummary } {
  const result = normalizeUserContentDocument(structuredClone(local));
  const summary: UserContentImportSummary = {
    added: 0,
    updated: 0,
    unchanged: 0,
    branched: [],
  };

  for (const collection of USER_CONTENT_COLLECTIONS) {
    const localEntries = entriesOf(result, collection) as CollectionEntry[];
    const importedEntries = entriesOf(imported, collection) as CollectionEntry[];
    const byId = new Map(localEntries.map((entry) => [entry.id, entry]));
    const usedIds = new Set<string>(localEntries.map((entry) => entry.id));
    const usedTitles = new Set<string>(
      localEntries
        .filter((entry) => entry.item && collection === 'recipes')
        .map((entry) => (entry.item as Recipe).title),
    );
    const appended: CollectionEntry[] = [];
    for (const incoming of importedEntries) {
      const existing = byId.get(incoming.id);
      if (!existing) {
        const nextEntry = structuredClone(incoming) as CollectionEntry;
        appended.push(nextEntry);
        byId.set(nextEntry.id, nextEntry);
        usedIds.add(nextEntry.id);
        if (nextEntry.item && collection === 'recipes') {
          usedTitles.add((nextEntry.item as Recipe).title);
        }
        summary.added += 1;
        continue;
      }
      if (entriesEqual(existing, incoming, collection)) {
        summary.unchanged += 1;
        continue;
      }
      const branch: CollectionEntry =
        collection === 'recipes'
          ? (branchRecipeEntry(incoming as UserContentEntry<Recipe>, usedIds, usedTitles, now) as CollectionEntry)
          : (branchDatabaseEntry(
              collection,
              incoming as UserContentEntry<DatabaseCollectionItem>,
              usedIds,
              now,
            ) as CollectionEntry);
      appended.push(branch);
      byId.set(branch.id, branch);
      summary.branched.push(`${collection}/${branch.id}`);
    }
    if (appended.length > 0) {
      (result[collection] as CollectionEntry[]) = [...localEntries, ...appended];
    }
  }
  result.updatedAt = now;
  return { document: result, summary };
}

export function exportUserContentPayload(document: UserContentDocument): UserContentExportPayload {
  return {
    format: USER_CONTENT_FORMAT,
    schemaVersion: document.schemaVersion,
    projectVersion: document.projectVersion,
    exportedAt: new Date().toISOString(),
    recipes: structuredClone(document.recipes),
    ingredients: structuredClone(document.ingredients),
    equipment: structuredClone(document.equipment),
    processing: structuredClone(document.processing),
    units: structuredClone(document.units),
    allergens: structuredClone(document.allergens),
  };
}

export function serializeUserContentDocument(document: UserContentDocument): string {
  return JSON.stringify(exportUserContentPayload(document), null, 2) + '\n';
}

function normalizeImportedEntry(
  collection: UserContentCollection,
  raw: unknown,
): CollectionEntry {
  if (!raw || typeof raw !== 'object') {
    throw new Error(`Ungültiger Eintrag in "${collection}".`);
  }
  const record = raw as Record<string, unknown>;
  const id = typeof record.id === 'string' ? record.id.trim() : '';
  if (!id) throw new Error(`Eintrag ohne ID in "${collection}".`);
  const status = record.status;
  if (status !== 'new' && status !== 'modified' && status !== 'deleted') {
    throw new Error(`Ungültiger Status für "${id}" in "${collection}".`);
  }
  const updatedAt = typeof record.updatedAt === 'number' ? record.updatedAt : Date.now();
  const baseSignature = typeof record.baseSignature === 'string' ? record.baseSignature : undefined;
  const baseVersion = typeof record.baseVersion === 'string' ? record.baseVersion : undefined;
  const branchedFrom = typeof record.branchedFrom === 'string' ? record.branchedFrom : undefined;
  if (status === 'deleted') {
    return {
      id,
      status,
      updatedAt,
      ...(baseSignature ? { baseSignature } : {}),
      ...(baseVersion ? { baseVersion } : {}),
      ...(branchedFrom ? { branchedFrom } : {}),
    } as CollectionEntry;
  }
  if (!record.item || typeof record.item !== 'object') {
    throw new Error(`Eintrag "${id}" in "${collection}" hat keinen Inhalt.`);
  }
  if (collection === 'recipes') {
    if (!isRecipeLike(record.item)) {
      throw new Error(`Ungültiges Rezept "${id}".`);
    }
    const item = normalizeImportedRecipe(record.item as Recipe);
    return {
      id,
      status,
      updatedAt,
      ...(baseSignature ? { baseSignature } : {}),
      ...(baseVersion ? { baseVersion } : {}),
      ...(branchedFrom ? { branchedFrom } : {}),
      item: { ...item, id },
    } as UserContentEntry<Recipe>;
  }
  const parsed = parseImportedDatabase({ [collection]: [record.item] });
  const normalized = (parsed[collection] as unknown[])[0];
  if (!normalized) {
    throw new Error(`Ungültiger Eintrag "${id}" in "${collection}".`);
  }
  const item = { ...(stripDatabaseMeta(normalized as DatabaseCollectionItem) as object), id } as DatabaseCollectionItem;
  return {
    id,
    status,
    updatedAt,
    ...(baseSignature ? { baseSignature } : {}),
    ...(baseVersion ? { baseVersion } : {}),
    ...(branchedFrom ? { branchedFrom } : {}),
    item,
  } as CollectionEntry;
}

export function parseImportedUserContent(
  input: unknown,
  expectedSchemaVersion = USER_CONTENT_SCHEMA_VERSION,
): UserContentDocument {
  let payload: unknown = input;
  if (typeof input === 'string') {
    try {
      payload = JSON.parse(input);
    } catch {
      throw new Error('Ungültiges JSON.');
    }
  }
  if (!payload || typeof payload !== 'object') {
    throw new Error('Ungültiges Dokument.');
  }
  const record = payload as Record<string, unknown>;
  if (record.format !== USER_CONTENT_FORMAT) {
    throw new Error(`Ungültiges Format: erwartet "${USER_CONTENT_FORMAT}".`);
  }
  if (typeof record.schemaVersion !== 'number' || !Number.isFinite(record.schemaVersion)) {
    throw new Error('Ungültige Schema-Version.');
  }
  if (record.schemaVersion !== expectedSchemaVersion) {
    throw new Error(
      `Inkompatible Schema-Version: ${record.schemaVersion} statt ${expectedSchemaVersion}.`,
    );
  }
  const document: UserContentDocument = {
    format: USER_CONTENT_FORMAT,
    schemaVersion: record.schemaVersion,
    projectVersion: typeof record.projectVersion === 'string' ? record.projectVersion : '',
    updatedAt: Date.now(),
    recipes: [],
    ingredients: [],
    equipment: [],
    processing: [],
    units: [],
    allergens: [],
  };
  for (const collection of USER_CONTENT_COLLECTIONS) {
    const rawEntries = record[collection];
    if (rawEntries === undefined) continue;
    if (!Array.isArray(rawEntries)) {
      throw new Error(`Ungültige Sammlung "${collection}".`);
    }
    const entries = rawEntries.map((entry) => normalizeImportedEntry(collection, entry));
    (document[collection] as CollectionEntry[]) = entries;
  }
  return document;
}

export function reconcileSummaryText(summary: UserContentReconcileSummary | undefined): string {
  if (!summary) return '';
  const parts = [
    `${summary.added} neu`,
    `${summary.updated} aktualisiert`,
    `${summary.kept} beibehalten`,
  ];
  if (summary.branched.length > 0) parts.push(`${summary.branched.length} verzweigt`);
  parts.push(`${summary.removed} entfernt`);
  if (summary.discarded) parts.push(`${summary.discarded} verworfen`);
  return parts.join(', ');
}

export function importSummaryText(summary: UserContentImportSummary): string {
  const parts = [`${summary.added} neu`, `${summary.unchanged} unverändert`];
  if (summary.branched.length > 0) parts.push(`${summary.branched.length} Konflikt(e) verzweigt`);
  return parts.join(', ');
}

export function collectionLabel(collection: UserContentCollection): string {
  const labels: Record<UserContentCollection, string> = {
    recipes: 'Rezepte',
    ingredients: 'Zutaten',
    equipment: 'Geräte',
    processing: 'Processings',
    units: 'Einheiten',
    allergens: 'Allergene',
  };
  return labels[collection];
}

export function collectionKindLabel(collection: UserContentCollection): string {
  const labels: Record<UserContentCollection, string> = {
    recipes: 'Rezept',
    ingredients: 'Zutat',
    equipment: 'Gerät',
    processing: 'Processing',
    units: 'Einheit',
    allergens: 'Allergen',
  };
  return labels[collection];
}

export function entryTitle(
  collection: UserContentCollection,
  entry: { id: string; item?: unknown },
  projectItem?: unknown,
): string {
  const resolve = (item: unknown): string => {
    if (!item || typeof item !== 'object') return '';
    const record = item as Record<string, unknown>;
    if (collection === 'recipes') return typeof record.title === 'string' ? record.title : '';
    if (collection === 'units') return typeof record.label === 'string' ? record.label : '';
    return typeof record.name === 'string' ? record.name : '';
  };
  return resolve(entry.item) || resolve(projectItem) || entry.id;
}

function editorDatabasePath(collection: UserContentCollection, id: string): string {
  return `/editor?bereich=datenbanken&sammlung=${collection}&eintrag=${encodeURIComponent(id)}`;
}

function recipeEditorPath(id: string): string {
  return `/editor?rezept=${encodeURIComponent(id)}`;
}

function recipeIngredientList(recipe: Recipe): { ingredient: NonNullable<Recipe['ingredients'][number]>; extra: boolean }[] {
  const list: { ingredient: NonNullable<Recipe['ingredients'][number]>; extra: boolean }[] = [];
  for (const ingredient of recipe.ingredients ?? []) list.push({ ingredient, extra: false });
  for (const slot of recipe.compiler?.slots ?? []) {
    for (const option of slot.options ?? []) {
      for (const ingredient of option.ingredients ?? []) list.push({ ingredient, extra: true });
    }
  }
  return list;
}

function recipePreparationTasks(recipe: Recipe): { task: NonNullable<Recipe['preparation'][number]>; extra: boolean }[] {
  const tasks: { task: NonNullable<Recipe['preparation'][number]>; extra: boolean }[] = [];
  for (const task of recipe.preparation ?? []) tasks.push({ task, extra: false });
  for (const slot of recipe.compiler?.slots ?? []) {
    for (const option of slot.options ?? []) {
      for (const task of option.preparation ?? []) tasks.push({ task, extra: true });
    }
  }
  return tasks;
}

function recipeEquipmentRefList(recipe: Recipe): { id: string; source: RecipeEquipment | string }[] {
  const refs: { id: string; source: RecipeEquipment | string }[] = [];
  for (const item of recipe.equipment ?? []) refs.push({ id: item.id, source: item });
  for (const step of recipe.steps ?? []) {
    for (const id of step.equipmentIds ?? []) refs.push({ id, source: id });
    for (const key of Object.keys(step.variants ?? {})) refs.push({ id: key, source: key });
    for (const variant of Object.values(step.variants ?? {})) {
      for (const id of variant.equipmentIds ?? []) refs.push({ id, source: id });
    }
  }
  for (const key of Object.keys(recipe.flowVariants ?? {})) refs.push({ id: key, source: key });
  for (const flowVariant of Object.values(recipe.flowVariants ?? {})) {
    for (const id of flowVariant.replacesEquipmentIds ?? []) refs.push({ id, source: id });
    for (const step of flowVariant.steps ?? []) {
      for (const id of step.equipmentIds ?? []) refs.push({ id, source: id });
    }
  }
  for (const task of recipe.preparation ?? []) {
    for (const id of task.equipmentIds ?? []) refs.push({ id, source: id });
    for (const subtask of task.subtasks ?? []) {
      for (const id of subtask.equipmentIds ?? []) refs.push({ id, source: id });
    }
  }
  for (const slot of recipe.compiler?.slots ?? []) {
    for (const option of slot.options ?? []) {
      for (const item of option.equipment ?? []) refs.push({ id: item.id, source: item });
      for (const step of option.steps ?? []) {
        for (const id of step.equipmentIds ?? []) refs.push({ id, source: id });
        for (const key of Object.keys(step.variants ?? {})) refs.push({ id: key, source: key });
      }
      for (const task of option.preparation ?? []) {
        for (const id of task.equipmentIds ?? []) refs.push({ id, source: id });
        for (const subtask of task.subtasks ?? []) {
          for (const id of subtask.equipmentIds ?? []) refs.push({ id, source: id });
        }
      }
    }
  }
  return refs;
}

function databaseItemTitle(collection: UserContentDatabaseCollection, item: DatabaseCollectionItem): string {
  if (collection === 'units') return (item as UnitItem).label || item.id;
  return (item as { name?: string }).name || item.id;
}

export function findReferences(
  collection: UserContentCollection,
  id: string,
  effectiveRecipes: Recipe[],
  effectiveDatabase: EditorDatabase,
  menus: Menu[] = [],
): UserContentReference[] {
  const references: UserContentReference[] = [];
  const seen = new Set<string>();
  const add = (reference: UserContentReference) => {
    const key = `${reference.kind}:${reference.id}:${reference.detail}`;
    if (seen.has(key)) return;
    seen.add(key);
    references.push(reference);
  };
  const databaseRef = (
    refCollection: UserContentDatabaseCollection,
    item: DatabaseCollectionItem,
    detail: string,
  ) => {
    add({
      kind: refCollection === 'ingredients' ? 'ingredient' : refCollection === 'equipment' ? 'equipment' : refCollection === 'processing' ? 'processing' : refCollection === 'units' ? 'unit' : 'allergen',
      id: item.id,
      title: databaseItemTitle(refCollection, item),
      detail,
      path: editorDatabasePath(refCollection, item.id),
    });
  };
  const recipeRef = (recipe: Recipe, detail: string) => {
    add({
      kind: 'recipe',
      id: recipe.id,
      title: recipe.title || recipe.id,
      detail,
      path: recipeEditorPath(recipe.id),
    });
  };

  if (collection === 'recipes') {
    for (const recipe of effectiveRecipes) {
      if (recipe.id === id) continue;
      if ((recipe.relatedRecipeIds ?? []).includes(id)) recipeRef(recipe, 'Ähnliches Rezept');
      if (recipeIngredientList(recipe).some(({ ingredient }) => ingredient.subRecipeId === id)) {
        recipeRef(recipe, 'Basisrezept in Zutaten');
      }
    }
    for (const menu of menus) {
      for (const course of menu.courses ?? []) {
        if ((course.entries ?? []).some((entry) => entry.recipeId === id)) {
          add({
            kind: 'menu',
            id: menu.id,
            title: menu.name || menu.id,
            detail: `Menü · ${course.title || 'Gang'}`,
            path: `/menue/${encodeURIComponent(menu.id)}`,
          });
        }
      }
    }
    return references;
  }

  if (collection === 'ingredients') {
    for (const recipe of effectiveRecipes) {
      if (recipeIngredientList(recipe).some(({ ingredient }) => ingredient.catalogId === id)) {
        recipeRef(recipe, 'Zutat in Rezept');
      }
    }
    for (const item of effectiveDatabase.ingredients) {
      if (item.id === id) continue;
      if ((item.similarIds ?? []).includes(id) || (item.replacesIds ?? []).includes(id)) {
        databaseRef('ingredients', item, 'Zutat-Relation');
      }
    }
    return references;
  }

  if (collection === 'equipment') {
    for (const recipe of effectiveRecipes) {
      if (recipeEquipmentRefList(recipe).some((ref) => ref.id === id)) {
        recipeRef(recipe, 'Gerät in Rezept');
      }
    }
    for (const item of effectiveDatabase.equipment) {
      if (item.id === id) continue;
      if (
        (item.similarIds ?? []).includes(id) ||
        (item.replacesIds ?? []).includes(id) ||
        (item.autoReplacesIds ?? []).includes(id) ||
        (item.contextualReplaces ?? []).some((rule) => rule.id === id)
      ) {
        databaseRef('equipment', item, 'Geräte-Relation');
      }
    }
    return references;
  }

  if (collection === 'processing') {
    for (const item of effectiveDatabase.equipment) {
      if ((item.processingIds ?? []).includes(id)) {
        databaseRef('equipment', item, 'Mögliche Verarbeitung');
      }
    }
    for (const recipe of effectiveRecipes) {
      const used = recipePreparationTasks(recipe).some(({ task }) =>
        (task.subtasks ?? []).some((subtask) => (subtask.processings ?? []).includes(id)),
      );
      if (used) recipeRef(recipe, 'Processing in Vorbereitung');
    }
    return references;
  }

  if (collection === 'units') {
    const unit = effectiveDatabase.units.find((entry) => entry.id === id);
    const label = unit?.label;
    if (!label) return references;
    for (const recipe of effectiveRecipes) {
      if (recipeIngredientList(recipe).some(({ ingredient }) => ingredient.unit === label)) {
        recipeRef(recipe, 'Einheit in Zutaten');
      }
    }
    for (const item of effectiveDatabase.ingredients) {
      if (item.defaultUnit === label) databaseRef('ingredients', item, 'Standard-Einheit');
    }
    return references;
  }

  if (collection === 'allergens') {
    for (const recipe of effectiveRecipes) {
      if (recipeIngredientList(recipe).some(({ ingredient }) => (ingredient.allergenIds ?? []).includes(id))) {
        recipeRef(recipe, 'Allergen in Zutaten');
      }
    }
    for (const item of effectiveDatabase.ingredients) {
      if ((item.allergenIds ?? []).includes(id)) databaseRef('ingredients', item, 'Allergen-Tag');
    }
    return references;
  }

  return references;
}

export function discardSummaryText(summary: UserContentReconcileSummary | undefined): string {
  return reconcileSummaryText(summary);
}

let projectContentPromise: Promise<ProjectContentData> | null = null;

export function loadProjectContent(): Promise<ProjectContentData> {
  if (!projectContentPromise) {
    projectContentPromise = (async () => {
      const [recipes, seed] = await Promise.all([loadRecipes(), loadSeedDatabase()]);
      const manifest: ProjectManifest = {
        seedVersion: seed.seedVersion,
        schemaVersion: seed.schemaVersion,
        contentSchemaVersion: seed.contentSchemaVersion,
        recipesVersion: seed.recipesVersion,
      };
      return { recipes, database: seed.database, manifest };
    })();
  }
  return projectContentPromise;
}

let snapshot: UserContentSnapshot = {
  revision: 0,
  document: null,
  statuses: new Map(),
  conflict: null,
  conflictDialogOpen: false,
};
const listeners = new Set<() => void>();

function publishSnapshot(next: Partial<UserContentSnapshot>): void {
  snapshot = {
    ...snapshot,
    ...next,
    revision: snapshot.revision + 1,
  };
  listeners.forEach((listener) => listener());
}

export function subscribeUserContent(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getUserContentSnapshot(): UserContentSnapshot {
  return snapshot;
}

function setSnapshotDocument(document: UserContentDocument): void {
  publishSnapshot({
    document,
    statuses: userContentStatusMap(document),
  });
}

function setConflict(conflict: UserContentConflictState | null, dialogOpen = Boolean(conflict)): void {
  publishSnapshot({
    conflict,
    conflictDialogOpen: dialogOpen,
  });
}

export function setConflictDialogOpen(open: boolean): void {
  if (snapshot.conflictDialogOpen === open) return;
  publishSnapshot({ conflictDialogOpen: open });
}

function dispatchEvent(name: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(name));
  }
}

function dispatchUserContentChanged(): void {
  dispatchEvent(USER_CONTENT_CHANGED_EVENT);
  dispatchEvent(LEGACY_DATABASE_CHANGED_EVENT);
}

let mutationQueue: Promise<void> = Promise.resolve();

function enqueueMutation<T>(task: () => Promise<T>): Promise<T> {
  const result = mutationQueue.then(task, task);
  mutationQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

let prepared = false;
let preparePromise: Promise<UserContentDocument> | null = null;
let recipesCache: { revision: number; recipes: Recipe[] } | null = null;
let databaseCache: { revision: number; database: EditorDatabase } | null = null;
let equipmentCatalogCache: { revision: number; catalog: EquipmentCatalog } | null = null;

export async function prepareUserContent(force = false): Promise<UserContentDocument> {
  if (!force && prepared && snapshot.document) return snapshot.document;
  if (preparePromise) return preparePromise;
  preparePromise = (async () => {
    const project = await loadProjectContent();
    let document = await getUserContentEntry<UserContentDocument>(USER_CONTENT_KEY);
    let created = false;
    if (!document) {
      const legacy = await getEditorDatabaseEntry<EditorDatabase>('main');
      document = migrateLegacyDatabaseToUserContent(legacy, project, Date.now());
      created = true;
    } else {
      document = normalizeUserContentDocument(document);
    }
    if (!isSchemaCompatible(document, project.manifest)) {
      setSnapshotDocument(document);
      setConflict(
        {
          document,
          manifest: project.manifest,
          affected: allUserContentEntries(document).length,
        },
        true,
      );
      prepared = true;
      return document;
    }
    if (snapshot.conflict) setConflict(null, false);
    if (created) {
      await putUserContentEntry(USER_CONTENT_KEY, document);
    }
    const { document: reconciled, changed } = reconcileUserContent(project, document, Date.now());
    if (changed) {
      document = reconciled;
      await putUserContentEntry(USER_CONTENT_KEY, document);
    }
    setSnapshotDocument(document);
    prepared = true;
    if (changed && !created) dispatchUserContentChanged();
    return document;
  })();
  try {
    return await preparePromise;
  } finally {
    preparePromise = null;
  }
}

function guardWritable(document: UserContentDocument, project: ProjectContentData): void {
  if (!isSchemaCompatible(document, project.manifest)) {
    throw new Error(
      'Inkompatible Änderungen: Bitte bestätige zuerst das Verwerfen der alten Änderungen im Dialog.',
    );
  }
}

async function writeDocument(document: UserContentDocument): Promise<UserContentDocument> {
  const next = { ...document, updatedAt: Date.now() };
  await putUserContentEntry(USER_CONTENT_KEY, next);
  setSnapshotDocument(next);
  dispatchUserContentChanged();
  return next;
}

export async function loadEffectiveRecipes(): Promise<Recipe[]> {
  const document = await prepareUserContent();
  const project = await loadProjectContent();
  if (recipesCache && recipesCache.revision === snapshot.revision) return recipesCache.recipes;
  const compatible = isSchemaCompatible(document, project.manifest);
  const recipes = resolveRecipes(project.recipes, compatible ? document : null);
  recipesCache = { revision: snapshot.revision, recipes };
  return recipes;
}

export async function loadEffectiveEditorDatabase(): Promise<EditorDatabase> {
  const document = await prepareUserContent();
  const project = await loadProjectContent();
  if (databaseCache && databaseCache.revision === snapshot.revision) return databaseCache.database;
  const compatible = isSchemaCompatible(document, project.manifest);
  const database = resolveDatabase(project.database, compatible ? document : null);
  databaseCache = { revision: snapshot.revision, database };
  return database;
}

export async function loadEffectiveEquipment(): Promise<EquipmentItem[]> {
  const database = await loadEffectiveEditorDatabase();
  return database.equipment;
}

export async function loadEffectiveEquipmentCatalog(): Promise<EquipmentCatalog> {
  const projectCatalog = await loadEquipmentCatalog();
  const document = await prepareUserContent();
  const project = await loadProjectContent();
  if (equipmentCatalogCache && equipmentCatalogCache.revision === snapshot.revision) {
    return equipmentCatalogCache.catalog;
  }
  const compatible = isSchemaCompatible(document, project.manifest);
  const database = resolveDatabase(project.database, compatible ? document : null);
  const catalog: EquipmentCatalog = {
    ...projectCatalog,
    equipment: database.equipment,
  };
  equipmentCatalogCache = { revision: snapshot.revision, catalog };
  return catalog;
}

function normalizeRuntimeDatabaseItem(
  collection: UserContentDatabaseCollection,
  item: Record<string, unknown>,
): DatabaseCollectionItem {
  const stripped = stripDatabaseMeta(item) as Record<string, unknown>;
  const id = typeof stripped.id === 'string' ? stripped.id : '';
  if (!id) throw new Error('Ungültiger Eintrag.');
  try {
    const parsed = parseImportedDatabase({ [collection]: [{ ...stripped, id }] });
    const normalized = (parsed[collection] as unknown[])[0];
    if (normalized) {
      return { ...(stripDatabaseMeta(normalized as DatabaseCollectionItem) as object), id } as DatabaseCollectionItem;
    }
  } catch {
    // fall through to the lenient copy below
  }
  return { ...stripped, id } as DatabaseCollectionItem;
}

export function applyRecipeToUserContent(recipe: Recipe): Promise<UserContentEntry<Recipe>> {
  return enqueueMutation(async () => {
    const document = await prepareUserContent();
    const project = await loadProjectContent();
    guardWritable(document, project);
    const normalized = normalizeImportedRecipe(recipe);
    const projectItem = project.recipes.find((entry) => entry.id === normalized.id);
    const existing = document.recipes.find((entry) => entry.id === normalized.id);
    const entry: UserContentEntry<Recipe> = {
      id: normalized.id,
      status: projectItem ? 'modified' : 'new',
      updatedAt: Date.now(),
      ...(projectItem
        ? {
            baseSignature: recipeSignature(projectItem),
            baseVersion: project.manifest.seedVersion,
          }
        : {}),
      ...(existing?.branchedFrom ? { branchedFrom: existing.branchedFrom } : {}),
      item: normalized,
    };
    const nextRecipes = document.recipes.some((item) => item.id === entry.id)
      ? document.recipes.map((item) => (item.id === entry.id ? entry : item))
      : [...document.recipes, entry];
    await writeDocument({ ...document, recipes: nextRecipes });
    return entry;
  });
}

export function applyDatabaseItemToUserContent<C extends UserContentDatabaseCollection>(
  collection: C,
  item: Record<string, unknown>,
): Promise<UserContentEntry<DatabaseCollectionItem>> {
  return enqueueMutation(async () => {
    const document = await prepareUserContent();
    const project = await loadProjectContent();
    guardWritable(document, project);
    const normalized = normalizeRuntimeDatabaseItem(collection, item);
    const projectItem = (project.database[collection] as DatabaseCollectionItem[]).find(
      (entry) => entry.id === normalized.id,
    );
    const existing = (document[collection] as UserContentEntry<DatabaseCollectionItem>[]).find(
      (entry) => entry.id === normalized.id,
    );
    const entry: UserContentEntry<DatabaseCollectionItem> = {
      id: normalized.id,
      status: projectItem ? 'modified' : 'new',
      updatedAt: Date.now(),
      ...(projectItem
        ? {
            baseSignature: databaseItemSignature(projectItem),
            baseVersion: project.manifest.seedVersion,
          }
        : {}),
      ...(existing?.branchedFrom ? { branchedFrom: existing.branchedFrom } : {}),
      item: normalized,
    };
    const current = document[collection] as UserContentEntry<DatabaseCollectionItem>[];
    const nextCollection = current.some((item) => item.id === entry.id)
      ? current.map((item) => (item.id === entry.id ? entry : item))
      : [...current, entry];
    await writeDocument({
      ...document,
      [collection]: nextCollection,
    } as UserContentDocument);
    return entry;
  });
}

export function revertUserContentOverride(
  collection: UserContentCollection,
  id: string,
): Promise<boolean> {
  return enqueueMutation(async () => {
    const document = await prepareUserContent();
    const project = await loadProjectContent();
    guardWritable(document, project);
    const entries = entriesOf(document, collection);
    const entry = entries.find((item) => item.id === id);
    if (!entry || entry.status !== 'modified') return false;
    const nextEntries = entries.filter((item) => item.id !== id);
    await writeDocument({
      ...document,
      [collection]: nextEntries,
    } as UserContentDocument);
    return true;
  });
}

export function restoreUserContentItem(
  collection: UserContentCollection,
  id: string,
): Promise<boolean> {
  return enqueueMutation(async () => {
    const document = await prepareUserContent();
    const project = await loadProjectContent();
    guardWritable(document, project);
    const entries = entriesOf(document, collection);
    const entry = entries.find((item) => item.id === id);
    if (!entry || entry.status !== 'deleted') return false;
    const nextEntries = entries.filter((item) => item.id !== id);
    await writeDocument({
      ...document,
      [collection]: nextEntries,
    } as UserContentDocument);
    return true;
  });
}

export function deleteUserContentItem(
  collection: UserContentCollection,
  id: string,
): Promise<UserContentDeleteResult> {
  return enqueueMutation(async () => {
    const document = await prepareUserContent();
    const project = await loadProjectContent();
    guardWritable(document, project);
    const entries = entriesOf(document, collection);
    const existing = entries.find((item) => item.id === id);
    const projectExists =
      collection === 'recipes'
        ? project.recipes.some((recipe) => recipe.id === id)
        : (project.database[collection] as { id: string }[]).some((item) => item.id === id);

    if (existing?.status === 'deleted') {
      return { ok: false, action: 'none', references: [] };
    }
    if (existing?.status === 'modified') {
      const nextEntries = entries.filter((item) => item.id !== id);
      await writeDocument({ ...document, [collection]: nextEntries } as UserContentDocument);
      return { ok: true, action: 'reverted', references: [] };
    }

    const references = await findReferencesForEffective(collection, id, document, project);
    if (references.length > 0) {
      return { ok: false, action: existing?.status === 'new' ? 'removed' : 'hidden', references };
    }

    if (existing?.status === 'new') {
      const nextEntries = entries.filter((item) => item.id !== id);
      await writeDocument({ ...document, [collection]: nextEntries } as UserContentDocument);
      return { ok: true, action: 'removed', references: [] };
    }
    if (projectExists) {
      const entry: CollectionEntry = {
        id,
        status: 'deleted',
        updatedAt: Date.now(),
        baseVersion: project.manifest.seedVersion,
      } as CollectionEntry;
      await writeDocument({
        ...document,
        [collection]: [...entries, entry],
      } as UserContentDocument);
      return { ok: true, action: 'hidden', references: [] };
    }
    return { ok: false, action: 'none', references: [] };
  });
}

async function findReferencesForEffective(
  collection: UserContentCollection,
  id: string,
  document: UserContentDocument,
  project: ProjectContentData,
): Promise<UserContentReference[]> {
  const effectiveRecipes = resolveRecipes(project.recipes, document);
  const effectiveDatabase = resolveDatabase(project.database, document);
  const menus = await listMenus();
  return findReferences(collection, id, effectiveRecipes, effectiveDatabase, menus);
}

export async function checkUserContentReferences(
  collection: UserContentCollection,
  id: string,
): Promise<UserContentReference[]> {
  const document = await prepareUserContent();
  const project = await loadProjectContent();
  return findReferencesForEffective(collection, id, document, project);
}

export function reconcileUserContentNow(): Promise<UserContentReconcileSummary> {
  return enqueueMutation(async () => {
    const document = await prepareUserContent();
    const project = await loadProjectContent();
    guardWritable(document, project);
    const { document: reconciled, summary } = reconcileUserContent(project, document, Date.now());
    const next: UserContentDocument = {
      ...reconciled,
      lastReconcile: summary,
      updatedAt: Date.now(),
    };
    await writeDocument(next);
    return summary;
  });
}

export function confirmUserContentSchemaConflict(): Promise<UserContentReconcileSummary | null> {
  return enqueueMutation(async () => {
    const project = await loadProjectContent();
    const document = snapshot.document ?? (await getUserContentEntry<UserContentDocument>(USER_CONTENT_KEY));
    if (!document || isSchemaCompatible(document, project.manifest)) {
      setConflict(null, false);
      return null;
    }
    const { document: next, summary } = discardIncompatibleUserContent(document, project, Date.now());
    prepared = true;
    await writeDocument(next);
    setConflict(null, false);
    return summary;
  });
}

export function importUserContentJson(input: string | unknown): Promise<{
  summary: UserContentImportSummary;
  reconciliation: UserContentReconcileSummary;
}> {
  return enqueueMutation(async () => {
    const document = await prepareUserContent();
    const project = await loadProjectContent();
    guardWritable(document, project);
    const imported = parseImportedUserContent(input, project.manifest.contentSchemaVersion);
    const { document: merged, summary } = mergeUserContentDocuments(document, imported, Date.now());
    const { document: reconciled, summary: reconciliation, changed } = reconcileUserContent(
      project,
      merged,
      Date.now(),
    );
    const next = changed ? { ...reconciled, lastReconcile: reconciliation } : merged;
    await writeDocument(next);
    return { summary, reconciliation };
  });
}

export async function userContentExportJson(): Promise<string> {
  const document = await prepareUserContent();
  return serializeUserContentDocument(document);
}

export function downloadUserContentExport(userContentDocument: UserContentDocument): void {
  const json = serializeUserContentDocument(userContentDocument);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement('a');
  link.href = url;
  link.download = `kochcraft-aenderungen-${new Date().toISOString().slice(0, 10)}.json`;
  window.document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadCurrentUserContent(): Promise<void> {
  const document = await prepareUserContent();
  downloadUserContentExport(document);
}

export function mergeImportedEditorDatabase(
  incoming: EditorDatabase,
): Promise<UserContentImportSummary> {
  return enqueueMutation(async () => {
    const document = await prepareUserContent();
    const project = await loadProjectContent();
    guardWritable(document, project);
    const importedEntries: Record<UserContentCollection, CollectionEntry[]> = {
      recipes: [],
      ingredients: [],
      equipment: [],
      processing: [],
      units: [],
      allergens: [],
    };
    for (const collection of DATABASE_COLLECTIONS) {
      const projectMap = new Map(
        (project.database[collection] as (DatabaseCollectionItem & { origin?: string; modified?: boolean })[]).map(
          (item) => [item.id, item],
        ),
      );
      const list = Array.isArray(incoming[collection])
        ? (incoming[collection] as (DatabaseCollectionItem & {
            updatedAt?: number;
            origin?: string;
            modified?: boolean;
            branchedFrom?: string;
          })[])
        : [];
      for (const item of list) {
        if (!item || typeof item.id !== 'string' || !item.id) continue;
        const stripped = stripDatabaseMeta(item) as DatabaseCollectionItem;
        const projectItem = projectMap.get(item.id);
        if (projectItem) {
          if (databaseItemSignature(projectItem) === databaseItemSignature(stripped)) continue;
          importedEntries[collection].push({
            id: item.id,
            status: 'modified',
            updatedAt: Date.now(),
            baseSignature: databaseItemSignature(projectItem),
            baseVersion: project.manifest.seedVersion,
            item: stripped,
          } as CollectionEntry);
        } else {
          importedEntries[collection].push({
            id: item.id,
            status: 'new',
            updatedAt: Date.now(),
            branchedFrom: item.branchedFrom,
            item: stripped,
          } as CollectionEntry);
        }
      }
    }
    const importedDoc: UserContentDocument = {
      format: USER_CONTENT_FORMAT,
      schemaVersion: document.schemaVersion,
      projectVersion: document.projectVersion,
      updatedAt: Date.now(),
      recipes: [],
      ingredients: importedEntries.ingredients as UserContentEntry<IngredientCatalogItem>[],
      equipment: importedEntries.equipment as UserContentEntry<EquipmentItem>[],
      processing: importedEntries.processing as UserContentEntry<ProcessingItem>[],
      units: importedEntries.units as UserContentEntry<UnitItem>[],
      allergens: importedEntries.allergens as UserContentEntry<AllergenItem>[],
    };
    const { document: merged, summary } = mergeUserContentDocuments(document, importedDoc, Date.now());
    await writeDocument(merged);
    return summary;
  });
}

export function userContentItemCollection(
  collection: EditorCollection,
): UserContentDatabaseCollection {
  return collection;
}

export function seasonTagLabel(tag: SeasonTag): string {
  return tag === 'all' ? 'Ganzjährig' : tag;
}

export type { CollectionEntry };
