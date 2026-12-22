import { compileRecipe, hasCompiler, isCompilerSelectionReady, resolveCompilerSelection } from './foodCompiler.ts';
import { isEquipmentHeatUpTask, preparationChecklist } from './prepRequirements.ts';
import {
  getSelectedEquipment,
  normalizeText,
  resolveRecipePhases,
  resolveRecipeSteps,
  stepStartOffsets,
} from './recipes.ts';
import { resolveSubRecipes } from './subRecipes.ts';
import type {
  AssistantHandoff,
  AssistantLaneWait,
  AssistantPlan,
  AssistantRole,
  AssistantScenario,
  AssistantTask,
  AssistantTaskActivity,
  EquipmentItem,
  PreparationTask,
  ProcessingItem,
  ProductionRate,
  Recipe,
  StepTest,
  TaskActivity,
} from './types';

export const MIN_ASSISTANTS = 1;
export const MIN_TIMELINE_ASSISTANTS = 0;
export const MAX_ASSISTANTS = 6;
export const ASSISTANT_PLAN_VERSION = 1;

type TaskCategory = 'prep' | 'parallel' | 'oven' | 'sauce' | 'stove' | 'general';

const CATEGORY_NAMES: Partial<Record<TaskCategory, string>> = {
  prep: 'Vorbereitung',
  parallel: 'Beilage',
  oven: 'Ofen',
  sauce: 'Sauce',
};

const TASK_KIND_TITLE_SUFFIXES: Record<AssistantTask['kind'], string> = {
  preparation: 'Vorbereitung',
  step: 'Rezeptschritt',
};

const POOL_CATEGORIES: TaskCategory[] = ['prep', 'parallel', 'oven', 'sauce'];

const OVEN_EQUIPMENT = new Set(['backofen', 'ofen', 'airfryer', 'dampfgarer', 'mikrowelle', 'grill', 'pizzaofen']);
const STOVE_EQUIPMENT = new Set(['herd', 'topf', 'pfanne', 'plancha', 'fritteuse', 'grillpfanne', 'bratpfanne', 'kochfeld']);

export interface BuildAssistantPlanInput {
  recipe: Recipe;
  catalog?: EquipmentItem[];
  processings?: ProcessingItem[];
  scenario: AssistantScenario;
  taskAssignments?: Record<string, string>;
}

export interface PreparationSubtask {
  id?: string;
  title: string;
  instruction: string;
  durationMinutes?: number;
  activity?: TaskActivity;
  processings?: string[];
  ingredientIds: string[];
  equipmentIds: string[];
  tests?: StepTest[];
}

const COOKING_VERBS = [
  'abdecken',
  'abgießen',
  'abkühlen',
  'abmessen',
  'abschmecken',
  'abschrecken',
  'abspülen',
  'abtropfen',
  'abwiegen',
  'anbraten',
  'aufheizen',
  'auflösen',
  'aufsetzen',
  'ausspülen',
  'backen',
  'bereitlegen',
  'bereitstellen',
  'bestreichen',
  'braten',
  'dämpfen',
  'durchkneten',
  'einlegen',
  'einweichen',
  'entfernen',
  'enthäuten',
  'entkernen',
  'erhitzen',
  'fermentieren',
  'filtern',
  'frittieren',
  'garen',
  'gehen lassen',
  'griffbereit hinstellen',
  'halbieren',
  'hacken',
  'hinstellen',
  'kneten',
  'kochen',
  'kühlen',
  'mahlen',
  'marinieren',
  'mischen',
  'pfeffern',
  'pressen',
  'putzen',
  'pürieren',
  'reiben',
  'ruhen lassen',
  'salzen',
  'schälen',
  'schmelzen',
  'schmoren',
  'schneiden',
  'schütteln',
  'sieben',
  'teilen',
  'trocken tupfen',
  'trocknen',
  'tupfen',
  'überbacken',
  'verrühren',
  'verlesen',
  'vierteln',
  'vorbereiten',
  'vorheizen',
  'waschen',
  'wenden',
  'wiegen',
  'würfeln',
  'würzen',
  'zerdrücken',
  'zerkleinern',
  'zerstoßen',
  'ziehen lassen',
  'zupfen',
  'zusammenstellen',
  'zustellen',
];

interface ActionVocabulary {
  normalizedVerbs: string[];
  singleWordVerbs: Set<string>;
}

function buildActionVocabulary(processings: ProcessingItem[] = []): ActionVocabulary {
  const verbs = [...COOKING_VERBS];
  for (const item of processings) {
    const explicitAction = item.action?.trim();
    if (explicitAction) {
      verbs.push(explicitAction);
      continue;
    }
    const name = item.name?.trim() ?? '';
    if (/^[a-zäöüß]+(?:en|eln|ern|ieren)$/i.test(name) && !name.includes(' ')) {
      verbs.push(name);
    }
  }
  const normalizedVerbs = Array.from(new Set(verbs.map((verb) => normalizeText(verb))));
  return {
    normalizedVerbs,
    singleWordVerbs: new Set(normalizedVerbs.filter((verb) => !verb.includes(' '))),
  };
}

const DEFAULT_VOCABULARY = buildActionVocabulary();
const ACTION_ADVERBS = new Set([
  'abgedeckt',
  'anschliessend',
  'butterweich',
  'dann',
  'danach',
  'dunn',
  'etwa',
  'fein',
  'frisch',
  'grob',
  'griffbereit',
  'grundlich',
  'gut',
  'in',
  'kalt',
  'klein',
  'kurz',
  'lauwarm',
  'leicht',
  'mit',
  'mundgerechte',
  'ohne',
  'optional',
  'rundherum',
  'trocken',
  'warm',
  'wie',
  'zuerst',
  'zwischen',
]);
const PURE_WAIT_RE =
  /\b(?:ruhen|gehen lassen|einweichen|ziehen lassen|marinieren|abkuhlen|kuhlen|kuhl|kalt stellen|stehen lassen|quellen|abtropfen|fermentieren|antauen|auftauen|durchziehen)\b/;
const PROCESS_WAIT_RE =
  /(vorheiz|aufheiz|backen|uberbacken|gratinieren|schmoren|kocheln|dampfen|garen|frittieren|timer)/;
const HEAT_WAIT_RE = /(vorheiz|aufheiz)/;
const GENERIC_PREP_RE =
  /(alle zutaten|wie in den schritten|arbeitsflache und|arbeitsplatz einrichten|zutaten vorbereiten)/;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasCookingVerb(text: string, vocabulary: ActionVocabulary = DEFAULT_VOCABULARY): boolean {
  const normalized = normalizeText(text);
  return vocabulary.normalizedVerbs.some((verb) => {
    const pattern = new RegExp(`(^|[^a-z])${escapeRegExp(verb)}([^a-z]|$)`);
    return pattern.test(normalized);
  });
}

function startsWithAction(text: string, vocabulary: ActionVocabulary = DEFAULT_VOCABULARY): boolean {
  const normalized = normalizeText(text).trim();
  if (!normalized) return false;
  const first = normalized.split(/\s+/)[0] ?? '';
  if (ACTION_ADVERBS.has(first)) return true;
  return vocabulary.normalizedVerbs.some(
    (verb) => normalized === verb || normalized.startsWith(`${verb} `),
  );
}

function splitSentenceClauses(
  sentence: string,
  vocabulary: ActionVocabulary = DEFAULT_VOCABULARY,
): string[] {
  const parts = sentence.split(/(,(?!\d)\s*|\s+und\s+)/i);
  const clauses: string[] = [];
  let current = '';
  for (let index = 0; index < parts.length; index += 2) {
    const part = parts[index]?.trim() ?? '';
    const separator = parts[index + 1] ?? '';
    if (!part) continue;
    if (!current) {
      current = part;
      continue;
    }
    const startsClause =
      hasCookingVerb(part, vocabulary) &&
      (startsWithAction(part, vocabulary) || hasCookingVerb(current, vocabulary));
    if (startsClause) {
      clauses.push(current);
      current = part;
    } else {
      const joiner = separator.trim() === ',' ? ', ' : ' und ';
      current = `${current}${joiner}${part}`;
    }
  }
  if (current) clauses.push(current);
  return clauses;
}

function extractSubject(clause: string, vocabulary: ActionVocabulary = DEFAULT_VOCABULARY): string {
  const words = clause.trim().split(/\s+/).filter(Boolean);
  const subject: string[] = [];
  for (const word of words) {
    const normalized = normalizeText(word).replace(/[^a-z0-9-]/g, '');
    if (!normalized) continue;
    if (vocabulary.singleWordVerbs.has(normalized) || ACTION_ADVERBS.has(normalized)) break;
    subject.push(word);
    if (subject.length >= 5) break;
  }
  return subject.join(' ');
}

function cleanClause(clause: string): string {
  const trimmed = clause
    .replace(/\s+/g, ' ')
    .replace(/^[,;:.\-–\s]+|[,;:.\-–\s]+$/g, '')
    .trim();
  if (!trimmed) return '';
  return `${trimmed[0].toLocaleUpperCase('de-DE')}${trimmed.slice(1)}`;
}

function normalizeSeasoningPhrases(text: string): string {
  return text
    .replace(/\b(?:salzen\s+und\s+pfeffern|pfeffern\s+und\s+salzen)\b/gi, 'würzen')
    .replace(/\bsalzen\s*,\s*pfeffern\b/gi, 'würzen')
    .replace(/\b(?:mit\s+)?salz\s+und\s+pfeffer\s+(?:würzen|abschmecken|bestreuen|zugeben)\b/gi, 'würzen');
}

function splitActionText(
  text: string,
  vocabulary: ActionVocabulary = DEFAULT_VOCABULARY,
): string[] {
  const sentences = normalizeSeasoningPhrases(text)
    .replace(/\s+/g, ' ')
    .trim()
    .split(/[.!?](?:\s+|$)|;\s*/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const clauses: string[] = [];
  for (const sentence of sentences) {
    const rawClauses = splitSentenceClauses(sentence, vocabulary);
    const firstSubject = rawClauses.length > 1 ? extractSubject(rawClauses[0], vocabulary) : '';
    const prefixSubject = firstSubject && firstSubject.split(/\s+/).length <= 4;
    rawClauses.forEach((rawClause, index) => {
      let clause = rawClause;
      if (
        index > 0 &&
        startsWithAction(clause, vocabulary) &&
        !extractSubject(clause, vocabulary) &&
        prefixSubject
      ) {
        clause = `${firstSubject} ${clause}`;
      }
      const cleaned = cleanClause(clause);
      if (cleaned.length >= 3) clauses.push(cleaned);
    });
  }
  return clauses;
}

function matchIngredientIds(text: string, recipe: Recipe): string[] {
  const normalizedText = normalizeText(text);
  const matched: string[] = [];
  for (const ingredient of recipe.ingredients) {
    const name = normalizeText(ingredient.name);
    if (name.length < 3) continue;
    const stem = name.length > 4 ? name.replace(/(en|er|e|n|s)$/, '') : name;
    const stemMatch = stem.length >= 4 && normalizedText.includes(stem);
    if (normalizedText.includes(name) || stemMatch) matched.push(ingredient.id);
  }
  return matched;
}

function processingActivity(
  ids: string[] | undefined,
  processings: ProcessingItem[],
): TaskActivity | undefined {
  for (const id of ids ?? []) {
    const explicit = processings.find((item) => item.id === id)?.activity;
    if (explicit) return explicit;
  }
  return undefined;
}

export function splitPreparationTask(
  task: PreparationTask,
  recipe: Recipe,
  processings: ProcessingItem[] = [],
): PreparationSubtask[] {
  const duration = task.durationMinutes;
  if (task.subtasks && task.subtasks.length > 0) {
    const totalDuration = task.durationMinutes ?? 0;
    const definedDuration = task.subtasks.reduce(
      (sum, subtask) => sum + (typeof subtask.durationMinutes === 'number' ? subtask.durationMinutes : 0),
      0,
    );
    const undefinedSubs = task.subtasks.filter((subtask) => typeof subtask.durationMinutes !== 'number');
    const remaining = Math.max(0, totalDuration - definedDuration);
    const perUndefined = undefinedSubs.length > 0 ? Math.floor(remaining / undefinedSubs.length) : 0;
    const remainder =
      undefinedSubs.length > 0 ? remaining - perUndefined * undefinedSubs.length : 0;
    let undefinedIndex = 0;
    return task.subtasks.map((subtask) => {
      let minutes = subtask.durationMinutes;
      if (minutes === undefined) {
        if (undefinedSubs.length > 0 && (totalDuration > 0 || remaining > 0)) {
          minutes = perUndefined + (undefinedIndex === undefinedSubs.length - 1 ? remainder : 0);
          undefinedIndex += 1;
        } else if (totalDuration > 0) {
          minutes = Math.floor(totalDuration / Math.max(1, task.subtasks!.length));
        }
      }
      return {
        id: subtask.id,
        title: subtask.title,
        instruction: subtask.description?.trim() || subtask.title,
        durationMinutes: minutes,
        activity: subtask.activity ?? processingActivity(subtask.processings, processings) ?? task.activity,
        processings: subtask.processings ? [...subtask.processings] : undefined,
        ingredientIds: subtask.ingredientIds ?? task.ingredientIds ?? [],
        equipmentIds: subtask.equipmentIds ?? task.equipmentIds ?? [],
        tests:
          subtask.tests ??
          (task.subtasks!.length === 1 && task.tests ? task.tests.map((test) => ({ ...test })) : undefined),
      };
    });
  }

  const single: PreparationSubtask[] = [
    {
      title: task.title,
      instruction: task.description ?? task.title,
      durationMinutes: task.durationMinutes,
      activity: task.activity,
      ingredientIds: [...(task.ingredientIds ?? [])],
      equipmentIds: [...(task.equipmentIds ?? [])],
      tests: task.tests ? task.tests.map((test) => ({ ...test })) : undefined,
    },
  ];
  if (!duration || duration < 4 || duration > 90) return single;
  const vocabulary = buildActionVocabulary(processings);

  let clauses = splitActionText(task.title, vocabulary);
  if (clauses.length < 2) {
    const description = task.description?.trim() ?? '';
    if (!description || GENERIC_PREP_RE.test(normalizeText(description))) return single;
    clauses = splitActionText(description, vocabulary);
  }
  if (clauses.length < 2) return single;
  const derived = derivedSubtasks(
    clauses,
    duration,
    recipe,
    task.ingredientIds ?? [],
    task.equipmentIds ?? [],
  ).map((subtask) => ({ ...subtask, activity: task.activity }));
  return derived.length > 1 ? derived : single;
}

function derivedSubtasks(
  clauses: string[],
  duration: number | undefined,
  recipe: Recipe,
  fallbackIngredientIds: string[],
  fallbackEquipmentIds: string[],
): PreparationSubtask[] {
  if (!duration || duration < 4 || duration > 90) return [];
  if (clauses.length < 2) return [];
  const limited = clauses.slice(0, 8);
  const count = limited.length;
  const base = Math.floor(duration / count);
  if (base < 1) return [];

  return limited.map((clause, index) => {
    const minutes = index === count - 1 ? duration - base * (count - 1) : base;
    const matchedIngredients = matchIngredientIds(clause, recipe);
    return {
      title: clause,
      instruction: clause,
      durationMinutes: minutes,
      ingredientIds: matchedIngredients.length > 0 ? matchedIngredients : [...fallbackIngredientIds],
      equipmentIds: [...fallbackEquipmentIds],
    };
  });
}

export function splitStepTask(
  step: Recipe['steps'][number],
  recipe: Recipe,
  processings: ProcessingItem[] = [],
): PreparationSubtask[] {
  const fallbackIngredientIds = (step.ingredients ?? []).map((ingredient) => ingredient.id);
  const fallbackEquipmentIds = step.equipmentIds ?? [];
  const single: PreparationSubtask[] = [
    {
      title: step.title,
      instruction: step.instruction,
      durationMinutes: step.durationMinutes,
      activity: step.activity,
      ingredientIds: [...fallbackIngredientIds],
      equipmentIds: [...fallbackEquipmentIds],
    },
  ];
  if (step.backgroundTimer) return single;
  const clauses = splitActionText(step.instruction, buildActionVocabulary(processings));
  const derived = derivedSubtasks(
    clauses,
    step.durationMinutes,
    recipe,
    fallbackIngredientIds,
    fallbackEquipmentIds,
  ).map((subtask) => ({ ...subtask, activity: step.activity }));
  return derived.length > 1 ? derived : single;
}

export type TaskSubstepTiming = {
  title: string;
  instruction: string;
  durationMinutes?: number;
  activity?: TaskActivity;
};

export type TaskTimingLike = {
  title: string;
  instruction: string;
  durationMinutes?: number;
  activity?: TaskActivity;
  productionRate?: ProductionRate;
  backgroundTimer?: { label: string; minutes: number; alertText?: string };
  substeps?: TaskSubstepTiming[];
};

export function productionRateTotalMinutes(rate: ProductionRate): number {
  return (rate.setupMinutes ?? 0) + rate.itemCount * rate.minutesPerItem;
}

export function productionRateFirstItemMinutes(rate: ProductionRate): number {
  return (rate.setupMinutes ?? 0) + rate.minutesPerItem;
}

export function pipelineRatesMatch(producer: TaskTimingLike, consumer: TaskTimingLike): boolean {
  const producerRate = producer.productionRate;
  const consumerRate = consumer.productionRate;
  return Boolean(
    producerRate &&
      consumerRate &&
      producerRate.itemCount > 0 &&
      producerRate.minutesPerItem > 0 &&
      consumerRate.minutesPerItem > 0 &&
      producerRate.itemCount === consumerRate.itemCount,
  );
}

export function pipelineConsumerStart(
  producerStart: number,
  producer: TaskTimingLike,
  consumer: TaskTimingLike,
): number {
  const producerRate = producer.productionRate;
  const consumerRate = consumer.productionRate;
  if (!producerRate || !consumerRate) return producerStart + taskSpanMinutes(producer);
  const producerSetup = producerRate.setupMinutes ?? 0;
  const consumerSetup = consumerRate.setupMinutes ?? 0;
  let earliest = Number.NEGATIVE_INFINITY;
  for (let item = 1; item <= consumerRate.itemCount; item += 1) {
    const emission = producerStart + producerSetup + item * producerRate.minutesPerItem;
    const needOffset = consumerSetup + (item - 1) * consumerRate.minutesPerItem;
    earliest = Math.max(earliest, emission - needOffset);
  }
  return earliest;
}

export function pipelineProducerLatestStart(
  consumerStart: number,
  producer: TaskTimingLike,
  consumer: TaskTimingLike,
): number {
  const producerRate = producer.productionRate;
  const consumerRate = consumer.productionRate;
  if (!producerRate || !consumerRate) return consumerStart - taskSpanMinutes(producer);
  const producerSetup = producerRate.setupMinutes ?? 0;
  const consumerSetup = consumerRate.setupMinutes ?? 0;
  let latest = Number.POSITIVE_INFINITY;
  for (let item = 1; item <= consumerRate.itemCount; item += 1) {
    const emissionOffset = producerSetup + item * producerRate.minutesPerItem;
    const needOffset = consumerSetup + (item - 1) * consumerRate.minutesPerItem;
    latest = Math.min(latest, consumerStart + needOffset - emissionOffset);
  }
  return latest;
}

function clauseActivity(
  title: string,
  instruction: string,
  explicit?: TaskActivity,
): AssistantTaskActivity {
  if (explicit === 'waiting') return 'waiting';
  if (explicit === 'busy') return 'busy';
  const text = normalizeText(`${title} ${instruction}`);
  return PURE_WAIT_RE.test(text) || PROCESS_WAIT_RE.test(text) ? 'waiting' : 'busy';
}

function clauseActiveMinutes(
  title: string,
  instruction: string,
  span: number,
  explicit?: TaskActivity,
): number {
  if (span <= 0) return 0;
  if (explicit === 'waiting') return 0;
  if (explicit === 'busy') return span;
  if (clauseActivity(title, instruction) === 'busy') return span;
  const text = normalizeText(`${title} ${instruction}`);
  if (PURE_WAIT_RE.test(text) || HEAT_WAIT_RE.test(text)) return 0;
  return Math.min(2, span);
}

export function taskActivity(task: TaskTimingLike): AssistantTaskActivity {
  if (task.activity === 'waiting' || task.activity === 'busy') return task.activity;
  if (task.backgroundTimer) return 'waiting';
  if (task.substeps && task.substeps.length > 0) {
    return task.substeps.some((substep) => clauseActivity(substep.title, substep.instruction, substep.activity) === 'busy')
      ? 'busy'
      : 'waiting';
  }
  return clauseActivity(task.title, task.instruction);
}

export function taskSpanMinutes(task: TaskTimingLike): number {
  const duration = task.durationMinutes ?? 0;
  const timer = task.backgroundTimer?.minutes ?? 0;
  return Math.max(duration, timer, 0);
}

export function taskActiveMinutes(task: TaskTimingLike): number {
  const span = taskSpanMinutes(task);
  if (span <= 0) return 0;
  if (task.activity === 'waiting') return 0;
  if (task.activity === 'busy') return span;
  if (task.backgroundTimer) {
    const text = normalizeText(`${task.title} ${task.instruction}`);
    return HEAT_WAIT_RE.test(text) ? 0 : Math.min(2, span);
  }
  if (task.substeps && task.substeps.length > 0) {
    const active = task.substeps.reduce((sum, substep) => {
      const substepSpan =
        typeof substep.durationMinutes === 'number' && substep.durationMinutes > 0
          ? substep.durationMinutes
          : 0;
      return sum + clauseActiveMinutes(substep.title, substep.instruction, substepSpan, substep.activity);
    }, 0);
    return Math.min(span, active);
  }
  return clauseActiveMinutes(task.title, task.instruction, span, task.activity);
}

export function taskWaitMinutes(task: TaskTimingLike): number {
  return Math.max(0, taskSpanMinutes(task) - taskActiveMinutes(task));
}

function intervalOverlaps(start: number, end: number, otherStart: number, otherEnd: number): boolean {
  return start < otherEnd && otherStart < end;
}

export function waitActivityForInterval<T extends TaskTimingLike & { startOffsetMinutes: number }>(
  start: number,
  end: number,
  roleTasks: T[],
  excluded?: T,
): 'waiting' | 'blocked' {
  if (end <= start) return 'blocked';
  const hasOtherWork = roleTasks.some((other) => {
    if (other === excluded) return false;
    const active = taskActiveMinutes(other);
    if (active <= 0) return false;
    return intervalOverlaps(other.startOffsetMinutes, other.startOffsetMinutes + active, start, end);
  });
  return hasOtherWork ? 'waiting' : 'blocked';
}

export function taskWaitActivity<T extends TaskTimingLike & { startOffsetMinutes: number }>(
  task: T,
  roleTasks: T[],
): 'waiting' | 'blocked' | null {
  const span = taskSpanMinutes(task);
  const active = taskActiveMinutes(task);
  if (span - active <= 0) return null;
  return waitActivityForInterval(
    task.startOffsetMinutes + active,
    task.startOffsetMinutes + span,
    roleTasks,
    task,
  );
}

export function taskScheduleActivity<T extends TaskTimingLike & { startOffsetMinutes: number }>(
  task: T,
  roleTasks: T[],
): AssistantTaskActivity {
  if (taskActiveMinutes(task) > 0) return 'busy';
  return taskWaitActivity(task, roleTasks) ?? 'busy';
}

export interface TimelineRowEntry {
  id: string;
  startMinutes: number;
  endMinutes: number;
}

export function layoutTimelineRows(entries: TimelineRowEntry[]): {
  rows: Map<string, number>;
  rowCount: number;
} {
  const sorted = [...entries].sort(
    (a, b) =>
      a.startMinutes - b.startMinutes ||
      a.endMinutes - b.endMinutes ||
      a.id.localeCompare(b.id),
  );
  const rowEnds: number[] = [];
  const rows = new Map<string, number>();
  for (const entry of sorted) {
    let row = rowEnds.findIndex((end) => end <= entry.startMinutes);
    if (row === -1) {
      row = rowEnds.length;
      rowEnds.push(entry.endMinutes);
    } else {
      rowEnds[row] = entry.endMinutes;
    }
    rows.set(entry.id, row);
  }
  return { rows, rowCount: Math.max(1, rowEnds.length) };
}

export function clampAssistantCount(value: number): number {
  if (!Number.isFinite(value)) return MIN_ASSISTANTS;
  return Math.max(MIN_ASSISTANTS, Math.min(MAX_ASSISTANTS, Math.round(value)));
}

export function clampTimelineAssistantCount(value: number): number {
  if (!Number.isFinite(value)) return MIN_TIMELINE_ASSISTANTS;
  return Math.max(MIN_TIMELINE_ASSISTANTS, Math.min(MAX_ASSISTANTS, Math.round(value)));
}

export function resolveAssistantRecipe(
  source: Recipe,
  recipesById: Map<string, Recipe>,
  scenario: AssistantScenario,
): Recipe {
  let resolved = source;
  if (hasCompiler(source)) {
    const selection = resolveCompilerSelection(source, scenario.compilerSelection);
    if (isCompilerSelectionReady(source, selection)) {
      resolved = compileRecipe(source, selection);
    }
  }
  return resolveSubRecipes(resolved, scenario.includedSubRecipes, recipesById);
}

function hasAnyEquipment(equipmentIds: string[], set: Set<string>): boolean {
  return equipmentIds.some((id) => set.has(id));
}

function classifyTask(task: AssistantTask, phaseName: string, isFinal: boolean): TaskCategory {
  if (isFinal) return 'general';
  if (task.kind === 'preparation') return 'prep';
  if (task.concurrent || task.backgroundTimer) return 'parallel';
  const text = normalizeText(`${task.title} ${task.instruction}`);
  if (task.phaseId && normalizeText(phaseName).includes('vorbereit')) return 'prep';
  if (/(sauce|sosse|dressing|marinade|dip|gewurz)/.test(text)) return 'sauce';
  if (hasAnyEquipment(task.equipmentIds, OVEN_EQUIPMENT)) return 'oven';
  if (hasAnyEquipment(task.equipmentIds, STOVE_EQUIPMENT)) return 'stove';
  if (
    task.equipmentIds.length > 0 &&
    hasAnyEquipment(task.equipmentIds, new Set(['messer', 'schneidebrett', 'schussel', 'reibe', 'sieb']))
  ) {
    return 'prep';
  }
  return 'general';
}

function totalDuration(tasks: AssistantTask[]): number {
  return tasks.reduce((sum, task) => sum + (task.durationMinutes ?? 0), 0);
}

function uniqueStrings(values: string[]): string[] {
  return values.filter((value, index, list) => value && list.indexOf(value) === index);
}

function disambiguateTaskTitles(tasks: AssistantTask[]): void {
  const kindsByTitle = new Map<string, Set<AssistantTask['kind']>>();
  for (const task of tasks) {
    const key = normalizeText(task.title);
    const kinds = kindsByTitle.get(key) ?? new Set<AssistantTask['kind']>();
    kinds.add(task.kind);
    kindsByTitle.set(key, kinds);
  }
  for (const task of tasks) {
    if ((kindsByTitle.get(normalizeText(task.title))?.size ?? 0) < 2) continue;
    task.title = `${task.title} (${TASK_KIND_TITLE_SUFFIXES[task.kind]})`;
  }
}

function uniqueName(base: string, used: Set<string>): string {
  if (!used.has(base)) return base;
  let suffix = 2;
  while (used.has(`${base} ${suffix}`)) suffix += 1;
  return `${base} ${suffix}`;
}

function uniqueLaneName(base: string, lanes: LaneDraft[]): string {
  const names = new Set(lanes.map((lane) => lane.name));
  const clean = base.replace(/ \d+$/, '');
  let suffix = 2;
  let candidate = `${clean} ${suffix}`;
  while (names.has(candidate)) {
    suffix += 1;
    candidate = `${clean} ${suffix}`;
  }
  return candidate;
}

interface LaneDraft {
  name: string;
  category: TaskCategory;
  tasks: AssistantTask[];
}

function splitTasksBalanced(tasks: AssistantTask[]): [AssistantTask[], AssistantTask[]] {
  const sorted = [...tasks].sort(
    (a, b) => a.startOffsetMinutes - b.startOffsetMinutes || b.id.localeCompare(a.id),
  );
  const left: AssistantTask[] = [];
  const right: AssistantTask[] = [];
  let leftLoad = 0;
  let rightLoad = 0;
  for (const task of sorted) {
    if (leftLoad <= rightLoad) {
      left.push(task);
      leftLoad += task.durationMinutes ?? 1;
    } else {
      right.push(task);
      rightLoad += task.durationMinutes ?? 1;
    }
  }
  return [left, right];
}

function mergeLanes(lanes: LaneDraft[]): void {
  if (lanes.length <= 1) return;
  const ranked = lanes
    .map((lane, index) => ({ lane, index, duration: totalDuration(lane.tasks) }))
    .sort((a, b) => a.duration - b.duration || a.index - b.index);
  const first = ranked[0];
  const second = ranked[1];
  const keep = first.duration > second.duration ? first : second;
  const merged: LaneDraft = {
    name: keep.lane.name,
    category: keep.lane.category,
    tasks: [...first.lane.tasks, ...second.lane.tasks].sort(
      (a, b) => a.startOffsetMinutes - b.startOffsetMinutes || a.id.localeCompare(b.id),
    ),
  };
  const removeIndexes = new Set([first.index, second.index]);
  const next = lanes.filter((_, index) => !removeIndexes.has(index));
  next.splice(Math.min(first.index, second.index), 0, merged);
  lanes.splice(0, lanes.length, ...next);
}

function buildTasks(
  recipe: Recipe,
  catalog: EquipmentItem[],
  scenario: AssistantScenario,
  processings: ProcessingItem[] = [],
): {
  tasks: AssistantTask[];
  finalPhaseId?: string;
  lastStepId?: string;
  phases: Recipe['phases'];
} {
  const selectedEquipment = getSelectedEquipment(recipe, scenario.equipmentIds, catalog);
  const checklist = preparationChecklist(recipe, catalog, selectedEquipment);
  const tasks: AssistantTask[] = [];

  for (const preparation of checklist) {
    const explicitSubtasks = Boolean(preparation.subtasks && preparation.subtasks.length > 0);
    const subtasks = splitPreparationTask(preparation, recipe, processings);
    const beforeStepId = preparation.beforeStepId?.trim() || undefined;
    const isGroup = subtasks.length > 1 || explicitSubtasks;
    if (!isGroup) {
      const subtask = subtasks[0];
      tasks.push({
        id: `prep:${preparation.id}`,
        kind: 'preparation',
        sourceId: preparation.id,
        roleId: '',
        title: subtask.title,
        instruction: subtask.instruction,
        durationMinutes: subtask.durationMinutes,
        activity: subtask.activity ?? preparation.activity,
        productionRate: preparation.productionRate ? { ...preparation.productionRate } : undefined,
        startOffsetMinutes: 0,
        earliestStartMinutes: 0,
        ingredientIds: subtask.ingredientIds,
        processingIds: subtask.processings,
        equipmentIds: subtask.equipmentIds,
        ...(beforeStepId ? { beforeStepId } : {}),
        ...(preparation.dependsOnPreparationIds
          ? { dependsOnPreparationIds: [...preparation.dependsOnPreparationIds] }
          : {}),
        tests: subtask.tests ? subtask.tests.map((test) => ({ ...test })) : undefined,
      });
      continue;
    }
    const groupSubsteps = subtasks.map((subtask, index) => ({
      id: subtask.id || `${index + 1}`,
      title: subtask.title,
      instruction: subtask.instruction,
      durationMinutes: subtask.durationMinutes,
      activity: subtask.activity,
      processings: subtask.processings ? [...subtask.processings] : undefined,
      ingredientIds: [...subtask.ingredientIds],
      equipmentIds: [...subtask.equipmentIds],
      tests: subtask.tests ? subtask.tests.map((test) => ({ ...test })) : undefined,
    }));
    const ingredientIds = uniqueStrings([
      ...(preparation.ingredientIds ?? []),
      ...groupSubsteps.flatMap((subtask) => subtask.ingredientIds),
    ]);
    const equipmentIds = uniqueStrings([
      ...(preparation.equipmentIds ?? []),
      ...groupSubsteps.flatMap((subtask) => subtask.equipmentIds),
    ]);
    const processingIds = uniqueStrings(groupSubsteps.flatMap((subtask) => subtask.processings ?? []));
    const durationMinutes =
      preparation.durationMinutes ??
      groupSubsteps.reduce((sum, subtask) => sum + (subtask.durationMinutes ?? 0), 0);
    tasks.push({
      id: `prep:${preparation.id}`,
      kind: 'preparation',
      sourceId: preparation.id,
      roleId: '',
      title: preparation.title || groupSubsteps[0]?.title || preparation.id,
      instruction:
        preparation.description?.trim() ||
        groupSubsteps.map((subtask) => subtask.title).join(' · '),
      substeps: groupSubsteps,
      durationMinutes,
      activity: preparation.activity,
      productionRate: preparation.productionRate ? { ...preparation.productionRate } : undefined,
      startOffsetMinutes: 0,
      earliestStartMinutes: 0,
      ingredientIds,
      processingIds: processingIds.length > 0 ? processingIds : undefined,
      equipmentIds,
      ...(beforeStepId ? { beforeStepId } : {}),
      ...(preparation.dependsOnPreparationIds
        ? { dependsOnPreparationIds: [...preparation.dependsOnPreparationIds] }
        : {}),
      tests: preparation.tests ? preparation.tests.map((test) => ({ ...test })) : undefined,
    });
  }

  const resolvedSteps = resolveRecipeSteps(recipe, selectedEquipment, catalog);
  const phases = resolveRecipePhases(recipe, selectedEquipment);
  const stepOffsets = stepStartOffsets(recipe, selectedEquipment, catalog);

  for (const resolved of resolvedSteps) {
    const step = resolved;
    const explicitDependencies = step.dependsOnStepIds && step.dependsOnStepIds.length > 0;
    const startOffset =
      step.concurrent || explicitDependencies ? 0 : stepOffsets.get(step.id) ?? 0;
    const ingredientForms: Record<string, string> = {};
    for (const ingredient of step.ingredients ?? []) {
      if (ingredient.form) ingredientForms[ingredient.id] = ingredient.form;
    }
    const stepSubtasks = splitStepTask(resolved, recipe, processings);
    const groupSubsteps =
      stepSubtasks.length > 1
        ? stepSubtasks.map((subtask, index) => ({
            id: subtask.id || `${index + 1}`,
            title: subtask.title,
            instruction: subtask.instruction,
            durationMinutes: subtask.durationMinutes,
            activity: subtask.activity,
            processings: subtask.processings ? [...subtask.processings] : undefined,
            ingredientIds: [...subtask.ingredientIds],
            equipmentIds: [...subtask.equipmentIds],
            tests: subtask.tests ? subtask.tests.map((test) => ({ ...test })) : undefined,
          }))
        : undefined;
    const processingIds = groupSubsteps
      ? uniqueStrings(groupSubsteps.flatMap((subtask) => subtask.processings ?? []))
      : [];
    tasks.push({
      id: `step:${step.id}`,
      kind: 'step',
      sourceId: step.id,
      roleId: '',
      title: resolved.title,
      instruction: resolved.instruction,
      phaseId: step.phaseId,
      substeps: groupSubsteps,
      durationMinutes: resolved.durationMinutes,
      activity: resolved.activity,
      productionRate: resolved.productionRate ? { ...resolved.productionRate } : undefined,
      startOffsetMinutes: startOffset,
      earliestStartMinutes: startOffset,
      ingredientIds: uniqueStrings([
        ...(step.ingredients ?? []).map((ingredient) => ingredient.id),
        ...(groupSubsteps ? groupSubsteps.flatMap((subtask) => subtask.ingredientIds) : []),
      ]),
      ingredientForms: Object.keys(ingredientForms).length > 0 ? ingredientForms : undefined,
      processingIds: processingIds.length > 0 ? processingIds : undefined,
      equipmentIds: resolved.equipmentIds ?? [],
      equipmentState: resolved.equipmentState,
      backgroundTimer: step.backgroundTimer,
      alertText: step.alertText,
      nextHint: step.nextHint,
      concurrent: step.concurrent,
      ...(step.dependsOnStepIds ? { dependsOnStepIds: [...step.dependsOnStepIds] } : {}),
      tests: resolved.tests ? resolved.tests.map((test) => ({ ...test })) : undefined,
    });
  }

  disambiguateTaskTitles(tasks);

  const finalPhaseId =
    phases.length > 1
      ? phases[phases.length - 1].id
      : undefined;
  const lastStepId = resolvedSteps.length > 0 ? `step:${resolvedSteps[resolvedSteps.length - 1].id}` : undefined;
  return { tasks, finalPhaseId, lastStepId, phases };
}

export function buildAssistantPlan(input: BuildAssistantPlanInput): AssistantPlan {
  const { recipe, catalog = [], processings = [], scenario } = input;
  const assistantCount = clampAssistantCount(scenario.assistantCount);
  const normalizedScenario: AssistantScenario = {
    ...scenario,
    recipeId: recipe.id,
    assistantCount,
  };
  const { tasks, finalPhaseId, lastStepId, phases } = buildTasks(
    recipe,
    catalog,
    normalizedScenario,
    processings,
  );
  const phaseNames = new Map(phases.map((phase) => [phase.id, phase.name]));
  const finalPhaseNameMatch = phases.length > 1 && /(fertig|servier|anricht)/i.test(phases[phases.length - 1].name);

  const chefTasks: AssistantTask[] = [];
  const buckets = new Map<TaskCategory, AssistantTask[]>();
  for (const category of POOL_CATEGORIES) buckets.set(category, []);

  const finalTaskIds = new Set<string>();
  for (const task of tasks) {
    const phaseName = task.phaseId ? phaseNames.get(task.phaseId) ?? '' : '';
    const isFinalStep =
      task.kind === 'step' &&
      (task.phaseId
        ? (finalPhaseId !== undefined && task.phaseId === finalPhaseId) ||
          (finalPhaseNameMatch && task.phaseId === phases[phases.length - 1].id)
        : task.id === lastStepId);
    if (isFinalStep && !/(vorbereit)/i.test(phaseName)) {
      finalTaskIds.add(task.id);
    }
    const category = classifyTask(task, phaseName, finalTaskIds.has(task.id));
    if (!finalTaskIds.has(task.id) && POOL_CATEGORIES.includes(category)) {
      buckets.get(category)!.push(task);
    } else {
      chefTasks.push(task);
    }
  }

  const lanes: LaneDraft[] = [];
  for (const category of POOL_CATEGORIES) {
    const laneTasks = buckets.get(category) ?? [];
    if (laneTasks.length === 0) continue;
    lanes.push({ name: CATEGORY_NAMES[category] ?? 'Assistenz', category, tasks: laneTasks });
  }

  while (lanes.length > assistantCount) {
    mergeLanes(lanes);
  }

  const movableChefTasks = () =>
    chefTasks.filter((task) => !finalTaskIds.has(task.id));

  while (lanes.length < assistantCount) {
    const splittable = lanes
      .map((lane, index) => ({ lane, index, duration: totalDuration(lane.tasks) }))
      .filter((entry) => entry.lane.tasks.length > 1)
      .sort((a, b) => b.duration - a.duration || b.lane.tasks.length - a.lane.tasks.length || a.index - b.index)[0];
    if (splittable) {
      const [left, right] = splitTasksBalanced(splittable.lane.tasks);
      const newName = uniqueLaneName(splittable.lane.name, lanes);
      splittable.lane.tasks = left;
      lanes.push({ name: newName, category: splittable.lane.category, tasks: right });
      continue;
    }
    const movable = movableChefTasks().sort(
      (a, b) => (b.durationMinutes ?? 0) - (a.durationMinutes ?? 0) || a.id.localeCompare(b.id),
    );
    const moved = movable[0];
    const newName = uniqueName(`Assistenz ${lanes.length + 1}`, new Set(lanes.map((lane) => lane.name)));
    if (moved) {
      chefTasks.splice(chefTasks.indexOf(moved), 1);
      lanes.push({ name: newName, category: 'general', tasks: [moved] });
    } else {
      lanes.push({ name: newName, category: 'general', tasks: [] });
    }
  }

  const chefRole: AssistantRole = { id: 'chef', name: 'Chef', kind: 'chef', taskIds: [] };
  const roles: AssistantRole[] = [chefRole];
  const usedNames = new Set<string>(['Chef']);
  for (let index = 0; index < lanes.length; index += 1) {
    const name = uniqueName(lanes[index].name, usedNames);
    usedNames.add(name);
    roles.push({
      id: `assist-${index + 1}`,
      name,
      kind: 'assistant',
      taskIds: [],
    });
  }

  for (const task of chefTasks) task.roleId = 'chef';
  lanes.forEach((lane, index) => {
    const roleId = `assist-${index + 1}`;
    for (const task of lane.tasks) task.roleId = roleId;
  });

  if (input.taskAssignments) {
    const roleIds = new Set(roles.map((role) => role.id));
    for (const task of tasks) {
      let target = input.taskAssignments[task.id];
      if (!target && task.substeps && task.substeps.length > 0) {
        const legacyKey = Object.keys(input.taskAssignments).find((key) =>
          key.startsWith(`prep:${task.sourceId}:`),
        );
        if (legacyKey) target = input.taskAssignments[legacyKey];
      }
      if (target && roleIds.has(target)) task.roleId = target;
    }
  }

  const taskOrder = new Map(tasks.map((task, index) => [task.id, index]));
  scheduleAssistantTasks(tasks, roles);

  const ingredientNames = new Map(recipe.ingredients.map((ingredient) => [ingredient.id, ingredient.name]));
  const handoffs = deriveHandoffs(tasks, roles, ingredientNames);
  sortRoleTaskIds(roles, tasks, taskOrder);

  return {
    version: ASSISTANT_PLAN_VERSION,
    ...normalizedScenario,
    roles,
    tasks,
    handoffs,
  };
}

interface TaskDependencyGraph {
  deps: Map<string, Set<string>>;
  pipeline: Set<string>;
}

function buildTaskDependencies(tasks: AssistantTask[]): TaskDependencyGraph {
  const deps = new Map<string, Set<string>>();
  const pipeline = new Set<string>();
  for (const task of tasks) deps.set(task.id, new Set());
  const producers = new Map<string, AssistantTask[]>();
  for (const task of tasks) {
    if (task.kind !== 'preparation') continue;
    for (const ingredientId of task.ingredientIds) {
      const list = producers.get(ingredientId) ?? [];
      list.push(task);
      producers.set(ingredientId, list);
    }
  }
  for (const task of tasks) {
    if (task.kind !== 'step') continue;
    for (const ingredientId of task.ingredientIds) {
      for (const producer of producers.get(ingredientId) ?? []) {
        if (producer.id !== task.id) deps.get(task.id)!.add(producer.id);
      }
    }
  }
  const prepBySource = new Map<string, AssistantTask>();
  const stepBySource = new Map<string, AssistantTask>();
  for (const task of tasks) {
    if (task.kind === 'preparation') prepBySource.set(task.sourceId, task);
    if (task.kind === 'step') stepBySource.set(task.sourceId, task);
  }
  for (const task of tasks) {
    for (const prepId of task.dependsOnPreparationIds ?? []) {
      const producer = prepBySource.get(prepId);
      if (producer && producer.id !== task.id) deps.get(task.id)!.add(producer.id);
    }
    if (task.kind === 'step') {
      for (const stepId of task.dependsOnStepIds ?? []) {
        const prerequisite = stepBySource.get(stepId);
        if (prerequisite && prerequisite.id !== task.id) deps.get(task.id)!.add(prerequisite.id);
      }
    }
  }
  for (const task of tasks) {
    if (task.kind !== 'preparation' || !task.beforeStepId) continue;
    const stepTask = stepBySource.get(task.beforeStepId);
    if (stepTask && stepTask.id !== task.id) deps.get(stepTask.id)!.add(task.id);
  }
  let previousStep: AssistantTask | undefined;
  for (const task of tasks) {
    if (task.kind !== 'step' || task.concurrent) continue;
    if (previousStep) deps.get(task.id)!.add(previousStep.id);
    previousStep = task;
  }
  const rated = tasks.filter((task) => task.productionRate && task.productionRate.itemCount > 0);
  for (let index = 1; index < rated.length; index += 1) {
    const producer = rated[index - 1];
    const consumer = rated[index];
    if (pipelineRatesMatch(producer, consumer)) deps.get(consumer.id)!.add(producer.id);
  }
  const readinessTasks = tasks.filter(
    (task) => task.kind === 'preparation' && isEquipmentHeatUpTask(task) && task.equipmentIds.length > 0,
  );
  for (const readiness of readinessTasks) {
    for (const equipmentId of readiness.equipmentIds) {
      for (const task of tasks) {
        if (task.id === readiness.id) continue;
        if (!task.equipmentIds.includes(equipmentId)) continue;
        if (task.kind === 'preparation' && isEquipmentHeatUpTask(task)) continue;
        deps.get(task.id)!.add(readiness.id);
      }
    }
  }
  const byId = new Map(tasks.map((task) => [task.id, task]));
  for (const task of tasks) {
    for (const depId of deps.get(task.id) ?? []) {
      const producer = byId.get(depId);
      if (producer && pipelineRatesMatch(producer, task)) pipeline.add(`${producer.id}->${task.id}`);
    }
  }
  return { deps, pipeline };
}

export function scheduleAssistantTasks(tasks: AssistantTask[], roles: AssistantRole[]): void {
  const roleIds = new Set(roles.map((role) => role.id));
  const chefId = roles.find((role) => role.kind === 'chef')?.id ?? roles[0]?.id ?? 'chef';
  const { deps, pipeline } = buildTaskDependencies(tasks);
  const order = new Map(tasks.map((task, index) => [task.id, index]));
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const ends = new Map<string, number>();
  const laneBusy = new Map<string, Array<{ start: number; end: number }>>();
  const equipmentBusy = new Map<string, Array<{ start: number; end: number }>>();
  const remaining = new Set(tasks.map((task) => task.id));
  const limit = tasks.length * tasks.length + tasks.length + 10;

  const addLaneInterval = (roleId: string, start: number, active: number) => {
    if (active <= 0) return;
    const list = laneBusy.get(roleId) ?? [];
    list.push({ start, end: start + active });
    list.sort((a, b) => a.start - b.start);
    laneBusy.set(roleId, list);
  };

  const addEquipmentIntervals = (task: AssistantTask, start: number) => {
    const span = taskSpanMinutes(task);
    if (span <= 0) return;
    for (const equipmentId of new Set(task.equipmentIds)) {
      const list = equipmentBusy.get(equipmentId) ?? [];
      list.push({ start, end: start + span });
      list.sort((a, b) => a.start - b.start);
      equipmentBusy.set(equipmentId, list);
    }
  };

  const conflictIntervals = (
    task: AssistantTask,
    roleId: string,
    start: number,
  ): Array<{ start: number; end: number; lane: boolean }> => {
    const active = taskActiveMinutes(task);
    const span = taskSpanMinutes(task);
    const conflicts: Array<{ start: number; end: number; lane: boolean }> = [];
    if (active > 0) {
      for (const interval of laneBusy.get(roleId) ?? []) {
        if (start < interval.end && start + active > interval.start) {
          conflicts.push({ ...interval, lane: true });
        }
      }
    }
    if (span > 0) {
      for (const equipmentId of new Set(task.equipmentIds)) {
        for (const interval of equipmentBusy.get(equipmentId) ?? []) {
          if (start < interval.end && start + span > interval.start) {
            conflicts.push({ ...interval, lane: false });
          }
        }
      }
    }
    return conflicts;
  };

  const earliestLaneStart = (task: AssistantTask, roleId: string, earliest: number): number => {
    const active = taskActiveMinutes(task);
    const span = taskSpanMinutes(task);
    if (active <= 0 && span <= 0) return earliest;
    let start = earliest;
    for (let guard = 0; guard < 1000; guard += 1) {
      const conflicts = conflictIntervals(task, roleId, start);
      if (conflicts.length === 0) break;
      start = Math.min(...conflicts.map((interval) => interval.end));
    }
    return start;
  };

  const latestLaneStartBefore = (
    task: AssistantTask,
    roleId: string,
    earliest: number,
    latest: number,
  ): number | null => {
    if (latest < earliest) return null;
    const active = taskActiveMinutes(task);
    const span = taskSpanMinutes(task);
    if (active <= 0 && span <= 0) return latest;
    let start = latest;
    for (let guard = 0; guard < 1000; guard += 1) {
      const conflicts = conflictIntervals(task, roleId, start);
      if (conflicts.length === 0) break;
      start = Math.min(
        ...conflicts.map((interval) => interval.start - (interval.lane ? active : span)),
      );
    }
    return start >= earliest ? start : null;
  };

  const targetStep = (task: AssistantTask): AssistantTask | undefined => {
    if (!task.beforeStepId) return undefined;
    const stepTask = byId.get(`step:${task.beforeStepId}`);
    return stepTask?.kind === 'step' ? stepTask : undefined;
  };

  for (let step = 0; remaining.size > 0 && step < limit; step += 1) {
    let best: { task: AssistantTask; ready: number; index: number } | null = null;
    for (const taskId of remaining) {
      const task = byId.get(taskId);
      if (!task) continue;
      let allDone = true;
      let depEnd = 0;
      for (const dep of deps.get(taskId) ?? []) {
        if (ends.get(dep) === undefined) {
          allDone = false;
          break;
        }
        const depTask = byId.get(dep);
        if (depTask && pipeline.has(`${dep}->${taskId}`)) {
          depEnd = Math.max(depEnd, pipelineConsumerStart(depTask.startOffsetMinutes, depTask, task));
        } else {
          depEnd = Math.max(depEnd, ends.get(dep)!);
        }
      }
      if (!allDone) continue;
      const roleId = roleIds.has(task.roleId) ? task.roleId : chefId;
      const base = task.earliestStartMinutes ?? 0;
      const earliest = Math.max(base, depEnd, 0);
      const target = targetStep(task);
      let ready: number;
      if (target) {
        const targetEnd = target.earliestStartMinutes ?? target.startOffsetMinutes ?? 0;
        const desiredStart = targetEnd - taskSpanMinutes(task);
        if (desiredStart >= earliest) {
          const latestStart = latestLaneStartBefore(task, roleId, earliest, desiredStart);
          ready = latestStart !== null ? latestStart : earliestLaneStart(task, roleId, earliest);
        } else {
          ready = earliestLaneStart(task, roleId, earliest);
        }
      } else {
        ready = earliestLaneStart(task, roleId, earliest);
      }
      const index = order.get(taskId) ?? 0;
      if (!best || ready < best.ready || (ready === best.ready && index < best.index)) {
        best = { task, ready, index };
      }
    }
    if (!best) {
      const task = tasks.find((entry) => remaining.has(entry.id));
      if (!task) break;
      task.roleId = roleIds.has(task.roleId) ? task.roleId : chefId;
      task.startOffsetMinutes = task.earliestStartMinutes ?? 0;
      ends.set(task.id, taskEndOffset(task));
      addLaneInterval(task.roleId, task.startOffsetMinutes, taskActiveMinutes(task));
      addEquipmentIntervals(task, task.startOffsetMinutes);
      remaining.delete(task.id);
      continue;
    }
    const { task, ready } = best;
    const roleId = roleIds.has(task.roleId) ? task.roleId : chefId;
    task.roleId = roleId;
    task.startOffsetMinutes = ready;
    ends.set(task.id, taskEndOffset(task));
    addLaneInterval(roleId, ready, taskActiveMinutes(task));
    addEquipmentIntervals(task, ready);
    remaining.delete(task.id);
  }
}

export function deriveHandoffs(
  tasks: AssistantTask[],
  roles: AssistantRole[],
  ingredientNames: Map<string, string>,
): AssistantHandoff[] {
  const roleLookup = new Map(roles.map((role) => [role.id, role]));
  const order = new Map(tasks.map((task, index) => [task.id, index]));
  const producers = new Map<string, AssistantTask[]>();
  for (const task of tasks) {
    if (task.kind !== 'preparation') continue;
    for (const ingredientId of task.ingredientIds) {
      const list = producers.get(ingredientId) ?? [];
      list.push(task);
      producers.set(ingredientId, list);
    }
  }

  const handoffMap = new Map<
    string,
    { fromTask: AssistantTask; toTask: AssistantTask; ingredientIds: string[] }
  >();
  const stepTasks = tasks
    .filter((task) => task.kind === 'step')
    .sort(
      (a, b) =>
        a.startOffsetMinutes - b.startOffsetMinutes ||
        (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
    );
  for (const step of stepTasks) {
    for (const ingredientId of step.ingredientIds) {
      const producing = producers.get(ingredientId) ?? [];
      for (const producer of producing) {
        if (producer.roleId === step.roleId) continue;
        const key = `${producer.id}->${step.id}`;
        const existing = handoffMap.get(key);
        if (existing) {
          if (!existing.ingredientIds.includes(ingredientId)) existing.ingredientIds.push(ingredientId);
        } else {
          handoffMap.set(key, { fromTask: producer, toTask: step, ingredientIds: [ingredientId] });
        }
      }
    }
  }

  return Array.from(handoffMap.entries())
    .map(([key, entry]) => {
      const fromRole = roleLookup.get(entry.fromTask.roleId);
      const names = entry.ingredientIds
        .map((id) => ingredientNames.get(id) ?? id)
        .filter((name, index, list) => list.indexOf(name) === index);
      const nameLabel = names.length > 2 ? `${names.slice(0, 2).join(', ')} u. a.` : names.join(', ');
      const fromEnd = taskEndOffset(entry.fromTask);
      const pipelined = pipelineRatesMatch(entry.fromTask, entry.toTask);
      return {
        id: `handoff:${key}`,
        fromRoleId: entry.fromTask.roleId,
        toRoleId: entry.toTask.roleId,
        fromTaskId: entry.fromTask.id,
        toTaskId: entry.toTask.id,
        label: `${nameLabel} von ${fromRole?.name ?? 'Assistenz'}`,
        deadlineOffsetMinutes: pipelined
          ? entry.toTask.startOffsetMinutes
          : Math.max(fromEnd, entry.toTask.startOffsetMinutes),
        ingredientIds: [...entry.ingredientIds],
      };
    })
    .sort((a, b) => a.deadlineOffsetMinutes - b.deadlineOffsetMinutes || a.id.localeCompare(b.id));
}

function sortRoleTaskIds(
  roles: AssistantRole[],
  tasks: AssistantTask[],
  order: Map<string, number>,
): void {
  for (const role of roles) {
    const ids = new Set(role.taskIds);
    const roleTaskList = tasks.filter((task) => ids.has(task.id) || task.roleId === role.id);
    role.taskIds = roleTaskList
      .sort(
        (a, b) =>
          a.startOffsetMinutes - b.startOffsetMinutes ||
          (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
      )
      .map((task) => task.id);
  }
}

export function applyRolePlan(
  plan: AssistantPlan,
  roles: Array<Pick<AssistantRole, 'id' | 'name' | 'kind' | 'taskIds'>>,
  ingredientNames: Map<string, string>,
): AssistantPlan {
  const tasks = plan.tasks.map((task) => ({ ...task }));
  const known = new Set(tasks.map((task) => task.id));
  const assigned = new Set<string>();
  const nextRoles: AssistantRole[] = roles.map((role) => ({
    id: role.id,
    name: role.name,
    kind: role.kind,
    taskIds: role.taskIds.filter((id) => {
      if (!known.has(id) || assigned.has(id)) return false;
      assigned.add(id);
      return true;
    }),
  }));
  let chef = nextRoles.find((role) => role.id === 'chef' || role.kind === 'chef');
  if (!chef) {
    chef = { id: 'chef', name: 'Chef', kind: 'chef', taskIds: [] };
    nextRoles.unshift(chef);
  }
  for (const task of tasks) {
    if (assigned.has(task.id)) continue;
    chef.taskIds.push(task.id);
    assigned.add(task.id);
  }
  const roleForTask = new Map<string, string>();
  for (const role of nextRoles) {
    for (const taskId of role.taskIds) roleForTask.set(taskId, role.id);
  }
  for (const task of tasks) {
    task.roleId = roleForTask.get(task.id) ?? chef.id;
  }
  scheduleAssistantTasks(tasks, nextRoles);
  const order = new Map(tasks.map((task, index) => [task.id, index]));
  for (const role of nextRoles) {
    const ids = new Set(role.taskIds);
    role.taskIds = tasks
      .filter((task) => ids.has(task.id))
      .sort(
        (a, b) =>
          a.startOffsetMinutes - b.startOffsetMinutes ||
          (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
      )
      .map((task) => task.id);
  }
  const handoffs = deriveHandoffs(tasks, nextRoles, ingredientNames);
  return { ...plan, roles: nextRoles, tasks, handoffs };
}

export function roleById(plan: AssistantPlan, roleId: string): AssistantRole | undefined {
  return plan.roles.find((role) => role.id === roleId);
}

export function taskById(plan: AssistantPlan, taskId: string): AssistantTask | undefined {
  return plan.tasks.find((task) => task.id === taskId);
}

export function roleTasks(plan: AssistantPlan, roleId: string): AssistantTask[] {
  const role = roleById(plan, roleId);
  if (!role) return [];
  const map = new Map(plan.tasks.map((task) => [task.id, task]));
  return role.taskIds.map((id) => map.get(id)).filter((task): task is AssistantTask => Boolean(task));
}

export function roleTotalMinutes(plan: AssistantPlan, roleId: string): number {
  return totalDuration(roleTasks(plan, roleId));
}

export function taskEndOffset(task: AssistantTask): number {
  return task.startOffsetMinutes + taskSpanMinutes(task);
}

export function planDurationMinutes(plan: AssistantPlan): number {
  return plan.tasks.reduce((max, task) => Math.max(max, taskEndOffset(task)), 0);
}

export function deriveLaneWaits(plan: AssistantPlan, roleId: string): AssistantLaneWait[] {
  const tasks = roleTasks(plan, roleId);
  if (tasks.length === 0) return [];
  const waits: AssistantLaneWait[] = [];

  for (const task of tasks) {
    const waitMinutes = taskWaitMinutes(task);
    if (waitMinutes <= 0) continue;
    const start = task.startOffsetMinutes + taskActiveMinutes(task);
    const end = task.startOffsetMinutes + taskSpanMinutes(task);
    if (end <= start) continue;
    waits.push({
      id: `process:${task.id}`,
      roleId,
      startMinutes: start,
      endMinutes: end,
      reason: 'process',
      activity: waitActivityForInterval(start, end, tasks, task),
      taskId: task.id,
      label: task.backgroundTimer?.label ?? `${task.title}: Prozess läuft`,
    });
  }

  const ordered = [...tasks].sort(
    (a, b) => a.startOffsetMinutes - b.startOffsetMinutes || a.id.localeCompare(b.id),
  );
  for (const task of ordered) {
    const incoming = handoffsForTask(plan, task.id);
    if (incoming.length === 0) continue;
    const activeEndBefore = ordered
      .filter((other) => other.id !== task.id && other.startOffsetMinutes <= task.startOffsetMinutes)
      .reduce(
        (max, other) => Math.max(max, other.startOffsetMinutes + taskActiveMinutes(other)),
        0,
      );
    const base = Math.max(activeEndBefore, task.earliestStartMinutes ?? 0);
    let latest: { handoff: AssistantHandoff; end: number } | null = null;
    for (const handoff of incoming) {
      const producer = taskById(plan, handoff.fromTaskId);
      const end = producer ? taskEndOffset(producer) : handoff.deadlineOffsetMinutes;
      if (!latest || end > latest.end) latest = { handoff, end };
    }
    if (!latest) continue;
    const waitStart = base;
    const waitEnd = Math.min(task.startOffsetMinutes, latest.end);
    if (waitEnd > waitStart + 0.001) {
      waits.push({
        id: `handoff:${task.id}`,
        roleId,
        startMinutes: waitStart,
        endMinutes: waitEnd,
        reason: 'handoff',
        activity: waitActivityForInterval(waitStart, waitEnd, tasks),
        taskId: task.id,
        handoffId: latest.handoff.id,
        label: `Wartet auf ${latest.handoff.label}`,
      });
    }
  }

  return waits.sort(
    (a, b) =>
      a.startMinutes - b.startMinutes ||
      a.endMinutes - b.endMinutes ||
      a.id.localeCompare(b.id),
  );
}

export function handoffsForRole(plan: AssistantPlan, roleId: string): AssistantHandoff[] {
  return plan.handoffs.filter((handoff) => handoff.toRoleId === roleId);
}

export function deliveriesForRole(plan: AssistantPlan, roleId: string): AssistantHandoff[] {
  return plan.handoffs.filter((handoff) => handoff.fromRoleId === roleId);
}

export function handoffsForTask(plan: AssistantPlan, taskId: string): AssistantHandoff[] {
  return plan.handoffs.filter((handoff) => handoff.toTaskId === taskId);
}

export function deliveriesForTask(plan: AssistantPlan, taskId: string): AssistantHandoff[] {
  return plan.handoffs.filter((handoff) => handoff.fromTaskId === taskId);
}
