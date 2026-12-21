import { useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { REPOSITORY_URL } from '../lib/legal';
import { assetUrl } from '../lib/recipes';
import { useTheme } from '../lib/useTheme';
import { ChefIcon, EditIcon, HistoryIcon, MoonIcon, QrCodeIcon, ScanIcon, SettingsIcon, SunIcon, WarningIcon } from './Icons';
import { SettingsDialog } from './SettingsDialog';

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="brand-group">
            <Link to="/" className="brand" aria-label="Kochcraft – Startseite">
              <img src={assetUrl('icons/icon.svg')} alt="" className="brand-mark" width={38} height={38} />
              <span className="brand-text">
                <span className="brand-name">Kochcraft</span>
                <span className="brand-tagline">Entspannt kochen</span>
              </span>
            </Link>
            <button
              type="button"
              className="brand-warning"
              aria-label="Achtung: diese Seite ist nur für mich, nicht für Sie gedacht. Nicht nutzen!"
              title="Achtung: diese Seite ist nur für mich, nicht für Sie gedacht. Nicht nutzen!"
              onClick={() =>
                window.alert('Achtung: diese Seite ist nur für mich, nicht für Sie gedacht. Nicht nutzen!')
              }
            >
              <WarningIcon width={24} height={24} />
            </button>
          </div>
          <div className="header-actions">
            <Link
              to="/verlauf"
              className="icon-button"
              aria-label="Kochverlauf öffnen"
              title="Kochverlauf"
            >
              <HistoryIcon />
            </Link>
            <Link
              to="/menue"
              className="icon-button"
              aria-label="Menüs planen"
              title="Menüs"
            >
              <ChefIcon />
            </Link>
            <Link
              to="/editor"
              className="icon-button"
              aria-label="Rezept-Editor öffnen"
              title="Rezept-Editor"
            >
              <EditIcon />
            </Link>
            <button
              type="button"
              className="icon-button"
              aria-label="Einstellungen öffnen"
              title="Einstellungen"
              aria-expanded={settingsOpen}
              onClick={() => setSettingsOpen(true)}
            >
              <SettingsIcon />
            </button>
            <Link
              to="/assistenz"
              className="icon-button"
              aria-label="Als Assistenz beitreten"
              title="Assistenz"
            >
              <ScanIcon />
            </Link>
            <Link
              to="/installieren"
              className="icon-button"
              aria-label="App installieren und teilen"
              title="Installieren & teilen"
            >
              <QrCodeIcon />
            </Link>
            <button
              type="button"
              className="icon-button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Zum hellen Design wechseln' : 'Zum dunklen Design wechseln'}
              title={theme === 'dark' ? 'Helles Design' : 'Dunkles Design'}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
        </div>
      </header>
      <main className={isHome ? 'app-main' : 'app-main app-main-sub'}>{children}</main>
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <footer className="app-footer">
        <div className="app-footer-inner">
          <span className="app-footer-note">
            © 2026 Daniel Balster · Privates Spaßprojekt, Nutzung auf eigene Gefahr
          </span>
          <nav className="app-footer-links" aria-label="Rechtliches und Quellcode">
            <Link to="/impressum">Impressum</Link>
            <Link to="/datenschutz">Datenschutz</Link>
            <a href={REPOSITORY_URL} target="_blank" rel="noreferrer">
              Quellcode &amp; Lizenzen
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="back-link">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M19 12H5M11 18l-6-6 6-6" />
      </svg>
      <span>{children}</span>
    </Link>
  );
}
