import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { AssistantQrScanner } from '../components/AssistantQrScanner';
import { AssistantRoleView } from '../components/AssistantRoleView';
import { QrCodeIcon, ScanIcon } from '../components/Icons';
import {
  applyRolePlan,
  buildAssistantPlan,
  resolveAssistantRecipe,
} from '../lib/assistants';
import {
  decodeAssistantPayload,
  extractAssistantCode,
  payloadHash,
} from '../lib/assistantPayload';
import {
  hasCompiler,
  isCompilerSelectionReady,
  resolveCompilerSelection,
} from '../lib/foodCompiler';
import { useEquipmentCatalog, useRecipes } from '../lib/useRecipes';
import { useProcessings } from '../lib/useProcessings';

function JoinScreen({ onOpen }: { onOpen: (code: string) => void }) {
  const [manualInput, setManualInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleDetected = useCallback(
    (value: string) => {
      setError(null);
      const code = extractAssistantCode(value);
      if (!code) {
        setError('Der gescannte QR-Code enthält keine gültigen Assistenz-Daten.');
        return;
      }
      const decoded = decodeAssistantPayload(code);
      if (!decoded.ok) {
        setError(decoded.error);
        return;
      }
      onOpen(code);
    },
    [onOpen],
  );

  const submitManual = () => {
    setError(null);
    const code = extractAssistantCode(manualInput);
    if (!code) {
      setError('Bitte füge einen QR-Link oder Assistenten-Code ein.');
      return;
    }
    const decoded = decodeAssistantPayload(code);
    if (!decoded.ok) {
      setError(decoded.error);
      return;
    }
    onOpen(code);
  };

  return (
    <div className="page page-assistant-join">
      <BackLink to="/">Zur Startseite</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Assistenz</span>
        <h1>Als Assistenz beitreten</h1>
        <p>
          Scanne den QR-Code deiner Rolle vom Bildschirm des Chef-Geräts. Du bekommst genau deinen Teil des Rezepts
          mit Aufgaben, Zutaten und Zeitplan.
        </p>
      </header>

      <section className="card assistant-join-card" aria-labelledby="assistant-scan-heading">
        <div className="section-head">
          <h2 id="assistant-scan-heading">QR-Code scannen</h2>
          <span className="pill pill-soft">
            <ScanIcon width={15} height={15} />
            Kamera
          </span>
        </div>
        <AssistantQrScanner onDetected={handleDetected} />
        {error ? (
          <p className="info-box" role="alert">
            {error}
          </p>
        ) : null}
      </section>

      <section className="card assistant-join-card" aria-labelledby="assistant-manual-heading">
        <div className="section-head">
          <h2 id="assistant-manual-heading">Oder Link einfügen</h2>
          <span className="pill pill-soft">
            <QrCodeIcon width={15} height={15} />
            Fallback
          </span>
        </div>
        <p className="fine-print">
          Wenn dein Browser das Scannen im App-Fenster nicht unterstützt, scanne den QR-Code mit der Kamera-App
          deines Telefons. Alternativ kannst du den Link oder Code hier einfügen.
        </p>
        <label className="field">
          <span>Assistenz-Link oder Code</span>
          <textarea
            className="textarea"
            value={manualInput}
            onChange={(event) => setManualInput(event.target.value)}
            rows={3}
            placeholder="https://.../kochcraft/#/assistenz?d=..."
          />
        </label>
        <div className="button-row">
          <button type="button" className="button button-primary" onClick={submitManual}>
            Assistenz öffnen
          </button>
          <Link to="/" className="button button-ghost">
            Zur Startseite
          </Link>
        </div>
      </section>
    </div>
  );
}

function AssistantRoleLoader({ code }: { code: string }) {
  const catalogData = useEquipmentCatalog();
  const processings = useProcessings();
  const { recipes, loading: recipesLoading } = useRecipes();
  const decoded = useMemo(() => decodeAssistantPayload(code), [code]);

  const payload = decoded.ok ? decoded.payload : null;
  const hash = useMemo(() => payloadHash(code), [code]);

  const source = useMemo(() => {
    if (!payload || !recipes) return undefined;
    return recipes.find((recipe) => recipe.id === payload.scenario.recipeId);
  }, [payload, recipes]);

  const recipesById = useMemo(
    () => new Map((recipes ?? []).map((recipe) => [recipe.id, recipe])),
    [recipes],
  );

  const resolved = useMemo(() => {
    if (!source || !payload) return undefined;
    return resolveAssistantRecipe(source, recipesById, payload.scenario);
  }, [source, payload, recipesById]);

  const plan = useMemo(() => {
    if (!resolved || !payload || !catalogData) return null;
    const base = buildAssistantPlan({
      recipe: resolved,
      catalog: catalogData.equipment,
      processings,
      scenario: payload.scenario,
    });
    const ingredientNames = new Map(resolved.ingredients.map((ingredient) => [ingredient.id, ingredient.name]));
    return applyRolePlan(base, payload.roles, ingredientNames);
  }, [resolved, payload, catalogData, processings]);

  if (!decoded.ok) {
    return (
      <div className="page">
        <BackLink to="/assistenz">Zum Scanner</BackLink>
        <h1>QR-Code ungültig</h1>
        <p>{decoded.error}</p>
        <div className="button-row">
          <Link to="/assistenz" className="button button-primary">
            Anderen Code scannen
          </Link>
          <Link to="/" className="button button-ghost">
            Zur Startseite
          </Link>
        </div>
      </div>
    );
  }

  if (!payload) return null;

  if (recipesLoading || !catalogData || !recipes) {
    return (
      <div className="page">
        <p className="status-note">Assistenz wird vorbereitet ...</p>
      </div>
    );
  }

  if (!source) {
    return (
      <div className="page">
        <BackLink to="/assistenz">Zum Scanner</BackLink>
        <h1>Rezept nicht gefunden</h1>
        <p>Das Rezept aus dem QR-Code ist in dieser App-Version nicht vorhanden.</p>
      </div>
    );
  }

  if (hasCompiler(source)) {
    const selection = resolveCompilerSelection(source, payload.scenario.compilerSelection);
    if (!isCompilerSelectionReady(source, selection)) {
      return (
        <div className="page">
          <BackLink to="/assistenz">Zum Scanner</BackLink>
          <h1>Auswahl unvollständig</h1>
          <p>Der QR-Code enthält keine vollständige Auswahl für dieses Compiler-Rezept.</p>
        </div>
      );
    }
  }

  if (!resolved || !plan) {
    return (
      <div className="page">
        <p className="status-note">Assistenz wird vorbereitet ...</p>
      </div>
    );
  }

  const payloadRole = payload.roles.find((role) => role.id === payload.roleId);
  const isChef = payloadRole?.kind === 'chef' || payload.roleId === 'chef';
  const sessionKey = `${payload.roleId}:${hash}`;

  return (
    <AssistantRoleView
      plan={plan}
      recipe={resolved}
      catalog={catalogData.equipment}
      roleId={payload.roleId}
      sessionKey={sessionKey}
      scenarioHash={hash}
      backTo={isChef ? `/rezept/${resolved.id}/assistenz` : '/'}
      backLabel={isChef ? 'Zur Assistenz-Übersicht' : 'Zur Startseite'}
    />
  );
}

export function AssistantJoinPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const code = searchParams.get('d') ?? '';
  if (!code) {
    return <JoinScreen onOpen={(nextCode) => setSearchParams({ d: nextCode })} />;
  }
  return <AssistantRoleLoader code={code} />;
}
