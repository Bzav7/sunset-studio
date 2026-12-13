import type { ShootingStar, SunsetConfig } from '../types/sunset';
import { createRng } from '../utils/prng';
import { drawHorizonLandscape } from './landscapes';
import { drawSkyAndAtmosphere } from './sky';
import { drawSunsetRain, drawSunsetSnow } from './weather';

export function renderSunsetToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: SunsetConfig,
  timeSeconds: number,
  shootingStars: ShootingStar[] = [],
  snowAccumulation = 0
): void {
  const { palette, sun, atmosphere, horizonType } = config;
  const horizonY = height * atmosphere.horizonRatio;
  const sunX = width * sun.x;
  const sunY = height * sun.y;
  const sunR = Math.min(width, height) * sun.radius;

  ctx.clearRect(0, 0, width, height);

  // 1-7. Sky, stars, shooting stars, sun halos & disc, drifting clouds, haze, birds
  drawSkyAndAtmosphere(
    ctx,
    width,
    height,
    horizonY,
    sunX,
    sunY,
    sunR,
    config,
    timeSeconds,
    shootingStars
  );

  // 8. Foreground / Landscape & Water Reflections (with landscape-aware snow accumulation)
  const terrainRng = createRng(config.terrainSeed);
  drawHorizonLandscape(horizonType, {
    ctx,
    width,
    height,
    horizonY,
    sunX,
    sunY,
    sunR,
    palette,
    rng: terrainRng,
    timeSeconds,
    snowAccumulation,
  });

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
