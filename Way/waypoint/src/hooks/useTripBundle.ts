import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { readCache, writeCache, type CachedBundle } from '@/lib/tripCache';
import type { TripBundle } from '@/types/bundle';

/** Bounded, not unlimited. The old code refetched a 404ing table forever. */
const MAX_ATTEMPTS = 3;
const BACKOFF_MS = [400, 1200, 3000];

export interface TripBundleState {
  bundle: TripBundle | null;
  /** True only while we have nothing to show. A background refresh does not block. */
  loading: boolean;
  /** Set when the network attempt failed. Cached content may still be rendered. */
  error: string | null;
  /** Where the rendered bundle came from. */
  source: 'cache' | 'network' | null;
  /** ISO timestamp of the cached copy, for the quiet "last synced" line. */
  fetchedAt: string | null;
  online: boolean;
  refresh: () => void;
}

/**
 * Cache-first, then refresh in the background (Build Spec §5.4).
 *
 * Renders from localStorage immediately when a cached copy exists, so a cold start in
 * a Croatian tunnel shows the itinerary rather than a spinner. The network result then
 * replaces it silently if it arrives.
 */
export function useTripBundle(tripId: string | null): TripBundleState {
  const [bundle, setBundle] = useState<TripBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<'cache' | 'network' | null>(null);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [nonce, setNonce] = useState(0);

  // Guards a genuine React 18 StrictMode / re-render double-fetch, and lets an
  // in-flight request be abandoned when tripId changes.
  const requestRef = useRef(0);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    if (!tripId) {
      setBundle(null);
      setLoading(false);
      setSource(null);
      return;
    }

    const request = ++requestRef.current;
    const isStale = () => requestRef.current !== request;
    let cancelled = false;

    // 1. Paint from cache immediately, if it is for this trip.
    const cached: CachedBundle | null = readCache();
    if (cached && cached.offlineTripId === tripId) {
      setBundle(cached.bundle);
      setFetchedAt(cached.fetchedAt);
      setSource('cache');
      setLoading(false);
    } else {
      setLoading(true);
    }

    // 2. Refresh from the network, bounded.
    (async () => {
      if (!navigator.onLine) {
        if (!isStale() && !cached) {
          setLoading(false);
          setError('offline');
        }
        return;
      }

      let lastError: string | null = null;

      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        if (cancelled || isStale()) return;

        const { data, error: rpcError } = await supabase.rpc('get_trip_bundle', {
          p_trip_id: tripId,
        });

        if (cancelled || isStale()) return;

        if (!rpcError && data) {
          const fresh = data as TripBundle;
          const written = writeCache(tripId, fresh);
          setBundle(fresh);
          setSource('network');
          setFetchedAt(written?.fetchedAt ?? new Date().toISOString());
          setError(null);
          setLoading(false);
          return;
        }

        // A null payload is not a transport failure: RLS says this user cannot read
        // this trip. Retrying cannot change that, so stop immediately.
        if (!rpcError && data === null) {
          setError('not-authorized');
          setLoading(false);
          return;
        }

        lastError = rpcError?.message ?? 'unknown error';
        if (attempt < MAX_ATTEMPTS - 1) {
          await new Promise((r) => setTimeout(r, BACKOFF_MS[attempt]));
        }
      }

      if (cancelled || isStale()) return;
      setError(lastError);
      setLoading(false); // cached content, if any, stays on screen
    })();

    return () => {
      cancelled = true;
    };
  }, [tripId, nonce]);

  return { bundle, loading, error, source, fetchedAt, online, refresh };
}
