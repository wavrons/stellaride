import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { X } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { acquireMotionLock } from './motionTransaction';
import { useFocusTrap } from './useFocusTrap';
import './overlay.css';

/**
 * Full-screen Photo Viewer (design-spec §7, §14.15, PRD FR-04).
 *
 * A system overlay, NOT Item Detail — reached only by tapping a place image, while the
 * card body opens the detail overlay instead (hard rule 9). No bottom nav while open
 * (hard rule 10); it covers the viewport, so the nav is out of the picture by
 * construction rather than by a flag.
 *
 * Single-image viewing is sufficient for v1 (§7). Swiping between images can be added
 * when places have more than one.
 *
 * Serialized through the same Motion Transaction lock as Item Detail, so a fade cannot
 * begin while the sheet is still animating.
 */

export interface PhotoViewerState {
  url: string | null;
  alt: string;
}

export interface PhotoViewerProps {
  photo: PhotoViewerState | null;
  onClose: () => void;
}

/**
 * Mounts the layer only while there is a photo, keyed by URL.
 *
 * The key matters: it gives each photo a fresh layer whose `closing` state starts false,
 * instead of resetting that state from an effect after the fact. Remounting is the
 * honest way to express "this is a new transition", and it keeps setState out of effects.
 */
export function PhotoViewer({ photo, onClose }: PhotoViewerProps) {
  if (!photo?.url) return null;
  return <PhotoLayer key={photo.url} photo={photo} onClose={onClose} />;
}

function PhotoLayer({ photo, onClose }: { photo: PhotoViewerState; onClose: () => void }) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [closing, setClosing] = useState(false);
  const release = useRef<(() => void) | null>(null);

  useEffect(() => {
    release.current = acquireMotionLock();
    return () => {
      release.current?.();
      release.current = null;
    };
  }, []);

  const requestClose = useCallback(() => setClosing(true), []);

  useFocusTrap(containerRef, true, requestClose);

  if (!photo.url) return null;

  const transition = reduceMotion
    ? { duration: 0.001 }
    : { duration: 0.22, ease: [0.4, 0, 0.2, 1] as const };

  return (
    <motion.div
      ref={containerRef}
      className="wp-photo"
      role="dialog"
      aria-modal="true"
      aria-label={photo.alt}
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: closing ? 0 : 1 }}
      transition={transition}
      /* Unmount only once the fade has actually finished — real completion, not a
         guessed delay. The lock is released by the effect cleanup that follows. */
      onAnimationComplete={() => {
        if (closing) onClose();
        else {
          release.current?.();
          release.current = null;
        }
      }}
      onClick={requestClose}
    >
      <button
        type="button"
        className="wp-photo__close"
        onClick={requestClose}
        aria-label={t('detail.closePhoto')}
      >
        <X size={20} />
      </button>
      <img className="wp-photo__img" src={photo.url} alt={photo.alt} />
    </motion.div>
  );
}
