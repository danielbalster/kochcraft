import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { AssistantQrScanner } from '../components/AssistantQrScanner';
import { MenuRoleView } from '../components/MenuRoleView';
import { QrCodeIcon, ScanIcon } from '../components/Icons';
import {
  buildMenuPlan,
  applyMenuRolePlan,
  menuFromScenario,
} from '../lib/menus';
import {
  decodeMenuPayload,
  extractMenuCode,
} from '../lib/menuPayload';
import { payloadHash } from '../lib/assistantPayload';
import { useEquipmentCatalog, useRecipes } from '../lib/useRecipes';
import { useProcessings } from '../lib/useProcessings';
import { useEditorDatabase } from '../lib/useEditorDatabase';

function JoinScreen({ onOpen }: { onOpen: (code: string) => void }) {
  const [manualInput, setManualInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleDetected = useCallback(
    (value: string) => {
      setError(null);
      const code = extractMenuCode(value);
      if (!code) {
        setError('Der gescannte QR-Code enthält keine gültigen Menü-Daten.');
        return;
      }
      const decoded = decodeMenuPayload(code);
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
    const code = extractMenuCode(manualInput);
    if (!code) {
      setError('Bitte füge einen QR-Link oder Menü-Code ein.');
      return;
    }
    const decoded = decodeMenuPayload(code);
    if (!decoded.ok) {
      setError(decoded.error);
      return;
    }
    onOpen(code);
  };

  return (
    <div className="page page-assistant-join">
      <BackLink to="/menue">Zu den Menüs</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Menü-Assistenz</span>
        <h1>Als Assistenz ans Menü beitreten</h1>
        <p>
          Scanne den QR-Code deiner Rolle vom Bildschirm des Chef-Geräts. Du bekommst genau deinen Teil des Menüs
          mit Aufgaben, Zutaten, Zeitplan und Servierzeitpunkt.
        </p>
      </header>

      <section className="card assistant-join-card" aria-labelledby="menu-scan-heading">
        <div className="section-head">
          <h2 id="menu-scan-heading">QR-Code scannen</h2>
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

      <section className="card assistant-join-card" aria-labelledby="menu-manual-heading">
        <div className="section-head">
          <h2 id="menu-manual-heading">Oder Link einfügen</h2>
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
          <span>Menü-Link oder Code</span>
          <textarea
            className="textarea"
            value={manualInput}
            onChange={(event) => setManualInput(event.target.value)}
            rows={3}
            placeholder="https://.../kochcraft/#/menue/assistenz?d=..."
          />
        </label>
        <div className="button-row">
          <button type="button" className="button button-primary" onClick={submitManual}>
            Menü öffnen
          </button>
          <Link to="/menue" className="button button-ghost">
            Zu den Menüs
          </Link>
        </div>
      </section>
    </div>
  );
}

function MenuRoleLoader({ code }: { code: string }) {
  const catalogData = useEquipmentCatalog();
  const processings = useProcessings();
  const editorDb = useEditorDatabase();
  const allergens = useMemo(() => editorDb.database?.allergens ?? [], [editorDb.database]);
  const { recipes, loading: recipesLoading } = useRecipes();
  const decoded = useMemo(() => decodeMenuPayload(code), [code]);
  const payload = decoded.ok ? decoded.payload : null;
  const hash = useMemo(() => payloadHash(code), [code]);

  const recipesById = useMemo(
    () => new Map((recipes ?? []).map((recipe) => [recipe.id, recipe])),
    [recipes],
  );

  const missingRecipes = useMemo(() => {
    if (!payload) return [];
    const missing: string[] = [];
    for (const course of payload.scenario.courses) {
      for (const entry of course.entries) {
        if (!recipesById.has(entry.recipeId) && !missing.includes(entry.recipeId)) {
          missing.push(entry.recipeId);
        }
      }
    }
    return missing;
  }, [payload, recipesById]);

  const plan = useMemo(() => {
    if (!payload || !recipes || !catalogData || missingRecipes.length > 0) return null;
    const menu = menuFromScenario(payload.scenario);
    const base = buildMenuPlan({
      menu,
      recipesById,
      catalog: catalogData.equipment,
      processings,
      allergens,
    });
    return applyMenuRolePlan(base, payload.roles);
  }, [payload, recipes, catalogData, missingRecipes, recipesById, processings, allergens]);

  if (!decoded.ok) {
    return (
      <div className="page">
        <BackLink to="/menue/assistenz">Zum Scanner</BackLink>
        <h1>QR-Code ungültig</h1>
        <p>{decoded.error}</p>
        <div className="button-row">
          <Link to="/menue/assistenz" className="button button-primary">
            Anderen Code scannen
          </Link>
          <Link to="/menue" className="button button-ghost">
            Zu den Menüs
          </Link>
        </div>
      </div>
    );
  }

  if (!payload) return null;

  if (recipesLoading || !catalogData || !recipes) {
    return (
      <div className="page">
        <p className="status-note">Menü wird vorbereitet ...</p>
      </div>
    );
  }

  if (missingRecipes.length > 0) {
    return (
      <div className="page">
        <BackLink to="/menue/assistenz">Zum Scanner</BackLink>
        <h1>Rezept nicht gefunden</h1>
        <p>
          Folgende Rezepte aus dem QR-Code sind in dieser App-Version nicht vorhanden:{' '}
          {missingRecipes.join(', ')}.
        </p>
        <Link to="/menue" className="button button-primary">
          Zu den Menüs
        </Link>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="page">
        <p className="status-note">Menü wird vorbereitet ...</p>
      </div>
    );
  }

  if (!plan.roles.some((role) => role.id === payload.roleId)) {
    return (
      <div className="page">
        <BackLink to="/menue/assistenz">Zum Scanner</BackLink>
        <h1>Rolle nicht gefunden</h1>
        <p>Die Rolle aus dem QR-Code ist im Menüplan nicht enthalten.</p>
        <Link to="/menue/assistenz" className="button button-primary">
          Anderen Code scannen
        </Link>
      </div>
    );
  }

  const sessionKey = `${payload.roleId}:${hash}`;

  return (
    <MenuRoleView
      plan={plan}
      catalog={catalogData.equipment}
      roleId={payload.roleId}
      sessionKey={sessionKey}
      scenarioHash={hash}
      backTo="/menue"
      backLabel="Zu den Menüs"
    />
  );
}

export function MenuJoinPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const code = searchParams.get('d') ?? '';
  if (!code) {
    return <JoinScreen onOpen={(nextCode) => setSearchParams({ d: nextCode })} />;
  }
  return <MenuRoleLoader code={code} />;
}
