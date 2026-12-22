export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type SeasonTag = Season | 'all';

export type DietFlagKey = 'vegan' | 'vegetarian' | 'halal' | 'kosher';
export type TaskActivity = 'busy' | 'waiting';

export interface DietFlags {
  vegan?: boolean;
  vegetarian?: boolean;
  halal?: boolean;
  kosher?: boolean;
}

export interface IngredientPrepRequirement {
  label: string;
  description?: string;
  durationMinutes?: number;
  beforeStepId?: string;
  activity?: TaskActivity;
}

export interface Ingredient extends DietFlags {
  id: string;
  catalogId?: string;
  subRecipeId?: string;
  name: string;
  amount?: number;
  unit?: string;
  mandatory: boolean;
  alternatives?: string[];
  note?: string;
  prepRequirement?: IngredientPrepRequirement;
  allergenIds?: string[];
}

export interface RecipeEquipment {
  id: string;
  mandatory: boolean;
  heatUpMinutes?: number;
  beforeStepId?: string;
}

export interface EquipmentContextRule {
  id: string;
  keywords: string[];
  verbs?: string[];
}

export interface EquipmentVariationAxis {
  id: string;
  label: string;
  options: string[];
  defaultOption?: string;
  notes?: Record<string, string>;
}

export interface EquipmentItem {
  id: string;
  name: string;
  type?: string;
  category: string;
  description?: string;
  usage?: string;
  notes?: string;
  hygiene?: string;
  heatUpMinutes?: number;
  image?: string;
  imagePrompt?: string;
  similarIds?: string[];
  replacesIds?: string[];
  autoReplacesIds?: string[];
  contextualReplaces?: EquipmentContextRule[];
  processingIds?: string[];
  variations?: EquipmentVariationAxis[];
}

export interface EquipmentCatalog {
  equipment: EquipmentItem[];
  hygieneRules?: string[];
}

export interface IngredientCatalogItem extends DietFlags {
  id: string;
  name: string;
  category?: string;
  defaultUnit?: string;
  preparation?: string;
  storage?: string;
  stock?: string;
  freshness?: string;
  cooling?: string;
  nutrition?: string;
  allergies?: string;
  background?: string;
  image?: string;
  imagePrompt?: string;
  tags?: string[];
  allergenIds?: string[];
  similarIds?: string[];
  replacesIds?: string[];
}

export interface ProcessingItem {
  id: string;
  name: string;
  category?: string;
  description?: string;
  note?: string;
  action?: string;
  activity?: TaskActivity;
}

export interface UnitItem {
  id: string;
  label: string;
}

export interface AllergenItem {
  id: string;
  name: string;
  description?: string;
  note?: string;
}

export type EditorCollection = 'ingredients' | 'equipment' | 'processing' | 'units' | 'allergens';

export type DatabaseItemOrigin = 'seed' | 'local' | 'import' | 'branch';

export interface DatabaseItemMeta {
  updatedAt: number;
  origin: DatabaseItemOrigin;
  modified?: boolean;
  branchedFrom?: string;
  userStatus?: 'new' | 'modified';
}

export type StoredIngredient = IngredientCatalogItem & DatabaseItemMeta;
export type StoredEquipmentItem = EquipmentItem & DatabaseItemMeta;
export type StoredProcessingItem = ProcessingItem & DatabaseItemMeta;
export type StoredUnitItem = UnitItem & DatabaseItemMeta;
export type StoredAllergen = AllergenItem & DatabaseItemMeta;

export interface MergeSummary {
  added: number;
  updated: number;
  unchanged: number;
  branched: string[];
}

export interface EditorDatabase {
  schemaVersion: number;
  seedVersion: string;
  updatedAt: number;
  lastMerge?: MergeSummary;
  ingredients: StoredIngredient[];
  equipment: StoredEquipmentItem[];
  processing: StoredProcessingItem[];
  units: StoredUnitItem[];
  allergens: StoredAllergen[];
}

export type UserContentStatus = 'new' | 'modified' | 'deleted';

export type UserContentCollection =
  | 'recipes'
  | 'ingredients'
  | 'equipment'
  | 'processing'
  | 'units'
  | 'allergens';

export type UserContentDatabaseCollection = Exclude<UserContentCollection, 'recipes'>;

export interface UserContentEntry<T> {
  id: string;
  status: UserContentStatus;
  updatedAt: number;
  baseSignature?: string;
  baseVersion?: string;
  item?: T;
  branchedFrom?: string;
}

export interface UserContentReconcileSummary {
  added: number;
  updated: number;
  kept: number;
  branched: string[];
  removed: number;
  discarded?: number;
  details?: string[];
  at?: number;
}

export interface UserContentDocument {
  format: 'kochcraft-user-content';
  schemaVersion: number;
  projectVersion: string;
  updatedAt: number;
  lastReconcile?: UserContentReconcileSummary;
  projectHashes?: Partial<Record<UserContentCollection, Record<string, string>>>;
  recipes: UserContentEntry<Recipe>[];
  ingredients: UserContentEntry<IngredientCatalogItem>[];
  equipment: UserContentEntry<EquipmentItem>[];
  processing: UserContentEntry<ProcessingItem>[];
  units: UserContentEntry<UnitItem>[];
  allergens: UserContentEntry<AllergenItem>[];
}

export interface UserContentReference {
  kind: 'recipe' | 'ingredient' | 'equipment' | 'processing' | 'unit' | 'allergen' | 'menu';
  id: string;
  title: string;
  detail: string;
  path: string;
}

export type StepTestKind =
  | 'consistency'
  | 'temperature'
  | 'toothpick'
  | 'visual'
  | 'volume'
  | 'peaks'
  | 'custom';

export interface StepTest {
  id: string;
  kind: StepTestKind;
  label: string;
  description?: string;
  targetValue?: number;
  unit?: string;
}

export interface PreparationSubtask {
  id: string;
  title: string;
  description?: string;
  durationMinutes?: number;
  activity?: TaskActivity;
  processings?: string[];
  ingredientIds?: string[];
  equipmentIds?: string[];
  tests?: StepTest[];
}

export interface ProductionRate {
  itemCount: number;
  minutesPerItem: number;
  setupMinutes?: number;
}

export interface PreparationTask {
  id: string;
  title: string;
  description?: string;
  durationMinutes?: number;
  activity?: TaskActivity;
  productionRate?: ProductionRate;
  ingredientIds?: string[];
  equipmentIds?: string[];
  beforeStepId?: string;
  dependsOnPreparationIds?: string[];
  subtasks?: PreparationSubtask[];
  tests?: StepTest[];
}

export interface StepIngredient {
  id: string;
  form?: string;
}

export interface BackgroundTimerDefinition {
  label: string;
  minutes: number;
  alertText?: string;
}

export interface StepVariant {
  instruction: string;
  durationMinutes?: number;
  activity?: TaskActivity;
  equipmentState?: string;
  equipmentIds?: string[];
  tests?: StepTest[];
}

export interface CookingStep {
  id: string;
  phaseId: string;
  title: string;
  instruction: string;
  durationMinutes?: number;
  activity?: TaskActivity;
  productionRate?: ProductionRate;
  concurrent?: boolean;
  dependsOnStepIds?: string[];
  dependsOnPreparationIds?: string[];
  backgroundTimer?: BackgroundTimerDefinition;
  equipmentIds?: string[];
  equipmentState?: string;
  ingredients?: StepIngredient[];
  variants?: Record<string, StepVariant>;
  alertText?: string;
  nextHint?: string;
  tests?: StepTest[];
}

export interface FlowVariantStep extends CookingStep {
  replacesStepIds?: string[];
}

export interface FlowVariant {
  name?: string;
  description?: string;
  replacesEquipmentIds?: string[];
  removeStepIds?: string[];
  steps?: FlowVariantStep[];
  phases?: Phase[];
  totalMinutes?: number;
}

export interface Phase {
  id: string;
  name: string;
  startMinute: number;
  durationMinutes: number;
  concurrent?: boolean;
}

export interface CompilerOptionStep extends CookingStep {
  afterStepId?: string;
}

export interface CompilerOption {
  id: string;
  name: string;
  description?: string;
  tip?: string;
  ingredients?: Ingredient[];
  equipment?: RecipeEquipment[];
  preparation?: PreparationTask[];
  phases?: Phase[];
  steps?: CompilerOptionStep[];
  omitIngredientIds?: string[];
  omitStepIds?: string[];
}

export interface CompilerSlot {
  id: string;
  name: string;
  description?: string;
  selection: 'single' | 'multi';
  required?: boolean;
  minSelections?: number;
  maxSelections?: number;
  defaultOptionIds?: string[];
  options: CompilerOption[];
}

export interface CompilerPreset {
  id: string;
  name: string;
  description?: string;
  selection: Record<string, string[]>;
}

export interface CompilerGuidance {
  id: string;
  title: string;
  text: string;
  slotId?: string;
}

export interface CompilerConfig {
  slots: CompilerSlot[];
  presets?: CompilerPreset[];
  guidance?: CompilerGuidance[];
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  images: string[];
  videos?: string[];
  servings: number;
  seasons: SeasonTag[];
  tags: string[];
  relatedRecipeIds?: string[];
  totalMinutes: number;
  leadTimeMinutes: number;
  bufferMinutes: number;
  ingredients: Ingredient[];
  equipment: RecipeEquipment[];
  phases: Phase[];
  preparation: PreparationTask[];
  steps: CookingStep[];
  flowVariants?: Record<string, FlowVariant>;
  compiler?: CompilerConfig;
}

export interface RecipeIndex {
  recipes: string[];
}

export interface ResolvedStep extends CookingStep {
  variantEquipmentId?: string;
  flowVariantEquipmentId?: string;
}

export interface IngredientCheck {
  checked: boolean;
  alternative?: string;
}

export interface RunningTimer {
  id: string;
  label: string;
  endsAt: number;
  alertText?: string;
  notified?: boolean;
}

export interface CookingProgress {
  stepIndex: number;
  stepTimerEndsAt?: number;
  stepTimerAlerted?: boolean;
  backgroundTimers: RunningTimer[];
  finished: boolean;
  checkedTestIds?: string[];
  historyEntryId?: string;
}

export interface RecipeState {
  portions?: number;
  ingredients?: Record<string, IngredientCheck>;
  equipment?: string[];
  equipmentVariations?: Record<string, Record<string, string>>;
  preparationDone?: Record<string, boolean>;
  cooking?: CookingProgress;
  compilerSelection?: Record<string, string[]>;
  includedSubRecipes?: string[];
  assistantCount?: number;
  assistantAssignments?: Record<string, string>;
}

export type AssistantTaskKind = 'preparation' | 'step';
export type AssistantRoleKind = 'chef' | 'assistant';
export type AssistantTaskActivity = TaskActivity | 'blocked';
export type LaneWaitActivity = 'waiting' | 'blocked';

export interface TaskSubstep {
  id: string;
  title: string;
  instruction: string;
  durationMinutes?: number;
  activity?: TaskActivity;
  processings?: string[];
  ingredientIds: string[];
  equipmentIds: string[];
  tests?: StepTest[];
}

export interface AssistantTask {
  id: string;
  kind: AssistantTaskKind;
  sourceId: string;
  roleId: string;
  title: string;
  instruction: string;
  phaseId?: string;
  parentTaskId?: string;
  substeps?: TaskSubstep[];
  durationMinutes?: number;
  activity?: TaskActivity;
  productionRate?: ProductionRate;
  startOffsetMinutes: number;
  earliestStartMinutes?: number;
  ingredientIds: string[];
  ingredientForms?: Record<string, string>;
  processingIds?: string[];
  equipmentIds: string[];
  equipmentState?: string;
  beforeStepId?: string;
  dependsOnPreparationIds?: string[];
  dependsOnStepIds?: string[];
  backgroundTimer?: BackgroundTimerDefinition;
  alertText?: string;
  nextHint?: string;
  concurrent?: boolean;
  tests?: StepTest[];
}

export interface AssistantLaneWait {
  id: string;
  roleId: string;
  startMinutes: number;
  endMinutes: number;
  reason: 'handoff' | 'process';
  activity: LaneWaitActivity;
  taskId?: string;
  handoffId?: string;
  label: string;
}

export interface AssistantRole {
  id: string;
  name: string;
  kind: AssistantRoleKind;
  taskIds: string[];
}

export interface AssistantHandoff {
  id: string;
  fromRoleId: string;
  toRoleId: string;
  fromTaskId: string;
  toTaskId: string;
  label: string;
  deadlineOffsetMinutes: number;
  ingredientIds: string[];
}

export interface AssistantScenario {
  recipeId: string;
  portions: number;
  equipmentIds: string[];
  compilerSelection: Record<string, string[]>;
  includedSubRecipes: string[];
  ingredientChecks: Record<string, IngredientCheck>;
  assistantCount: number;
}

export interface AssistantPlan extends AssistantScenario {
  version: number;
  roles: AssistantRole[];
  tasks: AssistantTask[];
  handoffs: AssistantHandoff[];
}

export interface AssistantSession {
  key: string;
  scenarioHash: string;
  roleId: string;
  startedAt?: number;
  completedTaskIds: string[];
  deliveredHandoffIds: string[];
  stepTimer?: {
    taskId: string;
    endsAt: number;
    alerted: boolean;
  };
  backgroundTimers: RunningTimer[];
}

export interface MenuGuest {
  id: string;
  name: string;
  dietFlags?: DietFlagKey[];
  allergenIds?: string[];
}

export interface MenuCustomization {
  id: string;
  guestId?: string;
  person?: string;
  compilerSelection?: Record<string, string[]>;
  omitIngredientIds?: string[];
  extras?: string;
  note?: string;
}

export interface MenuEntry {
  id: string;
  recipeId: string;
  portions: number;
  compilerSelection?: Record<string, string[]>;
  includedSubRecipes?: string[];
  customizations?: MenuCustomization[];
  photos?: MenuPhotoRef[];
  photoCount?: number;
}

export interface MenuPhotoRef {
  id: string;
  note?: string;
}

export interface MenuPhotoRecord {
  id: string;
  menuId: string;
  blob: Blob;
  mimeType: string;
  createdAt: number;
}

export interface MenuCourse {
  id: string;
  title: string;
  custom?: boolean;
  entries: MenuEntry[];
}

export interface Menu {
  id: string;
  name: string;
  serveAt?: string;
  guests?: MenuGuest[];
  courses: MenuCourse[];
  assistantCount: number;
  taskAssignments: Record<string, string>;
  taskComments?: Record<string, string>;
  roleComments?: Record<string, string>;
  roleNames?: Record<string, string>;
}

export type MenuLaneWaitReason = 'handoff' | 'process' | 'holding';

export interface MenuTask {
  key: string;
  entryId: string;
  recipeId: string;
  courseId: string;
  kind: AssistantTaskKind;
  sourceId: string;
  roleId: string;
  title: string;
  instruction: string;
  phaseId?: string;
  parentTaskKey?: string;
  substeps?: TaskSubstep[];
  durationMinutes?: number;
  activity?: TaskActivity;
  productionRate?: ProductionRate;
  startOffsetMinutes: number;
  ingredientIds: string[];
  ingredientForms?: Record<string, string>;
  processingIds?: string[];
  equipmentIds: string[];
  equipmentState?: string;
  beforeStepId?: string;
  dependsOnPreparationIds?: string[];
  dependsOnStepIds?: string[];
  backgroundTimer?: BackgroundTimerDefinition;
  alertText?: string;
  nextHint?: string;
  concurrent?: boolean;
  comment?: string;
  tests?: StepTest[];
}

export interface MenuHandoff {
  id: string;
  fromRoleId: string;
  toRoleId: string;
  fromTaskKey: string;
  toTaskKey: string;
  entryId: string;
  label: string;
  deadlineOffsetMinutes: number;
  ingredientIds: string[];
}

export interface MenuLaneWait {
  id: string;
  roleId: string;
  startMinutes: number;
  endMinutes: number;
  reason: MenuLaneWaitReason;
  activity: LaneWaitActivity;
  taskKey?: string;
  handoffId?: string;
  label: string;
}

export interface MenuRole {
  id: string;
  name: string;
  kind: AssistantRoleKind;
  taskKeys: string[];
}

export interface MenuPlanEntry {
  id: string;
  recipeId: string;
  courseId: string;
  courseTitle: string;
  portions: number;
  compilerSelection: Record<string, string[]>;
  includedSubRecipes: string[];
  customizations: MenuCustomization[];
  photoCount: number;
  recipe: Recipe;
  ready: boolean;
  sourceRecipe?: Recipe;
  guestRecipes?: Record<string, Recipe>;
  guestWarnings?: Record<string, string[]>;
}

export interface MenuPlan {
  version: number;
  menuId: string;
  menuName: string;
  serveAt?: string;
  guests: MenuGuest[];
  assistantCount: number;
  entries: MenuPlanEntry[];
  roles: MenuRole[];
  tasks: MenuTask[];
  handoffs: MenuHandoff[];
  startBeforeServeMinutes: number;
  roleComments: Record<string, string>;
}

export interface MenuScenarioEntry {
  id: string;
  recipeId: string;
  portions: number;
  compilerSelection: Record<string, string[]>;
  includedSubRecipes: string[];
  customizations?: MenuCustomization[];
  photoCount?: number;
}

export interface MenuScenarioCourse {
  id: string;
  title: string;
  entries: MenuScenarioEntry[];
}

export interface MenuScenario {
  menuId?: string;
  menuName: string;
  serveAt?: string;
  guests?: MenuGuest[];
  assistantCount: number;
  courses: MenuScenarioCourse[];
  taskComments?: Record<string, string>;
  roleComments?: Record<string, string>;
}

export interface MenuRoleSession {
  key: string;
  scenarioHash: string;
  roleId: string;
  startedAt?: number;
  completedTaskKeys: string[];
  deliveredHandoffIds: string[];
  servedEntryIds?: string[];
  historyEntryId?: string;
  stepTimer?: {
    taskKey: string;
    endsAt: number;
    alerted: boolean;
  };
  backgroundTimers: RunningTimer[];
}

export type CookingHistoryKind = 'recipe' | 'menu';

export interface CookingHistoryItem {
  id: string;
  recipeId: string;
  title: string;
  courseTitle?: string;
  rating: number;
}

export interface CookingHistoryEntry {
  id: string;
  kind: CookingHistoryKind;
  title: string;
  completedAt: number;
  recipeId?: string;
  menuId?: string;
  items: CookingHistoryItem[];
}
