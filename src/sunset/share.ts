import { HORIZON_TYPES, VALID_MOOD_PRESETS } from '../constants/presets';
import type { HorizonType, MoodPreset, SharePayload, SunsetConfig } from '../types/sunset';
import { generateSunsetConfig } from './generator';

export function encodeSunsetShareToken(config: SunsetConfig, preset: MoodPreset): string {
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

export function decodeSunsetShareToken(
  token: string
): { config: SunsetConfig; preset: MoodPreset } | null {
  try {
    const padded = token.replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(padded);
    const data = JSON.parse(json) as Partial<SharePayload>;
    if (data.v !== 1 || typeof data.s !== 'number') return null;

    const preset: MoodPreset = VALID_MOOD_PRESETS.includes(data.p as MoodPreset)
      ? (data.p as MoodPreset)
      : 'random';
    const horizon: HorizonType | undefined = HORIZON_TYPES.includes(data.h as HorizonType)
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

export function loadInitialSunsetState(): { config: SunsetConfig; preset: MoodPreset } {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('s');
    if (token) {
      const decoded = decodeSunsetShareToken(token);
      if (decoded) {
        return decoded;
      }
    }

    const rawSeed = params.get('seed');
    if (rawSeed && !Number.isNaN(Number(rawSeed))) {
      return {
        config: generateSunsetConfig(Number(rawSeed)),
        preset: 'random',
      };
    }
  }

  return {
    config: generateSunsetConfig(),
    preset: 'random',
  };
}
