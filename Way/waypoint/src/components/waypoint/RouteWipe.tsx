import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  createPath,
  useLocation,
  useNavigate,
  type NavigateOptions,
  type To,
} from 'react-router-dom';
import { RouteTransitionContext } from './RouteTransitionContext';
import './route-wipe.css';

type WipePhase = 'cover' | 'reveal' | null;

interface TransitionTarget {
  to: To;
  options?: NavigateOptions;
}

const TRANSITION_QUOTES = [
  'A map is only the beginning of attention.',
  'Every arrival rewrites the shape of a day.',
  'The best streets are read slowly.',
  'Distance becomes memory when you give it time.',
  'A city opens first at walking speed.',
  'The route matters, but the pauses explain it.',
  'Travel turns the ordinary into a landmark.',
  'Some places ask for less hurry.',
  'The next page begins before the border.',
  'Pack light, look twice, stay curious.',
];

function pathOf(to: To): string {
  return typeof to === 'string' ? to : createPath(to);
}

function fullPath(location: ReturnType<typeof useLocation>): string {
  return `${location.pathname}${location.search}${location.hash}`;
}

/**
 * Sequenced route transition controller.
 *
 * The old implementation waited for `pathname` to change before drawing the wipe. That
 * means the destination page could paint for a frame, then get covered, which reads as a
 * flash. This starts the cover first, waits for it to fill the viewport, navigates while
 * fully covered, then reveals the new page top-to-bottom.
 *
 * Internal anchors are intercepted in the capture phase, so ordinary `Link` / `NavLink`
 * usage gets the same sequencing without every component inventing its own wrapper.
 */
export function RouteTransitionProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<WipePhase>(null);
  const [wipeId, setWipeId] = useState(0);
  const [transitionPath, setTransitionPath] = useState(() => fullPath(location));
  const [quote, setQuote] = useState(TRANSITION_QUOTES[0]);
  const phaseRef = useRef<WipePhase>(null);
  const locationRef = useRef(location);
  const pendingRef = useRef<TransitionTarget | null>(null);
  const queuedRef = useRef<TransitionTarget | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    locationRef.current = location;
  }, [location]);

  const begin = useCallback((target: TransitionTarget) => {
    pendingRef.current = target;
    setTransitionPath(pathOf(target.to));
    setQuote(TRANSITION_QUOTES[Math.floor(Math.random() * TRANSITION_QUOTES.length)]);
    setWipeId((id) => id + 1);
    setPhase('cover');
  }, []);

  const navigateWithTransition = useCallback(
    (to: To, options?: NavigateOptions) => {
      const nextPath = pathOf(to);
      if (nextPath === fullPath(locationRef.current)) return;

      const target = { to, options };
      if (phaseRef.current) {
        queuedRef.current = target;
        setTransitionPath(nextPath);
        return;
      }

      begin(target);
    },
    [begin],
  );

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.altKey ||
        event.ctrlKey ||
        event.shiftKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest<HTMLAnchorElement>('a[href]');
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;

      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#')) return;

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;

      const to = `${url.pathname}${url.search}${url.hash}`;
      if (to === fullPath(locationRef.current)) return;

      event.preventDefault();
      navigateWithTransition(to);
    };

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [navigateWithTransition]);

  const handleAnimationEnd = useCallback(() => {
    if (phaseRef.current === 'cover') {
      const target = pendingRef.current;
      if (target) navigate(target.to, target.options);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => setPhase('reveal'));
      });
      return;
    }

    if (phaseRef.current === 'reveal') {
      const queued = queuedRef.current;
      pendingRef.current = null;
      queuedRef.current = null;

      if (queued && pathOf(queued.to) !== fullPath(locationRef.current)) {
        begin(queued);
      } else {
        setPhase(null);
      }
    }
  }, [begin, navigate]);

  const visualPath = phase ? transitionPath : fullPath(location);

  return (
    <RouteTransitionContext.Provider value={{ navigateWithTransition, visualPath }}>
      {children}
      {phase ? (
        <div
          key={wipeId}
          className={`wp-wipe wp-wipe--${phase}`}
          aria-hidden="true"
          onAnimationEnd={handleAnimationEnd}
        >
          <p className="wp-wipe__quote">{quote}</p>
        </div>
      ) : null}
    </RouteTransitionContext.Provider>
  );
}
