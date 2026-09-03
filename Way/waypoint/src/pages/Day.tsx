import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useActiveTripBundle } from '@/hooks/useActiveTripBundle';
import { useScrollRestoration } from '@/hooks/useScrollRestoration';
import { useTripStore } from '@/store/tripStore';
import { DayView } from '@/components/day';
import { BottomNav } from '@/components/waypoint';
import './Day.css';

/**
 * Day page — routes `/day` and `/day/:dayNo` (PRD §8).
 *
 * Data comes from useActiveTripBundle: live RPC, cache-first, with the dev fixture
 * path to it: a static `import` of the fixture would ship the itinerary to production
 * and fail the T3 leak scan (hard rule 1). At integration this whole effect becomes
 * `const { bundle } = useTripBundle(activeTripId)` — DayView already takes props, so
 * nothing below it changes.
 */
export default function Day() {
  const { dayNo } = useParams();
  const { t } = useTranslation();
  const { bundle, loading, error } = useActiveTripBundle();

  const activeDayNo = useTripStore((s) => s.activeDayNo);
  const setActiveDay = useTripStore((s) => s.setActiveDay);

  /*
   * An explicit `/day/:dayNo` is an explicit Day selection, so it commits (PRD §5.4).
   * A bare `/day` reads the stored day and commits nothing.
   */
  const requested = dayNo ? Number(dayNo) : null;
  const resolvedDayNo =
    requested && Number.isInteger(requested) ? requested : activeDayNo ?? 1;

  useEffect(() => {
    if (requested && Number.isInteger(requested) && requested !== activeDayNo) {
      setActiveDay(requested);
    }
  }, [requested, activeDayNo, setActiveDay]);

  const day = bundle?.days.find((candidate) => candidate.no === resolvedDayNo) ?? null;

  // Per day, so returning from a Cluster lands where the cluster was rather than at the
  // top — and switching days does not inherit the previous day's offset.
  useScrollRestoration(`day-${resolvedDayNo}`, Boolean(day));

  return (
    <div className="wp wp-day-page">
      <main className="wp-day-page__main">
        {loading ? (
          <p className="wp-day-page__status">{t('status.loading')}</p>
        ) : !bundle ? (
          <p className="wp-day-page__status">
            {error === 'no-trip'
              ? t('status.noTrip')
              : error === 'not-authorized'
                ? t('status.notAuthorized')
                : t('status.loadTripFailed')}
          </p>
        ) : !day ? (
          <p className="wp-day-page__status">{t('status.dayMissing', { dayNo: resolvedDayNo })}</p>
        ) : (
          <DayView
              day={day}
              places={bundle.places}
              tripName={bundle.trip.title.replace(/\s*\d{4}$/, '').toUpperCase()}
            />
        )}
      </main>
      <BottomNav />
    </div>
  );
}
