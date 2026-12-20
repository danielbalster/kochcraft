import { ingredientDietBadges, ingredientHasAnyDietData } from '../lib/dietary';
import { useDietaryFilters } from '../lib/useDietaryFilters';
import type { DietFlags } from '../lib/types';

export function DietBadges({
  flags,
  showUnknown = false,
  className,
}: {
  flags: DietFlags;
  showUnknown?: boolean;
  className?: string;
}) {
  const { enabled } = useDietaryFilters();
  if (!enabled) return null;
  const badges = ingredientDietBadges(flags);
  const unknown = showUnknown && !ingredientHasAnyDietData(flags);
  if (badges.length === 0 && !unknown) return null;
  return (
    <span className={`diet-badges${className ? ` ${className}` : ''}`}>
      {badges.map((badge) => (
        <span key={badge.flag} className={`pill diet-pill diet-pill-${badge.flag}`}>
          {badge.label}
        </span>
      ))}
      {unknown ? <span className="pill pill-soft">Ungeprüft</span> : null}
    </span>
  );
}
