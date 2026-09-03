import type { BundleDay, BundleFixedEvent } from '@/types/bundle';
import {
  MetaPill,
  MetaPillRow,
  formatDurationMax,
  formatTime,
  pickText,
  type Locale,
} from '@/components/waypoint';
import { useAppLocale } from '@/i18n';
import './day.css';

/**
 * A run of Fixed Events, rendered as ONE inline contextual line — not a schedule.
 *
 * The Day page reads as an editorial chapter, so fixed events are context around the
 * Cluster blocks, never a component of their own. The previous treatment (time column +
 * kind icon + stacked rows) was a timeline under another name: it made transit chains
 * the visual centre of the page and pushed the clusters below the fold.
 *
 * Time survives inline, inside the copy, where it is a fact about a leg rather than an
 * axis to lay the day out along. Untimed legs simply omit it — there is no empty column
 * left behind, because there is no column.
 *
 * Duration is still the MAX, matching the cluster entry-transport pill: the Pula→Rovinj
 * bus appears in both places on one screen and must not read two different ways.
 */
function describe(event: BundleFixedEvent, locale: Locale): string | null {
  const label = pickText(event.label, locale);
  if (!label) return null;

  const time = formatTime(event.time);
  const duration = formatDurationMax(event.durationMinutes, locale);
  const note = pickText(event.note, locale);

  const head = [time, label].filter(Boolean).join(' ');
  const tail = [duration, note].filter(Boolean).join('，');
  return tail ? `${head}（${tail}）` : head;
}

export function FixedEventGroup({ events }: { events: BundleFixedEvent[] }) {
  const locale = useAppLocale();
  const parts = events.map((event) => describe(event, locale)).filter((p): p is string => Boolean(p));
  if (!parts.length) return null;

  return <p className="wp-day__context">{parts.join(' · ')}</p>;
}

export function TravelOnlyDaySummary({ day }: { day: BundleDay }) {
  const locale = useAppLocale();
  const parts = day.fixedEvents.map((event) => describe(event, locale)).filter((p): p is string => Boolean(p));
  if (!parts.length) return null;

  const isReturn = day.no === 10;
  const copy = isReturn
    ? locale === 'zh-Hant'
      ? '返抵日不需要被排成時間軸。保留航班與抵達資訊，讓這一頁清楚說明旅程如何收束。'
      : 'The return day does not need a timeline. Keep the flights and arrival facts visible, so the trip has a clean ending.'
    : locale === 'zh-Hant'
      ? '出發日只處理移動與轉機，不硬塞景點。這一頁保留必要航班資訊，替隔日抵達 Venice 留出乾淨起點。'
      : 'The departure day is just movement and transfer. Keep the flight facts visible, then let Venice begin cleanly the next day.';

  return (
    <section className="wp-day-bookend wp-rise">
      <p className="wp-day-bookend__copy">{copy}</p>
      <MetaPillRow>
        {parts.map((part, index) => (
          <MetaPill key={`${day.no}-${index}`} tone={index === 0 ? 'time' : 'info'}>
            {part}
          </MetaPill>
        ))}
      </MetaPillRow>
    </section>
  );
}
