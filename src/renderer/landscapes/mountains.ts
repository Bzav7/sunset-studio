import type { SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';

export function drawMountainHorizon(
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
    const pts: { x: number; y: number; snowBottom?: number }[] = [];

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
        pt.snowBottom = pt.y + localDepth;
      });
      for (let i = pts.length - 1; i >= 0; i--) {
        const pt = pts[i];
        ctx.lineTo(pt.x, pt.snowBottom ?? pt.y + drapeDepth);
      }
      ctx.closePath();

      const snowGrad = ctx.createLinearGradient(0, baseY - maxPeakH, 0, baseY + 12);
      snowGrad.addColorStop(
        0,
        `rgba(255, 253, 250, ${0.92 * Math.min(1, snowAccumulation * 1.4)})`
      );
      snowGrad.addColorStop(
        0.55,
        hexToRgba(palette.sunCore, 0.78 * Math.min(1, snowAccumulation * 1.3))
      );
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
