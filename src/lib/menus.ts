import {
  MAX_ASSISTANTS,
  buildAssistantPlan,
  pipelineProducerLatestStart,
  pipelineRatesMatch,
  taskActiveMinutes,
  taskActivity,
  taskScheduleActivity,
  taskSpanMinutes,
  taskWaitActivity,
  taskWaitMinutes,
  waitActivityForInterval,
} from './assistants.ts';
import { normalizeAllergenIds, orderAllergenIds, recipeAllergenIds } from './allergens.ts';
import { DIET_FLAG_ORDER, dietFlagLabels, normalizeDietFlags, recipeDietFlags } from './dietary.ts';
import { compileRecipe, hasCompiler, isCompilerSelectionReady, resolveCompilerSelection } from './foodCompiler.ts';
import { effectiveLeadTimeMinutes, isEquipmentHeatUpTask } from './prepRequirements.ts';
import {
  formatMinutes,
  getSelectedEquipment,
  normalizeText,
  resolveRecipePhases,
  resolveRecipeSteps,
} from './recipes.ts';
import { resolveSubRecipes } from './subRecipes.ts';
import type {
  AllergenItem,
  AssistantTaskActivity,
  EquipmentItem,
  Menu,
  MenuCourse,
  MenuCustomization,
  MenuEntry,
  MenuGuest,
  MenuHandoff,
  MenuLaneWait,
  MenuPlan,
  MenuPlanEntry,
  MenuRole,
  MenuScenario,
  MenuTask,
  ProcessingItem,
  Recipe,
} from './types';

export const MENU_PLAN_VERSION = 1;
export const MAX_MENU_ASSISTANTS = MAX_ASSISTANTS;
export const MIN_MENU_ASSISTANTS = 0;

export const STANDARD_MENU_COURSES = [
  'Vorspeise',
  'Salat',
  'Suppe',
  'Hauptgang',
  'Beilage',
  'Dessert',
];

type TaskCategory = 'prep' | 'parallel' | 'oven' | 'sauce' | 'stove' | 'general';

const CATEGORY_NAMES: Partial<Record<TaskCategory, string>> = {
  prep: 'Vorbereitung',
  parallel: 'Beilage',
  oven: 'Ofen',
  sauce: 'Sauce',
};

const POOL_CATEGORIES: TaskCategory[] = ['prep', 'parallel', 'oven', 'sauce'];

const OVEN_EQUIPMENT = new Set(['backofen', 'ofen', 'airfryer', 'dampfgarer', 'mikrowelle', 'grill', 'pizzaofen']);
const STOVE_EQUIPMENT = new Set(['herd', 'topf', 'pfanne', 'plancha', 'fritteuse', 'grillpfanne', 'bratpfanne', 'kochfeld']);

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 7);
}

export function newMenuId(): string {
  return `menu-${Date.now().toString(36)}-${randomSuffix()}`;
}

export function newMenuCourseId(): string {
  return `course-${Date.now().toString(36)}-${randomSuffix()}`;
}

export function newMenuEntryId(): string {
  return `entry-${Date.now().toString(36)}-${randomSuffix()}`;
}

export function newMenuCustomizationId(): string {
  return `custom-${Date.now().toString(36)}-${randomSuffix()}`;
}

export function newMenuGuestId(): string {
  return `guest-${Date.now().toString(36)}-${randomSuffix()}`;
}

function cloneCompilerSelection(
  selection: Record<string, string[]> | undefined,
): Record<string, string[]> | undefined {
  if (!selection) return undefined;
  return Object.fromEntries(Object.entries(selection).map(([slotId, ids]) => [slotId, [...ids]]));
}

function cloneGuest(guest: MenuGuest): MenuGuest {
  return {
    id: guest.id,
    name: guest.name,
    dietFlags: guest.dietFlags ? normalizeDietFlags(guest.dietFlags) : undefined,
    allergenIds: guest.allergenIds ? normalizeAllergenIds(guest.allergenIds) : undefined,
  };
}

export function cloneMenuGuests(guests: MenuGuest[] | undefined): MenuGuest[] | undefined {
  if (!guests) return undefined;
  return guests.map(cloneGuest);
}

export function cloneMenuCustomizations(
  customizations: MenuCustomization[] | undefined,
): MenuCustomization[] | undefined {
  if (!customizations) return undefined;
  return customizations.map((customization) => ({
    ...customization,
    compilerSelection: cloneCompilerSelection(customization.compilerSelection),
    omitIngredientIds: customization.omitIngredientIds
      ? [...customization.omitIngredientIds]
      : undefined,
  }));
}

function normalizeGuest(guest: unknown): MenuGuest | null {
  if (!guest || typeof guest !== 'object') return null;
  const raw = guest as Partial<MenuGuest>;
  if (typeof raw.id !== 'string' || !raw.id.trim() || typeof raw.name !== 'string') return null;
  const dietFlags = normalizeDietFlags(raw.dietFlags);
  const allergenIds = normalizeAllergenIds(raw.allergenIds);
  return {
    id: raw.id,
    name: raw.name,
    ...(dietFlags.length > 0 ? { dietFlags } : {}),
    ...(allergenIds.length > 0 ? { allergenIds } : {}),
  };
}

export function normalizeMenuGuests(menu: Menu): Menu {
  const guests: MenuGuest[] = [];
  const seenGuestIds = new Set<string>();
  for (const raw of menu.guests ?? []) {
    const guest = normalizeGuest(raw);
    if (!guest || seenGuestIds.has(guest.id)) continue;
    seenGuestIds.add(guest.id);
    guests.push(guest);
  }
  const guestByName = new Map(guests.map((guest) => [guest.name.trim(), guest]));
  const ensureGuest = (person: string): MenuGuest => {
    const name = person.trim() || 'Gast';
    const existing = guestByName.get(name);
    if (existing) return existing;
    const match = guests.find((guest) => guest.name.toLowerCase() === name.toLowerCase());
    if (match) return match;
    const guest: MenuGuest = { id: newMenuGuestId(), name };
    guestByName.set(name, guest);
    guests.push(guest);
    return guest;
  };
  let changed = false;
  const courses = menu.courses.map((course) => ({
    ...course,
    entries: course.entries.map((entry) => {
      if (!entry.customizations?.length) return entry;
      const customizations = entry.customizations.map((customization) => {
        const guestId =
          customization.guestId && seenGuestIds.has(customization.guestId)
            ? customization.guestId
            : customization.guestId && guests.some((guest) => guest.id === customization.guestId)
              ? customization.guestId
              : ensureGuest(customization.person ?? '').id;
        if (guestId !== customization.guestId || customization.person !== undefined) changed = true;
        const { person: _person, ...rest } = customization;
        return { ...rest, guestId };
      });
      return { ...entry, customizations };
    }),
  }));
  const initialGuestCount = (menu.guests ?? []).length;
  const guestsChanged = guests.length !== initialGuestCount || changed;
  if (!guestsChanged) return menu;
  return { ...menu, guests, courses };
}

export function menuGuestName(guests: MenuGuest[] | undefined, customization: MenuCustomization): string {
  const guest = customization.guestId
    ? guests?.find((item) => item.id === customization.guestId)
    : undefined;
  const fallback = customization.person?.trim();
  return guest?.name.trim() || fallback || 'Gast';
}

export function resolveMenuCustomizationRecipe(
  source: Recipe,
  recipesById: Map<string, Recipe>,
  entry: Pick<MenuEntry, 'compilerSelection' | 'includedSubRecipes'>,
  customization: Pick<MenuCustomization, 'compilerSelection'>,
): Recipe {
  if (!customization.compilerSelection) {
    return resolveMenuRecipe(source, recipesById, entry);
  }
  return resolveMenuRecipe(
    source,
    recipesById,
    { includedSubRecipes: entry.includedSubRecipes, compilerSelection: customization.compilerSelection },
  );
}

export function menuCustomizationVariationDetails(
  customization: Pick<MenuCustomization, 'compilerSelection'>,
  source: Recipe,
  entrySelection?: Record<string, string[]>,
): string {
  if (!hasCompiler(source) || !source.compiler || !customization.compilerSelection) return '';
  const selection = resolveCompilerSelection(source, customization.compilerSelection);
  const base = entrySelection ? resolveCompilerSelection(source, entrySelection) : undefined;
  const names: string[] = [];
  for (const slot of source.compiler.slots) {
    const ids = [...(selection[slot.id] ?? [])].sort();
    if (base) {
      const baseIds = [...(base[slot.id] ?? [])].sort();
      if (ids.length === baseIds.length && ids.every((id, index) => id === baseIds[index])) continue;
    }
    for (const id of ids) {
      const option = slot.options.find((item) => item.id === id);
      if (option && !names.includes(option.name)) names.push(option.name);
    }
  }
  return names.join(', ');
}

export function menuCustomizationDetails(
  customization: MenuCustomization,
  recipe: Recipe,
  options?: { source?: Recipe; entrySelection?: Record<string, string[]> },
): string {
  const parts: string[] = [];
  if (options?.source) {
    const variation = menuCustomizationVariationDetails(customization, options.source, options.entrySelection);
    if (variation) parts.push(variation);
  }
  const omitIds = customization.omitIngredientIds ?? [];
  if (omitIds.length > 0) {
    const names = omitIds
      .map((id) => recipe.ingredients.find((ingredient) => ingredient.id === id)?.name ?? id)
      .filter((name, index, list) => list.indexOf(name) === index);
    if (names.length > 0) parts.push(`ohne ${names.join(', ')}`);
  }
  const extras = customization.extras?.trim();
  if (extras) parts.push(`mit ${extras}`);
  const note = customization.note?.trim();
  if (note) parts.push(note);
  return parts.join(' · ');
}

export function hasMenuCustomizationContent(customization: MenuCustomization): boolean {
  return Boolean(
    customization.compilerSelection ||
      (customization.omitIngredientIds && customization.omitIngredientIds.length > 0) ||
      customization.extras?.trim() ||
      customization.note?.trim(),
  );
}

export function menuCustomizationLabel(
  customization: MenuCustomization,
  recipe: Recipe,
  guests?: MenuGuest[],
  options?: { source?: Recipe; entrySelection?: Record<string, string[]> },
): string {
  const person = menuGuestName(guests, customization);
  const details = menuCustomizationDetails(customization, recipe, options);
  if (!hasMenuCustomizationContent(customization) && !details) return '';
  return details ? `${person}: ${details}` : `${person}`;
}

export function menuGuestWarnings(
  guest: MenuGuest,
  recipe: Recipe,
  omittedIds: string[] = [],
  allergens: AllergenItem[] = [],
): string[] {
  const omitted = new Set(omittedIds);
  const ingredients = (recipe.ingredients ?? []).filter((ingredient) => !omitted.has(ingredient.id));
  const dish: Pick<Recipe, 'ingredients'> = { ingredients };
  const warnings: string[] = [];
  const guestAllergens = orderAllergenIds(guest.allergenIds ?? [], allergens).filter((id) =>
    recipeAllergenIds(dish).includes(id),
  );
  for (const allergenId of guestAllergens) {
    const name = allergens.find((item) => item.id === allergenId)?.name ?? allergenId;
    warnings.push(`Achtung: enthält ${name}`);
  }
  const flags = recipeDietFlags(dish);
  for (const flag of DIET_FLAG_ORDER) {
    if (!(guest.dietFlags ?? []).includes(flag)) continue;
    if (!flags[flag]) warnings.push(`Achtung: nicht ${dietFlagLabels[flag].toLowerCase()}`);
  }
  return warnings;
}

export interface MenuGuestEntryCheck {
  guest: MenuGuest;
  warnings: string[];
}

export function menuGuestEntryChecks(
  guests: MenuGuest[],
  entry: MenuEntry,
  source: Recipe,
  recipesById: Map<string, Recipe>,
  allergens: AllergenItem[] = [],
): MenuGuestEntryCheck[] {
  if (guests.length === 0) return [];
  return guests
    .map((guest) => {
      const customization = entry.customizations?.find((item) => item.guestId === guest.id);
      const recipe = customization
        ? resolveMenuCustomizationRecipe(source, recipesById, entry, customization)
        : resolveMenuRecipe(source, recipesById, entry);
      const warnings = menuGuestWarnings(
        guest,
        recipe,
        customization?.omitIngredientIds ?? [],
        allergens,
      );
      return { guest, warnings };
    })
    .filter((check) => check.warnings.length > 0);
}

export function clampMenuAssistantCount(value: number): number {
  if (!Number.isFinite(value)) return MIN_MENU_ASSISTANTS;
  return Math.max(MIN_MENU_ASSISTANTS, Math.min(MAX_MENU_ASSISTANTS, Math.round(value)));
}

export function createEmptyMenu(id: string, name = 'Neues Menü'): Menu {
  return {
    id,
    name,
    courses: [],
    assistantCount: 0,
    taskAssignments: {},
    taskComments: {},
    roleComments: {},
    roleNames: {},
  };
}

export function countMenuRecipes(menu: Menu): number {
  return menu.courses.reduce((sum, course) => sum + course.entries.length, 0);
}

export function resolveMenuRecipe(
  source: Recipe,
  recipesById: Map<string, Recipe>,
  entry: Pick<MenuEntry, 'compilerSelection' | 'includedSubRecipes'>,
): Recipe {
  let resolved = source;
  if (hasCompiler(source)) {
    const selection = resolveCompilerSelection(source, entry.compilerSelection);
    if (isCompilerSelectionReady(source, selection)) {
      resolved = compileRecipe(source, selection);
    }
  }
  return resolveSubRecipes(resolved, entry.includedSubRecipes, recipesById);
}

export function menuScenarioFromMenu(menu: Menu): MenuScenario {
  const normalized = normalizeMenuGuests(menu);
  return {
    menuId: normalized.id,
    menuName: normalized.name,
    serveAt: normalized.serveAt,
    guests: cloneMenuGuests(normalized.guests) ?? [],
    assistantCount: clampMenuAssistantCount(normalized.assistantCount),
    courses: normalized.courses.map((course) => ({
      id: course.id,
      title: course.title,
      entries: course.entries.map((entry) => ({
        id: entry.id,
        recipeId: entry.recipeId,
        portions: entry.portions,
        compilerSelection: entry.compilerSelection ?? {},
        includedSubRecipes: entry.includedSubRecipes ?? [],
        customizations: cloneMenuCustomizations(entry.customizations) ?? [],
        photoCount: entry.photos?.length ? entry.photos.length : undefined,
      })),
    })),
    taskComments: { ...(normalized.taskComments ?? {}) },
    roleComments: { ...(normalized.roleComments ?? {}) },
  };
}

export function menuFromScenario(scenario: MenuScenario): Menu {
  return normalizeMenuGuests({
    id: scenario.menuId ?? 'qr-menu',
    name: scenario.menuName,
    serveAt: scenario.serveAt,
    guests: cloneMenuGuests(scenario.guests) ?? [],
    assistantCount: clampMenuAssistantCount(scenario.assistantCount),
    taskAssignments: {},
    taskComments: { ...(scenario.taskComments ?? {}) },
    roleComments: { ...(scenario.roleComments ?? {}) },
    courses: scenario.courses.map((course) => ({
      id: course.id,
      title: course.title,
      entries: course.entries.map((entry) => ({
        id: entry.id,
        recipeId: entry.recipeId,
        portions: entry.portions,
        compilerSelection: entry.compilerSelection,
        includedSubRecipes: entry.includedSubRecipes,
        customizations: cloneMenuCustomizations(entry.customizations) ?? [],
        photoCount: entry.photoCount && entry.photoCount > 0 ? entry.photoCount : undefined,
      })),
    })),
  });
}

export function menuOffsetLabel(minutes: number): string {
  const rounded = Math.round(minutes);
  if (rounded === 0) return 'Servieren';
  return `−${formatMinutes(Math.abs(rounded))}`;
}

export function parseServeTime(serveAt?: string): number | null {
  if (!serveAt) return null;
  const match = serveAt.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export function formatServeOffset(serveAt: string | undefined, offsetMinutes: number): string | null {
  const base = parseServeTime(serveAt);
  if (base === null) return null;
  const total = (((base + Math.round(offsetMinutes)) % 1440) + 1440) % 1440;
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${`${hours}`.padStart(2, '0')}:${`${minutes}`.padStart(2, '0')}`;
}

export function menuTimeLabel(offsetMinutes: number, serveAt?: string): string {
  const clock = formatServeOffset(serveAt, offsetMinutes);
  if (clock !== null) return clock;
  return menuOffsetLabel(offsetMinutes);
}

export interface BuildMenuPlanInput {
  menu: Menu;
  recipesById: Map<string, Recipe>;
  catalog?: EquipmentItem[];
  processings?: ProcessingItem[];
  allergens?: AllergenItem[];
}

interface EntryTaskBundle {
  entry: MenuPlanEntry;
  tasks: MenuTask[];
  finalStepKey?: string;
  finalStepKeys: Set<string>;
  phaseNames: Map<string, string>;
}

function classifyMenuTask(
  task: MenuTask,
  phaseName: string,
  isFinal: boolean,
): TaskCategory {
  if (isFinal) return 'general';
  if (task.kind === 'preparation') return 'prep';
  if (task.concurrent || task.backgroundTimer) return 'parallel';
  const text = normalizeText(`${task.title} ${task.instruction}`);
  if (task.phaseId && normalizeText(phaseName).includes('vorbereit')) return 'prep';
  if (/(sauce|sosse|dressing|marinade|dip|gewurz)/.test(text)) return 'sauce';
  if (task.equipmentIds.some((id) => OVEN_EQUIPMENT.has(id))) return 'oven';
  if (task.equipmentIds.some((id) => STOVE_EQUIPMENT.has(id))) return 'stove';
  if (
    task.equipmentIds.length > 0 &&
    task.equipmentIds.some((id) => ['messer', 'schneidebrett', 'schussel', 'reibe', 'sieb'].includes(id))
  ) {
    return 'prep';
  }
  return 'general';
}

function buildEntryBundle(
  course: MenuCourse,
  entry: MenuEntry,
  source: Recipe,
  recipesById: Map<string, Recipe>,
  catalog: EquipmentItem[],
  processings: ProcessingItem[],
  guests: MenuGuest[],
  allergens: AllergenItem[],
): EntryTaskBundle {
  const resolved = resolveMenuRecipe(source, recipesById, entry);
  const selectedEquipment = getSelectedEquipment(resolved, undefined, catalog);
  const resolvedSteps = resolveRecipeSteps(resolved, selectedEquipment, catalog);
  const resolvedPhases = resolveRecipePhases(resolved, selectedEquipment);
  const scenario = {
    recipeId: resolved.id,
    portions: entry.portions,
    equipmentIds: selectedEquipment,
    compilerSelection: entry.compilerSelection ?? {},
    includedSubRecipes: [],
    ingredientChecks: {},
    assistantCount: 1,
  };
  const basePlan = buildAssistantPlan({
    recipe: resolved,
    catalog,
    processings,
    scenario,
  });
  const phaseNames = new Map(resolvedPhases.map((phase) => [phase.id, phase.name]));
  const finalPhaseId = resolvedPhases.length > 1 ? resolvedPhases[resolvedPhases.length - 1].id : undefined;
  const lastStepId =
    resolvedSteps.length > 0 ? `step:${resolvedSteps[resolvedSteps.length - 1].id}` : undefined;
  const finalStepKey = lastStepId ? `${entry.id}:${lastStepId}` : undefined;
  const finalStepKeys = new Set<string>();
  const tasks: MenuTask[] = basePlan.tasks.map((task) => {
    const key = `${entry.id}:${task.id}`;
    const phaseName = task.phaseId ? phaseNames.get(task.phaseId) ?? '' : '';
    const isFinal =
      task.kind === 'step' &&
      ((finalPhaseId !== undefined && task.phaseId === finalPhaseId) ||
        task.id === lastStepId) &&
      !/vorbereit/i.test(phaseName);
    if (isFinal) finalStepKeys.add(key);
    return {
      key,
      entryId: entry.id,
      recipeId: resolved.id,
      courseId: course.id,
      kind: task.kind,
      sourceId: task.sourceId,
      roleId: '',
      title: task.title,
      instruction: task.instruction,
      phaseId: task.phaseId,
      parentTaskKey: task.parentTaskId ? `${entry.id}:${task.parentTaskId}` : undefined,
      substeps: task.substeps
        ? task.substeps.map((substep) => ({
            ...substep,
            processings: substep.processings ? [...substep.processings] : undefined,
            ingredientIds: [...substep.ingredientIds],
            equipmentIds: [...substep.equipmentIds],
            tests: substep.tests ? substep.tests.map((test) => ({ ...test })) : undefined,
          }))
        : undefined,
      durationMinutes: task.durationMinutes,
      activity: task.activity,
      productionRate: task.productionRate ? { ...task.productionRate } : undefined,
      startOffsetMinutes: 0,
      ingredientIds: [...task.ingredientIds],
      ingredientForms: task.ingredientForms ? { ...task.ingredientForms } : undefined,
      processingIds: task.processingIds ? [...task.processingIds] : undefined,
      equipmentIds: [...task.equipmentIds],
      equipmentState: task.equipmentState,
      beforeStepId: task.beforeStepId,
      ...(task.dependsOnPreparationIds
        ? { dependsOnPreparationIds: [...task.dependsOnPreparationIds] }
        : {}),
      ...(task.dependsOnStepIds ? { dependsOnStepIds: [...task.dependsOnStepIds] } : {}),
      backgroundTimer: task.backgroundTimer ? { ...task.backgroundTimer } : undefined,
      alertText: task.alertText,
      nextHint: task.nextHint,
      concurrent: task.concurrent,
      tests: task.tests ? task.tests.map((test) => ({ ...test })) : undefined,
    };
  });
  const ready = !hasCompiler(source) || isCompilerSelectionReady(source, resolveCompilerSelection(source, entry.compilerSelection));
  const guestRecipes: Record<string, Recipe> = {};
  for (const customization of entry.customizations ?? []) {
    if (!customization.guestId) continue;
    guestRecipes[customization.guestId] = resolveMenuCustomizationRecipe(source, recipesById, entry, customization);
  }
  const guestWarnings: Record<string, string[]> = {};
  for (const guest of guests) {
    const customization = entry.customizations?.find((item) => item.guestId === guest.id);
    const dish = customization ? guestRecipes[guest.id] ?? resolved : resolved;
    const warnings = menuGuestWarnings(guest, dish, customization?.omitIngredientIds ?? [], allergens);
    if (warnings.length > 0) guestWarnings[guest.id] = warnings;
  }
  return {
    entry: {
      id: entry.id,
      recipeId: entry.recipeId,
      courseId: course.id,
      courseTitle: course.title,
      portions: entry.portions,
      compilerSelection: { ...(entry.compilerSelection ?? {}) },
      includedSubRecipes: [...(entry.includedSubRecipes ?? [])],
      customizations: cloneMenuCustomizations(entry.customizations) ?? [],
      photoCount: entry.photos?.length ?? entry.photoCount ?? 0,
      recipe: resolved,
      ready,
      sourceRecipe: source,
      ...(Object.keys(guestRecipes).length > 0 ? { guestRecipes } : {}),
      ...(Object.keys(guestWarnings).length > 0 ? { guestWarnings } : {}),
    },
    tasks,
    finalStepKey,
    finalStepKeys,
    phaseNames,
  };
}

interface DependencyMaps {
  predecessors: Map<string, Set<string>>;
  successors: Map<string, Set<string>>;
  pipeline: Set<string>;
}

function buildMenuDependencies(tasks: MenuTask[], entries: MenuPlanEntry[]): DependencyMaps {
  const predecessors = new Map<string, Set<string>>();
  const successors = new Map<string, Set<string>>();
  const pipeline = new Set<string>();
  for (const task of tasks) {
    predecessors.set(task.key, new Set());
    successors.set(task.key, new Set());
  }
  const addDep = (successorKey: string, predecessorKey: string) => {
    if (successorKey === predecessorKey) return;
    if (!predecessors.has(successorKey) || !predecessors.has(predecessorKey)) return;
    predecessors.get(successorKey)!.add(predecessorKey);
    successors.get(predecessorKey)!.add(successorKey);
  };

  for (const entry of entries) {
    const entryTasks = tasks.filter((task) => task.entryId === entry.id);
    const producersByIngredient = new Map<string, MenuTask[]>();
    for (const task of entryTasks) {
      if (task.kind !== 'preparation') continue;
      for (const ingredientId of task.ingredientIds) {
        const list = producersByIngredient.get(ingredientId) ?? [];
        list.push(task);
        producersByIngredient.set(ingredientId, list);
      }
    }
    const stepTasks = entryTasks.filter((task) => task.kind === 'step');
    const stepBySource = new Map(stepTasks.map((task) => [task.sourceId, task]));
    const prepBySource = new Map(
      entryTasks.filter((task) => task.kind === 'preparation').map((task) => [task.sourceId, task]),
    );

    for (const task of stepTasks) {
      for (const ingredientId of task.ingredientIds) {
        for (const producer of producersByIngredient.get(ingredientId) ?? []) {
          addDep(task.key, producer.key);
        }
      }
      for (const prepId of task.dependsOnPreparationIds ?? []) {
        const producer = prepBySource.get(prepId);
        if (producer) addDep(task.key, producer.key);
      }
      for (const stepId of task.dependsOnStepIds ?? []) {
        const prerequisite = stepBySource.get(stepId);
        if (prerequisite) addDep(task.key, prerequisite.key);
      }
    }
    for (const task of entryTasks) {
      if (task.kind !== 'preparation') continue;
      for (const prepId of task.dependsOnPreparationIds ?? []) {
        const prerequisite = prepBySource.get(prepId);
        if (prerequisite) addDep(task.key, prerequisite.key);
      }
    }

    let previousStepKey: string | undefined;
    const firstStepKey = stepTasks[0]?.key;
    for (const task of stepTasks) {
      if (task.concurrent) continue;
      if (previousStepKey) addDep(task.key, previousStepKey);
      previousStepKey = task.key;
    }

    const lastStepKey = stepTasks.length > 0 ? stepTasks[stepTasks.length - 1].key : undefined;
    for (const task of entryTasks) {
      if (task.kind !== 'preparation') continue;
      const targetKey = task.beforeStepId ? stepBySource.get(task.beforeStepId)?.key : undefined;
      const dependencyKey = targetKey ?? firstStepKey;
      if (dependencyKey) addDep(dependencyKey, task.key);
    }
    for (const task of entryTasks) {
      if (task.key === lastStepKey) continue;
      if ((successors.get(task.key)?.size ?? 0) === 0 && lastStepKey) {
        addDep(lastStepKey, task.key);
      }
    }
    const readinessTasks = entryTasks.filter(
      (task) => task.kind === 'preparation' && isEquipmentHeatUpTask(task) && task.equipmentIds.length > 0,
    );
    for (const readiness of readinessTasks) {
      for (const equipmentId of readiness.equipmentIds) {
        for (const task of entryTasks) {
          if (task.key === readiness.key) continue;
          if (!task.equipmentIds.includes(equipmentId)) continue;
          if (task.kind === 'preparation' && isEquipmentHeatUpTask(task)) continue;
          addDep(task.key, readiness.key);
        }
      }
    }
    const rated = entryTasks.filter((task) => task.productionRate && task.productionRate.itemCount > 0);
    for (let index = 1; index < rated.length; index += 1) {
      const producer = rated[index - 1];
      const consumer = rated[index];
      if (pipelineRatesMatch(producer, consumer)) addDep(consumer.key, producer.key);
    }
  }
  const taskByKey = new Map(tasks.map((task) => [task.key, task]));
  for (const [successorKey, predecessorKeys] of predecessors) {
    const consumer = taskByKey.get(successorKey);
    if (!consumer) continue;
    for (const predecessorKey of predecessorKeys) {
      const producer = taskByKey.get(predecessorKey);
      if (producer && pipelineRatesMatch(producer, consumer)) {
        pipeline.add(`${producer.key}->${consumer.key}`);
      }
    }
  }
  return { predecessors, successors, pipeline };
}

function taskOrderKeys(tasks: MenuTask[]): Map<string, number> {
  return new Map(tasks.map((task, index) => [task.key, index]));
}

function taskEndOffset(task: MenuTask): number {
  return task.startOffsetMinutes + taskSpanMinutes(task);
}

function totalTaskDuration(tasks: MenuTask[]): number {
  return tasks.reduce((sum, task) => sum + (task.durationMinutes ?? 0), 0);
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
  tasks: MenuTask[];
}

function mergeLanes(lanes: LaneDraft[], order: Map<string, number>): void {
  if (lanes.length <= 1) return;
  const ranked = lanes
    .map((lane, index) => ({ lane, index, duration: totalTaskDuration(lane.tasks) }))
    .sort((a, b) => a.duration - b.duration || a.index - b.index);
  const first = ranked[0];
  const second = ranked[1];
  const keep = first.duration > second.duration ? first : second;
  const merged: LaneDraft = {
    name: keep.lane.name,
    category: keep.lane.category,
    tasks: [...first.lane.tasks, ...second.lane.tasks].sort(
      (a, b) =>
        (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0) || a.key.localeCompare(b.key),
    ),
  };
  const removeIndexes = new Set([first.index, second.index]);
  const next = lanes.filter((_, index) => !removeIndexes.has(index));
  next.splice(Math.min(first.index, second.index), 0, merged);
  lanes.splice(0, lanes.length, ...next);
}

function splitTasksBalanced(tasks: MenuTask[], order: Map<string, number>): [MenuTask[], MenuTask[]] {
  const sorted = [...tasks].sort(
    (a, b) => (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0) || a.key.localeCompare(b.key),
  );
  const left: MenuTask[] = [];
  const right: MenuTask[] = [];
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

function assignMenuRoles(
  menu: Menu,
  tasks: MenuTask[],
  bundles: EntryTaskBundle[],
): MenuRole[] {
  const assistantCount = clampMenuAssistantCount(menu.assistantCount);
  const order = taskOrderKeys(tasks);
  const finalKeys = new Set<string>();
  for (const bundle of bundles) {
    for (const key of bundle.finalStepKeys) finalKeys.add(key);
  }
  const taskBundle = new Map<string, EntryTaskBundle>();
  for (const bundle of bundles) {
    for (const task of bundle.tasks) taskBundle.set(task.key, bundle);
  }

  const chefTasks: MenuTask[] = [];
  const buckets = new Map<TaskCategory, MenuTask[]>();
  for (const category of POOL_CATEGORIES) buckets.set(category, []);
  for (const task of tasks) {
    const bundle = taskBundle.get(task.key);
    const phaseName = task.phaseId ? bundle?.phaseNames.get(task.phaseId) ?? '' : '';
    const category = classifyMenuTask(task, phaseName, finalKeys.has(task.key));
    if (!finalKeys.has(task.key) && POOL_CATEGORIES.includes(category)) {
      buckets.get(category)!.push(task);
    } else {
      chefTasks.push(task);
    }
  }

  if (assistantCount === 0) {
    for (const task of tasks) task.roleId = 'chef';
    const chefRole: MenuRole = { id: 'chef', name: 'Chef', kind: 'chef', taskKeys: [] };
    return [chefRole];
  }

  const lanes: LaneDraft[] = [];
  for (const category of POOL_CATEGORIES) {
    const laneTasks = buckets.get(category) ?? [];
    if (laneTasks.length === 0) continue;
    lanes.push({ name: CATEGORY_NAMES[category] ?? 'Assistenz', category, tasks: laneTasks });
  }
  while (lanes.length > assistantCount) mergeLanes(lanes, order);

  const movableChefTasks = () => chefTasks.filter((task) => !finalKeys.has(task.key));
  while (lanes.length < assistantCount) {
    const splittable = lanes
      .map((lane, index) => ({ lane, index, duration: totalTaskDuration(lane.tasks) }))
      .filter((entry) => entry.lane.tasks.length > 1)
      .sort(
        (a, b) =>
          b.duration - a.duration ||
          b.lane.tasks.length - a.lane.tasks.length ||
          a.index - b.index,
      )[0];
    if (splittable) {
      const [left, right] = splitTasksBalanced(splittable.lane.tasks, order);
      const newName = uniqueLaneName(splittable.lane.name, lanes);
      splittable.lane.tasks = left;
      lanes.push({ name: newName, category: splittable.lane.category, tasks: right });
      continue;
    }
    const movable = movableChefTasks().sort(
      (a, b) => (b.durationMinutes ?? 0) - (a.durationMinutes ?? 0) || a.key.localeCompare(b.key),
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

  const chefRole: MenuRole = { id: 'chef', name: 'Chef', kind: 'chef', taskKeys: [] };
  const roles: MenuRole[] = [chefRole];
  const usedNames = new Set<string>(['Chef']);
  for (let index = 0; index < lanes.length; index += 1) {
    const name = uniqueName(lanes[index].name, usedNames);
    usedNames.add(name);
    roles.push({ id: `assist-${index + 1}`, name, kind: 'assistant', taskKeys: [] });
  }
  for (const task of chefTasks) task.roleId = 'chef';
  lanes.forEach((lane, index) => {
    const roleId = `assist-${index + 1}`;
    for (const task of lane.tasks) task.roleId = roleId;
  });

  const roleIds = new Set(roles.map((role) => role.id));
  for (const role of roles) {
    if (role.kind !== 'assistant') continue;
    const customName = menu.roleNames?.[role.id]?.trim();
    if (customName) role.name = customName;
  }
  for (const task of tasks) {
    const target = menu.taskAssignments[task.key];
    if (target && roleIds.has(target)) task.roleId = target;
  }
  return roles;
}

interface Interval {
  start: number;
  end: number;
}

function placeMenuTask(
  task: MenuTask,
  latestEnd: number,
  laneBusy: Map<string, Interval[]>,
  equipmentUse: Map<string, Interval[]>,
): void {
  const span = taskSpanMinutes(task);
  const active = taskActiveMinutes(task);
  const laneIntervals = laneBusy.get(task.roleId) ?? [];
  let start = latestEnd - span;
  let guard = 0;
  while (guard < 1000) {
    guard += 1;
    let shiftTo: number | null = null;
    const activeEnd = start + active;
    if (active > 0) {
      for (const interval of laneIntervals) {
        if (start < interval.end && activeEnd > interval.start) {
          const candidate = interval.start - active;
          shiftTo = shiftTo === null ? candidate : Math.min(shiftTo, candidate);
        }
      }
    }
    for (const equipmentId of task.equipmentIds) {
      const intervals = equipmentUse.get(equipmentId) ?? [];
      for (const interval of intervals) {
        if (start < interval.end && start + span > interval.start) {
          const candidate = interval.start - span;
          shiftTo = shiftTo === null ? candidate : Math.min(shiftTo, candidate);
        }
      }
    }
    if (shiftTo === null || shiftTo >= start) break;
    start = shiftTo;
  }
  task.startOffsetMinutes = start;
  if (active > 0) {
    const list = laneBusy.get(task.roleId) ?? [];
    list.push({ start, end: start + active });
    laneBusy.set(task.roleId, list);
  }
  for (const equipmentId of task.equipmentIds) {
    const list = equipmentUse.get(equipmentId) ?? [];
    list.push({ start, end: start + span });
    equipmentUse.set(equipmentId, list);
  }
}

function scheduleMenuTasks(
  tasks: MenuTask[],
  roles: MenuRole[],
  deps: DependencyMaps,
): void {
  const roleIds = new Set(roles.map((role) => role.id));
  const chefId = roles.find((role) => role.kind === 'chef')?.id ?? roles[0]?.id ?? 'chef';
  const order = taskOrderKeys(tasks);
  const byKey = new Map(tasks.map((task) => [task.key, task]));
  const remaining = new Set(tasks.map((task) => task.key));
  const scheduled = new Map<string, MenuTask>();
  const laneBusy = new Map<string, Interval[]>();
  const equipmentUse = new Map<string, Interval[]>();
  const limit = tasks.length * tasks.length + tasks.length + 10;

  for (let step = 0; remaining.size > 0 && step < limit; step += 1) {
    let candidate: { task: MenuTask; end: number; index: number } | null = null;
    for (const key of remaining) {
      const task = byKey.get(key);
      if (!task) continue;
      let allSuccessorsDone = true;
      let latestEnd = 0;
      let successorCount = 0;
      for (const successorKey of deps.successors.get(key) ?? []) {
        const successor = scheduled.get(successorKey);
        if (!successor) {
          allSuccessorsDone = false;
          break;
        }
        successorCount += 1;
        const bound = deps.pipeline.has(`${key}->${successorKey}`)
          ? pipelineProducerLatestStart(successor.startOffsetMinutes, task, successor) + taskSpanMinutes(task)
          : successor.startOffsetMinutes;
        latestEnd = successorCount === 1 ? bound : Math.min(latestEnd, bound);
      }
      if (!allSuccessorsDone) continue;
      const index = order.get(key) ?? 0;
      if (
        !candidate ||
        index > candidate.index ||
        (index === candidate.index && key < candidate.task.key)
      ) {
        candidate = { task, end: latestEnd, index };
      }
    }
    if (!candidate) {
      const fallback = tasks.find((task) => remaining.has(task.key));
      if (!fallback) break;
      fallback.roleId = roleIds.has(fallback.roleId) ? fallback.roleId : chefId;
      placeMenuTask(fallback, 0, laneBusy, equipmentUse);
      scheduled.set(fallback.key, fallback);
      remaining.delete(fallback.key);
      continue;
    }
    const { task, end } = candidate;
    task.roleId = roleIds.has(task.roleId) ? task.roleId : chefId;
    placeMenuTask(task, end, laneBusy, equipmentUse);
    scheduled.set(task.key, task);
    remaining.delete(task.key);
  }
}

function deriveMenuHandoffs(
  tasks: MenuTask[],
  roles: MenuRole[],
  entries: MenuPlanEntry[],
): MenuHandoff[] {
  const roleLookup = new Map(roles.map((role) => [role.id, role]));
  const order = taskOrderKeys(tasks);
  const handoffs: MenuHandoff[] = [];

  for (const entry of entries) {
    const entryTasks = tasks.filter((task) => task.entryId === entry.id);
    const ingredientNames = new Map(entry.recipe.ingredients.map((ingredient) => [ingredient.id, ingredient.name]));
    const producers = new Map<string, MenuTask[]>();
    for (const task of entryTasks) {
      if (task.kind !== 'preparation') continue;
      for (const ingredientId of task.ingredientIds) {
        const list = producers.get(ingredientId) ?? [];
        list.push(task);
        producers.set(ingredientId, list);
      }
    }
    const map = new Map<string, { fromTask: MenuTask; toTask: MenuTask; ingredientIds: string[] }>();
    const stepTasks = entryTasks
      .filter((task) => task.kind === 'step')
      .sort(
        (a, b) =>
          a.startOffsetMinutes - b.startOffsetMinutes ||
          (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0),
      );
    for (const step of stepTasks) {
      for (const ingredientId of step.ingredientIds) {
        for (const producer of producers.get(ingredientId) ?? []) {
          if (producer.roleId === step.roleId) continue;
          const key = `${producer.key}->${step.key}`;
          const existing = map.get(key);
          if (existing) {
            if (!existing.ingredientIds.includes(ingredientId)) existing.ingredientIds.push(ingredientId);
          } else {
            map.set(key, { fromTask: producer, toTask: step, ingredientIds: [ingredientId] });
          }
        }
      }
    }
    for (const [key, item] of map) {
      const fromRole = roleLookup.get(item.fromTask.roleId);
      const names = item.ingredientIds
        .map((id) => ingredientNames.get(id) ?? id)
        .filter((name, index, list) => list.indexOf(name) === index);
      const nameLabel = names.length > 2 ? `${names.slice(0, 2).join(', ')} u. a.` : names.join(', ');
      const pipelined = pipelineRatesMatch(item.fromTask, item.toTask);
      handoffs.push({
        id: `menu-handoff:${key}`,
        fromRoleId: item.fromTask.roleId,
        toRoleId: item.toTask.roleId,
        fromTaskKey: item.fromTask.key,
        toTaskKey: item.toTask.key,
        entryId: entry.id,
        label: `${nameLabel} von ${fromRole?.name ?? 'Assistenz'}`,
        deadlineOffsetMinutes: pipelined
          ? item.toTask.startOffsetMinutes
          : Math.max(taskEndOffset(item.fromTask), item.toTask.startOffsetMinutes),
        ingredientIds: [...item.ingredientIds],
      });
    }
  }
  return handoffs.sort(
    (a, b) => a.deadlineOffsetMinutes - b.deadlineOffsetMinutes || a.id.localeCompare(b.id),
  );
}

function sortRoleTaskKeys(roles: MenuRole[], tasks: MenuTask[], order: Map<string, number>): void {
  const byKey = new Map(tasks.map((task) => [task.key, task]));
  for (const role of roles) {
    const keys = new Set(role.taskKeys);
    role.taskKeys = tasks
      .filter((task) => keys.has(task.key) || task.roleId === role.id)
      .sort(
        (a, b) =>
          a.startOffsetMinutes - b.startOffsetMinutes ||
          (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0),
      )
      .map((task) => task.key);
    for (const key of role.taskKeys) {
      const task = byKey.get(key);
      if (task && !keys.has(key)) task.roleId = role.id;
    }
  }
}

function computeStartBeforeServe(
  tasks: MenuTask[],
  entries: MenuPlanEntry[],
  catalog: EquipmentItem[],
): number {
  let startBefore = 0;
  for (const task of tasks) startBefore = Math.max(startBefore, -task.startOffsetMinutes);
  for (const entry of entries) {
    const entryTasks = tasks.filter((task) => task.entryId === entry.id);
    if (entryTasks.length === 0) continue;
    const stepStarts = entryTasks
      .filter((task) => task.kind === 'step')
      .map((task) => task.startOffsetMinutes);
    const activeStart =
      stepStarts.length > 0 ? Math.min(...stepStarts) : Math.min(...entryTasks.map((task) => task.startOffsetMinutes));
    const lead = effectiveLeadTimeMinutes(
      entry.recipe,
      catalog,
      getSelectedEquipment(entry.recipe, undefined, catalog),
    );
    startBefore = Math.max(startBefore, -activeStart + lead);
  }
  return Math.max(0, Math.round(startBefore));
}

export function buildMenuPlan(input: BuildMenuPlanInput): MenuPlan {
  const { recipesById, catalog = [], processings = [], allergens = [] } = input;
  const normalizedMenu = normalizeMenuGuests(input.menu);
  const menu = normalizedMenu;
  const guests = normalizedMenu.guests ?? [];
  const bundles: EntryTaskBundle[] = [];
  for (const course of menu.courses) {
    for (const entry of course.entries) {
      const source = recipesById.get(entry.recipeId);
      if (!source) continue;
      bundles.push(buildEntryBundle(course, entry, source, recipesById, catalog, processings, guests, allergens));
    }
  }
  const entries = bundles.map((bundle) => bundle.entry);
  const tasks = bundles.flatMap((bundle) => bundle.tasks);
  for (const task of tasks) {
    const comment = menu.taskComments?.[task.key];
    if (comment && comment.trim()) task.comment = comment;
  }
  const roles = assignMenuRoles(menu, tasks, bundles);
  const deps = buildMenuDependencies(tasks, entries);
  const order = taskOrderKeys(tasks);
  const roleLookup = new Map(roles.map((role) => [role.id, role]));
  for (const task of tasks) {
    if (!roleLookup.has(task.roleId)) task.roleId = 'chef';
  }
  scheduleMenuTasks(tasks, roles, deps);
  const handoffs = deriveMenuHandoffs(tasks, roles, entries);
  sortRoleTaskKeys(roles, tasks, order);
  const startBeforeServeMinutes = computeStartBeforeServe(tasks, entries, catalog);
  const roleComments: Record<string, string> = {};
  for (const role of roles) {
    const comment = menu.roleComments?.[role.id];
    if (comment && comment.trim()) roleComments[role.id] = comment;
  }

  return {
    version: MENU_PLAN_VERSION,
    menuId: menu.id,
    menuName: menu.name,
    serveAt: menu.serveAt,
    guests: cloneMenuGuests(guests) ?? [],
    assistantCount: clampMenuAssistantCount(menu.assistantCount),
    entries,
    roles,
    tasks,
    handoffs,
    startBeforeServeMinutes,
    roleComments,
  };
}

export function applyMenuRolePlan(
  plan: MenuPlan,
  roles: Array<Pick<MenuRole, 'id' | 'name' | 'kind' | 'taskKeys'>>,
): MenuPlan {
  const tasks = plan.tasks.map((task) => ({ ...task }));
  const known = new Set(tasks.map((task) => task.key));
  const assigned = new Set<string>();
  const nextRoles: MenuRole[] = roles.map((role) => ({
    id: role.id,
    name: role.name,
    kind: role.kind,
    taskKeys: role.taskKeys.filter((key) => {
      if (!known.has(key) || assigned.has(key)) return false;
      assigned.add(key);
      return true;
    }),
  }));
  let chef = nextRoles.find((role) => role.id === 'chef' || role.kind === 'chef');
  if (!chef) {
    chef = { id: 'chef', name: 'Chef', kind: 'chef', taskKeys: [] };
    nextRoles.unshift(chef);
  }
  for (const task of tasks) {
    if (assigned.has(task.key)) continue;
    chef.taskKeys.push(task.key);
    assigned.add(task.key);
  }
  const roleForTask = new Map<string, string>();
  for (const role of nextRoles) {
    for (const key of role.taskKeys) roleForTask.set(key, role.id);
  }
  for (const task of tasks) {
    task.roleId = roleForTask.get(task.key) ?? chef.id;
  }
  const deps = buildMenuDependencies(tasks, plan.entries);
  scheduleMenuTasks(tasks, nextRoles, deps);
  const order = taskOrderKeys(tasks);
  const handoffs = deriveMenuHandoffs(tasks, nextRoles, plan.entries);
  sortRoleTaskKeys(nextRoles, tasks, order);
  const roleComments: Record<string, string> = {};
  for (const role of nextRoles) {
    const comment = plan.roleComments?.[role.id];
    if (comment && comment.trim()) roleComments[role.id] = comment;
  }
  return { ...plan, roles: nextRoles, tasks, handoffs, roleComments };
}

export function menuRoleById(plan: MenuPlan, roleId: string): MenuRole | undefined {
  return plan.roles.find((role) => role.id === roleId);
}

export function menuTaskByKey(plan: MenuPlan, key: string): MenuTask | undefined {
  return plan.tasks.find((task) => task.key === key);
}

export function menuRoleTasks(plan: MenuPlan, roleId: string): MenuTask[] {
  const role = menuRoleById(plan, roleId);
  if (!role) return [];
  const map = new Map(plan.tasks.map((task) => [task.key, task]));
  return role.taskKeys
    .map((key) => map.get(key))
    .filter((task): task is MenuTask => Boolean(task));
}

export function menuRoleTotalMinutes(plan: MenuPlan, roleId: string): number {
  return menuRoleTasks(plan, roleId).reduce((sum, task) => sum + (task.durationMinutes ?? 0), 0);
}

export function menuTaskEndOffset(task: MenuTask): number {
  return taskEndOffset(task);
}

export function menuTaskSpanMinutes(task: MenuTask): number {
  return taskSpanMinutes(task);
}

export function menuTaskActiveMinutes(task: MenuTask): number {
  return taskActiveMinutes(task);
}

export function menuTaskWaitMinutes(task: MenuTask): number {
  return taskWaitMinutes(task);
}

export function menuTaskActivity(task: MenuTask): AssistantTaskActivity {
  return taskActivity(task);
}

export function menuTaskWaitActivity(task: MenuTask, roleTasks: MenuTask[]): 'waiting' | 'blocked' | null {
  return taskWaitActivity(task, roleTasks);
}

export function menuTaskScheduleActivity(
  task: MenuTask,
  roleTasks: MenuTask[],
): ReturnType<typeof taskScheduleActivity> {
  return taskScheduleActivity(task, roleTasks);
}

export function menuHandoffsForTask(plan: MenuPlan, key: string): MenuHandoff[] {
  return plan.handoffs.filter((handoff) => handoff.toTaskKey === key);
}

export function menuDeliveriesForTask(plan: MenuPlan, key: string): MenuHandoff[] {
  return plan.handoffs.filter((handoff) => handoff.fromTaskKey === key);
}

export function menuRoleStartOffset(plan: MenuPlan, roleId: string): number {
  const tasks = menuRoleTasks(plan, roleId);
  if (tasks.length === 0) return 0;
  return Math.min(...tasks.map((task) => task.startOffsetMinutes));
}

export function deriveMenuLaneWaits(plan: MenuPlan, roleId: string): MenuLaneWait[] {
  const tasks = menuRoleTasks(plan, roleId);
  if (tasks.length === 0) return [];
  const waits: MenuLaneWait[] = [];

  for (const task of tasks) {
    const wait = menuTaskWaitMinutes(task);
    if (wait <= 0) continue;
    const start = task.startOffsetMinutes + menuTaskActiveMinutes(task);
    const end = task.startOffsetMinutes + menuTaskSpanMinutes(task);
    if (end <= start) continue;
    waits.push({
      id: `process:${task.key}`,
      roleId,
      startMinutes: start,
      endMinutes: end,
      reason: 'process',
      activity: waitActivityForInterval(start, end, tasks, task),
      taskKey: task.key,
      label: task.backgroundTimer?.label ?? `${task.title}: Prozess läuft`,
    });
  }

  const ordered = [...tasks].sort(
    (a, b) => a.startOffsetMinutes - b.startOffsetMinutes || a.key.localeCompare(b.key),
  );
  for (const task of ordered) {
    const incoming = menuHandoffsForTask(plan, task.key);
    if (incoming.length === 0) continue;
    const latestProducerEnd = incoming.reduce((max, handoff) => {
      const producer = menuTaskByKey(plan, handoff.fromTaskKey);
      const end = producer ? taskEndOffset(producer) : handoff.deadlineOffsetMinutes;
      return Math.max(max, end);
    }, -Infinity);
    if (!Number.isFinite(latestProducerEnd)) continue;
    const previousActiveEnd = ordered
      .filter((other) => other.key !== task.key && taskEndOffset(other) <= task.startOffsetMinutes)
      .reduce((max, other) => Math.max(max, other.startOffsetMinutes + menuTaskActiveMinutes(other)), -Infinity);
    const waitStart = Math.max(latestProducerEnd, Number.isFinite(previousActiveEnd) ? previousActiveEnd : latestProducerEnd);
    const waitEnd = task.startOffsetMinutes;
    if (waitEnd > waitStart + 0.001) {
      const latestHandoff = [...incoming].sort(
        (a, b) => b.deadlineOffsetMinutes - a.deadlineOffsetMinutes || a.id.localeCompare(b.id),
      )[0];
      waits.push({
        id: `handoff:${task.key}`,
        roleId,
        startMinutes: waitStart,
        endMinutes: waitEnd,
        reason: 'handoff',
        activity: waitActivityForInterval(waitStart, waitEnd, tasks),
        taskKey: task.key,
        handoffId: latestHandoff.id,
        label: `Wartet auf ${latestHandoff.label}`,
      });
    }
  }

  const lastEnd = ordered.reduce((max, task) => Math.max(max, taskEndOffset(task)), -Infinity);
  if (Number.isFinite(lastEnd) && lastEnd < -0.001) {
    waits.push({
      id: `holding:${roleId}`,
      roleId,
      startMinutes: lastEnd,
      endMinutes: 0,
      reason: 'holding',
      activity: waitActivityForInterval(lastEnd, 0, tasks),
      label: 'Warten bis zum Servieren',
    });
  }

  return waits.sort(
    (a, b) =>
      a.startMinutes - b.startMinutes ||
      a.endMinutes - b.endMinutes ||
      a.id.localeCompare(b.id),
  );
}


