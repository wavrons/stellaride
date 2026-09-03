import { useEffect, type RefObject } from 'react';

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  'input:not([disabled])',
  'textarea:not([disabled])',
  'select:not([disabled])',
].join(',');

/**
 * Traps focus inside an active overlay and restores it on close (design-spec §18).
 *
 * Required for both the Bottom Sheet and the Photo Viewer. The Side Panel needs it too:
 * its background stays visually sharp, which makes it easy to assume the page behind is
 * still interactive — it is not, and focus must not wander into it.
 *
 * Escape closes, which is the keyboard equivalent of the explicit close control.
 */
export function useFocusTrap(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  onEscape?: () => void,
) {
  useEffect(() => {
    if (!active) return;

    const container = ref.current;
    if (!container) return;

    const previous = document.activeElement as HTMLElement | null;

    // Focus the container itself rather than its first control, so a screen reader
    // announces the overlay instead of jumping straight to "Close".
    container.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onEscape?.();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);

      if (!focusable.length) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const current = document.activeElement;

      if (event.shiftKey && (current === first || current === container)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      // Only steal focus back if it is still inside the overlay being torn down.
      if (previous && container.contains(document.activeElement)) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [ref, active, onEscape]);
}
