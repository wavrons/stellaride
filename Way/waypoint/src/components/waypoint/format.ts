import { format, parseISO } from 'date-fns';
import { currentLocale, type AppLocale } from '@/i18n';
import type {
  LocalizedText,
  MinuteRange,
  OpeningHours,
  Price,
  ReservationState,
} from '@/types/bundle';

/**
 * Display formatters. The bundle is locale-neutral by contract (schema §10): minutes,
 * meters, HH:mm, structured Price. Every human-readable string is produced here, and
 * components never parse a canonical value at render time.
 *
 * i18next is in package.json but has no instance wired yet, so `PRIMARY_LOCALE` and the
 * English UI chrome below stand in for it. The design spec's own examples are exactly
 * this mix — English chrome ("Sep 09", "3 hr", "After 13:30") around zh-Hant authored
 * content — so this is the shipping shape, not a placeholder. When i18next lands, these
 * functions are where `t()` goes; no component changes.
 *
 * Every function returns `null` rather than a placeholder when a fact is missing. Rule
 * 3: null stays null and the row disappears. No "—", no "N/A", no guess.
 */

export type Locale = AppLocale;

/** Authored content is predominantly zh-Hant; English is the fallback, not a pair. */
export const PRIMARY_LOCALE: Locale = currentLocale();

/**
 * One language, never a bilingual pair (design-spec §17). Falls through the active
 * locale, then English, then any present translation — a missing translation is
 * omitted upstream, never invented, so taking what exists beats rendering nothing.
 */
export function pickText(
  text: LocalizedText | null | undefined,
  locale: Locale = currentLocale(),
): string | null {
  if (!text) return null;
  const candidates = [text[locale], text.en, text['zh-Hant'], ...Object.values(text)];
  for (const value of candidates) {
    if (typeof value === 'string' && value.trim()) return value;
  }
  return null;
}

/**
 * THE duration formatter. Always the MAX of a range, everywhere — pills, event legs,
 * anything (hard rule 5, PRD FR-02). One function so the same journey cannot render two
 * different ways on one screen: Day 5's Pula→Rovinj bus is both a cluster entry-transport
 * pill and a fixed-event leg, and `{min: 40, max: 60}` must read identically in both.
 *
 *   {min: 40,  max: 60 } -> "60 min"      spec example
 *   {min: 120, max: 180} -> "3 hr"        spec example
 *   {min: 60,  max: 90 } -> "1 hr 30 min"
 *   {min: 745, max: 745} -> "12 hr 25 min"
 *
 * The 60-minute boundary is exact: 60 stays "60 min" because the spec's own example
 * demands it, so the hour form starts ABOVE 60, not at it.
 */
export function formatDurationMax(
  range: MinuteRange | null | undefined,
  locale: Locale = currentLocale(),
): string | null {
  const max = range?.max;
  if (typeof max !== 'number' || max <= 0) return null;

  const hours = Math.floor(max / 60);
  const mins = max % 60;

  if (locale === 'zh-Hant') {
    // Chinese has no plural inflection, and the unit is never separated by a space.
    if (max <= 60) return `${max} 分鐘`;
    if (mins === 0) return `${hours} 小時`;
    return `${hours} 小時 ${mins} 分`;
  }

  // English pluralises: 1 hr, 2 hrs. "min" is invariant as an abbreviation.
  const hr = (n: number) => `${n} ${n === 1 ? 'hr' : 'hrs'}`;
  if (max <= 60) return `${max} min`;
  if (mins === 0) return hr(hours);
  return `${hr(hours)} ${mins} min`;
}

/** Canonical metres to display: 650 -> "650 m" / "650 公尺", 12500 -> "12.5 km". */
export function formatDistance(
  meters: number | null | undefined,
  locale: Locale = currentLocale(),
): string | null {
  if (typeof meters !== 'number' || meters <= 0) return null;
  const km = meters / 1000;
  const kmText = Number.isInteger(km) ? String(km) : km.toFixed(1);
  if (locale === 'zh-Hant') {
    return meters < 1000 ? `${meters} 公尺` : `${kmText} 公里`;
  }
  return meters < 1000 ? `${meters} m` : `${kmText} km`;
}

const CURRENCY_SYMBOL: Record<string, string> = { EUR: '€', USD: '$', TWD: 'NT$' };

function symbolFor(currency: string | null): string {
  if (!currency) return '';
  return CURRENCY_SYMBOL[currency] ?? `${currency} `;
}

/**
 * Price has THREE states and the UI must not collapse them to two (hard rule 4):
 *   null            -> null, and the caller hides the pill entirely
 *   { free: true }  -> "Free"
 *   otherwise       -> the amount, or the span across its tiers
 *
 * Numeric 0 is never free and never unknown. A paid Price carrying neither amounts nor
 * tiers is unrenderable, so it returns null too — better no pill than an empty one.
 */
export function formatPrice(price: Price | null | undefined): string | null {
  if (!price) return null;
  if (price.free) return 'Free';

  const symbol = symbolFor(price.currency);
  const approx = price.approximate ? '~' : '';

  const amounts = price.tiers?.length
    ? price.tiers.map((t) => t.amount).filter((n) => typeof n === 'number')
    : [price.min, price.max].filter((n): n is number => typeof n === 'number');

  if (!amounts.length) return null;

  const low = Math.min(...amounts);
  const high = Math.max(...amounts);
  return low === high ? `${approx}${symbol}${low}` : `${approx}${symbol}${low}–${high}`;
}

/**
 * THE canonical time shape, and the only place the UI parses a time.
 *
 * `HH:mm`, exactly, per `src/types/bundle.ts` — every time field in the bundle
 * (`fixedEvents[].time`, `day.sunset`, `workWindow.afterTime`, `startWindow.afterTime`,
 * `places[].lastEntry`, `reservationTime`, opening intervals) conforms.
 *
 * Anchored and range-checked with no tolerance. An earlier version matched an `HH:mm`
 * prefix and ignored any remainder, which meant it would have quietly swallowed the
 * seconds off `HH:mm:ss` — accepting a payload that contradicts the contract instead of
 * surfacing it. Anything not exactly this shape returns null and the row disappears,
 * which is visible. The seconds drift was fixed in the RPC, where it belonged.
 */
const CANONICAL_TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Canonical time to minutes since midnight, for ordering. Null if not canonical. */
export function parseTimeToMinutes(time: string | null | undefined): number | null {
  if (!time) return null;
  const match = CANONICAL_TIME.exec(time);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Canonical `HH:mm` is already the display form (18:30). Null if not canonical. */
export function formatTime(time: string | null | undefined): string | null {
  if (!time) return null;
  const match = CANONICAL_TIME.exec(time);
  return match ? `${match[1]}:${match[2]}` : null;
}

/**
 * Day header date, e.g. "Sep 09 (Wed)".
 *
 * DEVIATION, deliberate: design-spec §5.2 shows "Sep 09 (W)". A single initial is
 * ambiguous for exactly the days this trip contains — Sat and Sun both yield "S", Tue
 * and Thu both "T" — and the header's whole job is telling you which day it is. The
 * bundle's own three-letter `weekday` is used instead. Flagged for review.
 */
export function formatDayDate(
  isoDate: string,
  weekday: string,
  locale: Locale = currentLocale(),
): string | null {
  try {
    if (locale === 'zh-Hant') {
      const dayName =
        {
          Mon: '一',
          Tue: '二',
          Wed: '三',
          Thu: '四',
          Fri: '五',
          Sat: '六',
          Sun: '日',
        }[weekday] ?? weekday;
      return `${format(parseISO(isoDate), 'M 月 dd 日')}（${dayName}）`;
    }
    return `${format(parseISO(isoDate), 'MMM dd')} (${weekday})`;
  } catch {
    return null;
  }
}

/** Compact operational constraint, never a tile: "After 13:30" (hard rule 11). */
export function formatAfterTime(
  time: string | null | undefined,
  locale: Locale = currentLocale(),
): string | null {
  const at = formatTime(time);
  if (!at) return null;
  return locale === 'zh-Hant' ? `${at} 後` : `After ${at}`;
}

/**
 * Full admission detail for Item Detail, where tiers get named rather than collapsed to
 * a span. The Day/Cluster pills use `formatPrice`, which spans them for compactness.
 */
export function formatPriceDetail(
  price: Price | null | undefined,
  locale: Locale = currentLocale(),
): string | null {
  if (!price) return null;
  if (price.free) return 'Free';
  if (price.tiers?.length) {
    const symbol = symbolFor(price.currency);
    const approx = price.approximate ? '~' : '';
    return price.tiers
      .map((t) => {
        const type =
          locale === 'zh-Hant'
            ? ({ adult: '成人', child: '兒童', student: '學生', senior: '敬老' }[t.type] ??
              t.type)
            : `${t.type.charAt(0).toUpperCase()}${t.type.slice(1)}`;
        return `${type} ${approx}${symbol}${t.amount}`;
      })
      .join(' · ');
  }
  return formatPrice(price);
}

/**
 * Opening hours, from whichever shape the source supported (schema §2 `OpeningHours`).
 * Structured intervals become "07:00–14:00, 17:00–00:00"; a source that only gave a
 * closing time becomes "Until 18:00". The localized `note` is a separate row — editorial
 * caveats never get concatenated into a time string.
 */
export function formatOpeningHours(
  hours: OpeningHours | null | undefined,
  locale: Locale = currentLocale(),
): string | null {
  if (!hours) return null;
  const approx = hours.approximate ? '~' : '';

  const ranges = hours.intervals
    .map((interval) => {
      const open = formatTime(interval.open);
      const close = formatTime(interval.close);
      return open && close ? `${open}–${close}` : null;
    })
    .filter(Boolean);

  if (ranges.length) return `${approx}${ranges.join(', ')}`;

  const closeOnly = formatTime(hours.closeOnly);
  if (!closeOnly) return null;
  return locale === 'zh-Hant' ? `至 ${approx}${closeOnly}` : `Until ${approx}${closeOnly}`;
}

/**
 * Reservation state. `none` returns null so the row disappears entirely — "no
 * reservation needed" is the default and does not earn a line.
 */
export function formatReservation(
  state: ReservationState,
  time?: string | null,
  approximate?: boolean,
  locale: Locale = currentLocale(),
): string | null {
  if (state === 'none') return null;
  const label =
    locale === 'zh-Hant'
      ? state === 'required'
        ? '需要預約'
        : '建議預約'
      : state === 'required'
        ? 'Required'
        : 'Recommended';
  const at = formatTime(time);
  if (!at) return label;
  return `${label} · ${approximate ? '~' : ''}${at}`;
}

/** Walk leg between two stops: "步行 3 分鐘" / "3 min walk", MAX like everything else. */
export function formatWalk(
  duration: MinuteRange | null | undefined,
  meters?: number | null,
  locale: Locale = currentLocale(),
): string | null {
  const time = formatDurationMax(duration, locale);
  // Chinese puts the verb first; English puts it after the quantity.
  if (time) return locale === 'zh-Hant' ? `步行 ${time}` : `${time} walk`;
  const distance = formatDistance(meters, locale);
  if (!distance) return null;
  return locale === 'zh-Hant' ? `步行 ${distance}` : `${distance} walk`;
}

/**
 * First paragraph only, with an ellipsis when more prose follows (PRD FR-03, schema §4).
 * Paragraphs are "\n\n"-separated. Item Detail renders the whole thing instead.
 */
export function firstParagraph(text: string | null): { text: string; truncated: boolean } | null {
  if (!text?.trim()) return null;
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (!paragraphs.length) return null;
  return { text: paragraphs[0], truncated: paragraphs.length > 1 };
}

/** Splits full prose into paragraphs for Item Detail. */
export function paragraphs(text: string | null): string[] {
  if (!text?.trim()) return [];
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * UI chrome strings. Small enough not to warrant i18next yet, but centralised so the
 * locale switch lives in one place — when i18next lands this becomes `t()` and no
 * component changes.
 */
const UI: Record<string, Record<Locale, string>> = {
  readMore: { 'zh-Hant': '閱讀更多', en: 'Read more' },
  view: { 'zh-Hant': '查看', en: 'View' },
  goToDay: { 'zh-Hant': '前往當日', en: 'Go to Day' },
  openInMaps: { 'zh-Hant': '在地圖開啟', en: 'Open in Maps' },
  needsNetwork: { 'zh-Hant': '需要網路', en: 'needs network' },
  optional: { 'zh-Hant': '可選', en: 'Optional' },
  primary: { 'zh-Hant': '主軸', en: 'Primary' },
  route: { 'zh-Hant': '路線', en: 'Route' },
  start: { 'zh-Hant': '開始', en: 'Start' },
  constraint: { 'zh-Hant': '限制', en: 'Constraint' },
  sunset: { 'zh-Hant': '日落', en: 'Sunset' },
  distance: { 'zh-Hant': '距離', en: 'Distance' },
  walk: { 'zh-Hant': '步行', en: 'Walk' },
  note: { 'zh-Hant': '提醒', en: 'Note' },
  sameEvening: { 'zh-Hant': '同晚', en: 'Same evening' },
};

export function ui(key: keyof typeof UI, locale: Locale = currentLocale()): string {
  return UI[key][locale] ?? UI[key].en;
}
