import { useCallback, useEffect, useRef, useState } from 'react';
import type { BundlePlace } from '@/types/bundle';
import { acquireMotionLock } from './motionTransaction';

/**
 * The Item Detail state machine and its blur choreography (design-spec §8.2, PRD FR-05,
 * hard rules 16–17).
 *
 * Lives in a hook rather than the overlay component because the blur applies to the
 * PAGE layer, which is a sibling of the overlay, not an ancestor or a child. A CSS
 * `filter` creates a containing block, so if the sheet were inside the blurred element
 * the sheet would blur too. The page owns the blurred layer; this hook owns the sequence
 * and both layers report real completion into it.
 *
 * Open:   sheet enters -> ENTER COMPLETES -> page blurs 0->8 -> BLUR COMPLETES -> unlock
 * Close:  sheet exits  -> EXIT COMPLETES  -> page blurs 8->0 -> BLUR COMPLETES -> unlock
 *
 * The two finite transitions never overlap, and each step is advanced by an animation
 * completion callback. There is no `setTimeout` anywhere in this file, by requirement.
 *
 * At >=700px the Side Panel presentation applies no blur at all — background stays fully
 * sharp (§8.3) — but the sequence is still serialized through the same lock, so the
 * behavioural contract is identical across the breakpoint.
 */

export const ITEM_DETAIL_BREAKPOINT = 700;
export const PAGE_BLUR_PX = 8;

export type DetailPhase =
  | 'closed'
  | 'entering'
  | 'blurring'
  | 'open'
  | 'exiting'
  | 'unblurring';

export type DetailPresentation = 'sheet' | 'panel';

/** Long-form editorial copy shown in the sheet — a Cluster description, not a place. */
export interface EditorialDetail {
  title: string;
  body: string;
}

export interface ItemDetailController {
  place: BundlePlace | null;
  /** Set instead of `place` when the sheet is showing editorial copy. */
  editorial: EditorialDetail | null;
  phase: DetailPhase;
  presentation: DetailPresentation;
  /** True from the first frame of opening until fully closed. */
  isActive: boolean;
  /** Target for the sheet/panel transform: true = in, false = out. */
  presented: boolean;
  /** Target blur for the page layer, in px. Always 0 for the Side Panel. */
  blurPx: number;
  /** True once the choreography has fully settled and input is safe. */
  interactive: boolean;
  open: (place: BundlePlace) => void;
  /** Open the same sheet with editorial copy: no map action, no operational rows. */
  openEditorial: (detail: EditorialDetail) => void;
  requestClose: () => void;
  /** Wire to the sheet/panel's own onAnimationComplete. */
  onSheetSettled: () => void;
  /** Wire to the page layer's onAnimationComplete. */
  onBlurSettled: () => void;
}

function useIsWide(breakpoint: number): boolean {
  const [wide, setWide] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= breakpoint,
  );

  useEffect(() => {
    const query = window.matchMedia(`(min-width: ${breakpoint}px)`);
    const update = () => setWide(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [breakpoint]);

  return wide;
}

export function useItemDetail(): ItemDetailController {
  const [place, setPlace] = useState<BundlePlace | null>(null);
  const [editorial, setEditorial] = useState<EditorialDetail | null>(null);
  const [phase, setPhase] = useState<DetailPhase>('closed');
  const release = useRef<(() => void) | null>(null);

  const wide = useIsWide(ITEM_DETAIL_BREAKPOINT);
  const presentation: DetailPresentation = wide ? 'panel' : 'sheet';

  const finish = useCallback(() => {
    release.current?.();
    release.current = null;
  }, []);

  // A route change mid-transition must not leave the global lock held.
  useEffect(() => finish, [finish]);

  const open = useCallback(
    (next: BundlePlace) => {
      if (phase !== 'closed') return;
      const unlock = acquireMotionLock();
      if (!unlock) return;
      release.current = unlock;
      setEditorial(null);
      setPlace(next);
      setPhase('entering');
    },
    [phase],
  );

  const openEditorial = useCallback(
    (detail: EditorialDetail) => {
      if (phase !== 'closed') return;
      const unlock = acquireMotionLock();
      if (!unlock) return;
      release.current = unlock;
      setPlace(null);
      setEditorial(detail);
      setPhase('entering');
    },
    [phase],
  );

  const requestClose = useCallback(() => {
    // Only a settled overlay may begin closing; mid-choreography input is ignored.
    if (phase !== 'open') return;
    const unlock = acquireMotionLock();
    if (!unlock) return;
    release.current = unlock;
    setPhase('exiting');
  }, [phase]);

  /*
   * The presentation decides what follows its own enter/exit, because the Side Panel has
   * no blur step: for it, the panel settling IS the end of the sequence (§8.3). Deciding
   * that here keeps one state machine and, more importantly, avoids advancing phases
   * from an effect — an effect that fixes up state it just observed is a cascading
   * render, and it would also mean the panel briefly entered a phase it never has.
   */
  const onSheetSettled = useCallback(() => {
    setPhase((current) => {
      if (presentation === 'panel') {
        if (current === 'entering') {
          finish();
          return 'open';
        }
        if (current === 'exiting') {
          finish();
          setPlace(null);
          return 'closed';
        }
        return current;
      }
      if (current === 'entering') return 'blurring';
      if (current === 'exiting') return 'unblurring';
      return current;
    });
  }, [presentation, finish]);

  const onBlurSettled = useCallback(() => {
    setPhase((current) => {
      if (current === 'blurring') {
        finish();
        return 'open';
      }
      if (current === 'unblurring') {
        finish();
        setPlace(null);
        return 'closed';
      }
      return current;
    });
  }, [finish]);

  const isActive = phase !== 'closed';
  const presented = phase === 'entering' || phase === 'blurring' || phase === 'open';
  const blurPx =
    presentation === 'sheet' &&
    (phase === 'blurring' || phase === 'open' || phase === 'exiting')
      ? PAGE_BLUR_PX
      : 0;

  return {
    place,
    editorial,
    phase,
    presentation,
    isActive,
    presented,
    blurPx,
    interactive: phase === 'open',
    open,
    openEditorial,
    requestClose,
    onSheetSettled,
    onBlurSettled,
  };
}
