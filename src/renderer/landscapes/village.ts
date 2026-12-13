import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { drawSnowCapOnCurve } from '../snowCap';

export function drawVillageHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  palette: SunsetPalette,
  rng: () => number,
  time: number,
  snowAccumulation: number
): void {
  const distantHillPts: Point[] = [];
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
  const townHillPts: Point[] = [];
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
        const puffT = (time * 0.35 + s * 0.33 + idx) % 1;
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
