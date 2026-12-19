import { Link } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import {
  CONTACT_EMAIL,
  OWNER_CITY,
  OWNER_COUNTRY,
  OWNER_NAME,
  OWNER_POSTAL_CODE,
  OWNER_STREET,
  REPOSITORY_URL,
} from '../lib/legal';

export function ImprintPage() {
  return (
    <div className="page page-legal">
      <BackLink to="/">Zur Startseite</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Rechtliches</span>
        <h1>Impressum</h1>
        <p>Angaben zum Anbieter von Deep Cuisine.</p>
      </header>

      <article className="legal-content">
        <section className="card legal-section" aria-labelledby="imprint-provider">
          <h2 id="imprint-provider">Angaben gemäß § 5 DDG</h2>
          <address className="legal-contact">
            <strong>{OWNER_NAME}</strong>
            <span>{OWNER_STREET}</span>
            <span>
              {OWNER_POSTAL_CODE} {OWNER_CITY}
            </span>
            <span>{OWNER_COUNTRY}</span>
            <span>
              E-Mail: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </span>
          </address>
        </section>

        <section className="card legal-section" aria-labelledby="imprint-project">
          <h2 id="imprint-project">Über dieses Projekt</h2>
          <p>
            Deep Cuisine ist ein privates, nicht kommerzielles Spaß- und Open-Source-Projekt. Es gibt keine Werbung,
            keinen Verkauf, keine Accountpflicht und kein Produkt. Die App dient ausschließlich der Unterhaltung und der
            entspannten Küchenplanung.
          </p>
          <p>
            Es werden keine Daten durch den Betreiber erhoben. Informationen zur Verarbeitung durch den Hosting-Anbieter
            GitHub findest du in der <Link to="/datenschutz">Datenschutzerklärung</Link>.
          </p>
        </section>

        <section className="card legal-section" aria-labelledby="imprint-liability">
          <h2 id="imprint-liability">Haftung und Nutzung auf eigene Gefahr</h2>
          <p>
            Die Nutzung der App und der enthaltenen Rezepte erfolgt auf eigene Gefahr. Für Schäden aller Art, insbesondere
            an Geräten, Personen, Lebensmitteln oder sonstigem Eigentum, wird keine Haftung übernommen.
          </p>
          <p>
            Rezeptangaben zu Zutaten, Mengen, Allergenen, Temperaturen, Garzeiten und Geräten sind unverbindlich. Prüfe
            Lebensmittel, Unverträglichkeiten und die sichere Bedienung deiner Küchengeräte eigenverantwortlich. Alle
            Angaben ohne Gewähr.
          </p>
          <p>
            Die App sowie die Rezeptinhalte, Texte und Bilder wurden mit Unterstützung von KI-Werkzeugen erstellt,
            eingegeben und überarbeitet. Fehler und Unvollständigkeiten sind möglich; es besteht kein Anspruch auf
            Richtigkeit, Vollständigkeit oder Eignung für einen bestimmten Zweck.
          </p>
        </section>

        <section className="card legal-section" aria-labelledby="imprint-license">
          <h2 id="imprint-license">Lizenzen und Quellcode</h2>
          <p>
            Der Quellcode steht unter der MIT-Lizenz (Copyright © 2026 Daniel Balster). Rezeptinhalte, Texte und Medien
            stehen unter der Lizenz Creative Commons Namensnennung 4.0 International (CC BY 4.0), © Daniel Balster, soweit
            nicht anders angegeben.
          </p>
          <p>Die Lizenzen und die Liste der verwendeten Drittanbieter-Software findest du im Repository:</p>
          <ul className="legal-link-list">
            <li>
              <a href={REPOSITORY_URL} target="_blank" rel="noreferrer">
                Quellcode auf GitHub
              </a>
            </li>
            <li>
              <a href={`${REPOSITORY_URL}/blob/main/LICENSE`} target="_blank" rel="noreferrer">
                MIT-Lizenz (LICENSE)
              </a>
            </li>
            <li>
              <a href={`${REPOSITORY_URL}/blob/main/LICENSES/CC-BY-4.0.txt`} target="_blank" rel="noreferrer">
                CC BY 4.0 (LICENSES/CC-BY-4.0.txt)
              </a>
            </li>
            <li>
              <a href={`${REPOSITORY_URL}/blob/main/THIRD_PARTY_NOTICES.md`} target="_blank" rel="noreferrer">
                Drittanbieter-Hinweise (THIRD_PARTY_NOTICES.md)
              </a>
            </li>
          </ul>
        </section>

        <section className="card legal-section" aria-labelledby="imprint-links">
          <h2 id="imprint-links">Haftung für Links</h2>
          <p>
            Diese App enthält Links zu externen Websites, insbesondere zu GitHub. Für deren Inhalte sind die jeweiligen
            Betreiber verantwortlich; auf diese Inhalte besteht kein Einfluss.
          </p>
        </section>
      </article>
    </div>
  );
}
