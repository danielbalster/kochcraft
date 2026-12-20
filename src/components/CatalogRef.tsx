import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { assetUrl, normalizeText } from '../lib/recipes';
import { useEditorDatabase } from '../lib/useEditorDatabase';
import type { Ingredient } from '../lib/types';

type IngredientRefInput = Pick<Ingredient, 'catalogId' | 'name'> | string | undefined;

interface CatalogRefLookup {
  ingredientImage: (ref: IngredientRefInput) => string | undefined;
  equipmentImage: (ref: string | undefined) => string | undefined;
}

const emptyLookup: CatalogRefLookup = {
  ingredientImage: () => undefined,
  equipmentImage: () => undefined,
};

const CatalogRefContext = createContext<CatalogRefLookup>(emptyLookup);

export function CatalogRefProvider({ children }: { children: ReactNode }) {
  const { database } = useEditorDatabase();
  const value = useMemo<CatalogRefLookup>(() => {
    if (!database) return emptyLookup;
    const ingredientsById = new Map(database.ingredients.map((item) => [item.id, item]));
    const ingredientsByName = new Map<string, (typeof database.ingredients)[number]>();
    for (const item of database.ingredients) {
      const key = normalizeText(item.name.trim());
      if (key && !ingredientsByName.has(key)) ingredientsByName.set(key, item);
    }
    const equipmentById = new Map(database.equipment.map((item) => [item.id, item]));
    const equipmentByName = new Map<string, (typeof database.equipment)[number]>();
    for (const item of database.equipment) {
      const key = normalizeText(item.name.trim());
      if (key && !equipmentByName.has(key)) equipmentByName.set(key, item);
    }
    const ingredientImage = (ref: IngredientRefInput) => {
      if (!ref) return undefined;
      if (typeof ref === 'string') {
        return (
          ingredientsById.get(ref)?.image ??
          ingredientsByName.get(normalizeText(ref.trim()))?.image
        );
      }
      if (ref.catalogId) {
        const entry = ingredientsById.get(ref.catalogId);
        if (entry?.image) return entry.image;
      }
      const name = ref.name.trim();
      if (!name) return undefined;
      return ingredientsByName.get(normalizeText(name))?.image;
    };
    const equipmentImage = (ref: string | undefined) => {
      if (!ref) return undefined;
      return equipmentById.get(ref)?.image ?? equipmentByName.get(normalizeText(ref.trim()))?.image;
    };
    return { ingredientImage, equipmentImage };
  }, [database]);

  return <CatalogRefContext.Provider value={value}>{children}</CatalogRefContext.Provider>;
}

export function useCatalogRefs(): CatalogRefLookup {
  return useContext(CatalogRefContext);
}

export function RefIcon({ image }: { image?: string }) {
  if (!image) return null;
  return <img className="ref-icon" src={assetUrl(image)} alt="" loading="lazy" aria-hidden="true" />;
}

export function IngredientRef({
  ingredient,
  className,
}: {
  ingredient: Pick<Ingredient, 'catalogId' | 'name'>;
  className?: string;
}) {
  const refs = useCatalogRefs();
  const image = refs.ingredientImage(ingredient);
  return (
    <span className={`ref-inline${className ? ` ${className}` : ''}`}>
      <RefIcon image={image} />
      {ingredient.name}
    </span>
  );
}

export function EquipmentRef({
  id,
  name,
  className,
}: {
  id: string;
  name: string;
  className?: string;
}) {
  const refs = useCatalogRefs();
  const image = refs.equipmentImage(id);
  return (
    <span className={`ref-inline${className ? ` ${className}` : ''}`}>
      <RefIcon image={image} />
      {name}
    </span>
  );
}

export function IngredientTag({
  ingredient,
  className = 'tag',
}: {
  ingredient: Pick<Ingredient, 'catalogId' | 'name'>;
  className?: string;
}) {
  const refs = useCatalogRefs();
  const image = refs.ingredientImage(ingredient);
  return (
    <span className={`${className}${image ? ' tag-ref' : ''}`}>
      <RefIcon image={image} />
      {ingredient.name}
    </span>
  );
}

export function EquipmentTag({
  id,
  name,
  className = 'tag',
}: {
  id: string;
  name: string;
  className?: string;
}) {
  const refs = useCatalogRefs();
  const image = refs.equipmentImage(id);
  return (
    <span className={`${className}${image ? ' tag-ref' : ''}`}>
      <RefIcon image={image} />
      {name}
    </span>
  );
}
