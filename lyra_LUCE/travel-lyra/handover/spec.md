# Travel Lyra – UI Spec (Handover)

## Pages
- **Journies (default)**: full dashboard grid.
- **New**: hero-only prompt to start a new trip.
- **Memories**: hero-only prompt for archived trips.
- **Language**: hero-only prompt for locale.
- **Profile**: hero-only prompt plus modal theme toggles.

## Grid & Layout
- 12 columns × 6 rows. Tiles positioned via `.t-*` classes in `App.css`.
- Key placements (Journies page):
  - `t-logo-icon` (col 1), `t-logo-text` (cols 2-3), `t-vol` (cols 4-6), `t-travelers` (cols 7-9), `t-date` (cols 10-11), `t-nights` (col 12).
  - `t-hero` (rows 2-3), `t-hotels`, `t-activity`, `t-airline` (col 11-12 rows 4-5), `t-view`, `t-share`, `t-archive`, `t-edit`, `t-delete`.

## Data & Parsing
- Markdown source: `src/Template/Seven+Hachi_March_2026.md` parsed in `App.tsx`.
- Extracted fields: destination, travelers/count, period (start/end), outbound/inbound flight times, hotels, airline, trip structure (activities).
- Main activity chosen from trip structure (prefers ski), otherwise first item.
- Date helpers compute months/years/days and nights.
- Flights: `parseFlightDate` and `nextFlight` pick next upcoming (arrival minus 3h for “ARRIVE BY”).
- Airline info: airport/terminal based on outbound/inbound.

## Components & Behaviors
- **AutoShrinkText**: steps down font sizes (e.g., [48,46,44]) until it fits, then ellipsis if needed. Used across tiles.
- **Icons**: Lucide React; all icon containers are 26×26 circles.
- **Hero overlay**: destination text, light-blue translucent bg, 2-line clamp, autoshrink.
- **Traveler names**: allow break after separators, autoshrink.
- **Activity**: upper-left aligned.
- **Trip title overlay**: 48-900 weight, light-blue 35% opacity bg, clamp 2 lines, shrink.

## Airline Tile (t-airline)
- Background uses airline primary color from `public/airline-logos/logo_colors.json`; dark mode uses darkened variant. Fallback to card bg if none.
- Foreground text color picked for contrast (dark blue `#0a1733` on light BG, otherwise `#f5f7fb`).
- Secondary color (from logo_colors.json `secondary`) used for “ARRIVE BY” label; fallback accent.
- Meta line: airline · airport/terminal · departure time.
- Arrival block: right/bottom aligned; label secondary color; time foreground color.
- Logo: FlightAware primary, RadarBox fallback, then plane icon. Badge defaults to darkened primary; hover always white. Connection badge (if 2 flights within 24h) sits top-right with color bleed (radial).
- CSS vars set inline: `--airline-color`, `--airline-color-dark`, `--airline-color-secondary`, `--airline-foreground`.

## Tile Styles (high level)
- Base tile: rounded, card bg, subtle shadow. Hover lift on clickables.
- CTA tiles (`t-view`, `t-share`, `t-archive`, `t-delete`): custom states.
- Edit/Archive 1x1 buttons show text on hover via data-label.

### Delete Tile States
- Default: card bg, red text/icon (#d02b2b).
- Hover (all themes): white bg, red icon/text.
- Active/pressed (all themes): white bg with red tint shadow; icon circle red with white icon.

## Theming
- Theme state: light/dark/system; `data-theme` set on `<html>`.
- CSS vars: `--bg`, `--card`, `--text`, `--accent`, etc. Dark mode adjusts backgrounds/shadows; icon circles adapt accordingly.
- Hover/active styles customized per tile; airline and delete tiles override defaults explicitly.

## Assets & Logos
- Airline logos located in `public/airline-logos/flightaware/` and `radarbox/`.
- Color metadata: `public/airline-logos/logo_colors.json` (primary + secondary when available). Sets and colors generated via Python scripts (Pillow) from FlightAware assets.

## Accessibility & Text
- Text shrink with ellipsis to avoid overflow; key tiles keep 48–44px main sizes, labels 14–10px.
- Right/left alignment per tile: dates bottom-right, travelers bottom-right, activity top-left, airline meta left, arrive block bottom-right.

## Potential Componentization
- Tile base component with variants (info, CTA, btn-1x1).
- Autoshrink text primitive.
- Airline tile component taking airline code, meta, times, colors.
- IconBadge component (size 26) with theming hooks.
- Delete/CTA button component with defined hover/active palettes.
