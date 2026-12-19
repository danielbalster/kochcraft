import { Link } from 'react-router-dom';
import type { CompilerSlot, Recipe } from '../lib/types';
import { BackLink } from './AppShell';

export function CompilerNotice({ recipe, missingSlots }: { recipe: Recipe; missingSlots: CompilerSlot[] }) {
  return (
    <div className="page">
      <BackLink to={`/rezept/${recipe.id}`}>Zurück zum Rezept</BackLink>
      <header className="page-heading">
        <span className="eyebrow">Food Compiler</span>
        <h1>Auswahl noch unvollständig</h1>
        <p>
          Bitte wähle zuerst eine Option in {missingSlots.map((slot) => slot.name).join(', ')}, bevor du mit{' '}
          {recipe.title} startest.
        </p>
      </header>
      <div className="page-actions">
        <Link to={`/rezept/${recipe.id}`} className="button button-primary">
          Zur Zusammenstellung
        </Link>
      </div>
    </div>
  );
}
