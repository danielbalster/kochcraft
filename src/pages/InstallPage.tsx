import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { CheckIcon, DownloadIcon, QrCodeIcon } from '../components/Icons';
import {
  INSTALL_PAGE_URL,
  INSTALL_POSTER_ASSET,
  INSTALL_QR_ASSET,
  detectPlatform,
  isStandaloneDisplay,
  promptInstall,
  useInstallState,
  type InstallOutcome,
} from '../lib/install';
import { assetUrl } from '../lib/recipes';

export function InstallPage() {
  const installState = useInstallState();
  const [outcome, setOutcome] = useState<InstallOutcome | null>(null);
  const platform = detectPlatform();
  const standalone = isStandaloneDisplay();
  const installed = standalone || installState.installed;

  const handleInstall = async () => {
    const result = await promptInstall();
    if (result !== 'unavailable') {
      setOutcome(result);
    }
  };

  const platformHint =
    platform === 'ios'
      ? 'Auf iPhone und iPad erfolgt die Installation über Safari. Scanne den QR-Code mit der Kamera und folge der Anleitung unten.'
      : platform === 'android'
        ? 'Öffne Deep Cuisine in Chrome und tippe auf „App installieren“ – oder folge der Anleitung unten.'
        : 'Auf dem Desktop findest du die Installation im Browser-Menü oder in der Adressleiste.';

  return (
    <div className="page page-install">
      <BackLink to="/">Zur Startseite</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Installation &amp; Teilen</span>
        <h1>Deep Cuisine als App installieren</h1>
        <p>
          Installiere Deep Cuisine auf deinem Smartphone oder Tablet. Danach startet die App vom Startbildschirm wie
          eine eigene Anwendung – mit Offline-Zugriff auf Rezepte und Kochmodus.
        </p>
      </header>

      {installed ? (
        <section className="install-success" role="status">
          <span className="finish-badge" aria-hidden="true">
            <CheckIcon width={28} height={28} />
          </span>
          <div>
            <strong>Deep Cuisine ist als App installiert.</strong>
            <span>Du kannst die App direkt vom Startbildschirm öffnen.</span>
          </div>
          <Link to="/" className="button button-primary">
            Zur App
          </Link>
        </section>
      ) : (
        <section className="card install-action-card" aria-labelledby="install-action-heading">
          <div className="install-action-copy">
            <h2 id="install-action-heading">Direkt installieren</h2>
            <p>
              Wenn dein Browser die Installation anbietet, startest du sie hier mit einem Tipp. Die Anleitung für
              Android und iPhone findest du immer direkt darunter.
            </p>
          </div>
          <div className="install-action-buttons">
            {installState.canInstall ? (
              <button type="button" className="button button-primary" onClick={handleInstall}>
                <DownloadIcon width={18} height={18} />
                App installieren
              </button>
            ) : null}
            <Link to="/" className="button button-ghost">
              App öffnen
            </Link>
          </div>
          {outcome === 'accepted' ? (
            <p className="install-note" role="status">
              Die Installation wurde gestartet. Bestätige den Dialog auf deinem Gerät – danach findest du Deep Cuisine
              auf dem Startbildschirm.
            </p>
          ) : null}
          {outcome === 'dismissed' ? (
            <p className="install-note" role="status">
              Die Installation wurde abgebrochen. Du kannst sie jederzeit über die Anleitung unten starten.
            </p>
          ) : null}
          {!installState.canInstall ? <p className="install-hint">{platformHint}</p> : null}
        </section>
      )}

      <div className="install-grid">
        <section className="card install-qr-card" aria-labelledby="install-qr-heading">
          <div className="section-head">
            <h2 id="install-qr-heading">QR-Code scannen</h2>
            <span className="pill pill-soft">Zum Teilen</span>
          </div>
          <div className="install-qr-frame">
            <img src={assetUrl(INSTALL_QR_ASSET)} alt="QR-Code zur Installation von Deep Cuisine" />
          </div>
          <p>
            Scanne den Code mit der Kamera eines anderen Geräts. Die Installationsseite öffnet sich direkt im Browser
            und führt durch die Installation.
          </p>
          <code className="install-url">{INSTALL_PAGE_URL}</code>
          <div className="button-row">
            <a
              className="button button-ghost"
              href={assetUrl(INSTALL_POSTER_ASSET)}
              target="_blank"
              rel="noreferrer"
            >
              Druckvorlage öffnen
            </a>
            <a
              className="button button-soft"
              href={assetUrl(INSTALL_QR_ASSET)}
              download="deepcuisine-install-qr.svg"
            >
              <QrCodeIcon width={17} height={17} />
              QR-Code speichern
            </a>
          </div>
        </section>

        <section className="card install-guide-card" aria-labelledby="install-guide-heading">
          <h2 id="install-guide-heading">Installationsschritte</h2>

          <div className={`install-platform${platform === 'android' ? ' install-platform-active' : ''}`}>
            <div className="install-platform-head">
              <h3>Android (Chrome)</h3>
              {platform === 'android' ? <span className="pill pill-soft">Dein Gerät</span> : null}
            </div>
            <ol>
              <li>QR-Code mit der Kamera scannen und die Seite öffnen.</li>
              <li>
                Oben auf „App installieren“ tippen oder das Chrome-Menü mit den drei Punkten öffnen.
              </li>
              <li>„App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen und bestätigen.</li>
            </ol>
          </div>

          <div className={`install-platform${platform === 'ios' ? ' install-platform-active' : ''}`}>
            <div className="install-platform-head">
              <h3>iPhone &amp; iPad (Safari)</h3>
              {platform === 'ios' ? <span className="pill pill-soft">Dein Gerät</span> : null}
            </div>
            <ol>
              <li>QR-Code mit der Kamera scannen – die Seite öffnet sich in Safari.</li>
              <li>Auf das Teilen-Symbol tippen.</li>
              <li>„Zum Home-Bildschirm“ wählen und „Hinzufügen“ tippen.</li>
            </ol>
            <p>
              Auf iPhone und iPad ist Safari für die Installation erforderlich. Öffnet sich die Seite in einem anderen
              Browser, öffne die Adresse in Safari.
            </p>
          </div>

          <p className="fine-print">
            Nach der Installation öffnet sich Deep Cuisine im eigenen App-Fenster. Die App funktioniert anschließend
            auch ohne Netzwerk.
          </p>
        </section>
      </div>
    </div>
  );
}
