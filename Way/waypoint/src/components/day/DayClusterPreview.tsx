import { Link } from 'react-router-dom';
import {
  Binoculars,
  Boat,
  Bus,
  Car,
  PersonSimpleWalk,
  Taxi,
  Train,
  Van,
} from '@phosphor-icons/react';
import type { BundleFixedEvent, BundleCluster, BundlePlace } from '@/types/bundle';
import { usePlaceImage } from '@/hooks/usePlaceImage';
import clusterPlaceholder from '@/assets/cluster-placeholder.webp';
import {
  MetaPill,
  MetaPillRow,
  formatAfterTime,
  formatDistance,
  formatDurationMax,
  formatPrice,
  formatTime,
  formatWalk,
  pickText,
  ui,
  type Locale,
} from '@/components/waypoint';
import { useAppLocale } from '@/i18n';
import './day.css';

/**
 * Hero-led Cluster preview (design-spec §5.3, §14.8). The whole block is one tap target
 * into the Cluster full page.
 *
 * BUILT TEXT-FIRST. `hero` is null for all 13 clusters today, so the no-image branch is
 * the live one and the image branch is the enhancement — not the other way round. When
 * the heroes land, the handwritten title moves from inline to overlapping the image and
 * nothing else changes.
 */

const MODE_ICON: Record<string, typeof Bus> = {
  walk: PersonSimpleWalk,
  bus: Bus,
  train: Train,
  taxi: Taxi,
  transfer: Van,
  boat: Boat,
};

export interface DayClusterPreviewProps {
  /** Fixed events immediately preceding this cluster, rendered as its contextual note. */
  contextEvents?: BundleFixedEvent[];
  cluster: BundleCluster;
  /** Bundle place map, for resolving the anchor's admission price. */
  places: Record<string, BundlePlace>;
  dayNo: number;
  daySunset?: string | null;
}

/**
 * The anchor's admission drives the third pill (PRD FR-02).
 *
 * This reads `role` — which hard rule 2 forbids for ordering or grouping — but only to
 * answer "which place is this cluster's anchor", the exact semantic question `role`
 * exists to answer (schema §8). Nothing here reorders or sections the UI.
 */
function anchorPlace(
  cluster: BundleCluster,
  places: Record<string, BundlePlace>,
): BundlePlace | null {
  const anchor = cluster.refs
    .filter((ref) => ref.role === 'anchor')
    .sort((a, b) => a.ord - b.ord)[0];
  return anchor ? places[anchor.placeSlug] ?? null : null;
}

function localizedPlaceTitle(
  place: BundlePlace | null | undefined,
  locale: Locale,
): string | null {
  if (!place) return null;
  return pickText(place.localizedName, locale) ?? place.name;
}

function routeSummary(
  cluster: BundleCluster,
  places: Record<string, BundlePlace>,
  locale: Locale,
): string | null {
  const labels = cluster.flow
    .map((node) => {
      if (node.type === 'swimlane') {
        const label = pickText(node.label, locale);
        const options = node.placeSlugs
          .map((slug) => localizedPlaceTitle(places[slug], locale))
          .filter(Boolean)
          .slice(0, 2)
          .join(' / ');
        return label && options ? `${label}: ${options}` : label || options || null;
      }
      return localizedPlaceTitle(places[node.placeSlug], locale);
    })
    .filter(Boolean);

  if (!labels.length) return null;
  const shown = labels.slice(0, 4);
  const more = labels.length > shown.length ? ` +${labels.length - shown.length}` : '';
  return `${shown.join(' → ')}${more}`;
}

function clusterFacts({
  cluster,
  places,
  daySunset,
  locale,
}: {
  cluster: BundleCluster;
  places: Record<string, BundlePlace>;
  daySunset?: string | null;
  locale: Locale;
}): Array<{ label: string; value: string }> {
  const facts: Array<{ label: string; value: string }> = [];
  const anchor = anchorPlace(cluster, places);
  const anchorTitle = localizedPlaceTitle(anchor, locale);
  const route = routeSummary(cluster, places, locale);
  const start = cluster.startWindow?.afterTime
    ? cluster.externalUrl
      ? formatTime(cluster.startWindow.afterTime)
      : formatAfterTime(cluster.startWindow.afterTime, locale)
    : null;
  const startNote = pickText(cluster.startWindow?.note, locale);
  const entryNote = pickText(cluster.entryTransport?.note, locale);
  const distance = formatDistance(cluster.walkDistanceMeters, locale);
  const walk = cluster.refs
    .map((ref) => formatWalk(ref.walkDurationMinutes, ref.walkMeters, locale))
    .find(Boolean);
  const note = cluster.notes.map((n) => pickText(n, locale)).find(Boolean);
  const sunset = formatTime(daySunset);

  if (anchorTitle) facts.push({ label: ui('primary', locale), value: anchorTitle });
  if (route) facts.push({ label: ui('route', locale), value: route });
  if (start) {
    facts.push({ label: cluster.externalUrl ? ui('start', locale) : ui('constraint', locale), value: start });
  }
  if (sunset && cluster.title.toLowerCase().includes('sunset')) {
    facts.push({ label: ui('sunset', locale), value: sunset });
  }
  if (distance) facts.push({ label: ui('distance', locale), value: distance });
  if (!distance && walk) facts.push({ label: ui('walk', locale), value: walk });
  if (startNote || entryNote || note) {
    facts.push({ label: ui('note', locale), value: startNote || entryNote || note || '' });
  }
  if (sunset && cluster.externalUrl && cluster.title.toLowerCase().includes('apple')) {
    facts.push({
      label: ui('sameEvening', locale),
      value: locale === 'zh-Hant' ? `日落 ${sunset}` : `Sunset ${sunset}`,
    });
  }

  return facts;
}

/*
 * An external cluster opens its destination in a new tab instead of a Cluster page — it
 * is an event, not a walkthrough, so there is no page to route to. rel="noreferrer"
 * because target="_blank" otherwise hands the opened page a window.opener handle.
 */
function Hit({
  cluster,
  dayNo,
  title,
  children,
}: {
  cluster: BundleCluster;
  dayNo: number;
  title: string;
  children: React.ReactNode;
}) {
  if (cluster.externalUrl) {
    return (
      <a
        className="wp-preview__hit"
        href={cluster.externalUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`${title} — opens apple.com in a new tab`}
      >
        {children}
      </a>
    );
  }
  return (
    <Link
      to={`/cluster/${dayNo}/${cluster.no}`}
      className="wp-preview__hit"
      aria-label={`Cluster ${cluster.no}: ${title}`}
    >
      {children}
    </Link>
  );
}

export function DayClusterPreview({
  cluster,
  places,
  dayNo,
  contextEvents,
  daySunset,
}: DayClusterPreviewProps) {
  const locale = useAppLocale();
  const { url: heroUrl } = usePlaceImage(cluster.hero);
  /*
   * Mount the hero as soon as the cluster HAS a hero, not once its URL resolves.
   * Otherwise a slow connection renders the text-only layout first and everything jumps
   * when the image lands. The placeholder is bundled, so it paints instantly with no
   * network — which is the whole point on a bad connection.
   */
  const hasHero = Boolean(cluster.hero);

  /*
   * Contextual copy for this cluster, e.g. "Apple Special Event 19:00 · Sunset 19:28".
   * One compact line, secondary to the title, image, metadata and editorial copy — never
   * a row per time. Times come from the data; nothing is composed in code.
   */
  const context = (contextEvents ?? [])
    /*
     * Transport legs are excluded. The way INTO a cluster is already the entry-transport
     * metadata pill on this same card, so repeating it as prose says one fact twice — and
     * a run of transport lines is what made the page read as a schedule in the first
     * place. What remains is genuine context with no other home: the Apple Event and the
     * sunset on Day 5.
     */
    .filter((e) => !['flight', 'train', 'transfer'].includes(e.kind))
    .map((e) => {
      const label = pickText(e.label, locale);
      if (!label) return null;
      const t = formatTime(e.time);
      return t ? `${label} ${t}` : label;
    })
    .filter(Boolean)
    .join(' · ');

  const title = pickText(cluster.localizedTitle, locale) ?? cluster.title;
  const facts = clusterFacts({ cluster, places, daySunset, locale });

  // Pill 1: entry transport mode + MAX duration (hard rule 5).
  const transportLabel = formatDurationMax(cluster.entryTransport?.durationMinutes, locale);
  const TransportIcon = cluster.entryTransport
    ? MODE_ICON[cluster.entryTransport.mode] ?? Car
    : null;

  // Pill 2: cluster duration, MAX.
  const durationLabel = formatDurationMax(cluster.durationMinutes, locale);

  // Pill 3: anchor admission. null price -> no pill at all, never an empty one.
  const priceLabel = formatPrice(anchorPlace(cluster, places)?.price);

  const hasPills = Boolean(transportLabel || durationLabel || priceLabel);

  return (
    <article className={`wp-preview wp-rise wp-press${hasHero ? ' wp-preview--hero' : ''}`}>
      <Hit
        cluster={cluster}
        dayNo={dayNo}
        title={title}
      >
        {/* Number + script title lead, and the hero slides up beneath them so the
            title's lower portion overlaps the top of the image. */}
        <div className={`wp-preview__identity${hasHero ? ' wp-preview__identity--lead' : ''}`}>
          <span className="wp-num wp-preview__no">{cluster.no}</span>
          <h2 className="wp-script wp-preview__title">{title}</h2>
        </div>

        {hasHero ? (
          <div className={`wp-preview__hero${heroUrl ? '' : ' is-loading'}`}>
            <img src={heroUrl ?? clusterPlaceholder} alt="" loading="lazy" />
          </div>
        ) : null}

        {hasPills ? (
          <MetaPillRow>
            {transportLabel && TransportIcon ? (
              <MetaPill tone="transport" icon={<TransportIcon size={13} />}>
                {transportLabel}
              </MetaPill>
            ) : null}
            {durationLabel ? (
              <MetaPill tone="duration" icon={<Binoculars size={13} />}>
                {durationLabel}
              </MetaPill>
            ) : null}
            {priceLabel ? <MetaPill tone="price">{priceLabel}</MetaPill> : null}
          </MetaPillRow>
        ) : null}

        {facts.length ? (
          <dl className="wp-preview__facts">
            {facts.map((fact) => (
              <div key={`${fact.label}-${fact.value}`} className="wp-preview__fact">
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {cluster.optional ? (
          <span className="wp-preview__optional">{ui('optional', locale)}</span>
        ) : null}
        {context ? <p className="wp-preview__context">{context}</p> : null}
      </Hit>
    </article>
  );
}
