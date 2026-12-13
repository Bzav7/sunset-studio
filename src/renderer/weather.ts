import type {
  HorizonType,
  RainDrop,
  RainIntensity,
  SnowflakeParticle,
  SnowIntensity,
  SunsetPalette,
} from '../types/sunset';
import { hexToRgba } from '../utils/color';
import {
  CASTLE_LAYOUT,
  FJORD_LAYOUT,
  isFeatureOnLeft,
  PIER_LAYOUT,
  VIADUCT_LAYOUT,
  VOLCANO_LAYOUT,
} from './landscapes/layout';

const DRY_HORIZONS: ReadonlySet<HorizonType> = new Set<HorizonType>([
  'desert',
  'forest',
  'canyon',
  'savanna',
  'observatory',
  'ruins',
]);

export function drawSunsetRain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  horizonType: HorizonType,
  palette: SunsetPalette,
  rainDrops: RainDrop[],
  intensity: Exclude<RainIntensity, 'none'>,
  time: number
): void {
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
  // - dry scenes (desert, forest, canyon, savanna, observatory, ruins): no ripples
  // - mountains: only on the foreground alpine lake (never on mountain slopes)
  // - city & windmills & castle: only in the harbor/canal/lake water (castle excludes rocky bluff)
  // - volcano & viaduct: only on the caldera bay / gorge river
  // - lighthouse, islands, fjord, pier: only on water (excluding cliffs, promontories, pier deck)
  // - meadow & village: only in the dark foreground zone close to viewer
  const hasRipples = !DRY_HORIZONS.has(horizonType);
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
    } else if (horizonType === 'castle') {
      rippleMinY = horizonY + (height - horizonY) * CASTLE_LAYOUT.waterRatio + 6;
      rippleMaxY = height - 6;
    } else if (horizonType === 'volcano') {
      rippleMinY = horizonY + (height - horizonY) * VOLCANO_LAYOUT.waterRatio + 6;
      rippleMaxY = height - 6;
    } else if (horizonType === 'viaduct') {
      rippleMinY = horizonY + (height - horizonY) * VIADUCT_LAYOUT.riverRatio + 4;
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

        // Exclude sheer framing fjord cliff walls in 'fjord'
        if (horizonType === 'fjord') {
          const onLeft = isFeatureOnLeft(sunX, width);
          const leftCliffW =
            width *
            (onLeft ? FJORD_LAYOUT.tallCliffWidthRatio : FJORD_LAYOUT.shortCliffWidthRatio);
          const rightCliffW =
            width *
            (onLeft ? FJORD_LAYOUT.shortCliffWidthRatio : FJORD_LAYOUT.tallCliffWidthRatio);
          if (rx < leftCliffW + 8 || rx > width - rightCliffW - 8) {
            continue;
          }
        }

        // Exclude solid wooden pier deck strip in 'pier' so ripples stay on ocean/surf
        if (horizonType === 'pier') {
          const onLeft = isFeatureOnLeft(sunX, width);
          const pierLen = width * PIER_LAYOUT.lengthRatio;
          const deckY = horizonY + (height - horizonY) * PIER_LAYOUT.deckRatio;
          const inPierX = onLeft ? rx < pierLen + 6 : rx > width - pierLen - 6;
          if (inPierX && ry > deckY - 12 && ry < deckY + 12) {
            continue;
          }
        }

        // Exclude rocky castle bluff in 'castle' so ripples stay on lake water
        if (horizonType === 'castle') {
          const onLeft = isFeatureOnLeft(sunX, width);
          const bluffW = width * CASTLE_LAYOUT.bluffWidthRatio;
          if ((onLeft && rx < bluffW + 8) || (!onLeft && rx > width - bluffW - 8)) {
            continue;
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

export function drawSunsetSnow(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  palette: SunsetPalette,
  snowflakes: SnowflakeParticle[],
  intensity: Exclude<SnowIntensity, 'none'>,
  time: number
): void {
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
