import { useFavorites } from '../lib/favorites';
import { HeartIcon } from './Icons';

export function FavoriteButton({ recipeId, className = '' }: { recipeId: string; className?: string }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const active = isFavorite(recipeId);
  const label = active ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen';
  return (
    <button
      type="button"
      className={`favorite-button${active ? ' active' : ''}${className ? ` ${className}` : ''}`}
      aria-pressed={active}
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleFavorite(recipeId);
      }}
    >
      <HeartIcon filled={active} width={20} height={20} />
    </button>
  );
}
