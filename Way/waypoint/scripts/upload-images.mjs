// Upload prepared WebP images to the private trip-images bucket.
//
//   SUPABASE_SERVICE_ROLE_KEY='<key>' npm run images
//
// Reads from IMAGE_DIR (default: the iCloud image_asset/places/webp folder) and uploads every
// .webp to <tripId>/<filename>. Object paths are what way_clusters.hero and
// way_places.image store; the client resolves them through lib/placeImage.ts.
//
// The bucket is private, so nothing here is publicly reachable — object names would
// otherwise leak the itinerary's place list.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { requireSupabase } from './load-env.mjs';

const { url, key } = requireSupabase();
const TRIP_TITLE = process.env.TRIP_TITLE || 'Project Croatia 2026';
const IMAGE_DIR =
  process.env.IMAGE_DIR ||
  '/Users/eatiotic/Library/Mobile Documents/com~apple~CloudDocs/Downloads/Croatia Itinerary /image_asset/places/webp';
const BUCKET = 'trip-images';
const MAX_BYTES = 2 * 1024 * 1024;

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

let files;
try {
  files = readdirSync(IMAGE_DIR).filter((f) => f.endsWith('.webp')).sort();
} catch {
  console.error(`Cannot read IMAGE_DIR:\n  ${IMAGE_DIR}`);
  process.exit(1);
}
if (!files.length) {
  console.error(`No .webp files in ${IMAGE_DIR}`);
  process.exit(1);
}

console.log(`uploading ${files.length} file(s) to ${BUCKET}/${trip.id}/\n`);

let ok = 0;
let failed = 0;
for (const name of files) {
  const path = join(IMAGE_DIR, name);
  const size = statSync(path).size;
  if (size > MAX_BYTES) {
    console.error(`  ${name.padEnd(24)} ${(size / 1024).toFixed(0)}KB — over the 2MB bucket limit, skipped`);
    failed++;
    continue;
  }

  const { error } = await db.storage
    .from(BUCKET)
    .upload(`${trip.id}/${name}`, readFileSync(path), {
      contentType: 'image/webp',
      // Re-runnable: replaces an existing object rather than erroring.
      upsert: true,
    });

  if (error) {
    console.error(`  ${name.padEnd(24)} FAILED: ${error.message}`);
    failed++;
  } else {
    console.log(`  ${name.padEnd(24)} ${(size / 1024).toFixed(0)}KB  ok`);
    ok++;
  }
}

console.log(`\nuploaded ${ok}, failed ${failed}`);

// Report what the database expects versus what now exists, so a missing or misnamed
// file surfaces here rather than as a blank image on the Day screen.
const { data: objects } = await db.storage.from(BUCKET).list(trip.id, { limit: 200 });
const present = new Set((objects ?? []).map((o) => o.name));

const { data: places, error: placesError } = await db
  .from('way_places')
  .select('id,slug,image')
  .eq('trip_id', trip.id);
if (placesError) {
  console.error('place lookup failed:', placesError.message);
  process.exit(1);
}

let updatedPlaces = 0;
for (const place of places ?? []) {
  const filename = `${place.slug}.webp`;
  const image = `${trip.id}/${filename}`;
  if (!present.has(filename) || place.image === image) continue;

  const { error } = await db.from('way_places').update({ image }).eq('id', place.id);
  if (error) {
    console.error(`place image update failed (${place.slug}):`, error.message);
    failed++;
  } else {
    updatedPlaces++;
  }
}

const resolvedPlaces = (places ?? []).filter((place) => present.has(`${place.slug}.webp`)).length;
console.log(`place image paths resolved: ${resolvedPlaces}/${places?.length ?? 0} (${updatedPlaces} updated)`);

const { data: clusters } = await db
  .from('way_clusters')
  .select('no,hero,day_id,way_days!inner(no)')
  .eq('trip_id', trip.id);

const missing = (clusters ?? [])
  .filter((c) => c.hero && !present.has(String(c.hero).split('/').pop()))
  .map((c) => c.hero);

console.log(`\nobjects in bucket: ${present.size}`);
if (missing.length) {
  console.log('referenced by a cluster but NOT in the bucket:');
  for (const m of missing) console.log('  x', m);
} else {
  console.log('every cluster hero path resolves to an uploaded object.');
}
process.exit(failed ? 1 : 0);
