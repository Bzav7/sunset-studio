import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { FJORD_LAYOUT, getSceneScale, isFeatureOnLeft } from './layout';

export function drawFjordHorizon(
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
  const waterH = height - horizonY;
  const onLeft = isFeatureOnLeft(sunX, width);

  const leftCliffW =
    width * (onLeft ? FJORD_LAYOUT.tallCliffWidthRatio : FJORD_LAYOUT.shortCliffWidthRatio);
  const rightCliffW =
    width * (onLeft ? FJORD_LAYOUT.shortCliffWidthRatio : FJORD_LAYOUT.tallCliffWidthRatio);

  // 1. Deep Glacial Fjord Water (opaque horizonY..height, stays snow-free)
  const waterGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  waterGrad.addColorStop(0, palette.lowerMid);
  waterGrad.addColorStop(0.24, palette.waterTint);
  waterGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, horizonY - 1, width, waterH + 2);

  // Crisp vertical sun reflection path down the fjord channel
  const sunBelowHorizon = Math.max(0, (sunY - horizonY) / Math.max(1, sunR));
  const reflectionStrength = Math.max(0.18, 1 - sunBelowHorizon * 0.75);
  const rows = 26;
  for (let i = 0; i < rows; i++) {
    const t = i / rows;
    const ry = horizonY + Math.pow(t, 1.25) * waterH;
    const spread = sunR * (0.4 + t * 1.45);
    const wave = Math.sin(t * 18 - time * 1.6) * (3 + t * 8) * scale;
    const w = spread * (0.68 + 0.32 * Math.sin(t * 30 + time * 2.4));
    const alpha = (1 - t * 0.55) * 0.54 * reflectionStrength;

    const grad = ctx.createLinearGradient(sunX + wave - w, ry, sunX + wave + w, ry);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.35, hexToRgba(palette.sunHalo, alpha * 0.65));
    grad.addColorStop(0.5, hexToRgba(palette.sunCore, alpha));
    grad.addColorStop(0.65, hexToRgba(palette.sunHalo, alpha * 0.65));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sunX + wave - w, ry, w * 2, Math.max(1.4, (waterH / rows) * 0.8));
  }

  // 2. Distant Misty Nordic Mountain Headlands across the far horizon
  const drawHeadland = (baseY: number, peakH: number, color: string, snowH: number) => {
    const phase1 = rng() * 20;
    const phase2 = rng() * 20;
    const pts: Point[] = [];
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * width;
      const t1 = 1 - Math.abs(((i * 0.16 + phase1) % 2) - 1);
      const t2 = 1 - Math.abs(((i * 0.34 + phase2) % 2) - 1);
      // Dip slightly in the center channel so the fjord opens toward the sunset
      const channelDip = 0.45 + 0.55 * Math.min(1, Math.abs(i / steps - 0.5) * 2.2);
      const ridge = Math.pow(t1 * 0.68 + t2 * 0.32, 1.3) * peakH * channelDip;
      pts.push({ x, y: baseY - ridge });
    }

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(0, baseY + 6);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(width, baseY + 6);
      ctx.closePath();
    };

    ctx.fillStyle = color;
    trace();
    ctx.fill();

    if (snowAccumulation > 0.01) {
      ctx.save();
      trace();
      ctx.clip();
      const depth = snowH * snowAccumulation;
      ctx.beginPath();
      pts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y - 2);
        else ctx.lineTo(p.x, p.y - 2);
      });
      for (let i = pts.length - 1; i >= 0; i--) {
        ctx.lineTo(pts[i].x, pts[i].y + depth);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(255, 253, 250, ${0.78 * snowAccumulation})`;
      ctx.fill();
      ctx.restore();
    }
  };

  drawHeadland(horizonY + 2, height * 0.15, hexToRgba(palette.lowerMid, 0.56), 10 * scale);
  drawHeadland(horizonY + 5, height * 0.095, palette.silhouetteHighlight, 9 * scale);

  // 3. Slow-Drifting Angular Icebergs inside the open fjord channel
  const channelLeft = leftCliffW + 18 * scale;
  const channelRight = width - rightCliffW - 18 * scale;
  const channelW = Math.max(80 * scale, channelRight - channelLeft);

  const icebergs = [
    { baseFrac: 0.2, yRatio: 0.22, w: 46, h: 24, driftAmp: 0.035, speed: 0.14 },
    { baseFrac: 0.56, yRatio: 0.42, w: 68, h: 36, driftAmp: 0.04, speed: 0.11 },
    { baseFrac: 0.78, yRatio: 0.64, w: 84, h: 42, driftAmp: 0.032, speed: 0.09 },
    { baseFrac: 0.34, yRatio: 0.78, w: 96, h: 46, driftAmp: 0.028, speed: 0.08 },
  ];

  icebergs.forEach((berg, idx) => {
    const bw = berg.w * scale;
    const bh = berg.h * scale;
    const drift = Math.sin(time * berg.speed + idx * 1.8) * channelW * berg.driftAmp;
    const bx = Math.max(
      channelLeft + bw * 0.55,
      Math.min(channelRight - bw * 0.55, channelLeft + berg.baseFrac * channelW + drift)
    );
    const bob = Math.sin(time * 1.3 + idx * 2.2) * 1.4 * scale;
    const by = horizonY + waterH * berg.yRatio + bob;

    const peakOffset = (idx % 2 === 0 ? -0.14 : 0.16) * bw;
    const shoulderX = (idx % 2 === 0 ? 0.28 : -0.26) * bw;

    const traceBerg = () => {
      ctx.beginPath();
      ctx.moveTo(bx - bw * 0.5, by);
      ctx.lineTo(bx - bw * 0.34, by - bh * 0.55);
      ctx.lineTo(bx + peakOffset, by - bh);
      ctx.lineTo(bx + shoulderX, by - bh * 0.62);
      ctx.lineTo(bx + bw * 0.5, by);
      ctx.closePath();
    };

    // Subtle inverted reflection in polar water
    ctx.save();
    ctx.translate(0, by * 2);
    ctx.scale(1, -0.52);
    traceBerg();
    ctx.fillStyle = hexToRgba(palette.silhouette, 0.34);
    ctx.fill();
    ctx.restore();

    // Base iceberg silhouette
    traceBerg();
    ctx.fillStyle = palette.silhouetteHighlight;
    ctx.fill();

    // Sun-lit crystalline facet facing sunX
    const sunIsRight = sunX >= bx;
    ctx.beginPath();
    ctx.moveTo(bx + peakOffset, by - bh);
    if (sunIsRight) {
      ctx.lineTo(bx + shoulderX, by - bh * 0.62);
      ctx.lineTo(bx + bw * 0.5, by);
      ctx.lineTo(bx + peakOffset * 0.4, by);
    } else {
      ctx.lineTo(bx - bw * 0.34, by - bh * 0.55);
      ctx.lineTo(bx - bw * 0.5, by);
      ctx.lineTo(bx + peakOffset * 0.4, by);
    }
    ctx.closePath();
    const facetGrad = ctx.createLinearGradient(0, by - bh, 0, by);
    facetGrad.addColorStop(0, hexToRgba(palette.sunCore, 0.52));
    facetGrad.addColorStop(0.65, hexToRgba(palette.horizon, 0.32));
    facetGrad.addColorStop(1, hexToRgba(palette.lowerMid, 0.18));
    ctx.fillStyle = facetGrad;
    ctx.fill();

    // Silhouette-clipped fresh snow pack on iceberg upper ridges
    if (snowAccumulation > 0.01) {
      ctx.save();
      traceBerg();
      ctx.clip();
      const capH = bh * (0.28 + snowAccumulation * 0.28);
      ctx.fillStyle = `rgba(255, 253, 250, ${0.88 * snowAccumulation})`;
      ctx.fillRect(bx - bw * 0.55, by - bh - 2, bw * 1.1, capH);
      ctx.restore();
    }

    // Fine waterline glint along iceberg base
    ctx.strokeStyle = hexToRgba(palette.sunCore, 0.38 * reflectionStrength);
    ctx.lineWidth = 1.1 * scale;
    ctx.beginPath();
    ctx.moveTo(bx - bw * 0.52, by + 0.5);
    ctx.lineTo(bx + bw * 0.52, by + 0.5);
    ctx.stroke();
  });

  // 4. Cold Waterline Mist skimming the fjord surface
  const mistShift = Math.sin(time * 0.32) * 22 * scale;
  const mistY = horizonY + waterH * 0.12;
  const mistGrad = ctx.createLinearGradient(0, mistY - 14 * scale, 0, mistY + 18 * scale);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(0.5, hexToRgba(palette.horizon, 0.22));
  mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad;
  ctx.beginPath();
  ctx.moveTo(0, mistY + 18 * scale);
  for (let i = 0; i <= 32; i++) {
    const x = (i / 32) * width;
    const y = mistY + Math.sin(i * 0.45 + mistShift * 0.03) * 5 * scale;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, mistY + 18 * scale);
  ctx.closePath();
  ctx.fill();

  // 5. Towering Sheer Framing Fjord Cliff Walls (deterministic widths matching weather.ts)
  const drawSheerCliff = (side: 'left' | 'right', cliffW: number, cliffH: number) => {
    const topY = horizonY - cliffH;
    const isLeft = side === 'left';

    const pts: Point[] = isLeft
      ? [
          { x: -4, y: topY },
          { x: cliffW * 0.48, y: topY + cliffH * 0.06 },
          { x: cliffW * 0.64, y: topY + cliffH * 0.38 },
          { x: cliffW * 0.82, y: topY + cliffH * 0.44 },
          { x: cliffW * 0.94, y: horizonY + waterH * 0.32 },
          { x: cliffW, y: height + 2 },
        ]
      : [
          { x: width + 4, y: topY },
          { x: width - cliffW * 0.48, y: topY + cliffH * 0.06 },
          { x: width - cliffW * 0.64, y: topY + cliffH * 0.38 },
          { x: width - cliffW * 0.82, y: topY + cliffH * 0.44 },
          { x: width - cliffW * 0.94, y: horizonY + waterH * 0.32 },
          { x: width - cliffW, y: height + 2 },
        ];

    const traceCliff = () => {
      ctx.beginPath();
      ctx.moveTo(isLeft ? -4 : width + 4, height + 2);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.closePath();
    };

    ctx.fillStyle = palette.silhouette;
    traceCliff();
    ctx.fill();

    // Rim highlight on the sun-facing vertical rock face
    ctx.strokeStyle = hexToRgba(palette.sunHalo, 0.24);
    ctx.lineWidth = 1.5 * scale;
    ctx.beginPath();
    ctx.moveTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.lineTo(pts[4].x, pts[4].y);
    ctx.stroke();

    // Silhouette-clipped heavy snowpack on upper plateau & horizontal step shelf
    if (snowAccumulation > 0.01) {
      ctx.save();
      traceCliff();
      ctx.clip();

      const plateauDepth = (12 + cliffH * 0.14) * snowAccumulation;
      const cliffSnowGrad = ctx.createLinearGradient(0, topY, 0, topY + plateauDepth * 2);
      cliffSnowGrad.addColorStop(
        0,
        `rgba(255, 253, 250, ${0.92 * Math.min(1, snowAccumulation * 1.25)})`
      );
      cliffSnowGrad.addColorStop(1, hexToRgba(palette.sunCore, 0.5 * snowAccumulation));
      ctx.fillStyle = cliffSnowGrad;

      // Upper plateau cap
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y - 2);
      ctx.lineTo(pts[1].x, pts[1].y - 2);
      ctx.lineTo(pts[1].x, pts[1].y + plateauDepth);
      ctx.lineTo(pts[0].x, pts[0].y + plateauDepth);
      ctx.closePath();
      ctx.fill();

      // Mid-cliff horizontal ledge snow drift
      const shelfDepth = 9 * scale * snowAccumulation;
      ctx.beginPath();
      ctx.moveTo(pts[2].x, pts[2].y - 2);
      ctx.lineTo(pts[3].x, pts[3].y - 2);
      ctx.lineTo(pts[3].x, pts[3].y + shelfDepth);
      ctx.lineTo(pts[2].x, pts[2].y + shelfDepth);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  };

  drawSheerCliff('left', leftCliffW, height * (onLeft ? 0.34 : 0.25));
  drawSheerCliff('right', rightCliffW, height * (onLeft ? 0.25 : 0.34));
}
