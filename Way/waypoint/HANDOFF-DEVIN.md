# Brief for Devin — Waypoint v5.5 presentation layer

You own the UI. Claude owns data, platform, and integration. This document is the
contract between us. Departure is **2026-09-05 21:45 TPE**, so the schedule is tight
and the seam matters more than usual.

---

## What already exists

The database is live, seeded, and verified. You do **not** need it.

- 10 days · 13 clusters · 65 places · 65 cluster refs · 43 fixed events
- All 13 clusters have a complete authored `flow` and at least one `anchor`
- 63/65 places have verified coordinates; 2 are deliberately `unresolved`
- RLS is green: members read everything, non-members and anon read zero

Build against the fixture. No Supabase client, no credentials, no network.

```ts
import { loadDevFixture } from '@/lib/devFixture';
import type { TripBundle } from '@/types/bundle';

const bundle = await loadDevFixture(); // TripBundle | null
```

`src/types/bundle.ts` is the frozen contract, verified field-for-field against the
live RPC. `src/fixtures/bundle.sample.json` is the real payload in that exact shape.

---

## File ownership — do not cross

| Owner | Paths |
|---|---|
| **Devin** | `src/pages/Day*`, `src/pages/Cluster*`, `src/components/**`, `src/styles/**` |
| **Claude** | `src/types/**`, `src/lib/**`, `src/hooks/**`, `src/store/**`, `scripts/**`, `src/fixtures/**` |
| **Claude (sole)** | `App.tsx`, `package.json`, `.gitignore`, `vite.config.ts` |

`App.tsx` and `package.json` have a single owner specifically because they are the two
files we would both otherwise touch, and they are where merge conflicts actually happen.

**Need a new dependency?** Ask — don't add it. **Need a route?** Ask — Claude wires it.
**Need a shape change in the bundle?** Ask. It changes in the RPC first, then the type
and fixture are regenerated together.

Build components to accept their data as props. Claude swaps `loadDevFixture()` for the
real `useTripBundle()` hook at integration; if your components take props, that swap is
a one-line change per page instead of a refactor.

### We share one working tree

Not just one repo — the same checkout. So your uncommitted work is in Claude's `tsc`
run and vice versa. `src/components/day/dayComposition.ts` currently fails typecheck
(`TS7022` on `anchor` and `end` — self-referential inference, needs an explicit return
type or annotation), which blocks any full build while it sits there.

Not a complaint — that's what in-progress looks like. But it means: **keep the tree
typechecking whenever you step away**, even if the feature is half-built. Stub the
return rather than leaving a circular inference. If you need to park something broken,
say so, and Claude will verify around it.

### Icons: Phosphor only

`@phosphor-icons/react` is the icon set — no other icon library, no hand-drawn SVG
shapes, no emoji. `@phosphor-icons/core` is also installed for raw SVG assets at build
time. If an icon seems missing, search phosphoricons.com before inventing one.

---

## Hard rules — these fail review

1. **Never statically import the fixture.** `import bundle from '@/fixtures/…'` ships
   the entire itinerary to production and fails the T3 leak scan. Only
   `loadDevFixture()`. The DEV guard is what keeps it out; a static import defeats it.
2. **`flow` is the presentation order. `role` never reorders or groups anything.**
   `role` is semantic metadata only. Render `cluster.flow` exactly in sequence. No
   category sections, no "Anchor / Food / Coffee" grouping.
3. **Never invent a travel fact.** Null stays null and the row disappears. Do not
   substitute placeholder text, `—`, `N/A`, or a guessed price/time.
4. **Price has three states, never two.** `null` = unknown, hide the pill entirely.
   `free: true` = render "Free". Otherwise render the amount or tiers. Numeric `0` is
   never free or unknown.
5. **Day preview pills render the MAX of a range.** `{min: 120, max: 180}` → "3 hr".
   `{min: 40, max: 60}` → "60 min". Never render an empty or placeholder pill.
6. **`coordinatePrecision: 'unresolved'` means no map pin, ever.** Both `lat` and `lng`
   are null. Offline, show the address as text. Do not fabricate a location.
7. **Critical text is DOM text.** Never bake an operational fact into an image.
8. **Bottom Sheet never renders an image.** Images have their own Photo Viewer.
9. **Image tap and card-body tap are distinct targets.** Image → Photo Viewer.
   Body/title → Item Detail.
10. **Cluster page and Photo Viewer show no bottom nav.**
11. **Day has no timeline and no Work Window tile.** `workWindow` renders as a compact
    line, e.g. "After 13:30".
12. **Every commit must build.** `npm run build` green before you push.

---

## Your scope

### A4 — Day (`/day`, `/day/:dayNo`)
Header `DAY 05` left, `Sep 09 (W)` right. City in **sans-serif** (the serif proposal is
retired). Hero-led cluster previews: accent mono number, handwritten title that may
overlap the hero, compact pills, one intro sentence. Fixed events placed
chronologically between cluster blocks with **no vertical rail**. Days 1 and 10 are
travel-only — fixed events only, no empty cluster section.

### A5 — Cluster (`/cluster/:dayNo/:clusterNo`), Photo Viewer, Item Detail
No generic cluster hero. Eyebrow is `no` + localized `theme`, then the handwritten
title. The first dominant image belongs to the **first place in `flow`**, not to the
cluster. Primary place shows its first description paragraph, then `…` if more exist.
Render `flow` in order; `swimlane` nodes become one horizontal decision block.

Item Detail is one content contract with two presentations: Bottom Sheet under 700px
(text only, content-driven height ~55–65%, max ~85%, sticky Maps CTA), Side Panel at
700px and above (background stays sharp, no blur). Side Panel is **P1** — build the
Bottom Sheet first.

The blur choreography is strict: the sheet finishes entering **before** the underlying
page layer starts to blur, and finishes exiting **before** it refocuses. Blur the whole
page layer, not a visible-area `backdrop-filter`. Sequence on real completion
callbacks, never `setTimeout`.

### Not yours
A3 (bundle, cache, offline, Face ID gate), A6 Trip page (**P1**), A7 PWA, Explore (P2).

---

## Content that is still missing — design for its absence

| Field | Now | Later |
|---|---|---|
| `description` | 1/65 | Delivered separately |
| `image` | 0/65 | Generated after descriptions |
| `localizedName` | 29/65 | Partial, may stay partial |

This is the single most important thing to get right: **build every image-led component
so it degrades to a text row when `image` is null, from the first line of code.** Do not
build for images and retrofit the fallback. Today every place renders text-only; when
images land they should light up with no refactor. Same for `description` — a place with
none must look deliberate, not broken.

`localizedName` may be `{}`. Fall back to `name`. Never render both as a bilingual pair.

---

## Resolvers Claude provides — don't reimplement these

`BundlePlace.image` is a storage **path** (`<tripId>/<slug>.webp`), not a URL, and the
bucket is private. `lat`/`lng` need Build Spec §6.9 priority rules. Both are resolved
for you:

```ts
import { usePlaceImage } from '@/hooks/usePlaceImage';
import { mapsLink, isMapLinkOfflineCapable } from '@/lib/placeImage';

const { url, loading } = usePlaceImage(place.image);
if (!url) return <TextOnlyRow place={place} />;   // null = render the text fallback
return <img src={url} alt={place.name} />;         // revoked on unmount for you

const href = mapsLink(place, day.city);            // null only if nothing resolvable
```

`usePlaceImage` returns `{url: null}` whenever the image cannot be resolved — no path,
offline with nothing cached, or a failed fetch. **Never render a broken image; always
branch to text.** Right now every place has `image: null`, so `url` is null everywhere
and the text path is the live one. That is deliberate.

`mapsLink` handles `coordinatePrecision: 'unresolved'` correctly — those have null
coordinates by contract and fall through to an address search, never a fabricated pin.
`isMapLinkOfflineCapable(place)` tells you whether the link works without network, if
you want to style the CTA differently offline.

Need another resolver? Ask. Anything that touches Supabase, storage, or the cache is
Claude's side of the line.

## Reference

`design-spec-v5.5.md` is authoritative for visuals, `prd-v5.5.md` for behaviour. Where
they disagree with this brief, this brief wins on ownership and the specs win on design.

Open questions Claude is tracking, so don't block on them: final Cluster Script font
asset, Side Panel visual treatment, splash artwork.
