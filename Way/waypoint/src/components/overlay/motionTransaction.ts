import { useCallback, useEffect, useState } from 'react';

/**
 * Motion Transaction (design-spec §15.2, PRD FR-09, hard rule 16).
 *
 * Finite transitions are serialized globally: one holds the lock, the next may not begin
 * until the current one signals real completion. So tapping a place while the Bottom
 * Sheet is still animating in cannot start a second choreography on top of the first.
 *
 * The lock is released by an animation's completion callback — never by a timer. A
 * `setTimeout` that guesses the duration is exactly what hard rule 16 forbids, and it
 * desynchronises the moment a transition is interrupted or the device is slow.
 *
 * Infinite motion (spinners, skeletons) must NOT acquire this. It never completes, so it
 * would hold the lock forever.
 */

let holder: symbol | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

/** Returns a release function, or null when another transition holds the lock. */
export function acquireMotionLock(): (() => void) | null {
  if (holder) return null;
  const token = Symbol('motion');
  holder = token;
  notify();

  return () => {
    // Only the holder may release, so a stale callback cannot free someone else's lock.
    if (holder !== token) return;
    holder = null;
    notify();
  };
}

export function isMotionLocked(): boolean {
  return holder !== null;
}

/** Test/reset hook for a hard navigation away mid-transition. */
export function resetMotionLock(): void {
  holder = null;
  notify();
}

/** Subscribe to lock state, for disabling controls during a transition. */
export function useMotionLocked(): boolean {
  const [locked, setLocked] = useState(isMotionLocked);

  useEffect(() => {
    const listener = () => setLocked(isMotionLocked());
    listeners.add(listener);
    listener();
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return locked;
}

/**
 * Runs `start` only if the lock is free, handing it the release function. The caller
 * releases from a completion callback.
 */
export function useMotionTransaction() {
  return useCallback((start: (release: () => void) => void) => {
    const release = acquireMotionLock();
    if (!release) return false;
    start(release);
    return true;
  }, []);
}
