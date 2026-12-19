import { Link, useParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { DietBadges } from '../components/DietBadges';
import { catalogInfoKindLabel, type CatalogInfoKind } from '../lib/catalogInfo';
import { formatMinutes } from '../lib/recipes';
import { useEditorDatabase } from '../lib/useEditorDatabase';

interface InfoRow {
  label: string;
  value?: string;
}

function InfoGrid({ rows }: { rows: InfoRow[] }) {
  const visibleRows = rows.filter((row) => row.value && row.value.trim().length > 0);
  if (visibleRows.length === 0) {
    return <p className="fine-print">Keine weiteren Angaben in der Datenbank vorhanden.</p>;
  }
  return (
    <dl className="info-definition-list">
      {visibleRows.map((row) => (
        <div className="info-definition-row" key={row.label}>
          <dt>{row.label}</dt>
          <dd>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function decodeRouteId(raw: string | undefined): string {
  if (!raw) return '';
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function CatalogInfoPage({ kind }: { kind: CatalogInfoKind }) {
  const { id } = useParams();
  const { database, loading } = useEditorDatabase();
  const entryId = decodeRouteId(id);
  const kindLabel = catalogInfoKindLabel(kind);

  const ingredient =
    kind === 'ingredient' && database
      ? database.ingredients.find((item) => item.id === entryId)
      : undefined;
  const equipment =
    kind === 'equipment' && database ? database.equipment.find((item) => item.id === entryId) : undefined;
  const entry = ingredient ?? equipment;

  if (loading) {
    return (
      <div className="page page-catalog-info">
        <p className="status-note">Infoseite wird geladen ...</p>
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="page page-catalog-info">
        <BackLink to="/">Zur Startseite</BackLink>
        <span className={`pill info-kind-pill info-kind-${kind}`}>{kindLabel}</span>
        <h1>{kindLabel} nicht gefunden</h1>
        <p>Dieser Eintrag ist in der Datenbank nicht vorhanden.</p>
        <Link to="/" className="button button-ghost">
          Zur Startseite
        </Link>
      </div>
    );
  }

  const rows: InfoRow[] = ingredient
    ? [
        { label: 'Standard-Einheit', value: ingredient.defaultUnit },
        { label: 'Kategorie', value: ingredient.category },
        { label: 'Zubereitung / Vorbereitung', value: ingredient.preparation },
        { label: 'Lagerung', value: ingredient.storage },
        { label: 'Bevorratung / Vorrat', value: ingredient.stock },
        { label: 'Frische / Haltbarkeit', value: ingredient.freshness },
        { label: 'Kühlung / Einfrieren', value: ingredient.cooling },
        { label: 'Nährwerte', value: ingredient.nutrition },
        { label: 'Allergene / Unverträglichkeiten', value: ingredient.allergies },
        { label: 'Geschichte & Hintergrund', value: ingredient.background },
      ]
    : [
        { label: 'Kategorie', value: equipment?.category },
        { label: 'Beschreibung', value: equipment?.description },
        { label: 'Einsatz / Zweck', value: equipment?.usage },
        { label: 'Pflege & Hinweise', value: equipment?.notes },
        {
          label: 'Vorheizen',
          value:
            equipment?.heatUpMinutes !== undefined ? formatMinutes(equipment.heatUpMinutes) : undefined,
        },
        { label: 'Hygiene & Reinigung', value: equipment?.hygiene },
      ];

  const tags = ingredient?.tags ?? [];

  return (
    <div className="page page-catalog-info">
      <BackLink to="/">Zur Startseite</BackLink>

      <header className="page-heading info-page-heading">
        <span className={`pill info-kind-pill info-kind-${kind}`}>{kindLabel}</span>
        <h1>{entry.name}</h1>
        {ingredient ? <DietBadges flags={ingredient} showUnknown className="diet-badges-detail" /> : null}
        {entry.category ? <p className="info-page-category">{entry.category}</p> : null}
        {tags.length > 0 ? (
          <div className="tag-row">
            {tags.map((tag) => (
              <span className="tag tag-outline" key={tag}>
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </header>

      <section className="card info-card" aria-label={`Informationen zu ${entry.name}`}>
        <InfoGrid rows={rows} />
      </section>
    </div>
  );
}

export function IngredientInfoPage() {
  return <CatalogInfoPage kind="ingredient" />;
}

export function EquipmentInfoPage() {
  return <CatalogInfoPage kind="equipment" />;
}
