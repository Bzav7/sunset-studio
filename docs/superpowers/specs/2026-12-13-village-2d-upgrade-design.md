# Village 2D Visual Upgrade — Short Design Spec

## Intent & Goals

Elevate the existing **Village** (`village`) landscape strictly within Sunset Studio's crisp flat **2D layered silhouette** aesthetic—adding mid-ground hillside depth, richer 2D cottage & church silhouettes, nestled village trees, warm lane streetlamps, smoother hearth smoke, and proportional 2K scaling while preserving snow accumulation and the `0.46` foreground rain-ripple zone.

## Approaches Considered

1. **Layered 2D Storybook Upgrade (Selected):** Add a mid-ground hillside terrace (`silhouetteHighlight`) with smaller distant cottages and soft valley mist behind the main foreground village (`palette.silhouette`), enrich 2D cottage/church/tree silhouettes, add warm glowing lane streetlamps, and smooth chimney smoke transitions.
2. **Single-Row Tweaks (Rejected):** Leaving a single uniform row of triangle-roofed boxes limits depth and shrinks proportions on 2K exports.

## Decided Design

- **Three 2D Hill Planes:** Opaque lower backdrop, distant hazy hills (`lowerMid` alpha), mid-ground hillside terrace (`silhouetteHighlight`) with small distant cottages & trees separated by soft valley mist, and dark foreground village hill (`palette.silhouette`).
- **Richer 2D Silhouettes:** Classic pitched cottages mixed with occasional L-shaped side wings and dormer peaks, a detailed church steeple (nave, belfry, tall spire, tiny cross finial, arched glowing window), nestled pine & rounded trees between houses, and delicate glowing village streetlamps.
- **Smooth Smoke & Scaling:** Smooth fade-in/fade-out chimney smoke puffs, proportional `getSceneScale` sizing for mobile/desktop/2K, snow blankets on all roofs/trees/hills, and preserved `0.46` foreground rain-ripple zone.
