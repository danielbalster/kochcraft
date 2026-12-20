import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { ChefIcon, ClockIcon, PlusIcon, UsersIcon } from '../components/Icons';
import {
  buildMenuPlan,
  countMenuRecipes,
  createEmptyMenu,
  formatServeOffset,
  newMenuCourseId,
  newMenuEntryId,
  newMenuId,
} from '../lib/menus';
import { deleteMenuPhotosForMenu } from '../lib/db';
import { cloneMenuPhotos } from '../lib/menuPhotos';
import { formatMinutes } from '../lib/recipes';
import type { Menu, MenuCourse, MenuEntry } from '../lib/types';
import { useEquipmentCatalog, useRecipes } from '../lib/useRecipes';
import { useMenus } from '../lib/useMenus';
import { useProcessings } from '../lib/useProcessings';

async function duplicateMenu(source: Menu): Promise<Menu> {
  const id = newMenuId();
  const courses: MenuCourse[] = [];
  for (const course of source.courses) {
    const entries: MenuEntry[] = [];
    for (const entry of course.entries) {
      const photos = entry.photos?.length
        ? await cloneMenuPhotos(source.id, id, entry.photos)
        : undefined;
      entries.push({
        ...entry,
        id: newMenuEntryId(),
        compilerSelection: entry.compilerSelection
          ? Object.fromEntries(
              Object.entries(entry.compilerSelection).map(([slotId, ids]) => [slotId, [...ids]]),
            )
          : undefined,
        includedSubRecipes: entry.includedSubRecipes ? [...entry.includedSubRecipes] : undefined,
        customizations: entry.customizations
          ? entry.customizations.map((customization) => ({
              ...customization,
              compilerSelection: customization.compilerSelection
                ? Object.fromEntries(
                    Object.entries(customization.compilerSelection).map(([slotId, ids]) => [slotId, [...ids]]),
                  )
                : undefined,
              omitIngredientIds: customization.omitIngredientIds
                ? [...customization.omitIngredientIds]
                : undefined,
            }))
          : undefined,
        photos: photos && photos.length > 0 ? photos : undefined,
        photoCount: undefined,
      });
    }
    courses.push({ ...course, id: newMenuCourseId(), entries });
  }
  return {
    ...source,
    id,
    name: `${source.name} (Kopie)`,
    guests: source.guests
      ? source.guests.map((guest) => ({
          ...guest,
          dietFlags: guest.dietFlags ? [...guest.dietFlags] : undefined,
          allergenIds: guest.allergenIds ? [...guest.allergenIds] : undefined,
        }))
      : undefined,
    courses,
    taskAssignments: {},
    taskComments: source.taskComments ? { ...source.taskComments } : undefined,
    roleComments: source.roleComments ? { ...source.roleComments } : undefined,
    roleNames: source.roleNames ? { ...source.roleNames } : undefined,
  };
}

export function MenusPage() {
  const navigate = useNavigate();
  const { menus, loading, putMenu, removeMenu } = useMenus();
  const { recipes } = useRecipes();
  const catalogData = useEquipmentCatalog();
  const processings = useProcessings();
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const recipesById = useMemo(
    () => new Map((recipes ?? []).map((recipe) => [recipe.id, recipe])),
    [recipes],
  );

  const plans = useMemo(() => {
    if (!menus || !recipes || !catalogData) return new Map<string, number>();
    const map = new Map<string, number>();
    for (const menu of menus) {
      try {
        const plan = buildMenuPlan({ menu, recipesById, catalog: catalogData.equipment, processings });
        map.set(menu.id, plan.startBeforeServeMinutes);
      } catch {
        map.set(menu.id, 0);
      }
    }
    return map;
  }, [menus, recipes, catalogData, processings, recipesById]);

  const createMenu = () => {
    const id = newMenuId();
    putMenu(createEmptyMenu(id));
    navigate(`/menue/${id}`);
  };

  const startRename = (menu: Menu) => {
    setRenameId(menu.id);
    setRenameValue(menu.name);
  };

  const submitRename = (event: FormEvent, menu: Menu) => {
    event.preventDefault();
    const name = renameValue.trim() || menu.name;
    putMenu({ ...menu, name });
    setRenameId(null);
  };

  const deleteMenu = (menu: Menu) => {
    if (!window.confirm(`Menü „${menu.name}“ wirklich löschen?`)) return;
    removeMenu(menu.id);
    void deleteMenuPhotosForMenu(menu.id);
  };

  return (
    <div className="page page-menus">
      <BackLink to="/">Zur Startseite</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Menüplanung</span>
        <h1>Menüs</h1>
        <p>
          Stelle mehrere Gänge aus Rezepten zusammen und plane das ganze Menü rückwärts ab der Servierzeit – allein
          oder im Team mit Assistenten.
        </p>
      </header>

      <div className="button-row">
        <button type="button" className="button button-primary" onClick={createMenu}>
          <PlusIcon width={18} height={18} />
          Neues Menü
        </button>
      </div>

      {loading ? <p className="status-note">Menüs werden geladen ...</p> : null}

      {!loading && menus && menus.length === 0 ? (
        <p className="empty-note">
          Noch keine Menüs angelegt. Erstelle dein erstes Menü und füge Rezepte aus dem Katalog hinzu.
        </p>
      ) : null}

      {!loading && menus && menus.length > 0 ? (
        <div className="menu-list">
          {menus.map((menu) => {
            const recipeCount = countMenuRecipes(menu);
            const startBefore = plans.get(menu.id);
            return (
              <article className="card menu-card" key={menu.id}>
                {renameId === menu.id ? (
                  <form className="menu-rename-row" onSubmit={(event) => submitRename(event, menu)}>
                    <input
                      className="input"
                      value={renameValue}
                      onChange={(event) => setRenameValue(event.target.value)}
                      aria-label="Menüname"
                      autoFocus
                    />
                    <button type="submit" className="button button-small button-primary">
                      Speichern
                    </button>
                    <button
                      type="button"
                      className="button button-small button-ghost"
                      onClick={() => setRenameId(null)}
                    >
                      Abbrechen
                    </button>
                  </form>
                ) : (
                  <div className="menu-card-head">
                    <span className="menu-card-icon" aria-hidden="true">
                      <ChefIcon width={20} height={20} />
                    </span>
                    <div>
                      <h2>
                        <Link to={`/menue/${menu.id}`}>{menu.name}</Link>
                      </h2>
                      <div className="meta-row">
                        <span>
                          <UsersIcon width={15} height={15} />
                          {menu.courses.length} Gänge · {recipeCount} Rezepte
                        </span>
                        <span>
                          <ClockIcon width={15} height={15} />
                          {menu.serveAt ? `Servieren ${menu.serveAt} Uhr` : 'Servierzeit offen'}
                        </span>
                        {startBefore !== undefined ? (
                          <span>
                            {formatServeOffset(menu.serveAt, -startBefore)
                              ? `Start ${formatServeOffset(menu.serveAt, -startBefore)} Uhr (${formatMinutes(startBefore)} vorher)`
                              : `Start ${formatMinutes(startBefore)} vor dem Servieren`}
                          </span>
                        ) : null}
                        {menu.assistantCount > 0 ? (
                          <span>{menu.assistantCount} Assistenten</span>
                        ) : (
                          <span>Allein</span>
                        )}
                      </div>
                      <div className="tag-row">
                        {menu.courses.map((course) => (
                          <span className="tag" key={course.id}>
                            {course.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div className="button-row menu-card-actions">
                  <Link to={`/menue/${menu.id}`} className="button button-small button-primary">
                    Öffnen
                  </Link>
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => startRename(menu)}
                  >
                    Umbenennen
                  </button>
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => void duplicateMenu(menu).then(putMenu)}
                  >
                    Duplizieren
                  </button>
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => deleteMenu(menu)}
                  >
                    Löschen
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
