import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { CompilerNotice } from '../components/CompilerNotice';
import { EquipmentTag, RefIcon, useCatalogRefs } from '../components/CatalogRef';
import { StepTestChecklist } from '../components/StepTestChecklist';
import { StarRating } from '../components/StarRating';
import { BellIcon, CheckIcon, ClockIcon, PlusIcon, TimerIcon } from '../components/Icons';
import { playAlertTone, primeAudio } from '../lib/audio';
import {
  createRecipeHistoryEntry,
  historyItemRating,
  newCookingHistoryId,
  useCookingHistory,
} from '../lib/cookingHistory';
import { notificationsSupported, notify, requestNotificationPermission } from '../lib/notifications';
import {
  assetUrl,
  equipmentName,
  formatClock,
  formatMinutes,
  getIngredient,
  getSelectedEquipment,
  ingredientAmountLabel,
  resolveRecipePhases,
  resolveRecipeSteps,
} from '../lib/recipes';
import type { CookingProgress, ResolvedStep, RunningTimer } from '../lib/types';
import { useEquipment } from '../lib/useRecipes';
import { useFlowRecipe } from '../lib/useFlowRecipe';
import { useWakeLock } from '../lib/useWakeLock';

function createInitialCooking(steps: ResolvedStep[]): CookingProgress {
  const first = steps[0];
  const timed = first?.durationMinutes !== undefined && !first.backgroundTimer;
  return {
    stepIndex: 0,
    stepTimerEndsAt: timed ? Date.now() + (first.durationMinutes ?? 0) * 60000 : undefined,
    stepTimerAlerted: false,
    backgroundTimers: [],
    finished: steps.length === 0,
    checkedTestIds: [],
  };
}

function advanceCooking(
  cooking: CookingProgress,
  steps: ResolvedStep[],
  nextIndex: number,
  historyEntryId?: string,
): CookingProgress {
  if (nextIndex >= steps.length) {
    return {
      ...cooking,
      stepIndex: steps.length,
      stepTimerEndsAt: undefined,
      stepTimerAlerted: false,
      checkedTestIds: [],
      finished: true,
      historyEntryId: historyEntryId ?? cooking.historyEntryId,
    };
  }
  const next = steps[nextIndex];
  const timed = next?.durationMinutes !== undefined && !next.backgroundTimer;
  return {
    ...cooking,
    stepIndex: nextIndex,
    stepTimerEndsAt: timed ? Date.now() + (next.durationMinutes ?? 0) * 60000 : undefined,
    stepTimerAlerted: false,
    checkedTestIds: [],
    finished: false,
  };
}

export function CookingPage() {
  const { id } = useParams();
  const catalog = useEquipment();
  const refs = useCatalogRefs();
  const { recipe, state, loaded, update, ready, missingSlots } = useFlowRecipe(id);
  const { entries: historyEntries, recordEntry: recordHistory, setRating: setHistoryRating } =
    useCookingHistory();
  const [now, setNow] = useState(() => Date.now());
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(
    () => (notificationsSupported() ? Notification.permission : 'unsupported'),
  );
  const alertedRef = useRef<Set<string>>(new Set());
  const legacyHistoryRef = useRef<string | null>(null);

  const selectedEquipment = useMemo(
    () => (recipe ? getSelectedEquipment(recipe, state.equipment, catalog ?? []) : []),
    [recipe, state.equipment, catalog],
  );
  const resolvedSteps = useMemo(
    () => (recipe ? resolveRecipeSteps(recipe, selectedEquipment, catalog ?? []) : []),
    [recipe, selectedEquipment, catalog],
  );
  const resolvedPhases = useMemo(
    () => (recipe ? resolveRecipePhases(recipe, selectedEquipment) : []),
    [recipe, selectedEquipment],
  );

  const cooking = state.cooking;
  const portions = recipe ? state.portions ?? recipe.servings : 1;
  const currentStep =
    cooking && !cooking.finished && recipe ? resolvedSteps[cooking.stepIndex] : undefined;
  const currentEndsAt = cooking?.stepTimerEndsAt;
  const currentRemainingMs = currentEndsAt !== undefined ? currentEndsAt - now : null;
  const currentExpired = currentRemainingMs !== null && currentRemainingMs <= 0;
  const backgroundTimers = cooking?.backgroundTimers ?? [];

  useWakeLock(Boolean(recipe && loaded && ready && cooking && (!cooking.finished || backgroundTimers.length > 0)));

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const unlockAudio = () => primeAudio();
    window.addEventListener('pointerdown', unlockAudio);
    return () => window.removeEventListener('pointerdown', unlockAudio);
  }, []);

  useEffect(() => {
    if (!loaded || !ready || !recipe || resolvedSteps.length === 0) return;
    if (cooking) return;
    update((current) => {
      if (current.cooking) return current;
      return { ...current, cooking: createInitialCooking(resolvedSteps) };
    });
  }, [loaded, ready, recipe, cooking, resolvedSteps, update]);

  useEffect(() => {
    if (!loaded || !recipe || !cooking?.finished || cooking.historyEntryId) return;
    if (legacyHistoryRef.current === recipe.id) return;
    legacyHistoryRef.current = recipe.id;
    const entryId = newCookingHistoryId();
    recordHistory(
      createRecipeHistoryEntry({
        id: entryId,
        recipeId: recipe.id,
        title: recipe.title,
        completedAt: Date.now(),
      }),
    );
    update((current) => {
      if (!current.cooking?.finished || current.cooking.historyEntryId) return current;
      return { ...current, cooking: { ...current.cooking, historyEntryId: entryId } };
    });
  }, [loaded, recipe, cooking, recordHistory, update]);

  useEffect(() => {
    if (!cooking || cooking.finished || !currentStep) return;
    const endsAt = cooking.stepTimerEndsAt;
    if (endsAt === undefined || now < endsAt) return;
    if (cooking.stepTimerAlerted) return;
    const key = `step:${cooking.stepIndex}:${endsAt}`;
    if (alertedRef.current.has(key)) return;
    alertedRef.current.add(key);
    update((current) => {
      if (!current.cooking || current.cooking.stepTimerEndsAt !== endsAt || current.cooking.stepTimerAlerted) {
        return current;
      }
      return { ...current, cooking: { ...current.cooking, stepTimerAlerted: true } };
    });
    playAlertTone();
    notify(
      `${currentStep.title}: Zeit ist um`,
      currentStep.alertText ?? 'Du kannst den Schritt jetzt abschließen.',
      `step-${currentStep.id}`,
    );
  }, [now, cooking, currentStep, update]);

  useEffect(() => {
    if (!cooking) return;
    const due = cooking.backgroundTimers.filter((timer) => timer.endsAt <= now && !timer.notified);
    if (due.length === 0) return;
    const toFire = due.filter((timer) => {
      const key = `bg:${timer.id}:${timer.endsAt}`;
      if (alertedRef.current.has(key)) return false;
      alertedRef.current.add(key);
      return true;
    });
    const dueIds = due.map((timer) => timer.id);
    update((current) => {
      if (!current.cooking) return current;
      return {
        ...current,
        cooking: {
          ...current.cooking,
          backgroundTimers: current.cooking.backgroundTimers.map((timer) =>
            dueIds.includes(timer.id) ? { ...timer, notified: true } : timer,
          ),
        },
      };
    });
    if (toFire.length > 0) {
      playAlertTone();
      const timer = toFire[0];
      notify(`${timer.label}: Zeit ist um`, timer.alertText ?? 'Der Timer ist abgelaufen.', `bg-${timer.id}`);
    }
  }, [now, cooking, update]);

  const currentTests = currentStep?.tests ?? [];
  const checkedTestIds = cooking?.checkedTestIds ?? [];
  const testsDone = currentTests.every((test) => checkedTestIds.includes(test.id));

  const toggleTest = (testId: string) => {
    if (!cooking) return;
    update((current) => {
      if (!current.cooking || current.cooking.finished) return current;
      const checked = current.cooking.checkedTestIds ?? [];
      const next = checked.includes(testId)
        ? checked.filter((id) => id !== testId)
        : [...checked, testId];
      return { ...current, cooking: { ...current.cooking, checkedTestIds: next } };
    });
  };

  const confirmCurrentStep = () => {
    primeAudio();
    if (!cooking || !currentStep || !testsDone || !recipe) return;
    const bgDefinition = currentStep.backgroundTimer;
    const willFinish = cooking.stepIndex + 1 >= resolvedSteps.length;
    const historyEntryId = willFinish ? newCookingHistoryId() : undefined;
    if (historyEntryId) {
      recordHistory(
        createRecipeHistoryEntry({
          id: historyEntryId,
          recipeId: recipe.id,
          title: recipe.title,
          completedAt: Date.now(),
        }),
      );
    }
    update((current) => {
      if (!current.cooking || current.cooking.finished) return current;
      let timers = current.cooking.backgroundTimers;
      if (bgDefinition && !timers.some((timer) => timer.id === currentStep.id)) {
        const newTimer: RunningTimer = {
          id: currentStep.id,
          label: bgDefinition.label,
          endsAt: Date.now() + bgDefinition.minutes * 60000,
          alertText: bgDefinition.alertText,
          notified: false,
        };
        timers = [...timers, newTimer];
      }
      return {
        ...current,
        cooking: advanceCooking(
          { ...current.cooking, backgroundTimers: timers },
          resolvedSteps,
          current.cooking.stepIndex + 1,
          historyEntryId,
        ),
      };
    });
  };

  const addMinuteToStep = () => {
    primeAudio();
    update((current) => {
      if (!current.cooking || current.cooking.stepTimerEndsAt === undefined) return current;
      return {
        ...current,
        cooking: {
          ...current.cooking,
          stepTimerEndsAt: current.cooking.stepTimerEndsAt + 60000,
          stepTimerAlerted: false,
        },
      };
    });
  };

  const addMinuteToBackground = (timerId: string) => {
    primeAudio();
    update((current) => {
      if (!current.cooking) return current;
      return {
        ...current,
        cooking: {
          ...current.cooking,
          backgroundTimers: current.cooking.backgroundTimers.map((timer) =>
            timer.id === timerId ? { ...timer, endsAt: timer.endsAt + 60000, notified: false } : timer,
          ),
        },
      };
    });
  };

  const dismissBackground = (timerId: string) => {
    update((current) => {
      if (!current.cooking) return current;
      return {
        ...current,
        cooking: {
          ...current.cooking,
          backgroundTimers: current.cooking.backgroundTimers.filter((timer) => timer.id !== timerId),
        },
      };
    });
  };

  const resetCooking = () => {
    if (!window.confirm('Kochmodus wirklich von vorn starten?')) return;
    primeAudio();
    update((current) => ({ ...current, cooking: createInitialCooking(resolvedSteps) }));
  };

  const enableNotifications = async () => {
    const granted = await requestNotificationPermission();
    setNotificationPermission(granted ? 'granted' : notificationsSupported() ? Notification.permission : 'unsupported');
  };

  if (!loaded) {
    return (
      <div className="page">
        <p className="status-note">Kochmodus wird geladen ...</p>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="page">
        <BackLink to="/">Zur Startseite</BackLink>
        <h1>Rezept nicht gefunden</h1>
      </div>
    );
  }

  if (!ready) {
    return <CompilerNotice recipe={recipe} missingSlots={missingSlots} />;
  }

  if (!cooking) {
    return (
      <div className="page">
        <p className="status-note">Kochmodus wird vorbereitet ...</p>
      </div>
    );
  }

  const renderBackgroundTimers = () => {
    if (backgroundTimers.length === 0) return null;
    return (
      <section className="running-timers" aria-labelledby="running-timers-heading">
        <div className="section-head">
          <h2 id="running-timers-heading">Laufende Timer</h2>
          <span className="section-count">{backgroundTimers.length}</span>
        </div>
        <ul className="running-timer-list">
          {backgroundTimers.map((timer) => {
            const remaining = timer.endsAt - now;
            const expired = remaining <= 0;
            return (
              <li key={timer.id} className={`running-timer${expired ? ' running-timer-expired' : ''}`}>
                <div className="running-timer-main">
                  <span className="running-timer-icon" aria-hidden="true">
                    <TimerIcon width={20} height={20} />
                  </span>
                  <div className="running-timer-copy">
                    <strong>{timer.label}</strong>
                    {expired && timer.alertText ? <span>{timer.alertText}</span> : null}
                  </div>
                  <span className="running-timer-clock" aria-label={`Verbleibende Zeit für ${timer.label}`}>
                    {expired ? 'Zeit um' : formatClock(remaining)}
                  </span>
                </div>
                <div className="running-timer-actions">
                  <button type="button" className="button button-small button-ghost" onClick={() => addMinuteToBackground(timer.id)}>
                    <PlusIcon width={16} height={16} />
                    +1 Min.
                  </button>
                  <button type="button" className="button button-small button-soft" onClick={() => dismissBackground(timer.id)}>
                    <CheckIcon width={16} height={16} />
                    Abhaken
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    );
  };

  if (cooking.finished) {
    const historyEntry = historyEntries.find((entry) => entry.id === cooking.historyEntryId);
    const rating = historyItemRating(historyEntry, recipe.id);
    return (
      <div className="page page-cooking">
        <div className="cooking-topbar">
          <BackLink to={`/rezept/${recipe.id}`}>Zum Rezept</BackLink>
        </div>
        <section className="cooking-finish">
          <div className="finish-badge" aria-hidden="true">
            <CheckIcon width={44} height={44} />
          </div>
          <span className="eyebrow">Kochmodus beendet</span>
          <h1>Fertig gekocht</h1>
          <p>
            {recipe.title} ist fertig – guten Appetit! Du kannst den Kochmodus jederzeit neu starten oder zum Rezept
            zurückkehren.
          </p>
          {recipe.images[0] ? (
            <img
              className="cooking-finish-image"
              src={assetUrl(recipe.images[0])}
              alt={recipe.title}
            />
          ) : null}
          <div className="finish-rating">
            <span className="eyebrow">Bewertung</span>
            <h2>Wie hat es geschmeckt?</h2>
            <StarRating
              value={rating}
              label={`${recipe.title} bewerten`}
              onChange={(value) => {
                if (cooking.historyEntryId) setHistoryRating(cooking.historyEntryId, recipe.id, value);
              }}
            />
            <p className="fine-print">
              {rating > 0
                ? `${rating} von 5 Sternen gespeichert.`
                : 'Tippe auf einen Stern, um das Rezept zu bewerten. Nochmal tippen entfernt die Bewertung.'}
            </p>
          </div>
          <div className="button-row">
            <Link to={`/rezept/${recipe.id}`} className="button button-primary">
              Zurück zum Rezept
            </Link>
            <button type="button" className="button button-ghost" onClick={resetCooking}>
              Kochmodus neu starten
            </button>
          </div>
        </section>
        {renderBackgroundTimers()}
      </div>
    );
  }

  if (!currentStep) {
    return (
      <div className="page">
        <p className="status-note">Nächster Schritt wird vorbereitet ...</p>
      </div>
    );
  }

  const phase = resolvedPhases.find((entry) => entry.id === currentStep.phaseId);
  const stepNumber = cooking.stepIndex + 1;
  const stepCount = resolvedSteps.length;
  const nextStep = resolvedSteps[cooking.stepIndex + 1];
  const variantEquipmentId = currentStep.variantEquipmentId ?? currentStep.flowVariantEquipmentId;
  const variantName = variantEquipmentId
    ? equipmentName(catalog ?? [], variantEquipmentId)
    : null;
  const variantImage = variantEquipmentId ? refs.equipmentImage(variantEquipmentId) : undefined;
  const stepEquipment = (currentStep.equipmentIds ?? []).map((equipmentId) => ({
    id: equipmentId,
    name: equipmentName(catalog ?? [], equipmentId),
  }));
  const stepIngredients = (currentStep.ingredients ?? [])
    .map((use) => {
      const ingredient = getIngredient(recipe, use.id);
      if (!ingredient) return null;
      return {
        id: use.id,
        name: ingredient.name,
        image: refs.ingredientImage(ingredient),
        amount: ingredientAmountLabel(ingredient, recipe.servings, portions),
        form: use.form,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  const stepDurationMs = (currentStep.durationMinutes ?? 0) * 60000;
  const remainingMs = Math.max(0, currentRemainingMs ?? stepDurationMs);
  const timerFraction = stepDurationMs > 0 ? Math.max(0, Math.min(1, remainingMs / stepDurationMs)) : 0;
  const startsBackgroundTimer = Boolean(currentStep.backgroundTimer);
  const hasStepTimer = currentStep.durationMinutes !== undefined && !startsBackgroundTimer;
  const confirmLabel = startsBackgroundTimer
    ? 'Timer starten & weiter'
    : hasStepTimer
      ? 'Schritt erledigt & weiter'
      : 'Erledigt & weiter';

  return (
    <div className="page page-cooking">
      <div className="cooking-topbar">
        <BackLink to={`/rezept/${recipe.id}`}>Zum Rezept</BackLink>
        <div className="cooking-topbar-actions">
          {notificationPermission === 'default' ? (
            <button type="button" className="button button-small button-ghost" onClick={enableNotifications}>
              <BellIcon width={16} height={16} />
              Mitteilungen
            </button>
          ) : null}
          <button type="button" className="button button-small button-ghost" onClick={resetCooking}>
            Neu starten
          </button>
        </div>
      </div>

      <div className="cooking-progress">
        <div className="cooking-progress-head">
          <span className="eyebrow">{phase?.name ?? recipe.title}</span>
          <span className="section-count">
            Schritt {stepNumber} von {stepCount}
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${((stepNumber - 1) / Math.max(stepCount, 1)) * 100}%` }} />
        </div>
      </div>

      <section className="cooking-step" aria-labelledby="cooking-step-title">
        <div className="cooking-step-head">
          <h1 id="cooking-step-title">{currentStep.title}</h1>
          {variantName ? (
            <span className="pill pill-soft">
              <RefIcon image={variantImage} label={variantName} />
              Variante: {variantName}
            </span>
          ) : null}
        </div>
        <p className="cooking-instruction">{currentStep.instruction}</p>
        {currentStep.nextHint ? (
          <p className="cooking-hint">
            <ClockIcon width={16} height={16} />
            {currentStep.nextHint}
          </p>
        ) : null}

        <StepTestChecklist
          tests={currentTests}
          checkedIds={checkedTestIds}
          onToggle={toggleTest}
          interactive
        />

        {stepEquipment.length > 0 || currentStep.equipmentState ? (
          <div className="cooking-detail-grid">
            {stepEquipment.length > 0 ? (
              <div className="cooking-detail-card">
                <span className="detail-label">Geräte</span>
                <div className="tag-row">
                  {stepEquipment.map((item) => (
                    <EquipmentTag key={item.id} id={item.id} name={item.name} />
                  ))}
                </div>
              </div>
            ) : null}
            {currentStep.equipmentState ? (
              <div className="cooking-detail-card">
                <span className="detail-label">Einstellung</span>
                <strong>{currentStep.equipmentState}</strong>
              </div>
            ) : null}
          </div>
        ) : null}

        {stepIngredients.length > 0 ? (
          <div className="cooking-detail-card">
            <span className="detail-label">Zutaten für diesen Schritt</span>
            <ul className="step-ingredient-list">
              {stepIngredients.map((ingredient) => (
                <li key={ingredient.id}>
                  <span className="step-ingredient-name">
                    <RefIcon image={ingredient.image} label={ingredient.name} />
                    {ingredient.name}
                  </span>
                  <span className="step-ingredient-amount">{ingredient.amount}</span>
                  {ingredient.form ? <span className="step-ingredient-form">{ingredient.form}</span> : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {startsBackgroundTimer && currentStep.backgroundTimer ? (
          <div className="concurrent-box">
            <TimerIcon width={22} height={22} />
            <div>
              <strong>Paralleler Timer: {currentStep.backgroundTimer.label}</strong>
              <span>
                Läuft {formatMinutes(currentStep.backgroundTimer.minutes)} im Hintergrund weiter, während du mit dem
                nächsten Schritt beginnst.
              </span>
            </div>
          </div>
        ) : null}

        {hasStepTimer ? (
          <div className={`timer-display${currentExpired ? ' timer-display-expired' : ''}`}>
            <span className="timer-label">{currentExpired ? 'Zeit abgelaufen' : 'Schritt-Timer'}</span>
            <div className="timer-digits" aria-label={`Verbleibende Zeit: ${formatClock(remainingMs)}`}>
              {formatClock(remainingMs)}
            </div>
            <div className="timer-track">
              <div className="timer-fill" style={{ width: `${timerFraction * 100}%` }} />
            </div>
            {currentExpired ? (
              <p className="timer-alert" role="alert">
                {currentStep.alertText ?? 'Die Zeit für diesen Schritt ist um.'}
              </p>
            ) : null}
            <button type="button" className="button button-soft timer-add-button" onClick={addMinuteToStep}>
              <PlusIcon width={18} height={18} />
              1 Minute hinzufügen
            </button>
          </div>
        ) : null}

        <div className="cooking-confirm">
          <button
            type="button"
            className="button button-primary button-large"
            onClick={confirmCurrentStep}
            disabled={currentTests.length > 0 && !testsDone}
          >
            <CheckIcon width={20} height={20} />
            {confirmLabel}
          </button>
          {currentTests.length > 0 && !testsDone ? (
            <span className="step-test-locked-note">
              Bitte zuerst alle Prüfungen bestätigen.
            </span>
          ) : null}
          {nextStep ? <span className="cooking-next">Danach: {nextStep.title}</span> : null}
        </div>
      </section>

      {renderBackgroundTimers()}
    </div>
  );
}
