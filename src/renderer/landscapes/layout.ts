// Shared deterministic layout constants and helpers used by both landscape renderers
// and landscape-aware rain ripples in weather.ts so water/cliff boundaries stay in sync.

export function isFeatureOnLeft(sunX: number, width: number): boolean {
  return sunX > width * 0.5;
}

export function getSceneScale(width: number, height: number): number {
  return Math.max(0.55, Math.min(width / 1150, height / 680));
}

export const FJORD_LAYOUT = {
  tallCliffWidthRatio: 0.24,
  shortCliffWidthRatio: 0.18,
} as const;

export const PIER_LAYOUT = {
  lengthRatio: 0.42,
  deckRatio: 0.34,
} as const;

export const VIADUCT_LAYOUT = {
  riverRatio: 0.62,
  deckRatio: 0.08,
} as const;

export const VOLCANO_LAYOUT = {
  waterRatio: 0.36,
} as const;

export const CASTLE_LAYOUT = {
  waterRatio: 0.34,
  bluffWidthRatio: 0.38,
} as const;
