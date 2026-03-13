# lyra_LUCE

Folder created for lyra_LUCE notes.

## Bento layout options (ASCII)

Legend: L = Logo (upper-left, always), N = Nav tiles (Journies, New, Memories, Language, Profile), A = Action buttons, H = Hero image, C = Content/supporting tiles.

Nav meanings:
- Journies: upcoming trips
- New: create new trip
- Memories: archived trips
- Language: locale switcher (separate nav tile)
- Profile: user menu (settings, light/dark/system theme)

1) Grid per latest layout (logo in grid, nav column)
```
┌─────┬───────┬───────────────┬─────┬─────┬─────┐
│ L   │ VOL   │ TRAVELLER     │DATE │NIGHT│     │
│     │       │ NAMES         │     │S    │     │
├─────┴───────┴───────┬───────┴─────┴─────┤ HOT │
│ JOURNIES │ NEW      │ HERO IMAGE (illus picker) │ELS│
│ MEMORIES │          ├────────────────────────────┤ACT│
│ LANGUAGE │ PROFILE  │ VIEW EDIT SHARE ARCHIVE DEL│AIR│
└──────────┴──────────┴────────────────────────────┴───┘
```

2) Tall hero column
```
┌─────┬───────────┬─────┐
│ L   │   N N N   │ A   │
├─────┼───────────┼─────┤
│ N4  │     H     │ C1  │
├─────┤     H     ├─────┤
│ N5  │     H     │ C2  │
└─────┴───────────┴─────┘
```

3) Wide hero band
```
┌─────┬─────────────────────────┬─────┐
│ L   │ N N N N N               │ A   │
│     │ Journies New Memories   │     │
│     │ Language Profile        │     │
├─────┴───────────┬────────────┴─────┤
│       H         │        H         │
│   (hero band)   │   (hero band)    │
├───────────┬─────┼───────────┬─────┤
│   C1      │ C2  │    C3     │ C4  │
│ (multi-   │     │ (hotels)  │ (docs/
│  city)    │     │           │  md) │
└───────────┴─────┴───────────┴─────┘
```

4) Centered hero island
```
┌───────┬─────────┬───────┐
│  N1   │    L    │  A    │
├───┬───┴───┬───┬──┴───┬──┤
│ N2│   C1  │ H │  C2 │N3│
├───┴───┬───┴───┴───┬───┴──┤
│   N4  │     N5    │  C3  │
└───────┴───────────┴──────┘
```

Mock tile placement (12 cols × 6 rows reference, 1 block = 1 col × 1 row):

Row 1 (full width header band)
- LOGO: cols 1–3 (3×1)
- VOL /#001: cols 4–6 (3×1)
- SEVEN & HACHI: cols 7–9 (3×1)
- Date band: cols 10–12 (2×1)
  - 19 MAR: col 10 (1×1)
  - 23 MAR: col 11 (1×1)
4 DAYS: col 12 (1×1)

Nav stack (left column)
- NEW: cols 1–3, row 2 (3×1)
- MY JOURNIES: cols 2–3, rows 3–4 (2×2)
- MEMORIES: cols 2–3, row 5 (2×1)
- PROFILE: cols 1–3, row 6 (3×1)
- LANGUAGE: col 1, rows 3–5 (1×3)

Hero & content
- HERO IMAGE: cols 4–8, rows 2–5 (5×4), title overlay bottom-left
- HOTEL IMAGE: cols 9–12, rows 2–3 (4×2)
    - Overlay HOTEL Name left bottom
- ACTIVITY IMAGE: cols 9–10, rows 4–5 (2×2), activity name overlay bottom-right
- AIRLINE (EVA AIRLINES): cols 11–12, rows 4–5 (2×2), airline icon overlay upper-left, flight time upper-right, flight name bottom-left

Actions (bottom row)
- VIEW: cols 4–6 (3×1)
- EDIT: col 7 (1×1) icon-only
- SHARE: cols 8–9 (2×1)
- ARCHIVE: col 10 (1×1) icon-only
- DELETE: cols 11–12 (2×1)
