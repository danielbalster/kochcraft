import { findSubRecipeCycle } from './subRecipes.ts';
import type { Ingredient, PreparationTask, ProductionRate, Recipe, StepTest } from './types';

export type ValidationSection =
  | 'basics'
  | 'media'
  | 'ingredients'
  | 'equipment'
  | 'phases'
  | 'preparation'
  | 'steps'
  | 'compiler';

export interface ValidationIssue {
  section: ValidationSection;
  message: string;
}

export interface ValidationOptions {
  equipmentIds?: Set<string>;
  processingIds?: Set<string>;
  missingImages?: string[];
  recipesById?: Map<string, Recipe>;
}

export const validationSectionLabels: Record<ValidationSection, string> = {
  basics: 'Grunddaten',
  media: 'Medien',
  ingredients: 'Zutaten',
  equipment: 'Geräte',
  phases: 'Phasen',
  preparation: 'Vorbereitung',
  steps: 'Schritte',
  compiler: 'Food Compiler',
};

function isNonEmpty(value: string | undefined): boolean {
  return Boolean(value && value.trim().length > 0);
}

function isNonNegative(value: number | undefined): boolean {
  return value === undefined || (Number.isFinite(value) && value >= 0);
}

function findDuplicates(values: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return Array.from(duplicates);
}

function validateStepTests(
  tests: StepTest[] | undefined,
  add: (section: ValidationSection, message: string) => void,
  context: ValidationSection,
  label: string,
): void {
  if (!tests || tests.length === 0) return;
  for (const duplicate of findDuplicates(tests.map((test) => test.id))) {
    add(context, `Prüfungs-ID "${duplicate}" wird in ${label} mehrfach verwendet.`);
  }
  for (const test of tests) {
    if (!isNonEmpty(test.id)) add(context, `Prüfung in ${label} hat keine ID.`);
    if (!isNonEmpty(test.label)) {
      add(context, `Prüfung "${test.id || 'ohne ID'}" in ${label} braucht eine Bezeichnung.`);
    }
    if (test.targetValue !== undefined && (!Number.isFinite(test.targetValue) || test.targetValue < 0)) {
      add(context, `Zielwert von Prüfung "${test.label || test.id}" in ${label} darf nicht negativ sein.`);
    }
  }
}

function validateProductionRate(
  rate: ProductionRate | undefined,
  durationMinutes: number | undefined,
  add: (section: ValidationSection, message: string) => void,
  context: ValidationSection,
  label: string,
): void {
  if (!rate) return;
  if (!Number.isInteger(rate.itemCount) || rate.itemCount < 1) {
    add(context, `Produktionsrate von ${label} braucht eine ganze Stückzahl ab 1.`);
  }
  if (!Number.isFinite(rate.minutesPerItem) || rate.minutesPerItem <= 0) {
    add(context, `Produktionsrate von ${label} muss länger als 0 Minuten pro Stück sein.`);
  }
  if (rate.setupMinutes !== undefined && (!Number.isFinite(rate.setupMinutes) || rate.setupMinutes < 0)) {
    add(context, `Rüstzeit der Produktionsrate von ${label} darf nicht negativ sein.`);
  }
  if (!Number.isFinite(rate.itemCount) || !Number.isFinite(rate.minutesPerItem)) return;
  const total = (rate.setupMinutes ?? 0) + rate.itemCount * rate.minutesPerItem;
  if (durationMinutes === undefined) {
    add(context, `${label} hat eine Produktionsrate, aber keine Dauer.`);
    return;
  }
  if (Math.abs(total - durationMinutes) > 0.01) {
    add(
      context,
      `Produktionsrate von ${label} ergibt ${total} Minuten (Rüstzeit plus Stückzahl mal Minuten pro Stück), die Dauer ist aber ${durationMinutes} Minuten.`,
    );
  }
}

function findDependencyCycle(graph: Map<string, string[]>): string[] | null {
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const stack: string[] = [];
  const visit = (id: string): string[] | null => {
    if (visited.has(id)) return null;
    if (visiting.has(id)) {
      const index = stack.indexOf(id);
      return [...stack.slice(index), id];
    }
    visiting.add(id);
    stack.push(id);
    for (const dep of graph.get(id) ?? []) {
      const cycle = visit(dep);
      if (cycle) return cycle;
    }
    stack.pop();
    visiting.delete(id);
    visited.add(id);
    return null;
  };
  for (const id of graph.keys()) {
    const cycle = visit(id);
    if (cycle) return cycle;
  }
  return null;
}

function validateDependencyRefs(
  ids: string[] | undefined,
  selfId: string,
  knownIds: Set<string>,
  add: (section: ValidationSection, message: string) => void,
  context: ValidationSection,
  label: string,
  kind: 'Vorbereitung' | 'Schritt',
  refKind: 'Vorbereitung' | 'Schritt',
): void {
  if (!ids || ids.length === 0) return;
  for (const duplicate of findDuplicates(ids)) {
    add(context, `${kind} "${label}" nennt ${refKind} "${duplicate}" mehrfach als Abhängigkeit.`);
  }
  const referenceNoun = refKind === 'Vorbereitung' ? 'Vorbereitungs-Referenz' : 'Schritt-Referenz';
  const unknownPhrase = refKind === 'Vorbereitung' ? 'eine unbekannte Vorbereitung' : 'einen unbekannten Schritt';
  for (const id of ids) {
    if (!isNonEmpty(id)) {
      add(context, `${kind} "${label}" hat eine leere ${referenceNoun}.`);
      continue;
    }
    if (id === selfId) {
      add(context, `${kind} "${label}" darf nicht von sich selbst abhängen.`);
      continue;
    }
    if (!knownIds.has(id)) {
      add(context, `${kind} "${label}" verweist auf ${unknownPhrase} "${id}".`);
    }
  }
}

function validatePreparationSubtasks(
  task: PreparationTask,
  add: (section: ValidationSection, message: string) => void,
  processingIds: Set<string> | undefined,
  context: ValidationSection,
  label: string,
): void {
  if (!task.subtasks || task.subtasks.length === 0) return;
  for (const duplicate of findDuplicates(task.subtasks.map((subtask) => subtask.id))) {
    add(context, `Unterschritte-ID "${duplicate}" wird in ${label} mehrfach verwendet.`);
  }
  for (const subtask of task.subtasks) {
    if (!isNonEmpty(subtask.id)) add(context, `Unterschritt in ${label} hat keine ID.`);
    if (!isNonEmpty(subtask.title)) {
      add(context, `Unterschritt "${subtask.id || 'ohne ID'}" in ${label} hat keinen Titel.`);
    }
    if (!isNonNegative(subtask.durationMinutes)) {
      add(context, `Dauer von Unterschritt "${subtask.title || subtask.id}" in ${label} darf nicht negativ sein.`);
    }
    validateStepTests(
      subtask.tests,
      add,
      context,
      `Unterschritt "${subtask.title || subtask.id}" in ${label}`,
    );
    if (processingIds) {
      for (const processingId of subtask.processings ?? []) {
        if (!processingIds.has(processingId)) {
          add(
            context,
            `Processing "${processingId}" in Unterschritt "${subtask.title || subtask.id}" von ${label} ist nicht in der Datenbank vorhanden.`,
          );
        }
      }
    }
  }
}

export function validateRecipe(recipe: Recipe, options: ValidationOptions = {}): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const add = (section: ValidationSection, message: string) => issues.push({ section, message });

  if (!isNonEmpty(recipe.id)) add('basics', 'Rezept-ID fehlt.');
  if (!isNonEmpty(recipe.title)) add('basics', 'Titel fehlt.');
  if (!isNonEmpty(recipe.description)) add('basics', 'Beschreibung fehlt.');
  if (!Number.isFinite(recipe.servings) || recipe.servings <= 0) {
    add('basics', 'Portionen müssen größer als 0 sein.');
  }
  if (!isNonNegative(recipe.totalMinutes)) add('basics', 'Gesamtzeit darf nicht negativ sein.');
  if (!isNonNegative(recipe.leadTimeMinutes)) add('basics', 'Vorlauf darf nicht negativ sein.');
  if (!isNonNegative(recipe.bufferMinutes)) add('basics', 'Puffer darf nicht negativ sein.');
  const relatedRecipeIds = Array.isArray(recipe.relatedRecipeIds) ? recipe.relatedRecipeIds : [];
  for (const duplicate of findDuplicates(relatedRecipeIds)) {
    add('basics', `Ähnliches-Rezept-ID "${duplicate}" wird mehrfach verwendet.`);
  }
  for (const relatedId of relatedRecipeIds) {
    if (!isNonEmpty(relatedId)) {
      add('basics', 'Ein ähnliches Rezept hat eine leere ID-Referenz.');
      continue;
    }
    if (relatedId === recipe.id) {
      add('basics', `Ähnliches Rezept "${relatedId}" verweist auf das Rezept selbst.`);
      continue;
    }
    if (options.recipesById && !options.recipesById.has(relatedId)) {
      add('basics', `Ähnliches Rezept "${relatedId}" ist im Katalog nicht vorhanden.`);
    }
  }

  if (options.missingImages && options.missingImages.length > 0) {
    add('media', `Fehlende Bilddateien: ${options.missingImages.join(', ')}.`);
  }

  const stepIds = new Set(recipe.steps.map((step) => step.id));
  const validateBeforeStepId = (
    value: string | undefined,
    context: ValidationSection,
    label: string,
  ) => {
    if (value === undefined) return;
    if (!isNonEmpty(value)) {
      add(context, `${label} hat eine leere Schritt-Referenz.`);
      return;
    }
    if (!stepIds.has(value.trim())) {
      add(context, `${label} verweist auf einen unbekannten Schritt "${value}".`);
    }
  };

  if (recipe.ingredients.length === 0) add('ingredients', 'Mindestens eine Zutat wird benötigt.');
  for (const duplicate of findDuplicates(recipe.ingredients.map((ingredient) => ingredient.id))) {
    add('ingredients', `Zutaten-ID "${duplicate}" wird mehrfach verwendet.`);
  }
  const recipesById = options.recipesById;
  const validateSubRecipeReference = (ingredient: Ingredient, context: ValidationSection, label: string) => {
    if (ingredient.subRecipeId === undefined) return;
    if (!isNonEmpty(ingredient.subRecipeId)) {
      add(context, `${label} hat eine leere Basisrezept-Referenz.`);
      return;
    }
    if (ingredient.subRecipeId === recipe.id) {
      add(context, `${label} verweist mit dem Basisrezept "${ingredient.subRecipeId}" auf sich selbst.`);
      return;
    }
    if (recipesById && !recipesById.has(ingredient.subRecipeId)) {
      add(context, `${label} verweist auf ein unbekanntes Basisrezept "${ingredient.subRecipeId}".`);
    }
  };
  const validatePrepRequirement = (ingredient: Ingredient, context: ValidationSection, label: string) => {
    const requirement = ingredient.prepRequirement;
    if (!requirement) return;
    if (!isNonEmpty(requirement.label)) {
      add(context, `${label} braucht eine Bezeichnung für den Vorbereitungszustand.`);
    }
    if (!isNonNegative(requirement.durationMinutes)) {
      add(context, `Wartezeit von ${label} darf nicht negativ sein.`);
    }
    validateBeforeStepId(requirement.beforeStepId, context, `Vorbereitungszustand von ${label}`);
  };
  for (const ingredient of recipe.ingredients) {
    if (!isNonEmpty(ingredient.id)) add('ingredients', 'Eine Zutat hat keine ID.');
    if (!isNonEmpty(ingredient.name)) add('ingredients', `Zutat "${ingredient.id || 'ohne ID'}" hat keinen Namen.`);
    if (!isNonNegative(ingredient.amount)) {
      add('ingredients', `Menge von "${ingredient.name || ingredient.id}" darf nicht negativ sein.`);
    }
    validatePrepRequirement(ingredient, 'ingredients', `Zutat "${ingredient.name || ingredient.id}"`);
    validateSubRecipeReference(ingredient, 'ingredients', `Zutat "${ingredient.name || ingredient.id}"`);
  }
  if (recipesById) {
    const graph = new Map(recipesById);
    graph.set(recipe.id, recipe);
    const cycle = findSubRecipeCycle(recipe.id, graph);
    if (cycle && !(cycle.length === 2 && cycle[0] === cycle[1])) {
      add('ingredients', `Basisrezept-Zyklus: ${cycle.join(' → ')}.`);
    }
  }

  const catalogIds = options.equipmentIds;
  for (const item of recipe.equipment) {
    if (!isNonEmpty(item.id)) add('equipment', 'Ein Gerät hat keine ID.');
    if (catalogIds && !catalogIds.has(item.id)) {
      add('equipment', `Gerät "${item.id}" ist nicht im Katalog vorhanden.`);
    }
    if (!isNonNegative(item.heatUpMinutes)) {
      add('equipment', `Vorheizzeit von "${item.id}" darf nicht negativ sein.`);
    }
    validateBeforeStepId(item.beforeStepId, 'equipment', `Gerät "${item.id}"`);
  }

  const phaseIds = new Set(recipe.phases.map((phase) => phase.id));
  for (const duplicate of findDuplicates(recipe.phases.map((phase) => phase.id))) {
    add('phases', `Phasen-ID "${duplicate}" wird mehrfach verwendet.`);
  }
  for (const phase of recipe.phases) {
    if (!isNonEmpty(phase.id)) add('phases', 'Eine Phase hat keine ID.');
    if (!isNonEmpty(phase.name)) add('phases', `Phase "${phase.id || 'ohne ID'}" hat keinen Namen.`);
    if (!isNonNegative(phase.startMinute)) {
      add('phases', `Startzeit von "${phase.name || phase.id}" darf nicht negativ sein.`);
    }
    if (!Number.isFinite(phase.durationMinutes) || phase.durationMinutes <= 0) {
      add('phases', `Dauer von "${phase.name || phase.id}" muss größer als 0 sein.`);
    }
  }

  const processingIds = options.processingIds;

  const preparationIds = new Set(recipe.preparation.map((task) => task.id));
  for (const duplicate of findDuplicates(recipe.preparation.map((task) => task.id))) {
    add('preparation', `Vorbereitungs-ID "${duplicate}" wird mehrfach verwendet.`);
  }
  for (const task of recipe.preparation) {
    if (!isNonEmpty(task.id)) add('preparation', 'Eine Vorbereitungsaufgabe hat keine ID.');
    if (!isNonEmpty(task.title)) add('preparation', `Aufgabe "${task.id || 'ohne ID'}" hat keinen Titel.`);
    if (!isNonNegative(task.durationMinutes)) {
      add('preparation', `Dauer von "${task.title || task.id}" darf nicht negativ sein.`);
    }
    validateBeforeStepId(task.beforeStepId, 'preparation', `Aufgabe "${task.title || task.id}"`);
    validateDependencyRefs(
      task.dependsOnPreparationIds,
      task.id,
      preparationIds,
      add,
      'preparation',
      task.title || task.id,
      'Vorbereitung',
      'Vorbereitung',
    );
    validateStepTests(task.tests, add, 'preparation', `Aufgabe "${task.title || task.id}"`);
    validateProductionRate(
      task.productionRate,
      task.durationMinutes,
      add,
      'preparation',
      `Aufgabe "${task.title || task.id}"`,
    );
    validatePreparationSubtasks(
      task,
      add,
      processingIds,
      'preparation',
      `Aufgabe "${task.title || task.id}"`,
    );
  }
  const prepCycle = findDependencyCycle(
    new Map(recipe.preparation.map((task) => [task.id, task.dependsOnPreparationIds ?? []])),
  );
  if (prepCycle) add('preparation', `Vorbereitungs-Abhängigkeitszyklus: ${prepCycle.join(' → ')}.`);

  if (recipe.steps.length === 0) add('steps', 'Mindestens ein Schritt wird benötigt.');
  for (const duplicate of findDuplicates(recipe.steps.map((step) => step.id))) {
    add('steps', `Schritt-ID "${duplicate}" wird mehrfach verwendet.`);
  }
  for (const step of recipe.steps) {
    if (!isNonEmpty(step.id)) add('steps', 'Ein Schritt hat keine ID.');
    if (!isNonEmpty(step.title)) add('steps', `Schritt "${step.id || 'ohne ID'}" hat keinen Titel.`);
    if (!isNonEmpty(step.instruction)) {
      add('steps', `Schritt "${step.title || step.id}" hat keine Anleitung.`);
    }
    if (!phaseIds.has(step.phaseId)) {
      add('steps', `Schritt "${step.title || step.id}" verweist auf eine unbekannte Phase "${step.phaseId}".`);
    }
    if (!isNonNegative(step.durationMinutes)) {
      add('steps', `Dauer von "${step.title || step.id}" darf nicht negativ sein.`);
    }
    if (step.backgroundTimer) {
      if (!isNonEmpty(step.backgroundTimer.label)) {
        add('steps', `Hintergrund-Timer von "${step.title || step.id}" braucht eine Bezeichnung.`);
      }
      if (!Number.isFinite(step.backgroundTimer.minutes) || step.backgroundTimer.minutes <= 0) {
        add('steps', `Hintergrund-Timer von "${step.title || step.id}" muss länger als 0 Minuten sein.`);
      }
    }
    validateDependencyRefs(
      step.dependsOnStepIds,
      step.id,
      stepIds,
      add,
      'steps',
      step.title || step.id,
      'Schritt',
      'Schritt',
    );
    validateDependencyRefs(
      step.dependsOnPreparationIds,
      step.id,
      preparationIds,
      add,
      'steps',
      step.title || step.id,
      'Schritt',
      'Vorbereitung',
    );
    validateStepTests(step.tests, add, 'steps', `Schritt "${step.title || step.id}"`);
    validateProductionRate(
      step.productionRate,
      step.durationMinutes,
      add,
      'steps',
      `Schritt "${step.title || step.id}"`,
    );
    if (step.variants) {
      for (const [key, variant] of Object.entries(step.variants)) {
        validateStepTests(
          variant.tests,
          add,
          'steps',
          `Variante "${key}" in Schritt "${step.title || step.id}"`,
        );
        if (catalogIds && !catalogIds.has(key)) {
          add('steps', `Variante "${key}" in Schritt "${step.title || step.id}" ist kein Kataloggerät.`);
        }
      }
    }
  }

  const stepDependencyCycle = findDependencyCycle(
    new Map(recipe.steps.map((step) => [step.id, step.dependsOnStepIds ?? []])),
  );
  if (stepDependencyCycle) add('steps', `Schritt-Abhängigkeitszyklus: ${stepDependencyCycle.join(' → ')}.`);

  if (recipe.flowVariants) {
    const baseStepIds = new Set(recipe.steps.map((step) => step.id));
    for (const [key, variant] of Object.entries(recipe.flowVariants)) {
      if (catalogIds && !catalogIds.has(key)) {
        add('steps', `Ablaufvariante "${key}" ist kein Kataloggerät.`);
      }
      if (variant.totalMinutes !== undefined && !isNonNegative(variant.totalMinutes)) {
        add('steps', `Gesamtzeit der Ablaufvariante "${key}" darf nicht negativ sein.`);
      }
      for (const phase of variant.phases ?? []) {
        if (!isNonEmpty(phase.id)) add('steps', `Phase der Ablaufvariante "${key}" hat keine ID.`);
        if (!isNonEmpty(phase.name)) add('steps', `Phase "${phase.id || 'ohne ID'}" der Ablaufvariante "${key}" hat keinen Namen.`);
        if (!isNonNegative(phase.startMinute)) {
          add('steps', `Startzeit von "${phase.name || phase.id}" in Ablaufvariante "${key}" darf nicht negativ sein.`);
        }
        if (!Number.isFinite(phase.durationMinutes) || phase.durationMinutes <= 0) {
          add('steps', `Dauer von "${phase.name || phase.id}" in Ablaufvariante "${key}" muss größer als 0 sein.`);
        }
      }
      for (const replacedEquipmentId of variant.replacesEquipmentIds ?? []) {
        if (catalogIds && !catalogIds.has(replacedEquipmentId)) {
          add('steps', `Ablaufvariante "${key}" ersetzt unbekanntes Gerät "${replacedEquipmentId}".`);
        }
      }
      for (const removedId of variant.removeStepIds ?? []) {
        if (!baseStepIds.has(removedId)) {
          add('steps', `Ablaufvariante "${key}" entfernt unbekannten Schritt "${removedId}".`);
        }
      }
      const variantPhaseIds = new Set([...phaseIds, ...(variant.phases ?? []).map((phase) => phase.id)]);
      for (const duplicate of findDuplicates((variant.steps ?? []).map((step) => step.id))) {
        add('steps', `Schritt-ID "${duplicate}" wird in Ablaufvariante "${key}" mehrfach verwendet.`);
      }
      for (const step of variant.steps ?? []) {
        if (!isNonEmpty(step.id)) add('steps', `Ein Schritt der Ablaufvariante "${key}" hat keine ID.`);
        if (!isNonEmpty(step.title)) add('steps', `Schritt "${step.id || 'ohne ID'}" der Ablaufvariante "${key}" hat keinen Titel.`);
        if (!isNonEmpty(step.instruction)) {
          add('steps', `Schritt "${step.title || step.id}" der Ablaufvariante "${key}" hat keine Anleitung.`);
        }
        if (!variantPhaseIds.has(step.phaseId)) {
          add('steps', `Schritt "${step.title || step.id}" der Ablaufvariante "${key}" verweist auf eine unbekannte Phase "${step.phaseId}".`);
        }
        if (!isNonNegative(step.durationMinutes)) {
          add('steps', `Dauer von "${step.title || step.id}" in Ablaufvariante "${key}" darf nicht negativ sein.`);
        }
        validateStepTests(step.tests, add, 'steps', `Schritt "${step.title || step.id}" in Ablaufvariante "${key}"`);
        validateProductionRate(
          step.productionRate,
          step.durationMinutes,
          add,
          'steps',
          `Schritt "${step.title || step.id}" in Ablaufvariante "${key}"`,
        );
        for (const replacedId of step.replacesStepIds ?? []) {
          if (!baseStepIds.has(replacedId)) {
            add('steps', `Ablaufvariante "${key}" ersetzt unbekannten Schritt "${replacedId}".`);
          }
        }
      }
    }
  }

  if (recipe.compiler) {
    validateCompiler(recipe, add, catalogIds, recipesById, recipe, processingIds);
  }

  return issues;
}

function validateCompiler(
  recipe: Recipe,
  add: (section: ValidationSection, message: string) => void,
  catalogIds: Set<string> | undefined,
  recipesById: Map<string, Recipe> | undefined,
  currentRecipe: Recipe,
  processingIds: Set<string> | undefined,
): void {
  const config = recipe.compiler!;
  if (config.slots.length === 0) {
    add('compiler', 'Der Food Compiler benötigt mindestens einen Slot.');
  }
  for (const duplicate of findDuplicates(config.slots.map((slot) => slot.id))) {
    add('compiler', `Slot-ID "${duplicate}" wird mehrfach verwendet.`);
  }
  const basePhaseIds = new Set(recipe.phases.map((phase) => phase.id));
  const baseStepIds = new Set(recipe.steps.map((step) => step.id));
  const basePreparationIds = new Set(recipe.preparation.map((task) => task.id));
  const baseIngredientIds = new Set(recipe.ingredients.map((ingredient) => ingredient.id));
  const optionStepIds: string[] = [];
  const optionIngredientIds: string[] = [];
  const allOptionStepIds: string[] = [];

  for (const slot of config.slots) {
    if (!isNonEmpty(slot.id)) add('compiler', 'Ein Slot hat keine ID.');
    if (!isNonEmpty(slot.name)) add('compiler', `Slot "${slot.id || 'ohne ID'}" hat keinen Namen.`);
    if (slot.options.length === 0) add('compiler', `Slot "${slot.name || slot.id}" hat keine Optionen.`);

    const optionIds = new Set<string>();
    for (const duplicate of findDuplicates(slot.options.map((option) => option.id))) {
      add('compiler', `Options-ID "${duplicate}" wird in Slot "${slot.name || slot.id}" mehrfach verwendet.`);
    }
    for (const option of slot.options) optionIds.add(option.id);

    for (const defaultId of slot.defaultOptionIds ?? []) {
      if (!optionIds.has(defaultId)) {
        add('compiler', `Standardoption "${defaultId}" in Slot "${slot.name || slot.id}" existiert nicht.`);
      }
    }
    if (slot.selection === 'single' && (slot.defaultOptionIds ?? []).length > 1) {
      add('compiler', `Slot "${slot.name || slot.id}" erlaubt nur eine Standardoption.`);
    }
    if (slot.minSelections !== undefined) {
      if (!Number.isFinite(slot.minSelections) || slot.minSelections < 0) {
        add('compiler', `Mindestauswahl in Slot "${slot.name || slot.id}" darf nicht negativ sein.`);
      } else if (slot.minSelections > slot.options.length) {
        add('compiler', `Mindestauswahl in Slot "${slot.name || slot.id}" übersteigt die Anzahl der Optionen.`);
      }
    }
    if (slot.maxSelections !== undefined) {
      if (!Number.isFinite(slot.maxSelections) || slot.maxSelections < 0) {
        add('compiler', `Maximalauswahl in Slot "${slot.name || slot.id}" darf nicht negativ sein.`);
      } else {
        if (slot.maxSelections > slot.options.length) {
          add('compiler', `Maximalauswahl in Slot "${slot.name || slot.id}" übersteigt die Anzahl der Optionen.`);
        }
        if (slot.minSelections !== undefined && slot.maxSelections < slot.minSelections) {
          add('compiler', `Maximalauswahl in Slot "${slot.name || slot.id}" ist kleiner als die Mindestauswahl.`);
        }
      }
    }

    for (const option of slot.options) {
      if (!isNonEmpty(option.id)) add('compiler', `Option in Slot "${slot.name || slot.id}" hat keine ID.`);
      if (!isNonEmpty(option.name)) {
        add('compiler', `Option "${option.id || 'ohne ID'}" in Slot "${slot.name || slot.id}" hat keinen Namen.`);
      }
      const optionOwnStepIds = new Set((option.steps ?? []).map((step) => step.id));
      const optionOwnPreparationIds = new Set((option.preparation ?? []).map((task) => task.id));
      const validateOptionBeforeStepId = (value: string | undefined, label: string) => {
        if (value === undefined) return;
        if (!isNonEmpty(value)) {
          add('compiler', `${label} hat eine leere Schritt-Referenz.`);
          return;
        }
        if (!baseStepIds.has(value.trim()) && !optionOwnStepIds.has(value.trim())) {
          add('compiler', `${label} verweist auf einen unbekannten Schritt "${value}".`);
        }
      };
      for (const duplicate of findDuplicates((option.ingredients ?? []).map((ingredient) => ingredient.id))) {
        add('compiler', `Zutaten-ID "${duplicate}" wird in Option "${option.name || option.id}" mehrfach verwendet.`);
      }
      for (const ingredient of option.ingredients ?? []) {
        optionIngredientIds.push(ingredient.id);
        if (!isNonEmpty(ingredient.id)) {
          add('compiler', `Zutat in Option "${option.name || option.id}" hat keine ID.`);
        }
        if (!isNonEmpty(ingredient.name)) {
          add('compiler', `Zutat in Option "${option.name || option.id}" hat keinen Namen.`);
        }
        if (!isNonNegative(ingredient.amount)) {
          add('compiler', `Menge in Option "${option.name || option.id}" darf nicht negativ sein.`);
        }
        if (ingredient.prepRequirement) {
          if (!isNonEmpty(ingredient.prepRequirement.label)) {
            add('compiler', `Zutat in Option "${option.name || option.id}" braucht eine Bezeichnung für den Vorbereitungszustand.`);
          }
          if (!isNonNegative(ingredient.prepRequirement.durationMinutes)) {
            add('compiler', `Wartezeit einer Zutat in Option "${option.name || option.id}" darf nicht negativ sein.`);
          }
          validateOptionBeforeStepId(
            ingredient.prepRequirement.beforeStepId,
            `Vorbereitungszustand einer Zutat in Option "${option.name || option.id}"`,
          );
        }
        if (ingredient.subRecipeId !== undefined) {
          if (!isNonEmpty(ingredient.subRecipeId)) {
            add('compiler', `Zutat in Option "${option.name || option.id}" hat eine leere Basisrezept-Referenz.`);
          } else if (ingredient.subRecipeId === currentRecipe.id) {
            add('compiler', `Zutat in Option "${option.name || option.id}" verweist auf das Rezept selbst.`);
          } else if (recipesById && !recipesById.has(ingredient.subRecipeId)) {
            add('compiler', `Zutat in Option "${option.name || option.id}" verweist auf ein unbekanntes Basisrezept "${ingredient.subRecipeId}".`);
          }
        }
      }
      for (const item of option.equipment ?? []) {
        if (catalogIds && !catalogIds.has(item.id)) {
          add('compiler', `Gerät "${item.id}" in Option "${option.name || option.id}" ist nicht im Katalog vorhanden.`);
        }
        if (!isNonNegative(item.heatUpMinutes)) {
          add('compiler', `Vorheizzeit von "${item.id}" in Option "${option.name || option.id}" darf nicht negativ sein.`);
        }
        validateOptionBeforeStepId(
          item.beforeStepId,
          `Gerät "${item.id}" in Option "${option.name || option.id}"`,
        );
      }
      const optionPhaseIds = new Set(basePhaseIds);
      for (const phase of option.phases ?? []) {
        optionPhaseIds.add(phase.id);
        if (!isNonEmpty(phase.id) || !isNonEmpty(phase.name)) {
          add('compiler', `Phase in Option "${option.name || option.id}" braucht ID und Namen.`);
        }
        if (!isNonNegative(phase.startMinute)) {
          add('compiler', `Startzeit einer Phase in Option "${option.name || option.id}" darf nicht negativ sein.`);
        }
        if (!Number.isFinite(phase.durationMinutes) || phase.durationMinutes <= 0) {
          add('compiler', `Dauer einer Phase in Option "${option.name || option.id}" muss größer als 0 sein.`);
        }
      }
      const ownStepIds = new Set<string>();
      for (const step of option.steps ?? []) {
        optionStepIds.push(step.id);
        allOptionStepIds.push(step.id);
        ownStepIds.add(step.id);
      }
      for (const step of option.steps ?? []) {
        if (!isNonEmpty(step.id)) add('compiler', `Schritt in Option "${option.name || option.id}" hat keine ID.`);
        if (!isNonEmpty(step.title)) {
          add('compiler', `Schritt in Option "${option.name || option.id}" hat keinen Titel.`);
        }
        if (!isNonEmpty(step.instruction)) {
          add('compiler', `Schritt "${step.title || step.id}" in Option "${option.name || option.id}" hat keine Anleitung.`);
        }
        if (!optionPhaseIds.has(step.phaseId)) {
          add('compiler', `Schritt "${step.title || step.id}" in Option "${option.name || option.id}" verweist auf eine unbekannte Phase.`);
        }
        if (!isNonNegative(step.durationMinutes)) {
          add('compiler', `Dauer von Schritt "${step.title || step.id}" darf nicht negativ sein.`);
        }
        if (step.backgroundTimer && (!Number.isFinite(step.backgroundTimer.minutes) || step.backgroundTimer.minutes <= 0)) {
          add('compiler', `Hintergrund-Timer in Schritt "${step.title || step.id}" muss länger als 0 Minuten sein.`);
        }
        if (step.afterStepId && !baseStepIds.has(step.afterStepId) && !ownStepIds.has(step.afterStepId)) {
          add('compiler', `Schritt "${step.title || step.id}" in Option "${option.name || option.id}" verweist auf einen unbekannten Anker-Schritt.`);
        }
        validateDependencyRefs(
          step.dependsOnStepIds,
          step.id,
          new Set([...baseStepIds, ...optionOwnStepIds]),
          add,
          'compiler',
          `${step.title || step.id}" in Option "${option.name || option.id}`,
          'Schritt',
          'Schritt',
        );
        validateDependencyRefs(
          step.dependsOnPreparationIds,
          step.id,
          new Set([...basePreparationIds, ...optionOwnPreparationIds]),
          add,
          'compiler',
          `${step.title || step.id}" in Option "${option.name || option.id}`,
          'Schritt',
          'Vorbereitung',
        );
        validateStepTests(
          step.tests,
          add,
          'compiler',
          `Schritt "${step.title || step.id}" in Option "${option.name || option.id}"`,
        );
        validateProductionRate(
          step.productionRate,
          step.durationMinutes,
          add,
          'compiler',
          `Schritt "${step.title || step.id}" in Option "${option.name || option.id}"`,
        );
        if (step.variants) {
          for (const [key, variant] of Object.entries(step.variants)) {
            validateStepTests(
              variant.tests,
              add,
              'compiler',
              `Variante "${key}" in Schritt "${step.title || step.id}" der Option "${option.name || option.id}"`,
            );
            if (catalogIds && !catalogIds.has(key)) {
              add('compiler', `Variante "${key}" in Option "${option.name || option.id}" ist kein Kataloggerät.`);
            }
          }
        }
      }
      if (option.preparation) {
        for (const duplicate of findDuplicates(option.preparation.map((task) => task.id))) {
          add('compiler', `Vorbereitungs-ID "${duplicate}" wird in Option "${option.name || option.id}" mehrfach verwendet.`);
        }
        for (const task of option.preparation) {
          if (!isNonEmpty(task.id) || !isNonEmpty(task.title)) {
            add('compiler', `Vorbereitungsaufgabe in Option "${option.name || option.id}" braucht ID und Titel.`);
          }
          if (!isNonNegative(task.durationMinutes)) {
            add('compiler', `Dauer einer Vorbereitungsaufgabe in Option "${option.name || option.id}" darf nicht negativ sein.`);
          }
          validateOptionBeforeStepId(
            task.beforeStepId,
            `Vorbereitungsaufgabe in Option "${option.name || option.id}"`,
          );
          validateDependencyRefs(
            task.dependsOnPreparationIds,
            task.id,
            new Set([...basePreparationIds, ...optionOwnPreparationIds]),
            add,
            'compiler',
            `${task.title || task.id}" in Option "${option.name || option.id}`,
            'Vorbereitung',
            'Vorbereitung',
          );
          validateStepTests(
            task.tests,
            add,
            'compiler',
            `Vorbereitungsaufgabe "${task.title || task.id}" in Option "${option.name || option.id}"`,
          );
          validateProductionRate(
            task.productionRate,
            task.durationMinutes,
            add,
            'compiler',
            `Vorbereitungsaufgabe "${task.title || task.id}" in Option "${option.name || option.id}"`,
          );
          validatePreparationSubtasks(
            task,
            add,
            processingIds,
            'compiler',
            `Vorbereitungsaufgabe "${task.title || task.id}" in Option "${option.name || option.id}"`,
          );
        }
      }
    }
  }

  for (const duplicate of findDuplicates(optionStepIds)) {
    add('compiler', `Schritt-ID "${duplicate}" wird in den Optionen mehrfach verwendet.`);
  }
  for (const stepId of allOptionStepIds) {
    if (baseStepIds.has(stepId)) {
      add('compiler', `Schritt-ID "${stepId}" überschneidet sich mit einem Basisschritt.`);
    }
  }
  const knownIngredientIds = new Set([...baseIngredientIds, ...optionIngredientIds]);
  const knownStepIds = new Set([...baseStepIds, ...allOptionStepIds]);
  for (const slot of config.slots) {
    for (const option of slot.options) {
      for (const omitted of option.omitIngredientIds ?? []) {
        if (!knownIngredientIds.has(omitted)) {
          add('compiler', `Option "${option.name || option.id}" entfernt eine unbekannte Zutat "${omitted}".`);
        }
      }
      for (const omitted of option.omitStepIds ?? []) {
        if (!knownStepIds.has(omitted)) {
          add('compiler', `Option "${option.name || option.id}" entfernt einen unbekannten Schritt "${omitted}".`);
        }
      }
    }
  }

  const slotIds = new Set(config.slots.map((slot) => slot.id));
  for (const duplicate of findDuplicates((config.presets ?? []).map((preset) => preset.id))) {
    add('compiler', `Preset-ID "${duplicate}" wird mehrfach verwendet.`);
  }
  for (const preset of config.presets ?? []) {
    if (!isNonEmpty(preset.id) || !isNonEmpty(preset.name)) {
      add('compiler', 'Ein Preset braucht ID und Namen.');
    }
    for (const [slotId, optionIds] of Object.entries(preset.selection)) {
      const slot = config.slots.find((entry) => entry.id === slotId);
      if (!slot || !slotIds.has(slotId)) {
        add('compiler', `Preset "${preset.name || preset.id}" verweist auf einen unbekannten Slot "${slotId}".`);
        continue;
      }
      const validOptions = new Set(slot.options.map((option) => option.id));
      for (const optionId of optionIds) {
        if (!validOptions.has(optionId)) {
          add('compiler', `Preset "${preset.name || preset.id}" verweist auf eine unbekannte Option "${optionId}" in Slot "${slot.name || slot.id}".`);
        }
      }
      if (slot.selection === 'single' && optionIds.length > 1) {
        add('compiler', `Preset "${preset.name || preset.id}" wählt mehrere Optionen in Einzel-Slot "${slot.name || slot.id}".`);
      }
    }
  }

  for (const duplicate of findDuplicates((config.guidance ?? []).map((entry) => entry.id))) {
    add('compiler', `Hinweis-ID "${duplicate}" wird mehrfach verwendet.`);
  }
  for (const entry of config.guidance ?? []) {
    if (!isNonEmpty(entry.id) || !isNonEmpty(entry.title) || !isNonEmpty(entry.text)) {
      add('compiler', 'Ein Hinweis braucht ID, Titel und Text.');
    }
    if (entry.slotId && !slotIds.has(entry.slotId)) {
      add('compiler', `Hinweis "${entry.title || entry.id}" verweist auf einen unbekannten Slot "${entry.slotId}".`);
    }
  }
}
