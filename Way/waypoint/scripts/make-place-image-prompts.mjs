// Builds a DB-derived prompt manifest for the 65 supporting place images.
//
//   npm run images:prompts
//
// This does not generate pixels by itself. It creates a deterministic JSONL contract
// that the image generator must follow, one line per way_places row, so every image is
// grounded in the actual Supabase place record instead of an invented scene.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { loadEnv, REPO_ROOT } from './load-env.mjs';

const TRIP_TITLE = process.env.TRIP_TITLE || 'Project Croatia 2026';
const OUT_DIR = process.env.OUT_DIR || join(REPO_ROOT, 'generated', 'place-image-prompts');
const OUT_FILE = process.env.OUT_FILE || join(OUT_DIR, 'supporting-places.jsonl');

loadEnv();
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
let data;

if (url && key) {
  const db = createClient(url, key, { auth: { persistSession: false } });
  const result = await db
    .from('way_places')
    .select(`
      slug,
      name,
      localized_name,
      description,
      why,
      note,
      address,
      location_kind,
      image,
      way_trips!inner(title)
    `)
    .eq('way_trips.title', TRIP_TITLE)
    .order('slug');

  if (result.error) {
    console.error('place fetch failed:', result.error.message);
    process.exit(1);
  }
  data = result.data;
} else {
  const source = JSON.parse(readFileSync(join(REPO_ROOT, 'scripts', 'trip2026.json'), 'utf8'));
  data = source.places
    .map((place) => ({
      ...place,
      localized_name: place.localizedName,
      location_kind: place.locationKind,
    }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

if (!data?.length) {
  console.error(`No places found for ${TRIP_TITLE}.`);
  process.exit(1);
}

const cityFromAddress = (address = '') => {
  if (/Venezia|Venice/i.test(address)) return 'Venice, Italy';
  if (/Milano|Milan/i.test(address)) return 'Milan, Italy';
  if (/Rovinj/i.test(address)) return 'Rovinj, Croatia';
  if (/Pula/i.test(address)) return 'Pula, Croatia';
  if (/Premantura|Kamenjak/i.test(address)) return 'Premantura / Cape Kamenjak, Croatia';
  return 'Croatia and Northern Italy';
};

const subjectRule = (place) => {
  const text = `${place.name} ${JSON.stringify(place.description ?? {})}`.toLowerCase();
  if (/restaurant|trattoria|osteria|konoba|bistro|caff|bar|lounge|taverna|camparino|bacaro/.test(text)) {
    return [
      'show the actual named venue through a recognizable facade, entrance, or established interior view',
      'preserve real architectural and neighborhood cues without inventing signage, logos, menu items, staff, or layout details',
      'if the venue-specific appearance cannot be grounded, use an exterior establishing view that includes its real street or waterfront context rather than generic food photography',
    ].join('; ');
  }
  if (place.location_kind === 'street' || place.location_kind === 'route') {
    return 'show the walkable environment, paving, waterfront or street rhythm implied by the record; no fake signage';
  }
  if (place.location_kind === 'area') {
    return 'show the broader place atmosphere as an editorial establishing image, not a fabricated exact close-up';
  }
  return 'show the named landmark or place as an accurate editorial travel photograph when the subject is publicly recognizable';
};

const lines = data.map((place, index) => {
  const zh = place.localized_name?.['zh-Hant'];
  const enDescription = place.description?.en ?? '';
  const zhDescription = place.description?.['zh-Hant'] ?? '';
  const context = [enDescription, zhDescription, JSON.stringify(place.note ?? {})]
    .filter(Boolean)
    .join(' ');
  const city = cityFromAddress(place.address);
  const output = `${place.slug}.webp`;

  return {
    ord: index + 1,
    slug: place.slug,
    name: place.name,
    localizedName: zh ?? null,
    city,
    address: place.address,
    locationKind: place.location_kind,
    currentImage: place.image,
    output,
    prompt: [
      'Use case: photorealistic-natural',
      'Asset type: Waypoint supporting place image, 4:3 crop, mobile app detail and swimlane use',
      `Primary request: Create one realistic editorial travel photograph for ${place.name}${zh ? ` (${zh})` : ''}.`,
      `Source facts: Address: ${place.address}. ${context || 'Only the verified place name and address are available.'}`,
      `Scene/backdrop: ${city}. Depict the actual named place, not a lookalike or a generic substitute.`,
      `Subject rule: ${subjectRule(place)}.`,
      'Composition/framing: natural travel photography, medium-wide or detail framing, enough calm negative space for mobile cropping, no text overlay.',
      'Lighting/mood: natural available light, polished but not glossy advertising.',
      'Constraints: do not add facts not implied by the source record; no fake brand marks; no readable invented signage; no watermark; no UI; no people posing to camera.',
      'Avoid: fantasy architecture, wrong country cues, stock-photo clichés, over-saturated HDR, logos, captions, labels.',
    ].join('\n'),
  };
});

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT_FILE, `${lines.map((line) => JSON.stringify(line)).join('\n')}\n`);

const missingImages = lines.filter((line) => !line.currentImage).length;
console.log(`wrote ${lines.length} place image prompts -> ${OUT_FILE}`);
console.log(`places missing image in DB: ${missingImages}/${lines.length}`);

if (lines.length !== 65) {
  console.error(`Expected 65 places, got ${lines.length}. Refusing to call this complete.`);
  process.exit(1);
}
