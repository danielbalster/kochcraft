import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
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

interface TooltipPosition {
  left: number;
  top: number;
  placement: 'top' | 'bottom';
}

const TOOLTIP_WIDTH = 210;
const TOOLTIP_OFFSET = 8;
const TOOLTIP_EDGE = 10;
const TOOLTIP_TOP_THRESHOLD = 190;

export function RefIcon({ image, label }: { image?: string; label?: string }) {
  const iconRef = useRef<HTMLSpanElement>(null);
  const [position, setPosition] = useState<TooltipPosition | null>(null);

  useEffect(() => {
    if (!position) return;
    const hide = () => setPosition(null);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [position]);

  if (!image) return null;

  const show = () => {
    const rect = iconRef.current?.getBoundingClientRect();
    if (!rect) return;
    const half = TOOLTIP_WIDTH / 2;
    const minLeft = half + TOOLTIP_EDGE;
    const maxLeft = Math.max(minLeft, window.innerWidth - half - TOOLTIP_EDGE);
    const left = Math.min(Math.max(rect.left + rect.width / 2, minLeft), maxLeft);
    const placement = rect.top < TOOLTIP_TOP_THRESHOLD ? 'bottom' : 'top';
    const top = placement === 'bottom' ? rect.bottom + TOOLTIP_OFFSET : rect.top - TOOLTIP_OFFSET;
    setPosition({ left, top, placement });
  };

  const hide = () => setPosition(null);

  return (
    <>
      <span
        ref={iconRef}
        className="ref-icon-wrap"
        onMouseEnter={show}
        onMouseLeave={hide}
      >
        <img className="ref-icon" src={assetUrl(image)} alt="" loading="lazy" aria-hidden="true" />
      </span>
      {position
        ? createPortal(
            <span
              className={`ref-tooltip-popover ref-tooltip-${position.placement}`}
              style={{ left: `${position.left}px`, top: `${position.top}px` }}
              aria-hidden="true"
            >
              <img src={assetUrl(image)} alt="" />
              {label ? <span className="ref-tooltip-label">{label}</span> : null}
            </span>,
            document.body,
          )
        : null}
    </>
  );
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
      <RefIcon image={image} label={ingredient.name} />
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
      <RefIcon image={image} label={name} />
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
      <RefIcon image={image} label={ingredient.name} />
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
      <RefIcon image={image} label={name} />
      {name}
    </span>
  );
}
