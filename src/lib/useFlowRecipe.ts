import { useCallback, useMemo } from 'react';
import {
  compileRecipe,
  hasCompiler,
  isCompilerSelectionReady,
  missingRequiredSlots,
  resolveCompilerSelection,
  type CompilerSelection,
} from './foodCompiler';
import { useRecipes } from './useRecipes';
import { useRecipeState } from './useRecipeState';
import type { CompilerSlot, Recipe, RecipeState } from './types';

type RecipeStateUpdater = Partial<RecipeState> | ((current: RecipeState) => RecipeState);

export function useFlowRecipe(recipeId: string | undefined) {
  const { recipes, loading: recipesLoading } = useRecipes();
  const { state, loaded: stateLoaded, update } = useRecipeState(recipeId);
  const source = useMemo(
    () => (recipes ? recipes.find((item) => item.id === recipeId) : undefined),
    [recipes, recipeId],
  );
  const isCompiler = source ? hasCompiler(source) : false;
  const selection = useMemo<CompilerSelection>(
    () => (source && isCompiler ? resolveCompilerSelection(source, state.compilerSelection) : {}),
    [source, isCompiler, state.compilerSelection],
  );
  const missingSlots = useMemo<CompilerSlot[]>(
    () => (source && isCompiler ? missingRequiredSlots(source, selection) : []),
    [source, isCompiler, selection],
  );
  const ready = !isCompiler || (source ? isCompilerSelectionReady(source, selection) : false);
  const recipe = useMemo<Recipe | undefined>(() => {
    if (!source) return undefined;
    if (!isCompiler || !ready) return source;
    return compileRecipe(source, selection);
  }, [source, isCompiler, ready, selection]);

  const updateSelection = useCallback(
    (next: CompilerSelection) => {
      update((current) => ({
        portions: current.portions,
        compilerSelection: next,
      }));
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
  };
}

export type FlowRecipe = ReturnType<typeof useFlowRecipe>;
export type FlowStateUpdate = RecipeStateUpdater;
