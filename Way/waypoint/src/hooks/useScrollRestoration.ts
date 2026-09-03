import { useEffect, useRef } from 'react';
import { useTripStore } from '@/store/tripStore';

/**
 * Preserve a scrollable view's position across unmounts.
 *
 * The router remounts a page every time you leave and return, so "go to Day, come back
 * to Trip" would otherwise always land at the top. That reads as the app forgetting
 * where you were.
 *
 * Two details matter and are easy to get wrong:
 *
 * 1. RESTORE TIMING. Scrolling before the content exists is a no-op — the document is
 *    still short, the browser clamps to its height, and the offset is silently lost.
 *    So restoration waits for `ready` (the data being present) and then for a frame, so
 *    layout has actually happened.
 *
 * 2. SAVING. Saving only on unmount loses the position whenever the page goes away
 *    abruptly. The offset is therefore also tracked while scrolling, throttled through
 *    rAF so it costs nothing.
 */
export function useScrollRestoration(key: string, ready: boolean): void {
  const saveScroll = useTripStore((s) => s.saveScroll);
  const getScroll = useTripStore((s) => s.getScroll);
  const restored = useRef(false);
  const latest = useRef(0);

  // Track position continuously; unmount is too late on its own.
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        latest.current = window.scrollY;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
      // Persist whatever we last saw, including 0 — the user may genuinely be at the top.
      saveScroll(key, latest.current);
    };
  }, [key, saveScroll]);

  useEffect(() => {
    if (!ready || restored.current) return;
    const target = getScroll(key);
    restored.current = true;
    if (target <= 0) return;

    // Two frames: one for React to commit, one for the browser to lay out. Without the
    // second, a tall page has not reached its full height yet and the scroll is clamped.
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.scrollTo(0, target);
        latest.current = target;
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [key, ready, getScroll]);
}
