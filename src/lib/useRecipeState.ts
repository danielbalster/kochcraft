import { useCallback, useEffect, useRef, useState } from 'react';
import { getRecipeState, putRecipeState } from './db';
import type { RecipeState } from './types';

type RecipeStateUpdater = Partial<RecipeState> | ((current: RecipeState) => RecipeState);

export function useRecipeState(recipeId: string | undefined) {
  const [state, setState] = useState<RecipeState>({});
  const [loaded, setLoaded] = useState(false);
  const stateRef = useRef<RecipeState>({});

  useEffect(() => {
    let active = true;
    stateRef.current = {};
    setState({});
    if (!recipeId) {
      setLoaded(true);
      return;
    }
    setLoaded(false);
    getRecipeState(recipeId).then((stored) => {
      if (!active) return;
      stateRef.current = stored;
      setState(stored);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [recipeId]);

  const update = useCallback(
    (patch: RecipeStateUpdater) => {
      const current = stateRef.current;
      const next = typeof patch === 'function' ? patch(current) : { ...current, ...patch };
      stateRef.current = next;
      setState(next);
      if (recipeId) {
        void putRecipeState(recipeId, next);
      }
    },
    [recipeId],
  );

  return { state, loaded, update };
}
