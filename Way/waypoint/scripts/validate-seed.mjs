// T1 seed validator — Build Spec v5.5 §9.
// Run standalone:  node scripts/validate-seed.mjs
// Or import validate() from seed-structure.mjs, which refuses to insert on error.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
export const SEED_PATH = join(HERE, 'trip2026.json');

// City-aware bounds. The old v5.3 global `lng 12-19` rule rejected Milan (~9.19).
const CITY_BOUNDS = [
  { keys: ['Venezia', 'Venice'], lat: [45, 46], lng: [12, 13] },
  { keys: ['Pula', 'Rovinj', 'Premantura', 'Kamenjak', 'Croatia'], lat: [44, 46], lng: [13, 14] },
  { keys: ['Milano', 'Milan'], lat: [45, 46], lng: [9, 10] },
];
const PLACEHOLDERS = new Set(['TBD', 'N/A', '']);

export function validate(doc) {
  const errors = [];
  const warnings = [];
  const E = (m) => errors.push(m);
  const W = (m) => warnings.push(m);

  const { trip, places, days } = doc;
  const editorial = trip?.editorial ?? {};

  // ---- counts -------------------------------------------------------------
  if (days.length !== 10) E(`expected 10 days, got ${days.length}`);
  if (places.length !== 65) E(`expected 65 places, got ${places.length}`);

  const slugs = places.map((p) => p.slug);
  const slugSet = new Set(slugs);
  if (slugSet.size !== slugs.length) {
    const dupes = slugs.filter((s, i) => slugs.indexOf(s) !== i);
    E(`duplicate place slugs: ${[...new Set(dupes)].join(', ')}`);
  }

  // ---- days ---------------------------------------------------------------
  const nos = days.map((d) => d.no);
  if (nos.join() !== [...Array(10)].map((_, i) => i + 1).join()) {
    E(`day numbers are not 1..10: ${nos.join(',')}`);
  }
  for (let i = 1; i < days.length; i++) {
    const a = Date.parse(days[i - 1].date);
    const b = Date.parse(days[i].date);
    if ((b - a) / 86400000 !== 1) E(`dates not contiguous: ${days[i - 1].date} -> ${days[i].date}`);
  }
  for (const d of days) {
    const real = new Date(`${d.date}T00:00:00Z`).toLocaleDateString('en-US', {
      weekday: 'short',
      timeZone: 'UTC',
    });
    if (d.weekday !== real) E(`day ${d.no}: weekday "${d.weekday}" should be "${real}"`);
  }

  const clusters = days.flatMap((d) => (d.clusters ?? []).map((c) => [d.no, c]));
  // 14 since the Apple Special Event was promoted from a fixed event to a cluster.
  if (clusters.length !== 14) E(`expected 14 clusters, got ${clusters.length}`);

  // ---- day flow: authored interleaving of events and clusters ------------
  // Reconstructed from source document order. `time` / `startWindow` /
  // `durationMinutes` are constraints and display data, never ordering inputs.
  for (const d of days) {
    const flow = d.flow ?? [];
    const evOrds = (d.fixedEvents ?? []).map((f) => f.ord);
    const clNos = (d.clusters ?? []).map((c) => c.no);

    if (!flow.length) {
      E(`day ${d.no}: empty flow (day ordering is authored, not inferred)`);
      continue;
    }

    const fEv = [];
    const fCl = [];
    for (const n of flow) {
      if (n.type === 'event') fEv.push(n.eventOrd);
      else if (n.type === 'cluster') fCl.push(n.clusterNo);
      else E(`day ${d.no}: bad flow node type "${n.type}"`);
    }

    for (const o of fEv) if (!evOrds.includes(o)) E(`day ${d.no}: flow eventOrd ${o} resolves to no event`);
    for (const n of fCl) if (!clNos.includes(n)) E(`day ${d.no}: flow clusterNo ${n} resolves to no cluster`);
    for (const o of evOrds) if (!fEv.includes(o)) E(`day ${d.no}: event ord ${o} missing from flow`);
    for (const n of clNos) if (!fCl.includes(n)) E(`day ${d.no}: cluster ${n} missing from flow`);
    if (new Set(fEv).size !== fEv.length) E(`day ${d.no}: duplicate event in flow`);
    if (new Set(fCl).size !== fCl.length) E(`day ${d.no}: duplicate cluster in flow`);

    // Consistency check on the authoring, NOT an ordering input. A decrease is
    // legitimate for an overnight leg (Day 1 departs 21:45, lands 05:10 next day),
    // so this warns rather than fails.
    let prev = null;
    for (const n of flow) {
      if (n.type !== 'event') continue;
      const ev = (d.fixedEvents ?? []).find((f) => f.ord === n.eventOrd);
      if (!ev?.time) continue;
      if (prev && ev.time < prev) {
        W(`day ${d.no}: time decreases in flow (${prev} then ${ev.time}) — expected only for an overnight leg`);
      }
      prev = ev.time;
    }
  }

  for (const d of days) {
    const cl = d.clusters ?? [];
    const fe = d.fixedEvents ?? [];
    if (d.no === 1 || d.no === 10) {
      if (cl.length) E(`day ${d.no} is travel-only but has ${cl.length} cluster(s)`);
      if (!fe.length) E(`day ${d.no} is travel-only but has no fixed events`);
    }
    for (const f of fe) {
      const kinds = ['flight', 'train', 'transfer', 'checkin', 'checkout', 'event'];
      if (!kinds.includes(f.kind)) E(`day ${d.no}: bad fixedEvent kind "${f.kind}"`);
      if (!f.label) E(`day ${d.no}: fixedEvent without label`);
    }
  }

  // ---- clusters: refs, flow, roles ---------------------------------------
  const ROLES = ['anchor', 'secondary', 'food', 'coffee', 'shopping'];
  for (const [dayNo, c] of clusters) {
    const tag = `day${dayNo}/cluster${c.no}`;
    const refs = c.refs ?? [];
    const flow = c.flow ?? [];
    const refSlugs = refs.map((r) => r.placeSlug);

    /*
     * An external-link cluster is an event, not a walkthrough: it has no places, so no
     * anchor and no flow. Exempt rather than fabricating a ref to satisfy a rule.
     */
    if (c.externalUrl) {
      if (refs.length || flow.length) {
        E(`${tag}: external cluster must not carry refs or flow`);
      }
      continue;
    }

    if (!refs.length) E(`${tag}: empty refs`);
    if (new Set(refSlugs).size !== refSlugs.length) E(`${tag}: duplicate slug in refs`);
    for (const s of refSlugs) if (!slugSet.has(s)) E(`${tag}: orphan ref slug "${s}"`);
    if (!refs.some((r) => r.role === 'anchor')) E(`${tag}: no anchor ref`);
    for (const r of refs) if (!ROLES.includes(r.role)) E(`${tag}: bad role "${r.role}"`);

    // flow is mandatory for migrated v5.5 clusters; role must never reorder it.
    if (!flow.length) E(`${tag}: empty flow (invalid for v5.5)`);
    const seen = [];
    for (const n of flow) {
      if (n.type === 'place') {
        seen.push(n.placeSlug);
      } else if (n.type === 'swimlane') {
        const ss = n.placeSlugs ?? [];
        if (ss.length < 2) E(`${tag}: swimlane with ${ss.length} option(s), need >= 2`);
        if (!n.label) W(`${tag}: swimlane has no label`);
        seen.push(...ss);
      } else {
        E(`${tag}: bad flow node type "${n.type}"`);
      }
    }
    for (const s of seen) if (!refSlugs.includes(s)) E(`${tag}: flow slug "${s}" not in refs`);
    const flowDupes = seen.filter((s, i) => seen.indexOf(s) !== i);
    if (flowDupes.length) E(`${tag}: place repeated in flow: ${[...new Set(flowDupes)].join(', ')}`);
    const unsurfaced = refSlugs.filter((s) => !seen.includes(s));
    if (unsurfaced.length) W(`${tag}: refs not surfaced in flow: ${unsurfaced.join(', ')}`);

    const et = c.entryTransport?.durationMinutes;
    if (et && !(et.min > 0 && et.min <= et.max)) E(`${tag}: bad entryTransport range`);
    const cd = c.durationMinutes;
    if (cd && !(cd.min > 0 && cd.min <= cd.max)) E(`${tag}: bad cluster duration`);
  }

  // ---- places -------------------------------------------------------------
  for (const p of places) {
    const s = p.slug;
    const hasLat = p.lat !== null && p.lat !== undefined;
    const hasLng = p.lng !== null && p.lng !== undefined;
    if (hasLat !== hasLng) E(`${s}: lat/lng not paired`);
    if (p.coordinatePrecision === 'unresolved' && (hasLat || hasLng)) {
      E(`${s}: coordinatePrecision=unresolved requires null lat/lng`);
    }
    if (!['exact', 'representative', 'unresolved'].includes(p.coordinatePrecision)) {
      E(`${s}: bad coordinatePrecision "${p.coordinatePrecision}"`);
    }
    if (!['poi', 'street', 'area', 'route'].includes(p.locationKind)) {
      E(`${s}: bad locationKind "${p.locationKind}"`);
    }
    if (hasLat) {
      const addr = p.address ?? '';
      const bucket = CITY_BOUNDS.find((b) => b.keys.some((k) => addr.includes(k)));
      if (!bucket) W(`${s}: address matched no city bucket, bounds unchecked`);
      else {
        const inLat = p.lat >= bucket.lat[0] && p.lat <= bucket.lat[1];
        const inLng = p.lng >= bucket.lng[0] && p.lng <= bucket.lng[1];
        if (!inLat || !inLng) E(`${s}: ${p.lat},${p.lng} outside bounds for ${bucket.keys[0]}`);
      }
    }

    const pr = p.price;
    if (pr) {
      if (pr.free === true) {
        if (pr.min !== null || pr.max !== null) E(`${s}: free=true must not carry min/max`);
      } else {
        const amounts = [pr.min, pr.max, ...(pr.tiers ?? []).map((t) => t.amount)];
        if (amounts.some((a) => a === 0)) E(`${s}: numeric 0 used as free/unknown substitute`);
        if (pr.min === null && pr.max === null && !(pr.tiers ?? []).length) {
          E(`${s}: paid price with neither amounts nor tiers`);
        }
      }
      if (!['per_person', 'admission', 'item', 'unknown'].includes(pr.basis)) {
        E(`${s}: bad price basis "${pr.basis}"`);
      }
    }

    const dm = p.durationMinutes;
    if (dm && !(dm.min > 0 && dm.min <= dm.max)) E(`${s}: bad duration range`);
    if (!['none', 'recommended', 'required'].includes(p.reservation)) E(`${s}: bad reservation`);
    if (p.reservationTime && !/^\d{2}:\d{2}$/.test(p.reservationTime)) {
      E(`${s}: reservationTime not HH:mm ("${p.reservationTime}")`);
    }
    for (const f of ['name', 'address']) {
      const v = p[f];
      if (typeof v === 'string' && PLACEHOLDERS.has(v.trim())) E(`${s}: placeholder in ${f}`);
    }
  }

  // ---- editorial ----------------------------------------------------------
  if (!editorial.intro?.['zh-Hant']) E('trip.editorial.intro missing zh-Hant');
  const chapters = editorial.chapters ?? [];
  const ords = chapters.map((c) => c.ord);
  if (ords.join() !== [...ords].sort((a, b) => a - b).join() || new Set(ords).size !== ords.length) {
    E(`chapter ord not unique/chronological: ${ords.join(',')}`);
  }
  const covered = [];
  for (const c of chapters) {
    const dn = c.dayNos ?? [];
    const contiguous = dn.every((n, i) => i === 0 || n === dn[i - 1] + 1);
    if (!contiguous) E(`chapter ${c.no}: dayNos not contiguous (${dn.join(',')})`);
    for (const n of dn) if (!nos.includes(n)) E(`chapter ${c.no}: dayNo ${n} has no Day`);
    covered.push(...dn);
  }
  const dayDupes = covered.filter((n, i) => covered.indexOf(n) !== i);
  if (dayDupes.length) E(`day(s) in more than one chapter: ${[...new Set(dayDupes)].join(', ')}`);

  // Marks are decorative, but must target text that actually exists in that locale.
  const checkMarks = (marks, prose, where) => {
    for (const [loc, list] of Object.entries(marks ?? {})) {
      const text = prose?.[loc] ?? '';
      for (const m of list) {
        if (!text.includes(m.text)) E(`${where}: mark "${m.text}" not present in ${loc} prose`);
        if (!['underline', 'circle'].includes(m.style)) E(`${where}: bad mark style "${m.style}"`);
      }
    }
  };
  checkMarks(editorial.introMarks, editorial.intro, 'trip.intro');
  for (const c of chapters) checkMarks(c.introMarks, c.intro, `chapter ${c.no}`);

  return { errors, warnings };
}

export function loadSeed() {
  return JSON.parse(readFileSync(SEED_PATH, 'utf8'));
}

// Only run the report when invoked directly, not when imported by the seeder.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const doc = loadSeed();
  const { errors, warnings } = validate(doc);
  const pending = {
    description: doc.places.filter((p) => !p.description).length,
    image: doc.places.filter((p) => !p.image).length,
    localizedName: doc.places.filter((p) => !Object.keys(p.localizedName ?? {}).length).length,
  };
  console.log(
    `days=${doc.days.length} places=${doc.places.length} ` +
      `clusters=${doc.days.flatMap((d) => d.clusters ?? []).length} ` +
      `chapters=${doc.trip.editorial.chapters.length}`,
  );
  console.log(
    `content pending — description ${pending.description}/65, ` +
      `image ${pending.image}/65, localizedName ${pending.localizedName}/65`,
  );
  console.log(`\nERRORS (${errors.length})`);
  for (const e of errors) console.log('  x', e);
  console.log(`WARNINGS (${warnings.length})`);
  for (const w of warnings) console.log('  !', w);
  process.exit(errors.length ? 1 : 0);
}
