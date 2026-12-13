import type { SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { getSceneScale } from './layout';

export function drawMountainHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  sunY: number,
  sunR: number,
  palette: SunsetPalette,
  rng: () => number,
  time: number,
  snowAccumulation: number
): void {
  const scale = getSceneScale(width, height);
  const totalH = height - horizonY;
  const lakeY = horizonY + totalH * 0.68;
  const lakeH = height - lakeY;

  // Opaque lower backdrop so deep valleys never expose transparent pixels on 2K PNG export
  const baseBg = ctx.createLinearGradient(0, horizonY - 2, 0, height);
  baseBg.addColorStop(0, palette.lowerMid);
  baseBg.addColorStop(0.5, palette.silhouetteHighlight);
  baseBg.addColorStop(1, palette.silhouette);
  ctx.fillStyle = baseBg;
  ctx.fillRect(0, horizonY - 2, width, totalH + 4);

  const drawAlpineRange = (
    baseY: number,
    maxPeakH: number,
    cycles: number,
    bodyColor: string,
    rimAlpha: number,
    snowCapDepth: number
  ): { x: number; y: number }[] => {
    const p1 = rng() * 50;
    const p2 = rng() * 50;
    const p3 = rng() * 50;
    const pts: { x: number; y: number; snowBottom?: number }[] = [];
    const segs = 108;

    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const x = u * width;
      // Crisp 2D angular peaks normalized to viewport width (identical silhouette at 1280px & 2K)
      const t1 = 1 - Math.abs(((u * cycles + p1) % 2) - 1);
      const t2 = 1 - Math.abs(((u * cycles * 2.15 + p2) % 2) - 1);
      // Gentle macro height variation so peaks aren't uniformly tall
      const macro = 0.66 + 0.34 * (1 - Math.abs(((u * 1.45 + p3) % 2) - 1));
      const ridge = Math.pow(t1 * 0.72 + t2 * 0.28, 1.35) * maxPeakH * macro;
      pts.push({ x, y: baseY - ridge });
    }

    // Pure flat 2D layered silhouette fill
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(0, height);
    pts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Heavy snowpack drapes cleanly over upper 2D alpine ridges & tapers in valleys
    if (snowAccumulation > 0.01 && snowCapDepth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, height);
      pts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.clip();

      const drapeDepth = snowCapDepth * scale * snowAccumulation;
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const elevationRatio = Math.max(0.25, (baseY - pt.y) / Math.max(1, maxPeakH));
        const localDepth = drapeDepth * (0.42 + elevationRatio * 0.88);
        if (idx === 0) ctx.moveTo(pt.x, pt.y - 2);
        else ctx.lineTo(pt.x, pt.y - 2);
        pt.snowBottom = pt.y + localDepth;
      });
      for (let i = pts.length - 1; i >= 0; i--) {
        const pt = pts[i];
        ctx.lineTo(pt.x, pt.snowBottom ?? pt.y + drapeDepth);
      }
      ctx.closePath();

      const snowGrad = ctx.createLinearGradient(0, baseY - maxPeakH, 0, baseY + 12 * scale);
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

    // Crisp 2D sunlit ridge outline
    if (rimAlpha > 0) {
      ctx.strokeStyle = hexToRgba(palette.sunCore, rimAlpha);
      ctx.lineWidth = 1.6 * scale;
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
    }

    return pts;
  };

  // Range 1 — Distant 2D Alpine Peaks
  drawAlpineRange(
    horizonY + 6 * scale,
    height * 0.25,
    5.4,
    hexToRgba(palette.lowerMid, 0.62),
    0.35,
    18
  );

  // Seamless Drifting Valley Mist 1 (continuous phase — no wrap snap)
  const mist1Y = horizonY + 4 * scale;
  const mistGrad1 = ctx.createLinearGradient(0, mist1Y - 18 * scale, 0, mist1Y + 26 * scale);
  mistGrad1.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad1.addColorStop(0.5, hexToRgba(palette.horizon, 0.28));
  mistGrad1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad1;
  ctx.beginPath();
  ctx.moveTo(0, mist1Y + 26 * scale);
  for (let i = 0; i <= 48; i++) {
    const u = i / 48;
    const wy = mist1Y + Math.sin(u * Math.PI * 5 + time * 0.22) * 8 * scale;
    ctx.lineTo(u * width, wy - 10 * scale);
  }
  ctx.lineTo(width, mist1Y + 26 * scale);
  ctx.closePath();
  ctx.fill();

  // Range 2 — Mid-Ground 2D Alpine Peaks
  const midPts = drawAlpineRange(
    horizonY + 28 * scale,
    height * 0.22,
    7.0,
    palette.silhouetteHighlight,
    0.22,
    24
  );

  // Soft Valley Mist 2
  const mist2Y = horizonY + 34 * scale;
  const mistGrad2 = ctx.createLinearGradient(0, mist2Y - 12 * scale, 0, mist2Y + 24 * scale);
  mistGrad2.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad2.addColorStop(0.5, hexToRgba(palette.sunHalo, 0.2));
  mistGrad2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad2;
  ctx.fillRect(0, mist2Y - 12 * scale, width, 36 * scale);

  // Range 3 — Dark Foreground 2D Foothills
  drawAlpineRange(horizonY + 54 * scale, height * 0.14, 9.2, palette.silhouette, 0, 22);

  // Foreground 2D Alpine Lake (lakeY = horizonY + 0.68 * totalH, snow-free; matches weather.ts)
  if (lakeY < height - 14) {
    const lakeGrad = ctx.createLinearGradient(0, lakeY, 0, height);
    lakeGrad.addColorStop(0, palette.waterTint);
    lakeGrad.addColorStop(1, palette.silhouette);
    ctx.fillStyle = lakeGrad;
    ctx.fillRect(0, lakeY, width, lakeH + 2);

    // Subtle flat 2D inverted mountain silhouette reflection in the calm lake
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, lakeY, width, lakeH);
    ctx.clip();

    ctx.fillStyle = hexToRgba(palette.silhouette, 0.34);
    ctx.beginPath();
    ctx.moveTo(0, lakeY);
    midPts.forEach((pt) => {
      const aboveLake = Math.max(0, lakeY - pt.y);
      ctx.lineTo(pt.x, lakeY + aboveLake * 0.36);
    });
    ctx.lineTo(width, lakeY);
    ctx.closePath();
    ctx.fill();

    // Smooth sun-aware horizontal lake shimmer lines
    const sunBelowHorizon = Math.max(0, (sunY - horizonY) / Math.max(1, sunR));
    const reflectionStrength = Math.max(0.18, 1 - sunBelowHorizon * 0.75);
    const shimmerRows = 12;
    for (let i = 0; i < shimmerRows; i++) {
      const t = i / shimmerRows;
      const gy = lakeY + 2 + t * (lakeH - 4);
      const halfW = (20 + t * 44) * scale;
      const gx = sunX + Math.sin(time * 1.8 + i * 1.1) * 10 * scale;
      const alpha = (1 - t * 0.45) * 0.34 * reflectionStrength;

      const sGrad = ctx.createLinearGradient(gx - halfW, gy, gx + halfW, gy);
      sGrad.addColorStop(0, 'rgba(0,0,0,0)');
      sGrad.addColorStop(0.5, hexToRgba(palette.sunHalo, alpha));
      sGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sGrad;
      ctx.fillRect(gx - halfW, gy, halfW * 2, Math.max(1.4, 1.8 * scale));
    }
    ctx.restore();
  }
}
