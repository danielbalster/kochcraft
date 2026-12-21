import { Link } from 'react-router-dom';
import { DietBadges } from './DietBadges';
import { FavoriteButton } from './FavoriteButton';
import { StarRating } from './StarRating';
import { recipeDietFlags } from '../lib/dietary';
import { useRecipeRatings } from '../lib/cookingHistory';
import { hasCompiler } from '../lib/foodCompiler';
import { assetUrl, formatMinutes } from '../lib/recipes';
import { useUserContentStatus, userContentStatusLabel } from '../lib/useUserContent';
import type { Recipe } from '../lib/types';
import { ClockIcon, UsersIcon } from './Icons';

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const userStatus = useUserContentStatus('recipes', recipe.id);
  const marker = userContentStatusLabel(userStatus);
  const rating = useRecipeRatings().get(recipe.id) ?? 0;
  return (
    <div className="recipe-card">
      <Link to={`/rezept/${recipe.id}`} className="recipe-card-link">
        <div className="recipe-card-media">
          <img src={assetUrl(recipe.images[0])} alt={recipe.title} loading="lazy" />
          {rating > 0 ? (
            <span className="recipe-rating-badge">
              <StarRating value={rating} label="Bewertung" size={14} />
            </span>
          ) : null}
        </div>
        <div className="recipe-card-body">
          <div className="tag-row">
            {marker ? (
              <span className={`user-content-marker user-content-marker-${userStatus}`}>{marker}</span>
            ) : null}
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
      <FavoriteButton recipeId={recipe.id} className="favorite-button-card" />
    </div>
  );
}
