import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  STANDARD_MENU_COURSES,
  createEmptyMenu,
  newMenuCourseId,
  newMenuEntryId,
  newMenuId,
} from '../lib/menus';
import type { Menu } from '../lib/types';
import { useMenus } from '../lib/useMenus';
import { PlusIcon } from './Icons';

interface AddToMenuPanelProps {
  recipeId: string;
  portions: number;
  compilerSelection?: Record<string, string[]>;
  includedSubRecipes?: string[];
}

export function AddToMenuPanel({
  recipeId,
  portions,
  compilerSelection,
  includedSubRecipes,
}: AddToMenuPanelProps) {
  const { menus, putMenu } = useMenus();
  const [open, setOpen] = useState(false);
  const [menuChoice, setMenuChoice] = useState('__new__');
  const [newMenuName, setNewMenuName] = useState('');
  const [courseChoice, setCourseChoice] = useState('__new__');
  const [newCourseTitle, setNewCourseTitle] = useState('Hauptgang');
  const [result, setResult] = useState<{ menuId: string; menuName: string } | null>(null);

  const selectedMenu = useMemo(
    () => (menus ?? []).find((menu) => menu.id === menuChoice),
    [menus, menuChoice],
  );
  const courses = selectedMenu?.courses ?? [];
  const effectiveCourseChoice =
    courseChoice !== '__new__' && courses.some((course) => course.id === courseChoice)
      ? courseChoice
      : '__new__';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    let menu: Menu;
    if (selectedMenu) {
      menu = {
        ...selectedMenu,
        courses: selectedMenu.courses.map((course) => ({
          ...course,
          entries: course.entries.map((entry) => ({ ...entry })),
        })),
        taskAssignments: { ...selectedMenu.taskAssignments },
      };
    } else {
      const name = newMenuName.trim() || 'Neues Menü';
      menu = createEmptyMenu(newMenuId(), name);
    }
    const courseTitle =
      effectiveCourseChoice === '__new__'
        ? newCourseTitle.trim() || 'Gang'
        : courses.find((course) => course.id === effectiveCourseChoice)?.title ?? 'Gang';
    if (effectiveCourseChoice === '__new__') {
      menu.courses = [
        ...menu.courses,
        {
          id: newMenuCourseId(),
          title: courseTitle,
          custom: !STANDARD_MENU_COURSES.includes(courseTitle),
          entries: [],
        },
      ];
    }
    const entryId = newMenuEntryId();
    menu.courses = menu.courses.map((course) => {
      const targetId =
        effectiveCourseChoice === '__new__' ? menu.courses[menu.courses.length - 1]?.id : effectiveCourseChoice;
      if (course.id !== targetId) return course;
      return {
        ...course,
        entries: [
          ...course.entries,
          {
            id: entryId,
            recipeId,
            portions,
            compilerSelection: compilerSelection
              ? Object.fromEntries(
                  Object.entries(compilerSelection).map(([slotId, ids]) => [slotId, [...ids]]),
                )
              : undefined,
            includedSubRecipes: includedSubRecipes ? [...includedSubRecipes] : [],
          },
        ],
      };
    });
    putMenu(menu);
    setResult({ menuId: menu.id, menuName: menu.name });
    setOpen(false);
    setMenuChoice(menu.id);
  };

  return (
    <section className="card add-to-menu-card" aria-labelledby="add-to-menu-heading">
      <div className="add-to-menu-head">
        <div>
          <h2 id="add-to-menu-heading">Als Menü planen</h2>
          <p className="fine-print">
            Füge dieses Rezept zu einem Menü hinzu und plane alle Gänge gemeinsam auf einer Zeitleiste.
          </p>
        </div>
        <button
          type="button"
          className="button button-soft"
          onClick={() => {
            setOpen((value) => !value);
            setResult(null);
          }}
          aria-expanded={open}
        >
          <PlusIcon width={18} height={18} />
          Zum Menü hinzufügen
        </button>
      </div>

      {open ? (
        <form className="add-to-menu-form" onSubmit={submit}>
          <label className="field">
            <span>Zielmenü</span>
            <select
              className="select"
              value={selectedMenu ? menuChoice : '__new__'}
              onChange={(event) => {
                setMenuChoice(event.target.value);
                setCourseChoice('__new__');
              }}
            >
              {(menus ?? []).map((menu) => (
                <option key={menu.id} value={menu.id}>
                  {menu.name}
                </option>
              ))}
              <option value="__new__">Neues Menü ...</option>
            </select>
          </label>
          {!selectedMenu ? (
            <label className="field">
              <span>Name des neuen Menüs</span>
              <input
                className="input"
                value={newMenuName}
                onChange={(event) => setNewMenuName(event.target.value)}
                placeholder="z. B. Sonntagsmenü"
              />
            </label>
          ) : null}
          <label className="field">
            <span>Gang</span>
            <select
              className="select"
              value={effectiveCourseChoice}
              onChange={(event) => setCourseChoice(event.target.value)}
            >
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
              <option value="__new__">Neuer Gang ...</option>
            </select>
          </label>
          {effectiveCourseChoice === '__new__' ? (
            <label className="field">
              <span>Name des Gangs</span>
              <input
                className="input"
                list="menu-standard-courses"
                value={newCourseTitle}
                onChange={(event) => setNewCourseTitle(event.target.value)}
                placeholder="z. B. Hauptgang"
              />
              <datalist id="menu-standard-courses">
                {STANDARD_MENU_COURSES.map((course) => (
                  <option key={course} value={course} />
                ))}
              </datalist>
            </label>
          ) : null}
          <div className="button-row">
            <button type="submit" className="button button-primary">
              Hinzufügen
            </button>
            <button type="button" className="button button-ghost" onClick={() => setOpen(false)}>
              Abbrechen
            </button>
          </div>
        </form>
      ) : null}

      {result ? (
        <p className="info-box" role="status">
          Zu „{result.menuName}“ hinzugefügt.{' '}
          <Link to={`/menue/${result.menuId}`}>Menü öffnen</Link>
        </p>
      ) : null}
    </section>
  );
}
