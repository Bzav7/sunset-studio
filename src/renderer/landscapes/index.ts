import type { HorizonType, SunsetPalette } from '../../types/sunset';
import { drawCanyonHorizon } from './canyon';
import { drawCastleHorizon } from './castle';
import { drawCityHorizon } from './city';
import { drawDesertHorizon } from './desert';
import { drawFjordHorizon } from './fjord';
import { drawForestHorizon } from './forest';
import { drawIslandsHorizon } from './islands';
import { drawLighthouseHorizon } from './lighthouse';
import { drawMeadowHorizon } from './meadow';
import { drawMountainHorizon } from './mountains';
import { drawObservatoryHorizon } from './observatory';
import { drawOceanHorizon } from './ocean';
import { drawPierHorizon } from './pier';
import { drawRuinsHorizon } from './ruins';
import { drawSavannaHorizon } from './savanna';
import { drawShrineHorizon } from './shrine';
import { drawViaductHorizon } from './viaduct';
import { drawVillageHorizon } from './village';
import { drawVolcanoHorizon } from './volcano';
import { drawWindmillsHorizon } from './windmills';

export interface LandscapeRenderParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  horizonY: number;
  sunX: number;
  sunY: number;
  sunR: number;
  palette: SunsetPalette;
  rng: () => number;
  timeSeconds: number;
  snowAccumulation: number;
}

export function drawHorizonLandscape(
  horizonType: HorizonType,
  params: LandscapeRenderParams
): void {
  const {
    ctx,
    width,
    height,
    horizonY,
    sunX,
    sunY,
    sunR,
    palette,
    rng,
    timeSeconds,
    snowAccumulation,
  } = params;

  switch (horizonType) {
    case 'ocean':
      // Open ocean water & wet tidal surf do not retain snow accumulation
      drawOceanHorizon(ctx, width, height, horizonY, sunX, sunY, sunR, palette, timeSeconds);
      break;
    case 'mountains':
      drawMountainHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        sunY,
        sunR,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'desert':
      drawDesertHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'city':
      drawCityHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        sunY,
        sunR,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'forest':
      drawForestHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'islands':
      drawIslandsHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        sunY,
        sunR,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'windmills':
      drawWindmillsHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        sunY,
        sunR,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'lighthouse':
      drawLighthouseHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        sunY,
        sunR,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'meadow':
      drawMeadowHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'village':
      drawVillageHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'shrine':
      drawShrineHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        sunY,
        sunR,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'canyon':
      drawCanyonHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'fjord':
      drawFjordHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        sunY,
        sunR,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'savanna':
      drawSavannaHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'pier':
      drawPierHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        sunY,
        sunR,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'viaduct':
      drawViaductHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        sunY,
        sunR,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'observatory':
      drawObservatoryHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'volcano':
      drawVolcanoHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        sunY,
        sunR,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'castle':
      drawCastleHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        sunY,
        sunR,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    case 'ruins':
      drawRuinsHorizon(
        ctx,
        width,
        height,
        horizonY,
        sunX,
        palette,
        rng,
        timeSeconds,
        snowAccumulation
      );
      break;
    default: {
      const _exhaustive: never = horizonType;
      return _exhaustive;
    }
  }
}
