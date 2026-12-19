import type {
  CookingStep,
  EquipmentCatalog,
  EquipmentItem,
  Ingredient,
  Phase,
  Recipe,
  RecipeIndex,
  ResolvedStep,
  Season,
  SeasonTag,
} from './types';

const baseUrl = import.meta.env?.BASE_URL ?? '/';

export function assetUrl(path: string): string {
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  return `${baseUrl}${path.replace(/^\/+/, '')}`;
}

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(assetUrl(path));
  if (!response.ok) {
    throw new Error(`Request failed: ${path}`);
  }
  return (await response.json()) as T;
}

let recipesPromise: Promise<Recipe[]> | null = null;
let equipmentCatalogPromise: Promise<EquipmentCatalog> | null = null;

export function loadRecipes(): Promise<Recipe[]> {
  if (!recipesPromise) {
    recipesPromise = fetchJson<RecipeIndex>('data/recipes/index.json').then((index) =>
      Promise.all(index.recipes.map((file) => fetchJson<Recipe>(`data/recipes/${file}`))),
    );
  }
  return recipesPromise;
}

export function loadEquipmentCatalog(): Promise<EquipmentCatalog> {
  if (!equipmentCatalogPromise) {
    equipmentCatalogPromise = fetchJson<EquipmentCatalog>('data/equipment.json');
  }
  return equipmentCatalogPromise;
}

export function loadEquipment(): Promise<EquipmentItem[]> {
  return loadEquipmentCatalog().then((catalog) => catalog.equipment);
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export interface RecipeCategory {
  id: string;
  label: string;
  tag: string;
  description: string;
}

export const recipeCategories: RecipeCategory[] = [
  {
    id: 'german',
    label: 'Deutsche Klassiker',
    tag: 'Deutsche Klassiker',
    description: 'Herzhafte Klassiker von Kartoffelsalat bis Sauerbraten.',
  },
  {
    id: 'italian',
    label: 'Italienische Evergreens',
    tag: 'Italienische Evergreens',
    description: 'Pasta, Pizza und Risotto – die italienischen Lieblinge.',
  },
  {
    id: 'french',
    label: 'Französische Klassiker',
    tag: 'Französische Klassiker',
    description: 'Bistro-Küche, Ofengerichte und süße Klassiker.',
  },
  {
    id: 'asian',
    label: 'Asiatische Küche',
    tag: 'Asiatische Küche',
    description: 'Japanisch, koreanisch, chinesisch, thailändisch und indonesisch.',
  },
  {
    id: 'indian',
    label: 'Indische Küche',
    tag: 'Indische Küche',
    description: 'Currys, Dals und Biryanis mit viel Gewürz.',
  },
  {
    id: 'british',
    label: 'Britische Küche',
    tag: 'Britische Küche',
    description: 'Pub-Klassiker, Tea Time und Sonntagsbraten.',
  },
  {
    id: 'greek',
    label: 'Griechische Küche',
    tag: 'Griechische Küche',
    description: 'Mediterrane Klassiker von der Vorspeise bis zum Ofengericht.',
  },
  {
    id: 'baltic',
    label: 'Baltische & Nordische Küche',
    tag: 'Baltische & Nordische Küche',
    description: 'Lettland, Finnland, Russland, Schweden, Dänemark und Norwegen.',
  },
  {
    id: 'african',
    label: 'Afrikanische Küche',
    tag: 'Afrikanische Küche',
    description: 'Nord-, west-, ost- und südafrikanische Klassiker von Misir Wot bis Bobotie.',
  },
  {
    id: 'arabic',
    label: 'Arabische Küche',
    tag: 'Arabische Küche',
    description: 'Mezze, Reisgerichte und Schmorgerichte aus der Levante, Ägypten und den Golfstaaten.',
  },
  {
    id: 'southeast-asian',
    label: 'Südostasiatische Küche',
    tag: 'Südostasiatische Küche',
    description: 'Vietnam, Thailand, Malaysia, Indonesien, Philippinen, Myanmar, Kambodscha und Singapur.',
  },
  {
    id: 'world',
    label: 'Weltklassiker',
    tag: 'Weltklassiker',
    description: 'Internationale Klassiker von Mac and Cheese bis Baklava.',
  },
  {
    id: 'blitzschnell',
    label: 'Blitzschnell',
    tag: 'Blitzschnell',
    description: 'Schnelle Gerichte mit Mikrowelle, Pfanne oder Ofen – in wenigen Minuten auf dem Tisch.',
  },
  {
    id: 'bread',
    label: 'Brot backen',
    tag: 'Brot backen',
    description: 'Teige, Brote und Gebäck – vom Grundrezept bis zur Spezialität.',
  },
  {
    id: 'base-recipes',
    label: 'Basisrezepte',
    tag: 'Basisrezepte',
    description: 'Bausteine wie Teige, Saucen, Dressings, Marinaden und Pasten zum Vorbereiten oder Mitkochen.',
  },
  {
    id: 'more',
    label: 'Weitere Rezepte',
    tag: 'Weitere Rezepte',
    description: 'Bowl, Salat und Compiler-Rezepte für jeden Tag.',
  },
];

export function isBaseRecipe(recipe: Recipe): boolean {
  return recipe.tags.includes('Basisrezepte');
}

export function recipeCategory(recipe: Recipe): RecipeCategory {
  if (isBaseRecipe(recipe)) {
    return recipeCategories.find((category) => category.id === 'base-recipes') ?? recipeCategories[recipeCategories.length - 1];
  }
  return (
    recipeCategories.find((category) => recipe.tags.includes(category.tag)) ??
    recipeCategories[recipeCategories.length - 1]
  );
}

export function searchRecipes(recipes: Recipe[], query: string): Recipe[] {
  const tokens = normalizeText(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return recipes;
  return recipes.filter((recipe) => {
    const haystack = normalizeText(
      [
        recipe.title,
        recipe.description,
        ...recipe.tags,
        ...recipe.ingredients.map((ingredient) => `${ingredient.name} ${(ingredient.alternatives ?? []).join(' ')}`),
      ].join(' '),
    );
    return tokens.every((token) => haystack.includes(token));
  });
}

export function currentSeason(date: Date = new Date()): Season {
  const month = date.getMonth();
  if (month >= 2 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  if (month >= 8 && month <= 10) return 'autumn';
  return 'winter';
}

export function seasonLabel(season: SeasonTag): string {
  switch (season) {
    case 'spring':
      return 'Frühling';
    case 'summer':
      return 'Sommer';
    case 'autumn':
      return 'Herbst';
    case 'winter':
      return 'Winter';
    default:
      return 'Ganzjährig';
  }
}

export function recipeSeasonsLabel(recipe: Recipe): string {
  if (recipe.seasons.includes('all')) return 'Ganzjährig';
  return recipe.seasons.map(seasonLabel).join(', ');
}

function dateHash(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function seededShuffle<T>(items: T[], seed: string | number): T[] {
  const numericSeed = typeof seed === 'number' ? Math.floor(seed) : dateHash(seed);
  let state = (numericSeed || 1) >>> 0;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
}

export function dailySuggestionRecipes(recipes: Recipe[], date: Date = new Date()): Recipe[] {
  const season = currentSeason(date);
  const candidates = recipes.filter((recipe) => !isBaseRecipe(recipe));
  const eligible = candidates.filter((recipe) => recipe.seasons.includes('all') || recipe.seasons.includes(season));
  return eligible.length > 0 ? eligible : candidates;
}

export function pickDailySuggestion(recipes: Recipe[], date: Date = new Date(), offset = 0): Recipe | null {
  const eligible = dailySuggestionRecipes(recipes, date);
  if (eligible.length === 0) return null;
  const index = (dateHash(dateKey(date)) + offset) % eligible.length;
  return eligible[index];
}

export function formatMinutes(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes} Min.`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0 ? `${hours} Std.` : `${hours} Std. ${minutes} Min.`;
}

export function formatClock(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = `${minutes}`.padStart(2, '0');
  const ss = `${seconds}`.padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

const amountFormatter = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const preciseAmountFormatter = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });

export function formatAmount(value: number): string {
  return (Math.abs(value) < 1 ? preciseAmountFormatter : amountFormatter).format(value);
}

export function scaleAmount(ingredient: Ingredient, baseServings: number, portions: number): number | undefined {
  if (ingredient.amount === undefined) return undefined;
  return (ingredient.amount * portions) / baseServings;
}

export function ingredientAmountLabel(ingredient: Ingredient, baseServings: number, portions: number): string {
  const scaled = scaleAmount(ingredient, baseServings, portions);
  if (scaled === undefined) return ingredient.unit ?? 'nach Bedarf';
  const unit = ingredient.unit ? ` ${ingredient.unit}` : '';
  return `${formatAmount(scaled)}${unit}`;
}

export function getIngredient(recipe: Recipe, id: string): Ingredient | undefined {
  return recipe.ingredients.find((ingredient) => ingredient.id === id);
}

export function getMandatoryEquipmentIds(recipe: Recipe): string[] {
  return recipe.equipment.filter((item) => item.mandatory).map((item) => item.id);
}

export function equipmentReplacements(
  catalog: EquipmentItem[],
  selected: string[],
): Map<string, string> {
  const selectedSet = new Set(selected);
  const byId = new Map(catalog.map((item) => [item.id, item]));
  const replacements = new Map<string, string>();
  for (const id of selected) {
    const item = byId.get(id);
    if (!item?.replacesIds) continue;
    for (const replacedId of item.replacesIds) {
      if (replacedId === id || !selectedSet.has(replacedId)) continue;
      if (!replacements.has(replacedId)) replacements.set(replacedId, id);
    }
  }
  for (const [replacedId, replacerId] of Array.from(replacements)) {
    if (replacements.has(replacerId)) replacements.delete(replacedId);
  }
  return replacements;
}

export function recipeEquipmentReplacements(
  recipe: Recipe,
  catalog: EquipmentItem[],
  selected: string[],
): Map<string, string> {
  const replacements = equipmentReplacements(catalog, selected);
  for (const [key, variant] of Object.entries(recipe.flowVariants ?? {})) {
    if (!selected.includes(key)) continue;
    for (const replacedId of variant.replacesEquipmentIds ?? []) {
      if (replacedId === key || !selected.includes(replacedId)) continue;
      if (!replacements.has(replacedId) && !replacements.has(key)) {
        replacements.set(replacedId, key);
      }
    }
  }
  return replacements;
}

export function getSelectedEquipment(
  recipe: Recipe,
  stored?: string[],
  catalog: EquipmentItem[] = [],
): string[] {
  const mandatory = getMandatoryEquipmentIds(recipe);
  const base = stored ? Array.from(new Set([...mandatory, ...stored])) : mandatory;
  if (catalog.length === 0) return base;
  const replacements = recipeEquipmentReplacements(recipe, catalog, base);
  if (replacements.size === 0) return base;
  return base.filter((id) => !replacements.has(id));
}

export function equipmentName(catalog: EquipmentItem[], id: string): string {
  return catalog.find((item) => item.id === id)?.name ?? id;
}

function substituteEquipmentIds(
  equipmentIds: string[] | undefined,
  toolId: string,
  catalog: EquipmentItem[],
): string[] | undefined {
  if (!equipmentIds) return undefined;
  const tool = catalog.find((item) => item.id === toolId);
  const replaced = new Set(tool?.replacesIds ?? []);
  if (replaced.size === 0) return equipmentIds;
  const result: string[] = [];
  for (const id of equipmentIds) {
    const next = replaced.has(id) ? toolId : id;
    if (!result.includes(next)) result.push(next);
  }
  return result;
}

export function resolveStep(
  step: CookingStep,
  equipmentIds: string[],
  catalog: EquipmentItem[] = [],
): ResolvedStep {
  if (step.variants) {
    const variantKey = Object.keys(step.variants).find((key) => equipmentIds.includes(key));
    if (variantKey) {
      const variant = step.variants[variantKey];
      return {
        ...step,
        instruction: variant.instruction,
        durationMinutes: variant.durationMinutes ?? step.durationMinutes,
        equipmentState: variant.equipmentState ?? step.equipmentState,
        equipmentIds:
          variant.equipmentIds ?? substituteEquipmentIds(step.equipmentIds, variantKey, catalog),
        tests: variant.tests ?? step.tests,
        variantEquipmentId: variantKey,
      };
    }
  }
  return { ...step };
}

export function activeFlowVariant(recipe: Recipe, equipmentIds: string[]): string | undefined {
  if (!recipe.flowVariants) return undefined;
  return Object.keys(recipe.flowVariants).find((key) => equipmentIds.includes(key));
}

export function resolveRecipePhases(recipe: Recipe, equipmentIds: string[] = []): Phase[] {
  const key = activeFlowVariant(recipe, equipmentIds);
  const variant = key ? recipe.flowVariants?.[key] : undefined;
  return variant?.phases ?? recipe.phases;
}

export function resolveRecipeTotalMinutes(recipe: Recipe, equipmentIds: string[] = []): number {
  const key = activeFlowVariant(recipe, equipmentIds);
  const variant = key ? recipe.flowVariants?.[key] : undefined;
  return variant?.totalMinutes ?? recipe.totalMinutes;
}

export function resolveRecipeSteps(
  recipe: Recipe,
  equipmentIds: string[] = [],
  catalog: EquipmentItem[] = [],
): ResolvedStep[] {
  const flowKey = activeFlowVariant(recipe, equipmentIds);
  const flowVariant = flowKey ? recipe.flowVariants?.[flowKey] : undefined;
  if (!flowKey || !flowVariant) {
    return recipe.steps.map((step) => resolveStep(step, equipmentIds, catalog));
  }

  const flowSteps = flowVariant.steps ?? [];
  const removed = new Set(variantRemovedStepIds(recipe, flowKey));
  const baseIndex = new Map(recipe.steps.map((step, index) => [step.id, index]));
  const insertAt = new Map<number, typeof flowSteps>();
  for (const step of flowSteps) {
    const replacedIndexes = (step.replacesStepIds ?? [])
      .map((id) => baseIndex.get(id))
      .filter((index): index is number => index !== undefined);
    let anchor: number;
    if (replacedIndexes.length > 0) {
      anchor = Math.min(...replacedIndexes);
    } else {
      let lastPhaseIndex = -1;
      recipe.steps.forEach((base, index) => {
        if (base.phaseId === step.phaseId) lastPhaseIndex = index;
      });
      anchor = lastPhaseIndex >= 0 ? lastPhaseIndex + 1 : recipe.steps.length;
    }
    const bucket = insertAt.get(anchor) ?? [];
    bucket.push(step);
    insertAt.set(anchor, bucket);
  }

  const steps: ResolvedStep[] = [];
  const pushFlowStep = (flowStep: (typeof flowSteps)[number]) => {
    const { replacesStepIds: _replaces, variants: _variants, ...rest } = flowStep;
    steps.push({
      ...rest,
      equipmentIds: substituteEquipmentIds(rest.equipmentIds, flowKey, catalog),
      variantEquipmentId: flowKey,
      flowVariantEquipmentId: flowKey,
    });
  };
  for (let index = 0; index <= recipe.steps.length; index += 1) {
    for (const flowStep of insertAt.get(index) ?? []) pushFlowStep(flowStep);
    if (index === recipe.steps.length) break;
    const base = recipe.steps[index];
    if (removed.has(base.id)) continue;
    steps.push(resolveStep(base, equipmentIds, catalog));
  }
  return steps;
}

function variantRemovedStepIds(recipe: Recipe, flowKey: string): string[] {
  const flowVariant = recipe.flowVariants?.[flowKey];
  if (!flowVariant) return [];
  const removed = new Set(flowVariant.removeStepIds ?? []);
  for (const step of flowVariant.steps ?? []) {
    for (const id of step.replacesStepIds ?? []) removed.add(id);
  }
  return Array.from(removed);
}

export function stepStartOffsets(
  recipe: Recipe,
  equipmentIds?: string[],
  catalog: EquipmentItem[] = [],
): Map<string, number> {
  const selected = equipmentIds ?? getMandatoryEquipmentIds(recipe);
  const offsets = new Map<string, number>();
  const phaseCursors = new Map<string, number>();
  const phases = resolveRecipePhases(recipe, selected);
  for (const phase of phases) phaseCursors.set(phase.id, phase.startMinute);
  let fallbackCursor = 0;
  for (const step of resolveRecipeSteps(recipe, selected, catalog)) {
    const duration = step.durationMinutes ?? 0;
    const phase = phases.find((entry) => entry.id === step.phaseId);
    let startOffset = 0;
    if (phase) {
      const cursor = Math.max(phase.startMinute, phaseCursors.get(phase.id) ?? phase.startMinute);
      startOffset = cursor;
      phaseCursors.set(phase.id, cursor + duration);
    } else {
      startOffset = fallbackCursor;
      fallbackCursor += duration;
    }
    offsets.set(step.id, startOffset);
  }
  return offsets;
}

export interface PhaseLane {
  phase: Phase;
  lane: number;
}

export function layoutPhaseLanes(phases: Phase[]): { lanes: PhaseLane[]; laneCount: number; totalMinutes: number } {
  const sorted = [...phases].sort((a, b) => a.startMinute - b.startMinute || b.durationMinutes - a.durationMinutes);
  const laneEnds: number[] = [];
  const lanes: PhaseLane[] = [];
  let totalMinutes = 0;
  for (const phase of sorted) {
    let lane = laneEnds.findIndex((end) => end <= phase.startMinute);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(0);
    }
    laneEnds[lane] = phase.startMinute + phase.durationMinutes;
    lanes.push({ phase, lane });
    totalMinutes = Math.max(totalMinutes, phase.startMinute + phase.durationMinutes);
  }
  return { lanes, laneCount: Math.max(1, laneEnds.length), totalMinutes };
}

export function recipeHasVariants(recipe: Recipe): boolean {
  if (recipe.flowVariants && Object.keys(recipe.flowVariants).length > 0) return true;
  return recipe.steps.some((step) => step.variants && Object.keys(step.variants).length > 0);
}

export function variantEquipmentIds(recipe: Recipe): string[] {
  const ids = new Set<string>();
  for (const key of Object.keys(recipe.flowVariants ?? {})) ids.add(key);
  for (const step of recipe.steps) {
    if (step.variants) {
      Object.keys(step.variants).forEach((key) => ids.add(key));
    }
  }
  return Array.from(ids);
}

export function recipeEquipmentIds(recipe: Recipe): string[] {
  const ids = new Set<string>();
  for (const item of recipe.equipment) ids.add(item.id);
  for (const id of variantEquipmentIds(recipe)) ids.add(id);
  for (const step of recipe.steps) {
    for (const id of step.equipmentIds ?? []) ids.add(id);
    for (const variant of Object.values(step.variants ?? {})) {
      for (const id of variant.equipmentIds ?? []) ids.add(id);
    }
  }
  for (const flowVariant of Object.values(recipe.flowVariants ?? {})) {
    for (const step of flowVariant.steps ?? []) {
      for (const id of step.equipmentIds ?? []) ids.add(id);
    }
  }
  for (const task of recipe.preparation) {
    for (const id of task.equipmentIds ?? []) ids.add(id);
  }
  return Array.from(ids);
}
