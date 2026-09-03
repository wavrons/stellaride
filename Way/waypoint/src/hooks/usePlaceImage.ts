import { useEffect, useState } from 'react';
import { resolveImageUrl } from '@/lib/placeImage';

export interface PlaceImageState {
  /** Object URL for <img src>, or null. Null means render the text fallback. */
  url: string | null;
  loading: boolean;
}

/**
 * Resolve a `BundlePlace.image` storage path to a renderable URL, and revoke the
 * object URL on unmount so blobs do not leak.
 *
 * Today every place has `image: null`, so this returns `{url: null}` everywhere and
 * the text fallback is the live path. That is intended — build the fallback first and
 * images light up later with no refactor.
 *
 *   const { url, loading } = usePlaceImage(place.image);
 *   if (!url) return <TextOnlyRow place={place} />;
 */
export function usePlaceImage(path: string | null | undefined): PlaceImageState {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!path);

  useEffect(() => {
    if (!path) {
      setUrl(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    let objectUrl: string | null = null;
    setLoading(true);

    resolveImageUrl(path)
      .then((resolved) => {
        if (cancelled) {
          // Resolved after unmount — revoke immediately or it leaks.
          if (resolved) URL.revokeObjectURL(resolved);
          return;
        }
        objectUrl = resolved;
        setUrl(resolved);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setUrl(null);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);

  return { url, loading };
}
