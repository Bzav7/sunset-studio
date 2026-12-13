import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { drawSnowCapOnCurve } from '../snowCap';
import { CASTLE_LAYOUT, getSceneScale, isFeatureOnLeft } from './layout';

export function drawCastleHorizon(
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
  const waterY = horizonY + totalH * CASTLE_LAYOUT.waterRatio;
  const lakeH = height - waterY;
  const onLeft = isFeatureOnLeft(sunX, width);
  const bluffW = width * CASTLE_LAYOUT.bluffWidthRatio;

  // 1. Opaque Distant Misty Shore & Rolling Hills (horizonY..waterY)
  const shoreGrad = ctx.createLinearGradient(0, horizonY - 2, 0, waterY + 4);
  shoreGrad.addColorStop(0, palette.lowerMid);
  shoreGrad.addColorStop(1, palette.silhouetteHighlight);
  ctx.fillStyle = shoreGrad;
  ctx.fillRect(0, horizonY - 2, width, waterY - horizonY + 6);

  const p1 = rng() * 12;
  const hillPts: Point[] = [];
  const segs = 36;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = t * width;
    const h =
      height * 0.05 +
      Math.sin(t * Math.PI * 3.2 + p1) * height * 0.028 +
      Math.cos(t * Math.PI * 6.4) * height * 0.012;
    hillPts.push({ x, y: waterY - h });
  }

  ctx.fillStyle = palette.silhouetteHighlight;
  ctx.beginPath();
  ctx.moveTo(0, waterY + 2);
  hillPts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(width, waterY + 2);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, hillPts, 7 * scale, snowAccumulation, palette, 0.68);
  }

  // 2. Still Mountain Lake (waterY..height, liquid & snow-free; matches weather.ts)
  const lakeGrad = ctx.createLinearGradient(0, waterY, 0, height);
  lakeGrad.addColorStop(0, palette.waterTint);
  lakeGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = lakeGrad;
  ctx.fillRect(0, waterY, width, lakeH + 2);

  // Shimmering sun reflection across the lake
  const sunBelowHorizon = Math.max(0, (sunY - horizonY) / Math.max(1, sunR));
  const reflectionStrength = Math.max(0.18, 1 - sunBelowHorizon * 0.75);
  for (let i = 0; i < 24; i++) {
    const t = i / 24;
    const ry = waterY + Math.pow(t, 1.2) * lakeH;
    const rw = sunR * (0.45 + t * 1.85);
    const rx = sunX + Math.sin(time * 1.8 + i * 1.2) * 10 * scale - rw * 0.5;
    ctx.fillStyle = hexToRgba(palette.sunHalo, (1 - t * 0.58) * 0.45 * reflectionStrength);
    ctx.fillRect(rx, ry, rw, Math.max(1.5, 2 * scale));
  }

  // 3. Arched Stone Causeway Bridge linking the rocky bluff toward the far shoreline
  const castleCenterX = onLeft ? bluffW * 0.46 : width - bluffW * 0.46;
  const bluffTopY = waterY - height * 0.085;
  const causewayStartX = onLeft ? bluffW * 0.72 : width - bluffW * 0.72;
  const causewayEndX = onLeft ? bluffW * 1.28 : width - bluffW * 1.28;
  const bridgeMinX = Math.min(causewayStartX, causewayEndX);
  const bridgeSpan = Math.abs(causewayEndX - causewayStartX);
  const bridgeDeckY = waterY - 14 * scale;

  ctx.fillStyle = palette.silhouette;
  const bridgeArches = 3;
  const archW = bridgeSpan / bridgeArches;
  ctx.beginPath();
  ctx.moveTo(bridgeMinX, bridgeDeckY);
  ctx.lineTo(bridgeMinX + bridgeSpan, bridgeDeckY);
  ctx.lineTo(bridgeMinX + bridgeSpan, waterY + 4);
  for (let a = bridgeArches - 1; a >= 0; a--) {
    const cx = bridgeMinX + (a + 0.5) * archW;
    const r = archW * 0.36;
    ctx.lineTo(cx + r, waterY + 4);
    ctx.arc(cx, waterY + 1, r, 0, Math.PI, true);
    ctx.lineTo(cx - r, waterY + 4);
  }
  ctx.lineTo(bridgeMinX, waterY + 4);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    ctx.fillStyle = `rgba(255, 252, 250, ${0.84 * snowAccumulation})`;
    ctx.fillRect(
      bridgeMinX,
      bridgeDeckY - 2.2 * scale * snowAccumulation,
      bridgeSpan,
      2.6 * scale * snowAccumulation
    );
  }

  // 4. Rugged Rocky Castle Bluff / Promontory (deterministic width matching weather.ts)
  const traceBluff = () => {
    ctx.beginPath();
    if (onLeft) {
      ctx.moveTo(-4, height + 2);
      ctx.lineTo(-4, bluffTopY + 14 * scale);
      ctx.lineTo(bluffW * 0.16, bluffTopY + 4 * scale);
      ctx.lineTo(bluffW * 0.72, bluffTopY);
      ctx.lineTo(bluffW * 0.88, waterY + lakeH * 0.25);
      ctx.lineTo(bluffW, height + 2);
    } else {
      ctx.moveTo(width + 4, height + 2);
      ctx.lineTo(width + 4, bluffTopY + 14 * scale);
      ctx.lineTo(width - bluffW * 0.16, bluffTopY + 4 * scale);
      ctx.lineTo(width - bluffW * 0.72, bluffTopY);
      ctx.lineTo(width - bluffW * 0.88, waterY + lakeH * 0.25);
      ctx.lineTo(width - bluffW, height + 2);
    }
    ctx.closePath();
  };

  ctx.fillStyle = palette.silhouette;
  traceBluff();
  ctx.fill();

  // Silhouette-clipped snowpack across the rocky bluff plateau & ledges
  if (snowAccumulation > 0.01) {
    ctx.save();
    traceBluff();
    ctx.clip();
    const snowH = 12 * scale * snowAccumulation;
    const bluffSnowGrad = ctx.createLinearGradient(0, bluffTopY - 2, 0, bluffTopY + snowH * 2.2);
    bluffSnowGrad.addColorStop(0, `rgba(255, 252, 250, ${0.9 * snowAccumulation})`);
    bluffSnowGrad.addColorStop(1, hexToRgba(palette.sunCore, 0.5 * snowAccumulation));
    ctx.fillStyle = bluffSnowGrad;
    ctx.fillRect(onLeft ? -4 : width - bluffW, bluffTopY - 2, bluffW + 4, snowH + 14 * scale);
    ctx.restore();
  }

  // 5. Fairytale Hilltop Castle Silhouette (keep, curtain walls, crenellations, conical spires)
  const castleBaseY = bluffTopY + 4 * scale;
  const keepW = 46 * scale;
  const keepH = 54 * scale;
  const wallW = 114 * scale;
  const wallH = 26 * scale;

  ctx.fillStyle = palette.silhouette;
  // Curtain wall base & merlons (battlements)
  ctx.fillRect(castleCenterX - wallW * 0.5, castleBaseY - wallH, wallW, wallH + 12);
  const merlonCount = 11;
  const merlonStep = wallW / merlonCount;
  for (let m = 0; m < merlonCount; m++) {
    ctx.fillRect(
      castleCenterX - wallW * 0.5 + m * merlonStep + 1 * scale,
      castleBaseY - wallH - 4.5 * scale,
      merlonStep * 0.55,
      5 * scale
    );
  }

  // Snow resting on curtain wall battlements
  if (snowAccumulation > 0.01) {
    ctx.fillStyle = `rgba(255, 252, 250, ${0.86 * snowAccumulation})`;
    ctx.fillRect(
      castleCenterX - wallW * 0.5,
      castleBaseY - wallH - 5 * scale - 1.5 * scale * snowAccumulation,
      wallW,
      2.2 * scale * snowAccumulation
    );
    ctx.fillStyle = palette.silhouette;
  }

  // Central Stepped Keep
  ctx.fillRect(castleCenterX - keepW * 0.5, castleBaseY - keepH, keepW, keepH + 8);

  // Turrets & Slender Conical Spires
  const towers = [
    { dx: -48, w: 14, h: 52, spireH: 26, hasPennant: true, winCount: 2 },
    { dx: -24, w: 16, h: 72, spireH: 34, hasPennant: true, winCount: 2 },
    { dx: 0, w: 18, h: 88, spireH: 42, hasPennant: true, winCount: 3 },
    { dx: 25, w: 15, h: 68, spireH: 30, hasPennant: false, winCount: 2 },
    { dx: 48, w: 13, h: 48, spireH: 24, hasPennant: false, winCount: 1 },
  ];

  const windDir = onLeft ? 1 : -1;
  towers.forEach((tw, idx) => {
    const tx = castleCenterX + tw.dx * scale;
    const w = tw.w * scale;
    const h = tw.h * scale;
    const spireH = tw.spireH * scale;
    const topY = castleBaseY - h;
    const tipY = topY - spireH;

    // Tower shaft + flared turret corbel
    ctx.fillStyle = palette.silhouette;
    ctx.fillRect(tx - w * 0.5, topY, w, h + 8);
    ctx.fillRect(tx - w * 0.62, topY - 2.5 * scale, w * 1.24, 4 * scale);

    // Tall conical spire roof
    ctx.beginPath();
    ctx.moveTo(tx - w * 0.68, topY - 1.5 * scale);
    ctx.lineTo(tx, tipY);
    ctx.lineTo(tx + w * 0.68, topY - 1.5 * scale);
    ctx.closePath();
    ctx.fill();

    // Snow capping both slopes of each conical spire roof
    if (snowAccumulation > 0.01) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 252, 250, ${0.92 * Math.min(1, snowAccumulation * 1.25)})`;
      ctx.lineWidth = 2.8 * scale * snowAccumulation;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(tx - w * 0.64, topY - 2 * scale);
      ctx.lineTo(tx, tipY - 0.5 * scale);
      ctx.lineTo(tx + w * 0.64, topY - 2 * scale);
      ctx.stroke();
      ctx.restore();
    }

    // Fluttering spire finial & miniature triangular pennant
    if (tw.hasPennant) {
      const poleTopY = tipY - 10 * scale;
      ctx.strokeStyle = palette.silhouette;
      ctx.lineWidth = 1.1 * scale;
      ctx.beginPath();
      ctx.moveTo(tx, tipY);
      ctx.lineTo(tx, poleTopY);
      ctx.stroke();

      const wave = Math.sin(time * 4.2 + idx * 1.7) * 2.4 * scale;
      const flagLen = 11 * scale * windDir;
      ctx.fillStyle = palette.silhouette;
      ctx.beginPath();
      ctx.moveTo(tx, poleTopY);
      ctx.quadraticCurveTo(tx + flagLen * 0.5, poleTopY + 1.5 * scale + wave * 0.5, tx + flagLen, poleTopY + 2 * scale + wave);
      ctx.lineTo(tx, poleTopY + 4.5 * scale);
      ctx.closePath();
      ctx.fill();
    }

    // Warm golden lit arched tower windows
    ctx.fillStyle = hexToRgba(palette.sunCore, 0.84);
    for (let wn = 0; wn < tw.winCount; wn++) {
      const wy = topY + (11 + wn * 14) * scale;
      ctx.fillRect(tx - 1.8 * scale, wy, 3.6 * scale, 5.5 * scale);
    }
  });

  // Glowing keep hall windows
  ctx.fillStyle = hexToRgba(palette.sunCore, 0.78);
  for (let kw = -1; kw <= 1; kw++) {
    ctx.fillRect(
      castleCenterX + kw * 12 * scale - 2 * scale,
      castleBaseY - keepH * 0.58,
      4 * scale,
      7 * scale
    );
  }

  // Soft vertical window-light reflection shimmer in the lake just past the bluff edge
  const refX = onLeft ? bluffW + 18 * scale : width - bluffW - 18 * scale;
  for (let r = 0; r < 6; r++) {
    const ry = waterY + 14 + r * 12 * scale;
    if (ry < height - 6) {
      const shift = Math.sin(time * 1.7 + r * 1.3) * 5 * scale;
      ctx.fillStyle = hexToRgba(palette.sunCore, (1 - r / 6) * 0.22);
      ctx.fillRect(refX + shift - 6 * scale, ry, 12 * scale, 1.4 * scale);
    }
  }

  // 6. Wispy Lake Mist drifting slowly along the rocky cliff waterline
  const mistDrift = Math.sin(time * 0.36) * 18 * scale;
  const mistY = waterY + 2 * scale;
  const mistGrad = ctx.createLinearGradient(0, mistY - 14 * scale, 0, mistY + 16 * scale);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(0.5, hexToRgba(palette.horizon, 0.24));
  mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(mistDrift - 20 * scale, mistY - 14 * scale, width + 40 * scale, 30 * scale);
}
