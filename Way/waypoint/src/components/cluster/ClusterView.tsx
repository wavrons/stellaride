import { CaretRight } from '@phosphor-icons/react';
import type { BundleCluster, BundlePlace, ClusterRef } from '@/types/bundle';
import type { EditorialDetail } from '@/components/overlay/useItemDetail';
import { pickText, ui } from '@/components/waypoint';
import { useAppLocale } from '@/i18n';
import { ClusterHeader } from './ClusterHeader';
import { PrimaryPlaceBlock } from './PrimaryPlaceBlock';
import { WalkthroughPlaceRow } from './WalkthroughPlaceRow';
import { DecisionSwimlane } from './DecisionSwimlane';
import './cluster.css';

/**
 * Cluster full page body — a WALKTHROUGH, not a category directory (design-spec §6.1).
 *
 * Renders `cluster.flow` exactly in authored sequence (hard rule 2, PRD FR-03). `role`
 * is never used to group or reorder: food and coffee appear wherever the authored route
 * puts them, which on Day 5 means Mediterraneo Cocktail Bar sits between Grisia Street
 * and Balbi's Arch because that is where you walk past it.
 *
 * `refs` is consulted only to look up the walk leg for a given place — the same
 * semantic-metadata use that `role` is legitimately for, with no effect on order.
 */
export interface ClusterViewProps {
  cluster: BundleCluster;
  places: Record<string, BundlePlace>;
  dayNo: number;
  onOpenDetail: (place: BundlePlace) => void;
  /** Opens the Bottom Sheet with the cluster's long-form description. */
  onOpenDescription?: (detail: EditorialDetail) => void;
  onOpenPhoto: (url: string, alt: string) => void;
}

export function ClusterView({
  cluster,
  places,
  dayNo,
  onOpenDetail,
  onOpenDescription,
  onOpenPhoto,
}: ClusterViewProps) {
  const locale = useAppLocale();
  const refBySlug = new Map<string, ClusterRef>(
    cluster.refs.map((entry) => [entry.placeSlug, entry]),
  );

  /*
   * The first flow node is the primary place and takes the page's dominant visual.
   * If a cluster ever opened on a swimlane, there is no single primary place, so the
   * whole flow renders as ordinary steps rather than promoting an arbitrary option.
   */
  /*
   * Primary Place is the first `refs` entry with role `anchor` — the cluster's
   * canonical subject — not simply flow[0]. Today the two agree for all 13 clusters,
   * but they are different concepts: `flow` is authored presentation order and may be
   * reordered, while the anchor is semantic. Resolving by anchor keeps the dominant
   * image correct if the flow ever changes.
   */
  const anchorSlug = cluster.refs
    .filter((r) => r.role === 'anchor')
    .sort((a, b) => a.ord - b.ord)[0]?.placeSlug;
  const primary = anchorSlug ? (places[anchorSlug] ?? null) : null;

  // The anchor still leads the walkthrough, so it is not repeated as a step below.
  const steps = cluster.flow.filter(
    (n) => !(n.type === 'place' && n.placeSlug === anchorSlug),
  );

  const intro = pickText(cluster.intro, locale);
  const description = pickText(cluster.description ?? null, locale);

  return (
    <div className="wp-cluster">
      <ClusterHeader cluster={cluster} dayNo={dayNo} />

      {primary ? (
        <PrimaryPlaceBlock
          place={primary}
          heroFallback={cluster.hero}
          onOpenDetail={onOpenDetail}
          onOpenPhoto={onOpenPhoto}
        />
      ) : null}

      {/* Short preview (§6.5). Always `cluster.intro` — the long-form
          `cluster.description` belongs to the Bottom Sheet and must never
          substitute for it, nor be substituted by a place's own prose. */}
      {intro ? <p className="wp-cluster__intro">{intro}</p> : null}

      {/* The Bottom Sheet trigger. Rendered only when there is genuinely more to read,
          so it never opens onto an empty sheet. */}
      {description && onOpenDescription ? (
        <button
          className="wp-cluster__more"
          onClick={() =>
            onOpenDescription({
              title: pickText(cluster.localizedTitle, locale) ?? cluster.title,
              body: description,
            })
          }
        >
          {ui('readMore', locale)}
          <CaretRight size={13} weight="bold" />
        </button>
      ) : null}

      <div className="wp-cluster__flow">
        {steps.map((node, index) =>
          node.type === 'swimlane' ? (
            <DecisionSwimlane
              key={`lane-${index}`}
              node={node}
              places={places}
              onOpenDetail={onOpenDetail}
              onOpenPhoto={onOpenPhoto}
            />
          ) : places[node.placeSlug] ? (
            <WalkthroughPlaceRow
              key={node.placeSlug}
              place={places[node.placeSlug]}
              clusterRef={refBySlug.get(node.placeSlug) ?? null}
              onOpenDetail={onOpenDetail}
              onOpenPhoto={onOpenPhoto}
            />
          ) : null,
        )}
      </div>
    </div>
  );
}
