import { Link } from 'react-router-dom';
import { DietBadges } from './DietBadges';
import { recipeDietFlags } from '../lib/dietary';
import { hasCompiler } from '../lib/foodCompiler';
import { assetUrl, formatMinutes } from '../lib/recipes';
import type { Recipe } from '../lib/types';
import { ClockIcon, UsersIcon } from './Icons';

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    <Link to={`/rezept/${recipe.id}`} className="recipe-card">
      <div className="recipe-card-media">
        <img src={assetUrl(recipe.images[0])} alt={recipe.title} loading="lazy" />
      </div>
      <div className="recipe-card-body">
        <div className="tag-row">
          {recipe.tags.slice(0, 2).map((tag) => (
            <span className="tag" key={tag}>
              {tag}
            </span>
          ))}
          {hasCompiler(recipe) ? <span className="tag tag-compiler">Food Compiler</span> : null}
        </div>
        <h3>{recipe.title}</h3>
        <DietBadges flags={recipeDietFlags(recipe)} className="diet-badges-card" />
        <p>{recipe.description}</p>
        <div className="recipe-card-meta">
          <span>
            <ClockIcon width={17} height={17} />
            {formatMinutes(recipe.totalMinutes)}
          </span>
          <span>
            <UsersIcon width={17} height={17} />
            {recipe.servings} Portionen
          </span>
        </div>
      </div>
    </Link>
  );
}
