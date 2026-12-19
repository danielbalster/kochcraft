import { useEffect, useState } from 'react';
import { loadEquipment, loadEquipmentCatalog, loadRecipes } from './recipes';
import type { EquipmentCatalog, EquipmentItem, Recipe } from './types';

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

export function useEquipmentCatalog() {
  const [catalog, setCatalog] = useState<EquipmentCatalog | null>(null);

  useEffect(() => {
    let active = true;
    loadEquipmentCatalog()
      .then((loaded) => {
        if (active) setCatalog(loaded);
      })
      .catch(() => {
        if (active) setCatalog({ equipment: [] });
      });
    return () => {
      active = false;
    };
  }, []);

  return catalog;
}
