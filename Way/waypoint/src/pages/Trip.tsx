import { useEffect } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { BottomNav, pickText, useRouteTransition, type Locale } from '@/components/waypoint';
import { useActiveTripBundle } from '@/hooks/useActiveTripBundle';
import { useScrollRestoration } from '@/hooks/useScrollRestoration';
import { useAppLocale } from '@/i18n';
import { useTripStore } from '@/store/tripStore';
import type { BundleDay } from '@/types/bundle';
import './Trip.css';

const DAY_TITLES: Record<number, Record<Locale, string>> = {
  1: { en: 'Taipei to Venice', 'zh-Hant': '台北到威尼斯' },
  2: { en: 'Venice First Look', 'zh-Hant': '威尼斯初見' },
  3: { en: 'Verudela Landing', 'zh-Hant': 'Verudela 抵達' },
  4: { en: 'Roman Pula', 'zh-Hant': '羅馬普拉' },
  5: { en: 'Rovinj, Event, Sunset', 'zh-Hant': 'Rovinj、活動與日落' },
  6: { en: 'Kamenjak Coast', 'zh-Hant': 'Kamenjak 海岸' },
  7: { en: 'Milan Arrival, Verri', 'zh-Hant': '米蘭抵達與 Verri' },
  8: { en: 'Duomo to Sempione', 'zh-Hant': 'Duomo 到 Sempione' },
  9: { en: 'Cannaregio Farewell', 'zh-Hant': 'Cannaregio 告別' },
  10: { en: 'Home via Istanbul', 'zh-Hant': '經 Istanbul 回家' },
};

/*
 * Parse AND format in UTC. `new Date('2026-09-05T00:00:00')` is parsed as LOCAL time,
 * so formatting it with timeZone:'UTC' from UTC+8 shifted it back a day — Day 01 of a
 * trip starting 09/05 rendered as "SEP 04". An ISO trip date has no timezone; treating
 * it as UTC at both ends is the only way it survives the round trip.
 */
function isoDay(iso: string, locale: Locale): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale === 'zh-Hant' ? 'zh-TW' : 'en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function daySummary(day: BundleDay, locale: Locale): string {
  const clusterLabel = day.clusters
    .map((c) => pickText(c.localizedTitle, locale) ?? c.title)
    .join('・');
  if (clusterLabel) return clusterLabel;
  const events = day.fixedEvents
    .map((event) => pickText(event.label, locale))
    .filter(Boolean)
    .join('・');
  return events || pickText(day.theme, locale) || day.city;
}

/* ── Day index row ───────────────────────────────────────────────────────────
   The Trip page is a fast map into the ten days, not a second itinerary. Nothing here
   commits activeDayNo except the tap itself. */
function DaySection({ day, locale, onGoToDay }: { day: BundleDay; locale: Locale; onGoToDay: () => void }) {
  const title =
    DAY_TITLES[day.no]?.[locale] ?? pickText(day.title, locale) ?? pickText(day.theme, locale) ?? day.city;
  const summary = daySummary(day, locale);
  const city = pickText(day.cityLocalized, locale) ?? day.city;

  return (
    <button className="wp-trip__entry wp-press" onClick={onGoToDay}>
      <span className="wp-trip__entry-date">
        {isoDay(day.date, locale)}
        <span className="wp-trip__entry-city">{city}</span>
      </span>
      <span className="wp-trip__entry-head">
        <span className="wp-trip__entry-title">{title}</span>
        <ArrowUpRight className="wp-trip__entry-arrow" size={16} weight="bold" />
      </span>
      {summary ? <span className="wp-trip__entry-clusters">{summary}</span> : null}
    </button>
  );
}

/* ── Trip ────────────────────────────────────────────────────────────────────
   The readable overview of the journey. Not a day selector and not a second
   itinerary screen (design-spec §4.1). */
export default function Trip() {
  const { navigateWithTransition } = useRouteTransition();
  const { t } = useTranslation();
  const locale = useAppLocale();
  const browseTrip = useTripStore((s) => s.browseTrip);
  const goToDay = useTripStore((s) => s.goToDay);
  const { bundle, loading, error } = useActiveTripBundle();

  // Returning from a Day must land where the user left, not at the top. Restoration
  // waits on `bundle` because the page has no height until the data is in.
  useScrollRestoration('trip', Boolean(bundle));

  useEffect(() => {
    if (bundle) browseTrip(bundle.trip.id);
  }, [bundle, browseTrip]);

  if (!bundle) {
    return (
      <>
        <main className="wp-trip wp-trip--empty">
          {loading
            ? t('status.loading')
            : error === 'no-trip'
              ? t('status.noTrip')
              : error === 'not-authorized'
                ? t('status.notAuthorized')
                : t('status.loadTripFailed')}
        </main>
        <BottomNav />
      </>
    );
  }

  const { trip, days } = bundle;
  const endYear = trip.endDate.slice(0, 4);
  const tripName = trip.title.replace(/\s*\d{4}$/, '').toUpperCase();

  const commit = (dayNo: number) => {
    goToDay(dayNo, trip.id);
    navigateWithTransition(`/day/${dayNo}`);
  };

  return (
    <>
      <main className="wp-trip">
        <header className="wp-trip__header">
          <h1 className="wp-trip__title">{tripName}</h1>
          <div className="wp-trip__tags">
            <span className="wp-trip__tag">
              {isoDay(trip.startDate, locale)} — {isoDay(trip.endDate, locale)}, {endYear}
            </span>
            <span className="wp-trip__tag">{t('trip.days', { count: days.length })}</span>
          </div>
        </header>

        <div className="wp-trip__days wp-stagger">
          {days.map((day) => (
            <DaySection key={day.no} day={day} locale={locale} onGoToDay={() => commit(day.no)} />
          ))}
        </div>
      </main>
      <BottomNav />
    </>
  );
}
