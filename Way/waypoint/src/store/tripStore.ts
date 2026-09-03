import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Browse state and execution state are deliberately separate (PRD §5.4).
 *
 * Reading the Trip book — opening it, expanding a Chapter, expanding a Day — moves
 * only `browsedTripId`. The Day tab must never silently change under the user.
 * Only an explicit "Go to Day" commits `activeTripId` / `activeDayNo`.
 *
 * v1 exposes one trip, but the contract must not collapse into "Trip tab = day picker"
 * or multi-trip browsing later becomes a rewrite.
 */
interface TripState {
  /** The trip currently being read. Changing this has no effect on the Day tab. */
  browsedTripId: string | null;
  /** The trip being executed. Only an explicit Day selection changes this. */
  activeTripId: string | null;
  /** The day being executed, 1-based. */
  activeDayNo: number | null;

  /** Scroll offsets, so Back from a Cluster restores the exact prior context. */
  scrollPositions: Record<string, number>;

  browseTrip: (tripId: string) => void;
  /** The ONLY path from browse state to execution state. */
  goToDay: (dayNo: number, tripId?: string) => void;
  setActiveDay: (dayNo: number) => void;
  saveScroll: (key: string, offset: number) => void;
  getScroll: (key: string) => number;
  reset: () => void;
}

export const useTripStore = create<TripState>()(
  persist(
    (set, get) => ({
      browsedTripId: null,
      activeTripId: null,
      activeDayNo: null,
      scrollPositions: {},

      browseTrip: (tripId) => set({ browsedTripId: tripId }),

      goToDay: (dayNo, tripId) =>
        set((s) => ({
          activeTripId: tripId ?? s.browsedTripId ?? s.activeTripId,
          activeDayNo: dayNo,
        })),

      setActiveDay: (dayNo) => set({ activeDayNo: dayNo }),

      saveScroll: (key, offset) =>
        set((s) => ({ scrollPositions: { ...s.scrollPositions, [key]: offset } })),

      getScroll: (key) => get().scrollPositions[key] ?? 0,

      reset: () =>
        set({
          browsedTripId: null,
          activeTripId: null,
          activeDayNo: null,
          scrollPositions: {},
        }),
    }),
    {
      name: 'waypoint.trip-state',
      // Scroll offsets are per-session noise; browse state is not execution state.
      partialize: (s) => ({ activeTripId: s.activeTripId, activeDayNo: s.activeDayNo }),
    },
  ),
);
