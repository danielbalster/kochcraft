import { deleteRecipeDraft, getRecipeDraft, listRecipeDrafts, putRecipeDraft } from './db';
import {
  DATABASE_FORMAT,
  ensureEditorDatabase,
  exportDatabasePayload,
  mergeEditorDatabases,
  parseImportedDatabase,
  removeDatabaseCollectionItem,
  saveEditorDatabase,
  serializeEditorDatabase,
  updateDatabaseCollectionItem,
} from './editorDatabase';
import { filterRecipesByDiet, ingredientMatchesDiet, normalizeDietFlags } from './dietary';
import { createDraftFromRecipe, createEmptyRecipe, normalizeImportedRecipe, type RecipeDraft } from './recipeEditor';
import { loadStoredDietaryFilters, storeDietaryFilters } from './useDietaryFilters';
import { validateRecipe, type ValidationIssue } from './recipeValidation';
import { loadRecipes, normalizeText, recipeCategories, recipeCategory, searchRecipes } from './recipes';
import type { DietFlagKey, EditorCollection, EditorDatabase, MergeSummary, Recipe } from './types';

export const DATABASE_CHANGED_EVENT = 'kochcraft:database-changed';
export const DRAFTS_CHANGED_EVENT = 'kochcraft:drafts-changed';

export interface RecipeSearchFilter {
  search?: string;
  category?: string;
  tag?: string;
  dietary?: DietFlagKey[];
}

export interface DatabaseListOptions {
  dietary?: DietFlagKey[];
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
  validate(recipe: Recipe): Promise<ValidationIssue[]>;
}

function notifyDatabaseChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DATABASE_CHANGED_EVENT));
  }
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

export function createMachineInterface(): KochcraftMachineApi {
  const api: KochcraftMachineApi = {
    version: '1.0.0',
    help() {
      return [
        'Kochcraft machine interface (window.kochcraft)',
        'All methods return Promises. All data is stored in IndexedDB.',
        'database.get() -> full editor database { ingredients, equipment, processing, units, allergens }',
        'database.exportJson() -> serialized JSON (format: kochcraft-editor-database)',
        'database.importJson(json) / database.merge(data) -> merge with conflict branching, returns MergeSummary',
        'database.list(collection, { dietary? }) -> items of ingredients | equipment | processing | units | allergens; dietary strictly filters ingredients',
        'database.upsert(collection, item) -> create (id auto-generated) or patch existing item (ingredients accept vegan/vegetarian/halal/kosher booleans, allergenIds, similarIds, replacesIds; equipment accepts hygiene, heatUpMinutes, similarIds, replacesIds, processingIds)',
        'database.remove(collection, id) -> delete item, returns boolean',
        'recipes.list({ search, category, tag, dietary? }) -> catalog recipes (category = id or label; dietary = vegan | vegetarian | halal | kosher, strict)',
        'recipes.get(id) -> catalog recipe',
        'filters.get() / set([...]) / clear() -> persisted global dietary filter (vegan, vegetarian, halal, kosher)',
        'drafts.list() / get(id) / save(draft) / create(partialRecipe) / delete(id) / exportJson(id)',
        'validate(recipe) -> German validation issues',
        `Import/export format: ${DATABASE_FORMAT}`,
      ];
    },
    database: {
      async get() {
        return ensureEditorDatabase();
      },
      async exportJson() {
        const database = await ensureEditorDatabase();
        return serializeEditorDatabase(database);
      },
      async importJson(json: string) {
        return api.database.merge(JSON.parse(json));
      },
      async merge(data: unknown) {
        const current = await ensureEditorDatabase();
        const incoming = parseImportedDatabase(data);
        const { database, summary } = mergeEditorDatabases(current, incoming, false);
        await saveEditorDatabase(database);
        notifyDatabaseChanged();
        return summary;
      },
      async list(collection: EditorCollection, options?: DatabaseListOptions) {
        const database = await ensureEditorDatabase();
        const items = database[collection] as unknown[];
        const dietary = normalizeDietFlags(options?.dietary);
        if (collection === 'ingredients' && dietary.length > 0) {
          return items.filter((item) => ingredientMatchesDiet(item as Record<string, boolean | undefined>, dietary));
        }
        return [...items];
      },
      async upsert(collection: EditorCollection, item: Record<string, unknown>) {
        if (!item || typeof item !== 'object') throw new Error('Ungültiger Eintrag.');
        const database = await ensureEditorDatabase();
        const existing =
          typeof item.id === 'string'
            ? (database[collection] as { id: string }[]).find((entry) => entry.id === item.id)
            : undefined;
        const effective = existing ? { ...existing, ...item } : item;
        const parsed = parseImportedDatabase({ [collection]: [effective] });
        const entries = parsed[collection] as unknown[];
        if (entries.length === 0) throw new Error('Ungültiger Eintrag.');
        const normalized = entries[0] as { id: string };
        const next = updateDatabaseCollectionItem(
          database,
          collection,
          normalized as never,
          !existing,
        );
        await saveEditorDatabase(next);
        notifyDatabaseChanged();
        return normalized;
      },
      async remove(collection: EditorCollection, id: string) {
        const database = await ensureEditorDatabase();
        const exists = (database[collection] as { id: string }[]).some((entry) => entry.id === id);
        if (!exists) return false;
        const next = removeDatabaseCollectionItem(database, collection, id);
        await saveEditorDatabase(next);
        notifyDatabaseChanged();
        return true;
      },
    },
    recipes: {
      async list(filter: RecipeSearchFilter = {}) {
        let recipes = await loadRecipes();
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
            recipes = recipes.filter((recipe) => recipeCategory(recipe).id === category.id);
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
        const recipes = await loadRecipes();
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
    async validate(recipe: Recipe) {
      const database = await ensureEditorDatabase();
      const equipmentIds = new Set(database.equipment.map((item) => item.id));
      const catalogRecipes = await loadRecipes().catch(() => [] as Recipe[]);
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
