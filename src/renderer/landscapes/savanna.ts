import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { drawSnowCapOnCurve } from '../snowCap';
import { getSceneScale, isFeatureOnLeft } from './layout';

export function drawSavannaHorizon(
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
  const scale = getSceneScale(width, height);
  const plainH = height - horizonY;
  const onLeft = isFeatureOnLeft(sunX, width);

  // 1. Opaque Warm Savanna Base Gradient (horizonY..height)
  const baseGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  baseGrad.addColorStop(0, palette.lowerMid);
  baseGrad.addColorStop(0.42, palette.silhouetteHighlight);
  baseGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, horizonY - 2, width, plainH + 4);

  // 2. Distant Flat Savanna Ridge + Rounded Rocky Kopje Outcrop
  const kopjeX = onLeft ? width * 0.74 : width * 0.26;
  const kopjeW = width * 0.14;
  const kopjeH = height * 0.048;

  const farPts: Point[] = [];
  const p1 = rng() * Math.PI * 2;
  const segs = 44;
  for (let i = 0; i <= segs; i++) {
    const x = (i / segs) * width;
    const distKopje = Math.abs(x - kopjeX) / (kopjeW * 0.5);
    const kopjeBump = distKopje < 1 ? Math.pow(Math.cos(distKopje * Math.PI * 0.5), 1.4) * kopjeH : 0;
    const y = horizonY + 2 + Math.sin((i / segs) * Math.PI * 3 + p1) * 5 * scale - kopjeBump;
    farPts.push({ x, y });
  }

  ctx.fillStyle = hexToRgba(palette.lowerMid, 0.62);
  ctx.beginPath();
  ctx.moveTo(0, height);
  farPts.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, farPts, 6 * scale, snowAccumulation, palette, 0.62);
  }

  // Warm dust / heat horizon glow around sunX
  const glowR = Math.min(width, height) * 0.36;
  const dustGlow = ctx.createRadialGradient(sunX, horizonY + 6, 8, sunX, horizonY + 12, glowR);
  dustGlow.addColorStop(0, hexToRgba(palette.sunHalo, 0.28));
  dustGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = dustGlow;
  ctx.fillRect(0, horizonY - glowR * 0.4, width, glowR);

  // Helper to draw an iconic flat-topped African umbrella acacia tree
  const drawAcacia = (
    tx: number,
    baseY: number,
    treeH: number,
    canopyW: number,
    leanDir: number,
    color: string,
    snowAlpha: number
  ) => {
    const trunkTopX = tx + leanDir * treeH * 0.16;
    const trunkTopY = baseY - treeH * 0.68;

    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, treeH * 0.068);
    ctx.beginPath();
    ctx.moveTo(tx, baseY + 6);
    ctx.quadraticCurveTo(tx + leanDir * treeH * 0.04, baseY - treeH * 0.35, trunkTopX, trunkTopY);
    ctx.stroke();

    // Branching gnarled upper limbs supporting wide flat umbrella crowns
    const branches = [
      { dx: -canopyW * 0.34, dy: -treeH * 0.26, cw: canopyW * 0.52, ch: treeH * 0.13 },
      { dx: canopyW * 0.04, dy: -treeH * 0.34, cw: canopyW * 0.68, ch: treeH * 0.14 },
      { dx: canopyW * 0.36, dy: -treeH * 0.24, cw: canopyW * 0.48, ch: treeH * 0.12 },
    ];

    branches.forEach((b) => {
      const tipX = trunkTopX + b.dx;
      const tipY = trunkTopY + b.dy;

      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.3, treeH * 0.036);
      ctx.beginPath();
      ctx.moveTo(trunkTopX, trunkTopY + 3 * scale);
      ctx.quadraticCurveTo(trunkTopX + b.dx * 0.45, trunkTopY + b.dy * 0.35, tipX, tipY);
      ctx.stroke();

      // Flat-bottomed, softly scalloped umbrella foliage pad
      const halfW = b.cw * 0.5;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(tipX - halfW, tipY + 1);
      ctx.quadraticCurveTo(tipX - halfW * 0.72, tipY - b.ch * 1.05, tipX - halfW * 0.22, tipY - b.ch * 0.88);
      ctx.quadraticCurveTo(tipX, tipY - b.ch * 1.25, tipX + halfW * 0.26, tipY - b.ch * 0.85);
      ctx.quadraticCurveTo(tipX + halfW * 0.76, tipY - b.ch * 1.0, tipX + halfW, tipY + 1);
      ctx.closePath();
      ctx.fill();

      // Soft snow dusting along the flat upper umbrella crown
      if (snowAccumulation > 0.01) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 252, 250, ${snowAlpha * snowAccumulation})`;
        ctx.lineWidth = Math.max(1.5, b.ch * 0.34) * snowAccumulation;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tipX - halfW * 0.86, tipY - b.ch * 0.38);
        ctx.quadraticCurveTo(tipX, tipY - b.ch * 1.15, tipX + halfW * 0.86, tipY - b.ch * 0.38);
        ctx.stroke();
        ctx.restore();
      }
    });
  };

  // 3. Mid-Ground Savanna Ridge + Distant Acacia + Walking Giraffe Herd
  const midY = horizonY + plainH * 0.2;
  const p2 = rng() * Math.PI * 2;
  const midPts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const x = (i / segs) * width;
    const y = midY + Math.sin((i / segs) * Math.PI * 2.5 + p2) * 8 * scale;
    midPts.push({ x, y });
  }

  // Distant background acacia perched on mid-ground ridge
  const distAcaciaX = onLeft ? width * 0.64 : width * 0.36;
  const distAcaciaY = midY + Math.sin((distAcaciaX / width) * Math.PI * 2.5 + p2) * 8 * scale;
  drawAcacia(
    distAcaciaX,
    distAcaciaY + 4,
    56 * scale,
    82 * scale,
    onLeft ? -1 : 1,
    palette.silhouetteHighlight,
    0.62
  );

  // Distant Silhouetted Giraffe Herd (2 adults + 1 shorter calf) pacing slowly across the ridge
  const herdProgress = ((time * 0.0085 + 0.25) % 1.24) - 0.12;
  const herdDir = onLeft ? 1 : -1;
  const leadX = herdDir > 0 ? herdProgress * width : (1 - herdProgress) * width;
  const giraffes = [
    { offset: 0, s: 1.0 },
    { offset: -28, s: 0.72 },
    { offset: -54, s: 0.94 },
  ];

  giraffes.forEach((g, idx) => {
    const gx = leadX + g.offset * scale * herdDir;
    const gy = midY + Math.sin((gx / width) * Math.PI * 2.5 + p2) * 8 * scale + 2;
    const gs = g.s * scale;
    const stride = Math.sin(time * 2.4 + idx * 1.4) * 2.6 * gs;

    ctx.save();
    ctx.translate(gx, gy);
    ctx.scale(herdDir, 1);
    ctx.fillStyle = palette.silhouette;
    ctx.strokeStyle = palette.silhouette;
    ctx.lineCap = 'round';

    // Sloping giraffe torso
    ctx.beginPath();
    ctx.ellipse(0, -13 * gs, 6.2 * gs, 3.2 * gs, -0.22, 0, Math.PI * 2);
    ctx.fill();

    // Long forward-angled neck + tiny head & ossicones
    ctx.lineWidth = 2.4 * gs;
    ctx.beginPath();
    ctx.moveTo(4 * gs, -15 * gs);
    ctx.lineTo(10.5 * gs, -31 * gs);
    ctx.stroke();

    ctx.lineWidth = 2.1 * gs;
    ctx.beginPath();
    ctx.moveTo(10.2 * gs, -31 * gs);
    ctx.lineTo(13.8 * gs, -30.2 * gs);
    ctx.stroke();

    // Tiny ossicones (horns)
    ctx.lineWidth = 1.0 * gs;
    ctx.beginPath();
    ctx.moveTo(10.2 * gs, -31.5 * gs);
    ctx.lineTo(9.8 * gs, -33.5 * gs);
    ctx.stroke();

    // Tall slender striding legs
    ctx.lineWidth = 1.35 * gs;
    ctx.beginPath();
    ctx.moveTo(-4.2 * gs, -11 * gs);
    ctx.lineTo(-5.2 * gs - stride, 1);
    ctx.moveTo(-2.5 * gs, -11 * gs);
    ctx.lineTo(-1.5 * gs + stride, 1);
    ctx.moveTo(3.2 * gs, -13 * gs);
    ctx.lineTo(2.4 * gs - stride, 1);
    ctx.moveTo(4.8 * gs, -13 * gs);
    ctx.lineTo(5.6 * gs + stride, 1);
    ctx.stroke();

    // Subtle tail
    ctx.lineWidth = 0.9 * gs;
    ctx.beginPath();
    ctx.moveTo(-5.6 * gs, -11.5 * gs);
    ctx.lineTo(-7.8 * gs, -6 * gs);
    ctx.stroke();

    ctx.restore();
  });

  // Mid-ground ridge fill
  ctx.fillStyle = palette.silhouetteHighlight;
  ctx.beginPath();
  ctx.moveTo(0, height);
  midPts.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, midPts, 8.5 * scale, snowAccumulation, palette, 0.74);
  }

  // 4. Foreground Dark Savanna Hill + Hero Umbrella Acacias
  const fgY = horizonY + plainH * 0.5;
  const p3 = rng() * Math.PI * 2;
  const fgPts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const x = (i / segs) * width;
    const y = fgY + Math.sin((i / segs) * Math.PI * 2.2 + p3) * 11 * scale;
    fgPts.push({ x, y });
  }

  ctx.fillStyle = palette.silhouette;
  ctx.beginPath();
  ctx.moveTo(0, height);
  fgPts.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, fgPts, 11 * scale, snowAccumulation, palette, 0.88);
  }

  // Hero foreground acacia on the sun-opposite third + secondary acacia near opposite edge
  const heroX = onLeft ? width * 0.24 : width * 0.76;
  const heroY = fgY + Math.sin((heroX / width) * Math.PI * 2.2 + p3) * 11 * scale;
  drawAcacia(
    heroX,
    heroY + 8,
    126 * scale,
    182 * scale,
    onLeft ? 1 : -1,
    palette.silhouette,
    0.88
  );

  const sideX = onLeft ? width * 0.87 : width * 0.13;
  const sideY = fgY + Math.sin((sideX / width) * Math.PI * 2.2 + p3) * 11 * scale;
  drawAcacia(
    sideX,
    sideY + 10,
    84 * scale,
    122 * scale,
    onLeft ? -1 : 1,
    palette.silhouette,
    0.85
  );

  // 5. Fine Swaying Foreground Savanna Grass Tufts (fixed count for consistent 2K export)
  const tuftCount = 68;
  ctx.strokeStyle = palette.silhouette;
  ctx.lineCap = 'round';
  for (let i = 0; i < tuftCount; i++) {
    const gx = ((i + 0.5) / tuftCount) * width + (rng() - 0.5) * (width / tuftCount) * 0.8;
    const gh = (16 + rng() * 28) * scale;
    const sway = Math.sin(time * 1.9 + i * 0.65) * (4.5 + gh * 0.1) * scale;
    ctx.lineWidth = 1.45 * scale;
    ctx.beginPath();
    ctx.moveTo(gx, height + 2);
    ctx.quadraticCurveTo(gx + sway * 0.45, height - gh * 0.55, gx + sway, height - gh);
    ctx.stroke();
  }
}
