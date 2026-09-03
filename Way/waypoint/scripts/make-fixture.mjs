// Regenerate src/fixtures/bundle.sample.json from the live get_trip_bundle RPC.
//
//   SUPABASE_SERVICE_ROLE_KEY='<key>' npm run fixture
//
// The fixture IS the real RPC output, so UI built against it cannot drift from what
// the app receives at runtime. Re-run whenever the RPC or the seed changes.
//
// The fixture contains real itinerary content and must never reach a production
// bundle. See src/lib/devFixture.ts -- it is only importable behind import.meta.env.DEV,
// which Vite statically eliminates in a production build.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { requireSupabase, REPO_ROOT } from './load-env.mjs';

const { url, key } = requireSupabase();
const TRIP_TITLE = process.env.TRIP_TITLE || 'Project Croatia 2026';
const OUT = join(REPO_ROOT, 'src', 'fixtures', 'bundle.sample.json');

const db = createClient(url, key, { auth: { persistSession: false } });

const { data: trip, error: tripErr } = await db
  .from('way_trips')
  .select('id')
  .eq('title', TRIP_TITLE)
  .single();
if (tripErr) {
  console.error('trip lookup failed:', tripErr.message);
  process.exit(1);
}

const { data: bundle, error } = await db.rpc('get_trip_bundle', { p_trip_id: trip.id });
if (error) {
  console.error('get_trip_bundle failed:', error.message);
  process.exit(1);
}
if (!bundle) {
  console.error('get_trip_bundle returned null — trip missing or not readable.');
  process.exit(1);
}

// Refuse to write a fixture that contradicts the frozen contract in
// src/types/bundle.ts. Postgres serialises `time` as HH:MM:SS, so a missing cast in the
// RPC silently produced "18:30:00" where the type says HH:mm. Catch it here rather than
// letting the UI defend against it.
const HHMM = /^\d{2}:\d{2}$/;
const shapeErrors = [];
const checkTime = (value, where) => {
  if (value == null) return;
  if (!HHMM.test(value)) shapeErrors.push(`${where}: expected HH:mm, got ${JSON.stringify(value)}`);
};

for (const [slug, p] of Object.entries(bundle.places ?? {})) {
  checkTime(p.lastEntry, `places.${slug}.lastEntry`);
  checkTime(p.reservationTime, `places.${slug}.reservationTime`);
}
for (const d of bundle.days ?? []) {
  checkTime(d.sunset, `day ${d.no}.sunset`);
  checkTime(d.workWindow?.afterTime, `day ${d.no}.workWindow.afterTime`);
  for (const f of d.fixedEvents ?? []) checkTime(f.time, `day ${d.no} event ord ${f.ord} .time`);
  for (const c of d.clusters ?? []) {
    checkTime(c.startWindow?.afterTime, `day ${d.no} cluster ${c.no} .startWindow.afterTime`);
  }
  if (!Array.isArray(d.flow) || d.flow.length === 0) {
    shapeErrors.push(`day ${d.no}: flow is empty — the RPC is not returning day.flow`);
  } else if (d.flow.length !== (d.fixedEvents?.length ?? 0) + (d.clusters?.length ?? 0)) {
    shapeErrors.push(`day ${d.no}: flow has ${d.flow.length} nodes but the day has ` +
      `${d.fixedEvents?.length ?? 0} events + ${d.clusters?.length ?? 0} clusters`);
  }
}

if (shapeErrors.length) {
  console.error(`\nRefusing to write: the RPC payload contradicts src/types/bundle.ts (${shapeErrors.length}).`);
  for (const e of shapeErrors.slice(0, 12)) console.error('  x', e);
  if (shapeErrors.length > 12) console.error(`  … and ${shapeErrors.length - 12} more`);
  console.error('\nFix get_trip_bundle, then re-run. Do not relax the contract to match the payload.');
  process.exit(1);
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, `${JSON.stringify(bundle, null, 2)}\n`);

const places = Object.keys(bundle.places ?? {});
const clusters = (bundle.days ?? []).flatMap((d) => d.clusters ?? []);
const events = (bundle.days ?? []).flatMap((d) => d.fixedEvents ?? []);
console.log(`wrote ${OUT}`);
console.log(
  `  days ${bundle.days?.length ?? 0} · places ${places.length} · clusters ${clusters.length} · ` +
    `fixed events ${events.length} · chapters ${bundle.editorial?.chapters?.length ?? 0}`,
);
console.log(
  `  content: ${places.filter((s) => bundle.places[s].description).length}/${places.length} ` +
    `descriptions, ${places.filter((s) => bundle.places[s].image).length}/${places.length} images`,
);
