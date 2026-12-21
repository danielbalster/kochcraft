import { useMemo, useState, type FormEvent } from 'react';
import { normalizeText, recipeCategories, recipeCategory } from '../lib/recipes';
import { useUserContent, userContentStatusLabel } from '../lib/useUserContent';
import type { Recipe } from '../lib/types';

interface CatalogFilters {
  name: string;
  categoryId: string;
  tag: string;
}

export function CatalogRecipePicker({
  recipes,
  onPick,
}: {
  recipes: Recipe[];
  onPick: (recipeId: string) => void;
}) {
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [tag, setTag] = useState('all');
  const [filters, setFilters] = useState<CatalogFilters>({ name: '', categoryId: 'all', tag: 'all' });
  const { statuses } = useUserContent();

  const tags = useMemo(() => {
    const set = new Set<string>();
    for (const recipe of recipes) {
      for (const recipeTag of recipe.tags) set.add(recipeTag);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'de'));
  }, [recipes]);

  const categories = useMemo(() => {
    const available = new Set(recipes.map((recipe) => recipeCategory(recipe).id));
    return recipeCategories.filter((category) => available.has(category.id));
  }, [recipes]);

  const results = useMemo(() => {
    const nameToken = normalizeText(filters.name.trim());
    return recipes.filter((recipe) => {
      if (nameToken && !normalizeText(recipe.title).includes(nameToken)) return false;
      if (filters.categoryId !== 'all' && recipeCategory(recipe).id !== filters.categoryId) return false;
      if (filters.tag !== 'all' && !recipe.tags.includes(filters.tag)) return false;
      return true;
    });
  }, [recipes, filters]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setFilters({ name, categoryId, tag });
  };

  return (
    <div className="catalog-picker">
      <form className="catalog-picker-filters" onSubmit={submit}>
        <label className="field">
          <span>Name</span>
          <input
            className="input"
            type="search"
            placeholder="Rezeptname"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Kategorie</span>
          <select className="select" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
            <option value="all">Alle Kategorien</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Tag</span>
          <select className="select" value={tag} onChange={(event) => setTag(event.target.value)}>
            <option value="all">Alle Tags</option>
            {tags.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="button button-small button-primary">
          Suchen
        </button>
      </form>
      <p className="fine-print">
        {results.length} von {recipes.length} Katalogrezepten
      </p>
      <ul className="catalog-picker-results">
        {results.map((recipe) => (
          <li key={recipe.id}>
            <button type="button" className="catalog-picker-item" onClick={() => onPick(recipe.id)}>
              <strong>
                {recipe.title}
                {userContentStatusLabel(statuses.get(`recipes:${recipe.id}`)) ? (
                  <span
                    className={`user-content-marker user-content-marker-${statuses.get(`recipes:${recipe.id}`)}`}
                  >
                    {userContentStatusLabel(statuses.get(`recipes:${recipe.id}`))}
                  </span>
                ) : null}
              </strong>
              <span className="fine-print">
                {recipeCategory(recipe).label}
                {recipe.tags.length > 1 ? ` · ${recipe.tags.slice(1, 3).join(', ')}` : ''}
              </span>
            </button>
          </li>
        ))}
        {results.length === 0 ? <li className="fine-print">Keine Katalogrezepte gefunden.</li> : null}
      </ul>
    </div>
  );
}
