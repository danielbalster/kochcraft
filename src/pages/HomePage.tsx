import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRightIcon, ClockIcon, QrCodeIcon, SearchIcon, UsersIcon } from '../components/Icons';
import { RecipeCard } from '../components/RecipeCard';
import { INSTALL_QR_ASSET } from '../lib/install';
import {
  assetUrl,
  currentSeason,
  dailySuggestionRecipes,
  formatMinutes,
  pickDailySuggestion,
  recipeCategories,
  recipeCategory,
  recipeSeasonsLabel,
  searchRecipes,
  seasonLabel,
} from '../lib/recipes';
import { useRecipes } from '../lib/useRecipes';

function activeCategoryFor(categoryId: string) {
  if (categoryId === 'all') return null;
  return recipeCategories.find((category) => category.id === categoryId) ?? null;
}

export function HomePage() {
  const { recipes, loading, failed } = useRecipes();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [offset, setOffset] = useState(0);
  const today = useMemo(() => new Date(), []);
  const season = currentSeason(today);
  const searchResults = useMemo(() => (recipes ? searchRecipes(recipes, query) : []), [recipes, query]);
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const recipe of recipes ?? []) {
      const id = recipeCategory(recipe).id;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  }, [recipes]);
  const categoryResults = useMemo(
    () =>
      recipes
        ? categoryId === 'all'
          ? recipes
          : recipes.filter((recipe) => recipeCategory(recipe).id === categoryId)
        : [],
    [recipes, categoryId],
  );
  const activeCategory = activeCategoryFor(categoryId);
  const daily = useMemo(() => (recipes ? pickDailySuggestion(recipes, today, offset) : null), [recipes, today, offset]);
  const seasonalCount = useMemo(() => (recipes ? dailySuggestionRecipes(recipes, today).length : 0), [recipes, today]);
  const searching = query.trim().length > 0;
  const displayedRecipes = searching ? searchResults : categoryResults;
  const selectCategory = (nextCategoryId: string) => {
    setCategoryId(nextCategoryId);
    setQuery('');
  };

  return (
    <div className="page page-home">
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Saison: {seasonLabel(season)}</span>
          <h1>Was kochen wir heute?</h1>
          <p>Rezepte mit klaren Schritten, Einkaufscheck, Zeitplan und entspanntem Kochmodus.</p>
        </div>
        <div className="hero-mark" aria-hidden="true">
          <img src={assetUrl('icons/icon.svg')} alt="" />
        </div>
      </section>

      <div className="search-wrap">
        <SearchIcon className="search-icon" width={20} height={20} />
        <input
          type="search"
          className="search-input"
          placeholder="Rezept oder Zutat suchen ..."
          aria-label="Rezepte durchsuchen"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {loading ? <p className="status-note">Rezepte werden geladen ...</p> : null}
      {failed ? <p className="status-note">Die Rezepte konnten nicht geladen werden.</p> : null}

      {!loading && !failed && !searching && daily ? (
        <section className="daily-card" aria-labelledby="daily-heading">
          <Link to={`/rezept/${daily.id}`} className="daily-media" aria-label={`${daily.title} öffnen`}>
            <img src={assetUrl(daily.images[0])} alt={daily.title} />
          </Link>
          <div className="daily-body">
            <div className="eyebrow-row">
              <span className="eyebrow">Tagesvorschlag</span>
              <span className="pill pill-soft">{seasonLabel(season)}</span>
            </div>
            <h2 id="daily-heading">{daily.title}</h2>
            <p>{daily.description}</p>
            <div className="meta-row">
              <span>
                <ClockIcon width={17} height={17} />
                {formatMinutes(daily.totalMinutes)}
              </span>
              <span>
                <UsersIcon width={17} height={17} />
                {daily.servings} Portionen
              </span>
              <span className="meta-text">{recipeSeasonsLabel(daily)}</span>
            </div>
            <div className="button-row">
              <Link to={`/rezept/${daily.id}`} className="button button-primary">
                Rezept ansehen
                <ChevronRightIcon width={18} height={18} />
              </Link>
              <button type="button" className="button button-ghost" onClick={() => setOffset((value) => value + 1)}>
                Anderer Vorschlag
              </button>
            </div>
            <p className="fine-print">{seasonalCount} saisonale Rezepte stehen heute zur Auswahl.</p>
          </div>
        </section>
      ) : null}

      {!loading && !failed ? (
        <section className="section" aria-labelledby="recipe-list-heading">
          <nav className="category-filter" aria-label="Rezeptkategorien">
            <button
              type="button"
              className={`category-chip${categoryId === 'all' && !searching ? ' active' : ''}`}
              onClick={() => selectCategory('all')}
            >
              Alle Rezepte
              <span className="category-chip-count">{recipes?.length ?? 0}</span>
            </button>
            {recipeCategories.map((category) => {
              const count = categoryCounts.get(category.id) ?? 0;
              if (count === 0) return null;
              return (
                <button
                  type="button"
                  key={category.id}
                  className={`category-chip${categoryId === category.id && !searching ? ' active' : ''}`}
                  onClick={() => selectCategory(category.id)}
                >
                  {category.label}
                  <span className="category-chip-count">{count}</span>
                </button>
              );
            })}
          </nav>
          <div className="section-head">
            <h2 id="recipe-list-heading">
              {searching ? 'Suchergebnisse' : activeCategory ? activeCategory.label : 'Alle Rezepte'}
            </h2>
            <span className="section-count">{displayedRecipes.length} Rezepte</span>
          </div>
          {!searching && activeCategory ? <p className="section-note">{activeCategory.description}</p> : null}
          {displayedRecipes.length > 0 ? (
            <div className="recipe-grid">
              {displayedRecipes.map((recipe) => (
                <RecipeCard recipe={recipe} key={recipe.id} />
              ))}
            </div>
          ) : (
            <p className="empty-note">Keine passenden Rezepte gefunden. Versuche einen anderen Suchbegriff.</p>
          )}
        </section>
      ) : null}

      <section className="install-callout" aria-labelledby="install-callout-heading">
        <div className="install-callout-main">
          <Link to="/installieren" className="install-callout-qr" aria-label="QR-Code und Installation öffnen">
            <img src={assetUrl(INSTALL_QR_ASSET)} alt="" />
          </Link>
          <div className="install-callout-copy">
            <span className="eyebrow">App installieren</span>
            <h2 id="install-callout-heading">Deep Cuisine aufs Handy holen</h2>
            <p>
              QR-Code scannen oder die Installationsanleitung für Android und iPhone öffnen – danach startet die App
              wie eine eigene Anwendung.
            </p>
          </div>
        </div>
        <Link to="/installieren" className="button button-primary">
          <QrCodeIcon width={18} height={18} />
          QR-Code &amp; Installation
        </Link>
      </section>
    </div>
  );
}
