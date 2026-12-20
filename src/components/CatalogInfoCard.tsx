import { Link } from 'react-router-dom';
import { catalogInfoKindLabel, type CatalogInfoHit } from '../lib/catalogInfo';
import { assetUrl } from '../lib/recipes';

export function CatalogInfoCard({ hit }: { hit: CatalogInfoHit }) {
  return (
    <Link to={hit.path} className={`info-result-card info-result-${hit.kind}`}>
      {hit.image ? (
        <img className="info-result-thumb" src={assetUrl(hit.image)} alt="" loading="lazy" />
      ) : null}
      <span className="info-result-head">
        <span className={`pill info-kind-pill info-kind-${hit.kind}`}>{catalogInfoKindLabel(hit.kind)}</span>
        {hit.category ? <span className="info-result-category">{hit.category}</span> : null}
      </span>
      <strong className="info-result-name">{hit.name}</strong>
      {hit.preview ? <span className="info-result-preview">{hit.preview}</span> : null}
    </Link>
  );
}
