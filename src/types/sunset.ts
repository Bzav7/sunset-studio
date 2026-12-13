export type HorizonType =
  | 'ocean'
  | 'mountains'
  | 'desert'
  | 'city'
  | 'forest'
  | 'islands'
  | 'windmills'
  | 'lighthouse'
  | 'meadow'
  | 'village'
  | 'shrine'
  | 'canyon'
  | 'fjord'
  | 'savanna'
  | 'pier'
  | 'viaduct'
  | 'observatory'
  | 'volcano'
  | 'castle'
  | 'ruins';

export type MoodPreset =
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

export type ConcreteMoodPreset = Exclude<MoodPreset, 'random'>;

export type RainIntensity = 'none' | 'drizzle' | 'rain';
export type SnowIntensity = 'none' | 'flurries' | 'snow';

export interface Point {
  x: number;
  y: number;
}

export interface CloudLayer {
  yRatio: number;
  speed: number;
  amplitude: number;
  frequency: number;
  phase: number;
  opacity: number;
  thickness: number;
  seed: number;
}

export interface Star {
  x: number;
  y: number;
  size: number;
  twinkleSpeed: number;
  phase: number;
}

export interface Bird {
  x: number;
  y: number;
  speed: number;
  wingPhase: number;
  scale: number;
}

export interface ShootingStar {
  startTime: number;
  duration: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  size: number;
}

export interface RainDrop {
  x: number;
  y: number;
  speed: number;
  length: number;
  opacity: number;
  depth: number;
}

export interface SnowflakeParticle {
  x: number;
  y: number;
  size: number;
  speed: number;
  driftPhase: number;
  driftAmp: number;
  opacity: number;
  depth: number;
}

export interface SunsetPalette {
  zenith: string;
  upperMid: string;
  lowerMid: string;
  horizon: string;
  sunCore: string;
  sunHalo: string;
  silhouette: string;
  silhouetteHighlight: string;
  waterTint: string;
}

export interface SunsetSun {
  x: number; // 0.15 to 0.85
  y: number; // 0.25 to 0.78 (relative to height, horizon is ~0.72)
  radius: number; // 0.04 to 0.14 (relative to min dimension)
  glowIntensity: number; // 0.2 to 1.0
  hasBands: boolean; // Synthwave/haze bands across sun
}

export interface SunsetAtmosphere {
  horizonRatio: number; // 0.62 to 0.80
  cloudDensity: number; // 0 to 1
  starVisibility: number; // 0 to 1
  haze: number; // 0 to 1
  grain: number; // 0 to 0.25
  rainIntensity: RainIntensity;
  snowIntensity: SnowIntensity;
}

export interface SunsetConfig {
  id: string;
  name: string;
  seed: number;
  palette: SunsetPalette;
  sun: SunsetSun;
  atmosphere: SunsetAtmosphere;
  horizonType: HorizonType;
  terrainSeed: number;
  clouds: CloudLayer[];
  stars: Star[];
  birds: Bird[];
  rainDrops: RainDrop[];
  snowflakes: SnowflakeParticle[];
}

export interface SharePayload {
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

export interface SavedSunsetItem {
  id: string;
  name: string;
  savedAt: number;
  config: SunsetConfig;
  preset: MoodPreset;
}
