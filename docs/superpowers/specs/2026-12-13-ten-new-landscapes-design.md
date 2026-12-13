# Ten New Landscape Silhouettes — Design Spec

## Intent & Why

Sunset Studio currently ships with 10 procedural animated horizon silhouettes (`ocean`, `mountains`, `desert`, `city`, `forest`, `islands`, `windmills`, `lighthouse`, `meadow`, `village`). Expanding the catalog with 10 new distinct biomes and landmarks doubles the visual variety of the live ambient canvas and pairs naturally with all 10 existing atmosphere mood palettes—while keeping the exact same silhouette aesthetic, quiet ambient motion, weather physics, and zero-friction drawer UX.

## Goals

- Add 10 new animated procedural horizon silhouettes that feel cohesive with the existing 10:
  1. `shrine` — Floating Torii gate, tiered pagoda, curved pines, mirror lake, drifting water & sky lanterns
  2. `canyon` — Layered stepped red-rock mesas, buttes, natural stone arch framing the horizon, gliding hawks
  3. `fjord` — Towering sheer fjord walls, dark polar water, slow-drifting jagged icebergs, waterline mist
  4. `savanna` — Wide plains, distant rocky kopje, umbrella acacia silhouettes, strolling distant giraffe herd
  5. `pier` — Ocean & surf foundation with wooden boardwalk pier, warm string lights, slowly rotating Ferris wheel
  6. `viaduct` — Misty highland gorge, dark river, sweeping multi-arch stone bridge, illuminated train trailing backlit steam
  7. `observatory` — High mountain ridge with astronomical domes, slowly slewing radio telescope dishes, pulsing beacon lights
  8. `volcano` — Dark caldera bay, sweeping stratovolcano cone, subtle pulsing summit rim glow, drifting crater plume & embers
  9. `castle` — Still lake reflection, rocky hilltop fortress with turreted spires, lit windows, fluttering pennants
  10. `ruins` — Mediterranean hillside with cypresses, crumbling temple colonnade & stone arch letting sunset light cut through, circling swifts
- Integrate all 10 landscapes seamlessly into:
  - Random generation (all 20 horizons selected with equal 5% weight)
  - Full-state share URLs (`?s=`) and `localStorage` saved sunsets
  - Gradual snow accumulation and melt (`snowAccumulation` in `[0, 1]`) on solid terrain/structures while keeping open water (and the warm volcanic crater zone) snow-free
  - Landscape-aware rain splash ripples (`drawSunsetRain`) restricted to actual water surfaces (no ripples on dry landscapes, cliffs, bluffs, or solid pier decking)
  - 2K PNG wallpaper export (`2560 × 1440`) and responsive viewport resizing
- Display all 20 landscapes in a 5×4 grid inside the existing `StudioDrawer`.

## Non-Goals

- Changing any existing landscape renderer, mood palette, sun/cloud/star/bird/shooting-star renderer, or animation physics.
- Adding new mood presets, audio, time progression, or new weather types.
- Redesigning the floating glassmorphic studio drawer or changing its width/styling.

## Anti-Goals

- **No visual clutter or frantic motion:** Ambient animations must stay slow, quiet, and silhouetted—never competing with the sunset sky or looking cartoonish.
- **No broken scaling or transparent holes on 2K export:** Avoid hardcoded absolute pixel sizes/offsets that collapse on mobile or look tiny at `2560 × 1440`, and ensure every pixel below `horizonY` is painted opaquely (since `renderSunsetToCanvas` clears the canvas and `sky.ts` only paints down to `horizonY + 2`).
- **No frame-to-frame flicker:** Never call `Math.random()` inside canvas renderers; derive all procedural variation from the seeded `terrainRng` passed into each renderer.
- **No broken existing share links or saved sunsets:** Existing `?s=` tokens (which explicitly encode `h`) and `localStorage` entries (`solstice_saved_sunsets_v1`) must continue loading identically. *(Note: legacy bare `?seed=<n>` URLs without `?s=` will draw from the expanded 20-horizon pool when `HORIZON_TYPES` grows from 10 to 20, while keeping palette/sun/clouds/stars/name/terrainSeed identical.)*
- **No floating rain ripples or snow on water:** Ripples must be excluded from dry landscapes, cliffs, bluffs, and solid pier decking; snow must stay strictly off open water surfaces.

## Constraints

- **Architecture:** Follow the organized module boundaries in `src/`:
  - Union type in `src/types/sunset.ts`
  - Constant list in `src/constants/presets.ts` (append the 10 new IDs after the existing 10)
  - Shared water/cliff layout constants (e.g. `src/renderer/landscapes/layout.ts`) so renderers and `src/renderer/weather.ts` never drift out of sync
  - One renderer file per landscape under `src/renderer/landscapes/<id>.ts`, dispatched via an exhaustive `switch` (with `never` check) in `src/renderer/landscapes/index.ts`
  - Rain ripple zones updated in `src/renderer/weather.ts` using an explicit `DRY_HORIZONS` set
  - Picker tiles updated in `src/components/StudioDrawer.tsx` (preserving existing 10 tile order and appending the 10 new tiles)
- **Dependencies:** Use only existing packages (`lucide-react` v1.81.0, React 19, Tailwind CSS v4, HTML5 Canvas 2D); no new dependencies.
- **Color system:** Derive all silhouette, water, mist, glow, and reflection colors strictly from `SunsetPalette` (plus soft white/sun-tinted snow via `rgba(255, 252, 250, ...)` and `drawSnowCapOnCurve`), so every landscape harmonizes across all 10 moods.
- **TypeScript & Quality Gates:** Obey `tsconfig.app.json` (`verbatimModuleSyntax`, `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `noFallthroughCasesInSwitch`). Must pass `npm run build` (`tsc -b && vite build`) and `npm run lint` (`oxlint`) with 0 errors and 0 warnings, and preserve exact parity on all 10 existing landscapes.

## Approaches

Three layouts were evaluated for presenting 20 landscapes inside the `w-80` floating studio drawer:

1. **Full 5×4 grid in the drawer (Selected):** Keep the existing `grid-cols-5 gap-1.5` tile grid, expanding from 2 rows to 4 rows inside the already-scrollable drawer (`max-h-[calc(100vh-8.5rem)] overflow-y-auto`).
   - *Trade-offs:* Adds ~115px vertically above the sliders, requiring slightly more scroll to reach precipitation or saved sunsets on shorter viewports; in return, all 20 landscapes stay visible and one click away with zero added UI chrome and no nested scroll areas.
2. **Compact 2-row scrollable tray:** Cap the landscape grid height with its own internal scrollbar to keep sliders in place.
   - *Trade-offs:* Hides half the landscapes until scrolled and introduces awkward nested scrolling inside a scrollable drawer.
3. **Expandable / two-page toggle:** Show 10 tiles with a page switcher or "Show more" control.
   - *Trade-offs:* Keeps default height smaller without nested scrollbars, but adds chrome and an extra click to reach the new landscapes.

**Selection & Why:** Approach 1 (Full 5×4 grid) was selected by the user to preserve the studio drawer's clean, zero-friction feel and visual parity with the 5-row Mood grid right above it.

## Decided Details

### Horizon IDs, Ordering, Labels, and Icons

Append the 10 new IDs to `HorizonType` (`src/types/sunset.ts`) and `HORIZON_TYPES` (`src/constants/presets.ts`) in this exact order (and append the 10 new tiles in this same order after the existing 10 tiles in `StudioDrawer.tsx` without reordering the existing tiles):

| ID | Header (`capitalize` + ` Horizon`) | Drawer Tile Label | Lucide Icon (`lucide-react`) |
| --- | --- | --- | --- |
| `shrine` | `Shrine Horizon` | `Shrine` | `Origami` *(builder call)* |
| `canyon` | `Canyon Horizon` | `Canyon` | `Pyramid` |
| `fjord` | `Fjord Horizon` | `Fjord` | `MountainSnow` |
| `savanna` | `Savanna Horizon` | `Savanna` | `TreeDeciduous` |
| `pier` | `Pier Horizon` | `Pier` | `FerrisWheel` |
| `viaduct` | `Viaduct Horizon` | `Viaduct` | `Bridge` |
| `observatory` | `Observatory Horizon` | `Domes` | `Telescope` |
| `volcano` | `Volcano Horizon` | `Volcano` | `FlameKindling` |
| `castle` | `Castle Horizon` | `Castle` | `Castle` |
| `ruins` | `Ruins Horizon` | `Ruins` | `Landmark` *(builder call)* |

- **Header & Saved list capitalization:** Both `TopHeader` and `SavedSunsetsList` apply Tailwind `capitalize`, so `observatory` displays as `Observatory Horizon` / `Observatory`, while the compact 5-column tile uses `Domes` (matching existing pairs like `lighthouse` → `Beacon` and `windmills` → `Mills`).
- **Icon choice *(builder call)*:** In `lucide-react@1.81.0`, `Landmark` depicts a classical temple pediment with four columns (matching `ruins`), whereas `Columns3` is a 3-pane UI layout icon. Assigned `Landmark` to `ruins` and `Origami` to `shrine` so all 20 icons are distinct and visually evocative.
- **Narrow-tile safety *(builder call)*:** Add `min-w-0` on landscape buttons and `max-w-full truncate` on the label `<span>` in `StudioDrawer.tsx` so 7-character labels (`Savanna`, `Volcano`, `Viaduct`) never overflow horizontally when a Windows scrollbar reduces inner drawer width.

### Shared Renderer & Weather Conventions *(builder calls)*

- **Uniform `onLeft` threshold:** All new sun-opposite landscapes (`shrine`, `fjord`, `pier`, `observatory`, `volcano`, `castle`, `ruins`) use `const onLeft = sunX > width * 0.5`.
- **Shared geometry constants (`src/renderer/landscapes/layout.ts`):** Export exact layout ratios used by both landscape renderers and `src/renderer/weather.ts` (since `drawSunsetRain` does not receive `terrainRng`):
  - `fjord`: taller cliff on `onLeft` side (`0.24 * width`), opposite cliff (`0.18 * width`) down to `height`.
  - `pier`: pier extends `0.42 * width` from the `onLeft` edge at deck height `horizonY + (height - horizonY) * 0.34`.
  - `viaduct`: `riverY = horizonY + (height - horizonY) * 0.62`, spanning full width below `riverY`.
  - `volcano`: `waterY = horizonY + (height - horizonY) * 0.36`.
  - `castle`: `waterY = horizonY + (height - horizonY) * 0.34`, `bluffW = width * 0.38`.
- **Renderer signatures:** Pass `(sunY, sunR)` to water-reflecting renderers (`shrine`, `fjord`, `pier`, `viaduct`, `volcano`, `castle`) so water reflections dim naturally as the sun drops below `horizonY`; omit them on dry renderers (`canyon`, `savanna`, `observatory`, `ruins`).
- **Responsive & 2K scaling:** Scale structure heights, stroke widths, snow cap thicknesses, and particle sizes proportionally to viewport dimensions (e.g. `scale = height / 720` or fractions of `width`/`height`/`sunR`) and use fixed/normalized element counts instead of raw pixel-stride loops so live canvas and `2560 × 1440` PNG export remain visually consistent.
- **Opaque lower-half backdrop:** Every landscape fills `horizonY..height` opaquely (no transparent pixels on 2K PNG export). Open-sky cutouts (canyon arch, viaduct arches, ruins colonnade) sit above `horizonY` or are backed by an opaque sky-matched haze gradient.
- **Snow accumulation strategy:** Use `drawSnowCapOnCurve` (with `height`-scaled thickness) on gentle horizontal curves (`savanna`, `observatory`, `ruins`, `castle` far hills), and silhouette-clipped snow paths (like `mountains.ts` and `lighthouse.ts`) on steep/sheer geometry (`fjord` cliffs, `canyon` mesas/arches, `volcano` flanks with crater heat exclusion, `castle` bluff) so snow never overhangs empty air.
- **Sky birds coexistence:** Keep `canyon` hawks and `ruins` swifts hugging the canyon rim / temple ruins so they visually read as distinct from `sky.ts`'s upper-sky bird flock.

### Per-Landscape Specifications

1. **`shrine.ts` (`drawShrineHorizon`)**
   - **Composition:** Mirror lake from `horizonY` to `height` with calm sun-column reflection (scaling with `sunY`/`sunR`). Distant tree-lined misty shore kept strictly at or above `horizonY + 10`, with a multi-tiered Japanese pagoda and curved lakeside pines on the `onLeft` side. Iconic floating **Torii gate** standing in mid-ground water (upturned `kasagi` lintel, `nuki` crossbeam, tapered pillars, soft vertical reflection beneath).
   - **Animation:** Soft glowing paper water lanterns (`toro`) drifting gently across the lake with bobbing reflections, plus 2–3 warm sky lanterns rising slowly near the far shore.
   - **Snow:** Settles on the Torii top beam, pagoda tiered eaves, curved pine boughs, and distant shore; lake stays snow-free.
   - **Rain ripples:** Full lake (`horizonY + 14` to `height - 8`).

2. **`canyon.ts` (`drawCanyonHorizon`)**
   - **Composition:** Opaque warm canyon gradient across `horizonY..height`, topped by three depth planes of stepped flat-topped mesas and steep-walled buttes (`lowerMid` alpha → `silhouetteHighlight` → `silhouette`). A prominent **natural stone arch** rises above `horizonY` framing open glowing sunset sky through its cutout, with subtle canyon haze between layers.
   - **Animation:** Soft horizontal wind/dust wisps near mesa rims and 2–3 distant hawks gliding in slow curved thermal arcs near the canyon rim.
   - **Snow:** Silhouette-clipped snowpack on flat mesa tabletops, stepped ledges, and upper curve of the stone arch.
   - **Rain ripples:** None (`DRY_HORIZONS`).

3. **`fjord.ts` (`drawFjordHorizon`)**
   - **Composition:** Deep polar fjord water from `horizonY` to `height` with crisp vertical sun reflections. Distant misty mountain headlands along `horizonY`, framed by steep sheer fjord cliff walls on both left and right edges using shared deterministic widths (`0.24 * width` on the `onLeft` side, `0.18 * width` on the opposite side). Three to four angular **icebergs** float in the channel with sun-lit facets facing `sunX` and muted inverted water reflections.
   - **Animation:** Slow lateral drift and faint vertical bobbing of the icebergs, plus gently drifting cold waterline mist.
   - **Snow:** Silhouette-clipped snowpack on fjord cliff plateaus/ledges, distant headlands, and iceberg peaks; polar water remains open dark water.
   - **Rain ripples:** Fjord water (`horizonY + 14` to `height - 8`), excluding both cliff walls (`rx < leftCliffW + 8` or `rx > width - rightCliffW - 8`).

4. **`savanna.ts` (`drawSavannaHorizon`)**
   - **Composition:** Gently undulating savanna plains across 2–3 silhouette depth layers filling `horizonY..height`, plus a low rocky kopje outcrop in the distance. Procedural **umbrella acacia trees** (gnarled branching trunks and wide flat layered crowns) placed with open sky breathing room, plus fine swaying foreground grass tufts along the bottom edge.
   - **Animation:** Gentle breeze sway in foreground grasses and a distant silhouetted giraffe herd (recognizable tall necks, slow striding gait) moving steadily across the mid-ground ridge.
   - **Snow:** Soft snow dusting across the flat umbrella acacia canopies, kopje rock top, and rolling ridge lines.
   - **Rain ripples:** None (`DRY_HORIZONS`).

5. **`pier.ts` (`drawPierHorizon`)**
   - **Composition:** Delegates base sea/beach/surf rendering to `drawOceanHorizon`. Overlays a wooden **boardwalk pier** extending `0.42 * width` from the `onLeft` side at `deckY = horizonY + (height - horizonY) * 0.34` (deck planking, railing posts, vertical pilings descending into the waves with subtle reflected streaks). Draped catenary **string lights** glow warmly along the pier. At the seaward end rises a silhouetted **Ferris wheel** (A-frame legs, concentric rims, radial spokes, hanging passenger gondolas, warm hub/rim lights).
   - **Animation:** Continuous slow Ferris wheel rotation (gondolas stay upright as they orbit) and gentle warm shimmer on the string lights atop the rolling ocean surf.
   - **Snow:** Accumulates along the pier deck surface, railing caps, and upper Ferris wheel rim/gondola roofs; ocean and wet surf remain snow-free.
   - **Rain ripples:** Ocean/surf bounds (`horizonY + 14` to `height - 8`), excluding the solid pier deck strip so ripples stay on the water around and beneath the pilings.

6. **`viaduct.ts` (`drawViaductHorizon`)**
   - **Composition:** Opaque misty valley atmosphere down to `riverY = horizonY + (height - horizonY) * 0.62`, flanked by layered highland gorge ridges above `riverY`, with a full-width dark **gorge river** from `riverY` to `height` carrying soft sun shimmer. Spanning the valley above the mist is a sweeping multi-arch **stone railway viaduct** (tall tapered piers and crisp semicircular arches whose voids reveal the glowing sky and mist behind them).
   - **Animation:** A miniature silhouetted **evening train** (locomotive + glowing amber-lit carriage windows) glides continuously across the viaduct deck while trailing small rising steam puffs tinted by `palette.horizon`, with slow valley mist drifting beneath the arches.
   - **Snow:** Blankets the flanking valley ridges and builds a clean strip along the viaduct's top parapet; gorge river stays open dark water.
   - **Rain ripples:** Restricted to the full-width gorge river (`riverY + 4` to `height - 6`).

7. **`observatory.ts` (`drawObservatoryHorizon`)**
   - **Composition:** Two to three sweeping high-altitude mountain ridge silhouettes filling `horizonY..height` with soft twilight valley haze. Perched prominently on the main ridge on the `onLeft` side is an **observatory complex**: a large hemispherical main dome with a recessed viewing slit and warm interior glow, a smaller auxiliary dome, low support buildings with faint lit windows, and 2–3 **radio telescope dishes** on pedestal/lattice mounts spaced along the ridge.
   - **Animation:** Radio telescope dishes smoothly slew/oscillate through slow tracking arcs toward the upper sky, paired with softly pulsing aviation/instrument beacon lights (`palette.sunHalo` / `palette.sunCore`).
   - **Snow:** Blankets the mountain ridges and caps the curved observatory domes, building roofs, and dish rims.
   - **Rain ripples:** None (`DRY_HORIZONS`).

8. **`volcano.ts` (`drawVolcanoHorizon`)**
   - **Composition:** Opaque atmospheric/terrain base from `horizonY` to `waterY = horizonY + (height - horizonY) * 0.36`, with a dark **caldera bay** from `waterY` to `height` reflecting the sun and faint warm summit sheen. Rising from behind the waterline (on the `onLeft` side) is a sweeping **stratovolcano cone** with concave slopes, a notched summit crater, and secondary flanking volcanic ridges. Soft radial **crater glow** radiates from the summit notch.
   - **Animation:** Slow-rising, wind-bent backlit volcanic plume drifting continuously from the crater, subtle pulsing of the summit ember rim, and occasional tiny glowing sparks drifting upward and fading.
   - **Snow:** Silhouette-clipped snowpack on flanking ridges and lower/mid volcanic slopes, naturally stopping below the warm summit crater zone; caldera bay water stays snow-free.
   - **Rain ripples:** Restricted to the caldera bay water (`waterY + 6` to `height - 6`).

9. **`castle.ts` (`drawCastleHorizon`)**
   - **Composition:** Distant hazy hills down to `waterY = horizonY + (height - horizonY) * 0.34`, with a still dark **mountain lake** from `waterY` to `height` reflecting the sun path and faint vertical shimmer of castle lights. Rising on a rocky bluff/promontory on the `onLeft` side (`bluffW = width * 0.38`) is a **hilltop castle** silhouette: stepped keep, slender conical-roofed spires, crenellated curtain walls, arched causeway/gatehouse, and tiny warm glowing tower windows.
   - **Animation:** Miniature spire pennants fluttering gently in the breeze and wispy mist drifting slowly along the lake shore below the bluff.
   - **Snow:** Caps the conical spire roofs, battlements, silhouette-clipped rocky bluff ledges, and distant hills; lake remains open snow-free water.
   - **Rain ripples:** Restricted to the lake water (`waterY + 6` to `height - 6`), excluding the rocky castle bluff side (`onLeft ? rx < bluffW + 8 : rx > width - bluffW - 8`).

10. **`ruins.ts` (`drawRuinsHorizon`)**
    - **Composition:** Layered Mediterranean hills filling `horizonY..height` with warm golden valley mist. On a dark acropolis bluff on the `onLeft` side sit **ancient temple ruins** extending above `horizonY`: a stepped stone stylobate platform, a colonnade of silhouetted columns (some standing full-height supporting a weathered broken entablature and partial triangular pediment, others snapped at varied heights), and a crumbling stone archway—leaving crisp open sky gaps between pillars so the sunset shines through. Tall slender silhouetted cypress trees flank the hillside.
    - **Animation:** Gently swaying cypress tips, warm drifting valley mist, and a small cluster of silhouetted swifts tracing soft looping flight paths right above the ruins.
    - **Snow:** Collects neatly along the intact entablature/pediment, broken column tops, arch crest, stepped platform, and rolling hills.
    - **Rain ripples:** None (`DRY_HORIZONS`).

## What's Left to the Builder

- Exact curve equations, pillar counts, proportion tuning, and subtle layering alphas so every landscape reads crisply at desktop (`1280 × 720`), mobile, and 2K export (`2560 × 1440`).
- Exact particle counts and speeds for lanterns, hawks, icebergs, giraffes, train steam, embers, pennants, and swifts so motion stays calm and cohesive with existing landscapes.
- Updating parity/verification checks so all 10 existing landscapes stay bit-for-bit unchanged while all 10 new landscapes are verified across moods, snow accumulation, rain ripples, share links, and 2K PNG export.
