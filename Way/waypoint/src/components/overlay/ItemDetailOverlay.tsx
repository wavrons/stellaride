import { useCallback, useRef, useState } from 'react';
import { motion, useReducedMotion, type PanInfo } from 'framer-motion';
import { X, MapPin } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { mapsLink, isMapLinkOfflineCapable } from '@/lib/placeImage';
import { ui } from '@/components/waypoint';
import { useAppLocale } from '@/i18n';
import { ItemDetailContent } from './ItemDetailContent';
import { useFocusTrap } from './useFocusTrap';
import type { ItemDetailController } from './useItemDetail';
import './overlay.css';

/**
 * Adaptive Item Detail (design-spec §8, PRD FR-05, hard rule 10).
 *
 * Two presentations of ONE content contract:
 *   <700px   Bottom Sheet — content-driven height, page layer blurs behind it
 *   >=700px  Side Panel   — right slide-in, background stays fully sharp
 *
 * `ItemDetailContent` is rendered by both, unchanged. Neither presentation renders an
 * image (hard rule 8) — that is the Photo Viewer's job.
 *
 * The choreography is driven by `useItemDetail`; this component only reports real
 * animation completion into it. Nothing here guesses a duration.
 */

const DISMISS_OFFSET_PX = 96;
const DISMISS_VELOCITY = 500;

export interface ItemDetailOverlayProps {
  detail: ItemDetailController;
  /** Fallback for the map search when a place has no coordinates. */
  city?: string;
}

export function ItemDetailOverlay({ detail, city }: ItemDetailOverlayProps) {
  const { t } = useTranslation();
  const locale = useAppLocale();
  const { place, editorial, presentation, isActive, presented, interactive, requestClose } =
    detail;

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [atTop, setAtTop] = useState(true);
  const reduceMotion = useReducedMotion();

  useFocusTrap(containerRef, isActive, requestClose);

  /*
   * Drag-to-dismiss may only take over at scrollTop 0 (design-spec §8.2). Above that, a
   * downward gesture belongs to the content scroll, so the drag listener is disabled
   * outright rather than competing with it.
   */
  const onScroll = useCallback(() => {
    setAtTop((scrollRef.current?.scrollTop ?? 0) <= 0);
  }, []);

  const onDragEnd = useCallback(
    (_: unknown, info: PanInfo) => {
      if (info.offset.y > DISMISS_OFFSET_PX || info.velocity.y > DISMISS_VELOCITY) {
        requestClose();
      }
    },
    [requestClose],
  );

  if (!isActive || (!place && !editorial)) return null;

  const href = place ? mapsLink(place, city) : null;
  const offlineCapable = place ? isMapLinkOfflineCapable(place) : false;

  /* Reduced motion keeps the sequence and collapses the duration (design-spec §15.2) —
   * the completion callbacks still fire, so the state machine never stalls. */
  const transition = reduceMotion
    ? { duration: 0.001 }
    : { type: 'spring' as const, stiffness: 420, damping: 38, mass: 0.9 };

  const sheet = presentation === 'sheet';

  return (
    <div className="wp-overlay" role="presentation">
      {/*
        Transparent, not dimmed. §10.1 removed the dark backdrop: the page-layer blur is
        the hierarchy mechanism, so this element only catches the dismiss tap.
      */}
      <div
        className="wp-overlay__catcher"
        onClick={requestClose}
        aria-hidden="true"
      />

      <motion.div
        ref={containerRef}
        className={sheet ? 'wp-sheet' : 'wp-panel'}
        role="dialog"
        aria-modal="true"
        aria-label={place ? place.name : editorial!.title}
        tabIndex={-1}
        initial={sheet ? { y: '100%' } : { x: '100%' }}
        animate={sheet ? { y: presented ? '0%' : '100%' } : { x: presented ? '0%' : '100%' }}
        transition={transition}
        onAnimationComplete={detail.onSheetSettled}
        drag={sheet && atTop && interactive ? 'y' : false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.4 }}
        onDragEnd={onDragEnd}
      >
        {sheet ? <div className="wp-sheet__grip" aria-hidden="true" /> : null}

        <button
          type="button"
          className="wp-overlay__close"
          onClick={requestClose}
          aria-label={t('detail.closeDetails')}
        >
          <X size={18} />
        </button>

        <div className="wp-overlay__scroll" ref={scrollRef} onScroll={onScroll}>
          {place ? (
            <ItemDetailContent place={place} city={city} />
          ) : (
            /* Editorial copy: a title and prose, no operational rows and no map action —
               a Cluster description has no address to open. */
            <div className="wp-detail__editorial">
              <h2 className="wp-detail__editorial-title">{editorial!.title}</h2>
              {editorial!.body.split('\n\n').map((para, i) => (
                <p className="wp-detail__editorial-body" key={i}>
                  {para}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Sticky primary Map CTA, only when a destination is actually resolvable. */}
        {href ? (
          <div className="wp-overlay__cta">
            <a
              className="wp-overlay__maps"
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open ${place?.name ?? ""} in Maps`}
            >
              <MapPin size={17} />
              <span>{ui('openInMaps', locale)}</span>
              {/* `unresolved` places fall back to an address search, which needs a
                  connection. Saying so beats a dead tap in a tunnel. */}
              {!offlineCapable ? (
                <span className="wp-overlay__maps-hint">{ui('needsNetwork', locale)}</span>
              ) : null}
            </a>
          </div>
        ) : null}
      </motion.div>
    </div>
  );
}
