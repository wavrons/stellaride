# Design & Layout Reference

## Site (global)

| Aspect | Details |
| --- | --- |
| Grid | 12 columns × 6 rows (CSS grid); explicit `grid-column` / `grid-row` spans |
| Base styling | `padding: 20px`, `border-radius: 10px`, card bg (`var(--card)`), subtle border/shadow; icon circles round |
| Hover/active | Clickables lift (`translateY(-2px)`), stronger shadow; active radial tint; active tiles use accent gradient + white text + light icon circles |
| Themes | Light/dark/system via `data-theme`; CSS vars control backgrounds/text/accent; delete tile uses red theme; airline tile can override colors via inline CSS vars |

## Pages (site → page → tiles)

### Nav / Shared cluster (always visible)

| Tile | Start At (col, row) | Size (cols × rows) | Layout / behavior |
| --- | --- | --- | --- |
| New | Col 1, Row 2 | 3 × 1 | Centered icon + label; active = accent gradient + white text |
| My Journeys | Col 2, Row 3 | 2 × 2 | Centered icon + label (square-icon) |
| Language | Col 1, Row 3 | 1 × 3 | Tall-icon; centered icon + label |
| Archived | Col 2, Row 5 | 2 × 1 | Centered icon + label |
| Account | Col 1, Row 6 | 3 × 1 | Centered icon + label |

### New page

| Purpose | Layout / tiles |
| --- | --- |
| Start a new trip | Single hero tile (Start: Col 4, Row 2; Size: 5 × 4); nav cluster remains on left |

### Journies (default / main)

| Purpose | Trip overview and controls |
| --- | --- |

| Tile | Start At (col, row) | Size (cols × rows) | Layout / behavior | Notes |
| --- | --- | --- | --- | --- |
| Hero | Col 4, Row 2 | 5 × 4 | Large image/overlay; destination text anchored bottom-left (not centered when image is present) | Largest tile; hero chevrons removed because pager chevrons live in the top row |
| Hotels | Col 9, Row 2 | 4 × 2 | Background image cover; overlay hidden currently | |
| Activity | Col 9, Row 4 | 2 × 2 | Left-aligned label, small icon | |
| Airline | Col 11, Row 4 | 2 × 2 | Badge left; meta top-left; arrive-by block right-aligned (in-flow end) | Can adopt airline colors via `--airline-color*` |
| Vol | Col 4, Row 1 | 2 × 1 | Label top-left; number bottom-right (#001 style) | Medium tile |
| Travelers | Col 6, Row 1 | 3 × 1 | Count top-left; names bottom-right large; text-right | Medium tile |
| Date | Col 9, Row 1 | 2 × 1 | Label top-left; day range bottom-right large | Medium tile |
| Trip pager prev/next | Col 11, Row 1 | 2 × 1 | Circular buttons, transparent, accent icons, no hover transform | Small controls (64×64) |
| Action row: View / Edit / Share / Archive / Delete | Col 4, Row 6 | 8 × 1 | CTA styling; delete uses red scheme; edit/archive 1×1 show label on hover via tooltip | Buttons: view (3 cols), edit (1), share (2), archive (1), delete (2) |
| Logo tiles | Cols 1–2, Row 1 | 2 × 1 total | Branding: icon + wordmark | Always present |

### Language page

| Purpose | Tiles (Start At / Size) | Behavior |
| --- | --- | --- |
| Choose locale | French (Start: Col 4, Row 2; Size: 3 × 1); English (Start: Col 4, Row 3; Size: 3 × 2); Traditional Chinese (Start: Col 7, Row 2; Size: 2 × 3); Japanese (Start: Col 9, Row 2; Size: 1 × 3) | Hover shows watermarked gradient letter; active = accent gradient + checkmark |

### Memories page

| Purpose | Layout / tiles |
| --- | --- |
| View archived trips | Single hero tile (Start: Col 4, Row 2; Size: 5 × 4); nav cluster remains |

### Profile page

| Purpose | Tiles (grid) | Notes |
| --- | --- | --- |
| Account settings | Display Name (Start: Col 4, Row 2; Size: 3 × 1); Email (Start: Col 4, Row 3; Size: 3 × 2); Theme selector (Start: Col 7, Row 2; Size: 4 × 2); Logout (Start: Col 11, Row 2; Size: 2 × 3) | Text-left; logout uses accent CTA hover/active shadows |

## Sizes & States (shared)

| Size group | Examples | Notes |
| --- | --- | --- |
| Small controls | Pager buttons 64×64, circular, transparent | No hover transform; accent icons |
| Medium tiles | Vol, Date, Travelers, Activity, Airline, Hotels (2–4 cols wide, 1–2 rows tall) | Use `padding: 20px`; alignments per tile type |
| Large | Hero (5 cols × 4 rows) | Primary visual |
| Hover/active | Base lift + shadow; CTA custom states; delete red hover/active; icon circles invert on hover; language tiles watermark on hover | Applies to clickables |

## Assets

| Type | Location |
| --- | --- |
| Airline logos | `public/airline-logos/flightaware/` and `public/airline-logos/radarbox/` |

## References

| Source | What |
| --- | --- |
| `src/App.css` | Layout spans, visual rules |
| `src/App.tsx` | Page tile sets (`tilesForPage`) and render conditions |
