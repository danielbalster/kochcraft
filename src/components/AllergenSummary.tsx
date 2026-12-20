import { recipeAllergenIds } from '../lib/allergens';
import { useAllergenSettings } from '../lib/useAllergenSettings';
import { useEditorDatabase } from '../lib/useEditorDatabase';
import type { AllergenItem, Recipe } from '../lib/types';

function visibleAllergens(
  ids: string[] | undefined,
  allergens: AllergenItem[],
  excludedIds: string[],
): AllergenItem[] {
  if (!ids || ids.length === 0) return [];
  const present = new Set(ids);
  const excluded = new Set(excludedIds);
  return allergens.filter((item) => present.has(item.id) && !excluded.has(item.id));
}

function allergenHint(allergen: AllergenItem): string {
  return [allergen.description, allergen.note].filter(Boolean).join(' ');
}

export function AllergenTags({
  allergenIds,
  className,
}: {
  allergenIds?: string[];
  className?: string;
}) {
  const { enabled, excludedIds } = useAllergenSettings();
  const { database } = useEditorDatabase();
  if (!enabled || !database) return null;
  const entries = visibleAllergens(allergenIds, database.allergens, excludedIds);
  if (entries.length === 0) return null;
  return (
    <span className={`allergen-tags${className ? ` ${className}` : ''}`}>
      {entries.map((entry) => (
        <span key={entry.id} className="allergen-tag" title={allergenHint(entry)}>
          {entry.name}
        </span>
      ))}
    </span>
  );
}

export function RecipeAllergens({ recipe }: { recipe: Pick<Recipe, 'ingredients'> }) {
  const { enabled, excludedIds } = useAllergenSettings();
  const { database } = useEditorDatabase();
  if (!enabled || !database) return null;
  const ids = recipeAllergenIds(recipe);
  const entries = visibleAllergens(ids, database.allergens, excludedIds);
  if (entries.length === 0) return null;
  return (
    <section className="allergen-summary" aria-label="Allergene im Rezept">
      <span className="allergen-summary-label">Allergene</span>
      <ul className="allergen-summary-list">
        {entries.map((entry) => (
          <li key={entry.id} title={allergenHint(entry)}>
            {entry.name}
          </li>
        ))}
      </ul>
      <p className="allergen-summary-note">
        Laut Zutatenliste; Angaben ohne Gewähr.
      </p>
    </section>
  );
}
