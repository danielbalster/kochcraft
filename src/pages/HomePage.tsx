import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRightIcon,
  ClockIcon,
  HeartIcon,
  HistoryIcon,
  QrCodeIcon,
  SearchIcon,
  UsersIcon,
} from '../components/Icons';
import { CatalogInfoCard } from '../components/CatalogInfoCard';
import { RecipeCard } from '../components/RecipeCard';
import { searchCatalogInfo } from '../lib/catalogInfo';
import { INSTALL_QR_ASSET } from '../lib/install';
import {
  assetUrl,
  currentSeason,
  dailySuggestionRecipes,
  formatMinutes,
  isBaseRecipe,
  pickDailySuggestion,
  recipeCategories,
  recipeMatchesCategory,
  recipeSeasonsLabel,
  searchRecipes,
  seasonLabel,
  seededShuffle,
} from '../lib/recipes';
import { filterRecipesByDiet } from '../lib/dietary';
import { useFavorites } from '../lib/favorites';
import { useDietaryFilters } from '../lib/useDietaryFilters';
import { useEditorDatabase } from '../lib/useEditorDatabase';
import { useRecipes } from '../lib/useRecipes';

function activeCategoryFor(categoryId: string) {
  if (categoryId === 'all') return null;
  return recipeCategories.find((category) => category.id === categoryId) ?? null;
}

const PAGE_SIZE = 12;

export function HomePage() {
  const { recipes, loading, failed } = useRecipes();
  const { database } = useEditorDatabase();
  const { activeFlags, hasActiveFilters } = useDietaryFilters();
  const { favorites } = useFavorites();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [offset, setOffset] = useState(0);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000_000));
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [visibleInfoCount, setVisibleInfoCount] = useState(PAGE_SIZE);
  const carouselRef = useRef<HTMLDivElement>(null);
  const today = useMemo(() => new Date(), []);
  const season = currentSeason(today);
  const searching = query.trim().length > 0;
  const filteredRecipes = useMemo(
    () => (recipes ? filterRecipesByDiet(recipes, activeFlags) : []),
    [recipes, activeFlags],
  );
  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);
  const favoriteRecipes = useMemo(
    () => filteredRecipes.filter((recipe) => favoriteSet.has(recipe.id)),
    [filteredRecipes, favoriteSet],
  );
  const searchResults = useMemo(
    () => (recipes ? searchRecipes(favoritesOnly ? favoriteRecipes : filteredRecipes, query) : []),
    [recipes, filteredRecipes, favoriteRecipes, favoritesOnly, query],
  );
  const infoResults = useMemo(
    () => (searching && !favoritesOnly && database ? searchCatalogInfo(database, query, activeFlags) : []),
    [searching, favoritesOnly, database, query, activeFlags],
  );
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const category of recipeCategories) {
      const count = filteredRecipes.filter((recipe) => recipeMatchesCategory(recipe, category.id)).length;
      if (count > 0) counts.set(category.id, count);
    }
    return counts;
  }, [filteredRecipes]);
  const categoryResults = useMemo(() => {
    if (!recipes) return [];
    if (favoritesOnly) return favoriteRecipes;
    if (categoryId === 'all') return filteredRecipes;
    return filteredRecipes.filter((recipe) => recipeMatchesCategory(recipe, categoryId));
  }, [recipes, filteredRecipes, favoriteRecipes, favoritesOnly, categoryId]);
  const activeCategory = activeCategoryFor(categoryId);
  const daily = useMemo(
    () => (recipes ? pickDailySuggestion(filteredRecipes, today, offset) : null),
    [recipes, filteredRecipes, today, offset],
  );
  const seasonalCount = useMemo(
    () => (recipes ? dailySuggestionRecipes(filteredRecipes, today).length : 0),
    [recipes, filteredRecipes, today],
  );
  const discoveryPicks = useMemo(() => {
    if (!recipes) return [];
    return seededShuffle(filteredRecipes.filter((recipe) => !isBaseRecipe(recipe)), seed)
      .filter((recipe) => recipe.id !== daily?.id)
      .slice(0, 10);
  }, [recipes, filteredRecipes, seed, daily]);
  const browseRecipes = useMemo(
    () => (searching ? searchResults : seededShuffle(categoryResults, seed)),
    [searching, searchResults, categoryResults, seed],
  );
  const displayedRecipes = browseRecipes.slice(0, visibleCount);
  const displayedInfoResults = infoResults.slice(0, visibleInfoCount);
  const selectCategory = (nextCategoryId: string) => {
    setCategoryId(nextCategoryId);
    setFavoritesOnly(false);
    setQuery('');
  };
  const toggleFavoritesOnly = () => {
    const next = !favoritesOnly;
    setFavoritesOnly(next);
    if (next) setCategoryId('all');
  };
  const reshuffle = () => {
    setSeed(Math.floor(Math.random() * 1_000_000_000));
  };
  const scrollCarousel = (direction: -1 | 1) => {
    const node = carouselRef.current;
    if (!node) return;
    node.scrollBy({ left: direction * Math.max(280, node.clientWidth * 0.75), behavior: 'smooth' });
  };

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    setVisibleInfoCount(PAGE_SIZE);
  }, [query, categoryId, favoritesOnly, seed]);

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

      {!loading && !failed && !searching && !favoritesOnly && daily ? (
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

      {!loading && !failed && !searching && !favoritesOnly && discoveryPicks.length > 0 ? (
        <section className="section discovery-section" aria-labelledby="discovery-heading">
          <div className="section-head">
            <div>
              <h2 id="discovery-heading">Entdecken</h2>
              <p className="section-note">Zufällige Auswahl aus der Rezeptsammlung – jedes Mal neu gemischt.</p>
            </div>
            <div className="button-row">
              <button type="button" className="button button-small button-ghost" onClick={() => scrollCarousel(-1)} aria-label="Vorherige Rezepte">
                ‹
              </button>
              <button type="button" className="button button-small button-ghost" onClick={() => scrollCarousel(1)} aria-label="Nächste Rezepte">
                ›
              </button>
              <button type="button" className="button button-small button-ghost" onClick={reshuffle}>
                Neu mischen
              </button>
            </div>
          </div>
          <div className="discovery-carousel" ref={carouselRef}>
            {discoveryPicks.map((recipe) => (
              <div className="discovery-slide" key={recipe.id}>
                <RecipeCard recipe={recipe} />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {!loading && !failed ? (
        <section className="section" aria-labelledby="recipe-list-heading">
          <nav className="category-filter" aria-label="Rezeptkategorien">
            <button
              type="button"
              className={`category-chip${!favoritesOnly && categoryId === 'all' ? ' active' : ''}`}
              onClick={() => selectCategory('all')}
            >
              Alle Rezepte
              <span className="category-chip-count">{filteredRecipes.length}</span>
            </button>
            <button
              type="button"
              className={`category-chip category-chip-favorite${favoritesOnly ? ' active' : ''}`}
              aria-pressed={favoritesOnly}
              onClick={toggleFavoritesOnly}
            >
              <HeartIcon filled={favoritesOnly} width={16} height={16} />
              Favoriten
              <span className="category-chip-count">{favoriteRecipes.length}</span>
            </button>
            {!searching
              ? recipeCategories.map((category) => {
                  const count = categoryCounts.get(category.id) ?? 0;
                  if (count === 0) return null;
                  return (
                    <button
                      type="button"
                      key={category.id}
                      className={`category-chip${!favoritesOnly && categoryId === category.id ? ' active' : ''}`}
                      onClick={() => selectCategory(category.id)}
                    >
                      {category.label}
                      <span className="category-chip-count">{count}</span>
                    </button>
                  );
                })
              : null}
          </nav>
          <div className="section-head">
            <h2 id="recipe-list-heading">
              {searching
                ? favoritesOnly
                  ? 'Favoriten – Suchergebnisse'
                  : 'Suchergebnisse'
                : favoritesOnly
                  ? 'Favoriten'
                  : activeCategory
                    ? activeCategory.label
                    : 'Alle Rezepte'}
            </h2>
            <div className="button-row">
              <span className="section-count">
                {browseRecipes.length} Rezepte
                {searching && infoResults.length > 0 ? ` · ${infoResults.length} Info-Seiten` : ''}
              </span>
              {!searching ? (
                <button type="button" className="button button-small button-ghost" onClick={reshuffle}>
                  Neu mischen
                </button>
              ) : null}
            </div>
          </div>
          {favoritesOnly ? (
            <p className="section-note">Deine lokal gespeicherten Lieblingsrezepte.</p>
          ) : !searching && activeCategory ? (
            <p className="section-note">{activeCategory.description}</p>
          ) : null}
          {displayedRecipes.length > 0 ? (
            <>
              <div className="recipe-grid">
                {displayedRecipes.map((recipe) => (
                  <RecipeCard recipe={recipe} key={recipe.id} />
                ))}
              </div>
              {visibleCount < browseRecipes.length ? (
                <div className="load-more-row">
                  <button
                    type="button"
                    className="button button-ghost"
                    onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                  >
                    Weitere Rezepte anzeigen ({browseRecipes.length - visibleCount})
                  </button>
                </div>
              ) : null}
            </>
          ) : (
            <p className="empty-note">
              {hasActiveFilters
                ? favoritesOnly
                  ? 'Keine Favoriten für die aktiven Ernährungsfilter gefunden. Passe die Filter an oder setze sie zurück.'
                  : 'Keine passenden Rezepte für die aktiven Ernährungsfilter gefunden. Passe die Filter an oder setze sie zurück.'
                : favoritesOnly
                  ? favorites.length === 0
                    ? 'Noch keine Favoriten gesetzt. Tippe bei einem Rezept auf das Herz, um es hier zu sammeln.'
                    : searching
                      ? 'Keine passenden Favoriten gefunden. Versuche einen anderen Suchbegriff.'
                      : 'Keine Favoriten gefunden.'
                  : searching && infoResults.length > 0
                    ? 'Keine passenden Rezepte gefunden – passende Info-Seiten stehen unten.'
                    : 'Keine passenden Rezepte gefunden. Versuche einen anderen Suchbegriff.'}
            </p>
          )}
        </section>
      ) : null}

      {!loading && !failed && !favoritesOnly && searching && infoResults.length > 0 ? (
        <section className="section info-results-section" aria-labelledby="info-results-heading">
          <div className="section-head">
            <div>
              <h2 id="info-results-heading">Zutaten &amp; Geräte</h2>
              <p className="section-note">
                Infoseiten erscheinen nur, wenn dein Suchbegriff direkt zu einer Zutat oder einem Gerät passt.
              </p>
            </div>
            <span className="section-count">{infoResults.length} Info-Seiten</span>
          </div>
          <div className="info-result-grid">
            {displayedInfoResults.map((hit) => (
              <CatalogInfoCard key={`${hit.kind}:${hit.id}`} hit={hit} />
            ))}
          </div>
          {visibleInfoCount < infoResults.length ? (
            <div className="load-more-row">
              <button
                type="button"
                className="button button-ghost"
                onClick={() => setVisibleInfoCount((count) => count + PAGE_SIZE)}
              >
                Weitere Info-Seiten anzeigen ({infoResults.length - visibleInfoCount})
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="card home-menu-callout" aria-labelledby="home-menu-heading">
        <div>
          <span className="eyebrow">Menüplanung</span>
          <h2 id="home-menu-heading">Mehrgängige Menüs planen</h2>
          <p>
            Stelle Vorspeise, Hauptgang und Dessert zu einem Menü zusammen und plane alle Aufgaben rückwärts ab der
            Servierzeit – allein oder im Team mit QR-Rollen.
          </p>
        </div>
        <Link to="/menue" className="button button-primary">
          Menüs öffnen
        </Link>
      </section>

      <section className="card home-menu-callout home-history-callout" aria-labelledby="home-history-heading">
        <div>
          <span className="eyebrow">Kochverlauf</span>
          <h2 id="home-history-heading">Gekochte Rezepte &amp; Menüs</h2>
          <p>
            Sieh nach, was du zuletzt gekocht hast, und halte deine Bewertung mit bis zu fünf Sternen fest.
          </p>
        </div>
        <Link to="/verlauf" className="button button-soft">
          <HistoryIcon width={18} height={18} />
          Verlauf öffnen
        </Link>
      </section>

      <section className="install-callout" aria-labelledby="install-callout-heading">
        <div className="install-callout-main">
          <Link to="/installieren" className="install-callout-qr" aria-label="QR-Code und Installation öffnen">
            <img src={assetUrl(INSTALL_QR_ASSET)} alt="" />
          </Link>
          <div className="install-callout-copy">
            <span className="eyebrow">App installieren</span>
            <h2 id="install-callout-heading">Kochcraft aufs Handy holen</h2>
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
