import { Link } from 'react-router-dom';
import { CaretLeft } from '@phosphor-icons/react';
import type { BundleCluster } from '@/types/bundle';
import { pickText } from '@/components/waypoint';
import { useAppLocale } from '@/i18n';
import './cluster.css';

/**
 * Cluster opening (design-spec §6.2, §14.11, PRD FR-03).
 *
 *   ‹ DAY 05
 *   01  威尼斯風伊斯特拉
 *   Old Town
 *
 * NO GENERIC CLUSTER HERO (hard rule, FR-03). The page's first dominant image belongs to
 * the first place in `flow` — `cluster.hero` exists in the contract but is Day-only, and
 * is deliberately not read here.
 *
 * The eyebrow is one line: `no` + localized theme. No "ANCHOR" or "MAIN HIGHLIGHT"
 * label, no bilingual explanation — the hierarchy is visually self-evident (§6.2).
 */
export function ClusterHeader({
  cluster,
  dayNo,
}: {
  cluster: BundleCluster;
  dayNo: number;
}) {
  const locale = useAppLocale();
  const title = pickText(cluster.localizedTitle, locale) ?? cluster.title;
  const theme = pickText(cluster.theme, locale);

  return (
    <header className="wp-cluster-header">
      <Link to={`/day/${dayNo}`} className="wp-cluster-header__back">
        <CaretLeft size={14} />
        <span>{`DAY ${String(dayNo).padStart(2, '0')}`}</span>
      </Link>

      <div className="wp-cluster-header__eyebrow">
        <span className="wp-num">{cluster.no}</span>
        {theme ? <span className="wp-cluster-header__theme">{theme}</span> : null}
      </div>

      <h1 className="wp-script wp-cluster-header__title">{title}</h1>
    </header>
  );
}
