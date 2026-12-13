import { HORIZON_TYPES } from '../constants/presets';
import type {
  Bird,
  CloudLayer,
  HorizonType,
  MoodPreset,
  RainDrop,
  RainIntensity,
  SnowflakeParticle,
  SnowIntensity,
  Star,
  SunsetConfig,
} from '../types/sunset';
import { createRng } from '../utils/prng';
import { generateSunsetName } from './nameGenerator';
import { generateMoodPalette } from './palettes';

export function getInitialSnowAccumulation(snowIntensity: SnowIntensity): number {
  if (snowIntensity === 'snow') return 0.45;
  if (snowIntensity === 'flurries') return 0.25;
  return 0;
}

export function generateSunsetConfig(
  seedInput?: number,
  preset: MoodPreset = 'random',
  forcedHorizon?: HorizonType
): SunsetConfig {
  const seed = seedInput ?? Math.floor(Math.random() * 1_000_000_000);
  const rng = createRng(seed);

  const { palette, effectivePreset } = generateMoodPalette(rng, preset);

  const horizonType =
    forcedHorizon ?? HORIZON_TYPES[Math.floor(rng() * HORIZON_TYPES.length)];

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
