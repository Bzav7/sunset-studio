# Peaks & Dunes Visual Upgrade — Short Design Spec

## Intent & Goals

Elevate the existing **Peaks** (`mountains`) and **Dunes** (`desert`) landscapes to match the sculptural depth, atmospheric lighting, and 2K scaling fidelity of the newer silhouettes—while preserving each scene's core identity, palette harmony, snow accumulation, and rain-ripple zones.

## Approaches Considered

1. **Sculpted Silhouettes Rebuild (Selected):** Replace the underlying periodic triangle-wave (`mountains.ts`) and flat quadratic-hump (`desert.ts`) geometry with organic, viewport-normalized silhouettes featuring sun-aware faceted/S-curve lighting, alpine lake reflections, backlit spindrift, and a dune-crest-anchored camel caravan.
2. **Minimal Tweaks on Existing Math (Rejected):** Adjusting colors or stroke widths cannot fix repeating pixel-space sawtooth peaks, flat monochrome blobs, or camels walking off-ridge.
3. **Adding New Landmarks/Structures (Rejected):** Adding cabins, pyramids, or oases would dilute Peaks/Dunes and overlap with Village, Canyon, and Islands.

## Decided Design

- **Peaks (`src/renderer/landscapes/mountains.ts` + `index.ts`):**
  - Preserves the crisp flat 2D layered angular silhouette aesthetic (zero 3D slope shading or noisy crags) while normalizing cycles to viewport width and adding gentle macro height variation so peaks stay balanced at mobile, desktop, and `2560 × 1440`.
  - Seamless continuous valley mist (fixing the modulo-wrap snap) and opaque lower backdrop for 2K PNG export.
  - Upgraded 2D foreground alpine lake at `lakeY = horizonY + (height - horizonY) * 0.68` (unchanged for `weather.ts` rain ripples) with a subtle flat inverted peak reflection and tapered sun-aware (`sunY`/`sunR`) shimmer.
  - Silhouette-clipped snowpack draping the 2D mountain ridges while keeping the lake snow-free.
- **Dunes (`src/renderer/landscapes/desert.ts`):**
  - Four depth-layered, `rng`-varied sweeping **S-curved sand dunes** spanning the full width with no flat horizontal tails and 100% palette-driven tones (removing hardcoded `#050308`).
  - Crisp sinuous S-curve ridge spines dividing each dune into a warm sun-lit windward slope and a velvety dark slip-face, plus subtle backlit blowing spindrift veils.
  - **Camel caravan anchored directly on the mid-ground dune crest** (drawn in proper depth order behind foreground dunes, pitching naturally along the ridge slope, led by a guide silhouette).
  - Silhouette-clipped snow dusting along windward slopes and crests; stays dry (no rain ripples).
