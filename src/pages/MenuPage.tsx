import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { CatalogRecipePicker } from '../components/CatalogRecipePicker';
import { IngredientRef } from '../components/CatalogRef';
import { MenuPlanTimeline } from '../components/MenuPlanTimeline';
import { MenuPhotoImage } from '../components/MenuPhotoImage';
import { ChefIcon, ClockIcon, MinusIcon, PlusIcon, QrCodeIcon, TimerIcon, UsersIcon } from '../components/Icons';
import { deleteMenuPhoto } from '../lib/db';
import {
  addMenuPhoto,
  menuPhotoErrorMessage,
  removeUnreferencedMenuPhotos,
} from '../lib/menuPhotos';
import { DIET_FLAG_ORDER, dietFlagLabels, filterRecipesByDiet } from '../lib/dietary';
import {
  compileRecipe,
  defaultCompilerSelection,
  hasCompiler,
  isCompilerSelectionReady,
  resolveCompilerSelection,
} from '../lib/foodCompiler';
import {
  MAX_MENU_ASSISTANTS,
  STANDARD_MENU_COURSES,
  buildMenuPlan,
  clampMenuAssistantCount,
  formatServeOffset,
  menuCustomizationDetails,
  menuCustomizationLabel,
  menuGuestName,
  menuGuestWarnings,
  menuOffsetLabel,
  newMenuCourseId,
  newMenuCustomizationId,
  newMenuEntryId,
  newMenuGuestId,
  resolveMenuCustomizationRecipe,
  resolveMenuRecipe,
} from '../lib/menus';
import { createMenuPayload, encodeMenuPayload } from '../lib/menuPayload';
import { formatMinutes } from '../lib/recipes';
import { subRecipeIngredients } from '../lib/subRecipes';
import type {
  AllergenItem,
  CompilerSlot,
  DietFlagKey,
  Menu,
  MenuCourse,
  MenuCustomization,
  MenuEntry,
  MenuGuest,
  MenuPhotoRef,
  Recipe,
} from '../lib/types';
import { useDietaryFilters } from '../lib/useDietaryFilters';
import { useEditorDatabase } from '../lib/useEditorDatabase';
import { useEquipmentCatalog, useRecipes } from '../lib/useRecipes';
import { useMenus } from '../lib/useMenus';
import { useProcessings } from '../lib/useProcessings';

interface EntryConfigProps {
  menuId: string;
  source: Recipe;
  entry: MenuEntry;
  guests: MenuGuest[];
  allergens: AllergenItem[];
  recipesById: Map<string, Recipe>;
  onChange: (next: MenuEntry) => void;
}

function setSlotSelection(slot: CompilerSlot, optionIds: string[], onChange: (next: MenuEntry) => void, source: Recipe, entry: MenuEntry) {
  const selection = resolveCompilerSelection(source, entry.compilerSelection);
  onChange({ ...entry, compilerSelection: { ...selection, [slot.id]: optionIds } });
}

function customizeSelection(
  slot: CompilerSlot,
  optionIds: string[],
  customizationId: string,
  source: Recipe,
  entry: MenuEntry,
  customizations: MenuCustomization[],
  onChange: (next: MenuEntry) => void,
) {
  onChange({
    ...entry,
    customizations: customizations.map((customization) => {
      if (customization.id !== customizationId) return customization;
      const current = resolveCompilerSelection(source, customization.compilerSelection ?? entry.compilerSelection);
      return { ...customization, compilerSelection: { ...current, [slot.id]: optionIds } };
    }),
  });
}

function EntryConfig({ menuId, source, entry, guests, allergens, recipesById, onChange }: EntryConfigProps) {
  const selection = hasCompiler(source) ? resolveCompilerSelection(source, entry.compilerSelection) : {};
  const ready = !hasCompiler(source) || isCompilerSelectionReady(source, selection);
  const compiledBase = hasCompiler(source)
    ? ready
      ? compileRecipe(source, selection)
      : undefined
    : source;
  const refs = compiledBase ? subRecipeIngredients(compiledBase) : [];
  const included = entry.includedSubRecipes ?? [];
  const customizations = entry.customizations ?? [];
  const availableGuests = guests.filter(
    (guest) => !customizations.some((customization) => customization.guestId === guest.id),
  );
  const photos = entry.photos ?? [];
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const toggleSubRecipe = (ingredientId: string) => {
    const next = included.includes(ingredientId)
      ? included.filter((item) => item !== ingredientId)
      : [...included, ingredientId];
    onChange({ ...entry, includedSubRecipes: next });
  };

  const addCustomization = () => {
    const guest = availableGuests[0];
    if (!guest) return;
    const next: MenuCustomization = {
      id: newMenuCustomizationId(),
      guestId: guest.id,
    };
    onChange({ ...entry, customizations: [...customizations, next] });
  };

  const updateCustomization = (id: string, patch: Partial<MenuCustomization>) => {
    onChange({
      ...entry,
      customizations: customizations.map((customization) =>
        customization.id === id ? { ...customization, ...patch } : customization,
      ),
    });
  };

  const removeCustomization = (id: string) => {
    onChange({
      ...entry,
      customizations: customizations.filter((customization) => customization.id !== id),
    });
  };

  const addPhotos = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      const added: MenuPhotoRef[] = [];
      for (const file of Array.from(fileList)) {
        added.push(await addMenuPhoto(menuId, file));
      }
      if (added.length > 0) {
        onChange({ ...entry, photos: [...photos, ...added] });
      }
    } catch (error) {
      setPhotoError(menuPhotoErrorMessage(error));
    } finally {
      setPhotoBusy(false);
    }
  };

  const updatePhotoNote = (photoId: string, note: string) => {
    onChange({
      ...entry,
      photos: photos.map((photo) => (photo.id === photoId ? { ...photo, note } : photo)),
    });
  };

  const removePhoto = async (photoId: string) => {
    await deleteMenuPhoto(photoId);
    onChange({ ...entry, photos: photos.filter((photo) => photo.id !== photoId) });
  };

  const renderSlotControls = (
    slots: CompilerSlot[],
    currentSelection: Record<string, string[]>,
    onSlot: (slot: CompilerSlot, optionIds: string[]) => void,
  ) =>
    slots.map((slot) => (
      <label className="field" key={slot.id}>
        <span>
          {slot.name}
          {slot.required ? ' *' : ''}
        </span>
        {slot.selection === 'single' ? (
          <select
            className="select"
            value={currentSelection[slot.id]?.[0] ?? ''}
            onChange={(event) => onSlot(slot, event.target.value ? [event.target.value] : [])}
          >
            {!slot.required ? <option value="">Keine Auswahl</option> : null}
            {slot.options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </select>
        ) : (
          <div className="menu-multi-options">
            {slot.options.map((option) => {
              const current = currentSelection[slot.id] ?? [];
              return (
                <label className="check-row" key={option.id}>
                  <input
                    type="checkbox"
                    checked={current.includes(option.id)}
                    onChange={(event) => {
                      const next = event.target.checked
                        ? [...current, option.id]
                        : current.filter((id) => id !== option.id);
                      onSlot(slot, next);
                    }}
                  />
                  <span>{option.name}</span>
                </label>
              );
            })}
          </div>
        )}
      </label>
    ));

  return (
    <div className="menu-entry-config">
      <div className="menu-entry-config-group menu-customizations">
        <strong>Anpassungen pro Person</strong>
        <p className="fine-print">
          Für einzelne Gäste: eigene Compiler-Variation wählen, Zutaten weglassen, besondere Zutaten ergänzen und eine
          Notiz hinterlegen. Das Gericht wird automatisch mit einem Teller-Label gekennzeichnet.
        </p>
        {guests.length === 0 ? (
          <p className="fine-print">
            Lege oben unter „Gäste &amp; Essgewohnheiten“ Personen an, um persönliche Anpassungen zu hinterlegen.
          </p>
        ) : null}
        {customizations.length === 0 ? (
          <p className="fine-print">Noch keine persönlichen Anpassungen für dieses Rezept.</p>
        ) : null}
        {customizations.map((customization) => {
          const omit = customization.omitIngredientIds ?? [];
          const guest = guests.find((item) => item.id === customization.guestId);
          const guestOptions = guests.filter(
            (item) =>
              item.id === customization.guestId ||
              !customizations.some((other) => other.id !== customization.id && other.guestId === item.id),
          );
          const guestRecipe = resolveMenuCustomizationRecipe(source, recipesById, entry, customization);
          const personalSelection = customization.compilerSelection
            ? resolveCompilerSelection(source, customization.compilerSelection)
            : selection;
          const preview = menuCustomizationDetails(customization, guestRecipe, {
            source,
            entrySelection: entry.compilerSelection,
          });
          const warnings = guest
            ? menuGuestWarnings(guest, guestRecipe, omit, allergens)
            : [];
          return (
            <div className="menu-customization-card" key={customization.id}>
              <div className="menu-customization-head">
                <label className="field">
                  <span>Person / Gast</span>
                  <select
                    className="select"
                    value={customization.guestId ?? ''}
                    onChange={(event) => {
                      const patch: Partial<MenuCustomization> = { guestId: event.target.value };
                      updateCustomization(customization.id, patch);
                    }}
                  >
                    <option value="">Gast wählen ...</option>
                    {guestOptions.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="button button-small button-ghost"
                  onClick={() => removeCustomization(customization.id)}
                >
                  Entfernen
                </button>
              </div>
              {hasCompiler(source) && source.compiler ? (
                customization.compilerSelection ? (
                  <div className="menu-entry-config-group menu-customization-variation">
                    <div className="menu-customization-variation-head">
                      <strong>Eigene Variation</strong>
                      <button
                        type="button"
                        className="button button-small button-ghost"
                        onClick={() => updateCustomization(customization.id, { compilerSelection: undefined })}
                      >
                        Standard-Variation verwenden
                      </button>
                    </div>
                    {renderSlotControls(source.compiler.slots, personalSelection, (slot, optionIds) =>
                      customizeSelection(
                        slot,
                        optionIds,
                        customization.id,
                        source,
                        entry,
                        customizations,
                        onChange,
                      ),
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    className="button button-small button-soft"
                    onClick={() =>
                      updateCustomization(customization.id, {
                        compilerSelection: Object.fromEntries(
                          Object.entries(selection).map(([slotId, ids]) => [slotId, [...ids]]),
                        ),
                      })
                    }
                  >
                    Eigene Variation festlegen
                  </button>
                )
              ) : null}
              <label className="field">
                <span>Besondere Zutaten</span>
                <input
                  className="input"
                  value={customization.extras ?? ''}
                  placeholder="z. B. Thunfisch, extra Käse"
                  onChange={(event) =>
                    updateCustomization(customization.id, { extras: event.target.value })
                  }
                />
              </label>
              <label className="field">
                <span>Notiz</span>
                <textarea
                  className="textarea textarea-small"
                  rows={2}
                  value={customization.note ?? ''}
                  placeholder="z. B. gut durchgebacken, ohne Salz"
                  onChange={(event) => updateCustomization(customization.id, { note: event.target.value })}
                />
              </label>
              <details className="menu-omit-details">
                <summary>Zutaten weglassen ({omit.length})</summary>
                <div className="menu-omit-grid">
                  {guestRecipe.ingredients.map((ingredient) => (
                    <label className="check-row" key={ingredient.id}>
                      <input
                        type="checkbox"
                        checked={omit.includes(ingredient.id)}
                        onChange={(event) => {
                          const next = event.target.checked
                            ? [...omit, ingredient.id]
                            : omit.filter((id) => id !== ingredient.id);
                          updateCustomization(customization.id, { omitIngredientIds: next });
                        }}
                      />
                      <IngredientRef ingredient={ingredient} />
                    </label>
                  ))}
                </div>
              </details>
              {warnings.length > 0 ? (
                <p className="info-box menu-conflict-warning" role="alert">
                  {warnings.join(' · ')}
                </p>
              ) : null}
              {preview || customization.guestId ? (
                <p className="fine-print menu-customization-preview">
                  Teller-Label:{' '}
                  <strong>
                    {menuGuestName(guests, customization)}
                    {preview ? `: ${preview}` : ''}
                  </strong>
                </p>
              ) : null}
            </div>
          );
        })}
        <div>
          <button
            type="button"
            className="button button-small button-soft"
            onClick={addCustomization}
            disabled={availableGuests.length === 0}
          >
            <PlusIcon width={16} height={16} />
            Person hinzufügen
          </button>
        </div>
      </div>

      {hasCompiler(source) && source.compiler ? (
        <div className="menu-entry-config-group">
          <strong>Food Compiler · Standard-Variation (für alle)</strong>
          {renderSlotControls(source.compiler.slots, selection, (slot, optionIds) =>
            setSlotSelection(slot, optionIds, onChange, source, entry),
          )}
          {!ready ? (
            <p className="info-box" role="alert">
              Die Compiler-Auswahl ist noch unvollständig. Der Zeitplan nutzt bis dahin das Grundrezept.
            </p>
          ) : null}
        </div>
      ) : null}

      {refs.length > 0 ? (
        <div className="menu-entry-config-group">
          <strong>Basisrezepte</strong>
          {refs.map((ingredient) => {
            const target = ingredient.subRecipeId ? recipesById.get(ingredient.subRecipeId) : undefined;
            return (
              <label className="check-row" key={ingredient.id}>
                <input
                  type="checkbox"
                  checked={included.includes(ingredient.id)}
                  onChange={() => toggleSubRecipe(ingredient.id)}
                />
                <span>
                  {ingredient.name} selbst zubereiten{target ? ` (${target.title})` : ''}
                </span>
              </label>
            );
          })}
        </div>
      ) : null}

      <div className="menu-entry-config-group menu-reference-photos">
        <strong>Referenzfotos fürs Anrichten</strong>
        <p className="fine-print">
          Fotos als Orientierung für das Anrichten und Dekorieren der Teller. Sie erscheinen in der Service!-Phase
          der Rollen-Ansicht.
        </p>
        <div className="menu-photo-actions">
          <label className="button button-small button-soft menu-photo-file-button">
            Foto aufnehmen
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(event) => {
                void addPhotos(event.target.files);
                event.target.value = '';
              }}
            />
          </label>
          <label className="button button-small button-soft menu-photo-file-button">
            Fotos wählen
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(event) => {
                void addPhotos(event.target.files);
                event.target.value = '';
              }}
            />
          </label>
        </div>
        {photoBusy ? <p className="fine-print">Fotos werden verarbeitet ...</p> : null}
        {photoError ? (
          <p className="info-box" role="alert">
            {photoError}
          </p>
        ) : null}
        {photos.length === 0 ? (
          <p className="fine-print">Noch keine Referenzfotos für dieses Gericht.</p>
        ) : (
          <div className="menu-photo-grid">
            {photos.map((photo, index) => (
              <div className="menu-photo-card" key={photo.id}>
                <div className="menu-photo-preview">
                  <MenuPhotoImage photoId={photo.id} alt={`Referenzfoto ${index + 1} für ${source.title}`} />
                </div>
                <label className="field">
                  <span>Notiz zum Anrichten</span>
                  <input
                    className="input"
                    value={photo.note ?? ''}
                    placeholder="z. B. Sauce am Rand, Kräuter oben"
                    onChange={(event) => updatePhotoNote(photo.id, event.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="button button-small button-ghost"
                  onClick={() => void removePhoto(photo.id)}
                >
                  Foto entfernen
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function MenuPage() {
  const { id } = useParams();
  const { menus, loading: menusLoading, putMenu } = useMenus();
  const { recipes, loading: recipesLoading } = useRecipes();
  const catalogData = useEquipmentCatalog();
  const processings = useProcessings();
  const { activeFlags } = useDietaryFilters();
  const editorDb = useEditorDatabase();
  const allergens = useMemo(() => editorDb.database?.allergens ?? [], [editorDb.database]);
  const [customCourseName, setCustomCourseName] = useState('');
  const [pickerCourseId, setPickerCourseId] = useState<string | null>(null);
  const [expandedEntryId, setExpandedEntryId] = useState<string | null>(null);

  const menu = menus?.find((item) => item.id === id);
  const recipesById = useMemo(
    () => new Map((recipes ?? []).map((recipe) => [recipe.id, recipe])),
    [recipes],
  );
  const pickerRecipes = useMemo(
    () => (recipes ? filterRecipesByDiet(recipes, activeFlags) : []),
    [recipes, activeFlags],
  );
  const plan = useMemo(() => {
    if (!menu || !recipes) return null;
    return buildMenuPlan({
      menu,
      recipesById,
      catalog: catalogData?.equipment ?? [],
      processings,
      allergens,
    });
  }, [menu, recipes, recipesById, catalogData, processings, allergens]);

  const guestConflictSummary = useMemo(() => {
    const summary = new Map<string, Array<{ courseTitle: string; recipeTitle: string; warnings: string[] }>>();
    if (!menu) return summary;
    for (const course of menu.courses) {
      for (const entry of course.entries) {
        const source = recipesById.get(entry.recipeId);
        if (!source) continue;
        for (const guest of menu.guests ?? []) {
          const customization = entry.customizations?.find((item) => item.guestId === guest.id);
          const recipe = customization
            ? resolveMenuCustomizationRecipe(source, recipesById, entry, customization)
            : resolveMenuRecipe(source, recipesById, entry);
          const warnings = menuGuestWarnings(
            guest,
            recipe,
            customization?.omitIngredientIds ?? [],
            allergens,
          );
          if (warnings.length === 0) continue;
          const list = summary.get(guest.id) ?? [];
          list.push({ courseTitle: course.title, recipeTitle: source.title, warnings });
          summary.set(guest.id, list);
        }
      }
    }
    return summary;
  }, [menu, recipesById, allergens]);

  const plateLabels = useMemo(() => {
    if (!plan) return [];
    return plan.entries.flatMap((entry) =>
      entry.customizations
        .map((customization) => {
          const recipe = customization.guestId
            ? entry.guestRecipes?.[customization.guestId] ?? entry.recipe
            : entry.recipe;
          const options = { source: entry.sourceRecipe, entrySelection: entry.compilerSelection };
          return {
            key: `${entry.id}:${customization.id}`,
            person: menuGuestName(plan.guests, customization),
            courseTitle: entry.courseTitle,
            recipeTitle: entry.recipe.title,
            details: menuCustomizationDetails(customization, recipe, options),
            label: menuCustomizationLabel(customization, recipe, plan.guests, options),
            warnings: customization.guestId ? entry.guestWarnings?.[customization.guestId] ?? [] : [],
          };
        })
        .filter((item) => item.label.length > 0),
    );
  }, [plan]);

  const chefCode = useMemo(() => {
    if (!plan) return '';
    try {
      return encodeMenuPayload(createMenuPayload(plan, 'chef'));
    } catch {
      return '';
    }
  }, [plan]);

  if (menusLoading || recipesLoading || !catalogData) {
    return (
      <div className="page">
        <p className="status-note">Menü wird geladen ...</p>
      </div>
    );
  }

  if (!menu) {
    return (
      <div className="page">
        <BackLink to="/menue">Zu den Menüs</BackLink>
        <h1>Menü nicht gefunden</h1>
        <p>Dieses Menü ist lokal nicht vorhanden.</p>
        <Link to="/menue" className="button button-primary">
          Zu den Menüs
        </Link>
      </div>
    );
  }

  const mutateMenu = (updater: (current: Menu) => Menu) => {
    putMenu(updater(menu));
  };

  const updateCourse = (courseId: string, updater: (course: MenuCourse) => MenuCourse) => {
    mutateMenu((current) => ({
      ...current,
      courses: current.courses.map((course) => (course.id === courseId ? updater(course) : course)),
    }));
  };

  const addCourse = (title: string, custom: boolean) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    mutateMenu((current) => ({
      ...current,
      courses: [...current.courses, { id: newMenuCourseId(), title: trimmed, custom, entries: [] }],
    }));
  };

  const moveCourse = (courseId: string, direction: -1 | 1) => {
    mutateMenu((current) => {
      const index = current.courses.findIndex((course) => course.id === courseId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.courses.length) return current;
      const courses = [...current.courses];
      [courses[index], courses[target]] = [courses[target], courses[index]];
      return { ...current, courses };
    });
  };

  const removeCourse = (course: MenuCourse) => {
    if (course.entries.length > 0) {
      const confirmed = window.confirm(
        `Gang „${course.title}“ mit ${course.entries.length} Rezept(en) wirklich entfernen?`,
      );
      if (!confirmed) return;
    }
    const next: Menu = {
      ...menu,
      courses: menu.courses.filter((entry) => entry.id !== course.id),
    };
    putMenu(next);
    void removeUnreferencedMenuPhotos(menu.id, next);
  };

  const addRecipeToCourse = (courseId: string, recipeId: string) => {
    const source = recipesById.get(recipeId);
    if (!source) return;
    const entry: MenuEntry = {
      id: newMenuEntryId(),
      recipeId,
      portions: source.servings,
      compilerSelection: hasCompiler(source) ? defaultCompilerSelection(source) : undefined,
      includedSubRecipes: [],
    };
    updateCourse(courseId, (course) => ({ ...course, entries: [...course.entries, entry] }));
    setPickerCourseId(null);
  };

  const updateEntry = (courseId: string, entryId: string, next: MenuEntry) => {
    updateCourse(courseId, (course) => ({
      ...course,
      entries: course.entries.map((entry) => (entry.id === entryId ? next : entry)),
    }));
  };

  const moveEntry = (courseId: string, entryId: string, direction: -1 | 1) => {
    updateCourse(courseId, (course) => {
      const index = course.entries.findIndex((entry) => entry.id === entryId);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= course.entries.length) return course;
      const entries = [...course.entries];
      [entries[index], entries[target]] = [entries[target], entries[index]];
      return { ...course, entries };
    });
  };

  const moveEntryToCourse = (fromCourseId: string, entryId: string, toCourseId: string) => {
    if (fromCourseId === toCourseId) return;
    mutateMenu((current) => {
      const entry = current.courses
        .find((course) => course.id === fromCourseId)
        ?.entries.find((item) => item.id === entryId);
      if (!entry) return current;
      return {
        ...current,
        courses: current.courses.map((course) => {
          if (course.id === fromCourseId) {
            return { ...course, entries: course.entries.filter((item) => item.id !== entryId) };
          }
          if (course.id === toCourseId) {
            return { ...course, entries: [...course.entries, entry] };
          }
          return course;
        }),
      };
    });
  };

  const removeEntry = (courseId: string, entryId: string) => {
    const next: Menu = {
      ...menu,
      courses: menu.courses.map((course) =>
        course.id === courseId
          ? { ...course, entries: course.entries.filter((entry) => entry.id !== entryId) }
          : course,
      ),
    };
    putMenu(next);
    void removeUnreferencedMenuPhotos(menu.id, next);
  };

  const changeAssistantCount = (delta: number) => {
    mutateMenu((current) => {
      const next = clampMenuAssistantCount(current.assistantCount + delta);
      const validRoleIds = new Set([
        'chef',
        ...Array.from({ length: next }, (_, index) => `assist-${index + 1}`),
      ]);
      const assignments = Object.fromEntries(
        Object.entries(current.taskAssignments).filter(([, roleId]) => validRoleIds.has(roleId)),
      );
      const roleComments = Object.fromEntries(
        Object.entries(current.roleComments ?? {}).filter(([roleId]) => validRoleIds.has(roleId)),
      );
      const roleNames = Object.fromEntries(
        Object.entries(current.roleNames ?? {}).filter(([roleId]) => validRoleIds.has(roleId)),
      );
      return {
        ...current,
        assistantCount: next,
        taskAssignments: assignments,
        roleComments,
        roleNames,
      };
    });
  };

  const assignTask = (taskKey: string, roleId: string) => {
    mutateMenu((current) => ({
      ...current,
      taskAssignments: { ...current.taskAssignments, [taskKey]: roleId },
    }));
  };

  const resetAssignments = () => {
    mutateMenu((current) => ({ ...current, taskAssignments: {} }));
  };

  const setTaskComment = (taskKey: string, comment: string) => {
    mutateMenu((current) => {
      const next = { ...(current.taskComments ?? {}) };
      if (comment) {
        next[taskKey] = comment;
      } else {
        delete next[taskKey];
      }
      return { ...current, taskComments: next };
    });
  };

  const setRoleComment = (roleId: string, comment: string) => {
    mutateMenu((current) => {
      const next = { ...(current.roleComments ?? {}) };
      if (comment) {
        next[roleId] = comment;
      } else {
        delete next[roleId];
      }
      return { ...current, roleComments: next };
    });
  };

  const setRoleName = (roleId: string, name: string) => {
    mutateMenu((current) => ({
      ...current,
      roleNames: { ...(current.roleNames ?? {}), [roleId]: name },
    }));
  };

  const addGuest = () => {
    mutateMenu((current) => ({
      ...current,
      guests: [...(current.guests ?? []), { id: newMenuGuestId(), name: '' }],
    }));
  };

  const updateGuest = (guestId: string, patch: Partial<MenuGuest>) => {
    mutateMenu((current) => ({
      ...current,
      guests: (current.guests ?? []).map((guest) =>
        guest.id === guestId ? { ...guest, ...patch } : guest,
      ),
    }));
  };

  const toggleGuestDiet = (guest: MenuGuest, flag: DietFlagKey) => {
    const currentFlags = guest.dietFlags ?? [];
    const nextFlags = currentFlags.includes(flag)
      ? currentFlags.filter((item) => item !== flag)
      : [...currentFlags, flag];
    updateGuest(guest.id, { dietFlags: nextFlags.length > 0 ? nextFlags : undefined });
  };

  const toggleGuestAllergen = (guest: MenuGuest, allergenId: string) => {
    const currentIds = guest.allergenIds ?? [];
    const nextIds = currentIds.includes(allergenId)
      ? currentIds.filter((item) => item !== allergenId)
      : [...currentIds, allergenId];
    updateGuest(guest.id, { allergenIds: nextIds.length > 0 ? nextIds : undefined });
  };

  const removeGuest = (guest: MenuGuest) => {
    const used = menu.courses.some((course) =>
      course.entries.some((entry) =>
        (entry.customizations ?? []).some((customization) => customization.guestId === guest.id),
      ),
    );
    if (used) {
      const confirmed = window.confirm(
        `Gast „${guest.name.trim() || 'Gast'}“ ist in Anpassungen verwendet. Wirklich entfernen? Die persönlichen Anpassungen dieses Gastes werden mit entfernt.`,
      );
      if (!confirmed) return;
    }
    mutateMenu((current) => ({
      ...current,
      guests: (current.guests ?? []).filter((item) => item.id !== guest.id),
      courses: current.courses.map((course) => ({
        ...course,
        entries: course.entries.map((entry) => ({
          ...entry,
          customizations: entry.customizations
            ? entry.customizations.filter((customization) => customization.guestId !== guest.id)
            : entry.customizations,
        })),
      })),
    }));
  };

  const menuGuests = menu.guests ?? [];
  const missingStandard = STANDARD_MENU_COURSES.filter(
    (standard) => !menu.courses.some((course) => course.title === standard),
  );
  const hasAssignments = Object.keys(menu.taskAssignments).length > 0;

  return (
    <div className="page page-menu">
      <BackLink to="/menue">Zu den Menüs</BackLink>

      <header className="page-heading menu-page-heading">
        <span className="eyebrow">Menü</span>
        <input
          className="input menu-name-input"
          value={menu.name}
          onChange={(event) => mutateMenu((current) => ({ ...current, name: event.target.value }))}
          aria-label="Menüname"
        />
        <p>
          Stelle Gänge und Rezepte zusammen. Der globale Zeitplan plant alle Aufgaben rückwärts ab dem
          Servierzeitpunkt.
        </p>
      </header>

      <section className="card menu-guests-card" aria-labelledby="menu-guests-heading">
        <div className="section-head">
          <div>
            <h2 id="menu-guests-heading">Gäste &amp; Essgewohnheiten</h2>
            <p className="fine-print">
              Personen einmal pro Menü anlegen. Allergene und Ernährungsweisen gelten für alle Gänge und werden pro
              Gericht auf Unverträglichkeiten geprüft.
            </p>
          </div>
          <button type="button" className="button button-small button-soft" onClick={addGuest}>
            <PlusIcon width={16} height={16} />
            Gast hinzufügen
          </button>
        </div>
        {menuGuests.length === 0 ? (
          <p className="fine-print">Noch keine Gäste. Lege Personen an, um Anpassungen und Vorlieben zu pflegen.</p>
        ) : (
          <div className="menu-guest-list">
            {menuGuests.map((guest) => {
              const conflicts = guestConflictSummary.get(guest.id) ?? [];
              return (
                <div className="menu-guest-card" key={guest.id}>
                  <div className="menu-customization-head">
                    <label className="field">
                      <span>Person / Gast</span>
                      <input
                        className="input"
                        value={guest.name}
                        placeholder="z. B. Anna"
                        onChange={(event) => updateGuest(guest.id, { name: event.target.value })}
                      />
                    </label>
                    <button
                      type="button"
                      className="button button-small button-ghost"
                      onClick={() => removeGuest(guest)}
                    >
                      Entfernen
                    </button>
                  </div>
                  <div className="menu-guest-preferences">
                    <span className="fine-print">Ernährungsweisen</span>
                    <div className="tag-row">
                      {DIET_FLAG_ORDER.map((flag) => (
                        <label className="check-row" key={flag}>
                          <input
                            type="checkbox"
                            checked={(guest.dietFlags ?? []).includes(flag)}
                            onChange={() => toggleGuestDiet(guest, flag)}
                          />
                          <span>{dietFlagLabels[flag]}</span>
                        </label>
                      ))}
                    </div>
                    <span className="fine-print">Allergene</span>
                    {allergens.length === 0 ? (
                      <span className="fine-print">Keine Allergene in der Datenbank vorhanden.</span>
                    ) : (
                      <div className="menu-guest-allergens">
                        {allergens.map((allergen) => (
                          <label className="check-row" key={allergen.id}>
                            <input
                              type="checkbox"
                              checked={(guest.allergenIds ?? []).includes(allergen.id)}
                              onChange={() => toggleGuestAllergen(guest, allergen.id)}
                            />
                            <span>{allergen.name}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                  {conflicts.length > 0 ? (
                    <div className="info-box menu-conflict-warning" role="alert">
                      <strong>Hinweise für {guest.name.trim() || 'Gast'}:</strong>
                      <ul className="menu-dish-label-list">
                        {conflicts.map((item, index) => (
                          <li key={`${item.recipeTitle}-${index}`}>
                            {item.courseTitle} · {item.recipeTitle}: {item.warnings.join(' · ')}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card menu-settings-card" aria-labelledby="menu-settings-heading">
        <div className="assistant-setup-row">
          <div>
            <h2 id="menu-settings-heading">Servierzeitpunkt</h2>
            <p className="fine-print">
              Optional als Uhrzeit für die Anzeige. Die Zeitleiste rechnet immer relativ zum Servieren.
            </p>
          </div>
          <div className="menu-serve-row">
            <label className="field">
              <span>Servieren um</span>
              <input
                className="input"
                type="time"
                value={menu.serveAt ?? ''}
                onChange={(event) =>
                  mutateMenu((current) => ({ ...current, serveAt: event.target.value || undefined }))
                }
              />
            </label>
            {menu.serveAt ? (
              <button
                type="button"
                className="button button-small button-ghost"
                onClick={() => mutateMenu((current) => ({ ...current, serveAt: undefined }))}
              >
                Uhrzeit entfernen
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="menu-courses-heading">
        <div className="section-head">
          <div>
            <h2 id="menu-courses-heading">Gänge und Rezepte</h2>
            <p className="section-note">
              Füge Standardgänge oder eigene Gänge hinzu und wähle Rezepte aus dem Katalog.
            </p>
          </div>
          <span className="section-count">{menu.courses.length} Gänge</span>
        </div>

        <div className="menu-course-add-row">
          {missingStandard.map((standard) => (
            <button
              key={standard}
              type="button"
              className="chip-button"
              onClick={() => addCourse(standard, false)}
            >
              <PlusIcon width={15} height={15} />
              {standard}
            </button>
          ))}
          <form
            className="menu-custom-course-form"
            onSubmit={(event) => {
              event.preventDefault();
              addCourse(customCourseName, true);
              setCustomCourseName('');
            }}
          >
            <input
              className="input"
              placeholder="Eigener Gang"
              value={customCourseName}
              onChange={(event) => setCustomCourseName(event.target.value)}
              aria-label="Name für eigenen Gang"
            />
            <button type="submit" className="button button-small button-ghost" disabled={!customCourseName.trim()}>
              Gang hinzufügen
            </button>
          </form>
        </div>

        {menu.courses.length === 0 ? (
          <p className="empty-note">Noch keine Gänge. Füge einen Standardgang oder einen eigenen Gang hinzu.</p>
        ) : null}

        <div className="menu-course-list">
          {menu.courses.map((course, courseIndex) => (
            <article className="card menu-course" key={course.id}>
              <div className="menu-course-head">
                <input
                  className="input menu-course-title"
                  value={course.title}
                  onChange={(event) =>
                    updateCourse(course.id, (current) => ({ ...current, title: event.target.value }))
                  }
                  aria-label={`Gangname ${course.title}`}
                />
                <div className="menu-course-actions">
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => moveCourse(course.id, -1)}
                    disabled={courseIndex === 0}
                    aria-label="Gang nach oben"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => moveCourse(course.id, 1)}
                    disabled={courseIndex === menu.courses.length - 1}
                    aria-label="Gang nach unten"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => setPickerCourseId(pickerCourseId === course.id ? null : course.id)}
                  >
                    <PlusIcon width={16} height={16} />
                    Rezept
                  </button>
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => removeCourse(course)}
                  >
                    Gang entfernen
                  </button>
                </div>
              </div>

              {pickerCourseId === course.id ? (
                <div className="menu-entry-picker">
                  <CatalogRecipePicker
                    recipes={pickerRecipes}
                    onPick={(recipeId) => addRecipeToCourse(course.id, recipeId)}
                  />
                  <button
                    type="button"
                    className="button button-small button-ghost"
                    onClick={() => setPickerCourseId(null)}
                  >
                    Auswahl schließen
                  </button>
                </div>
              ) : null}

              {course.entries.length === 0 ? (
                <p className="fine-print">Noch keine Rezepte in diesem Gang.</p>
              ) : (
                <ul className="menu-entry-list">
                  {course.entries.map((entry, entryIndex) => {
                    const source = recipesById.get(entry.recipeId);
                    const expanded = expandedEntryId === entry.id;
                    const otherCourses = menu.courses.filter((item) => item.id !== course.id);
                    const resolvedEntryRecipe = source ? resolveMenuRecipe(source, recipesById, entry) : undefined;
                    const entryGuests = menu.guests ?? [];
                    const entryLabels =
                      source && resolvedEntryRecipe
                        ? (entry.customizations ?? [])
                            .map((customization) => {
                              const guestRecipe = resolveMenuCustomizationRecipe(source, recipesById, entry, customization);
                              const options = { source, entrySelection: entry.compilerSelection };
                              return {
                                id: customization.id,
                                label: menuCustomizationLabel(customization, guestRecipe, entryGuests, options),
                                warnings: entryGuests.find((guest) => guest.id === customization.guestId)
                                  ? menuGuestWarnings(
                                      entryGuests.find((guest) => guest.id === customization.guestId)!,
                                      guestRecipe,
                                      customization.omitIngredientIds ?? [],
                                      allergens,
                                    )
                                  : [],
                              };
                            })
                            .filter((item) => item.label.length > 0)
                        : [];
                    return (
                      <li className="menu-entry" key={entry.id}>
                        <div className="menu-entry-head">
                          <div className="menu-entry-copy">
                            <strong>{source ? source.title : `Unbekanntes Rezept (${entry.recipeId})`}</strong>
                            <span className="fine-print">
                              {source ? `${source.totalMinutes} Min. · ${source.servings} Basisportionen` : 'Rezept fehlt'}
                            </span>
                          </div>
                          <div className="menu-entry-actions">
                            <div className="stepper stepper-small">
                              <button
                                type="button"
                                className="stepper-button"
                                onClick={() =>
                                  updateEntry(course.id, entry.id, {
                                    ...entry,
                                    portions: Math.max(1, entry.portions - 1),
                                  })
                                }
                                disabled={entry.portions <= 1}
                                aria-label="Portionen verringern"
                              >
                                <MinusIcon width={15} height={15} />
                              </button>
                              <span className="stepper-value" aria-label={`${entry.portions} Portionen`}>
                                {entry.portions}
                              </span>
                              <button
                                type="button"
                                className="stepper-button"
                                onClick={() =>
                                  updateEntry(course.id, entry.id, {
                                    ...entry,
                                    portions: Math.min(24, entry.portions + 1),
                                  })
                                }
                                disabled={entry.portions >= 24}
                                aria-label="Portionen erhöhen"
                              >
                                <PlusIcon width={15} height={15} />
                              </button>
                            </div>
                            <button
                              type="button"
                              className="button button-small button-ghost"
                              onClick={() => moveEntry(course.id, entry.id, -1)}
                              disabled={entryIndex === 0}
                              aria-label="Rezept nach oben"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              className="button button-small button-ghost"
                              onClick={() => moveEntry(course.id, entry.id, 1)}
                              disabled={entryIndex === course.entries.length - 1}
                              aria-label="Rezept nach unten"
                            >
                              ↓
                            </button>
                            {source ? (
                              <button
                                type="button"
                                className="button button-small button-ghost"
                                onClick={() => setExpandedEntryId(expanded ? null : entry.id)}
                              >
                                {expanded ? 'Details schließen' : 'Einstellungen & Anpassungen'}
                              </button>
                            ) : null}
                            {otherCourses.length > 0 ? (
                              <select
                                className="select select-small"
                                value=""
                                onChange={(event) => {
                                  if (event.target.value) moveEntryToCourse(course.id, entry.id, event.target.value);
                                }}
                                aria-label="In anderen Gang verschieben"
                              >
                                <option value="">Verschieben nach ...</option>
                                {otherCourses.map((target) => (
                                  <option key={target.id} value={target.id}>
                                    {target.title}
                                  </option>
                                ))}
                              </select>
                            ) : null}
                            <button
                              type="button"
                              className="button button-small button-ghost"
                              onClick={() => removeEntry(course.id, entry.id)}
                            >
                              Entfernen
                            </button>
                          </div>
                        </div>
                        {entryLabels.length > 0 || (entry.photos && entry.photos.length > 0) ? (
                          <div className="menu-dish-labels">
                            {entryLabels.map((item) => (
                              <span className="pill pill-soft menu-dish-label" key={item.id}>
                                Teller-Label: {item.label}
                                {item.warnings.length > 0 ? ` · ${item.warnings.join(' · ')}` : ''}
                              </span>
                            ))}
                            {entry.photos && entry.photos.length > 0 ? (
                              <span className="pill pill-soft">
                                Referenzfotos: {entry.photos.length}
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                        {expanded && source ? (
                          <EntryConfig
                            menuId={menu.id}
                            source={source}
                            entry={entry}
                            guests={entryGuests}
                            allergens={allergens}
                            recipesById={recipesById}
                            onChange={(next) => updateEntry(course.id, entry.id, next)}
                          />
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </article>
          ))}
        </div>
      </section>

      {plan ? (
        <>
          <section className="stat-grid menu-stat-grid" aria-label="Menü-Zeitübersicht">
            <article className="stat-card stat-card-accent">
              <span className="stat-label">
                <TimerIcon width={16} height={16} /> Start vor dem Servieren
              </span>
              <strong>{formatMinutes(plan.startBeforeServeMinutes)}</strong>
              <span className="stat-hint">
                {formatServeOffset(menu.serveAt, -plan.startBeforeServeMinutes)
                  ? `Start um ${formatServeOffset(menu.serveAt, -plan.startBeforeServeMinutes)} Uhr`
                  : 'früheste Aufgabe bis zum Servieren'}
              </span>
            </article>
            <article className="stat-card">
              <span className="stat-label">
                <ClockIcon width={16} height={16} /> Servieren
              </span>
              <strong>{menu.serveAt ? `${menu.serveAt} Uhr` : menuOffsetLabel(0)}</strong>
              <span className="stat-hint">{menu.serveAt ? 'Uhrzeit aus dem Menü' : 'relativer Zeitpunkt'}</span>
            </article>
            <article className="stat-card">
              <span className="stat-label">
                <ChefIcon width={16} height={16} /> Rezepte
              </span>
              <strong>{plan.entries.length}</strong>
              <span className="stat-hint">in {menu.courses.length} Gängen</span>
            </article>
            <article className="stat-card">
              <span className="stat-label">
                <UsersIcon width={16} height={16} /> Aufgaben
              </span>
              <strong>{plan.tasks.length}</strong>
              <span className="stat-hint">{plan.handoffs.length} Übergaben</span>
            </article>
          </section>

          <section className="card assistant-setup-card menu-assistants-card" aria-labelledby="menu-assistants-heading">
            <div className="assistant-setup-row">
              <div>
                <h2 id="menu-assistants-heading">Allein oder im Team</h2>
                <p className="fine-print">
                  Mit Assistenten entstehen zusätzliche Rollen-Spuren über das ganze Menü. Jede Rolle bekommt einen
                  eigenen QR-Code.
                </p>
              </div>
              <div className="stepper">
                <button
                  type="button"
                  className="stepper-button"
                  onClick={() => changeAssistantCount(-1)}
                  aria-label="Weniger Assistenten"
                  disabled={clampMenuAssistantCount(menu.assistantCount) <= 0}
                >
                  <MinusIcon width={18} height={18} />
                </button>
                <span className="stepper-value" aria-live="polite">
                  {clampMenuAssistantCount(menu.assistantCount)}
                </span>
                <button
                  type="button"
                  className="stepper-button"
                  onClick={() => changeAssistantCount(1)}
                  aria-label="Mehr Assistenten"
                  disabled={clampMenuAssistantCount(menu.assistantCount) >= MAX_MENU_ASSISTANTS}
                >
                  <PlusIcon width={18} height={18} />
                </button>
              </div>
            </div>
            <div className="tag-row">
              {plan.roles.map((role) => (
                <span className="pill pill-soft" key={role.id}>
                  {role.name}
                </span>
              ))}
            </div>
            <div className="menu-role-comments">
              {plan.roles.map((role) => {
                const customName = menu.roleNames?.[role.id];
                return (
                  <div className="menu-role-edit" key={role.id}>
                    {role.kind === 'assistant' ? (
                      <label className="field">
                        <span>Name der Assistenz</span>
                        <input
                          className="input"
                          value={customName !== undefined ? customName : role.name}
                          placeholder={role.name}
                          onChange={(event) => setRoleName(role.id, event.target.value)}
                        />
                      </label>
                    ) : null}
                    <label className="field">
                      <span>{role.kind === 'chef' ? 'Kommentar für dich (Chef)' : `Kommentar für ${role.name}`}</span>
                      <textarea
                        className="textarea textarea-small"
                        rows={2}
                        value={menu.roleComments?.[role.id] ?? ''}
                        placeholder={
                          role.kind === 'chef'
                            ? 'Eigene Notiz für die Chef-Rolle'
                            : `Hinweis für ${role.name} – erscheint im QR-Code und in der Rollen-Ansicht`
                        }
                        onChange={(event) => setRoleComment(role.id, event.target.value)}
                      />
                    </label>
                  </div>
                );
              })}
            </div>
            <div className="button-row">
              <Link to={`/menue/${menu.id}/assistenz`} className="button button-soft">
                <QrCodeIcon width={18} height={18} />
                Rollen &amp; QR-Codes
              </Link>
              {chefCode ? (
                <Link
                  to={`/menue/assistenz?d=${encodeURIComponent(chefCode)}`}
                  className="button button-primary"
                >
                  <ChefIcon width={18} height={18} />
                  {clampMenuAssistantCount(menu.assistantCount) === 0
                    ? 'Allein kochen – als Chef starten'
                    : 'Als Chef starten'}
                </Link>
              ) : (
                <span className="fine-print" role="alert">
                  Der Chef-Link ist zu groß für einen QR-Code. Reduziere Rezepte oder Optionen.
                </span>
              )}
            </div>
          </section>

          <section className="section" aria-labelledby="menu-plan-heading">
            <div className="section-head">
              <div>
                <h2 id="menu-plan-heading">Globaler Zeitplan</h2>
                <p className="section-note">
                  Alle Rezepte enden zum Servierzeitpunkt. Aufgaben lassen sich per Ziehen oder Auswahl einer Rolle
                  zuweisen.
                </p>
              </div>
              {hasAssignments ? (
                <button type="button" className="button button-small button-ghost" onClick={resetAssignments}>
                  Zuweisung zurücksetzen
                </button>
              ) : null}
            </div>
            {plan.tasks.length === 0 ? (
              <p className="empty-note">Füge Rezepte in Gänge ein, um den globalen Zeitplan zu sehen.</p>
            ) : (
              <MenuPlanTimeline plan={plan} onAssign={assignTask} onCommentChange={setTaskComment} />
            )}
          </section>

          {plateLabels.length > 0 ? (
            <section className="section menu-plate-labels-section" aria-labelledby="menu-plate-labels-heading">
              <div className="section-head">
                <div>
                  <h2 id="menu-plate-labels-heading">Teller-Labels</h2>
                  <p className="section-note">
                    Angepasste Gerichte für einzelne Personen – zum Ausdrucken, Aufstellen oder Vorlesen.
                  </p>
                </div>
                <button type="button" className="button button-soft" onClick={() => window.print()}>
                  Teller-Labels drucken
                </button>
              </div>
              <div className="menu-plate-labels print-area">
                {plateLabels.map((item) => (
                  <article className="menu-plate-label" key={item.key}>
                    <span className="eyebrow">{item.courseTitle}</span>
                    <strong>{item.person}</strong>
                    <span className="menu-plate-label-recipe">{item.recipeTitle}</span>
                    {item.details ? <span className="menu-plate-label-detail">{item.details}</span> : null}
                    {item.warnings.length > 0 ? (
                      <span className="menu-plate-label-warning">{item.warnings.join(' · ')}</span>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
