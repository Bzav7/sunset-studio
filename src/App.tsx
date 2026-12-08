import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Download,
  RefreshCw,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Wind,
  Waves,
  Mountain,
  Trees,
  Building2,
  Compass,
  Flame,
  Flower2,
  Home,
  Fan,
  Share2,
  Bookmark,
  Trash2,
  CloudRain,
  Snowflake,
} from 'lucide-react';

// --- Types & Interfaces ---

type HorizonType =
  | 'ocean'
  | 'mountains'
  | 'desert'
  | 'city'
  | 'forest'
  | 'islands'
  | 'windmills'
  | 'lighthouse'
  | 'meadow'
  | 'village';

type MoodPreset =
  | 'random'
  | 'celestial'
  | 'golden'
  | 'vaporwave'
  | 'arctic'
  | 'volcanic'
  | 'pastel'
  | 'cyberpunk'
  | 'monsoon'
  | 'sahara'
  | 'aurora';

type RainIntensity = 'none' | 'drizzle' | 'rain';
type SnowIntensity = 'none' | 'flurries' | 'snow';

interface CloudLayer {
  yRatio: number;
  speed: number;
  amplitude: number;
  frequency: number;
  phase: number;
  opacity: number;
  thickness: number;
  seed: number;
}

interface Star {
  x: number;
  y: number;
  size: number;
  twinkleSpeed: number;
  phase: number;
}

interface Bird {
  x: number;
  y: number;
  speed: number;
  wingPhase: number;
  scale: number;
}

interface ShootingStar {
  startTime: number;
  duration: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  size: number;
}

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  length: number;
  opacity: number;
  depth: number;
}

interface SnowflakeParticle {
  x: number;
  y: number;
  size: number;
  speed: number;
  driftPhase: number;
  driftAmp: number;
  opacity: number;
  depth: number;
}

interface SunsetConfig {
  id: string;
  name: string;
  seed: number;
  palette: {
    zenith: string;
    upperMid: string;
    lowerMid: string;
    horizon: string;
    sunCore: string;
    sunHalo: string;
    silhouette: string;
    silhouetteHighlight: string;
    waterTint: string;
  };
  sun: {
    x: number; // 0.15 to 0.85
    y: number; // 0.25 to 0.78 (relative to height, horizon is ~0.72)
    radius: number; // 0.04 to 0.14 (relative to min dimension)
    glowIntensity: number; // 0.2 to 1.0
    hasBands: boolean; // Synthwave/haze bands across sun
  };
  atmosphere: {
    horizonRatio: number; // 0.62 to 0.80
    cloudDensity: number; // 0 to 1
    starVisibility: number; // 0 to 1
    haze: number; // 0 to 1
    grain: number; // 0 to 0.25
    rainIntensity: RainIntensity;
    snowIntensity: SnowIntensity;
  };
  horizonType: HorizonType;
  terrainSeed: number;
  clouds: CloudLayer[];
  stars: Star[];
  birds: Bird[];
  rainDrops: RainDrop[];
  snowflakes: SnowflakeParticle[];
}

// --- Seeded PRNG (Mulberry32) ---

function createRng(seed: number) {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Color Utilities ---

function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0,
    g = 0,
    b = 0;

  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// --- Poetic Name Generator ---

const ADJECTIVES = [
  'Amber',
  'Velvet',
  'Crimson',
  'Solstice',
  'Ephemeral',
  'Gilded',
  'Twilight',
  'Saffron',
  'Mirage',
  'Celestial',
  'Quiet',
  'Ochre',
  'Violet',
  'Hazy',
  'molten',
  'Halcyon',
  'Distant',
  'Coral',
  'Indigo',
  'Luminous',
];

const NOUNS = [
  'Horizon',
  'Dusk',
  'Reverie',
  'Tide',
  'Ember',
  'Vesper',
  'Afterglow',
  'Silence',
  'Drifting',
  'Mirage',
  'Solitude',
  'Echo',
  'Canyon',
  'Bay',
  'Zenith',
  'Lullaby',
  'Current',
  'Ridge',
  'Mist',
  'Fading',
];

function generateSunsetName(rng: () => number): string {
  const adj = ADJECTIVES[Math.floor(rng() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(rng() * NOUNS.length)];
  return `${adj.charAt(0).toUpperCase() + adj.slice(1)} ${noun}`;
}

// --- Mood Palette Generator ---

function generateMoodPalette(
  rng: () => number,
  preset: MoodPreset
): {
  palette: SunsetConfig['palette'];
  effectivePreset: Exclude<MoodPreset, 'random'>;
} {
  const effectivePreset: Exclude<MoodPreset, 'random'> =
    preset === 'random'
      ? ([
          'celestial',
          'golden',
          'vaporwave',
          'arctic',
          'volcanic',
          'pastel',
          'cyberpunk',
          'monsoon',
          'sahara',
          'aurora',
        ] as const)[Math.floor(rng() * 10)]
      : preset;

  let zenith = '#141b41';
  let upperMid = '#4a2c6b';
  let lowerMid = '#c84b63';
  let horizon = '#ff9e44';
  let sunCore = '#fff8dc';
  let sunHalo = '#ffb74d';
  let silhouette = '#0d0914';
  let silhouetteHighlight = '#3b1d36';
  let waterTint = '#1d1430';

  if (effectivePreset === 'celestial') {
    const cobaltHue = 230 + rng() * 18;
    const plumHue = 272 + rng() * 20;
    zenith = hslToHex(cobaltHue, 74, 7);
    upperMid = hslToHex(cobaltHue + 18, 66, 18);
    lowerMid = hslToHex(plumHue, 58, 34);
    horizon = hslToHex(36 + rng() * 14, 72, 68);
    sunCore = hslToHex(46, 100, 96);
    sunHalo = hslToHex(40, 88, 74);
    silhouette = hslToHex(cobaltHue, 65, 5);
    silhouetteHighlight = hslToHex(plumHue, 52, 22);
    waterTint = hslToHex(cobaltHue + 8, 62, 11);
  } else if (effectivePreset === 'golden') {
    const baseHue = 22 + rng() * 22;
    const skyHue = 215 + rng() * 35;
    zenith = hslToHex(skyHue, 55 + rng() * 25, 12 + rng() * 10);
    upperMid = hslToHex(skyHue + 25, 45 + rng() * 25, 28 + rng() * 12);
    lowerMid = hslToHex(baseHue - 10, 75 + rng() * 20, 50 + rng() * 12);
    horizon = hslToHex(baseHue + 12, 90 + rng() * 10, 62 + rng() * 12);
    sunCore = hslToHex(48, 100, 92);
    sunHalo = hslToHex(baseHue + 8, 95, 65);
    silhouette = hslToHex(skyHue - 10, 45, 7);
    silhouetteHighlight = hslToHex(baseHue, 70, 22);
    waterTint = hslToHex(skyHue, 50, 14);
  } else if (effectivePreset === 'vaporwave') {
    const pinkHue = 315 + rng() * 25;
    const cyanHue = 185 + rng() * 30;
    zenith = hslToHex(255 + rng() * 25, 70, 14);
    upperMid = hslToHex(285 + rng() * 20, 68, 32);
    lowerMid = hslToHex(pinkHue, 85, 54);
    horizon = hslToHex(cyanHue, 80, 64);
    sunCore = hslToHex(52, 100, 86);
    sunHalo = hslToHex(pinkHue, 95, 62);
    silhouette = hslToHex(265, 65, 8);
    silhouetteHighlight = hslToHex(pinkHue, 85, 35);
    waterTint = hslToHex(265, 60, 14);
  } else if (effectivePreset === 'arctic') {
    const iceHue = 195 + rng() * 25;
    zenith = hslToHex(225, 58, 13);
    upperMid = hslToHex(iceHue, 55, 34);
    lowerMid = hslToHex(340 + rng() * 25, 55, 65);
    horizon = hslToHex(32 + rng() * 18, 82, 76);
    sunCore = hslToHex(45, 90, 95);
    sunHalo = hslToHex(36, 85, 75);
    silhouette = hslToHex(215, 45, 11);
    silhouetteHighlight = hslToHex(iceHue, 50, 38);
    waterTint = hslToHex(215, 50, 18);
  } else if (effectivePreset === 'volcanic') {
    const crimsonHue = 355 + rng() * 18;
    zenith = hslToHex(260 + rng() * 20, 40, 9);
    upperMid = hslToHex(340, 62, 22);
    lowerMid = hslToHex(crimsonHue, 88, 42);
    horizon = hslToHex(24 + rng() * 14, 96, 54);
    sunCore = hslToHex(42, 100, 88);
    sunHalo = hslToHex(16, 100, 56);
    silhouette = hslToHex(0, 35, 5);
    silhouetteHighlight = hslToHex(14, 90, 26);
    waterTint = hslToHex(350, 55, 10);
  } else if (effectivePreset === 'pastel') {
    const peachHue = 18 + rng() * 24;
    const lavenderHue = 265 + rng() * 35;
    zenith = hslToHex(215, 45, 28);
    upperMid = hslToHex(lavenderHue, 48, 56);
    lowerMid = hslToHex(345, 65, 72);
    horizon = hslToHex(peachHue, 82, 78);
    sunCore = hslToHex(48, 100, 96);
    sunHalo = hslToHex(peachHue, 90, 78);
    silhouette = hslToHex(245, 32, 15);
    silhouetteHighlight = hslToHex(peachHue, 65, 45);
    waterTint = hslToHex(240, 35, 22);
  } else if (effectivePreset === 'cyberpunk') {
    const acidHue = 165 + rng() * 25;
    const magentaHue = 310 + rng() * 20;
    zenith = hslToHex(245, 75, 8);
    upperMid = hslToHex(275, 78, 22);
    lowerMid = hslToHex(magentaHue, 92, 46);
    horizon = hslToHex(acidHue, 95, 56);
    sunCore = hslToHex(60, 100, 90);
    sunHalo = hslToHex(magentaHue, 100, 58);
    silhouette = hslToHex(250, 70, 5);
    silhouetteHighlight = hslToHex(acidHue, 85, 32);
    waterTint = hslToHex(255, 65, 11);
  } else if (effectivePreset === 'monsoon') {
    const slateHue = 205 + rng() * 20;
    const amberHue = 34 + rng() * 14;
    zenith = hslToHex(slateHue, 32, 14);
    upperMid = hslToHex(slateHue + 10, 28, 28);
    lowerMid = hslToHex(slateHue - 15, 35, 44);
    horizon = hslToHex(amberHue, 85, 62);
    sunCore = hslToHex(46, 100, 92);
    sunHalo = hslToHex(amberHue, 90, 64);
    silhouette = hslToHex(slateHue, 35, 8);
    silhouetteHighlight = hslToHex(amberHue, 55, 28);
    waterTint = hslToHex(slateHue, 34, 15);
  } else if (effectivePreset === 'sahara') {
    const terracottaHue = 14 + rng() * 16;
    zenith = hslToHex(28 + rng() * 14, 52, 18);
    upperMid = hslToHex(24 + rng() * 12, 68, 36);
    lowerMid = hslToHex(terracottaHue, 82, 52);
    horizon = hslToHex(38 + rng() * 12, 95, 70);
    sunCore = hslToHex(50, 100, 94);
    sunHalo = hslToHex(34, 96, 68);
    silhouette = hslToHex(16, 55, 9);
    silhouetteHighlight = hslToHex(22, 78, 30);
    waterTint = hslToHex(22, 50, 16);
  } else if (effectivePreset === 'aurora') {
    const emeraldHue = 145 + rng() * 25;
    const violetHue = 275 + rng() * 25;
    zenith = hslToHex(225, 68, 10);
    upperMid = hslToHex(violetHue, 62, 26);
    lowerMid = hslToHex(emeraldHue, 74, 42);
    horizon = hslToHex(25 + rng() * 18, 86, 64);
    sunCore = hslToHex(48, 100, 93);
    sunHalo = hslToHex(emeraldHue, 85, 58);
    silhouette = hslToHex(220, 52, 7);
    silhouetteHighlight = hslToHex(emeraldHue, 65, 28);
    waterTint = hslToHex(215, 55, 13);
  }

  return {
    effectivePreset,
    palette: {
      zenith,
      upperMid,
      lowerMid,
      horizon,
      sunCore,
      sunHalo,
      silhouette,
      silhouetteHighlight,
      waterTint,
    },
  };
}

// --- Full-State Share Serialization (Base64URL) ---

interface SharePayload {
  v: 1;
  s: number; // base seed
  p: MoodPreset; // mood preset
  h: HorizonType; // landscape silhouette
  sx: number; // sun x
  sy: number; // sun y
  sr: number; // sun radius
  sb: 0 | 1; // hasBands
  cd: number; // cloudDensity
  sv: number; // starVisibility
  rn?: RainIntensity; // rainIntensity
  sn?: SnowIntensity; // snowIntensity
}

interface SavedSunsetItem {
  id: string;
  name: string;
  savedAt: number;
  config: SunsetConfig;
  preset: MoodPreset;
}

const STORAGE_KEY = 'solstice_saved_sunsets_v1';

function encodeSunsetShareToken(config: SunsetConfig, preset: MoodPreset): string {
  const payload: SharePayload = {
    v: 1,
    s: config.seed,
    p: preset,
    h: config.horizonType,
    sx: Math.round(config.sun.x * 1000) / 1000,
    sy: Math.round(config.sun.y * 1000) / 1000,
    sr: Math.round(config.sun.radius * 10000) / 10000,
    sb: config.sun.hasBands ? 1 : 0,
    cd: Math.round(config.atmosphere.cloudDensity * 100) / 100,
    sv: Math.round(config.atmosphere.starVisibility * 100) / 100,
    rn: config.atmosphere.rainIntensity,
    sn: config.atmosphere.snowIntensity,
  };
  const json = JSON.stringify(payload);
  return btoa(json).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeSunsetShareToken(token: string): { config: SunsetConfig; preset: MoodPreset } | null {
  try {
    const padded = token.replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(padded);
    const data = JSON.parse(json) as Partial<SharePayload>;
    if (data.v !== 1 || typeof data.s !== 'number') return null;

    const validHorizons: HorizonType[] = [
      'ocean',
      'mountains',
      'desert',
      'city',
      'forest',
      'islands',
      'windmills',
      'lighthouse',
      'meadow',
      'village',
    ];
    const validPresets: MoodPreset[] = [
      'random',
      'celestial',
      'golden',
      'vaporwave',
      'arctic',
      'volcanic',
      'pastel',
      'cyberpunk',
      'monsoon',
      'sahara',
      'aurora',
    ];

    const preset: MoodPreset = validPresets.includes(data.p as MoodPreset)
      ? (data.p as MoodPreset)
      : 'random';
    const horizon: HorizonType | undefined = validHorizons.includes(data.h as HorizonType)
      ? (data.h as HorizonType)
      : undefined;

    const base = generateSunsetConfig(data.s, preset, horizon);

    return {
      preset,
      config: {
        ...base,
        horizonType: horizon ?? base.horizonType,
        sun: {
          ...base.sun,
          x: typeof data.sx === 'number' ? Math.max(0.05, Math.min(0.95, data.sx)) : base.sun.x,
          y: typeof data.sy === 'number' ? Math.max(0.1, Math.min(0.9, data.sy)) : base.sun.y,
          radius:
            typeof data.sr === 'number' ? Math.max(0.02, Math.min(0.2, data.sr)) : base.sun.radius,
          hasBands: data.sb === 1 ? true : data.sb === 0 ? false : base.sun.hasBands,
        },
        atmosphere: {
          ...base.atmosphere,
          cloudDensity:
            typeof data.cd === 'number'
              ? Math.max(0, Math.min(1, data.cd))
              : base.atmosphere.cloudDensity,
          starVisibility:
            typeof data.sv === 'number'
              ? Math.max(0, Math.min(1, data.sv))
              : base.atmosphere.starVisibility,
          rainIntensity:
            data.rn === 'drizzle' || data.rn === 'rain' || data.rn === 'none'
              ? data.rn
              : base.atmosphere.rainIntensity,
          snowIntensity:
            data.sn === 'flurries' || data.sn === 'snow' || data.sn === 'none'
              ? data.sn
              : base.atmosphere.snowIntensity,
        },
      },
    };
  } catch {
    return null;
  }
}

// --- Procedural Sunset Generator ---

function generateSunsetConfig(
  seedInput?: number,
  preset: MoodPreset = 'random',
  forcedHorizon?: HorizonType
): SunsetConfig {
  const seed = seedInput ?? Math.floor(Math.random() * 1_000_000_000);
  const rng = createRng(seed);

  const { palette, effectivePreset } = generateMoodPalette(rng, preset);

  const horizonTypes: HorizonType[] = [
    'ocean',
    'mountains',
    'desert',
    'city',
    'forest',
    'islands',
    'windmills',
    'lighthouse',
    'meadow',
    'village',
  ];
  const horizonType =
    forcedHorizon ?? horizonTypes[Math.floor(rng() * horizonTypes.length)];

  const horizonRatio = 0.65 + rng() * 0.12;
  const sunY = horizonRatio - 0.26 + rng() * 0.30;
  const sunX = 0.22 + rng() * 0.56;
  const sunRadius = 0.048 + rng() * 0.068;

  const sunDepth = Math.max(0, Math.min(1, (sunY - (horizonRatio - 0.22)) / 0.28));
  const starVisibility = Math.min(1, Math.max(0.08, sunDepth * 0.85 + rng() * 0.25));

  const cloudCount = 3 + Math.floor(rng() * 4);
  const clouds: CloudLayer[] = Array.from({ length: cloudCount }, (_, idx) => ({
    yRatio: 0.14 + (idx / cloudCount) * (horizonRatio - 0.2) + rng() * 0.05,
    speed: (0.004 + rng() * 0.012) * (rng() > 0.5 ? 1 : -1),
    amplitude: 8 + rng() * 22,
    frequency: 0.002 + rng() * 0.004,
    phase: rng() * Math.PI * 2,
    opacity: 0.14 + rng() * 0.28,
    thickness: 12 + rng() * 28,
    seed: Math.floor(rng() * 10000),
  }));

  const starCount = 95;
  const stars: Star[] = Array.from({ length: starCount }, () => ({
    x: rng(),
    y: rng() * 0.55,
    size: 0.6 + rng() * 1.6,
    twinkleSpeed: 1.2 + rng() * 3.0,
    phase: rng() * Math.PI * 2,
  }));

  const birdCount = rng() > 0.35 ? 3 + Math.floor(rng() * 6) : 0;
  const flockCenterX = 0.15 + rng() * 0.7;
  const flockCenterY = 0.25 + rng() * (horizonRatio - 0.35);
  const direction = rng() > 0.5 ? 1 : -1;
  const birds: Bird[] = Array.from({ length: birdCount }, (_, i) => ({
    x: flockCenterX + (i - birdCount / 2) * 0.022 + (rng() - 0.5) * 0.015,
    y: flockCenterY + Math.abs(i - birdCount / 2) * 0.012 + (rng() - 0.5) * 0.01,
    speed: (0.012 + rng() * 0.006) * direction,
    wingPhase: rng() * Math.PI * 2,
    scale: 0.7 + rng() * 0.5,
  }));

  const weatherRoll = rng();
  let rainIntensity: RainIntensity = 'none';
  let snowIntensity: SnowIntensity = 'none';

  // 2% heavy weather (1% rain, 1% snow) + 5% light weather (2.5% drizzle, 2.5% flurries)
  if (weatherRoll < 0.015) {
    rainIntensity = 'rain';
  } else if (weatherRoll < 0.03) {
    snowIntensity = 'snow';
  } else if (weatherRoll < 0.06) {
    rainIntensity = 'drizzle';
  } else if (weatherRoll < 0.09) {
    snowIntensity = 'flurries';
  }



  const rainDrops: RainDrop[] = Array.from({ length: 190 }, () => {
    const depth = rng();
    return {
      x: rng(),
      y: rng(),
      speed: 0.9 + depth * 0.9,
      length: 12 + depth * 22,
      opacity: 0.16 + depth * 0.34,
      depth,
    };
  });

  const snowflakes: SnowflakeParticle[] = Array.from({ length: 160 }, () => {
    const depth = rng();
    return {
      x: rng(),
      y: rng(),
      size: 1.1 + depth * 2.5,
      speed: 0.055 + depth * 0.085,
      driftPhase: rng() * Math.PI * 2,
      driftAmp: 0.012 + rng() * 0.024,
      opacity: 0.32 + depth * 0.52,
      depth,
    };
  });

  return {
    id: `${seed}-${Date.now()}`,
    name: generateSunsetName(rng),
    seed,
    palette,
    sun: {
      x: sunX,
      y: sunY,
      radius: sunRadius,
      glowIntensity: 0.45 + rng() * 0.5,
      hasBands: effectivePreset === 'vaporwave' ? rng() > 0.25 : rng() > 0.82,
    },
    atmosphere: {
      horizonRatio,
      cloudDensity: 0.35 + rng() * 0.65,
      starVisibility,
      haze: 0.25 + rng() * 0.55,
      grain: 0.06,
      rainIntensity,
      snowIntensity,
    },
    horizonType,
    terrainSeed: Math.floor(rng() * 100000),
    clouds,
    stars,
    birds,
    rainDrops,
    snowflakes,
  };
}

// --- Snow Accumulation Helper ---
// Renders a softly illuminated, contoured snow cap onto solid land/roof surfaces up to snowLevel (0 to 1).
function drawSnowCapOnCurve(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[],
  maxThickness: number,
  snowLevel: number,
  palette: SunsetConfig['palette'],
  alpha = 0.88
) {
  if (snowLevel <= 0.01 || pts.length < 2 || maxThickness <= 0) return;

  const thickness = maxThickness * snowLevel;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y - thickness * 0.55);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y - thickness * 0.55);
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    ctx.lineTo(pts[i].x, pts[i].y + thickness * 0.45);
  }
  ctx.closePath();

  const minY = Math.min(...pts.map((p) => p.y)) - thickness;
  const maxY = Math.max(...pts.map((p) => p.y)) + thickness;
  const snowGrad = ctx.createLinearGradient(0, minY, 0, Math.max(minY + 4, maxY));
  snowGrad.addColorStop(0, `rgba(255, 252, 250, ${alpha})`);
  snowGrad.addColorStop(0.55, hexToRgba(palette.sunCore, alpha * 0.82));
  snowGrad.addColorStop(1, hexToRgba(palette.lowerMid, alpha * 0.55));

  ctx.fillStyle = snowGrad;
  ctx.fill();
  ctx.restore();
}

// --- Canvas Rendering Engine ---

function renderSunsetToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: SunsetConfig,
  timeSeconds: number,
  shootingStars: ShootingStar[] = [],
  snowAccumulation = 0
) {
  const { palette, sun, atmosphere, horizonType } = config;
  const horizonY = height * atmosphere.horizonRatio;
  const sunX = width * sun.x;
  const sunY = height * sun.y;
  const sunR = Math.min(width, height) * sun.radius;

  ctx.clearRect(0, 0, width, height);

  // 1. Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, palette.zenith);
  skyGrad.addColorStop(0.38, palette.upperMid);
  skyGrad.addColorStop(0.75, palette.lowerMid);
  skyGrad.addColorStop(1, palette.horizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, horizonY + 2);

  // 2. Twinkling Stars in Upper Sky
  if (atmosphere.starVisibility > 0.05) {
    config.stars.forEach((star) => {
      const sx = star.x * width;
      const sy = star.y * horizonY;
      const heightFade = Math.max(0, 1 - star.y / 0.65);
      const twinkle = 0.55 + 0.45 * Math.sin(timeSeconds * star.twinkleSpeed + star.phase);
      const alpha = atmosphere.starVisibility * heightFade * twinkle * 0.85;

      if (alpha > 0.02) {
        ctx.fillStyle = `rgba(255, 252, 245, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  // 2b. Rare Shooting Stars & Meteor Showers
  if (shootingStars.length > 0) {
    shootingStars.forEach((shootingStar) => {
      const progress = (timeSeconds - shootingStar.startTime) / shootingStar.duration;
      if (progress >= 0 && progress <= 1) {
        // Smooth ease-out curve so it glides naturally and gently decelerates
        const eased = 1 - Math.pow(1 - progress, 1.5);
        const headX =
          (shootingStar.startX + (shootingStar.endX - shootingStar.startX) * eased) * width;
        const headY =
          (shootingStar.startY + (shootingStar.endY - shootingStar.startY) * eased) * horizonY;

        const tailLengthRatio = 0.28 * Math.sin(progress * Math.PI);
        const tailProgress = Math.max(0, eased - tailLengthRatio);
        const tailX =
          (shootingStar.startX + (shootingStar.endX - shootingStar.startX) * tailProgress) * width;
        const tailY =
          (shootingStar.startY + (shootingStar.endY - shootingStar.startY) * tailProgress) * horizonY;

        const fade = Math.sin(progress * Math.PI);

        ctx.save();
        const streakGrad = ctx.createLinearGradient(headX, headY, tailX, tailY);
        streakGrad.addColorStop(0, `rgba(255, 254, 245, ${0.95 * fade})`);
        streakGrad.addColorStop(0.25, hexToRgba(palette.sunCore, 0.65 * fade));
        streakGrad.addColorStop(0.65, hexToRgba(palette.sunHalo, 0.25 * fade));
        streakGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.strokeStyle = streakGrad;
        ctx.lineWidth = shootingStar.size * 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(headX, headY);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        // Luminous meteor head glow
        const headGlow = ctx.createRadialGradient(
          headX,
          headY,
          0,
          headX,
          headY,
          shootingStar.size * 5
        );
        headGlow.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fade})`);
        headGlow.addColorStop(0.4, hexToRgba(palette.sunCore, 0.5 * fade));
        headGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = headGlow;
        ctx.beginPath();
        ctx.arc(headX, headY, shootingStar.size * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });
  }

  // 3. Sun Atmospheric Glow (Large & Medium Halos)
  const outerGlowRadius = Math.max(width, height) * (0.45 + sun.glowIntensity * 0.35);
  const outerGlow = ctx.createRadialGradient(
    sunX,
    sunY,
    sunR * 0.5,
    sunX,
    sunY,
    outerGlowRadius
  );
  outerGlow.addColorStop(0, hexToRgba(palette.sunHalo, 0.48 * sun.glowIntensity));
  outerGlow.addColorStop(0.35, hexToRgba(palette.horizon, 0.24 * sun.glowIntensity));
  outerGlow.addColorStop(0.7, hexToRgba(palette.lowerMid, 0.08 * sun.glowIntensity));
  outerGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = outerGlow;
  ctx.fillRect(0, 0, width, horizonY + 2);

  // Inner Corona
  const innerGlow = ctx.createRadialGradient(sunX, sunY, sunR * 0.8, sunX, sunY, sunR * 2.6);
  innerGlow.addColorStop(0, hexToRgba(palette.sunCore, 0.65));
  innerGlow.addColorStop(0.5, hexToRgba(palette.sunHalo, 0.25));
  innerGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = innerGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 2.6, 0, Math.PI * 2);
  ctx.fill();

  // 4. Sun Disc (Clipped above horizon so setting sun disappears cleanly)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, horizonY);
  ctx.clip();

  if (sun.hasBands) {
    const bandCount = 6;
    const bands: { y: number; h: number }[] = [];
    for (let i = 0; i < bandCount; i++) {
      const progress = (i + 1) / (bandCount + 1);
      const bandY = sunY - sunR * 0.08 + progress * sunR * 1.08;
      const bandH = sunR * 0.032 * (0.7 + progress * 2.3);
      bands.push({ y: bandY, h: bandH });
    }

    ctx.beginPath();
    let currentY = sunY - sunR - 2;
    for (const band of bands) {
      if (band.y > currentY) {
        ctx.rect(sunX - sunR - 2, currentY, sunR * 2 + 4, band.y - currentY);
      }
      currentY = Math.max(currentY, band.y + band.h);
    }
    if (sunY + sunR + 2 > currentY) {
      ctx.rect(sunX - sunR - 2, currentY, sunR * 2 + 4, sunY + sunR + 2 - currentY);
    }
    ctx.clip();
  }

  const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
  sunGrad.addColorStop(0, palette.sunCore);
  sunGrad.addColorStop(0.65, palette.sunHalo);
  sunGrad.addColorStop(1, palette.horizon);

  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. Drifting Layered Clouds
  if (atmosphere.cloudDensity > 0.02) {
    config.clouds.forEach((cloud, idx) => {
      const baseY = horizonY * cloud.yRatio;
      const drift = timeSeconds * cloud.speed * width;
      const cloudAlpha = cloud.opacity * atmosphere.cloudDensity;

      ctx.save();
      const cloudGrad = ctx.createLinearGradient(0, baseY - cloud.thickness, 0, baseY + cloud.thickness);
      cloudGrad.addColorStop(0, hexToRgba(palette.upperMid, cloudAlpha * 0.7));
      cloudGrad.addColorStop(0.6, hexToRgba(palette.lowerMid, cloudAlpha));
      cloudGrad.addColorStop(1, hexToRgba(palette.sunHalo, cloudAlpha * 1.15));

      ctx.fillStyle = cloudGrad;
      ctx.beginPath();
      ctx.moveTo(0, baseY + cloud.thickness);

      const step = Math.max(12, Math.floor(width / 60));
      for (let x = 0; x <= width + step; x += step) {
        const wave1 = Math.sin((x + drift) * cloud.frequency + cloud.phase) * cloud.amplitude;
        const wave2 =
          Math.cos((x + drift * 1.4) * cloud.frequency * 2.3 + idx) * (cloud.amplitude * 0.45);
        const topY = baseY - cloud.thickness * 0.5 + wave1 + wave2;
        ctx.lineTo(x, topY);
      }

      for (let x = width + step; x >= 0; x -= step) {
        const waveBottom =
          Math.sin((x + drift * 0.8) * cloud.frequency * 1.5 + cloud.phase) * (cloud.amplitude * 0.25);
        ctx.lineTo(x, baseY + cloud.thickness * 0.4 + waveBottom);
      }

      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  // 6. Horizon Atmospheric Haze
  if (atmosphere.haze > 0.02) {
    const hazeHeight = height * 0.18 * atmosphere.haze;
    const hazeGrad = ctx.createLinearGradient(0, horizonY - hazeHeight, 0, horizonY + 4);
    hazeGrad.addColorStop(0, 'rgba(0,0,0,0)');
    hazeGrad.addColorStop(0.7, hexToRgba(palette.horizon, 0.35 * atmosphere.haze));
    hazeGrad.addColorStop(1, hexToRgba(palette.sunHalo, 0.55 * atmosphere.haze));
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, horizonY - hazeHeight, width, hazeHeight + 4);
  }

  // 7. Distant Birds
  config.birds.forEach((bird) => {
    const bx = (((bird.x + timeSeconds * bird.speed) % 1.2) + 1.2) % 1.2 - 0.1;
    const px = bx * width;
    const py = bird.y * height + Math.sin(timeSeconds * 2 + bird.wingPhase) * 3;
    const wingFlap = Math.sin(timeSeconds * 7.5 + bird.wingPhase) * 4.5 * bird.scale;
    const span = 8 * bird.scale;

    ctx.strokeStyle = hexToRgba(palette.silhouette, 0.75);
    ctx.lineWidth = 1.4 * bird.scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px - span, py - wingFlap);
    ctx.quadraticCurveTo(px - span * 0.4, py - span * 0.45, px, py);
    ctx.quadraticCurveTo(px + span * 0.4, py - span * 0.45, px + span, py - wingFlap);
    ctx.stroke();
  });

  // 8. Foreground / Landscape & Water Reflections (with landscape-aware snow accumulation)
  const terrainRng = createRng(config.terrainSeed);

  if (horizonType === 'ocean') {
    // Open ocean water & wet tidal surf do not retain snow accumulation
    drawOceanHorizon(ctx, width, height, horizonY, sunX, sunY, sunR, palette, timeSeconds);
  } else if (horizonType === 'mountains') {
    drawMountainHorizon(
      ctx,
      width,
      height,
      horizonY,
      sunX,
      palette,
      terrainRng,
      timeSeconds,
      snowAccumulation
    );
  } else if (horizonType === 'desert') {
    drawDesertHorizon(
      ctx,
      width,
      height,
      horizonY,
      sunX,
      palette,
      terrainRng,
      timeSeconds,
      snowAccumulation
    );
  } else if (horizonType === 'city') {
    drawCityHorizon(
      ctx,
      width,
      height,
      horizonY,
      sunX,
      sunY,
      sunR,
      palette,
      terrainRng,
      timeSeconds,
      snowAccumulation
    );
  } else if (horizonType === 'forest') {
    drawForestHorizon(
      ctx,
      width,
      height,
      horizonY,
      sunX,
      palette,
      terrainRng,
      timeSeconds,
      snowAccumulation
    );
  } else if (horizonType === 'islands') {
    drawIslandsHorizon(
      ctx,
      width,
      height,
      horizonY,
      sunX,
      sunY,
      sunR,
      palette,
      terrainRng,
      timeSeconds,
      snowAccumulation
    );
  } else if (horizonType === 'windmills') {
    drawWindmillsHorizon(
      ctx,
      width,
      height,
      horizonY,
      sunX,
      sunY,
      sunR,
      palette,
      terrainRng,
      timeSeconds,
      snowAccumulation
    );
  } else if (horizonType === 'lighthouse') {
    drawLighthouseHorizon(
      ctx,
      width,
      height,
      horizonY,
      sunX,
      sunY,
      sunR,
      palette,
      terrainRng,
      timeSeconds,
      snowAccumulation
    );
  } else if (horizonType === 'meadow') {
    drawMeadowHorizon(
      ctx,
      width,
      height,
      horizonY,
      sunX,
      palette,
      terrainRng,
      timeSeconds,
      snowAccumulation
    );
  } else if (horizonType === 'village') {
    drawVillageHorizon(
      ctx,
      width,
      height,
      horizonY,
      sunX,
      palette,
      terrainRng,
      timeSeconds,
      snowAccumulation
    );
  }

  // 9. Atmospheric Precipitation (Drizzle & Rain)
  if (atmosphere.rainIntensity && atmosphere.rainIntensity !== 'none') {
    drawSunsetRain(
      ctx,
      width,
      height,
      horizonY,
      sunX,
      horizonType,
      palette,
      config.rainDrops,
      atmosphere.rainIntensity,
      timeSeconds
    );
  }

  // 10. Atmospheric Snowfall (Flurries & Snow)
  if (atmosphere.snowIntensity && atmosphere.snowIntensity !== 'none') {
    drawSunsetSnow(
      ctx,
      width,
      height,
      horizonY,
      sunX,
      palette,
      config.snowflakes,
      atmosphere.snowIntensity,
      timeSeconds
    );
  }
}

function drawSunsetRain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  horizonType: HorizonType,
  palette: SunsetConfig['palette'],
  rainDrops: RainDrop[],
  intensity: Exclude<RainIntensity, 'none'>,
  time: number
) {
  const isDrizzle = intensity === 'drizzle';
  const count = isDrizzle ? Math.floor(rainDrops.length * 0.45) : rainDrops.length;
  const speedMult = isDrizzle ? 0.62 : 1.0;
  const lengthMult = isDrizzle ? 0.55 : 1.0;
  const alphaMult = isDrizzle ? 0.58 : 1.0;
  const windSlant = isDrizzle ? -0.1 : -0.17;

  ctx.save();
  // Soft horizon rain curtain haze
  const mistGrad = ctx.createLinearGradient(0, horizonY - 50, 0, horizonY + 30);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(0.5, hexToRgba(palette.horizon, isDrizzle ? 0.08 : 0.16));
  mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, horizonY - 50, width, 80);

  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const drop = rainDrops[i];
    const fallY = (((drop.y + time * drop.speed * speedMult) % 1.12) + 1.12) % 1.12 - 0.06;
    const driftX = (((drop.x + fallY * windSlant) % 1) + 1) % 1;

    const px = driftX * width;
    const py = fallY * height;
    const len = drop.length * lengthMult;
    const dx = len * windSlant;

    const sunProx = Math.max(0, 1 - Math.abs(px - sunX) / (width * 0.42));
    const alpha = drop.opacity * alphaMult * (0.65 + sunProx * 0.65);

    ctx.strokeStyle =
      sunProx > 0.35
        ? hexToRgba(palette.sunCore, alpha)
        : hexToRgba(palette.horizon, alpha * 0.85);
    ctx.lineWidth = (0.7 + drop.depth * 0.8) * (isDrizzle ? 0.8 : 1);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + dx, py + len);
    ctx.stroke();
  }

  // Landscape-aware surface splash ripples:
  // - desert & forest: no ripples
  // - mountains: only on the foreground alpine lake (never on mountain slopes)
  // - city & windmills: only in the harbor/canal water
  // - lighthouse & islands: only in the ocean/beach water (excluding headland cliff / island promontory)
  // - meadow & village: only in the dark foreground zone close to viewer
  const hasRipples = horizonType !== 'desert' && horizonType !== 'forest';
  if (hasRipples) {
    let rippleMinY = horizonY + 14;
    let rippleMaxY = height - 8;

    if (horizonType === 'mountains') {
      // Foreground alpine lake starts at 68% down from horizonY
      rippleMinY = horizonY + (height - horizonY) * 0.68 + 4;
      rippleMaxY = height - 6;
    } else if (horizonType === 'city' || horizonType === 'windmills') {
      // Harbor / canal water starts at 34% down from horizonY
      rippleMinY = horizonY + (height - horizonY) * 0.34 + 6;
      rippleMaxY = height - 6;
    } else if (horizonType === 'meadow') {
      // Dark foreground meadow hill starts around offsetY +52 + amp
      rippleMinY = horizonY + Math.max(76, (height - horizonY) * 0.44);
      rippleMaxY = height - 6;
    } else if (horizonType === 'village') {
      // Dark close hillside below the village buildings
      rippleMinY = horizonY + (height - horizonY) * 0.46;
      rippleMaxY = height - 6;
    }

    if (rippleMaxY > rippleMinY + 6) {
      const rippleCount = isDrizzle ? 10 : 22;
      for (let r = 0; r < rippleCount; r++) {
        const cycle = (time * (isDrizzle ? 0.75 : 1.15) + r * 0.37) % 1;
        const rx = (((r * 0.173 + Math.floor(time * 0.5 + r) * 0.29) % 1) + 1) % 1 * width;
        const ry = rippleMinY + ((r * 0.271) % 1) * (rippleMaxY - rippleMinY);

        // Exclude headland cliff in 'lighthouse' so ripples only appear in the water
        if (horizonType === 'lighthouse') {
          const onLeft = sunX > width * 0.45;
          const cliffW = width * 0.34;
          if ((onLeft && rx < cliffW + 10) || (!onLeft && rx > width - cliffW - 10)) {
            continue;
          }
        }

        // Exclude foreground island promontory in 'islands' so ripples stay in water
        if (horizonType === 'islands') {
          const onLeft = sunX > width * 0.5;
          const landW = width * 0.25;
          const landH = height * 0.11;
          if (ry > height - landH - 6) {
            if ((onLeft && rx < landW + 10) || (!onLeft && rx > width - landW - 10)) {
              continue;
            }
          }
        }

        const radius = cycle * (isDrizzle ? 8 : 13);
        const rippleAlpha = (1 - cycle) * (isDrizzle ? 0.18 : 0.3);

        ctx.strokeStyle = hexToRgba(palette.sunHalo, rippleAlpha);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(rx, ry, radius, radius * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawSunsetSnow(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  palette: SunsetConfig['palette'],
  snowflakes: SnowflakeParticle[],
  intensity: Exclude<SnowIntensity, 'none'>,
  time: number
) {
  const isFlurries = intensity === 'flurries';
  const count = isFlurries ? Math.floor(snowflakes.length * 0.42) : snowflakes.length;
  const speedMult = isFlurries ? 0.72 : 1.0;
  const alphaMult = isFlurries ? 0.72 : 1.0;

  ctx.save();
  for (let i = 0; i < count; i++) {
    const flake = snowflakes[i];
    const fallY = (((flake.y + time * flake.speed * speedMult) % 1.08) + 1.08) % 1.08 - 0.04;
    const sway = Math.sin(time * (0.9 + flake.depth * 0.7) + flake.driftPhase) * flake.driftAmp;
    const px = ((((flake.x + sway) % 1) + 1) % 1) * width;
    const py = fallY * height;

    // Fade slightly below horizon for depth
    const horizonFade = py > horizonY ? 0.78 : 1.0;
    const sunProx = Math.max(0, 1 - Math.abs(px - sunX) / (width * 0.45));
    const alpha = flake.opacity * alphaMult * horizonFade * (0.7 + sunProx * 0.45);

    ctx.fillStyle =
      sunProx > 0.3
        ? hexToRgba(palette.sunCore, alpha)
        : `rgba(255, 250, 246, ${alpha * 0.9})`;

    ctx.beginPath();
    ctx.arc(px, py, flake.size * (isFlurries ? 0.85 : 1), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// --- Landscape Renderers ---

function drawOceanHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  sunY: number,
  sunR: number,
  palette: SunsetConfig['palette'],
  time: number
) {
  const totalH = height - horizonY;
  const shorelineY = horizonY + totalH * 0.56;
  const seaH = shorelineY - horizonY;
  const beachH = height - shorelineY;

  const sunBelowHorizon = Math.max(0, (sunY - horizonY) / sunR);
  const reflectionStrength = Math.max(0.18, 1 - sunBelowHorizon * 0.75);

  const seaGrad = ctx.createLinearGradient(0, horizonY, 0, shorelineY);
  seaGrad.addColorStop(0, palette.lowerMid);
  seaGrad.addColorStop(0.35, palette.waterTint);
  seaGrad.addColorStop(1, palette.silhouetteHighlight);
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, horizonY, width, seaH + 2);

  const rippleRows = 30;
  for (let i = 0; i < rippleRows; i++) {
    const t = i / rippleRows;
    const y = horizonY + Math.pow(t, 1.3) * seaH;
    const rowSpread = sunR * (0.5 + t * 1.9);
    const waveOffset =
      Math.sin(t * 24 - time * 2.4) * (4 + t * 12) +
      Math.cos(t * 14 + time * 1.6) * (2 + t * 6);
    const shimmerW = rowSpread * (0.65 + 0.35 * Math.sin(t * 36 + time * 3.8));
    const alpha = (1 - t * 0.55) * 0.65 * reflectionStrength;

    const grad = ctx.createLinearGradient(
      sunX + waveOffset - shimmerW,
      y,
      sunX + waveOffset + shimmerW,
      y
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.3, hexToRgba(palette.sunHalo, alpha * 0.7));
    grad.addColorStop(0.5, hexToRgba(palette.sunCore, alpha));
    grad.addColorStop(0.7, hexToRgba(palette.sunHalo, alpha * 0.7));
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = grad;
    ctx.fillRect(sunX + waveOffset - shimmerW, y, shimmerW * 2, Math.max(1.5, seaH / rippleRows));
  }

  const beachGrad = ctx.createLinearGradient(0, shorelineY, 0, height);
  beachGrad.addColorStop(0, palette.silhouetteHighlight);
  beachGrad.addColorStop(0.32, palette.waterTint);
  beachGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = beachGrad;
  ctx.fillRect(0, shorelineY, width, beachH);

  const wetGlow = ctx.createRadialGradient(
    sunX,
    shorelineY + beachH * 0.25,
    sunR * 0.2,
    sunX,
    shorelineY + beachH * 0.45,
    sunR * 3.4
  );
  wetGlow.addColorStop(0, hexToRgba(palette.sunCore, 0.34 * reflectionStrength));
  wetGlow.addColorStop(0.45, hexToRgba(palette.sunHalo, 0.2 * reflectionStrength));
  wetGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wetGlow;
  ctx.fillRect(0, shorelineY, width, beachH);

  const waveLayers = 3;
  for (let w = 0; w < waveLayers; w++) {
    const cycle = (time * 0.22 + w / waveLayers) % 1;
    const waveBaseY = shorelineY - seaH * 0.14 + Math.pow(cycle, 1.15) * (beachH * 0.48 + seaH * 0.14);
    const foamAlpha = Math.sin(cycle * Math.PI) * 0.65;

    if (foamAlpha > 0.02) {
      ctx.fillStyle = hexToRgba(palette.silhouette, foamAlpha * 0.45);
      ctx.beginPath();
      ctx.moveTo(0, waveBaseY + 6);
      for (let x = 0; x <= width + 20; x += 20) {
        const curve =
          Math.sin(x * 0.0045 + w * 2.1) * 9 +
          Math.cos(x * 0.011 - time * 0.8 + w) * 3.5;
        ctx.lineTo(x, waveBaseY + curve);
      }
      ctx.lineTo(width, waveBaseY + 8);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = hexToRgba(palette.sunCore, foamAlpha * 0.85);
      ctx.lineWidth = 1.6 + cycle * 1.2;
      ctx.beginPath();
      for (let x = 0; x <= width + 20; x += 20) {
        const curve =
          Math.sin(x * 0.0045 + w * 2.1) * 9 +
          Math.cos(x * 0.011 - time * 0.8 + w) * 3.5;
        if (x === 0) ctx.moveTo(x, waveBaseY + curve);
        else ctx.lineTo(x, waveBaseY + curve);
      }
      ctx.stroke();

      ctx.strokeStyle = hexToRgba(palette.horizon, foamAlpha * 0.42);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= width + 20; x += 20) {
        const curve =
          Math.sin(x * 0.0045 + w * 2.1 + 0.4) * 8 +
          Math.cos(x * 0.011 - time * 0.8 + w) * 3;
        if (x === 0) ctx.moveTo(x, waveBaseY - 4 + curve);
        else ctx.lineTo(x, waveBaseY - 4 + curve);
      }
      ctx.stroke();
    }
  }

  const poolX = sunX + (sunX > width * 0.5 ? -width * 0.16 : width * 0.16);
  const poolY = shorelineY + beachH * 0.62;
  const poolGrad = ctx.createRadialGradient(poolX, poolY, 4, poolX, poolY, width * 0.14);
  poolGrad.addColorStop(0, hexToRgba(palette.sunHalo, 0.34 * reflectionStrength));
  poolGrad.addColorStop(0.6, hexToRgba(palette.lowerMid, 0.22));
  poolGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = poolGrad;
  ctx.beginPath();
  ctx.ellipse(poolX, poolY, width * 0.14, beachH * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let s = 0; s < 18; s++) {
    const t = ((s * 0.19 + time * 0.035) % 1);
    const sy = horizonY + Math.pow(t, 1.3) * seaH;
    const spread = sunR * (0.35 + t * 1.5);
    const sx = sunX + Math.sin(s * 3.7 + time * 1.4) * spread;
    const twinkle = Math.max(0, Math.sin(time * 4.2 + s * 2.1));

    if (twinkle > 0.25) {
      ctx.fillStyle = hexToRgba(
        palette.sunCore,
        twinkle * (1 - t * 0.5) * 0.7 * reflectionStrength
      );
      ctx.fillRect(sx - 2, sy, 4 + t * 3, 1.2);
    }
  }
}

function drawMountainHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  palette: SunsetConfig['palette'],
  rng: () => number,
  time: number,
  snowAccumulation: number
) {
  const drawAlpineRange = (
    baseY: number,
    maxPeakH: number,
    freq: number,
    bodyColor: string,
    snowAlpha: number,
    snowCapDepth: number
  ) => {
    const p1 = rng() * 50;
    const p2 = rng() * 50;
    const pts: { x: number; y: number }[] = [];

    for (let x = 0; x <= width + 16; x += 12) {
      const t1 = 1 - Math.abs(((x * freq + p1) % 2) - 1);
      const t2 = 1 - Math.abs(((x * freq * 2.15 + p2) % 2) - 1);
      const ridge = Math.pow(t1 * 0.72 + t2 * 0.28, 1.35) * maxPeakH;
      pts.push({ x, y: baseY - ridge });
    }

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(0, height);
    pts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Heavy snowpack drapes over upper alpine ridges & slopes, tapering in deep valleys
    if (snowAccumulation > 0.01 && snowCapDepth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, height);
      pts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.clip();

      const drapeDepth = snowCapDepth * snowAccumulation;
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const elevationRatio = Math.max(0.25, (baseY - pt.y) / Math.max(1, maxPeakH));
        const localDepth = drapeDepth * (0.45 + elevationRatio * 0.85);
        if (idx === 0) ctx.moveTo(pt.x, pt.y - 2);
        else ctx.lineTo(pt.x, pt.y - 2);
        // Store lower edge on the fly
        (pt as { x: number; y: number; snowBottom?: number }).snowBottom = pt.y + localDepth;
      });
      for (let i = pts.length - 1; i >= 0; i--) {
        const pt = pts[i] as { x: number; y: number; snowBottom?: number };
        ctx.lineTo(pt.x, pt.snowBottom ?? pt.y + drapeDepth);
      }
      ctx.closePath();

      const snowGrad = ctx.createLinearGradient(0, baseY - maxPeakH, 0, baseY + 12);
      snowGrad.addColorStop(0, `rgba(255, 253, 250, ${0.92 * Math.min(1, snowAccumulation * 1.4)})`);
      snowGrad.addColorStop(0.55, hexToRgba(palette.sunCore, 0.78 * Math.min(1, snowAccumulation * 1.3)));
      snowGrad.addColorStop(1, hexToRgba(palette.lowerMid, 0.45 * snowAccumulation));
      ctx.fillStyle = snowGrad;
      ctx.fill();
      ctx.restore();
    }

    if (snowAlpha > 0) {
      ctx.strokeStyle = hexToRgba(palette.sunCore, snowAlpha);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
    }
  };

  drawAlpineRange(
    horizonY + 6,
    height * 0.24,
    0.0042,
    hexToRgba(palette.lowerMid, 0.62),
    0.35,
    18
  );

  const drift1 = (time * 14) % (width + 400);
  const mist1Y = horizonY + 4;
  const mistGrad1 = ctx.createLinearGradient(0, mist1Y - 18, 0, mist1Y + 26);
  mistGrad1.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad1.addColorStop(0.5, hexToRgba(palette.horizon, 0.28));
  mistGrad1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad1;
  ctx.beginPath();
  ctx.moveTo(0, mist1Y + 26);
  for (let x = 0; x <= width + 20; x += 20) {
    const wy = mist1Y + Math.sin((x + drift1) * 0.006) * 8;
    ctx.lineTo(x, wy - 10);
  }
  ctx.lineTo(width, mist1Y + 26);
  ctx.closePath();
  ctx.fill();

  drawAlpineRange(
    horizonY + 28,
    height * 0.21,
    0.0055,
    palette.silhouetteHighlight,
    0.22,
    24
  );

  const mist2Y = horizonY + 34;
  const mistGrad2 = ctx.createLinearGradient(0, mist2Y - 12, 0, mist2Y + 24);
  mistGrad2.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad2.addColorStop(0.5, hexToRgba(palette.sunHalo, 0.2));
  mistGrad2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad2;
  ctx.fillRect(0, mist2Y - 12, width, 36);

  drawAlpineRange(horizonY + 54, height * 0.14, 0.0072, palette.silhouette, 0, 22);

  // Foreground alpine lake stays open dark water (no snow accumulation on lake surface)
  const lakeY = horizonY + (height - horizonY) * 0.68;
  if (lakeY < height - 14) {
    const lakeGrad = ctx.createLinearGradient(0, lakeY, 0, height);
    lakeGrad.addColorStop(0, palette.waterTint);
    lakeGrad.addColorStop(1, palette.silhouette);
    ctx.fillStyle = lakeGrad;
    ctx.fillRect(0, lakeY, width, height - lakeY);

    for (let i = 0; i < 8; i++) {
      const gy = lakeY + (i / 8) * (height - lakeY);
      const gw = 28 + i * 10;
      const gx = sunX + Math.sin(time * 1.8 + i) * 12 - gw / 2;
      ctx.fillStyle = hexToRgba(palette.sunHalo, 0.24);
      ctx.fillRect(gx, gy, gw, 1.5);
    }
  }
}

function drawDesertHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  palette: SunsetConfig['palette'],
  _rng: () => number,
  time: number,
  snowAccumulation: number
) {
  const sandH = height - horizonY;

  const baseGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  baseGrad.addColorStop(0, palette.lowerMid);
  baseGrad.addColorStop(0.4, palette.silhouetteHighlight);
  baseGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, horizonY - 2, width, sandH + 2);

  const dunes = [
    { baseY: horizonY + sandH * 0.08, peakX: width * 0.26, peakY: horizonY - 12, rightEnd: width * 0.72, color: palette.silhouetteHighlight, rimAlpha: 0.45 },
    { baseY: horizonY + sandH * 0.28, peakX: width * 0.74, peakY: horizonY + sandH * 0.06, rightEnd: width * 1.15, color: palette.silhouetteHighlight, rimAlpha: 0.35 },
    { baseY: horizonY + sandH * 0.56, peakX: width * 0.38, peakY: horizonY + sandH * 0.24, rightEnd: width * 0.96, color: palette.silhouette, rimAlpha: 0.25 },
    { baseY: horizonY + sandH * 0.85, peakX: width * 0.82, peakY: horizonY + sandH * 0.48, rightEnd: width * 1.2, color: '#050308', rimAlpha: 0.18 },
  ];

  dunes.forEach((d, idx) => {
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.moveTo(-20, height);
    ctx.lineTo(-20, d.baseY);
    ctx.quadraticCurveTo(d.peakX * 0.55, d.baseY - (d.baseY - d.peakY) * 0.25, d.peakX, d.peakY);
    ctx.quadraticCurveTo(
      d.peakX + (d.rightEnd - d.peakX) * 0.45,
      d.peakY + (d.baseY - d.peakY) * 0.65,
      d.rightEnd,
      d.baseY + 24
    );
    ctx.lineTo(width + 20, d.baseY + 28);
    ctx.lineTo(width + 20, height);
    ctx.closePath();
    ctx.fill();

    // Rare desert snow dusting settles gently along the windward slopes & crests of dunes
    if (snowAccumulation > 0.01) {
      const snowDepth = (5 + idx * 1.5) * snowAccumulation;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-20, d.baseY - snowDepth * 0.35);
      ctx.quadraticCurveTo(
        d.peakX * 0.55,
        d.baseY - (d.baseY - d.peakY) * 0.25 - snowDepth * 0.6,
        d.peakX,
        d.peakY - snowDepth * 0.65
      );
      ctx.quadraticCurveTo(
        d.peakX + (d.rightEnd - d.peakX) * 0.45,
        d.peakY + (d.baseY - d.peakY) * 0.65 - snowDepth * 0.3,
        d.rightEnd,
        d.baseY + 24
      );
      ctx.quadraticCurveTo(
        d.peakX + (d.rightEnd - d.peakX) * 0.45,
        d.peakY + (d.baseY - d.peakY) * 0.65 + snowDepth * 0.4,
        d.peakX,
        d.peakY + snowDepth * 0.75
      );
      ctx.quadraticCurveTo(
        d.peakX * 0.55,
        d.baseY - (d.baseY - d.peakY) * 0.25 + snowDepth * 0.65,
        -20,
        d.baseY + snowDepth * 0.5
      );
      ctx.closePath();

      const duneSnowGrad = ctx.createLinearGradient(0, d.peakY - snowDepth, 0, d.baseY + 12);
      duneSnowGrad.addColorStop(0, `rgba(255, 252, 248, ${0.84 * snowAccumulation})`);
      duneSnowGrad.addColorStop(1, hexToRgba(palette.sunCore, 0.42 * snowAccumulation));
      ctx.fillStyle = duneSnowGrad;
      ctx.fill();
      ctx.restore();
    }

    const sunOnLeft = sunX < d.peakX;
    ctx.strokeStyle = hexToRgba(palette.sunCore, d.rimAlpha);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (sunOnLeft) {
      ctx.moveTo(-20, d.baseY);
      ctx.quadraticCurveTo(d.peakX * 0.55, d.baseY - (d.baseY - d.peakY) * 0.25, d.peakX, d.peakY);
    } else {
      ctx.moveTo(d.peakX, d.peakY);
      ctx.quadraticCurveTo(
        d.peakX + (d.rightEnd - d.peakX) * 0.45,
        d.peakY + (d.baseY - d.peakY) * 0.65,
        d.rightEnd,
        d.baseY + 24
      );
    }
    ctx.stroke();

    if (idx < 3) {
      const plumeLen = 55 + idx * 20;
      const gust = Math.sin(time * 2.3 + idx * 1.7) * 8;
      const plumeGrad = ctx.createLinearGradient(d.peakX, d.peakY, d.peakX + plumeLen, d.peakY - 6);
      plumeGrad.addColorStop(0, hexToRgba(palette.sunHalo, 0.32));
      plumeGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = plumeGrad;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(d.peakX, d.peakY);
      ctx.quadraticCurveTo(
        d.peakX + plumeLen * 0.5,
        d.peakY - 5 + gust * 0.4,
        d.peakX + plumeLen,
        d.peakY - 2 + gust
      );
      ctx.stroke();
    }
  });

  const caravanProgress = ((time * 0.011 + 0.2) % 1.3) - 0.15;
  const leadX = caravanProgress * width;
  const ridgeY = horizonY + sandH * 0.24;
  ctx.fillStyle = palette.silhouette;

  for (let c = 0; c < 4; c++) {
    const cx = leadX - c * 24;
    const cy = ridgeY + Math.sin(cx * 0.004) * 6 + c * 1.5;
    const stride = Math.sin(time * 3.2 + c * 1.3) * 2.2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.ellipse(0, -8, 6.5, 3.6, 0, 0, Math.PI * 2);
    ctx.arc(0, -11.5, 3.2, Math.PI, 0);
    ctx.fill();

    ctx.strokeStyle = palette.silhouette;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(5, -8.5);
    ctx.quadraticCurveTo(9, -8, 10, -14.5);
    ctx.lineTo(12.5, -14.5);
    ctx.stroke();

    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-3.5, -6);
    ctx.lineTo(-4.5 - stride, 0);
    ctx.moveTo(-2, -6);
    ctx.lineTo(-1 + stride, 0);
    ctx.moveTo(3, -6);
    ctx.lineTo(2 - stride, 0);
    ctx.moveTo(4.5, -6);
    ctx.lineTo(5.5 + stride, 0);
    ctx.stroke();
    ctx.restore();
  }
}

function drawCityHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  sunY: number,
  sunR: number,
  palette: SunsetConfig['palette'],
  rng: () => number,
  time: number,
  snowAccumulation: number
) {
  const waterY = horizonY + (height - horizonY) * 0.34;
  const harborH = height - waterY;

  const bridgeSpanStart = width * 0.04;
  const bridgeSpanEnd = width * 0.96;
  const tower1X = width * 0.24;
  const tower2X = width * 0.76;
  const deckY = waterY - 14;
  const towerTopY = waterY - height * 0.16;

  ctx.strokeStyle = hexToRgba(palette.silhouetteHighlight, 0.72);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(bridgeSpanStart, deckY + 4);
  ctx.quadraticCurveTo(width * 0.5, deckY - 6, bridgeSpanEnd, deckY + 4);
  ctx.stroke();

  ctx.lineWidth = 3.5;
  [tower1X, tower2X].forEach((tx) => {
    ctx.beginPath();
    ctx.moveTo(tx - 3, waterY);
    ctx.lineTo(tx - 2, towerTopY);
    ctx.moveTo(tx + 3, waterY);
    ctx.lineTo(tx + 2, towerTopY);
    ctx.stroke();
  });

  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(bridgeSpanStart, deckY + 4);
  ctx.quadraticCurveTo(tower1X * 0.65, deckY - 4, tower1X, towerTopY);
  ctx.quadraticCurveTo(width * 0.5, deckY - 10, tower2X, towerTopY);
  ctx.quadraticCurveTo(tower2X + (bridgeSpanEnd - tower2X) * 0.35, deckY - 4, bridgeSpanEnd, deckY + 4);
  ctx.stroke();

  const towerCount = Math.max(14, Math.floor(width / 52));
  for (let i = 0; i < towerCount; i++) {
    const t = i / (towerCount - 1);
    const clusterEnvelope = Math.exp(-Math.pow((t - 0.52) / 0.34, 2));
    const bw = 24 + rng() * 34;
    const bh = (24 + rng() * height * 0.18) * (0.45 + clusterEnvelope * 0.85);
    const bx = t * (width - bw);
    const by = waterY - bh;

    ctx.fillStyle = palette.silhouette;
    ctx.fillRect(bx, by, bw, bh + 2);

    // Snow accumulates on flat skyscraper roofs & crown ledges
    if (snowAccumulation > 0.01) {
      const roofSnowH = 3.8 * snowAccumulation;
      ctx.fillStyle = `rgba(255, 252, 250, ${0.88 * Math.min(1, snowAccumulation * 1.25)})`;
      ctx.fillRect(bx - 0.5, by - roofSnowH * 0.7, bw + 1, roofSnowH);
    }

    if (bh > height * 0.12) {
      const crownW = bw * 0.62;
      const crownH = 12 + rng() * 10;
      const crownX = bx + (bw - crownW) * 0.5;
      const crownY = by - crownH;
      ctx.fillStyle = palette.silhouette;
      ctx.fillRect(crownX, crownY, crownW, crownH);

      if (snowAccumulation > 0.01) {
        const crownSnowH = 3.2 * snowAccumulation;
        ctx.fillStyle = `rgba(255, 252, 250, ${0.88 * Math.min(1, snowAccumulation * 1.25)})`;
        ctx.fillRect(crownX - 0.5, crownY - crownSnowH * 0.7, crownW + 1, crownSnowH);
      }

      if (rng() > 0.45) {
        const spireX = bx + bw * 0.5;
        const spireH = 14 + rng() * 16;
        ctx.fillStyle = palette.silhouette;
        ctx.fillRect(spireX - 1, by - crownH - spireH, 2, spireH);

        const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(time * 3.4 + i * 1.7));
        ctx.fillStyle = hexToRgba(palette.sunHalo, pulse);
        ctx.beginPath();
        ctx.arc(spireX, by - crownH - spireH - 1, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.silhouette;
      }
    }

    ctx.fillStyle = hexToRgba(palette.sunCore, 0.62);
    const cols = Math.floor((bw - 8) / 6);
    const rows = Math.floor((bh - 10) / 8);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (rng() > 0.64) {
          ctx.fillRect(bx + 5 + c * 6, by + 6 + r * 8, 2.5, 3.5);
        }
      }
    }
  }

  // Harbor water stays liquid and snow-free
  const harborGrad = ctx.createLinearGradient(0, waterY, 0, height);
  harborGrad.addColorStop(0, palette.waterTint);
  harborGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = harborGrad;
  ctx.fillRect(0, waterY, width, harborH);

  const sunBelowHorizon = Math.max(0, (sunY - horizonY) / sunR);
  const reflectionStrength = Math.max(0.18, 1 - sunBelowHorizon * 0.75);
  for (let i = 0; i < 24; i++) {
    const t = i / 24;
    const ry = waterY + t * harborH;
    const rw = sunR * (0.5 + t * 2.0);
    const rx = sunX + Math.sin(time * 2.3 + i * 1.3) * 14 - rw * 0.5;
    ctx.fillStyle = hexToRgba(palette.sunHalo, (1 - t * 0.6) * 0.42 * reflectionStrength);
    ctx.fillRect(rx, ry, rw, 2);
  }

  // Waterfront seawall promenade (accumulates thin snow strip along embankment)
  ctx.fillStyle = palette.silhouette;
  ctx.fillRect(0, waterY - 3, width, 5);
  if (snowAccumulation > 0.01) {
    ctx.fillStyle = `rgba(255, 252, 250, ${0.75 * snowAccumulation})`;
    ctx.fillRect(0, waterY - 4, width, 2 * snowAccumulation);
  }

  for (let car = 0; car < 9; car++) {
    const dir = car % 2 === 0 ? 1 : -1;
    const speed = 0.04 + (car % 3) * 0.015;
    const pos = (((car * 0.13 + time * speed * dir) % 1) + 1) % 1;
    const cx = pos * width;
    ctx.fillStyle = dir > 0 ? palette.sunCore : palette.sunHalo;
    ctx.fillRect(cx, waterY - 2, 4, 1.8);
  }

  const ferryX = (((time * 0.018 + 0.15) % 1.2) - 0.1) * width;
  const ferryY = waterY + harborH * 0.42 + Math.sin(time * 2.2) * 1.5;
  ctx.fillStyle = palette.silhouette;
  ctx.beginPath();
  ctx.moveTo(ferryX - 24, ferryY);
  ctx.lineTo(ferryX + 26, ferryY);
  ctx.lineTo(ferryX + 19, ferryY + 6);
  ctx.lineTo(ferryX - 19, ferryY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(ferryX - 13, ferryY - 5, 25, 5);

  ctx.fillStyle = palette.sunCore;
  for (let p = -10; p <= 8; p += 6) {
    ctx.fillRect(ferryX + p, ferryY - 3, 3, 2);
  }
}

function drawForestHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  palette: SunsetConfig['palette'],
  rng: () => number,
  time: number,
  snowAccumulation: number
) {
  const ridgePts: { x: number; y: number }[] = [];
  for (let x = 0; x <= width + 20; x += 20) {
    const y = horizonY - 8 + Math.sin(x * 0.004) * 18;
    ridgePts.push({ x, y });
  }

  ctx.fillStyle = palette.silhouetteHighlight;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ridgePts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, ridgePts, 8, snowAccumulation, palette, 0.65);
  }

  const drawPineRow = (
    baseY: number,
    minH: number,
    maxH: number,
    density: number,
    color: string,
    swayAmp: number,
    isForeground: boolean
  ) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, baseY, width, height - baseY);

    // Forest floor snow blanket builds up beneath the pines
    if (snowAccumulation > 0.01) {
      const floorSnowH = (isForeground ? 14 : 7) * snowAccumulation;
      const floorGrad = ctx.createLinearGradient(0, baseY - 4, 0, baseY + floorSnowH + 18);
      floorGrad.addColorStop(0, `rgba(255, 252, 250, ${0.84 * snowAccumulation})`);
      floorGrad.addColorStop(0.5, hexToRgba(palette.sunCore, 0.55 * snowAccumulation));
      floorGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, baseY - 2, width, floorSnowH + 18);
    }

    const count = Math.floor(width / density);
    for (let i = 0; i <= count; i++) {
      const tx = i * density + (rng() - 0.5) * density * 0.8;
      const th = minH + rng() * (maxH - minH);
      const tw = th * 0.42;
      const ty = baseY + Math.sin(tx * 0.005) * 12;
      const treePhase = rng() * Math.PI * 2;
      const gust = Math.sin(time * 1.1 + tx * 0.008 + treePhase * 0.25) * swayAmp;

      for (let tier = 0; tier < 3; tier++) {
        const tierRatio = (tier + 1) / 3;
        const tierTop = ty - th + tier * (th * 0.24);
        const tierBottom = ty - th * (0.48 - tier * 0.24);
        const tierW = tw * (0.55 + tier * 0.25);
        const topSway = gust * (1.15 - tierRatio * 0.35);
        const botSway = gust * (0.65 - tierRatio * 0.35);

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(tx + topSway, tierTop);
        ctx.lineTo(tx - tierW + botSway, tierBottom);
        ctx.lineTo(tx + tierW + botSway, tierBottom);
        ctx.closePath();
        ctx.fill();

        // Snow clings to the upper boughs of each evergreen tier
        if (snowAccumulation > 0.01) {
          const capFraction = 0.26 + snowAccumulation * 0.28;
          const capY = tierTop + (tierBottom - tierTop) * capFraction;
          const capHalfW = tierW * capFraction;
          const capMidSway = topSway + (botSway - topSway) * capFraction;

          ctx.fillStyle = `rgba(255, 252, 250, ${(isForeground ? 0.86 : 0.65) * snowAccumulation})`;
          ctx.beginPath();
          ctx.moveTo(tx + topSway, tierTop - 0.5);
          ctx.lineTo(tx - capHalfW + capMidSway, capY);
          ctx.quadraticCurveTo(
            tx + capMidSway,
            capY - 2.5 * snowAccumulation,
            tx + capHalfW + capMidSway,
            capY
          );
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  };

  drawPineRow(horizonY + 8, 28, 52, 14, palette.silhouetteHighlight, 0.22, false);

  const mistDrift = Math.sin(time * 0.35) * 14;
  const mistGrad = ctx.createLinearGradient(0, horizonY - 10, 0, horizonY + 38);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(0.5, hexToRgba(palette.horizon, 0.2));
  mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 38);
  for (let x = 0; x <= width + 24; x += 24) {
    const wy = horizonY + 8 + Math.sin((x + mistDrift) * 0.007 + time * 0.4) * 5;
    ctx.lineTo(x, wy);
  }
  ctx.lineTo(width, horizonY + 38);
  ctx.closePath();
  ctx.fill();

  drawPineRow(horizonY + 34, 42, 85, 18, palette.silhouette, 0.45, true);

  const beamPulse = 0.88 + 0.12 * Math.sin(time * 1.1);
  const beamGrad = ctx.createRadialGradient(
    sunX,
    horizonY,
    5,
    sunX,
    horizonY + 40,
    185 * beamPulse
  );
  beamGrad.addColorStop(0, hexToRgba(palette.sunHalo, 0.24));
  beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, horizonY - 40, width, 160);

  for (let f = 0; f < 16; f++) {
    const fx = (((f * 0.067 + Math.sin(time * 0.35 + f * 1.9) * 0.03) % 1) + 1) % 1;
    const fy =
      horizonY +
      16 +
      ((f * 23 + Math.cos(time * 0.6 + f * 2.3) * 14) % Math.max(30, height - horizonY - 24));
    const glow = 0.25 + 0.75 * Math.max(0, Math.sin(time * 2.6 + f * 1.7));

    ctx.fillStyle = hexToRgba(palette.sunCore, glow * 0.75);
    ctx.beginPath();
    ctx.arc(fx * width, fy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawIslandsHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  sunY: number,
  sunR: number,
  palette: SunsetConfig['palette'],
  _rng: () => number,
  time: number,
  snowAccumulation: number
) {
  // Surrounding ocean & wet beach stay snow-free; snow builds up ONLY on the islands & headland!
  drawOceanHorizon(ctx, width, height, horizonY, sunX, sunY, sunR, palette, time);

  const atollConfigs = [
    { x: width * 0.16, w: width * 0.18, h: height * 0.024, hasSpire: false },
    { x: width * 0.44, w: width * 0.11, h: height * 0.055, hasSpire: true },
    { x: width * 0.78, w: width * 0.22, h: height * 0.028, hasSpire: false },
  ];

  atollConfigs.forEach((isl, idx) => {
    const iy = horizonY + 1;
    const islandColor = idx === 1 ? palette.silhouetteHighlight : palette.silhouette;
    ctx.fillStyle = islandColor;

    const drawAtollPath = () => {
      ctx.beginPath();
      ctx.moveTo(isl.x - isl.w * 0.5, iy);
      if (isl.hasSpire) {
        ctx.lineTo(isl.x - isl.w * 0.22, iy - isl.h * 0.65);
        ctx.lineTo(isl.x - isl.w * 0.06, iy - isl.h * 0.35);
        ctx.lineTo(isl.x + isl.w * 0.12, iy - isl.h);
        ctx.lineTo(isl.x + isl.w * 0.32, iy - isl.h * 0.45);
      } else {
        ctx.quadraticCurveTo(isl.x, iy - isl.h, isl.x + isl.w * 0.5, iy);
      }
      ctx.lineTo(isl.x + isl.w * 0.5, iy);
      ctx.closePath();
    };

    drawAtollPath();
    ctx.fill();

    // Snow builds up strictly inside each distant island's landmass above the waterline
    if (snowAccumulation > 0.01) {
      ctx.save();
      drawAtollPath();
      ctx.clip();
      const capH = Math.max(3, isl.h * 0.48) * snowAccumulation;
      ctx.fillStyle = `rgba(255, 252, 250, ${0.88 * Math.min(1, snowAccumulation * 1.25)})`;
      ctx.fillRect(isl.x - isl.w * 0.5, iy - isl.h - 2, isl.w, isl.h * 0.42 + capH);
      ctx.restore();
    }

    const mistDrift = Math.sin(time * 0.5 + idx * 2) * 18;
    const mistGrad = ctx.createLinearGradient(
      isl.x - isl.w * 0.6 + mistDrift,
      iy,
      isl.x + isl.w * 0.6 + mistDrift,
      iy
    );
    mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
    mistGrad.addColorStop(0.5, hexToRgba(palette.horizon, 0.22));
    mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(isl.x - isl.w * 0.6 + mistDrift, iy - 6, isl.w * 1.2, 8);
  });

  const boatDir = sunX > width * 0.5 ? 1 : -1;
  const boatProgress = ((time * 0.014 + 0.32) % 1.2) - 0.1;
  const boatX = boatDir > 0 ? boatProgress * width : (1 - boatProgress) * width;
  const boatY = horizonY + (height - horizonY) * 0.26;
  const bobY = Math.sin(time * 2.4) * 2.2;
  const rockAngle = Math.sin(time * 1.9) * 0.045;

  ctx.save();
  ctx.translate(boatX, boatY + bobY);
  ctx.rotate(rockAngle);
  ctx.fillStyle = palette.silhouette;

  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(22, 0);
  ctx.lineTo(15, 7);
  ctx.lineTo(-16, 7);
  ctx.closePath();
  ctx.fill();

  ctx.fillRect(-1, -34, 2, 34);
  ctx.beginPath();
  ctx.moveTo(1, -32);
  ctx.quadraticCurveTo(14, -18, 17, -3);
  ctx.lineTo(1, -3);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-2, -27);
  ctx.quadraticCurveTo(-12, -15, -15, -3);
  ctx.lineTo(-2, -3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = palette.sunCore;
  ctx.beginPath();
  ctx.arc(4, -1.5, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = hexToRgba(palette.horizon, 0.28);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(boatX - 28, boatY + 8);
  ctx.lineTo(boatX + 28, boatY + 8);
  ctx.stroke();

  // Foreground island promontory
  const onLeft = sunX > width * 0.5;
  const landW = width * 0.25;
  const landH = height * 0.11;

  const drawHeadlandPath = () => {
    ctx.beginPath();
    if (onLeft) {
      ctx.moveTo(0, height);
      ctx.lineTo(0, height - landH);
      ctx.quadraticCurveTo(landW * 0.65, height - landH * 0.85, landW, height);
    } else {
      ctx.moveTo(width, height);
      ctx.lineTo(width, height - landH);
      ctx.quadraticCurveTo(width - landW * 0.65, height - landH * 0.85, width - landW, height);
    }
    ctx.closePath();
  };

  ctx.fillStyle = palette.silhouette;
  drawHeadlandPath();
  ctx.fill();

  // Snow accumulates along the foreground island mound (clipped strictly to the island contour)
  if (snowAccumulation > 0.01) {
    ctx.save();
    drawHeadlandPath();
    ctx.clip();

    const bankDepth = (8 + landH * 0.18) * snowAccumulation;
    ctx.beginPath();
    if (onLeft) {
      ctx.moveTo(0, height - landH - 4);
      ctx.quadraticCurveTo(landW * 0.65, height - landH * 0.85 - 4, landW, height - 4);
      ctx.lineTo(landW, height + 6);
      ctx.quadraticCurveTo(
        landW * 0.65,
        height - landH * 0.85 + bankDepth,
        0,
        height - landH + bankDepth
      );
    } else {
      ctx.moveTo(width, height - landH - 4);
      ctx.quadraticCurveTo(
        width - landW * 0.65,
        height - landH * 0.85 - 4,
        width - landW,
        height - 4
      );
      ctx.lineTo(width - landW, height + 6);
      ctx.quadraticCurveTo(
        width - landW * 0.65,
        height - landH * 0.85 + bankDepth,
        width,
        height - landH + bankDepth
      );
    }
    ctx.closePath();

    const islandSnowGrad = ctx.createLinearGradient(0, height - landH - 4, 0, height);
    islandSnowGrad.addColorStop(0, `rgba(255, 252, 250, ${0.9 * snowAccumulation})`);
    islandSnowGrad.addColorStop(1, hexToRgba(palette.sunCore, 0.55 * snowAccumulation));
    ctx.fillStyle = islandSnowGrad;
    ctx.fill();
    ctx.restore();
  }

  const palmPositions = onLeft
    ? [
        { x: landW * 0.32, y: height - landH * 0.78, h: height * 0.18, lean: 26 },
        { x: landW * 0.58, y: height - landH * 0.55, h: height * 0.14, lean: 34 },
      ]
    : [
        { x: width - landW * 0.32, y: height - landH * 0.78, h: height * 0.18, lean: -26 },
        { x: width - landW * 0.58, y: height - landH * 0.55, h: height * 0.14, lean: -34 },
      ];

  palmPositions.forEach((p) => {
    const sway = Math.sin(time * 1.6 + p.x) * 4.5;
    const topX = p.x + p.lean + sway;
    const topY = p.y - p.h;

    ctx.strokeStyle = palette.silhouette;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo(p.x + p.lean * 0.35, p.y - p.h * 0.55, topX, topY);
    ctx.stroke();

    ctx.lineWidth = 2.2;
    for (let f = 0; f < 6; f++) {
      const angle = (f / 6) * Math.PI * 2 + 0.3 + sway * 0.015;
      const frondLen = p.h * 0.35;
      const fx = topX + Math.cos(angle) * frondLen;
      const fy = topY + Math.sin(angle) * frondLen * 0.55 + 10;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(
        topX + Math.cos(angle) * frondLen * 0.55,
        topY + Math.sin(angle) * frondLen * 0.25 - 6,
        fx,
        fy
      );
      ctx.stroke();

      // Light snow dusting along upper palm fronds
      if (snowAccumulation > 0.05) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 252, 250, ${0.72 * snowAccumulation})`;
        ctx.lineWidth = 1.4 * snowAccumulation;
        ctx.beginPath();
        ctx.moveTo(topX, topY - 1);
        ctx.quadraticCurveTo(
          topX + Math.cos(angle) * frondLen * 0.52,
          topY + Math.sin(angle) * frondLen * 0.25 - 7,
          topX + Math.cos(angle) * frondLen * 0.85,
          topY + Math.sin(angle) * frondLen * 0.45 + 7
        );
        ctx.stroke();
        ctx.restore();
      }
    }
  });
}

function drawWindmillsHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  sunY: number,
  sunR: number,
  palette: SunsetConfig['palette'],
  rng: () => number,
  time: number,
  snowAccumulation: number
) {
  const canalY = horizonY + (height - horizonY) * 0.34;
  const waterH = height - canalY;

  // Distant polder fields
  ctx.fillStyle = hexToRgba(palette.lowerMid, 0.55);
  ctx.fillRect(0, horizonY - 4, width, canalY - horizonY + 6);

  // Snow blankets the distant polder pasture
  if (snowAccumulation > 0.01) {
    const fieldSnowH = (canalY - horizonY) * 0.65 * snowAccumulation;
    ctx.fillStyle = `rgba(255, 252, 250, ${0.52 * snowAccumulation})`;
    ctx.fillRect(0, horizonY - 2, width, fieldSnowH);
  }

  // Canal water remains open & snow-free
  const waterGrad = ctx.createLinearGradient(0, canalY, 0, height);
  waterGrad.addColorStop(0, palette.waterTint);
  waterGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, canalY, width, waterH);

  const sunBelowHorizon = Math.max(0, (sunY - horizonY) / sunR);
  const reflectionStrength = Math.max(0.18, 1 - sunBelowHorizon * 0.75);
  for (let i = 0; i < 26; i++) {
    const t = i / 26;
    const ry = canalY + Math.pow(t, 1.25) * waterH;
    const rw = sunR * (0.45 + t * 1.9);
    const rx = sunX + Math.sin(t * 20 - time * 2.2) * (5 + t * 12) - rw * 0.5;
    ctx.fillStyle = hexToRgba(palette.sunHalo, (1 - t * 0.6) * 0.45 * reflectionStrength);
    ctx.fillRect(rx, ry, rw, 2);
  }

  // Far canal embankment (accumulates snow along top edge)
  ctx.fillStyle = palette.silhouetteHighlight;
  ctx.fillRect(0, canalY - 6, width, 8);
  if (snowAccumulation > 0.01) {
    ctx.fillStyle = `rgba(255, 252, 250, ${0.84 * snowAccumulation})`;
    ctx.fillRect(0, canalY - 6 - 3 * snowAccumulation, width, 4 * snowAccumulation);
  }

  const drawWindmill = (
    mx: number,
    baseY: number,
    scale: number,
    rotSpeed: number,
    phaseOffset: number,
    bodyColor: string,
    hasLitWindow: boolean
  ) => {
    const towerH = 68 * scale;
    const baseW = 24 * scale;
    const topW = 12 * scale;
    const sailLen = 54 * scale;
    const hubY = baseY - towerH + 6 * scale;

    ctx.save();
    ctx.fillStyle = bodyColor;

    ctx.beginPath();
    ctx.moveTo(mx - baseW * 0.5, baseY);
    ctx.lineTo(mx - topW * 0.5, baseY - towerH);
    ctx.lineTo(mx + topW * 0.5, baseY - towerH);
    ctx.lineTo(mx + baseW * 0.5, baseY);
    ctx.closePath();
    ctx.fill();

    // Gallery stage & snow accumulation on stage & dome cap
    ctx.fillRect(mx - baseW * 0.68, baseY - towerH * 0.46, baseW * 1.36, 2.5 * scale);

    ctx.beginPath();
    ctx.arc(mx, baseY - towerH, topW * 0.55, Math.PI, 0);
    ctx.fill();

    if (snowAccumulation > 0.01) {
      ctx.fillStyle = `rgba(255, 252, 250, ${0.86 * snowAccumulation})`;
      ctx.fillRect(
        mx - baseW * 0.68,
        baseY - towerH * 0.46 - 2.2 * scale * snowAccumulation,
        baseW * 1.36,
        2.2 * scale * snowAccumulation
      );
      ctx.beginPath();
      ctx.arc(mx, baseY - towerH, topW * 0.58, Math.PI + 0.25, -0.25);
      ctx.lineWidth = 2.4 * scale * snowAccumulation;
      ctx.strokeStyle = `rgba(255, 252, 250, ${0.88 * snowAccumulation})`;
      ctx.stroke();
      ctx.fillStyle = bodyColor;
    }

    if (hasLitWindow) {
      ctx.fillStyle = hexToRgba(palette.sunCore, 0.8);
      ctx.fillRect(mx - 2 * scale, baseY - towerH * 0.32, 4 * scale, 5 * scale);
      ctx.fillStyle = bodyColor;
    }

    ctx.translate(mx, hubY);
    ctx.rotate(time * rotSpeed + phaseOffset);
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = Math.max(1.4, 2.2 * scale);

    for (let b = 0; b < 4; b++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -sailLen);
      ctx.stroke();

      ctx.lineWidth = Math.max(0.9, 1.2 * scale);
      ctx.strokeRect(1.5 * scale, -sailLen * 0.94, 7.5 * scale, sailLen * 0.72);
      for (let r = 1; r <= 5; r++) {
        const rungY = -sailLen * (0.22 + (r / 6) * 0.72);
        ctx.beginPath();
        ctx.moveTo(0, rungY);
        ctx.lineTo(9 * scale, rungY);
        ctx.stroke();
      }
      ctx.lineWidth = Math.max(1.4, 2.2 * scale);
    }

    ctx.beginPath();
    ctx.arc(0, 0, 3 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawWindmill(width * 0.22, canalY - 3, 0.62, 0.35, 0.4, palette.silhouetteHighlight, false);
  drawWindmill(width * 0.64, canalY - 3, 0.55, 0.31, 1.8, palette.silhouetteHighlight, false);

  const heroOnLeft = sunX > width * 0.48;
  const heroX = heroOnLeft ? width * 0.28 : width * 0.74;
  const bankY = canalY + waterH * 0.24;

  const drawNearBankPath = () => {
    ctx.beginPath();
    if (heroOnLeft) {
      ctx.moveTo(0, bankY + 14);
      ctx.lineTo(0, bankY - 12);
      ctx.quadraticCurveTo(width * 0.25, bankY - 10, width * 0.42, bankY + 14);
    } else {
      ctx.moveTo(width, bankY + 14);
      ctx.lineTo(width, bankY - 12);
      ctx.quadraticCurveTo(width * 0.75, bankY - 10, width * 0.58, bankY + 14);
    }
    ctx.closePath();
  };

  ctx.fillStyle = palette.silhouette;
  drawNearBankPath();
  ctx.fill();

  // Snow accumulates on the foreground canal bank peninsula only
  if (snowAccumulation > 0.01) {
    ctx.save();
    drawNearBankPath();
    ctx.clip();
    const bankSnowH = 8 * snowAccumulation;
    ctx.fillStyle = `rgba(255, 252, 250, ${0.88 * snowAccumulation})`;
    ctx.fillRect(0, bankY - 14, width, bankSnowH + 8);
    ctx.restore();
  }

  drawWindmill(heroX, bankY - 4, 1.25, 0.42, 0.9, palette.silhouette, true);

  ctx.strokeStyle = palette.silhouette;
  ctx.lineCap = 'round';
  const reedClusters = 28;
  for (let i = 0; i < reedClusters; i++) {
    const rx = (i / (reedClusters - 1)) * width + (rng() - 0.5) * 20;
    const clusterH = (18 + rng() * 26) * (i < 5 || i > reedClusters - 6 ? 1.4 : 0.75);
    const sway = Math.sin(time * 1.9 + i * 0.7) * 5;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(rx, height);
    ctx.quadraticCurveTo(rx + sway * 0.4, height - clusterH * 0.5, rx + sway, height - clusterH);
    ctx.stroke();
  }
}

function drawLighthouseHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  sunY: number,
  sunR: number,
  palette: SunsetConfig['palette'],
  _rng: () => number,
  time: number,
  snowAccumulation: number
) {
  // Open sea & surf stay snow-free; snow builds up on the rocky headland cliff, lighthouse cap & cottage roof!
  drawOceanHorizon(ctx, width, height, horizonY, sunX, sunY, sunR, palette, time);

  const onLeft = sunX > width * 0.45;
  const cliffW = width * 0.34;
  const cliffH = height * 0.16;
  const cliffTopY = horizonY + (height - horizonY) * 0.14 - cliffH;

  const drawCliffPath = () => {
    ctx.beginPath();
    if (onLeft) {
      ctx.moveTo(0, height);
      ctx.lineTo(0, cliffTopY);
      ctx.lineTo(cliffW * 0.55, cliffTopY + cliffH * 0.08);
      ctx.lineTo(cliffW * 0.78, cliffTopY + cliffH * 0.45);
      ctx.lineTo(cliffW, height);
    } else {
      ctx.moveTo(width, height);
      ctx.lineTo(width, cliffTopY);
      ctx.lineTo(width - cliffW * 0.55, cliffTopY + cliffH * 0.08);
      ctx.lineTo(width - cliffW * 0.78, cliffTopY + cliffH * 0.45);
      ctx.lineTo(width - cliffW, height);
    }
    ctx.closePath();
  };

  ctx.fillStyle = palette.silhouette;
  drawCliffPath();
  ctx.fill();

  // Snow pack accumulates on top plateau & upper ledges of the headland cliff
  if (snowAccumulation > 0.01) {
    ctx.save();
    drawCliffPath();
    ctx.clip();

    const plateauSnow = (8 + cliffH * 0.16) * snowAccumulation;
    ctx.beginPath();
    if (onLeft) {
      ctx.moveTo(0, cliffTopY - 2);
      ctx.lineTo(cliffW * 0.55, cliffTopY + cliffH * 0.08 - 2);
      ctx.lineTo(cliffW * 0.78, cliffTopY + cliffH * 0.45 - 2);
      ctx.lineTo(cliffW * 0.78, cliffTopY + cliffH * 0.45 + plateauSnow * 0.65);
      ctx.lineTo(cliffW * 0.55, cliffTopY + cliffH * 0.08 + plateauSnow);
      ctx.lineTo(0, cliffTopY + plateauSnow);
    } else {
      ctx.moveTo(width, cliffTopY - 2);
      ctx.lineTo(width - cliffW * 0.55, cliffTopY + cliffH * 0.08 - 2);
      ctx.lineTo(width - cliffW * 0.78, cliffTopY + cliffH * 0.45 - 2);
      ctx.lineTo(width - cliffW * 0.78, cliffTopY + cliffH * 0.45 + plateauSnow * 0.65);
      ctx.lineTo(width - cliffW * 0.55, cliffTopY + cliffH * 0.08 + plateauSnow);
      ctx.lineTo(width, cliffTopY + plateauSnow);
    }
    ctx.closePath();

    const cliffSnowGrad = ctx.createLinearGradient(0, cliffTopY, 0, cliffTopY + cliffH * 0.6);
    cliffSnowGrad.addColorStop(0, `rgba(255, 252, 250, ${0.9 * snowAccumulation})`);
    cliffSnowGrad.addColorStop(1, hexToRgba(palette.sunCore, 0.55 * snowAccumulation));
    ctx.fillStyle = cliffSnowGrad;
    ctx.fill();
    ctx.restore();
  }

  const sprayX = onLeft ? cliffW * 0.85 : width - cliffW * 0.85;
  const sprayY = horizonY + (height - horizonY) * 0.35;
  const sprayPulse = 0.65 + 0.35 * Math.sin(time * 2.5);
  const sprayGrad = ctx.createRadialGradient(sprayX, sprayY, 2, sprayX, sprayY, 36 * sprayPulse);
  sprayGrad.addColorStop(0, hexToRgba(palette.horizon, 0.35));
  sprayGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sprayGrad;
  ctx.beginPath();
  ctx.arc(sprayX, sprayY, 36 * sprayPulse, 0, Math.PI * 2);
  ctx.fill();

  const lhX = onLeft ? cliffW * 0.38 : width - cliffW * 0.38;
  const lhBaseY = cliffTopY + cliffH * 0.06;
  const towerH = height * 0.17;
  const lanternY = lhBaseY - towerH;

  const beamAngle = Math.sin(time * 0.85) * 0.42 + (onLeft ? 0.18 : Math.PI - 0.18);
  const beamLen = width * 0.85;
  const beamSpread = 0.085;

  ctx.save();
  const beamGrad = ctx.createRadialGradient(lhX, lanternY, 4, lhX, lanternY, beamLen);
  beamGrad.addColorStop(0, hexToRgba(palette.sunCore, 0.55));
  beamGrad.addColorStop(0.35, hexToRgba(palette.sunHalo, 0.18));
  beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beamGrad;

  ctx.beginPath();
  ctx.moveTo(lhX, lanternY);
  ctx.lineTo(
    lhX + Math.cos(beamAngle - beamSpread) * beamLen,
    lanternY + Math.sin(beamAngle - beamSpread) * beamLen
  );
  ctx.lineTo(
    lhX + Math.cos(beamAngle + beamSpread) * beamLen,
    lanternY + Math.sin(beamAngle + beamSpread) * beamLen
  );
  ctx.closePath();
  ctx.fill();

  const backAngle = beamAngle + Math.PI;
  ctx.beginPath();
  ctx.moveTo(lhX, lanternY);
  ctx.lineTo(
    lhX + Math.cos(backAngle - beamSpread) * beamLen * 0.75,
    lanternY + Math.sin(backAngle - beamSpread) * beamLen * 0.75
  );
  ctx.lineTo(
    lhX + Math.cos(backAngle + beamSpread) * beamLen * 0.75,
    lanternY + Math.sin(backAngle + beamSpread) * beamLen * 0.75
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = palette.silhouette;
  ctx.beginPath();
  ctx.moveTo(lhX - 11, lhBaseY + 6);
  ctx.lineTo(lhX - 6, lanternY + 8);
  ctx.lineTo(lhX + 6, lanternY + 8);
  ctx.lineTo(lhX + 11, lhBaseY + 6);
  ctx.closePath();
  ctx.fill();

  ctx.fillRect(lhX - 9, lanternY + 6, 18, 2.5);
  ctx.fillRect(lhX - 5, lanternY - 5, 10, 11);
  ctx.beginPath();
  ctx.arc(lhX, lanternY - 5, 5.5, Math.PI, 0);
  ctx.fill();

  const cotX = onLeft ? lhX - 30 : lhX + 10;
  ctx.fillRect(cotX, lhBaseY - 12, 20, 16);
  ctx.beginPath();
  ctx.moveTo(cotX - 2, lhBaseY - 12);
  ctx.lineTo(cotX + 10, lhBaseY - 21);
  ctx.lineTo(cotX + 22, lhBaseY - 12);
  ctx.closePath();
  ctx.fill();

  // Snow caps on lighthouse dome, lantern gallery & keeper's cottage roof
  if (snowAccumulation > 0.01) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 252, 250, ${0.9 * snowAccumulation})`;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.6 * snowAccumulation;

    // Lantern dome snow cap
    ctx.beginPath();
    ctx.arc(lhX, lanternY - 5, 5.8, Math.PI + 0.25, -0.25);
    ctx.stroke();

    // Cottage pitched roof snow cap
    ctx.lineWidth = 3 * snowAccumulation;
    ctx.beginPath();
    ctx.moveTo(cotX - 2, lhBaseY - 12.5);
    ctx.lineTo(cotX + 10, lhBaseY - 21.5);
    ctx.lineTo(cotX + 22, lhBaseY - 12.5);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = palette.sunCore;
  ctx.beginPath();
  ctx.arc(lhX, lanternY, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cotX + 7, lhBaseY - 7, 5, 5);
}

function drawMeadowHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  palette: SunsetConfig['palette'],
  rng: () => number,
  time: number,
  snowAccumulation: number
) {
  const hillLayers = [
    { amp: 24, freq: 0.0028, offsetY: -4, color: hexToRgba(palette.lowerMid, 0.58), snowDepth: 8 },
    { amp: 32, freq: 0.0036, offsetY: 22, color: palette.silhouetteHighlight, snowDepth: 12 },
    { amp: 26, freq: 0.0048, offsetY: 52, color: palette.silhouette, snowDepth: 16 },
  ];

  hillLayers.forEach((layer, idx) => {
    const phase = rng() * Math.PI * 2;
    const pts: { x: number; y: number }[] = [];

    ctx.fillStyle = layer.color;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 16; x += 12) {
      const y =
        horizonY +
        layer.offsetY +
        Math.sin(x * layer.freq + phase) * layer.amp +
        Math.cos(x * layer.freq * 1.8 + phase) * (layer.amp * 0.3);
      pts.push({ x, y });
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Rolling meadow hills build up a thick, soft snow blanket
    if (snowAccumulation > 0.01) {
      drawSnowCapOnCurve(
        ctx,
        pts,
        layer.snowDepth,
        snowAccumulation,
        palette,
        idx === 2 ? 0.9 : 0.72
      );
    }

    if (idx === 1) {
      const glow = ctx.createRadialGradient(sunX, horizonY + 18, 10, sunX, horizonY + 18, 240);
      glow.addColorStop(0, hexToRgba(palette.sunHalo, 0.25));
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, horizonY - 20, width, 100);
    }
  });

  // Foreground snowdrift along the bottom edge as snow accumulates
  if (snowAccumulation > 0.01) {
    const fgDriftH = 18 * snowAccumulation;
    const fgGrad = ctx.createLinearGradient(0, height - fgDriftH - 6, 0, height);
    fgGrad.addColorStop(0, `rgba(255, 252, 250, ${0.86 * snowAccumulation})`);
    fgGrad.addColorStop(1, hexToRgba(palette.sunCore, 0.55 * snowAccumulation));
    ctx.fillStyle = fgGrad;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 24; x += 24) {
      const driftY = height - fgDriftH + Math.sin(x * 0.008) * (4 * snowAccumulation);
      ctx.lineTo(x, driftY);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }

  const bladeCount = Math.floor(width / 7);
  for (let i = 0; i <= bladeCount; i++) {
    const bx = i * 7 + (rng() - 0.5) * 6;
    const bh = 18 + rng() * 38;
    const wind = Math.sin(time * 2.1 + bx * 0.012) * (6 + bh * 0.14);

    ctx.strokeStyle = palette.silhouette;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx, height);
    ctx.quadraticCurveTo(bx + wind * 0.45, height - bh * 0.55, bx + wind, height - bh);
    ctx.stroke();

    if (rng() > 0.78) {
      ctx.fillStyle =
        snowAccumulation > 0.4
          ? `rgba(255, 252, 250, ${0.85 * snowAccumulation})`
          : hexToRgba(palette.sunHalo, 0.75);
      ctx.beginPath();
      ctx.arc(bx + wind, height - bh, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawVillageHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  palette: SunsetConfig['palette'],
  rng: () => number,
  time: number,
  snowAccumulation: number
) {
  const distantHillPts: { x: number; y: number }[] = [];
  ctx.fillStyle = hexToRgba(palette.lowerMid, 0.6);
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 16; x += 16) {
    const y = horizonY - 12 + Math.sin(x * 0.0038 + 1.2) * 22;
    distantHillPts.push({ x, y });
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, distantHillPts, 9, snowAccumulation, palette, 0.68);
  }

  const townBaseY = horizonY + (height - horizonY) * 0.38;
  const townHillPts: { x: number; y: number }[] = [];
  ctx.fillStyle = palette.silhouette;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 16; x += 16) {
    const y = townBaseY + Math.sin(x * 0.0045) * 16;
    townHillPts.push({ x, y });
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Snow covers the village hillside ground
  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, townHillPts, 14, snowAccumulation, palette, 0.88);
  }

  let cx = 20;
  const steepleIndex = 2 + Math.floor(rng() * 3);
  let idx = 0;

  while (cx < width - 30) {
    const hillY = townBaseY + Math.sin(cx * 0.0045) * 16;
    const isSteeple = idx === steepleIndex;
    const w = isSteeple ? 34 : 28 + rng() * 32;
    const h = isSteeple ? 36 : 18 + rng() * 22;
    const roofH = isSteeple ? 44 : 12 + rng() * 12;
    const bx = cx;
    const by = hillY - h + 6;

    ctx.fillStyle = palette.silhouette;
    ctx.fillRect(bx, by, w, h + 12);

    ctx.beginPath();
    ctx.moveTo(bx - 4, by);
    ctx.lineTo(bx + w * 0.5, by - roofH);
    ctx.lineTo(bx + w + 4, by);
    ctx.closePath();
    ctx.fill();

    // Thick snow blankets every pitched cottage & church steeple roof
    if (snowAccumulation > 0.01) {
      const roofSnowThick = (isSteeple ? 4.2 : 4.8) * snowAccumulation;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 252, 250, ${0.92 * Math.min(1, snowAccumulation * 1.25)})`;
      ctx.lineWidth = roofSnowThick;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(bx - 4, by - roofSnowThick * 0.35);
      ctx.lineTo(bx + w * 0.5, by - roofH - roofSnowThick * 0.35);
      ctx.lineTo(bx + w + 4, by - roofSnowThick * 0.35);
      ctx.stroke();
      ctx.restore();
    }

    if (!isSteeple && rng() > 0.45) {
      const chimX = bx + w * 0.72;
      const chimY = by - roofH * 0.65;
      ctx.fillStyle = palette.silhouette;
      ctx.fillRect(chimX, chimY - 8, 4, 10);

      for (let s = 0; s < 3; s++) {
        const puffT = ((time * 0.35 + s * 0.33 + idx) % 1);
        const sx = chimX + 2 + Math.sin(time * 1.5 + s + idx) * 6 + puffT * 10;
        const sy = chimY - 10 - puffT * 24;
        ctx.fillStyle = hexToRgba(palette.horizon, (1 - puffT) * 0.22);
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5 + puffT * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = palette.silhouette;
    }

    ctx.fillStyle = hexToRgba(palette.sunCore, 0.78);
    if (isSteeple) {
      ctx.fillRect(bx + w * 0.5 - 2.5, by + 8, 5, 11);
    } else {
      const winCount = w > 40 ? 2 : 1;
      for (let wc = 0; wc < winCount; wc++) {
        if (rng() > 0.25) {
          ctx.fillRect(bx + 7 + wc * 16, by + 6, 5, 6);
        }
      }
    }

    cx += w + 8 + rng() * 22;
    idx++;
  }

  const villageGlow = ctx.createRadialGradient(sunX, townBaseY, 10, sunX, townBaseY, 220);
  villageGlow.addColorStop(0, hexToRgba(palette.sunHalo, 0.16));
  villageGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = villageGlow;
  ctx.fillRect(0, horizonY, width, height - horizonY);
}

// --- Main React Application ---

export default function App() {
  const initialLoaded = useRef<{ config: SunsetConfig; preset: MoodPreset } | null>(null);
  if (initialLoaded.current === null) {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('s');
      if (token) {
        const decoded = decodeSunsetShareToken(token);
        if (decoded) {
          initialLoaded.current = decoded;
        }
      }
      if (!initialLoaded.current) {
        const rawSeed = params.get('seed');
        if (rawSeed && !Number.isNaN(Number(rawSeed))) {
          initialLoaded.current = {
            config: generateSunsetConfig(Number(rawSeed)),
            preset: 'random',
          };
        }
      }
    }
    if (!initialLoaded.current) {
      initialLoaded.current = {
        config: generateSunsetConfig(),
        preset: 'random',
      };
    }
  }

  const [preset, setPreset] = useState<MoodPreset>(initialLoaded.current.preset);
  const [config, setConfig] = useState<SunsetConfig>(initialLoaded.current.config);
  const [hudHidden, setHudHidden] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [eyeIdleHidden, setEyeIdleHidden] = useState<boolean>(false);
  const [savedSunsets, setSavedSunsets] = useState<SavedSunsetItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedSunsetItem[]) : [];
    } catch {
      return [];
    }
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(performance.now());
  const isDraggingSunRef = useRef<boolean>(false);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const hasDraggedRef = useRef<boolean>(false);
  const shootingStarsRef = useRef<ShootingStar[]>([]);
  const lastFrameTimeRef = useRef<number>(performance.now());

  // Tracks accumulated snow depth (0.0 to 1.0). Builds up while snowing, melts gently when turned off.
  const snowAccumulationRef = useRef<number>(
    initialLoaded.current.config.atmosphere.snowIntensity === 'snow'
      ? 0.45
      : initialLoaded.current.config.atmosphere.snowIntensity === 'flurries'
      ? 0.25
      : 0
  );

  // Keep latest config in a ref so the requestAnimationFrame loop never tears down
  // or resets the canvas buffer when sliders/sun position change.
  const configRef = useRef<SunsetConfig>(config);
  configRef.current = config;

  const triggerSingleShootingStar = useCallback(() => {
    const nowElapsed = (performance.now() - startTimeRef.current) / 1000;
    const goRight = Math.random() > 0.35;
    const startX = goRight ? 0.04 + Math.random() * 0.2 : 0.76 + Math.random() * 0.2;
    const startY = 0.05 + Math.random() * 0.16;
    const travelX = (0.48 + Math.random() * 0.24) * (goRight ? 1 : -1);
    const travelY = 0.22 + Math.random() * 0.18;

    shootingStarsRef.current.push({
      startTime: nowElapsed,
      duration: 3.4 + Math.random() * 1.2,
      startX,
      startY,
      endX: startX + travelX,
      endY: startY + travelY,
      size: 1.8 + Math.random() * 0.8,
    });
  }, []);

  const triggerMultiShootingStars = useCallback(() => {
    const nowElapsed = (performance.now() - startTimeRef.current) / 1000;
    const count = 4 + Math.floor(Math.random() * 3); // 4 to 6 shooting stars in a parallel shower
    const goRight = Math.random() > 0.35;
    const baseStartX = goRight ? 0.03 + Math.random() * 0.18 : 0.79 + Math.random() * 0.18;
    const baseStartY = 0.04 + Math.random() * 0.12;
    const baseTravelX = (0.48 + Math.random() * 0.22) * (goRight ? 1 : -1);
    const baseTravelY = 0.22 + Math.random() * 0.16;

    for (let i = 0; i < count; i++) {
      const delay = i * (0.28 + Math.random() * 0.35);
      const offsetX = (Math.random() - 0.5) * 0.14;
      const offsetY = (Math.random() - 0.5) * 0.1;
      const scaleVariance = 0.92 + Math.random() * 0.18;

      shootingStarsRef.current.push({
        startTime: nowElapsed + delay,
        duration: 3.4 + Math.random() * 1.2,
        startX: baseStartX + offsetX,
        startY: Math.max(0.02, baseStartY + offsetY),
        endX: baseStartX + offsetX + baseTravelX * scaleVariance,
        endY: Math.max(0.05, baseStartY + offsetY + baseTravelY * scaleVariance),
        size: 1.5 + Math.random() * 0.9,
      });
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  // Hide the Show UI eye button and hint after 5 seconds of mouse inactivity on desktop
  useEffect(() => {
    if (!hudHidden) {
      setEyeIdleHidden(false);
      return;
    }

    const isDesktop =
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (!isDesktop) {
      setEyeIdleHidden(false);
      return;
    }

    let idleTimer: ReturnType<typeof setTimeout>;

    const resetIdleTimer = () => {
      setEyeIdleHidden(false);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        setEyeIdleHidden(true);
      }, 5000);
    };

    resetIdleTimer();
    window.addEventListener('mousemove', resetIdleTimer, { passive: true });
    window.addEventListener('mousedown', resetIdleTimer, { passive: true });

    return () => {
      clearTimeout(idleTimer);
      window.removeEventListener('mousemove', resetIdleTimer);
      window.removeEventListener('mousedown', resetIdleTimer);
    };
  }, [hudHidden]);

  // Dynamically update the browser tab favicon to match the current sunset palette
  useEffect(() => {
    const { zenith, lowerMid, horizon, sunCore, silhouette } = config.palette;
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${zenith}" />
            <stop offset="55%" stop-color="${lowerMid}" />
            <stop offset="100%" stop-color="${horizon}" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#sky)" />
        <circle cx="32" cy="40" r="14" fill="${sunCore}" />
        <rect x="0" y="44" width="64" height="20" rx="4" fill="${silhouette}" />
      </svg>
    `.trim();

    const encoded = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = encoded;
  }, [config.palette]);

  // Strip any query params (?seed= or ?s=) on mount so the browser URL stays completely clean
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (window.location.search) {
        const cleanUrl = `${window.location.origin}${window.location.pathname}`;
        window.history.replaceState({}, '', cleanUrl);
      }
    } catch {
      // Ignore history API restrictions in sandboxed iframes
    }
  }, []);

  // Save current sunset (including all manual adjustments) to local storage
  const handleSaveSunset = useCallback(() => {
    const newEntry: SavedSunsetItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: config.name,
      savedAt: Date.now(),
      config: JSON.parse(JSON.stringify(config)),
      preset,
    };
    setSavedSunsets((prev) => {
      const next = [newEntry, ...prev].slice(0, 24);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
    showToast(`Saved "${config.name}"`);
  }, [config, preset, showToast]);

  const handleDeleteSavedSunset = useCallback((id: string) => {
    setSavedSunsets((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleLoadSavedSunset = useCallback(
    (item: SavedSunsetItem) => {
      setPreset(item.preset);
      const cloned: SunsetConfig = JSON.parse(JSON.stringify(item.config));
      snowAccumulationRef.current =
        cloned.atmosphere.snowIntensity === 'snow'
          ? 0.45
          : cloned.atmosphere.snowIntensity === 'flurries'
          ? 0.25
          : 0;
      setConfig(cloned);
      showToast(`Loaded "${item.name}"`);
    },
    [showToast]
  );

  // Copy full-state share URL without mutating the visible browser URL bar
  const handleShareSunset = useCallback(() => {
    const token = encodeSunsetShareToken(config, preset);
    const shareUrl = `${window.location.origin}${window.location.pathname}?s=${token}`;

    const fallbackCopy = () => {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        showToast(`Copied share link for "${config.name}"`);
      } catch {
        showToast('Could not copy link');
      } finally {
        document.body.removeChild(textarea);
      }
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => showToast(`Copied share link for "${config.name}"`))
        .catch(() => fallbackCopy());
    } else {
      fallbackCopy();
    }
  }, [config, preset, showToast]);

  // Generate a fresh random sunset (picks any random mood and highlights it)
  const handleGenerate = useCallback(
    (nextPreset?: MoodPreset, forcedHorizon?: HorizonType) => {
      const allMoods: Exclude<MoodPreset, 'random'>[] = [
        'celestial',
        'golden',
        'vaporwave',
        'arctic',
        'volcanic',
        'pastel',
        'cyberpunk',
        'monsoon',
        'sahara',
        'aurora',
      ];
      const targetPreset =
        nextPreset && nextPreset !== 'random'
          ? nextPreset
          : allMoods[Math.floor(Math.random() * allMoods.length)];
      const generated = generateSunsetConfig(undefined, targetPreset, forcedHorizon);
      snowAccumulationRef.current =
        generated.atmosphere.snowIntensity === 'snow'
          ? 0.45
          : generated.atmosphere.snowIntensity === 'flurries'
          ? 0.25
          : 0;
      setPreset(targetPreset);
      setConfig(generated);
    },
    []
  );

  // Keyboard shortcut: Spacebar to generate new sunset
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'BUTTON'
      ) {
        e.preventDefault();
        handleGenerate();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleGenerate]);

  // Persistent Canvas Resizing & Animation Loop (runs once on mount so canvas never flashes black)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cachedWidth = 0;
    let cachedHeight = 0;

    const updateCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.floor(rect.width * dpr);
      const nextH = Math.floor(rect.height * dpr);

      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      cachedWidth = rect.width;
      cachedHeight = rect.height;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Immediately draw a frame after resize so changing canvas dimensions never leaves a blank frame
      const elapsed = (performance.now() - startTimeRef.current) / 1000;
      renderSunsetToCanvas(
        ctx,
        cachedWidth,
        cachedHeight,
        configRef.current,
        elapsed,
        shootingStarsRef.current,
        snowAccumulationRef.current
      );
    };

    updateCanvasSize();
    const resizeObserver = new ResizeObserver(updateCanvasSize);
    resizeObserver.observe(container);

    const renderLoop = (now: number) => {
      const elapsed = (now - startTimeRef.current) / 1000;
      const dt = Math.min(0.1, (now - lastFrameTimeRef.current) / 1000);
      lastFrameTimeRef.current = now;

      // Update landscape snow accumulation up to a natural max cap based on snowfall & rain
      const { snowIntensity, rainIntensity } = configRef.current.atmosphere;
      if (snowIntensity === 'snow') {
        // Builds up steadily to full snowpack (1.0) over ~22 seconds
        snowAccumulationRef.current = Math.min(1.0, snowAccumulationRef.current + dt * 0.045);
      } else if (snowIntensity === 'flurries') {
        // Light flurries cap out at a modest dusting (0.48)
        if (snowAccumulationRef.current < 0.48) {
          snowAccumulationRef.current = Math.min(0.48, snowAccumulationRef.current + dt * 0.02);
        } else {
          snowAccumulationRef.current = Math.max(0.48, snowAccumulationRef.current - dt * 0.015);
        }
      } else {
        // Gently melts when snowfall is off (faster if raining)
        const meltRate = rainIntensity !== 'none' ? 0.09 : 0.032;
        snowAccumulationRef.current = Math.max(0, snowAccumulationRef.current - dt * meltRate);
      }

      // Prune finished shooting stars
      if (shootingStarsRef.current.length > 0) {
        shootingStarsRef.current = shootingStarsRef.current.filter(
          (star) => elapsed - star.startTime <= star.duration
        );
      }

      // Independent memoryless random (Poisson) processes:
      // 1) Single shooting star: averages once in 10 minutes (rate = 1 / 600s)
      if (shootingStarsRef.current.length === 0 && Math.random() < dt / 300) {
        triggerSingleShootingStar();
      }
      // 2) Multi-star meteor shower: twice as rare, averages once in 20 minutes (rate = 1 / 1200s)
      if (shootingStarsRef.current.length === 0 && Math.random() < dt / 1200) {
        triggerMultiShootingStars();
      }

      if (cachedWidth > 0 && cachedHeight > 0) {
        renderSunsetToCanvas(
          ctx,
          cachedWidth,
          cachedHeight,
          configRef.current,
          elapsed,
          shootingStarsRef.current,
          snowAccumulationRef.current
        );
      }
      animationRef.current = requestAnimationFrame(renderLoop);
    };

    animationRef.current = requestAnimationFrame(renderLoop);

    return () => {
      resizeObserver.disconnect();
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [triggerSingleShootingStar, triggerMultiShootingStars]);

  // Render synchronously whenever config updates so slider & sun drags reflect with zero frame latency
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = container.getBoundingClientRect();
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    renderSunsetToCanvas(
      ctx,
      rect.width,
      rect.height,
      config,
      elapsed,
      shootingStarsRef.current,
      snowAccumulationRef.current
    );
  }, [config]);

  // Interactive Sun Dragging on Canvas
  const updateSunFromPointer = useCallback((clientX: number, clientY: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const nx = Math.max(0.08, Math.min(0.92, (clientX - rect.left) / rect.width));
    const ny = Math.max(0.15, Math.min(0.84, (clientY - rect.top) / rect.height));

    setConfig((prev) => {
      const sunDepth = Math.max(
        0,
        Math.min(1, (ny - (prev.atmosphere.horizonRatio - 0.22)) / 0.28)
      );
      return {
        ...prev,
        sun: { ...prev.sun, x: nx, y: ny },
        atmosphere: {
          ...prev.atmosphere,
          starVisibility: Math.min(1, Math.max(0.06, sunDepth * 0.9)),
        },
      };
    });
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const container = containerRef.current;
    if (!container) return;
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
    hasDraggedRef.current = false;

    const rect = container.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const sx = config.sun.x * rect.width;
    const sy = config.sun.y * rect.height;
    const hitRadius = Math.max(60, Math.min(rect.width, rect.height) * config.sun.radius * 1.8);

    const dist = Math.hypot(px - sx, py - sy);
    if (dist <= hitRadius) {
      isDraggingSunRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingSunRef.current) return;
    if (pointerDownPosRef.current) {
      const moved = Math.hypot(
        e.clientX - pointerDownPosRef.current.x,
        e.clientY - pointerDownPosRef.current.y
      );
      if (moved > 5) {
        hasDraggedRef.current = true;
      }
    }
    updateSunFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    const wasClick = pointerDownPosRef.current !== null && !hasDraggedRef.current;
    isDraggingSunRef.current = false;
    pointerDownPosRef.current = null;
    hasDraggedRef.current = false;

    if (wasClick) {
      handleGenerate();
    }
  };

  // High-Resolution 2K PNG Export
  const handleDownload = () => {
    const offscreen = document.createElement('canvas');
    offscreen.width = 2560;
    offscreen.height = 1440;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    renderSunsetToCanvas(
      ctx,
      offscreen.width,
      offscreen.height,
      config,
      elapsed,
      [],
      snowAccumulationRef.current
    );

    const link = document.createElement('a');
    link.download = `${config.name.toLowerCase().replace(/\s+/g, '-')}-${config.seed}.png`;
    link.href = offscreen.toDataURL('image/png');
    link.click();
    showToast('Exported 2K Wallpaper (2560×1440)');
  };

  const moodOptions: { id: Exclude<MoodPreset, 'random'>; label: string; dot: string }[] = [
    { id: 'golden', label: 'Golden Hour', dot: '#ff9e44' },
    { id: 'arctic', label: 'Arctic Dusk', dot: '#72efdd' },
    { id: 'monsoon', label: 'Monsoon', dot: 'linear-gradient(135deg, #4a6fa5, #f4a261)' },
    { id: 'celestial', label: 'Celestial', dot: 'linear-gradient(135deg, #16214d, #5b3b8c, #f3c683)' },
    { id: 'vaporwave', label: 'Vaporwave', dot: '#ff4da6' },
    { id: 'pastel', label: 'Pastel Dream', dot: '#f7b2bd' },
    { id: 'volcanic', label: 'Volcanic', dot: '#e63946' },
    { id: 'cyberpunk', label: 'Cyberpunk', dot: 'linear-gradient(135deg, #00f5d4, #f72585)' },
    { id: 'sahara', label: 'Sahara', dot: 'linear-gradient(135deg, #e76f51, #f4a261)' },
    { id: 'aurora', label: 'Aurora', dot: 'linear-gradient(135deg, #2ec4b6, #7b2cbf)' },
  ];

  const horizonOptions: { id: HorizonType; label: string; icon: React.ReactNode }[] = [
    { id: 'ocean', label: 'Ocean', icon: <Waves className="w-3.5 h-3.5" /> },
    { id: 'mountains', label: 'Peaks', icon: <Mountain className="w-3.5 h-3.5" /> },
    { id: 'desert', label: 'Dunes', icon: <Sun className="w-3.5 h-3.5" /> },
    { id: 'forest', label: 'Pines', icon: <Trees className="w-3.5 h-3.5" /> },
    { id: 'city', label: 'Skyline', icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: 'islands', label: 'Islands', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'windmills', label: 'Mills', icon: <Fan className="w-3.5 h-3.5" /> },
    { id: 'lighthouse', label: 'Beacon', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'meadow', label: 'Meadow', icon: <Flower2 className="w-3.5 h-3.5" /> },
    { id: 'village', label: 'Village', icon: <Home className="w-3.5 h-3.5" /> },
  ];

  return (
    <div
      ref={containerRef}
      className={`relative w-screen h-screen overflow-hidden bg-slate-950 select-none font-sans text-white ${
        eyeIdleHidden ? 'cursor-none' : ''
      }`}
    >
      {/* Full-Bleed Live Procedural Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={`block w-full h-full touch-none ${
          eyeIdleHidden ? 'cursor-none' : 'cursor-pointer active:cursor-grabbing'
        }`}
      />

      {/* Subtle Atmospheric Film Grain Overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20 mix-blend-overlay"
        style={{
          backgroundImage: `radial-gradient(rgba(255,255,255,0.12) 1px, transparent 0)`,
          backgroundSize: '3px 3px',
        }}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-xs font-medium tracking-wide text-white shadow-2xl animate-fade-in">
          {toastMessage}
        </div>
      )}

      {/* Top Header Bar */}
      {!hudHidden && (
        <header className="absolute top-0 left-0 right-0 p-4 sm:p-6 flex items-start justify-between pointer-events-none z-20">
          <div className="pointer-events-auto">
            <h1 className="text-2xl sm:text-3xl font-light tracking-tight text-white drop-shadow-md">
              {config.name}
            </h1>
            <p className="text-xs text-white/65 mt-0.5 flex items-center gap-2">
              <span className="capitalize">{config.horizonType} Horizon</span>
            </p>
          </div>

          {/* Top Right Action Pills */}
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              onClick={handleSaveSunset}
              title="Save Sunset to Collection"
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-xs font-medium text-white/90 transition active:scale-95 cursor-pointer"
            >
              <Bookmark className="w-4 h-4" />
              <span className="hidden sm:inline">Save</span>
            </button>
            <button
              onClick={handleShareSunset}
              title="Copy Shareable Link (Includes Manual Edits)"
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-xs font-medium text-white/90 transition active:scale-95 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span className="hidden sm:inline">Share</span>
            </button>
            <button
              onClick={handleDownload}
              title="Download 2K Wallpaper"
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-xs font-medium text-white/90 transition active:scale-95 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export 2K</span>
            </button>
            <button
              onClick={() => setHudHidden(true)}
              title="Hide Interface"
              className="p-2.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-white/90 transition active:scale-95 cursor-pointer"
            >
              <EyeOff className="w-4 h-4" />
            </button>
          </div>
        </header>
      )}

      {/* Restore UI Button & Hint beside Eye Icon (shows and hides together with eye icon) */}
      {hudHidden && (
        <div
          className={`absolute top-4 right-4 sm:top-6 sm:right-6 z-30 flex items-center gap-2.5 transition-opacity duration-500 ${
            eyeIdleHidden ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="pointer-events-none px-3.5 py-2 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-xs font-medium text-white/95 tracking-wide shadow-2xl whitespace-nowrap">
            Click the sky to randomize · Drag the sun to move.
          </div>
          <button
            onClick={() => setHudHidden(false)}
            title="Show Interface"
            className="p-2.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-white/90 transition active:scale-95 cursor-pointer shrink-0"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Floating Glassmorphic Studio Drawer */}
      {!hudHidden && (
        <aside className="absolute right-4 sm:right-6 top-24 sm:top-28 w-[calc(100vw-2rem)] sm:w-80 max-h-[calc(100vh-8.5rem)] overflow-y-auto rounded-2xl bg-slate-950/65 backdrop-blur-xl border border-white/15 shadow-2xl p-4 z-20 text-sm">
          <div className="space-y-4">
            {/* Primary Generate Button */}
            <button
              onClick={() => handleGenerate()}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 hover:brightness-110 text-slate-950 font-semibold text-xs tracking-wide shadow-lg shadow-orange-500/25 transition active:scale-95 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>New Sunset</span>
            </button>

            {/* Mood Preset Selector */}
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/55 mb-2">
                Atmosphere Mood
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {moodOptions.map((m) => {
                  const isSelected = preset === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        setPreset(m.id);
                        setConfig((prev) => {
                          const rng = createRng(Math.floor(Math.random() * 1_000_000_000));
                          const { palette } = generateMoodPalette(rng, m.id);
                          return {
                            ...prev,
                            palette,
                          };
                        });
                      }}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition ${
                        isSelected
                          ? 'bg-white/20 border-white/40 text-white'
                          : 'bg-white/5 border-white/10 text-white/65 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ background: m.dot }}
                      />
                      <span className="truncate">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Landscape Selector */}
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/55 mb-2">
                Landscape Silhouette
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {horizonOptions.map((item) => {
                  const active = config.horizonType === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        if (config.horizonType !== item.id) {
                          snowAccumulationRef.current = 0;
                        }
                        setConfig((prev) => ({ ...prev, horizonType: item.id }));
                      }}
                      className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl border text-[10px] font-medium transition ${
                        active
                          ? 'bg-white/20 border-white/40 text-white'
                          : 'bg-white/5 border-white/10 text-white/65 hover:bg-white/10'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sun Elevation Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-white/75 flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-amber-300" /> Sun Elevation
                </span>
                <span className="text-white/50 font-mono">
                  {Math.round((1 - config.sun.y) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.18}
                max={0.82}
                step={0.01}
                value={config.sun.y}
                onChange={(e) => {
                  const ny = parseFloat(e.target.value);
                  setConfig((prev) => ({
                    ...prev,
                    sun: { ...prev.sun, y: ny },
                  }));
                }}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            {/* Sun Horizontal Position Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-white/75">Sun Horizontal Position</span>
                <span className="text-white/50 font-mono">
                  {Math.round(config.sun.x * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.08}
                max={0.92}
                step={0.01}
                value={config.sun.x}
                onChange={(e) => {
                  const nx = parseFloat(e.target.value);
                  setConfig((prev) => ({
                    ...prev,
                    sun: { ...prev.sun, x: nx },
                  }));
                }}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            {/* Sun Scale Slider */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-white/75">Solar Disc Size</span>
                <span className="text-white/50 font-mono">
                  {Math.round(config.sun.radius * 1000)}
                </span>
              </div>
              <input
                type="range"
                min={0.035}
                max={0.14}
                step={0.002}
                value={config.sun.radius}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    sun: { ...prev.sun, radius: parseFloat(e.target.value) },
                  }))
                }
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            {/* Cloud Coverage */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-white/75 flex items-center gap-1.5">
                  <Wind className="w-3.5 h-3.5 text-sky-300" /> Cloud Drift Density
                </span>
                <span className="text-white/50 font-mono">
                  {Math.round(config.atmosphere.cloudDensity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={config.atmosphere.cloudDensity}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    atmosphere: {
                      ...prev.atmosphere,
                      cloudDensity: parseFloat(e.target.value),
                    },
                  }))
                }
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            {/* Starlight Intensity */}
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-white/75 flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5 text-indigo-300" /> Twilight Stars
                </span>
                <span className="text-white/50 font-mono">
                  {Math.round(config.atmosphere.starVisibility * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={config.atmosphere.starVisibility}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    atmosphere: {
                      ...prev.atmosphere,
                      starVisibility: parseFloat(e.target.value),
                    },
                  }))
                }
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>

            {/* Precipitation Selector */}
            <div>
              <label className="text-xs text-white/75 flex items-center gap-1.5 mb-1.5">
                <CloudRain className="w-3.5 h-3.5 text-sky-300" /> Precipitation
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'none', label: 'Off' },
                    { id: 'drizzle', label: 'Drizzle' },
                    { id: 'rain', label: 'Rain' },
                  ] as const
                ).map((opt) => {
                  const active = config.atmosphere.rainIntensity === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          atmosphere: {
                            ...prev.atmosphere,
                            rainIntensity: opt.id,
                          },
                        }))
                      }
                      className={`py-1.5 px-2 rounded-xl border text-xs font-medium transition cursor-pointer ${
                        active
                          ? 'bg-sky-400/25 border-sky-300/50 text-white'
                          : 'bg-white/5 border-white/10 text-white/65 hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Snowfall Selector */}
            <div>
              <label className="text-xs text-white/75 flex items-center gap-1.5 mb-1.5">
                <Snowflake className="w-3.5 h-3.5 text-cyan-200" /> Snowfall
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'none', label: 'Off' },
                    { id: 'flurries', label: 'Flurries' },
                    { id: 'snow', label: 'Snow' },
                  ] as const
                ).map((opt) => {
                  const active = config.atmosphere.snowIntensity === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          atmosphere: {
                            ...prev.atmosphere,
                            snowIntensity: opt.id,
                          },
                        }))
                      }
                      className={`py-1.5 px-2 rounded-xl border text-xs font-medium transition cursor-pointer ${
                        active
                          ? 'bg-cyan-300/25 border-cyan-200/50 text-white'
                          : 'bg-white/5 border-white/10 text-white/65 hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Retro Sun Bands Toggle */}
            <div className="pt-1 flex items-center justify-between">
              <span className="text-xs text-white/75">Atmospheric Sun Bands</span>
              <button
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    sun: { ...prev.sun, hasBands: !prev.sun.hasBands },
                  }))
                }
                className={`w-10 h-5 rounded-full transition p-0.5 cursor-pointer ${
                  config.sun.hasBands ? 'bg-amber-400' : 'bg-white/15'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-slate-950 transition-transform ${
                    config.sun.hasBands ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Saved Sunsets Collection */}
            {savedSunsets.length > 0 && (
              <div className="pt-3 border-t border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] uppercase tracking-wider text-white/55">
                    Saved Sunsets ({savedSunsets.length})
                  </span>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {savedSunsets.map((item) => (
                    <div
                      key={item.id}
                      className="group flex items-center justify-between gap-2 p-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition"
                    >
                      <button
                        onClick={() => handleLoadSavedSunset(item)}
                        className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <span
                          className="w-6 h-6 rounded-lg shrink-0 border border-white/20 shadow-inner"
                          style={{
                            background: `linear-gradient(180deg, ${item.config.palette.zenith} 0%, ${item.config.palette.lowerMid} 55%, ${item.config.palette.horizon} 100%)`,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-white truncate">
                            {item.name}
                          </div>
                          <div className="text-[10px] text-white/50 capitalize">
                            {item.config.horizonType}
                          </div>
                        </div>
                      </button>
                      <button
                        onClick={() => handleDeleteSavedSunset(item.id)}
                        title="Remove saved sunset"
                        className="p-1.5 rounded-lg text-white/40 hover:text-rose-400 hover:bg-white/5 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}