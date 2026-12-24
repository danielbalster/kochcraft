import type {
  CookingStep,
  EquipmentCatalog,
  EquipmentContextRule,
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
    id: 'tapas',
    label: 'Spanische Tapas',
    tag: 'Spanische Tapas',
    description: 'Kleine spanische Häppchen von Patatas bravas bis Gambas al ajillo.',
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
    id: 'kuechenmaschine',
    label: 'Küchenmaschine (mit Kochfunktion)',
    tag: 'Küchenmaschine',
    description: 'Gerichte, die in der Küchenmaschine mit Kochfunktion zubereitet werden – mit vollständigem Ablauf für die Maschine.',
  },
  {
    id: 'heissluft',
    label: 'Heißluft (Heißluftfritteuse)',
    tag: 'Heißluft',
    description: 'Knusprige Gerichte aus der Heißluftfritteuse – Pommes, Frühlingsrollen, Tandoori und mehr.',
  },
  {
    id: 'kalte-kueche',
    label: 'Kalte Küche',
    tag: 'Kalte Küche',
    description: 'Salate, Dips, kalte Tapas und Brotzeit ohne Kochen.',
  },
  {
    id: 'more',
    label: 'Weitere Rezepte',
    tag: 'Weitere Rezepte',
    description: 'Bowl, Salat und Compiler-Rezepte für jeden Tag.',
  },
];

export function recipeMatchesCategory(recipe: Recipe, categoryId: string): boolean {
  if (categoryId === 'all') return true;
  const category = recipeCategories.find((entry) => entry.id === categoryId);
  if (!category) return false;
  if (category.id === 'base-recipes') return isBaseRecipe(recipe);
  return recipe.tags.includes(category.tag);
}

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

const BASE_TOOL_ALIASES: Record<string, string[]> = {
  schneebesen: ['Schneebesen', 'Rührbesen'],
  handmixer: ['Handmixer', 'Handrührgerät'],
  mixer: ['Standmixer', 'Mixer'],
  stabmixer: ['Stabmixer', 'Pürierstab'],
  blender: ['Blender'],
  moulinette: ['Moulinette', 'Küchenhacke'],
  waage: ['Küchenwaage', 'Waage'],
  topf: ['Topf', 'Töpfe'],
  herd: ['Herd'],
  pfanne: ['Pfanne', 'Pfannenboden'],
};

const EQUIPMENT_NAME_ALIASES: Record<string, string[]> = {
  schneebesen: ['Schneebesen', 'Rührbesen'],
  handmixer: ['Handmixer', 'Handrührgerät'],
  mixer: ['Standmixer', 'Mixer'],
  stabmixer: ['Stabmixer', 'Pürierstab'],
  blender: ['Blender'],
  moulinette: ['Moulinette', 'Küchenhacke'],
  brotschneidemaschine: ['Brotschneidemaschine'],
  kuechenmaschine: ['Küchenmaschine', 'Kochfunktion'],
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function boundaryPattern(phrase: string): RegExp {
  return new RegExp(`(?<![\\p{L}])${escapeRegExp(phrase)}(?![\\p{L}])`, 'gu');
}

function dedupeIds(ids: string[]): string[] {
  const result: string[] = [];
  for (const id of ids) {
    if (!result.includes(id)) result.push(id);
  }
  return result;
}

function toolAliases(baseId: string, catalog: EquipmentItem[]): string[] {
  const aliases = BASE_TOOL_ALIASES[baseId];
  if (aliases) return aliases;
  const name = catalog.find((item) => item.id === baseId)?.name;
  return name ? [name] : [baseId];
}

function textMentionsBaseTool(text: string | undefined, baseId: string, catalog: EquipmentItem[] = []): boolean {
  if (!text) return false;
  const lower = text.toLowerCase();
  return toolAliases(baseId, catalog).some((alias) => lower.includes(alias.toLowerCase()));
}

function recipeMatchingText(recipe: Recipe): string {
  const parts: string[] = [recipe.title, recipe.description];
  for (const step of recipe.steps) {
    parts.push(step.title, step.instruction, step.equipmentState ?? '');
    for (const variant of Object.values(step.variants ?? {})) {
      parts.push(variant.instruction, variant.equipmentState ?? '');
    }
  }
  for (const task of recipe.preparation) {
    parts.push(task.title, task.description ?? '');
  }
  for (const flowVariant of Object.values(recipe.flowVariants ?? {})) {
    for (const step of flowVariant.steps ?? []) {
      parts.push(step.title, step.instruction, step.equipmentState ?? '');
    }
  }
  return parts.filter(Boolean).join(' ');
}

function recipeUsesEquipment(recipe: Recipe, baseId: string, catalog: EquipmentItem[]): boolean {
  if (recipeEquipmentIds(recipe).includes(baseId)) return true;
  return textMentionsBaseTool(recipeMatchingText(recipe), baseId, catalog);
}

function replacePatterns(text: string, patterns: Array<[RegExp, string]>): string {
  let result = text;
  for (const [pattern, replacement] of patterns) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

function replacementPatterns(
  toolId: string,
  baseId: string,
  catalog: EquipmentItem[],
): Array<[RegExp, string]> {
  const p = (from: string, to: string): [RegExp, string] => [boundaryPattern(from), to];
  if (baseId === 'pfanne' && toolId === 'plancha') {
    return [
      p('im heißen Pfannenboden', 'auf der heißen Plancha-Grillplatte'),
      p('Pfannenboden', 'Plancha-Fläche'),
      p('in die heiße Pfanne', 'auf die heiße Plancha-Grillplatte'),
      p('in der heißen Pfanne', 'auf der heißen Plancha-Grillplatte'),
      p('aus der heißen Pfanne', 'von der heißen Plancha-Grillplatte'),
      p('in die Pfanne', 'auf die Plancha-Grillplatte'),
      p('in der Pfanne', 'auf der Plancha-Grillplatte'),
      p('aus der Pfanne', 'von der Plancha-Grillplatte'),
      p('die Pfanne', 'die Plancha-Grillplatte'),
      p('der Pfanne', 'der Plancha-Grillplatte'),
      p('Pfanne', 'Plancha-Grillplatte'),
    ];
  }
  if (baseId === 'pfanne' && toolId === 'teppan') {
    return [
      p('im heißen Pfannenboden', 'auf dem heißen Teppan'),
      p('Pfannenboden', 'Teppan-Fläche'),
      p('in die heiße Pfanne', 'auf den heißen Teppan'),
      p('in der heißen Pfanne', 'auf dem heißen Teppan'),
      p('aus der heißen Pfanne', 'vom heißen Teppan'),
      p('in die Pfanne', 'auf den Teppan'),
      p('in der Pfanne', 'auf dem Teppan'),
      p('aus der Pfanne', 'vom Teppan'),
      p('die Pfanne', 'den Teppan'),
      p('der Pfanne', 'dem Teppan'),
      p('Pfanne', 'Teppan'),
    ];
  }
  if (toolId === 'kuechenmaschine') {
    if (baseId === 'schneebesen') {
      return [p('Schneebesen', 'Rührwerk der Küchenmaschine mit Kochfunktion'), p('Rührbesen', 'Rührwerk der Küchenmaschine mit Kochfunktion')];
    }
    if (baseId === 'handmixer') {
      return [p('Handmixer', 'Küchenmaschine mit Kochfunktion'), p('Handrührgerät', 'Küchenmaschine mit Kochfunktion')];
    }
    if (baseId === 'mixer') {
      return [p('Standmixer', 'Küchenmaschine mit Kochfunktion'), p('Mixer', 'Küchenmaschine mit Kochfunktion')];
    }
    if (baseId === 'stabmixer') {
      return [p('Pürierstab', 'Küchenmaschine mit Kochfunktion'), p('Stabmixer', 'Küchenmaschine mit Kochfunktion')];
    }
    if (baseId === 'blender') {
      return [p('Blender', 'Küchenmaschine mit Kochfunktion')];
    }
    if (baseId === 'moulinette') {
      return [p('Moulinette', 'Küchenmaschine mit Kochfunktion'), p('Küchenhacke', 'Küchenmaschine mit Kochfunktion')];
    }
    if (baseId === 'waage') {
      return [
        p('Küchenwaage', 'Küchenmaschine mit integrierter Waage'),
        p('Waage', 'Küchenmaschine mit integrierter Waage'),
      ];
    }
    if (baseId === 'topf') {
      return [
        p('in einem Topf', 'im Behälter der Küchenmaschine'),
        p('im Topf', 'im Behälter der Küchenmaschine'),
        p('in den Topf', 'in den Behälter der Küchenmaschine'),
        p('aus dem Topf', 'aus dem Behälter der Küchenmaschine'),
        p('den Topf', 'den Behälter der Küchenmaschine'),
        p('der Topf', 'der Behälter der Küchenmaschine'),
        p('Topf', 'Behälter der Küchenmaschine'),
      ];
    }
    if (baseId === 'herd') {
      return [
        p('auf dem Herd', 'auf der Kochfunktion der Küchenmaschine'),
        p('auf den Herd', 'auf die Kochfunktion der Küchenmaschine'),
        p('an den Herd', 'an die Kochfunktion der Küchenmaschine'),
        p('vom Herd', 'von der Küchenmaschine'),
        p('am Herd', 'an der Küchenmaschine'),
        p('den Herd', 'die Küchenmaschine'),
        p('der Herd', 'die Küchenmaschine'),
        p('Herd', 'Kochfunktion der Küchenmaschine'),
      ];
    }
  }
  if (baseId === 'schneebesen' && toolId === 'handmixer') {
    return [p('Schneebesen', 'Handmixer'), p('Rührbesen', 'Rührbesen des Handmixers')];
  }
  const baseName = catalog.find((item) => item.id === baseId)?.name;
  const toolName = catalog.find((item) => item.id === toolId)?.name;
  if (baseName && toolName && baseName !== toolName) {
    return [[boundaryPattern(baseName), toolName]];
  }
  return [];
}

function replaceTextForReplacement(
  text: string,
  baseId: string,
  toolId: string,
  catalog: EquipmentItem[],
): string {
  let result = replacePatterns(text, replacementPatterns(toolId, baseId, catalog));
  if (baseId === 'topf' || baseId === 'herd') {
    result = result.replace(
      /Behälter der Küchenmaschine auf (?:die|der) Kochfunktion der Küchenmaschine/g,
      'Behälter der Küchenmaschine',
    );
  }
  return result;
}

function adaptBowlText(text: string): string {
  return replacePatterns(text, [
    [boundaryPattern('in einer großen Schüssel'), 'im Behälter der Küchenmaschine'],
    [boundaryPattern('in einer Schüssel'), 'im Behälter der Küchenmaschine'],
    [boundaryPattern('in die Schüssel'), 'in den Behälter der Küchenmaschine'],
    [boundaryPattern('aus der Schüssel'), 'aus dem Behälter der Küchenmaschine'],
    [boundaryPattern('die Schüssel'), 'den Behälter der Küchenmaschine'],
    [boundaryPattern('der Schüssel'), 'des Behälters der Küchenmaschine'],
    [boundaryPattern('Schüssel'), 'Behälter der Küchenmaschine'],
  ]);
}

function contextualToolPhrase(toolId: string, catalog: EquipmentItem[]): string {
  if (toolId === 'moulinette') return 'mit der Moulinette';
  if (toolId === 'blender') return 'mit dem Blender';
  if (toolId === 'brotschneidemaschine') return 'mit der Brotschneidemaschine';
  const name = catalog.find((item) => item.id === toolId)?.name ?? toolId;
  return `mit ${name}`;
}

function ruleMatchesText(text: string, rule: EquipmentContextRule): boolean {
  const normalized = normalizeText(text);
  if (!rule.keywords.some((keyword) => normalized.includes(normalizeText(keyword)))) return false;
  if (!rule.verbs || rule.verbs.length === 0) return true;
  return rule.verbs.some((verb) => new RegExp(`\\b${escapeRegExp(normalizeText(verb))}\\w*`).test(normalized));
}

function stepMatchesContextRule(
  step: Pick<CookingStep, 'title' | 'instruction' | 'equipmentState'>,
  rule: EquipmentContextRule,
): boolean {
  return ruleMatchesText(`${step.title} ${step.instruction} ${step.equipmentState ?? ''}`, rule);
}

function recipeHasContextualMatch(recipe: Recipe, rule: EquipmentContextRule): boolean {
  return recipe.steps.some((step) => stepMatchesContextRule(step, rule));
}

function isBreadContextRule(rule: EquipmentContextRule): boolean {
  return rule.keywords.some((keyword) => /brot|baguette|toast|brioche|bagel|laib|stollen/i.test(keyword));
}

function transformHerbInstruction(
  instruction: string,
  phrase: string,
  rule: EquipmentContextRule,
): { instruction: string; changed: boolean } {
  const segments = instruction.match(/[^.!?]+[.!?]*\s*/g) ?? [instruction];
  let changed = false;
  const result = segments
    .map((segment) => {
      if (!stepMatchesContextRule({ title: '', instruction: segment }, rule)) return segment;
      const parts = segment.split(/([,;]\s*)/);
      return parts
        .map((part) => {
          if (/^[,;]\s*$/.test(part)) return part;
          return part.replace(/\b(fein|grob)?\s*hacken\b/iu, (_match, grade: string | undefined) => {
            changed = true;
            return `${phrase} ${grade ?? 'fein'} zerkleinern`;
          });
        })
        .join('');
    })
    .join('');
  return { instruction: result, changed };
}

function hasKnifeCuttingVerb(text: string): boolean {
  return /\b(?:schneid|wurfel|wuerfel|schal|schael|reib|zupf|halbier|viertel|teil|hack|mahl)\w*/.test(
    normalizeText(text),
  );
}

function transformBreadInstruction(
  instruction: string,
  phrase: string,
  rule: EquipmentContextRule,
): { instruction: string; changed: boolean; remainingCutting: boolean } {
  const segments = instruction.match(/[^.!?]+[.!?]*\s*/g) ?? [instruction];
  let changed = false;
  let remainingCutting = false;
  const result = segments
    .map((segment) => {
      if (!stepMatchesContextRule({ title: '', instruction: segment }, rule)) {
        if (hasKnifeCuttingVerb(segment)) remainingCutting = true;
        return segment;
      }
      let segmentChanged = false;
      let next = segment.replace(
        /\bin\s+((?:[A-Za-zÄÖÜäöüß-]+\s+)?Scheiben)\s+schneiden\b/iu,
        (_match, form: string) => {
          segmentChanged = true;
          return `${phrase} in ${form} schneiden`;
        },
      );
      if (!segmentChanged) {
        next = next.replace(/\baufschneiden\b/iu, () => {
          segmentChanged = true;
          return `${phrase} aufschneiden`;
        });
      }
      if (!segmentChanged) {
        next = next.replace(/\bscheibenweise\s+schneiden\b/iu, () => {
          segmentChanged = true;
          return `${phrase} scheibenweise schneiden`;
        });
      }
      if (!segmentChanged) {
        next = next.replace(/\bschneiden\b/iu, () => {
          segmentChanged = true;
          return `${phrase} schneiden`;
        });
      }
      if (segmentChanged) {
        changed = true;
        if (/\b(?:wurfel|wuerfel|schal|schael|reib|zupf|halbier|viertel|teil|hack|mahl)\w*/.test(normalizeText(segment))) {
          remainingCutting = true;
        }
      } else if (hasKnifeCuttingVerb(segment)) {
        remainingCutting = true;
      }
      return next;
    })
    .join('');
  return { instruction: result, changed, remainingCutting };
}

function adaptContextualStep(
  step: CookingStep,
  toolId: string,
  rule: EquipmentContextRule,
  catalog: EquipmentItem[],
): { step: CookingStep; changed: boolean } {
  if (!stepMatchesContextRule(step, rule)) return { step, changed: false };
  const phrase = contextualToolPhrase(toolId, catalog);
  const bread = isBreadContextRule(rule);
  const herbResult = bread
    ? null
    : transformHerbInstruction(step.instruction, phrase, rule);
  const breadResult = bread
    ? transformBreadInstruction(step.instruction, phrase, rule)
    : null;
  const transformedInstruction = herbResult?.instruction ?? breadResult?.instruction ?? step.instruction;
  const changed = herbResult?.changed ?? breadResult?.changed ?? false;
  if (!changed) return { step, changed: false };
  const remainingCutting = breadResult
    ? breadResult.remainingCutting
    : hasKnifeCuttingVerb(transformedInstruction);
  let ids = [...(step.equipmentIds ?? [])];
  if (!remainingCutting) {
    ids = ids.map((id) => (id === rule.id || id === 'schneidebrett' ? toolId : id));
    if (!ids.includes(toolId)) ids.push(toolId);
  } else if (!ids.includes(toolId)) {
    ids.push(toolId);
  }
  ids = dedupeIds(ids);
  return {
    step: {
      ...step,
      instruction: transformedInstruction,
      equipmentIds: ids.length > 0 ? ids : undefined,
    },
    changed: true,
  };
}

function contextualCoversRecipeTool(
  recipe: Recipe,
  toolId: string,
  rule: EquipmentContextRule,
  catalog: EquipmentItem[],
): boolean {
  let referenced = 0;
  for (const step of recipe.steps) {
    if (!(step.equipmentIds ?? []).includes(rule.id)) continue;
    referenced += 1;
    const adapted = adaptContextualStep(step, toolId, rule, catalog);
    if (!adapted.changed) return false;
    if ((adapted.step.equipmentIds ?? []).includes(rule.id)) return false;
  }
  return referenced > 0;
}

function recipeHerdOnlyWithPot(recipe: Recipe): boolean {
  let used = false;
  for (const step of recipe.steps) {
    if (!(step.equipmentIds ?? []).includes('herd')) continue;
    used = true;
    const usesPot =
      (step.equipmentIds ?? []).includes('topf') || textMentionsBaseTool(step.instruction, 'topf');
    if (!usesPot) return false;
  }
  return used;
}

export function recipeEquipmentReplacements(
  recipe: Recipe,
  catalog: EquipmentItem[],
  selected: string[],
): Map<string, string> {
  const replacements = equipmentReplacements(catalog, selected);
  const byId = new Map(catalog.map((item) => [item.id, item]));
  for (const [replacedId, replacerId] of Array.from(replacements)) {
    if (replacedId === 'herd' && replacerId === 'kuechenmaschine' && !recipeHerdOnlyWithPot(recipe)) {
      replacements.delete(replacedId);
    }
  }
  for (const [key, variant] of Object.entries(recipe.flowVariants ?? {})) {
    if (!selected.includes(key)) continue;
    for (const replacedId of variant.replacesEquipmentIds ?? []) {
      if (replacedId === key || !selected.includes(replacedId)) continue;
      if (!replacements.has(replacedId) && !replacements.has(key)) {
        replacements.set(replacedId, key);
      }
    }
  }
  for (const toolId of selected) {
    const tool = byId.get(toolId);
    if (!tool?.contextualReplaces) continue;
    for (const rule of tool.contextualReplaces) {
      if (!selected.includes(rule.id) || replacements.has(rule.id)) continue;
      if (contextualCoversRecipeTool(recipe, toolId, rule, catalog)) {
        replacements.set(rule.id, toolId);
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

function buildAutoReplacementMap(equipmentIds: string[], catalog: EquipmentItem[]): Map<string, string> {
  const byId = new Map(catalog.map((item) => [item.id, item]));
  const map = new Map<string, string>();
  for (const toolId of equipmentIds) {
    const tool = byId.get(toolId);
    for (const baseId of tool?.autoReplacesIds ?? []) {
      if (!map.has(baseId)) map.set(baseId, toolId);
    }
  }
  return map;
}

function adaptStepAutomatically(
  step: CookingStep,
  equipmentIds: string[],
  catalog: EquipmentItem[],
): ResolvedStep | null {
  const autoMap = buildAutoReplacementMap(equipmentIds, catalog);
  const originalIds = step.equipmentIds ?? [];
  let ids = [...originalIds];
  let instruction = step.instruction;
  let equipmentState = step.equipmentState;
  const appliedTools: string[] = [];
  const applyTool = (toolId: string) => {
    if (!appliedTools.includes(toolId)) appliedTools.push(toolId);
  };

  for (const [baseId, toolId] of autoMap) {
    if (baseId === 'herd' && toolId === 'kuechenmaschine') {
      const usesPot = originalIds.includes('topf') || textMentionsBaseTool(step.instruction, 'topf', catalog);
      if (!usesPot) continue;
    }
    const inEquipment = originalIds.includes(baseId);
    const inText =
      textMentionsBaseTool(step.instruction, baseId, catalog) ||
      textMentionsBaseTool(step.equipmentState, baseId, catalog);
    if (!inEquipment && !inText) continue;
    if (inEquipment) {
      ids = dedupeIds(ids.map((id) => (id === baseId ? toolId : id)));
    }
    const nextInstruction = replaceTextForReplacement(instruction, baseId, toolId, catalog);
    const instructionChanged = nextInstruction !== instruction;
    instruction = nextInstruction;
    let stateChanged = false;
    if (equipmentState) {
      const nextState = replaceTextForReplacement(equipmentState, baseId, toolId, catalog);
      stateChanged = nextState !== equipmentState;
      equipmentState = nextState;
    }
    if (instructionChanged || stateChanged || inEquipment) {
      if ((instructionChanged || stateChanged) && !ids.includes(toolId)) ids.push(toolId);
      applyTool(toolId);
    }
  }

  if (appliedTools.includes('kuechenmaschine')) {
    const beforeInstruction = instruction;
    instruction = adaptBowlText(instruction);
    if (equipmentState) equipmentState = adaptBowlText(equipmentState);
    if (instruction !== beforeInstruction && ids.includes('schuessel')) {
      ids = dedupeIds(ids.map((id) => (id === 'schuessel' ? 'kuechenmaschine' : id)));
    }
  }

  let currentStep: CookingStep = {
    ...step,
    instruction,
    equipmentIds: ids.length > 0 ? dedupeIds(ids) : undefined,
    equipmentState,
  };

  for (const toolId of equipmentIds) {
    const tool = catalog.find((item) => item.id === toolId);
    if (!tool?.contextualReplaces) continue;
    for (const rule of tool.contextualReplaces) {
      const adapted = adaptContextualStep(currentStep, toolId, rule, catalog);
      if (!adapted.changed) continue;
      currentStep = adapted.step;
      applyTool(toolId);
      break;
    }
  }

  if (appliedTools.length === 0) return null;
  return {
    ...currentStep,
    variantEquipmentId: appliedTools[0],
  };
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
        activity: variant.activity ?? step.activity,
        equipmentState: variant.equipmentState ?? step.equipmentState,
        equipmentIds:
          variant.equipmentIds ?? substituteEquipmentIds(step.equipmentIds, variantKey, catalog),
        tests: variant.tests ?? step.tests,
        variantEquipmentId: variantKey,
      };
    }
  }
  if (catalog.length > 0) {
    const adapted = adaptStepAutomatically(step, equipmentIds, catalog);
    if (adapted) return adapted;
  }
  return { ...step };
}

export function adaptTextToEquipmentReplacements(
  text: string,
  replacements: Map<string, string>,
  catalog: EquipmentItem[],
): string {
  let result = text;
  for (const [baseId, toolId] of replacements) {
    result = replaceTextForReplacement(result, baseId, toolId, catalog);
  }
  return result;
}

export function mapEquipmentIdsWithReplacements(
  ids: string[] | undefined,
  replacements: Map<string, string>,
): string[] | undefined {
  if (!ids) return undefined;
  return dedupeIds(ids.map((id) => replacements.get(id) ?? id));
}

export function equipmentAdaptsRecipe(
  recipe: Recipe,
  item: EquipmentItem,
  catalog: EquipmentItem[],
): boolean {
  if (variantEquipmentIds(recipe).includes(item.id)) return true;
  if ((item.autoReplacesIds ?? []).some((baseId) => recipeUsesEquipment(recipe, baseId, catalog))) {
    return true;
  }
  if ((item.contextualReplaces ?? []).some((rule) => recipeHasContextualMatch(recipe, rule))) {
    return true;
  }
  return false;
}

export function recipeRelevantEquipmentIds(recipe: Recipe, catalog: EquipmentItem[]): string[] {
  const equipmentIds = new Set(recipeEquipmentIds(recipe));
  const ids = new Set(equipmentIds);
  const text = normalizeText(recipeMatchingText(recipe));
  const usesEquipment = (baseId: string): boolean => {
    if (equipmentIds.has(baseId)) return true;
    return toolAliases(baseId, catalog).some((alias) => text.includes(normalizeText(alias)));
  };
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of catalog) {
      if (ids.has(item.id)) continue;
      const nameAliases = EQUIPMENT_NAME_ALIASES[item.id] ?? [item.name];
      const nameMatch = nameAliases.some((alias) => text.includes(normalizeText(alias)));
      const autoMatch = (item.autoReplacesIds ?? []).some((baseId) => usesEquipment(baseId));
      const contextualMatch = (item.contextualReplaces ?? []).some((rule) =>
        recipeHasContextualMatch(recipe, rule),
      );
      if (nameMatch || autoMatch || contextualMatch) {
        ids.add(item.id);
        changed = true;
      }
    }
  }
  return Array.from(ids);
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
