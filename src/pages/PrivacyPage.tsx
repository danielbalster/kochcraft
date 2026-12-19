import { Link } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import {
  CONTACT_EMAIL,
  GITHUB_PRIVACY_URL,
  OWNER_CITY,
  OWNER_COUNTRY,
  OWNER_NAME,
  OWNER_POSTAL_CODE,
  OWNER_STREET,
  REPOSITORY_URL,
} from '../lib/legal';

export function PrivacyPage() {
  return (
    <div className="page page-legal">
      <BackLink to="/">Zur Startseite</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Rechtliches</span>
        <h1>Datenschutzerklärung</h1>
        <p>Wie Deep Cuisine mit Daten umgeht – kurz gesagt: Der Betreiber erhebt keine Daten.</p>
      </header>

      <article className="legal-content">
        <section className="card legal-section" aria-labelledby="privacy-controller">
          <h2 id="privacy-controller">Verantwortlicher</h2>
          <p>Verantwortlich für die App im Sinne der Datenschutz-Grundverordnung (DSGVO) ist:</p>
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

        <section className="card legal-section" aria-labelledby="privacy-summary">
          <h2 id="privacy-summary">Kurzfassung</h2>
          <ul>
            <li>
              Deep Cuisine ist eine statische Web-App ohne Benutzerkonten, Anmeldung, Formulare, Werbung, Tracking und
              Analyse.
            </li>
            <li>
              Der Betreiber erhebt und verarbeitet keine personenbezogenen Daten und betreibt keinen eigenen Server.
            </li>
            <li>
              Die App speichert Einstellungen, Fortschritt und Rezeptentwürfe ausschließlich lokal in deinem Browser.
            </li>
            <li>
              Beim Abruf der App fallen beim Hosting-Anbieter GitHub technisch notwendige Verbindungsdaten an. Auf diese
              Verarbeitung hat der Betreiber keinen Einfluss.
            </li>
          </ul>
        </section>

        <section className="card legal-section" aria-labelledby="privacy-hosting">
          <h2 id="privacy-hosting">Hosting über GitHub Pages</h2>
          <p>
            Deep Cuisine wird als statische Website über GitHub Pages bereitgestellt. Anbieter ist die GitHub, Inc. (ein
            Unternehmen der Microsoft-Gruppe), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA.
          </p>
          <p>
            Beim Aufruf der App verarbeitet GitHub technisch notwendige Verbindungsdaten. Dazu können insbesondere deine
            IP-Adresse, Datum und Uhrzeit des Zugriffs, die aufgerufene Adresse, Browser- und Betriebssysteminformationen
            sowie gegebenenfalls die zuvor besuchte Seite gehören. GitHub verarbeitet diese Daten, um die Website
            auszuliefern und ihre Sicherheit und Verfügbarkeit zu gewährleisten. Eine Verarbeitung in Drittländern,
            insbesondere in den USA, ist möglich.
          </p>
          <p>
            Der Betreiber hat keinen eigenen Server und keinen Zugriff auf diese Verbindungsdaten. Rechtsgrundlage für die
            Bereitstellung und Absicherung der Website ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse). Weitere
            Informationen findest du in der{' '}
            <a href={GITHUB_PRIVACY_URL} target="_blank" rel="noreferrer">
              Datenschutzerklärung von GitHub
            </a>
            .
          </p>
          <p>Die App selbst setzt keine Cookies ein.</p>
        </section>

        <section className="card legal-section" aria-labelledby="privacy-local">
          <h2 id="privacy-local">Lokale Speicherung im Browser</h2>
          <p>
            Die App speichert Daten ausschließlich lokal auf deinem Gerät, damit die gewünschten Funktionen nutzbar sind:
          </p>
          <ul>
            <li>
              Im <code>localStorage</code> wird die Auswahl des hellen oder dunklen Designs zwischengespeichert.
            </li>
            <li>
              In der IndexedDB-Datenbank <code>deepcuisine</code> werden Einstellungen, dein Fortschritt je Rezept sowie
              im Rezept-Editor angelegte Entwürfe und Bilder gespeichert.
            </li>
            <li>
              Ein Service Worker speichert Programmdateien, Rezepte und Bilder im Browser-Cache, damit die App offline
              funktioniert.
            </li>
          </ul>
          <p>
            Diese Daten verlassen dein Gerät nicht und werden nicht an den Betreiber oder Dritte übertragen. Der Betreiber
            kann sie nicht einsehen. Rechtsgrundlage für die Speicherung auf deinem Gerät ist § 25 Abs. 2 Nr. 2 TDDDG, da
            die Speicherung für die von dir gewünschte Funktion unbedingt erforderlich ist.
          </p>
          <p>
            Du kannst die gespeicherten Daten jederzeit löschen, indem du die Websitedaten bzw. den Browser-Cache für
            diese Seite in deinen Browsereinstellungen entfernst. Einzelne Entwürfe kannst du auch im Rezept-Editor
            löschen.
          </p>
        </section>

        <section className="card legal-section" aria-labelledby="privacy-device">
          <h2 id="privacy-device">Benachrichtigungen und Gerätefunktionen</h2>
          <p>
            Wenn du Benachrichtigungen aktivierst, fragt der Browser nach deiner Erlaubnis. Die Benachrichtigungen werden
            lokal auf deinem Gerät durch die App erzeugt; es gibt keinen Push-Server und keine Übertragung an den
            Betreiber. Die Erlaubnis kannst du in den Browsereinstellungen jederzeit widerrufen.
          </p>
          <p>
            Während des Kochmodus kann die App über die Screen Wake Lock API anfordern, dass das Display eingeschaltet
            bleibt, und für Timer Signale über Audio und Vibration ausgeben. Auch dabei werden keine Daten an den
            Betreiber übertragen.
          </p>
        </section>

        <section className="card legal-section" aria-labelledby="privacy-third-parties">
          <h2 id="privacy-third-parties">Keine Weitergabe, keine KI-Verarbeitung zur Laufzeit</h2>
          <p>
            Die App bindet keine externen Schriftarten, Skripte oder Analyse-, Werbe- oder Trackingdienste ein. Zur
            Laufzeit werden keine personenbezogenen Daten an den Betreiber, an KI-Dienste oder an sonstige Dritte
            übermittelt.
          </p>
          <p>
            Die App enthält Links zum Quellcode-Repository auf GitHub. Beim Anklicken dieser Links gelten die
            Datenschutzbestimmungen von GitHub.
          </p>
          <p>
            Die App und die Rezeptinhalte wurden mit Unterstützung von KI-Werkzeugen erstellt und überarbeitet. Dies
            betrifft die Entwicklung und die Inhalte, nicht die Verarbeitung von Nutzungsdaten zur Laufzeit.
          </p>
        </section>

        <section className="card legal-section" aria-labelledby="privacy-rights">
          <h2 id="privacy-rights">Deine Rechte</h2>
          <p>
            Da der Betreiber keine personenbezogenen Daten erhebt oder speichert, liegen beim Betreiber in der Regel keine
            Daten über dich vor. Dir stehen nach der DSGVO dennoch die Rechte auf Auskunft (Art. 15), Berichtigung
            (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und
            Widerspruch (Art. 21) zu. Soweit eine Verarbeitung durch GitHub betroffen ist, wende dich bitte an GitHub.
          </p>
          <p>
            Außerdem hast du das Recht, dich bei einer Datenschutzaufsichtsbehörde zu beschweren (Art. 77 DSGVO),
            beispielsweise bei der für den Betreiber zuständigen Aufsichtsbehörde in Nordrhein-Westfalen.
          </p>
          <p>
            Bei Fragen zum Datenschutz erreichst du den Betreiber unter{' '}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </p>
        </section>

        <section className="card legal-section" aria-labelledby="privacy-updates">
          <h2 id="privacy-updates">Aktualität</h2>
          <p>
            Diese Datenschutzerklärung wird angepasst, wenn sich die App oder die eingesetzten Dienste ändern. Es gilt die
            jeweils hier abrufbare Fassung. Stand: Dezember 2026.
          </p>
          <p>
            Siehe auch das <Link to="/impressum">Impressum</Link> und die{' '}
            <a href={REPOSITORY_URL} target="_blank" rel="noreferrer">
              Quellcode- und Lizenzhinweise auf GitHub
            </a>
            .
          </p>
        </section>
      </article>
    </div>
  );
}
