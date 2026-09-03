import type { BundleCluster, BundleDay, BundleFixedEvent } from '@/types/bundle';

/**
 * Resolves `day.flow` into render blocks.
 *
 * `flow` IS the presentation order — the same contract as `cluster.flow` one level down
 * (hard rule 2). It is authored, reconstructed from the source itinerary's document
 * order, and rendered exactly as sequenced.
 *
 * NOTHING HERE INFERS ORDER. An earlier version of this file derived the interleave from
 * `time`, `startWindow` and `durationMinutes`, because the bundle had no field that
 * expressed it. That heuristic reproduced 9 of 10 days but could not place Day 9's
 * Cannaregio cluster, which has no `startWindow` and is followed by untimed return
 * transport — with 22 of 44 events carrying `time: null` and `startWindow` present on
 * only 4 clusters, no total order was derivable. `day.flow` supplies it, so the
 * heuristic is gone rather than kept as a fallback: two orderings would mean the
 * rendered sequence depends on which one wins.
 *
 * `time`, `startWindow` and `durationMinutes` are display data and constraints here.
 * They never influence sequence.
 */

export type DayBlock =
  | { kind: 'events'; key: string; events: BundleFixedEvent[] }
  | { kind: 'cluster'; key: string; cluster: BundleCluster };

export function composeDay(day: BundleDay): DayBlock[] {
  const eventsByOrd = new Map(day.fixedEvents.map((event) => [event.ord, event]));
  const clustersByNo = new Map(day.clusters.map((cluster) => [cluster.no, cluster]));

  const blocks: DayBlock[] = [];

  /** Consecutive events coalesce into one run, so a transit chain reads as a block. */
  const pushEvent = (event: BundleFixedEvent) => {
    const tail = blocks[blocks.length - 1];
    if (tail?.kind === 'events') {
      tail.events.push(event);
      return;
    }
    blocks.push({ kind: 'events', key: `events-${event.ord}`, events: [event] });
  };

  const pushCluster = (cluster: BundleCluster) => {
    blocks.push({ kind: 'cluster', key: `cluster-${cluster.no}`, cluster });
  };

  for (const node of day.flow) {
    if (node.type === 'event') {
      const event = eventsByOrd.get(node.eventOrd);
      if (event) {
        pushEvent(event);
        eventsByOrd.delete(node.eventOrd);
      }
      continue;
    }
    const cluster = clustersByNo.get(node.clusterNo);
    if (cluster) {
      pushCluster(cluster);
      clustersByNo.delete(node.clusterNo);
    }
  }

  /*
   * Completeness net, not an ordering strategy. The seed validator proves `flow`
   * consumes every event and cluster exactly once, so both maps should be empty here.
   * If a future payload violates that, the traveller still sees the content instead of
   * a day with rows missing — appended in `ord` order, which is a stated fallback
   * rather than a guess at chronology.
   */
  for (const event of [...eventsByOrd.values()].sort((a, b) => a.ord - b.ord)) {
    pushEvent(event);
  }
  for (const cluster of [...clustersByNo.values()].sort((a, b) => a.ord - b.ord)) {
    pushCluster(cluster);
  }

  return blocks;
}

/** Travel-only bookends render events alone — never an empty Cluster section (§5.6). */
export function isTravelOnlyDay(day: BundleDay): boolean {
  return day.clusters.length === 0;
}
