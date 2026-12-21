import { Link, useParams } from 'react-router-dom';
import { BackLink } from '../components/AppShell';
import { RefIcon, useCatalogRefs } from '../components/CatalogRef';
import { AllergenTags } from '../components/AllergenSummary';
import { DietBadges } from '../components/DietBadges';
import { catalogInfoKindLabel, catalogInfoPath, type CatalogInfoKind } from '../lib/catalogInfo';
import { resolveCatalogRelations, resolveEquipmentProcessings } from '../lib/relations';
import { variationOptionNote } from '../lib/equipmentVariations';
import { assetUrl, formatMinutes } from '../lib/recipes';
import { useEditorDatabase } from '../lib/useEditorDatabase';
import type { EquipmentItem, ProcessingItem } from '../lib/types';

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

function RelationLinks({
  title,
  items,
  kind,
}: {
  title: string;
  items: { id: string; name: string; category?: string }[];
  kind: CatalogInfoKind;
}) {
  const refs = useCatalogRefs();
  if (items.length === 0) return null;
  const imageFor = (id: string) =>
    kind === 'ingredient' ? refs.ingredientImage(id) : refs.equipmentImage(id);
  return (
    <div className="info-relation-group">
      <h2>{title}</h2>
      <ul className="info-relation-list">
        {items.map((item) => (
          <li key={item.id}>
            <Link to={catalogInfoPath(kind, item.id)} className="info-relation-link">
              <RefIcon image={imageFor(item.id)} label={item.name} />
              <span>{item.name}</span>
              {item.category ? <span className="fine-print">{item.category}</span> : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProcessingTags({ processings }: { processings: ProcessingItem[] }) {
  if (processings.length === 0) return null;
  return (
    <div className="info-relation-group">
      <h2>Mögliche Verarbeitungen</h2>
      <div className="tag-row">
        {processings.map((processing) => (
          <span
            className="tag tag-outline"
            key={processing.id}
            title={processing.description ?? processing.category ?? processing.name}
          >
            {processing.name}
            {processing.action && processing.action !== processing.name ? ` (${processing.action})` : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

function EquipmentVariations({ item }: { item: EquipmentItem }) {
  const axes = item.variations ?? [];
  if (axes.length === 0) return null;
  return (
    <div className="info-relation-group equipment-variation-info">
      <h2>Variationen</h2>
      {axes.map((axis) => (
        <div className="variation-axis" key={axis.id}>
          <h3>{axis.label}</h3>
          <div className="tag-row">
            {axis.options.map((option) => (
              <span className="tag tag-outline" key={option} title={variationOptionNote(axis, option)}>
                {option}
              </span>
            ))}
          </div>
          {axis.notes && Object.keys(axis.notes).length > 0 ? (
            <ul className="variation-notes">
              {Object.entries(axis.notes).map(([key, note]) => (
                <li key={key}>
                  <strong>{key}:</strong> {note}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ))}
    </div>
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
        { label: 'Typ', value: equipment?.type },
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
  const ingredientRelations = ingredient ? resolveCatalogRelations(ingredient, database!.ingredients) : null;
  const equipmentRelations = equipment ? resolveCatalogRelations(equipment, database!.equipment) : null;
  const equipmentProcessings = equipment
    ? resolveEquipmentProcessings(equipment, database!.processing)
    : [];

  return (
    <div className="page page-catalog-info">
      <BackLink to="/">Zur Startseite</BackLink>

      <header className="page-heading info-page-heading">
        <span className={`pill info-kind-pill info-kind-${kind}`}>{kindLabel}</span>
        <h1>
          {entry.name}
          {entry.userStatus ? (
            <span className={`user-content-marker user-content-marker-${entry.userStatus}`}>
              {entry.userStatus === 'new' ? 'Eigene' : 'Geändert'}
            </span>
          ) : null}
        </h1>
        {ingredient ? <DietBadges flags={ingredient} showUnknown className="diet-badges-detail" /> : null}
        {ingredient ? <AllergenTags allergenIds={ingredient.allergenIds} className="allergen-tags-detail" /> : null}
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

      <div className={`info-layout${entry.image ? ' info-layout-with-media' : ''}`}>
        {entry.image ? (
          <figure className="info-media">
            <img src={assetUrl(entry.image)} alt={entry.name} />
          </figure>
        ) : null}
        <section className="card info-card" aria-label={`Informationen zu ${entry.name}`}>
          <InfoGrid rows={rows} />
        {equipment ? <EquipmentVariations item={equipment} /> : null}
        {ingredientRelations ? (
          <div className="info-relations">
            <RelationLinks title="Ähnliche Zutaten" items={ingredientRelations.similar} kind="ingredient" />
            <RelationLinks title="Ersetzt" items={ingredientRelations.replaces} kind="ingredient" />
            <RelationLinks
              title="Kann ersetzt werden durch"
              items={ingredientRelations.replacedBy}
              kind="ingredient"
            />
          </div>
        ) : null}
        {equipmentRelations ? (
          <div className="info-relations">
            <RelationLinks title="Ähnliche Geräte" items={equipmentRelations.similar} kind="equipment" />
            <RelationLinks title="Ersetzt" items={equipmentRelations.replaces} kind="equipment" />
            <RelationLinks
              title="Kann ersetzt werden durch"
              items={equipmentRelations.replacedBy}
              kind="equipment"
            />
            <ProcessingTags processings={equipmentProcessings} />
          </div>
        ) : null}
        </section>
      </div>
    </div>
  );
}

export function IngredientInfoPage() {
  return <CatalogInfoPage kind="ingredient" />;
}

export function EquipmentInfoPage() {
  return <CatalogInfoPage kind="equipment" />;
}
