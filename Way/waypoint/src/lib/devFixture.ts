import type { TripBundle } from '@/types/bundle';

/**
 * The ONLY sanctioned way to reach `src/fixtures/bundle.sample.json`.
 *
 * The fixture holds real itinerary content, which must never appear in a production
 * bundle (Build Spec T3 scans built assets for exactly this). Vite statically replaces
 * `import.meta.env.DEV` with `false` in a production build, so the branch below is
 * dead-code eliminated and the dynamic import is dropped from the output entirely.
 *
 * Therefore: never `import bundle from '@/fixtures/bundle.sample.json'` directly in a
 * component. A static import ships the itinerary to production and fails T3.
 */
export async function loadDevFixture(): Promise<TripBundle | null> {
  if (!import.meta.env.DEV) return null;
  const mod = await import('@/fixtures/bundle.sample.json');
  return mod.default as unknown as TripBundle;
}
