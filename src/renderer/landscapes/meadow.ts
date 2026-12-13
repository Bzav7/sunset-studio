import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { drawSnowCapOnCurve } from '../snowCap';

export function drawMeadowHorizon(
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
  const hillLayers = [
    { amp: 24, freq: 0.0028, offsetY: -4, color: hexToRgba(palette.lowerMid, 0.58), snowDepth: 8 },
    { amp: 32, freq: 0.0036, offsetY: 22, color: palette.silhouetteHighlight, snowDepth: 12 },
    { amp: 26, freq: 0.0048, offsetY: 52, color: palette.silhouette, snowDepth: 16 },
  ];

  hillLayers.forEach((layer, idx) => {
    const phase = rng() * Math.PI * 2;
    const pts: Point[] = [];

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
