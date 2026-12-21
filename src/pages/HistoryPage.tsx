import { Link } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { StarRating } from '../components/StarRating';
import { HistoryIcon } from '../components/Icons';
import { formatHistoryDate, useCookingHistory } from '../lib/cookingHistory';

export function HistoryPage() {
  const { entries, loaded, setRating } = useCookingHistory();

  return (
    <div className="page page-history">
      <BackLink to="/">Zur Startseite</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Kochverlauf</span>
        <h1>Gekocht &amp; bewertet</h1>
        <p>
          Jedes fertig gekochte Rezept und jedes abgeschlossene Menü wird hier gespeichert. Bewertungen kannst du
          jederzeit anpassen.
        </p>
      </header>

      {!loaded ? <p className="status-note">Kochverlauf wird geladen ...</p> : null}

      {loaded && entries.length === 0 ? (
        <p className="empty-note">
          Noch nichts gekocht. Schließe den Kochmodus eines Rezepts ab oder serviere ein komplettes Menü, um es hier
          festzuhalten.
        </p>
      ) : null}

      {entries.length > 0 ? (
        <div className="history-list">
          {entries.map((entry) => {
            const target =
              entry.kind === 'recipe' && entry.recipeId
                ? `/rezept/${entry.recipeId}`
                : entry.menuId
                  ? `/menue/${entry.menuId}`
                  : null;
            return (
              <article className="card history-entry" key={entry.id}>
                <div className="history-entry-head">
                  <span className="history-entry-icon" aria-hidden="true">
                    <HistoryIcon width={20} height={20} />
                  </span>
                  <div>
                    <span className="eyebrow">{entry.kind === 'menu' ? 'Menü' : 'Rezept'}</span>
                    <h2>
                      {target ? (
                        <Link to={target}>{entry.title}</Link>
                      ) : (
                        entry.title
                      )}
                    </h2>
                    <span className="fine-print">Abgeschlossen am {formatHistoryDate(entry.completedAt)}</span>
                  </div>
                </div>
                <ul className="history-entry-items">
                  {entry.items.map((item) => (
                    <li key={item.id}>
                      <div className="history-item-copy">
                        {item.courseTitle ? <span className="fine-print">{item.courseTitle}</span> : null}
                        {entry.kind === 'menu' ? (
                          <Link to={`/rezept/${item.recipeId}`} className="history-item-title">
                            {item.title}
                          </Link>
                        ) : (
                          <strong>{item.title}</strong>
                        )}
                      </div>
                      <StarRating
                        value={item.rating}
                        label={`${item.title} bewerten`}
                        onChange={(value) => setRating(entry.id, item.id, value)}
                      />
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
