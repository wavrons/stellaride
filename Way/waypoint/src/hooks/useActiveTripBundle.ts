import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { readCache } from '@/lib/tripCache';
import { loadDevFixture } from '@/lib/devFixture';
import { useTripStore } from '@/store/tripStore';
import { useTripBundle, type TripBundleState } from '@/hooks/useTripBundle';
import type { TripBundle } from '@/types/bundle';

/**
 * The single data entry point for Trip, Day and Cluster.
 *
 * Pages previously called `loadDevFixture()` directly, which returns null in a
 * production build — so production rendered "no trip data" on every screen. This
 * resolves a real trip id and reads the live bundle, with the fixture kept only as a
 * dev convenience when there is no session to read from.
 *
 * Trip id resolution, in order:
 *   1. activeTripId from the store (set by "Go to Day", persisted)
 *   2. the offline cache's offlineTripId — works with no network
 *   3. way_trip_members, which RLS already scopes to this user
 */
export function useActiveTripBundle(): TripBundleState {
  const activeTripId = useTripStore((s) => s.activeTripId);
  const [tripId, setTripId] = useState<string | null>(activeTripId ?? null);
  const [resolving, setResolving] = useState(!activeTripId);
  const [fixture, setFixture] = useState<TripBundle | null>(null);

  useEffect(() => {
    if (activeTripId) {
      setTripId(activeTripId);
      setResolving(false);
      return;
    }

    let cancelled = false;
    setResolving(true);

    void (async () => {
      // Offline-capable: the cache knows which trip it holds.
      const cached = readCache();
      if (cached?.offlineTripId) {
        if (!cancelled) {
          setTripId(cached.offlineTripId);
          setResolving(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from('way_trip_members')
        .select('trip_id')
        .limit(1)
        .maybeSingle();

      if (cancelled) return;
      setTripId(!error && data ? (data.trip_id as string) : null);
      setResolving(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [activeTripId]);

  const state = useTripBundle(tripId);

  // Dev-only convenience: with no session there is no trip to resolve, so fall back to
  // the fixture rather than showing an empty screen while building UI. Vite strips this
  // branch from production, so it can never mask a real production failure.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (resolving || tripId || state.bundle) return;
    void loadDevFixture().then((b) => setFixture(b));
  }, [resolving, tripId, state.bundle]);

  if (import.meta.env.DEV && !state.bundle && fixture) {
    return { ...state, bundle: fixture, loading: false, source: 'cache' };
  }

  return {
    ...state,
    loading: resolving || state.loading,
    // A resolved-to-nothing trip is not "still loading" — it means this account has no
    // trip, which the UI should say plainly rather than spinning forever.
    error: !resolving && !tripId ? 'no-trip' : state.error,
  };
}
