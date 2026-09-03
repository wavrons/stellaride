import type { BundleDay, BundlePlace } from '@/types/bundle';
import { DayHeader } from './DayHeader';
import { DayClusterPreview } from './DayClusterPreview';
import { TravelOnlyDaySummary } from './FixedEventRow';
import { composeDay } from './dayComposition';
import './day.css';

export interface DayViewProps {
  /** Shown on the back link, so the way out names where it goes. */
  tripName?: string;
  day: BundleDay;
  places: Record<string, BundlePlace>;
}

/**
 * The Day screen body (design-spec §5, PRD FR-02).
 *
 * Props in, nothing fetched here — the page above owns data. That keeps the swap from
 * `loadDevFixture()` to `useTripBundle()` a one-line change.
 *
 * No timeline, no Work Window tile, no schedule rail (hard rule 15). Travel-only Day 1
 * and Day 10 get a bookend summary rather than event rows, so they have useful content
 * without becoming a schedule screen.
 */
export function DayView({ day, places, tripName }: DayViewProps) {
  const blocks = composeDay(day);
  const hasClusters = day.clusters.length > 0;

  return (
    <div className="wp-day">
      <DayHeader day={day} tripName={tripName} />

      <div className="wp-day__flow wp-stagger">
        {!hasClusters ? <TravelOnlyDaySummary day={day} /> : null}
        {blocks.map((block, i) => {
          if (!hasClusters) return null;
          if (block.kind !== 'cluster') {
            /*
             * On a day that HAS clusters, the clusters are the content and fixed events
             * are logistics noise — breakfast, check-out, "leave the hotel", the walk to
             * the station. Rendering them put a wall of operational text above and below
             * every cluster, which is the timeline in prose form.
             *
             * Travel-only days (1 and 10) render TravelOnlyDaySummary above instead.
             *
             * The rule is structural rather than a list of exceptions: `kind` cannot
             * separate "Apple Special Event" from "早餐" — both are kind 'event' with a
             * time — and matching on the label text would be exactly the render-time
             * string parsing the spec forbids.
             */
            if (hasClusters) return null;
            /*
             * An event run immediately before a Cluster is that Cluster's context — the
             * Day 5 Apple Event and sunset belong to Sunset Walk, not to the day. It is
             * handed to the Cluster below and not rendered here, so it can never become
             * a day-level schedule block.
             */
            const next = blocks[i + 1];
            if (next?.kind === 'cluster') return null;
            return null;
          }

          return (
            <DayClusterPreview
              key={block.key}
              cluster={block.cluster}
              places={places}
              dayNo={day.no}
              daySunset={day.sunset}
            />
          );
        })}
      </div>
    </div>
  );
}
