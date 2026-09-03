// Pass 1 of 2: seed trip structure (days, places, clusters, refs, flow, fixed events).
// Idempotent — safe to re-run. Deliberately does NOT clobber description / image /
// localized_name when the source has none, so re-running this after apply-content.mjs
// never destroys delivered content.
//
//   SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-structure.mjs
//
// The service role key is read from the environment only. Never commit it.
import { createClient } from '@supabase/supabase-js';
import { validate, loadSeed } from './validate-seed.mjs';
import { requireSupabase } from './load-env.mjs';

const { url: URL, key: KEY } = requireSupabase();
const TRIP_TITLE = process.env.TRIP_TITLE || 'Project Croatia 2026';

const db = createClient(URL, KEY, { auth: { persistSession: false } });

const die = (label, error) => {
  if (!error) return;
  console.error(`\n${label} failed:`, error.message ?? error);
  process.exit(1);
};
const minutes = (r) => ({ min: r?.min ?? null, max: r?.max ?? null });

// --- gate on T1 -------------------------------------------------------------
const doc = loadSeed();
const { errors, warnings } = validate(doc);
if (errors.length) {
  console.error(`T1 validation failed with ${errors.length} error(s); refusing to seed.`);
  for (const e of errors) console.error('  x', e);
  process.exit(1);
}
for (const w of warnings) console.warn('  !', w);
console.log('T1 green — seeding.\n');

// --- trip -------------------------------------------------------------------
const { data: tripRow, error: tripErr } = await db
  .from('way_trips')
  .select('id')
  .eq('title', TRIP_TITLE)
  .single();
die('trip lookup', tripErr);
const tripId = tripRow.id;
console.log(`trip ${TRIP_TITLE} -> ${tripId}`);

// --- editorial --------------------------------------------------------------
{
  const e = doc.trip.editorial ?? {};
  const { error } = await db.from('way_trip_editorial').upsert(
    {
      trip_id: tripId,
      intro: e.intro ?? {},
      intro_marks: e.introMarks ?? {},
      chapters: e.chapters ?? [],
      splash_image: e.splashImage ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'trip_id' },
  );
  die('editorial upsert', error);
  console.log(`editorial: 1 row, ${(e.chapters ?? []).length} chapters`);
}

// --- days -------------------------------------------------------------------
{
  const rows = doc.days.map((d) => ({
    trip_id: tripId,
    no: d.no,
    date: d.date,
    weekday: d.weekday,
    city: d.city,
    city_localized: d.cityLocalized ?? {},
    title: d.title ?? {},
    theme: d.theme ?? {},
    sunset: d.sunset ?? null,
    work_after_time: d.workWindow?.afterTime ?? null,
    work_note: d.workWindow?.note ?? null,
    watch: d.watch ?? [],
    flow: d.flow ?? [],
  }));
  const { error } = await db.from('way_days').upsert(rows, { onConflict: 'trip_id,no' });
  die('days upsert', error);
  console.log(`days: ${rows.length}`);
}

const { data: dayRows, error: dayErr } = await db
  .from('way_days')
  .select('id,no')
  .eq('trip_id', tripId);
die('day id fetch', dayErr);
const dayIdByNo = new Map(dayRows.map((d) => [d.no, d.id]));

// --- places -----------------------------------------------------------------
// Preserve any content already applied by pass 2.
const { data: existingPlaces, error: exErr } = await db
  .from('way_places')
  .select('slug,description,image,localized_name')
  .eq('trip_id', tripId);
die('existing place fetch', exErr);
const existingBySlug = new Map((existingPlaces ?? []).map((p) => [p.slug, p]));

{
  let preserved = 0;
  const rows = doc.places.map((p) => {
    const prev = existingBySlug.get(p.slug);
    const srcLocalized = Object.keys(p.localizedName ?? {}).length ? p.localizedName : null;
    const description = p.description ?? prev?.description ?? null;
    const image = p.image ?? prev?.image ?? null;
    const localized = srcLocalized ?? prev?.localized_name ?? {};
    if (!p.description && prev?.description) preserved++;

    const d = minutes(p.durationMinutes);
    return {
      trip_id: tripId,
      slug: p.slug,
      name: p.name,
      localized_name: localized,
      why: p.why ?? [],
      description,
      duration_min_minutes: d.min,
      duration_max_minutes: d.max,
      opening_hours: p.openingHours ?? null,
      last_entry: p.lastEntry ?? null,
      price: p.price ?? null,
      reservation: p.reservation ?? 'none',
      reservation_time: p.reservationTime ?? null,
      reservation_approx: p.reservationApproximate ?? false,
      note: p.note ?? null,
      image,
      address: p.address ?? null,
      lat: p.lat ?? null,
      lng: p.lng ?? null,
      location_kind: p.locationKind ?? null,
      coordinate_precision: p.coordinatePrecision ?? null,
      maps_url: p.mapsUrl ?? null,
    };
  });
  const { error } = await db.from('way_places').upsert(rows, { onConflict: 'trip_id,slug' });
  die('places upsert', error);
  console.log(`places: ${rows.length}${preserved ? ` (${preserved} descriptions preserved)` : ''}`);
}

const { data: placeRows, error: plErr } = await db
  .from('way_places')
  .select('id,slug')
  .eq('trip_id', tripId);
die('place id fetch', plErr);
const placeIdBySlug = new Map(placeRows.map((p) => [p.slug, p.id]));

// --- clusters ---------------------------------------------------------------
{
  const rows = [];
  for (const d of doc.days) {
    for (const c of d.clusters ?? []) {
      const cd = minutes(c.durationMinutes);
      rows.push({
        trip_id: tripId,
        day_id: dayIdByNo.get(d.no),
        no: c.no,
        title: c.title,
        localized_title: c.localizedTitle ?? {},
        theme: c.theme ?? {},
        optional: c.optional ?? false,
        duration_min_minutes: cd.min,
        duration_max_minutes: cd.max,
        walk_distance_meters: c.walkDistanceMeters ?? null,
        start_after_time: c.startWindow?.afterTime ?? null,
        start_note: c.startWindow?.note ?? null,
        entry_transport: c.entryTransport ?? null,
        hero: c.hero ?? null,
        intro: c.intro ?? null,
        description: c.description ?? null,
        external_url: c.externalUrl ?? null,
        notes: c.notes ?? [],
        transport: c.transport ?? [],
        flow: c.flow ?? [],
        ord: c.ord,
      });
    }
  }
  const { error } = await db.from('way_clusters').upsert(rows, { onConflict: 'day_id,no' });
  die('clusters upsert', error);
  console.log(`clusters: ${rows.length}`);
}

const { data: clusterRows, error: clErr } = await db
  .from('way_clusters')
  .select('id,no,day_id')
  .eq('trip_id', tripId);
die('cluster id fetch', clErr);
const clusterIdByDayNo = new Map(clusterRows.map((c) => [`${c.day_id}|${c.no}`, c.id]));

// --- cluster refs (no natural key -> replace per cluster) -------------------
{
  let n = 0;
  for (const d of doc.days) {
    for (const c of d.clusters ?? []) {
      const clusterId = clusterIdByDayNo.get(`${dayIdByNo.get(d.no)}|${c.no}`);
      const { error: delErr } = await db
        .from('way_cluster_places')
        .delete()
        .eq('cluster_id', clusterId);
      die('cluster_places delete', delErr);

      const rows = (c.refs ?? []).map((r) => {
        const w = minutes(r.walkDurationMinutes);
        return {
          trip_id: tripId,
          cluster_id: clusterId,
          place_id: placeIdBySlug.get(r.placeSlug),
          role: r.role,
          ord: r.ord,
          walk_min_minutes: w.min,
          walk_max_minutes: w.max,
          walk_meters: r.walkMeters ?? null,
        };
      });
      if (rows.length) {
        const { error } = await db.from('way_cluster_places').insert(rows);
        die(`cluster_places insert (day${d.no}/${c.no})`, error);
        n += rows.length;
      }
    }
  }
  console.log(`cluster refs: ${n}`);
}

// --- fixed events (no natural key -> replace per day) -----------------------
{
  let n = 0;
  for (const d of doc.days) {
    const dayId = dayIdByNo.get(d.no);
    const { error: delErr } = await db.from('way_fixed_events').delete().eq('day_id', dayId);
    die('fixed_events delete', delErr);

    const rows = (d.fixedEvents ?? []).map((f) => {
      const fd = minutes(f.durationMinutes);
      return {
        trip_id: tripId,
        day_id: dayId,
        time: f.time ?? null,
        label: f.label,
        kind: f.kind,
        duration_min_minutes: fd.min,
        duration_max_minutes: fd.max,
        distance_meters: f.distanceMeters ?? null,
        note: f.note ?? null,
        ord: f.ord,
      };
    });
    if (rows.length) {
      const { error } = await db.from('way_fixed_events').insert(rows);
      die(`fixed_events insert (day${d.no})`, error);
      n += rows.length;
    }
  }
  console.log(`fixed events: ${n}`);
}

// --- verify -----------------------------------------------------------------
const count = async (table) => {
  const { count: c, error } = await db
    .from(table)
    .select('*', { count: 'exact', head: true })
    .eq('trip_id', tripId);
  die(`${table} count`, error);
  return c;
};
console.log('\nin database:');
for (const t of [
  'way_days',
  'way_places',
  'way_clusters',
  'way_cluster_places',
  'way_fixed_events',
]) {
  console.log(`  ${t.padEnd(20)} ${await count(t)}`);
}
console.log('\nseed complete.');
