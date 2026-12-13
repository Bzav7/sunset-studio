import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { drawSnowCapOnCurve } from '../snowCap';
import { getSceneScale, isFeatureOnLeft } from './layout';

export function drawShrineHorizon(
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
  const lakeH = height - horizonY;
  const onLeft = isFeatureOnLeft(sunX, width);

  // 1. Calm Mirror Lake (fills horizonY..height opaquely, stays snow-free)
  const lakeGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  lakeGrad.addColorStop(0, palette.lowerMid);
  lakeGrad.addColorStop(0.28, palette.waterTint);
  lakeGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = lakeGrad;
  ctx.fillRect(0, horizonY - 1, width, lakeH + 2);

  // Shimmering sun reflection path on calm lake
  const sunBelowHorizon = Math.max(0, (sunY - horizonY) / Math.max(1, sunR));
  const reflectionStrength = Math.max(0.18, 1 - sunBelowHorizon * 0.75);
  const shimmerRows = 28;
  for (let i = 0; i < shimmerRows; i++) {
    const t = i / shimmerRows;
    const ry = horizonY + Math.pow(t, 1.25) * lakeH;
    const spread = sunR * (0.45 + t * 1.65);
    const sway = Math.sin(t * 20 - time * 1.9) * (3 + t * 8) * scale;
    const w = spread * (0.7 + 0.3 * Math.sin(t * 28 + time * 2.6));
    const alpha = (1 - t * 0.58) * 0.56 * reflectionStrength;

    const grad = ctx.createLinearGradient(sunX + sway - w, ry, sunX + sway + w, ry);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.32, hexToRgba(palette.sunHalo, alpha * 0.65));
    grad.addColorStop(0.5, hexToRgba(palette.sunCore, alpha));
    grad.addColorStop(0.68, hexToRgba(palette.sunHalo, alpha * 0.65));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sunX + sway - w, ry, w * 2, Math.max(1.4, (lakeH / shimmerRows) * 0.85));
  }

  // 2. Distant Hazy Mountain Ridge behind the far shoreline
  const farHillPts: Point[] = [];
  const p1 = rng() * 10;
  const p2 = rng() * 10;
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * width;
    const hillH =
      (Math.sin(i * 0.14 + p1) * 0.5 + 0.5) * height * 0.055 +
      (Math.cos(i * 0.27 + p2) * 0.5 + 0.5) * height * 0.025;
    farHillPts.push({ x, y: horizonY - hillH + 2 });
  }

  ctx.fillStyle = hexToRgba(palette.lowerMid, 0.54);
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 4);
  farHillPts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(width, horizonY + 4);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, farHillPts, 5.5 * scale, snowAccumulation, palette, 0.58);
  }

  // 3. Far Wooded Peninsula (kept strictly above horizonY + 8 so lake ripples stay on water)
  const bankStartX = onLeft ? 0 : width * 0.64;
  const bankEndX = onLeft ? width * 0.36 : width;
  const bankBaseY = horizonY + 6;
  const bankPts: Point[] = [];
  const bankSteps = 20;
  for (let i = 0; i <= bankSteps; i++) {
    const t = i / bankSteps;
    const x = bankStartX + t * (bankEndX - bankStartX);
    const taper = onLeft ? Math.pow(1 - t, 0.65) : Math.pow(t, 0.65);
    const rise = taper * height * 0.032 + Math.sin(t * Math.PI * 3) * 2.5 * scale;
    bankPts.push({ x, y: horizonY - rise + 1 });
  }

  ctx.fillStyle = palette.silhouetteHighlight;
  ctx.beginPath();
  ctx.moveTo(bankStartX, bankBaseY);
  bankPts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(bankEndX, bankBaseY);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, bankPts, 4.5 * scale, snowAccumulation, palette, 0.78);
  }

  // Tiered Japanese Pagoda on the far wooded peninsula
  const pagX = onLeft ? width * 0.14 : width * 0.86;
  const pagBaseY = horizonY - height * 0.012;
  const pagW = 36 * scale;
  const tierCount = 3;
  const tierH = 16 * scale;

  ctx.fillStyle = palette.silhouette;
  for (let t = 0; t < tierCount; t++) {
    const shrink = 1 - t * 0.18;
    const yBottom = pagBaseY - t * tierH;
    const bodyW = pagW * 0.56 * shrink;
    const eaveW = pagW * 1.05 * shrink;
    const eaveY = yBottom - tierH * 0.58;
    const roofTopY = yBottom - tierH * 1.02;

    // Tier core wall
    ctx.fillRect(pagX - bodyW * 0.5, eaveY, bodyW, yBottom - eaveY + 2);

    // Concave upturned pagoda eaves
    ctx.beginPath();
    ctx.moveTo(pagX - eaveW * 0.56, eaveY + 1.5 * scale);
    ctx.quadraticCurveTo(pagX - eaveW * 0.25, eaveY + 1.5 * scale, pagX - bodyW * 0.36, roofTopY);
    ctx.lineTo(pagX + bodyW * 0.36, roofTopY);
    ctx.quadraticCurveTo(pagX + eaveW * 0.25, eaveY + 1.5 * scale, pagX + eaveW * 0.56, eaveY + 1.5 * scale);
    ctx.lineTo(pagX + eaveW * 0.44, eaveY + 4.5 * scale);
    ctx.lineTo(pagX - eaveW * 0.44, eaveY + 4.5 * scale);
    ctx.closePath();
    ctx.fill();

    // Warm subtle glowing paper lantern window on each tier
    ctx.fillStyle = hexToRgba(palette.sunCore, 0.72);
    ctx.fillRect(pagX - 2.2 * scale, eaveY + 4.5 * scale, 4.4 * scale, 4.5 * scale);
    ctx.fillStyle = palette.silhouette;

    // Snow resting on upturned eaves
    if (snowAccumulation > 0.01) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 252, 250, ${0.9 * Math.min(1, snowAccumulation * 1.25)})`;
      ctx.lineWidth = 2.6 * scale * snowAccumulation;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pagX - eaveW * 0.53, eaveY + 0.5 * scale);
      ctx.quadraticCurveTo(pagX - eaveW * 0.24, eaveY + 0.8 * scale, pagX - bodyW * 0.34, roofTopY);
      ctx.lineTo(pagX + bodyW * 0.34, roofTopY);
      ctx.quadraticCurveTo(pagX + eaveW * 0.24, eaveY + 0.8 * scale, pagX + eaveW * 0.53, eaveY + 0.5 * scale);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Pagoda spire finial (sorin)
  const spireBaseY = pagBaseY - tierCount * tierH;
  ctx.fillStyle = palette.silhouette;
  ctx.fillRect(pagX - 1.1 * scale, spireBaseY - 15 * scale, 2.2 * scale, 16 * scale);

  // Curved lakeside Japanese pines flanking the pagoda
  const pineOffsets = [-0.075, -0.04, 0.055, 0.095];
  pineOffsets.forEach((off, idx) => {
    const px = pagX + off * width;
    if (px < 8 || px > width - 8) return;
    const py = horizonY + 1;
    const ph = (22 + (idx % 2) * 10 + rng() * 8) * scale;
    const lean = (idx % 2 === 0 ? -1 : 1) * (5 + rng() * 5) * scale;

    ctx.strokeStyle = palette.silhouette;
    ctx.lineWidth = 2.4 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + lean * 0.35, py - ph * 0.55, px + lean, py - ph);
    ctx.stroke();

    // Layered cloud-pruned pine pads
    for (let pad = 0; pad < 3; pad++) {
      const frac = 0.45 + pad * 0.27;
      const cx = px + lean * frac + (pad % 2 === 0 ? -4 : 4) * scale;
      const cy = py - ph * frac;
      const rx = (11 - pad * 1.8) * scale;
      const ry = (3.6 - pad * 0.4) * scale;
      ctx.fillStyle = palette.silhouette;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      if (snowAccumulation > 0.01) {
        ctx.fillStyle = `rgba(255, 252, 250, ${0.84 * snowAccumulation})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy - ry * 0.45, rx * 0.85, ry * 0.55 * snowAccumulation, 0, Math.PI, 0);
        ctx.fill();
      }
    }
  });

  // Soft shoreline mist
  const mistDrift = Math.sin(time * 0.4) * 16 * scale;
  const mistGrad = ctx.createLinearGradient(0, horizonY - 10 * scale, 0, horizonY + 12 * scale);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(0.5, hexToRgba(palette.horizon, 0.24));
  mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, horizonY - 10 * scale, width, 22 * scale);

  // 4. Rising Distant Sky Lanterns (soft slow glow near far shore)
  for (let sl = 0; sl < 3; sl++) {
    const cycle = (time * 0.022 + sl * 0.34 + 0.15) % 1;
    const baseLx = onLeft
      ? width * (0.08 + sl * 0.09)
      : width * (0.92 - sl * 0.09);
    const lx = baseLx + Math.sin(time * 0.7 + sl * 2.3) * 12 * scale + mistDrift * 0.2;
    const ly = horizonY - 12 * scale - cycle * height * 0.26;
    const fade = Math.sin(cycle * Math.PI);

    const glowR = 11 * scale;
    const lGrad = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, glowR);
    lGrad.addColorStop(0, hexToRgba(palette.sunCore, 0.85 * fade));
    lGrad.addColorStop(0.45, hexToRgba(palette.sunHalo, 0.32 * fade));
    lGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lGrad;
    ctx.beginPath();
    ctx.arc(lx, ly, glowR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hexToRgba(palette.sunCore, 0.9 * fade);
    ctx.fillRect(lx - 1.5 * scale, ly - 2 * scale, 3 * scale, 4 * scale);
  }

  // 5. Iconic Floating Torii Gate standing in mid-ground mirror lake
  const toriiX = onLeft ? width * 0.31 : width * 0.69;
  const toriiWaterY = horizonY + lakeH * 0.36;
  const toriiH = 96 * scale;
  const toriiSpan = 74 * scale;
  const pillarSpacing = toriiSpan * 0.56;
  const pillarW = 7.2 * scale;
  const topY = toriiWaterY - toriiH;
  const nukiY = topY + toriiH * 0.2;

  // Water reflection of the Torii gate (rippled vertical dark shimmer)
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = palette.silhouette;
  const refH = toriiH * 0.62;
  for (let r = 0; r < 14; r++) {
    const rt = r / 14;
    const ry = toriiWaterY + 2 + rt * refH;
    const rw = Math.max(1.5, refH / 14);
    const shift = Math.sin(time * 2.4 + r * 0.9) * (2.5 + rt * 5) * scale;
    ctx.fillRect(toriiX - pillarSpacing * 0.5 - pillarW * 0.5 + shift, ry, pillarW, rw * 0.72);
    ctx.fillRect(toriiX + pillarSpacing * 0.5 - pillarW * 0.5 + shift, ry, pillarW, rw * 0.72);
    if (r === 10 || r === 12) {
      ctx.fillRect(toriiX - toriiSpan * 0.55 + shift, ry, toriiSpan * 1.1, rw * 0.8);
    }
  }
  ctx.restore();

  // Soft waterline ripple rings around each submerged pillar base
  ctx.strokeStyle = hexToRgba(palette.sunHalo, 0.32 * reflectionStrength);
  ctx.lineWidth = 1.2 * scale;
  [-1, 1].forEach((side) => {
    const bx = toriiX + side * (pillarSpacing * 0.52);
    ctx.beginPath();
    ctx.ellipse(bx, toriiWaterY + 1, 13 * scale, 2.8 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Torii vertical pillars (slight inward batter) & submerged bases
  ctx.fillStyle = palette.silhouette;
  [-1, 1].forEach((side) => {
    const topPx = toriiX + side * (pillarSpacing * 0.48);
    const botPx = toriiX + side * (pillarSpacing * 0.53);
    ctx.beginPath();
    ctx.moveTo(topPx - pillarW * 0.45, topY + 6 * scale);
    ctx.lineTo(topPx + pillarW * 0.45, topY + 6 * scale);
    ctx.lineTo(botPx + pillarW * 0.55, toriiWaterY + 2);
    ctx.lineTo(botPx - pillarW * 0.55, toriiWaterY + 2);
    ctx.closePath();
    ctx.fill();

    // Pillar plinth (nemaki) at waterline
    ctx.fillRect(botPx - pillarW * 0.78, toriiWaterY - 9 * scale, pillarW * 1.56, 11 * scale);
  });

  // Secondary crossbeam (nuki) extending cleanly past pillars + center tablet (gakuzuka)
  const nukiW = toriiSpan * 0.86;
  const nukiH = 6.2 * scale;
  ctx.fillRect(toriiX - nukiW * 0.5, nukiY, nukiW, nukiH);
  ctx.fillRect(toriiX - 4.2 * scale, topY + 7 * scale, 8.4 * scale, nukiY - topY - 4 * scale);

  // Curved upturned top lintel (kasagi + shimaki)
  const lintelHalf = toriiSpan * 0.62;
  const curveDrop = 7 * scale;
  const lintelThick = 8.5 * scale;
  ctx.beginPath();
  ctx.moveTo(toriiX - lintelHalf, topY - curveDrop * 0.85);
  ctx.quadraticCurveTo(toriiX, topY + curveDrop * 0.95, toriiX + lintelHalf, topY - curveDrop * 0.85);
  ctx.lineTo(toriiX + lintelHalf * 0.94, topY - curveDrop * 0.1 + lintelThick);
  ctx.quadraticCurveTo(
    toriiX,
    topY + curveDrop * 0.95 + lintelThick * 0.95,
    toriiX - lintelHalf * 0.94,
    topY - curveDrop * 0.1 + lintelThick
  );
  ctx.closePath();
  ctx.fill();

  // Snow accumulation on the Torii top kasagi lintel and nuki crossbeam
  if (snowAccumulation > 0.01) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 252, 250, ${0.92 * Math.min(1, snowAccumulation * 1.25)})`;
    ctx.lineCap = 'round';
    ctx.lineWidth = 4.6 * scale * snowAccumulation;
    ctx.beginPath();
    ctx.moveTo(toriiX - lintelHalf * 0.96, topY - curveDrop * 0.85 - 1 * scale);
    ctx.quadraticCurveTo(
      toriiX,
      topY + curveDrop * 0.9 - 1 * scale,
      toriiX + lintelHalf * 0.96,
      topY - curveDrop * 0.85 - 1 * scale
    );
    ctx.stroke();

    ctx.lineWidth = 2.8 * scale * snowAccumulation;
    ctx.beginPath();
    ctx.moveTo(toriiX - nukiW * 0.48, nukiY - 0.8 * scale);
    ctx.lineTo(toriiX + nukiW * 0.48, nukiY - 0.8 * scale);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Glowing Drifting Water Lanterns (Toro) on the mirror lake
  const lanternCount = 6;
  for (let i = 0; i < lanternCount; i++) {
    const depth = (i + 0.5) / lanternCount;
    const ly = horizonY + lakeH * (0.24 + depth * 0.64) + Math.sin(time * 1.6 + i * 2.1) * 1.5 * scale;
    const speed = (0.005 + (i % 3) * 0.0025) * (onLeft ? 1 : -1);
    const startFrac = (i * 0.17 + 0.12 + rng() * 0.08) % 1;
    const lx = ((((startFrac + time * speed) % 1.12) + 1.12) % 1.12 - 0.06) * width;
    const lScale = (0.62 + depth * 0.68) * scale;
    const flicker = 0.85 + 0.15 * Math.sin(time * 5.2 + i * 3.1);

    // Warm radial lantern glow
    const glowR = 16 * lScale;
    const lGrad = ctx.createRadialGradient(lx, ly - 3 * lScale, 1, lx, ly - 3 * lScale, glowR);
    lGrad.addColorStop(0, hexToRgba(palette.sunCore, 0.72 * flicker));
    lGrad.addColorStop(0.45, hexToRgba(palette.sunHalo, 0.28 * flicker));
    lGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lGrad;
    ctx.beginPath();
    ctx.arc(lx, ly - 3 * lScale, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Vertical shimmering water reflection beneath each floating lantern
    const refGrad = ctx.createLinearGradient(lx, ly + 2 * lScale, lx, ly + 24 * lScale);
    refGrad.addColorStop(0, hexToRgba(palette.sunCore, 0.48 * flicker));
    refGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = refGrad;
    ctx.fillRect(lx - 2.6 * lScale, ly + 2 * lScale, 5.2 * lScale, 22 * lScale);

    // Dark wooden raft base & glowing paper shade
    ctx.fillStyle = palette.silhouette;
    ctx.fillRect(lx - 5.2 * lScale, ly, 10.4 * lScale, 2.2 * lScale);
    ctx.fillStyle = hexToRgba(palette.sunCore, 0.92 * flicker);
    ctx.fillRect(lx - 3.2 * lScale, ly - 6.2 * lScale, 6.4 * lScale, 6.2 * lScale);
  }
}
