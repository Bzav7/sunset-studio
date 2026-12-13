# Sunset Studio

An interactive procedural sunset generator built with React, TypeScript, Tailwind CSS, and HTML5 Canvas.

## Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Type-check with TypeScript and build for production
- `npm run lint` — Lint the project with Oxlint
- `npm run preview` — Preview the production build locally

## Project Structure

```text
public/
  favicon.svg                  Initial static favicon (replaced dynamically at runtime)
src/
  main.tsx                     Application entry point
  index.css                    Tailwind CSS entrypoint
  App.tsx                      Top-level application state and composition
  types/
    sunset.ts                  Domain types and interfaces
  constants/
    presets.ts                 Mood/horizon lists, UI metadata, storage key
  utils/
    prng.ts                    Mulberry32 seeded PRNG
    color.ts                   HSL/HEX/RGBA color helpers
    clipboard.ts               Clipboard helper with legacy fallback
  sunset/
    nameGenerator.ts           Poetic sunset name generator
    palettes.ts                Procedural mood palette generator
    generator.ts               Procedural SunsetConfig generator
    share.ts                   Base64URL share link encode/decode and URL loader
    storage.ts                 localStorage persistence for saved sunsets
  renderer/
    renderSunset.ts            Canvas render orchestrator
    sky.ts                     Sky gradient, stars, meteors, sun, clouds, haze, birds
    weather.ts                 Rain/drizzle, surface ripples, and snowfall
    snowCap.ts                 Snow accumulation cap helper for curved terrain
    landscapes/                Per-horizon landscape renderers and dispatcher
  hooks/
    useSunsetCanvas.ts         Canvas sizing, animation loop, snow physics, pointer drag & export
    useDynamicFavicon.ts       Palette-synced browser tab favicon
    useIdleHide.ts             Desktop pointer idle auto-hide when HUD is collapsed
    useSavedSunsets.ts         Saved collection state management
    useToast.ts                Transient toast notification state
  components/
    TopHeader.tsx              Title bar and Save/Share/Export/Hide actions
    HiddenHudControls.tsx      Hint pill and Show UI button when HUD is hidden
    StudioDrawer.tsx           Floating glassmorphic control panel
    RangeSlider.tsx            Reusable labeled slider control
    SavedSunsetsList.tsx       Saved sunset collection list
    Toast.tsx                  Floating notification pill
```
