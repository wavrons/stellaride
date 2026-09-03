import type { BundlePlace, ClusterRef } from '@/types/bundle';
import { firstParagraph, formatWalk, pickText } from '@/components/waypoint';
import { useAppLocale } from '@/i18n';
import { PlaceMedia } from './PlaceMedia';
import './cluster.css';

/**
 * One stop in the authored walkthrough (design-spec §6.5, §14.13, PRD FR-03).
 *
 * Image-led by default; text-only when no usable image exists. Both are first-class —
 * with `image` null for all 65 places the text row is what actually ships today, and it
 * has to look composed rather than like a card missing its picture.
 *
 * The walk meta comes from the cluster's `ClusterRef`, not the place: how far it is to
 * walk here depends on the route through THIS cluster, and the same place can appear in
 * more than one.
 */
export function WalkthroughPlaceRow({
  place,
  clusterRef,
  onOpenDetail,
  onOpenPhoto,
}: {
  place: BundlePlace;
  /** Named `clusterRef`, not `ref`: React treats `ref` as a reserved prop. */
  clusterRef: ClusterRef | null;
  onOpenDetail: (place: BundlePlace) => void;
  onOpenPhoto: (url: string, alt: string) => void;
}) {
  const locale = useAppLocale();
  const title = pickText(place.localizedName, locale) ?? place.name;
  const recognition = firstParagraph(pickText(place.description, locale));
  const walk = formatWalk(clusterRef?.walkDurationMinutes, clusterRef?.walkMeters, locale);

  return (
    <article className="wp-row">
      <PlaceMedia path={place.image} name={title} variant="thumb" onOpenPhoto={onOpenPhoto} />

      <button type="button" className="wp-row__body" onClick={() => onOpenDetail(place)}>
        <span className="wp-row__head">
          <span className="wp-row__title">{title}</span>
          {/* Walk time is a tag on the title line, right-aligned, not a line of its own. */}
          {walk ? <span className="wp-row__walk">{walk}</span> : null}
        </span>
        {recognition ? (
          <span className="wp-row__copy">{recognition.text}</span>
        ) : null}
      </button>
    </article>
  );
}
