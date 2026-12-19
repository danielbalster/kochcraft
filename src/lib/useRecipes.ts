import { useEffect, useState } from 'react';
import { loadEquipment, loadRecipes } from './recipes';
import type { EquipmentItem, Recipe } from './types';

export function useRecipes() {
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    loadRecipes()
      .then((loaded) => {
        if (active) setRecipes(loaded);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return { recipes, loading: recipes === null && !failed, failed };
}

export function useEquipment() {
  const [equipment, setEquipment] = useState<EquipmentItem[] | null>(null);

  useEffect(() => {
    let active = true;
    loadEquipment()
      .then((loaded) => {
        if (active) setEquipment(loaded);
      })
      .catch(() => {
        if (active) setEquipment([]);
      });
    return () => {
      active = false;
    };
  }, []);

  return equipment;
}
