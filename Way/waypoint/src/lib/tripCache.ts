import type { TripBundle } from '@/types/bundle';

/**
 * Offline cache for exactly one trip bundle (Build Spec §5.4, FR-07).
 *
 * The bundle contains no sensitive booking values — `get_trip_bundle` excludes
 * `way_bookings` at the SQL level, so nothing sensitive can reach localStorage here
 * even by accident.
 *
 * Storage is plaintext. The device gate in `deviceGate.ts` is a UX lock over it, not
 * encryption; that tradeoff is why bookings stay out of the bundle entirely.
 */
const KEY = 'waypoint.trip-cache';

export interface CachedBundle {
  offlineTripId: string;
  fetchedAt: string;
  bundle: TripBundle;
}

export function readCache(): CachedBundle | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedBundle;
    if (!parsed?.offlineTripId || !parsed?.bundle?.days) return null;
    return parsed;
  } catch {
    // Private mode, cleared site data, quota games, or a corrupt entry.
    return null;
  }
}

export function writeCache(tripId: string, bundle: TripBundle): CachedBundle | null {
  const entry: CachedBundle = {
    offlineTripId: tripId,
    fetchedAt: new Date().toISOString(),
    bundle,
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(entry));
    return entry;
  } catch {
    // Over quota or storage unavailable. The app must still work online, so a failed
    // write is not fatal — it only means this session has no offline copy.
    return null;
  }
}

export function clearCache(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing useful to do */
  }
}

/**
 * Which trip to hold offline, when we are online and free to choose (FR-07):
 *   1. the trip currently in progress
 *   2. else the nearest upcoming trip
 *   3. else the most recently ended trip
 *
 * Once offline, the choice is frozen — see `resolveOfflineTripId`.
 */
export function selectOfflineTripId(
  trips: Array<{ id: string; startDate: string; endDate: string }>,
  now = new Date(),
): string | null {
  if (!trips.length) return null;
  const t = now.getTime();
  const start = (x: { startDate: string }) => Date.parse(`${x.startDate}T00:00:00`);
  const end = (x: { endDate: string }) => Date.parse(`${x.endDate}T23:59:59`);

  const inProgress = trips.filter((x) => start(x) <= t && t <= end(x));
  if (inProgress.length) {
    return inProgress.sort((a, b) => end(a) - end(b))[0].id;
  }
  const upcoming = trips.filter((x) => start(x) > t);
  if (upcoming.length) {
    return upcoming.sort((a, b) => start(a) - start(b))[0].id;
  }
  return trips.slice().sort((a, b) => end(b) - end(a))[0].id;
}

/**
 * Freeze semantics. Offline, the cached trip is the only trip that exists — never
 * recompute, or losing connectivity mid-trip could swap the itinerary underfoot.
 */
export function resolveOfflineTripId(
  online: boolean,
  cached: CachedBundle | null,
  trips: Array<{ id: string; startDate: string; endDate: string }>,
): string | null {
  if (!online) return cached?.offlineTripId ?? null;
  return selectOfflineTripId(trips) ?? cached?.offlineTripId ?? null;
}
