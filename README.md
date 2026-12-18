# Sunset Studio

An interactive procedural sunset generator and living ambient canvas built with React, TypeScript, Tailwind CSS, and HTML5 Canvas 2D.

**Live Preview:** https://sunset-studio.netlify.app/

## Features

- **20 Animated Landscape Silhouettes:** Ocean, Peaks, Dunes, Pines, Skyline, Islands, Mills, Beacon, Meadow, Village, Shrine, Canyon, Fjord, Savanna, Pier, Viaduct, Observatory (`Domes`), Volcano, Castle, and Ruins — each with subtle ambient motion such as rolling surf, drifting mist, sailing vessels, rotating windmill sails and Ferris wheels, a gliding highland train, rising crater plumes, and floating lanterns.
- **10 Procedural Atmosphere Moods:** Golden Hour, Arctic Dusk, Monsoon, Celestial, Vaporwave, Pastel Dream, Volcanic, Cyberpunk, Sahara, and Aurora, paired with deterministic seeded generation (Mulberry32 PRNG), poetic title generation, and a dynamically synced browser tab favicon.
- **Direct Canvas Interaction & Ambient Display Mode:** Launches cleanly with the controls hidden; click the sky or press `Space` to generate a new sunset, or drag the sun directly across the sky (dynamically shifting twilight star visibility). On desktop, the restore button, hint pill, and cursor fade away after 5 seconds of mouse inactivity.
- **Atmosphere & Weather Physics:** Fine-tune sun elevation, horizontal position, solar disc size, cloud drift density, twilight stars, and retro atmospheric sun bands. Toggle drizzle/rain (with landscape-aware water splash ripples) and flurries/snow (with gradual snow accumulation across roofs, ridges, and foliage that melts when turned off), alongside rare shooting stars and meteor showers.
- **Save, Share & 2K Wallpaper Export:**
  - **Save:** Store up to 24 favorite sunsets (including manual adjustments) in `localStorage`.
  - **Share:** Copy a compact Base64URL share link (`?s=`) encoding seed, mood, horizon, sun settings, and weather edits (legacy `?seed=` URLs are also supported).
  - **Export 2K:** Render and download a crisp `2560 × 1440` PNG wallpaper directly from an offscreen canvas.

## Controls

| Action | Effect |
| --- | --- |
| **Click sky** / **`Space`** | Generate a fresh random sunset |
| **Drag sun** | Reposition the sun and adjust twilight starlight |
| **Eye button** | Show or hide the header and floating Studio Drawer |
| **Save / Share / Export 2K** | Bookmark locally, copy full-state share URL, or download `2560 × 1440` PNG |

## Tech Stack

- **UI & State:** React 19, TypeScript, Tailwind CSS v4, Lucide React
- **Rendering:** HTML5 Canvas 2D (`requestAnimationFrame` with `ResizeObserver` and DPR scaling up to 2×)
- **Tooling:** Vite, Oxlint

## Getting Started

```bash
npm install
npm run dev
```

### Available Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Type-check (`tsc -b`) and build for production (`vite build`)
- `npm run lint` — Run Oxlint across the project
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
    weather.ts                 Rain/drizzle, landscape-aware ripples, and snowfall
    snowCap.ts                 Snow accumulation cap helper for curved terrain
    landscapes/                20 per-horizon landscape renderers, layout constants, and dispatcher
  hooks/
    useSunsetCanvas.ts         Canvas sizing, animation loop, snow physics, pointer drag & 2K export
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
