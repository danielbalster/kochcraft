import { normalizeRelationIds } from './relations.ts';
import type {
  CookingStep,
  FlowVariant,
  FlowVariantStep,
  IngredientPrepRequirement,
  PreparationSubtask,
  PreparationTask,
  Recipe,
  SeasonTag,
  StepTest,
  StepTestKind,
  StepVariant,
} from './types';

export interface DraftImage {
  id: string;
  path: string;
  fileName: string;
  mimeType: string;
  blob?: Blob;
  missing?: boolean;
}

export interface RecipeDraft {
  id: string;
  recipeId: string;
  updatedAt: number;
  recipe: Recipe;
  images: DraftImage[];
  source: 'new' | 'catalog' | 'import';
}

export const seasonOptions: { value: SeasonTag; label: string }[] = [
  { value: 'all', label: 'Ganzjährig' },
  { value: 'spring', label: 'Frühling' },
  { value: 'summer', label: 'Sommer' },
  { value: 'autumn', label: 'Herbst' },
  { value: 'winter', label: 'Winter' },
];

export function makeId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function safeFileSlug(value: string): string {
  const slug = value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'rezept';
}

export function createEmptyRecipe(): Recipe {
  return {
    id: makeId('rezept'),
    title: '',
    description: '',
    images: [],
    servings: 2,
    seasons: ['all'],
    tags: [],
    totalMinutes: 30,
    leadTimeMinutes: 0,
    bufferMinutes: 5,
    ingredients: [],
    equipment: [],
    phases: [{ id: makeId('phase'), name: 'Kochen', startMinute: 0, durationMinutes: 30 }],
    preparation: [],
    steps: [],
  };
}

export function createDraftFromRecipe(recipe: Recipe, source: RecipeDraft['source'], id?: string): RecipeDraft {
  const draftId = id ?? makeId('draft');
  const cloned = structuredClone(recipe);
  const images: DraftImage[] = (cloned.images ?? []).map((path, index) => ({
    id: makeId('image'),
    path,
    fileName: path.split('/').pop() ?? `bild-${index + 1}`,
    mimeType: '',
    missing: source === 'import',
  }));
  return {
    id: draftId,
    recipeId: cloned.id ?? draftId,
    updatedAt: Date.now(),
    recipe: cloned,
    images,
    source,
  };
}

export function duplicateDraft(draft: RecipeDraft): RecipeDraft {
  const clonedRecipe = structuredClone(draft.recipe);
  clonedRecipe.id = makeId('rezept');
  const id = makeId('draft');
  return {
    id,
    recipeId: clonedRecipe.id,
    updatedAt: Date.now(),
    recipe: clonedRecipe,
    images: draft.images.map((image) => ({ ...image, id: makeId('image') })),
    source: 'new',
  };
}

export function imageFileName(recipeId: string, originalName: string, existingFileNames: string[]): string {
  const extensionMatch = originalName.toLowerCase().match(/\.(png|jpe?g|webp|gif|svg|avif)$/);
  const extension = extensionMatch ? extensionMatch[0] : '.png';
  const base = safeFileSlug(recipeId || 'rezept');
  let index = 1;
  let candidate = `${base}-${index}${extension}`;
  while (existingFileNames.includes(candidate)) {
    index += 1;
    candidate = `${base}-${index}${extension}`;
  }
  return candidate;
}

export function isRecipeLike(value: unknown): value is Recipe {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<Recipe>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    Array.isArray(candidate.ingredients) &&
    Array.isArray(candidate.steps) &&
    Array.isArray(candidate.phases) &&
    Array.isArray(candidate.equipment) &&
    Array.isArray(candidate.preparation)
  );
}

function normalizeOptionalRef(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function normalizePrepRequirement(value: unknown): IngredientPrepRequirement | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const record = value as Record<string, unknown>;
  const label = typeof record.label === 'string' ? record.label : '';
  const description =
    typeof record.description === 'string' && record.description.trim() ? record.description : undefined;
  const durationMinutes =
    typeof record.durationMinutes === 'number' && Number.isFinite(record.durationMinutes)
      ? record.durationMinutes
      : undefined;
  const beforeStepId = normalizeOptionalRef(record.beforeStepId);
  if (!label.trim() && !description && durationMinutes === undefined && !beforeStepId) return undefined;
  return { label, description, durationMinutes, beforeStepId };
}

function normalizeHeatUp(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function normalizeIdList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const list = value.filter(
    (entry): entry is string => typeof entry === 'string' && entry.trim().length > 0,
  );
  return list.length ? list : undefined;
}

const STEP_TEST_KINDS: StepTestKind[] = [
  'consistency',
  'temperature',
  'toothpick',
  'visual',
  'volume',
  'peaks',
  'custom',
];

function normalizeStepTest(value: unknown): StepTest | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const label = typeof record.label === 'string' ? record.label.trim() : '';
  if (!label) return null;
  const kind = STEP_TEST_KINDS.includes(record.kind as StepTestKind)
    ? (record.kind as StepTestKind)
    : 'custom';
  const targetValue =
    typeof record.targetValue === 'number' && Number.isFinite(record.targetValue)
      ? record.targetValue
      : undefined;
  return {
    id: typeof record.id === 'string' && record.id.trim() ? record.id.trim() : makeId('pruefung'),
    kind,
    label,
    description:
      typeof record.description === 'string' && record.description.trim()
        ? record.description
        : undefined,
    targetValue,
    unit: typeof record.unit === 'string' && record.unit.trim() ? record.unit.trim() : undefined,
  };
}

export function normalizeStepTests(value: unknown): StepTest[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const tests = value
    .map(normalizeStepTest)
    .filter((test): test is StepTest => test !== null);
  return tests.length ? tests : undefined;
}

function normalizeStepVariant(variant: StepVariant): StepVariant {
  return {
    ...variant,
    equipmentIds: normalizeIdList(variant.equipmentIds),
    tests: normalizeStepTests(variant.tests),
  };
}

function normalizeFlowVariantStep(step: FlowVariantStep): FlowVariantStep {
  const { replacesStepIds, ...base } = step;
  return {
    ...normalizeCookingStep(base),
    replacesStepIds: normalizeIdList(replacesStepIds),
  };
}

function normalizeFlowVariants(
  value: Record<string, FlowVariant> | undefined,
): Record<string, FlowVariant> | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const entries = Object.entries(value).map(([key, variant]) => [
    key,
    {
      ...variant,
      replacesEquipmentIds: normalizeIdList(variant.replacesEquipmentIds),
      removeStepIds: normalizeIdList(variant.removeStepIds),
      steps: Array.isArray(variant.steps) ? variant.steps.map(normalizeFlowVariantStep) : undefined,
      phases: Array.isArray(variant.phases) ? variant.phases : undefined,
    },
  ]);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

function normalizeCookingStep<T extends CookingStep>(step: T): T {
  return {
    ...step,
    tests: normalizeStepTests(step.tests),
    variants: step.variants
      ? Object.fromEntries(
          Object.entries(step.variants).map(([key, variant]) => [key, normalizeStepVariant(variant)]),
        )
      : undefined,
  };
}

function normalizePreparationSubtask(value: unknown): PreparationSubtask | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const title = typeof record.title === 'string' ? record.title.trim() : '';
  if (!title) return null;
  const durationMinutes =
    typeof record.durationMinutes === 'number' && Number.isFinite(record.durationMinutes)
      ? record.durationMinutes
      : undefined;
  return {
    id: typeof record.id === 'string' && record.id.trim() ? record.id.trim() : makeId('teil'),
    title,
    description:
      typeof record.description === 'string' && record.description.trim()
        ? record.description
        : undefined,
    durationMinutes,
    processings: normalizeIdList(record.processings),
    ingredientIds: normalizeIdList(record.ingredientIds),
    equipmentIds: normalizeIdList(record.equipmentIds),
    tests: normalizeStepTests(record.tests),
  };
}

function normalizePreparationTask(task: PreparationTask): PreparationTask {
  const subtasks = Array.isArray(task.subtasks)
    ? task.subtasks
        .map(normalizePreparationSubtask)
        .filter((subtask): subtask is PreparationSubtask => subtask !== null)
    : [];
  return {
    ...task,
    beforeStepId: normalizeOptionalRef(task.beforeStepId),
    subtasks: subtasks.length ? subtasks : undefined,
    tests: normalizeStepTests(task.tests),
  };
}

export function normalizeImportedRecipe(recipe: Recipe): Recipe {
  const compiler = recipe.compiler
    ? {
        ...recipe.compiler,
        slots: recipe.compiler.slots.map((slot) => ({
          ...slot,
          options: slot.options.map((option) => ({
            ...option,
            ingredients: option.ingredients
              ? option.ingredients.map((ingredient) => ({
                  ...ingredient,
                  allergenIds: normalizeRelationIds(ingredient.allergenIds),
                }))
              : undefined,
            preparation: option.preparation
              ? option.preparation.map(normalizePreparationTask)
              : undefined,
            steps: option.steps ? option.steps.map(normalizeCookingStep) : undefined,
          })),
        })),
      }
    : undefined;
  return {
    ...recipe,
    images: Array.isArray(recipe.images) ? recipe.images : [],
    seasons: Array.isArray(recipe.seasons) && recipe.seasons.length > 0 ? recipe.seasons : ['all'],
    tags: Array.isArray(recipe.tags) ? recipe.tags : [],
    relatedRecipeIds: normalizeRelationIds(recipe.relatedRecipeIds),
    videos: recipe.videos,
    servings: Number.isFinite(recipe.servings) ? recipe.servings : 2,
    totalMinutes: Number.isFinite(recipe.totalMinutes) ? recipe.totalMinutes : 0,
    leadTimeMinutes: Number.isFinite(recipe.leadTimeMinutes) ? recipe.leadTimeMinutes : 0,
    bufferMinutes: Number.isFinite(recipe.bufferMinutes) ? recipe.bufferMinutes : 0,
    ingredients: (recipe.ingredients ?? []).map((ingredient) => ({
      ...ingredient,
      mandatory: Boolean(ingredient.mandatory),
      allergenIds: normalizeRelationIds(ingredient.allergenIds),
      prepRequirement: normalizePrepRequirement(ingredient.prepRequirement),
    })),
    equipment: (recipe.equipment ?? []).map((item) => ({
      ...item,
      mandatory: Boolean(item.mandatory),
      heatUpMinutes: normalizeHeatUp(item.heatUpMinutes),
      beforeStepId: normalizeOptionalRef(item.beforeStepId),
    })),
    phases: recipe.phases ?? [],
    preparation: (recipe.preparation ?? []).map(normalizePreparationTask),
    steps: (recipe.steps ?? []).map(normalizeCookingStep),
    flowVariants: normalizeFlowVariants(recipe.flowVariants),
    compiler,
  };
}

export function downloadBlob(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadRecipeJson(recipe: Recipe): void {
  const { compiler, ...rest } = recipe;
  const payload: Recipe = compiler ? { ...rest, compiler } : rest;
  const blob = new Blob([JSON.stringify(payload, null, 2) + '\n'], { type: 'application/json' });
  downloadBlob(`${safeFileSlug(recipe.id || recipe.title || 'rezept')}.json`, blob);
}

export function imageExtension(mimeType: string, fileName: string): string {
  if (mimeType === 'image/png') return '.png';
  if (mimeType === 'image/jpeg') return '.jpg';
  if (mimeType === 'image/webp') return '.webp';
  if (mimeType === 'image/svg+xml') return '.svg';
  if (mimeType === 'image/gif') return '.gif';
  const match = fileName.toLowerCase().match(/\.[a-z0-9]+$/);
  return match ? match[0] : '.png';
}
