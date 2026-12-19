import { useCallback, useMemo } from 'react';
import {
  compileRecipe,
  hasCompiler,
  isCompilerSelectionReady,
  missingRequiredSlots,
  resolveCompilerSelection,
  type CompilerSelection,
} from './foodCompiler';
import { filterCompilerSelectionByDiet } from './dietary';
import { resolveSubRecipes, subRecipeIngredients, type SubRecipeReference } from './subRecipes';
import { useDietaryFilters } from './useDietaryFilters';
import { useRecipes } from './useRecipes';
import { useRecipeState } from './useRecipeState';
import type { CompilerSlot, Recipe, RecipeState } from './types';

type RecipeStateUpdater = Partial<RecipeState> | ((current: RecipeState) => RecipeState);

export function useFlowRecipe(recipeId: string | undefined) {
  const { recipes, loading: recipesLoading } = useRecipes();
  const { activeFlags } = useDietaryFilters();
  const { state, loaded: stateLoaded, update } = useRecipeState(recipeId);
  const recipesById = useMemo(
    () => new Map((recipes ?? []).map((recipe) => [recipe.id, recipe])),
    [recipes],
  );
  const source = useMemo(
    () => (recipes ? recipes.find((item) => item.id === recipeId) : undefined),
    [recipes, recipeId],
  );
  const isCompiler = source ? hasCompiler(source) : false;
  const selection = useMemo<CompilerSelection>(() => {
    if (!source || !isCompiler) return {};
    const resolved = resolveCompilerSelection(source, state.compilerSelection);
    return filterCompilerSelectionByDiet(source, resolved, activeFlags);
  }, [source, isCompiler, state.compilerSelection, activeFlags]);
  const missingSlots = useMemo<CompilerSlot[]>(
    () => (source && isCompiler ? missingRequiredSlots(source, selection) : []),
    [source, isCompiler, selection],
  );
  const ready = !isCompiler || (source ? isCompilerSelectionReady(source, selection) : false);
  const compiledRecipe = useMemo<Recipe | undefined>(() => {
    if (!source) return undefined;
    if (!isCompiler || !ready) return source;
    return compileRecipe(source, selection);
  }, [source, isCompiler, ready, selection]);
  const includedSubRecipes = useMemo(() => state.includedSubRecipes ?? [], [state.includedSubRecipes]);
  const recipe = useMemo<Recipe | undefined>(() => {
    if (!compiledRecipe) return undefined;
    if (!ready) return compiledRecipe;
    return resolveSubRecipes(compiledRecipe, includedSubRecipes, recipesById);
  }, [compiledRecipe, includedSubRecipes, recipesById, ready]);
  const subRecipeRefs = useMemo<SubRecipeReference[]>(() => {
    if (!compiledRecipe || !ready) return [];
    return subRecipeIngredients(compiledRecipe).map((ingredient) => ({
      ingredient,
      target: ingredient.subRecipeId ? recipesById.get(ingredient.subRecipeId) : undefined,
      included: includedSubRecipes.includes(ingredient.id),
    }));
  }, [compiledRecipe, ready, includedSubRecipes, recipesById]);

  const updateSelection = useCallback(
    (next: CompilerSelection) => {
      update((current) => ({
        portions: current.portions,
        compilerSelection: next,
        includedSubRecipes: current.includedSubRecipes,
      }));
    },
    [update],
  );

  const toggleSubRecipe = useCallback(
    (ingredientId: string) => {
      update((current) => {
        const currentList = current.includedSubRecipes ?? [];
        const nextList = currentList.includes(ingredientId)
          ? currentList.filter((id) => id !== ingredientId)
          : [...currentList, ingredientId];
        return {
          portions: current.portions,
          compilerSelection: current.compilerSelection,
          includedSubRecipes: nextList,
        };
      });
    },
    [update],
  );

  return {
    recipe,
    source,
    state,
    loaded: stateLoaded && !recipesLoading,
    loading: recipesLoading,
    update,
    selection,
    ready,
    missingSlots,
    isCompiler,
    updateSelection,
    subRecipeRefs,
    includedSubRecipes,
    toggleSubRecipe,
  };
}

export type FlowRecipe = ReturnType<typeof useFlowRecipe>;
export type FlowStateUpdate = RecipeStateUpdater;
