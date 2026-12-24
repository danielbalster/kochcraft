import { useState } from 'react';
import { BackLink } from '../components/AppShell';
import { ColoringArt } from '../components/ColoringArt';
import { PrinterIcon } from '../components/Icons';
import {
  coloringTemplates,
  findColoringTemplate,
  type ColoringTemplateId,
} from '../lib/coloringTemplates';

export function ColoringPage() {
  const [selectedId, setSelectedId] = useState<ColoringTemplateId>(coloringTemplates[0].id);
  const selected = findColoringTemplate(selectedId);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="page page-coloring">
      <BackLink to="/">Zur Startseite</BackLink>

      <header className="page-heading">
        <span className="eyebrow">Für Kinder</span>
        <h1>Malvorlagen zum Ausdrucken</h1>
        <p>
          Wähle ein typisches Gericht aus, drucke die weiße Seite mit den schwarzen Umrissen aus und male sie bunt
          aus. Die Vorlagen enthalten keinen Text und eignen sich für Buntstifte, Filzstifte und Wasserfarben.
        </p>
      </header>

      <div className="coloring-layout">
        <section className="coloring-chooser section" aria-labelledby="coloring-chooser-heading">
          <div className="section-head">
            <h2 id="coloring-chooser-heading">Gericht wählen</h2>
            <span className="section-count">{coloringTemplates.length} Vorlagen</span>
          </div>
          <div className="coloring-grid" role="group" aria-label="Malvorlagen">
            {coloringTemplates.map((template) => {
              const active = template.id === selected.id;
              return (
                <button
                  key={template.id}
                  type="button"
                  className={`coloring-card${active ? ' coloring-card-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => setSelectedId(template.id)}
                >
                  <span className="coloring-thumb" aria-hidden="true">
                    <ColoringArt template={template} className="coloring-svg" />
                  </span>
                  <span className="coloring-card-name">{template.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="coloring-preview section" aria-labelledby="coloring-preview-heading">
          <div className="section-head">
            <h2 id="coloring-preview-heading">Vorschau</h2>
            <span className="section-count">{selected.name}</span>
          </div>
          <div className="print-area coloring-sheet">
            <ColoringArt template={selected} className="coloring-sheet-art" />
          </div>
          <p className="coloring-description">{selected.description}</p>
          <button type="button" className="button button-primary button-large" onClick={handlePrint}>
            <PrinterIcon width={20} height={20} />
            An Drucker senden
          </button>
          <p className="fine-print coloring-print-hint">
            Im Druckdialog erscheint nur die ausgewählte Vorlage auf einem weißen Blatt – ohne Text und ohne
            Bedienelemente.
          </p>
        </section>
      </div>
    </div>
  );
}
