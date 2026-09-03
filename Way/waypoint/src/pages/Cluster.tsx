import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useActiveTripBundle } from '@/hooks/useActiveTripBundle';
import { ClusterView } from '@/components/cluster';
import {
  ItemDetailOverlay,
  PhotoViewer,
  useItemDetail,
  type PhotoViewerState,
} from '@/components/overlay';
import type { BundlePlace } from '@/types/bundle';
import './Cluster.css';

/**
 * Cluster full page — `/cluster/:dayNo/:clusterNo` (PRD §8).
 *
 * NO BOTTOM NAV (hard rule 10, design-spec §6.7). `BottomNav` is simply not mounted
 * here; it is not hidden by a prop, so there is no way for it to leak back in.
 *
 * LAYER STRUCTURE, and the reason for it:
 *
 *   .wp-page-layer   <- all cluster content; this is what blurs
 *   PhotoViewer      <- sibling
 *   ItemDetailOverlay<- sibling
 *
 * The overlays MUST be siblings of the blurred layer, never descendants. A CSS `filter`
 * establishes a containing block and blurs the whole subtree, so a sheet nested inside
 * would blur along with the page behind it. Keeping them siblings is also what lets the
 * complete underlying page stay rendered and blur as ONE layer — including the parts
 * hidden behind the sheet — which is exactly what hard rule 17 requires and what a
 * visible-area `backdrop-filter` cannot do.
 */
export default function Cluster() {
  const { dayNo, clusterNo } = useParams();
  const { t } = useTranslation();
  const { bundle, loading, error } = useActiveTripBundle();
  const [photo, setPhoto] = useState<PhotoViewerState | null>(null);

  const detail = useItemDetail();

  const resolvedDayNo = Number(dayNo);
  const day = bundle?.days.find((candidate) => candidate.no === resolvedDayNo) ?? null;
  const cluster = day?.clusters.find((candidate) => candidate.no === clusterNo) ?? null;

  const onOpenDetail = useCallback(
    (place: BundlePlace) => detail.open(place),
    [detail],
  );

  const onOpenPhoto = useCallback((url: string, alt: string) => {
    setPhoto({ url, alt });
  }, []);

  const closePhoto = useCallback(() => setPhoto(null), []);

  return (
    <div className="wp wp-cluster-page">
      <motion.div
        className="wp-page-layer"
        /* Blur the ENTIRE page layer, not a visible-area backdrop-filter (rule 17). */
        animate={{ filter: `blur(${detail.blurPx}px)` }}
        transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
        /* Real completion drives the next step of the choreography — never a timer. */
        onAnimationComplete={detail.onBlurSettled}
        /* The page is inert while an overlay owns the interaction. */
        aria-hidden={detail.isActive || !!photo}
        style={{ pointerEvents: detail.isActive || photo ? 'none' : undefined }}
      >
        {loading ? (
          <p className="wp-cluster-page__status">{t('status.loading')}</p>
        ) : !bundle ? (
          <p className="wp-cluster-page__status">
            {error === 'no-trip'
              ? t('status.noTrip')
              : t('status.loadTripFailed')}
          </p>
        ) : !cluster || !day ? (
          <p className="wp-cluster-page__status">{t('status.clusterMissing')}</p>
        ) : (
          <ClusterView
            cluster={cluster}
            places={bundle.places}
            dayNo={day.no}
            onOpenDetail={onOpenDetail}
            onOpenDescription={detail.openEditorial}
            onOpenPhoto={onOpenPhoto}
          />
        )}
      </motion.div>

      <PhotoViewer photo={photo} onClose={closePhoto} />
      <ItemDetailOverlay detail={detail} city={day?.city} />
    </div>
  );
}
