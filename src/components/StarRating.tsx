import { clampHistoryRating } from '../lib/cookingHistory';
import { StarIcon } from './Icons';

interface StarRatingProps {
  value: number;
  onChange?: (value: number) => void;
  label: string;
  size?: number;
}

export function StarRating({ value, onChange, label, size = 26 }: StarRatingProps) {
  const current = clampHistoryRating(value);
  const interactive = Boolean(onChange);

  if (!interactive) {
    return (
      <div className="star-rating" role="img" aria-label={`${label}: ${current} von 5 Sternen`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <span
            key={star}
            className={`star-rating-star${star <= current ? ' active' : ''}`}
            aria-hidden="true"
          >
            <StarIcon width={size} height={size} filled={star <= current} />
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="star-rating" role="group" aria-label={label}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`star-rating-button${star <= current ? ' active' : ''}`}
          aria-label={
            star === current ? `Bewertung ${star} von 5 Sternen entfernen` : `${star} von 5 Sternen`
          }
          aria-pressed={star === current}
          title={star === current ? 'Bewertung entfernen' : `${star} von 5 Sternen`}
          onClick={() => onChange?.(star === current ? 0 : star)}
        >
          <StarIcon width={size} height={size} filled={star <= current} />
        </button>
      ))}
    </div>
  );
}
