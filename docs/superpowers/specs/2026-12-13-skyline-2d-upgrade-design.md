# Skyline 2D Visual Upgrade — Short Design Spec

## Intent & Goals

Elevate the existing **Skyline** (`city`) landscape strictly within Sunset Studio's crisp flat **2D layered silhouette** style—adding multi-plane skyline depth, varied 2D rooftops, a detailed suspension bridge, and living harbor reflections while preserving exact waterline alignment (`waterY = horizonY + 0.34 * (height - horizonY)` for `weather.ts` rain ripples), snow behavior, waterfront traffic, and the gliding harbor ferry.

## Approaches Considered

1. **Layered 2D Silhouette Upgrade (Selected):** Two atmospheric skyline planes (hazy distant mid-tone towers + dark foreground architectural silhouettes), crisp 2D suspension bridge (tower crossbars, suspender cables, cable necklace lights), rippled harbor skyline/window reflections, and proportional 2K scaling.
2. **Minimal Tweaks on Single Box Row (Rejected):** Keeping a single flat row of uniform rectangles cannot create city depth or architectural variety, and leaves the unpainted band above `waterY`.

## Decided Design

- **Opaque Backdrop:** Warm horizon-to-haze gradient across `horizonY..waterY` so no gaps turn transparent on `2560 × 1440` PNG export.
- **2D Suspension Bridge:** Twin-leg towers with horizontal cross-bracing portals and top warning beacons, vertical suspender cables from catenary curves to the arched deck, and delicate warm lights along the main cables.
- **Layered 2D Skyline:** Distant hazy mid-tone skyline (`silhouetteHighlight`) separated by soft dusk mist from the dark foreground skyline (`palette.silhouette`), featuring Art Deco setbacks, slanted roofs, spire towers, rooftop water tanks, varied lit window patterns, and snow caps.
- **2D Harbor Reflections & Ferry Wake:** Smooth tapered sun reflection (`sunY`/`sunR`-aware), subtle inverted skyline + shimmering window-light columns in the harbor water, waterfront seawall traffic, and a gentle glowing wake behind the gliding ferry.
