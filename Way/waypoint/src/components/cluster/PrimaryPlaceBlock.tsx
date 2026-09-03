import type { BundlePlace } from '@/types/bundle';
import {
  MetaPill,
  MetaPillRow,
  firstParagraph,
  formatDurationMax,
  formatOpeningHours,
  formatPrice,
  formatTime,
  pickText,
} from '@/components/waypoint';
import { useAppLocale } from '@/i18n';
import { PlaceMedia } from './PlaceMedia';
import './cluster.css';

/**
 * The first place in `flow`, given the page's dominant visual weight (design-spec §6.3,
 * §14.12, PRD FR-03).
 *
 * This is where the Cluster page's first image lives — it belongs to this place, not to
 * a cluster hero. When the image is null the block degrades to a typographic opening
 * rather than reserving an empty frame.
 *
 * Only DECISION-RELEVANT pills belong here: closing / last entry, admission, a useful
 * duration. Address, full opening-hours structure, reservation detail and the map action
 * are Item Detail's (§6.3) — surfacing them twice would make the sheet pointless.
 */
export function PrimaryPlaceBlock({
  place,
  heroFallback,
  onOpenDetail,
  onOpenPhoto,
}: {
  place: BundlePlace;
  /** Cluster hero, used when the Primary Place has no image of its own. */
  heroFallback?: string | null;
  onOpenDetail: (place: BundlePlace) => void;
  onOpenPhoto: (url: string, alt: string) => void;
}) {
  const locale = useAppLocale();
  const title = pickText(place.localizedName, locale) ?? place.name;
  const summary = firstParagraph(pickText(place.description, locale));

  const duration = formatDurationMax(place.durationMinutes, locale);
  const price = formatPrice(place.price);
  // Last entry is the sharper constraint; fall back to a closing time when absent.
  const lastEntry = formatTime(place.lastEntry);
  const closingOnly = place.openingHours?.closeOnly
    ? formatOpeningHours(place.openingHours, locale)
    : null;
  const closing = lastEntry
    ? locale === 'zh-Hant'
      ? `最後入場 ${lastEntry}`
      : `Last entry ${lastEntry}`
    : closingOnly;

  const hasPills = Boolean(closing || price || duration);

  return (
    <section className="wp-primary">
      <PlaceMedia
        /*
         * The Primary Place's own image when it exists; otherwise the cluster hero.
         * All 65 places currently have image: null, so without this the page's first
         * dominant visual was a transparent placeholder — an invisible frame. The hero
         * depicts the same cluster, so it is the correct stand-in rather than an
         * unrelated picture.
         */
        path={place.image ?? heroFallback ?? null}
        name={title}
        variant="primary"
        onOpenPhoto={onOpenPhoto}
      />

      {/* Body is the second, separate hit target -> Item Detail (hard rule 9). */}
      <button type="button" className="wp-primary__body" onClick={() => onOpenDetail(place)}>
        <h2 className="wp-primary__title">{title}</h2>

        {summary ? (
          <p className="wp-primary__summary">
            {summary.text}
            {/* More prose exists; the full text lives in Item Detail (FR-03). */}
            {summary.truncated ? <span className="wp-primary__more"> …</span> : null}
          </p>
        ) : null}

        {hasPills ? (
          <MetaPillRow>
            {closing ? <MetaPill tone="accent">{closing}</MetaPill> : null}
            {price ? <MetaPill tone="price">{price}</MetaPill> : null}
            {duration ? <MetaPill tone="duration">{duration}</MetaPill> : null}
          </MetaPillRow>
        ) : null}
      </button>
    </section>
  );
}
