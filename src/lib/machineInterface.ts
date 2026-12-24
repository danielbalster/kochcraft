import { deleteRecipeDraft, getRecipeDraft, listRecipeDrafts, putRecipeDraft } from './db';
import {
  DATABASE_FORMAT,
  exportDatabasePayload,
  newCollectionItemId,
  parseImportedDatabase,
  serializeEditorDatabase,
} from './editorDatabase';
import { filterRecipesByDiet, ingredientMatchesDiet, normalizeDietFlags } from './dietary';
import { createDraftFromRecipe, createEmptyRecipe, normalizeImportedRecipe, type RecipeDraft } from './recipeEditor';
import { loadStoredDietaryFilters, storeDietaryFilters } from './useDietaryFilters';
import { validateRecipe, type ValidationIssue } from './recipeValidation';
import { normalizeText, recipeCategories, recipeMatchesCategory, searchRecipes } from './recipes';
import {
  DATABASE_COLLECTIONS,
  LEGACY_DATABASE_CHANGED_EVENT,
  USER_CONTENT_CHANGED_EVENT,
  USER_CONTENT_FORMAT,
  applyDatabaseItemToUserContent,
  applyRecipeToUserContent,
  checkUserContentReferences,
  deleteUserContentItem,
  entriesOf,
  importUserContentJson,
  loadEffectiveEditorDatabase,
  loadEffectiveRecipes,
  mergeImportedEditorDatabase,
  prepareUserContent,
  reconcileUserContentNow,
  restoreUserContentItem,
  revertUserContentOverride,
  serializeUserContentDocument,
  type UserContentImportSummary,
} from './userContent';
import type {
  DietFlagKey,
  EditorCollection,
  EditorDatabase,
  MergeSummary,
  Recipe,
  UserContentCollection,
  UserContentDatabaseCollection,
  UserContentDocument,
  UserContentEntry,
  UserContentReconcileSummary,
  UserContentReference,
  UserContentStatus,
} from './types';

export const DATABASE_CHANGED_EVENT = LEGACY_DATABASE_CHANGED_EVENT;
export const DRAFTS_CHANGED_EVENT = 'kochcraft:drafts-changed';
export const USER_CONTENT_EVENT = USER_CONTENT_CHANGED_EVENT;

export interface RecipeSearchFilter {
  search?: string;
  category?: string;
  tag?: string;
  dietary?: DietFlagKey[];
}

export interface DatabaseListOptions {
  dietary?: DietFlagKey[];
}

export interface UserContentListedEntry {
  collection: UserContentCollection;
  id: string;
  status: UserContentStatus;
  updatedAt: number;
  baseSignature?: string;
  baseVersion?: string;
  branchedFrom?: string;
  item?: unknown;
}

export interface KochcraftUserContentApi {
  get(): Promise<UserContentDocument>;
  list(collection?: UserContentCollection): Promise<UserContentListedEntry[]>;
  exportJson(): Promise<string>;
  importJson(json: string | unknown): Promise<{
    summary: UserContentImportSummary;
    reconciliation: UserContentReconcileSummary;
  }>;
  reconcile(): Promise<UserContentReconcileSummary>;
  applyRecipe(recipe: Recipe): Promise<UserContentEntry<Recipe>>;
  applyDatabaseItem(
    collection: UserContentDatabaseCollection,
    item: Record<string, unknown>,
  ): Promise<unknown>;
  deleteItem(collection: UserContentCollection, id: string): Promise<{
    ok: boolean;
    action: 'removed' | 'reverted' | 'hidden' | 'none';
    references: UserContentReference[];
  }>;
  revert(collection: UserContentCollection, id: string): Promise<boolean>;
  restore(collection: UserContentCollection, id: string): Promise<boolean>;
  checkReferences(collection: UserContentCollection, id: string): Promise<UserContentReference[]>;
}

export interface KochcraftMachineApi {
  version: string;
  help(): string[];
  database: {
    get(): Promise<EditorDatabase>;
    exportJson(): Promise<string>;
    importJson(json: string): Promise<MergeSummary>;
    merge(data: unknown): Promise<MergeSummary>;
    list(collection: EditorCollection, options?: DatabaseListOptions): Promise<unknown[]>;
    upsert(collection: EditorCollection, item: Record<string, unknown>): Promise<unknown>;
    remove(collection: EditorCollection, id: string): Promise<boolean>;
  };
  recipes: {
    list(filter?: RecipeSearchFilter): Promise<Recipe[]>;
    get(id: string): Promise<Recipe | null>;
  };
  filters: {
    get(): Promise<DietFlagKey[]>;
    set(flags: DietFlagKey[]): Promise<DietFlagKey[]>;
    clear(): Promise<DietFlagKey[]>;
  };
  drafts: {
    list(): Promise<RecipeDraft[]>;
    get(id: string): Promise<RecipeDraft | null>;
    save(draft: RecipeDraft): Promise<RecipeDraft>;
    create(recipe?: Partial<Recipe>): Promise<RecipeDraft>;
    delete(id: string): Promise<void>;
    exportJson(id: string): Promise<string>;
  };
  userContent: KochcraftUserContentApi;
  validate(recipe: Recipe): Promise<ValidationIssue[]>;
}

function notifyDraftsChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DRAFTS_CHANGED_EVENT));
  }
}

function normalizeDraft(draft: RecipeDraft): RecipeDraft {
  const recipe = draft.recipe;
  if (!recipe || !Array.isArray(recipe.ingredients) || !Array.isArray(recipe.steps)) {
    throw new Error('Ungültiger Entwurf.');
  }
  return {
    ...draft,
    recipe: normalizeImportedRecipe(recipe),
    recipeId: recipe.id || draft.recipeId || draft.id,
    updatedAt: Date.now(),
    images: Array.isArray(draft.images) ? draft.images : [],
  };
}

function mergeSummaryFromImport(summary: UserContentImportSummary): MergeSummary {
  return {
    added: summary.added,
    updated: summary.updated,
    unchanged: summary.unchanged,
    branched: summary.branched,
  };
}

export function createMachineInterface(): KochcraftMachineApi {
  const api: KochcraftMachineApi = {
    version: '1.1.0',
    help() {
      return [
        'Kochcraft machine interface (window.kochcraft)',
        'All methods return Promises. All data is stored in IndexedDB.',
        'database.get() -> effective editor database { ingredients, equipment, processing, units, allergens } (project + user content)',
        'database.exportJson() -> serialized JSON (format: kochcraft-editor-database)',
        'database.importJson(json) / database.merge(data) -> merge into user content with conflict branching, returns MergeSummary',
        'database.list(collection, { dietary? }) -> effective items of ingredients | equipment | processing | units | allergens; dietary strictly filters ingredients',
        'database.upsert(collection, item) -> writes a user entry (new or override); ingredients accept vegan/vegetarian/halal/kosher booleans, allergenIds, similarIds, replacesIds; equipment accepts type, variations, hygiene, heatUpMinutes, similarIds, replacesIds, processingIds',
        'database.remove(collection, id) -> reference-protected delete/hide or revert override, returns boolean',
        'recipes.list({ search, category, tag, dietary? }) -> effective catalog recipes (category = id or label; dietary = vegan | vegetarian | halal | kosher, strict)',
        'recipes.get(id) -> effective catalog recipe',
        'filters.get() / set([...]) / clear() -> persisted global dietary filter (vegan, vegetarian, halal, kosher)',
        'drafts.list() / get(id) / save(draft) / create(partialRecipe) / delete(id) / exportJson(id)',
        'validate(recipe) -> German validation issues',
        'userContent.get() -> full user content document (new, modified and deleted entries for recipes and databases)',
        'userContent.list(collection?) -> user content entries with collection and status',
        'userContent.applyRecipe(recipe) -> applies a recipe as new user recipe or as override when the id exists in the project',
        'userContent.applyDatabaseItem(collection, item) -> creates or overrides a database item',
        'userContent.deleteItem(collection, id) / revert(collection, id) / restore(collection, id) / checkReferences(collection, id)',
        'userContent.reconcile() -> compares project master data with the user content layer and branches conflicts, returns German-summary fields',
        'userContent.exportJson() / importJson(json) -> portable user content document with embedded media, merge with branch-on-conflict',
        `User content import/export format: ${USER_CONTENT_FORMAT}`,
        `Database import/export format: ${DATABASE_FORMAT}`,
      ];
    },
    database: {
      async get() {
        return loadEffectiveEditorDatabase();
      },
      async exportJson() {
        const database = await loadEffectiveEditorDatabase();
        return serializeEditorDatabase(database);
      },
      async importJson(json: string) {
        return api.database.merge(JSON.parse(json));
      },
      async merge(data: unknown) {
        const incoming = parseImportedDatabase(data);
        const summary = await mergeImportedEditorDatabase(incoming);
        return mergeSummaryFromImport(summary);
      },
      async list(collection: EditorCollection, options?: DatabaseListOptions) {
        const database = await loadEffectiveEditorDatabase();
        const items = database[collection] as unknown[];
        const dietary = normalizeDietFlags(options?.dietary);
        if (collection === 'ingredients' && dietary.length > 0) {
          return items.filter((item) => ingredientMatchesDiet(item as Record<string, boolean | undefined>, dietary));
        }
        return [...items];
      },
      async upsert(collection: EditorCollection, item: Record<string, unknown>) {
        if (!item || typeof item !== 'object') throw new Error('Ungültiger Eintrag.');
        const database = await loadEffectiveEditorDatabase();
        const effectiveExisting =
          typeof item.id === 'string' && item.id
            ? (database[collection] as { id: string }[]).find((entry) => entry.id === item.id)
            : undefined;
        const patch = { ...item };
        if (typeof patch.id !== 'string' || !patch.id) {
          patch.id = newCollectionItemId(collection);
        }
        const effective = effectiveExisting ? { ...effectiveExisting, ...patch } : patch;
        const entry = await applyDatabaseItemToUserContent(
          collection as UserContentDatabaseCollection,
          effective as Record<string, unknown>,
        );
        return entry.item ? structuredClone(entry.item) : null;
      },
      async remove(collection: EditorCollection, id: string) {
        const result = await deleteUserContentItem(collection as UserContentCollection, id);
        return result.ok;
      },
    },
    recipes: {
      async list(filter: RecipeSearchFilter = {}) {
        let recipes = await loadEffectiveRecipes();
        if (filter.search) {
          recipes = searchRecipes(recipes, filter.search);
        }
        if (filter.category) {
          const categoryQuery = normalizeText(filter.category);
          const category = recipeCategories.find(
            (entry) =>
              normalizeText(entry.id) === categoryQuery ||
              normalizeText(entry.label) === categoryQuery ||
              normalizeText(entry.tag) === categoryQuery,
          );
          if (category) {
            recipes = recipes.filter((recipe) => recipeMatchesCategory(recipe, category.id));
          }
        }
        if (filter.tag) {
          const tagQuery = normalizeText(filter.tag);
          recipes = recipes.filter((recipe) => recipe.tags.some((tag) => normalizeText(tag) === tagQuery));
        }
        const dietary = normalizeDietFlags(filter.dietary);
        if (dietary.length > 0) {
          recipes = filterRecipesByDiet(recipes, dietary);
        }
        return recipes.map((recipe) => structuredClone(recipe));
      },
      async get(id: string) {
        const recipes = await loadEffectiveRecipes();
        const recipe = recipes.find((entry) => entry.id === id);
        return recipe ? structuredClone(recipe) : null;
      },
    },
    filters: {
      async get() {
        return loadStoredDietaryFilters();
      },
      async set(flags: DietFlagKey[]) {
        return storeDietaryFilters(flags);
      },
      async clear() {
        return storeDietaryFilters([]);
      },
    },
    drafts: {
      async list() {
        const entries = await listRecipeDrafts<RecipeDraft>();
        return entries
          .map((entry) => entry.value)
          .filter((draft): draft is RecipeDraft => Boolean(draft && draft.id && draft.recipe))
          .sort((a, b) => b.updatedAt - a.updatedAt);
      },
      async get(id: string) {
        return (await getRecipeDraft<RecipeDraft>(id)) ?? null;
      },
      async save(draft: RecipeDraft) {
        if (!draft || !draft.id) throw new Error('Entwurf braucht eine ID.');
        const normalized = normalizeDraft(draft);
        await putRecipeDraft(normalized.id, normalized);
        notifyDraftsChanged();
        return normalized;
      },
      async create(recipe?: Partial<Recipe>) {
        const base = createEmptyRecipe();
        const next: Recipe = {
          ...base,
          ...(recipe ?? {}),
          id: recipe?.id || base.id,
          ingredients: recipe?.ingredients ?? base.ingredients,
          equipment: recipe?.equipment ?? base.equipment,
          phases: recipe?.phases ?? base.phases,
          preparation: recipe?.preparation ?? base.preparation,
          steps: recipe?.steps ?? base.steps,
          images: recipe?.images ?? base.images,
          seasons: recipe?.seasons ?? base.seasons,
          tags: recipe?.tags ?? base.tags,
          relatedRecipeIds: recipe?.relatedRecipeIds ?? base.relatedRecipeIds,
        };
        const draft = createDraftFromRecipe(normalizeImportedRecipe(next), 'new');
        await putRecipeDraft(draft.id, draft);
        notifyDraftsChanged();
        return draft;
      },
      async delete(id: string) {
        await deleteRecipeDraft(id);
        notifyDraftsChanged();
      },
      async exportJson(id: string) {
        const draft = await getRecipeDraft<RecipeDraft>(id);
        if (!draft) throw new Error(`Entwurf "${id}" nicht gefunden.`);
        return JSON.stringify(draft.recipe, null, 2) + '\n';
      },
    },
    userContent: {
      async get() {
        return structuredClone(await prepareUserContent());
      },
      async list(collection?: UserContentCollection) {
        const document = await prepareUserContent();
        const collections = collection ? [collection] : [...DATABASE_COLLECTIONS, 'recipes' as const];
        const result: UserContentListedEntry[] = [];
        for (const name of collections) {
          for (const entry of entriesOf(document, name)) {
            result.push({
              collection: name,
              ...(structuredClone(entry) as Omit<UserContentListedEntry, 'collection'>),
            });
          }
        }
        return result;
      },
      async exportJson() {
        const document = await prepareUserContent();
        return serializeUserContentDocument(document);
      },
      async importJson(json: string | unknown) {
        return importUserContentJson(json);
      },
      async reconcile() {
        return reconcileUserContentNow();
      },
      async applyRecipe(recipe: Recipe) {
        return applyRecipeToUserContent(recipe);
      },
      async applyDatabaseItem(
        collection: UserContentDatabaseCollection,
        item: Record<string, unknown>,
      ) {
        const entry = await applyDatabaseItemToUserContent(collection, item);
        return entry.item ? structuredClone(entry.item) : entry;
      },
      async deleteItem(collection: UserContentCollection, id: string) {
        return deleteUserContentItem(collection, id);
      },
      async revert(collection: UserContentCollection, id: string) {
        return revertUserContentOverride(collection, id);
      },
      async restore(collection: UserContentCollection, id: string) {
        return restoreUserContentItem(collection, id);
      },
      async checkReferences(collection: UserContentCollection, id: string) {
        return checkUserContentReferences(collection, id);
      },
    },
    async validate(recipe: Recipe) {
      const database = await loadEffectiveEditorDatabase();
      const equipmentIds = new Set(database.equipment.map((item) => item.id));
      const catalogRecipes = await loadEffectiveRecipes().catch(() => [] as Recipe[]);
      const recipesById = new Map(catalogRecipes.map((item) => [item.id, item]));
      recipesById.set(recipe.id, recipe);
      return validateRecipe(recipe, { equipmentIds, recipesById });
    },
  };
  return api;
}

export function installMachineInterface(): void {
  if (typeof window === 'undefined') return;
  (window as unknown as { kochcraft?: KochcraftMachineApi }).kochcraft = createMachineInterface();
}

export { exportDatabasePayload };

export type {
  EditorDatabase,
  UserContentDocument,
  UserContentImportSummary,
  UserContentReconcileSummary,
  UserContentReference,
  UserContentStatus,
};
