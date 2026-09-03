/**
 * The `get_trip_bundle(uuid)` contract.
 *
 * FROZEN. These types mirror the RPC's output field-for-field, verified against the
 * live function. If a shape change is needed, it happens in the RPC first and this
 * file plus `src/fixtures/bundle.sample.json` are regenerated together.
 *
 * `way_bookings` is deliberately absent: sensitive booking values never enter the
 * bundle or the offline cache.
 */

/** BCP 47 keyed. A missing translation is omitted, never invented. */
export type LocalizedText = Partial<Record<'zh-Hant' | 'en', string>>;

/** Canonical minutes. Single values are expressed as `min === max`. */
export interface MinuteRange {
  min: number;
  max: number;
}

export type PriceBasis = 'per_person' | 'admission' | 'item' | 'unknown';

export interface PriceTier {
  type: string;
  amount: number;
}

/**
 * Three distinct states, and the UI must not collapse them:
 *   price === null      -> unknown. Hide the pill entirely.
 *   price.free === true -> known free. Render "Free".
 *   otherwise           -> paid. Render the amount or the tiers.
 * Numeric 0 is never a stand-in for free or unknown.
 */
export interface Price {
  free: boolean;
  currency: string | null;
  min: number | null;
  max: number | null;
  basis: PriceBasis;
  approximate: boolean;
  tiers: PriceTier[] | null;
}

export interface OpeningInterval {
  open: string; // HH:mm
  close: string; // HH:mm
}

export interface OpeningHours {
  intervals: OpeningInterval[];
  /** Present when the source only gave an approximate closing time. */
  closeOnly?: string;
  approximate: boolean;
  note: LocalizedText | null;
}

/** Decorative only. Removing a mark must never remove meaning. */
export interface EditorialMark {
  text: string;
  style: 'underline' | 'circle';
}

/** A contiguous travel leg. Returning to the same city later is a NEW chapter. */
export interface TripChapter {
  no: string;
  title: string;
  dateStart: string;
  dateEnd: string;
  base: LocalizedText | null;
  intro: LocalizedText;
  introMarks: Partial<Record<string, EditorialMark[]>>;
  dayNos: number[];
  ord: number;
}

export type LocationKind = 'poi' | 'street' | 'area' | 'route';

/**
 * `unresolved` guarantees lat and lng are both null: the address is verified but no
 * defensible point exists. Never render a fabricated pin for these — offline, show
 * the address as text only.
 */
export type CoordinatePrecision = 'exact' | 'representative' | 'unresolved';

export type ReservationState = 'none' | 'recommended' | 'required';

export interface BundlePlace {
  slug: string;
  /** Canonical proper name. Do not render alongside localizedName as a bilingual pair. */
  name: string;
  localizedName: LocalizedText;
  why: LocalizedText[];
  /**
   * Full prose, paragraphs separated by "\n\n".
   * Cluster page renders the FIRST paragraph then "…" if more exist.
   * Item Detail renders all of it.
   * Currently null for 64/65 places — content is delivered in a later pass.
   */
  description: LocalizedText | null;
  durationMinutes: MinuteRange | null;
  openingHours: OpeningHours | null;
  lastEntry: string | null; // HH:mm
  price: Price | null;
  reservation: ReservationState;
  reservationTime: string | null; // HH:mm
  reservationApproximate: boolean;
  note: LocalizedText | null;
  /** Storage object path `<tripId>/<slug>.webp`, not a URL. Null until images land. */
  image: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  locationKind: LocationKind | null;
  coordinatePrecision: CoordinatePrecision | null;
  mapsUrl: string | null;
}

/** Semantic metadata only. `role` must NEVER be used to group or reorder the UI. */
export type ClusterRole = 'anchor' | 'secondary' | 'food' | 'coffee' | 'shopping';

export interface ClusterRef {
  placeSlug: string;
  role: ClusterRole;
  ord: number;
  walkDurationMinutes: MinuteRange | null;
  walkMeters: number | null;
}

/** A single stop in the authored walkthrough. */
export interface FlowPlaceNode {
  type: 'place';
  placeSlug: string;
}

/** Two or more genuine alternatives at the same decision point. */
export interface FlowSwimlaneNode {
  type: 'swimlane';
  label: LocalizedText;
  placeSlugs: string[];
}

export type ClusterFlowNode = FlowPlaceNode | FlowSwimlaneNode;

/** Powers only the Day preview transport pill. Render the MAX duration. */
export interface EntryTransport {
  mode: 'walk' | 'bus' | 'train' | 'taxi' | 'transfer' | 'boat' | string;
  durationMinutes: MinuteRange | null;
  note: LocalizedText | null;
}

export interface TimeWindow {
  afterTime: string; // HH:mm
  note: LocalizedText | null;
}

export interface BundleCluster {
  no: string;
  /** Short handwritten identity string, e.g. "Old Town". Never auto-translated. */
  title: string;
  localizedTitle: LocalizedText;
  /** Used in the Cluster eyebrow together with `no`. */
  theme: LocalizedText;
  optional: boolean;
  /** Powers the Day preview binoculars pill. Render the MAX. */
  durationMinutes: MinuteRange | null;
  walkDistanceMeters: number | null;
  startWindow: TimeWindow | null;
  entryTransport: EntryTransport | null;
  /** Nullable for backward compatibility. NOT the Cluster page's lead visual. */
  hero: string | null;
  /** The one-sentence Day-preview summary. Never replaced by `description`. */
  intro: LocalizedText | null;
  /**
   * Long-form editorial copy for the Cluster page's Bottom Sheet. Materially longer
   * than `intro`, and a separate field precisely so neither can overwrite the other.
   * Optional: absent until the v5.5.1 seed lands.
   */
  description?: LocalizedText | null;
  notes: LocalizedText[];
  transport: unknown[];
  /** THE presentation order. Render exactly this sequence. Empty for external clusters. */
  flow: ClusterFlowNode[];
  /**
   * When set, the Day preview opens this in a new tab instead of the Cluster page.
   * Such a cluster is an event rather than a walkthrough: no refs, no flow.
   */
  externalUrl?: string | null;
  ord: number;
  refs: ClusterRef[];
}

export type FixedEventKind =
  | 'flight'
  | 'train'
  | 'transfer'
  | 'checkin'
  | 'checkout'
  | 'event';

export interface BundleFixedEvent {
  time: string | null; // HH:mm
  label: LocalizedText;
  kind: FixedEventKind;
  durationMinutes: MinuteRange | null;
  distanceMeters: number | null;
  note: LocalizedText | null;
  ord: number;
}

/** A stop in the authored Day sequence. Mirrors ClusterFlowNode one level up. */
export interface DayFlowEventNode {
  type: 'event';
  /** Matches BundleFixedEvent.ord within the same day. */
  eventOrd: number;
}

export interface DayFlowClusterNode {
  type: 'cluster';
  /** Matches BundleCluster.no within the same day. */
  clusterNo: string;
}

export type DayFlowNode = DayFlowEventNode | DayFlowClusterNode;

export interface BundleDay {
  no: number;
  date: string; // ISO
  weekday: string; // "Wed"
  city: string;
  cityLocalized: LocalizedText;
  title: LocalizedText;
  theme: LocalizedText;
  sunset: string | null; // HH:mm
  /** Render compactly, e.g. "After 13:30". Never a tile or banner. */
  workWindow: TimeWindow | null;
  watch: LocalizedText[];
  /**
   * THE ordering for the day. Renders fixedEvents and clusters interleaved in exactly
   * this sequence. Reconstructed from the source itinerary's document order.
   *
   * Do NOT derive order from `time`, `startWindow` or `durationMinutes`: those are
   * display data and constraints. 22 of 44 events have `time: null`, and `startWindow`
   * is present only where a constraint exists, so neither can produce a total order.
   */
  flow: DayFlowNode[];
  fixedEvents: BundleFixedEvent[];
  /** Empty for the travel-only bookend days 1 and 10. */
  clusters: BundleCluster[];
}

export interface BundleTrip {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
}

export interface BundleEditorial {
  intro: LocalizedText;
  introMarks: Partial<Record<string, EditorialMark[]>>;
  chapters: TripChapter[];
  splashImage: string | null;
}

export interface TripBundle {
  trip: BundleTrip;
  editorial: BundleEditorial;
  /** Keyed by slug. Resolve `flow` and `refs` slugs through this map. */
  places: Record<string, BundlePlace>;
  /** Ordered by day number, 1..10. */
  days: BundleDay[];
}
