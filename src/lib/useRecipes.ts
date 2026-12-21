import { useEffect, useState } from 'react';
import {
  USER_CONTENT_CHANGED_EVENT,
  loadEffectiveEquipment,
  loadEffectiveEquipmentCatalog,
  loadEffectiveRecipes,
} from './userContent';
import type { EquipmentCatalog, EquipmentItem, Recipe } from './types';

function useUserContentRevision(): number {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const handleChange = () => setRevision((value) => value + 1);
    window.addEventListener(USER_CONTENT_CHANGED_EVENT, handleChange);
    return () => window.removeEventListener(USER_CONTENT_CHANGED_EVENT, handleChange);
  }, []);
  return revision;
}

export function useRecipes() {
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [failed, setFailed] = useState(false);
  const revision = useUserContentRevision();

  useEffect(() => {
    let active = true;
    loadEffectiveRecipes()
      .then((loaded) => {
        if (!active) return;
        setRecipes(loaded);
        setFailed(false);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [revision]);

  return { recipes, loading: recipes === null && !failed, failed };
}

export function useEquipment() {
  const [equipment, setEquipment] = useState<EquipmentItem[] | null>(null);
  const revision = useUserContentRevision();

  useEffect(() => {
    let active = true;
    loadEffectiveEquipment()
      .then((loaded) => {
        if (active) setEquipment(loaded);
      })
      .catch(() => {
        if (active) setEquipment([]);
      });
    return () => {
      active = false;
    };
  }, [revision]);

  return equipment;
}

export function useEquipmentCatalog() {
  const [catalog, setCatalog] = useState<EquipmentCatalog | null>(null);
  const revision = useUserContentRevision();

  useEffect(() => {
    let active = true;
    loadEffectiveEquipmentCatalog()
      .then((loaded) => {
        if (active) setCatalog(loaded);
      })
      .catch(() => {
        if (active) setCatalog({ equipment: [] });
      });
    return () => {
      active = false;
    };
  }, [revision]);

  return catalog;
}
