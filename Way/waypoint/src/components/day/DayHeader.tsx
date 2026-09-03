import { Link } from 'react-router-dom';
import { CaretLeft } from '@phosphor-icons/react';
import type { BundleDay } from '@/types/bundle';
import { formatDayDate, pickText } from '@/components/waypoint';
import { useAppLocale } from '@/i18n';
import './day.css';

/**
 * Day identity (design-spec §5.2, §14.7).
 *
 *   TRIP                       Sep 09 (Wed)
 *   ROVINJ
 *   Old Town · Apple Event · Sunset
 *
 * The city is SANS — §11.4 retired the serif proposal. The date stays neutral; lime is
 * reserved for cluster numbers and active state.
 *
 * `workWindow` is a compact line, never a tile (hard rule 11 / PRD FR-02). It is the
 * one place the after-13:30 constraint appears on Day 4/5/6, which is why the cluster
 * previews suppress their duplicate `startWindow`.
 */
export function DayHeader({ day, tripName }: { day: BundleDay; tripName?: string }) {
  const locale = useAppLocale();
  const date = formatDayDate(day.date, day.weekday, locale);
  const subtitle = pickText(day.title, locale) ?? pickText(day.theme, locale);

  return (
    <header className="wp-day-header">
      <div className="wp-day-header__row">
        {/* Back to Trip, mirroring the Cluster page's "‹ DAY 05". Neutral and small:
            it is a way out, not the page's identity, so it does not take the accent. */}
        <Link to="/trip" className="wp-day-header__back">
          <CaretLeft size={13} weight="bold" />
          <span>{tripName ? 'TRIP' : 'BACK'}</span>
        </Link>
        {date ? <span className="wp-day-header__date">{date}</span> : null}
      </div>

      {/* Localised city when the active locale has one; the canonical name otherwise.
          One language, never a bilingual pair (design-spec §17). */}
      <h1 className="wp-day-header__city">{pickText(day.cityLocalized, locale) ?? day.city}</h1>

      {subtitle ? <p className="wp-day-header__subtitle">{subtitle}</p> : null}

      {/*
        * The work constraint is intentionally NOT rendered here. Design-spec §5.2 and
        * PRD FR-02 allow a compact line, but the Day page must go header -> theme ->
        * Clusters with no operational text in between, and that outranks it.
        *
        * The constraint is not lost: `startWindow` still carries it on the Clusters it
        * actually governs, which is where it belongs.
        */}
    </header>
  );
}
