import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { RefIcon, useCatalogRefs } from '../components/CatalogRef';
import { ChefIcon, ClockIcon, MinusIcon, PlusIcon, QrCodeIcon, UsersIcon } from '../components/Icons';
import {
  MAX_MENU_ASSISTANTS,
  buildMenuPlan,
  clampMenuAssistantCount,
  menuCustomizationLabel,
  menuRoleTasks,
  menuRoleTotalMinutes,
  menuTimeLabel,
} from '../lib/menus';
import {
  buildMenuLink,
  createMenuPayload,
  encodeMenuPayload,
} from '../lib/menuPayload';
import { qrSvgDataUri } from '../lib/qr';
import { formatMinutes, getIngredient } from '../lib/recipes';
import { useEquipmentCatalog, useRecipes } from '../lib/useRecipes';
import { useMenus } from '../lib/useMenus';
import { useProcessings } from '../lib/useProcessings';
import { useEditorDatabase } from '../lib/useEditorDatabase';

interface QrEntry {
  roleId: string;
  name: string;
  code: string;
  link: string;
  image?: string;
  error?: string;
}

export function MenuAssistantsPage() {
  const { id } = useParams();
  const { menus, loading, putMenu } = useMenus();
  const { recipes, loading: recipesLoading } = useRecipes();
  const catalogData = useEquipmentCatalog();
  const processings = useProcessings();
  const editorDb = useEditorDatabase();
  const allergens = useMemo(() => editorDb.database?.allergens ?? [], [editorDb.database]);
  const refs = useCatalogRefs();
  const [fullscreenRole, setFullscreenRole] = useState<string | null>(null);

  const menu = menus?.find((item) => item.id === id);
  const recipesById = useMemo(
    () => new Map((recipes ?? []).map((recipe) => [recipe.id, recipe])),
    [recipes],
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

  const qrEntries = useMemo<QrEntry[]>(() => {
    if (!plan) return [];
    const baseUrl = `${window.location.origin}${import.meta.env.BASE_URL}`;
    return plan.roles.map((role) => {
      try {
        const payload = createMenuPayload(plan, role.id);
        const code = encodeMenuPayload(payload);
        const link = buildMenuLink(code, baseUrl);
        return {
          roleId: role.id,
          name: role.name,
          code,
          link,
          image: qrSvgDataUri(link, { pixelSize: 280, label: `QR-Code für ${role.name}` }),
        };
      } catch {
        return {
          roleId: role.id,
          name: role.name,
          code: '',
          link: '',
          error: 'Der QR-Code für diese Rolle ist zu groß. Reduziere Rezepte, Optionen oder die Assistentenzahl.',
        };
      }
    });
  }, [plan]);

  if (loading || recipesLoading || !catalogData) {
    return (
      <div className="page">
        <p className="status-note">Menü-Assistenzplanung wird geladen ...</p>
      </div>
    );
  }

  if (!menu) {
    return (
      <div className="page">
        <BackLink to="/menue">Zu den Menüs</BackLink>
        <h1>Menü nicht gefunden</h1>
        <p>Dieses Menü ist lokal nicht vorhanden.</p>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="page">
        <p className="status-note">Menü-Assistenzplanung wird vorbereitet ...</p>
      </div>
    );
  }

  const assistantCount = clampMenuAssistantCount(menu.assistantCount);

  const changeCount = (delta: number) => {
    const next = clampMenuAssistantCount(assistantCount + delta);
    const validRoleIds = new Set([
      'chef',
      ...Array.from({ length: next }, (_, index) => `assist-${index + 1}`),
    ]);
    putMenu({
      ...menu,
      assistantCount: next,
      taskAssignments: Object.fromEntries(
        Object.entries(menu.taskAssignments).filter(([, roleId]) => validRoleIds.has(roleId)),
      ),
      roleComments: Object.fromEntries(
        Object.entries(menu.roleComments ?? {}).filter(([roleId]) => validRoleIds.has(roleId)),
      ),
      roleNames: Object.fromEntries(
        Object.entries(menu.roleNames ?? {}).filter(([roleId]) => validRoleIds.has(roleId)),
      ),
    });
  };

  const setRoleComment = (roleId: string, comment: string) => {
    const next = { ...(menu.roleComments ?? {}) };
    if (comment) {
      next[roleId] = comment;
    } else {
      delete next[roleId];
    }
    putMenu({ ...menu, roleComments: next });
  };

  const setRoleName = (roleId: string, name: string) => {
    putMenu({ ...menu, roleNames: { ...(menu.roleNames ?? {}), [roleId]: name } });
  };

  const activeEntry = fullscreenRole ? qrEntries.find((entry) => entry.roleId === fullscreenRole) : undefined;

  return (
    <div className="page page-assistants page-menu-assistants">
      <BackLink to={`/menue/${menu.id}`}>Zurück zum Menü</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Menü-Assistenz</span>
        <h1>Menü im Team kochen</h1>
        <p>
          Teile „{menu.name}“ über alle Gänge in Küchenrollen auf. Jede Rolle bekommt einen eigenen QR-Code mit
          ihren Aufgaben, Zutaten und ihrem Zeitplan – ohne Abgleich zwischen den Geräten.
        </p>
      </header>

      <section className="card assistant-setup-card" aria-labelledby="menu-assistant-count-heading">
        <div className="assistant-setup-row">
          <div>
            <h2 id="menu-assistant-count-heading">Anzahl Assistenten</h2>
            <p className="fine-print">
              Du kochst als Chef mit. Zusätzliche Personen übernehmen Vorbereitung und parallele Aufgaben über das
              ganze Menü.
            </p>
          </div>
          <div className="stepper">
            <button
              type="button"
              className="stepper-button"
              onClick={() => changeCount(-1)}
              aria-label="Weniger Assistenten"
              disabled={assistantCount <= 0}
            >
              <MinusIcon width={18} height={18} />
            </button>
            <span className="stepper-value" aria-live="polite">
              {assistantCount}
            </span>
            <button
              type="button"
              className="stepper-button"
              onClick={() => changeCount(1)}
              aria-label="Mehr Assistenten"
              disabled={assistantCount >= MAX_MENU_ASSISTANTS}
            >
              <PlusIcon width={18} height={18} />
            </button>
          </div>
        </div>

        <div className="tag-row">
          <span className="pill pill-mandatory">{plan.roles[0]?.name ?? 'Chef'} (Du)</span>
          {plan.roles.slice(1).map((role) => (
            <span className="pill pill-soft" key={role.id}>
              {role.name}
            </span>
          ))}
          <span className="pill pill-soft">{plan.entries.length} Rezepte</span>
          <span className="pill pill-soft">{plan.handoffs.length} Übergaben</span>
        </div>

        <div className="info-box">
          <strong>So läuft es ab:</strong> Jeder scannt den QR-Code seiner Rolle mit dem Handy oder in der App unter
          „Menü-Assistenz“. Jedes Gerät startet mit einem eigenen START-Knopf. Abhängigkeiten werden mit
          „Geliefert“ lokal bestätigt, weil alle in derselben Küche stehen.
        </div>
      </section>

      <section className="section" aria-labelledby="menu-assistant-roles-heading">
        <div className="section-head">
          <h2 id="menu-assistant-roles-heading">Rollen und QR-Codes</h2>
          <span className="section-count">{plan.roles.length} Rollen</span>
        </div>
        <div className="assistant-role-grid">
          {plan.roles.map((role) => {
            const entry = qrEntries.find((item) => item.roleId === role.id);
            const tasks = menuRoleTasks(plan, role.id);
            const entryIds = new Set(tasks.map((task) => task.entryId));
            const dishLabels = plan.entries
              .filter((planEntry) => entryIds.has(planEntry.id))
              .flatMap((planEntry) =>
                planEntry.customizations
                  .map((customization) => {
                    const recipe = customization.guestId
                      ? planEntry.guestRecipes?.[customization.guestId] ?? planEntry.recipe
                      : planEntry.recipe;
                    return {
                      key: `${planEntry.id}:${customization.id}`,
                      label: menuCustomizationLabel(customization, recipe, plan.guests, {
                        source: planEntry.sourceRecipe,
                        entrySelection: planEntry.compilerSelection,
                      }),
                    };
                  })
                  .filter((item) => item.label.length > 0),
              );
            return (
              <article className="card assistant-role-card" key={role.id}>
                {entry?.error ? (
                  <p className="info-box" role="alert">
                    {entry.error}
                  </p>
                ) : entry?.image ? (
                  <div className="assistant-qr-frame">
                    <img src={entry.image} alt={`QR-Code für ${role.name}`} width={240} height={240} />
                  </div>
                ) : null}
                <div className="assistant-role-card-head">
                  <span className="assistant-role-icon" aria-hidden="true">
                    {role.kind === 'chef' ? <ChefIcon width={20} height={20} /> : <UsersIcon width={20} height={20} />}
                  </span>
                  <div>
                    <span className="eyebrow">{role.kind === 'chef' ? 'Chef' : 'Assistenz'}</span>
                    <h3>{role.name}</h3>
                  </div>
                </div>
                <div className="meta-row">
                  <span>
                    <ClockIcon width={15} height={15} />
                    {formatMinutes(menuRoleTotalMinutes(plan, role.id))}
                  </span>
                  <span>{tasks.length} Aufgaben</span>
                </div>
                {role.kind === 'assistant' ? (
                  <label className="field">
                    <span>Name der Assistenz</span>
                    <input
                      className="input"
                      value={
                        menu.roleNames && Object.prototype.hasOwnProperty.call(menu.roleNames, role.id)
                          ? menu.roleNames[role.id]
                          : role.name
                      }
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
                    placeholder="Eigene Notiz – erscheint im QR-Code und in der Rollen-Ansicht"
                    onChange={(event) => setRoleComment(role.id, event.target.value)}
                  />
                </label>
                {dishLabels.length > 0 ? (
                  <div className="menu-dish-labels">
                    {dishLabels.map((item) => (
                      <span className="pill pill-soft menu-dish-label" key={item.key}>
                        Teller-Label: {item.label}
                      </span>
                    ))}
                  </div>
                ) : null}
                <ul className="assistant-role-task-list">
                  {tasks.slice(0, 5).map((task) => {
                    const entry = plan.entries.find((item) => item.id === task.entryId);
                    const taskRecipe = entry?.recipe;
                    const taskImages = [
                      ...task.equipmentIds.map((equipmentId) => refs.equipmentImage(equipmentId)),
                      ...task.ingredientIds.map((ingredientId) => {
                        const ingredient = taskRecipe ? getIngredient(taskRecipe, ingredientId) : undefined;
                        return ingredient ? refs.ingredientImage(ingredient) : undefined;
                      }),
                    ].filter((image): image is string => Boolean(image));
                    return (
                      <li key={task.key}>
                        <span className="assistant-role-task-title">
                          {taskImages.slice(0, 3).map((image, index) => (
                            <RefIcon key={index} image={image} />
                          ))}
                          {task.title}
                        </span>
                        <span className="fine-print">
                          {menuTimeLabel(task.startOffsetMinutes, plan.serveAt)}
                        </span>
                      </li>
                    );
                  })}
                  {tasks.length > 5 ? <li className="fine-print">und {tasks.length - 5} weitere ...</li> : null}
                  {tasks.length === 0 ? <li className="fine-print">Keine Aufgaben zugeordnet.</li> : null}
                </ul>
                <div className="button-row">
                  {entry?.code ? (
                    <>
                      <button
                        type="button"
                        className="button button-small button-primary"
                        onClick={() => setFullscreenRole(role.id)}
                      >
                        <QrCodeIcon width={16} height={16} />
                        Groß anzeigen
                      </button>
                      <Link
                        to={`/menue/assistenz?d=${encodeURIComponent(entry.code)}`}
                        className="button button-small button-ghost"
                      >
                        Hier öffnen
                      </Link>
                    </>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {activeEntry ? (
        <div
          className="qr-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`QR-Code für ${activeEntry.name}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setFullscreenRole(null);
          }}
        >
          <div className="qr-overlay-card">
            <span className="eyebrow">Menü-Rolle</span>
            <h2>{activeEntry.name}</h2>
            {activeEntry.image ? (
              <div className="assistant-qr-frame assistant-qr-frame-large">
                <img src={activeEntry.image} alt={`QR-Code für ${activeEntry.name}`} />
              </div>
            ) : (
              <p className="info-box">{activeEntry.error}</p>
            )}
            <p className="fine-print">
              Mit der Handy-Kamera scannen oder in Kochcraft unter „Menü-Assistenz“ den Scanner öffnen.
            </p>
            <button type="button" className="button button-primary" onClick={() => setFullscreenRole(null)}>
              Schließen
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
