import { supabase } from '@/lib/supabase';

/**
 * Resolves a `BundlePlace.image` storage path to something an <img> can render.
 *
 * `image` is a path (`<tripId>/<slug>.webp`), not a URL, and the `trip-images` bucket
 * is private — object names would otherwise leak the itinerary's place list. So a URL
 * has to be signed, and signed URLs expire, which makes them useless offline.
 *
 * The fix: sign once, fetch the bytes, keep the blob in Cache Storage keyed by path.
 * Afterwards the image resolves with no network and no valid signature.
 *
 * Returns null when the image cannot be resolved — no path, offline with nothing
 * cached, or a failed fetch. Callers must render their text fallback on null; never
 * show a broken image.
 */
const BUCKET = 'trip-images';
const CACHE_NAME = 'waypoint-images-v1';
const SIGNED_TTL_SECONDS = 60 * 60;

function cacheStorageAvailable(): boolean {
  return typeof caches !== 'undefined' && typeof window !== 'undefined' && window.isSecureContext;
}

/** Cache Storage needs an absolute URL as a key; this one is never fetched. */
function cacheKeyFor(path: string): string {
  return `${window.location.origin}/__image-cache__/${path}`;
}

async function readFromCache(path: string): Promise<Blob | null> {
  if (!cacheStorageAvailable()) return null;
  try {
    const cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(cacheKeyFor(path));
    return hit ? await hit.blob() : null;
  } catch {
    return null;
  }
}

async function writeToCache(path: string, blob: Blob): Promise<void> {
  if (!cacheStorageAvailable()) return;
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(cacheKeyFor(path), new Response(blob));
  } catch {
    // Quota or private mode. The image still renders this session.
  }
}

async function fetchAndCache(path: string): Promise<Blob | null> {
  try {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, SIGNED_TTL_SECONDS);
    if (error || !data?.signedUrl) return null;

    const res = await fetch(data.signedUrl);
    if (!res.ok) return null;

    const blob = await res.blob();
    await writeToCache(path, blob);
    return blob;
  } catch {
    return null;
  }
}

/**
 * Resolve one image path to an object URL.
 *
 * IMPORTANT: the caller owns the returned URL and must `URL.revokeObjectURL` it when
 * done, or the blob leaks for the life of the document. Prefer `usePlaceImage`, which
 * handles that.
 */
export async function resolveImageUrl(path: string | null | undefined): Promise<string | null> {
  if (!path) return null;

  const cached = await readFromCache(path);
  if (cached) return URL.createObjectURL(cached);

  if (!navigator.onLine) return null;

  const fresh = await fetchAndCache(path);
  return fresh ? URL.createObjectURL(fresh) : null;
}

/** True when the image is already available without network. */
export async function isImageCached(path: string | null | undefined): Promise<boolean> {
  if (!path) return false;
  return (await readFromCache(path)) !== null;
}

/**
 * Warm the cache for a set of paths. Call before departure (A7) so the trip's imagery
 * survives airplane mode. Sequential on purpose — this competes with the trip bundle
 * for a phone's connection, and a burst of parallel fetches is worse than slightly
 * slower warming.
 */
export async function prefetchImages(
  paths: Array<string | null | undefined>,
  onProgress?: (done: number, total: number) => void,
): Promise<{ cached: number; failed: number }> {
  const todo = paths.filter((p): p is string => !!p);
  let cached = 0;
  let failed = 0;

  for (const [i, path] of todo.entries()) {
    if (await readFromCache(path)) {
      cached++;
    } else if (navigator.onLine && (await fetchAndCache(path))) {
      cached++;
    } else {
      failed++;
    }
    onProgress?.(i + 1, todo.length);
  }
  return { cached, failed };
}

export async function clearImageCache(): Promise<void> {
  if (!cacheStorageAvailable()) return;
  try {
    await caches.delete(CACHE_NAME);
  } catch {
    /* nothing useful to do */
  }
}

/**
 * External map link for a place (Build Spec §6.9), in priority order:
 *   1. numeric coordinates -> a geo/maps deep link that works offline
 *   2. a verified mapsUrl or address -> an online search
 *   3. name + city -> an online search
 *
 * `coordinatePrecision: 'unresolved'` has null coordinates by contract, so it falls
 * through to an address search and never produces a fabricated pin.
 */
export function mapsLink(
  place: {
    name: string;
    lat: number | null;
    lng: number | null;
    address: string | null;
    mapsUrl: string | null;
  },
  cityFallback?: string,
): string | null {
  if (place.lat !== null && place.lng !== null) {
    const label = encodeURIComponent(place.name);
    return `https://maps.apple.com/?ll=${place.lat},${place.lng}&q=${label}`;
  }
  if (place.mapsUrl) return place.mapsUrl;
  if (place.address) {
    return `https://maps.apple.com/?q=${encodeURIComponent(place.address)}`;
  }
  const query = [place.name, cityFallback].filter(Boolean).join(', ');
  return query ? `https://maps.apple.com/?q=${encodeURIComponent(query)}` : null;
}

/** True when the map action works with no network — i.e. we have real coordinates. */
export function isMapLinkOfflineCapable(place: { lat: number | null; lng: number | null }): boolean {
  return place.lat !== null && place.lng !== null;
}
