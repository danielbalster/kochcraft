import { Link } from 'react-router-dom';
import { IngredientRef } from './CatalogRef';
import { ingredientAmountLabel } from '../lib/recipes';
import type { SubRecipeReference } from '../lib/subRecipes';

export function SubRecipePanel({
  references,
  servings,
  portions,
  onToggle,
}: {
  references: SubRecipeReference[];
  servings: number;
  portions: number;
  onToggle: (ingredientId: string) => void;
}) {
  if (references.length === 0) return null;
  return (
    <section className="card subrecipe-panel" aria-labelledby="subrecipe-heading">
      <div className="section-head">
        <h2 id="subrecipe-heading">Basisrezepte</h2>
        <span className="section-count">{references.length}</span>
      </div>
      <p className="section-note">
        Diese Bausteine stecken im Rezept. Standardmäßig gelten sie als fertig vorbereitet – ticke „Selbst zubereiten“,
        um sie mit Zutaten, Geräten und Schritten mitzukochen.
      </p>
      <ul className="subrecipe-list">
        {references.map(({ ingredient, target, included }) => (
          <li key={ingredient.id} className={`subrecipe-item${included ? ' subrecipe-item-included' : ''}`}>
            <div className="subrecipe-copy">
              <div className="subrecipe-title-row">
                <IngredientRef ingredient={ingredient} className="subrecipe-name" />
                {target ? (
                  <Link to={`/rezept/${target.id}`} className="subrecipe-link">
                    Basisrezept öffnen
                  </Link>
                ) : (
                  <span className="pill pill-optional">Basisrezept fehlt</span>
                )}
              </div>
              <span className="subrecipe-meta">
                {ingredientAmountLabel(ingredient, servings, portions)} ·{' '}
                {included ? 'wird selbst zubereitet' : 'fertig vorbereitet oder vorhanden'}
              </span>
            </div>
            <label className="checkbox-inline subrecipe-toggle">
              <input
                type="checkbox"
                checked={included}
                onChange={() => onToggle(ingredient.id)}
              />
              <span>Selbst zubereiten</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
