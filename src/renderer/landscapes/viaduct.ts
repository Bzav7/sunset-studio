import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { drawSnowCapOnCurve } from '../snowCap';
import { getSceneScale, VIADUCT_LAYOUT } from './layout';

export function drawViaductHorizon(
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
  const riverY = horizonY + totalH * VIADUCT_LAYOUT.riverRatio;
  const riverH = height - riverY;
  const deckY = horizonY + totalH * VIADUCT_LAYOUT.deckRatio;

  // 1. Opaque Glowing Misty Gorge Backdrop from horizonY..riverY (so arches never show transparency)
  const gorgeGrad = ctx.createLinearGradient(0, horizonY - 2, 0, riverY + 4);
  gorgeGrad.addColorStop(0, palette.horizon);
  gorgeGrad.addColorStop(0.45, palette.lowerMid);
  gorgeGrad.addColorStop(1, palette.silhouetteHighlight);
  ctx.fillStyle = gorgeGrad;
  ctx.fillRect(0, horizonY - 2, width, riverY - horizonY + 6);

  // 2. Distant Highland Ridges visible behind & through the viaduct arches
  const p1 = rng() * 12;
  const farPts: Point[] = [];
  const segs = 40;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = t * width;
    // Dip in the center valley so the stone viaduct crosses a deep scenic gorge
    const valleyDip = 0.25 + 0.75 * Math.pow(Math.abs(t - 0.5) * 2, 1.35);
    const h =
      (height * 0.14 * valleyDip) +
      Math.sin(t * Math.PI * 5 + p1) * 14 * scale;
    farPts.push({ x, y: horizonY + 12 * scale - h });
  }

  ctx.fillStyle = hexToRgba(palette.lowerMid, 0.65);
  ctx.beginPath();
  ctx.moveTo(0, riverY + 4);
  farPts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(width, riverY + 4);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, farPts, 7 * scale, snowAccumulation, palette, 0.62);
  }

  // Soft Highland Valley Mist drifting behind the arches
  const mistDrift = Math.sin(time * 0.35) * 24 * scale;
  const mistY = deckY + (riverY - deckY) * 0.52;
  const mistGrad = ctx.createLinearGradient(0, mistY - 28 * scale, 0, mistY + 34 * scale);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(0.5, hexToRgba(palette.horizon, 0.34));
  mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad;
  ctx.beginPath();
  ctx.moveTo(0, mistY + 34 * scale);
  for (let i = 0; i <= 28; i++) {
    const x = (i / 28) * width;
    const wy = mistY + Math.sin(i * 0.5 + mistDrift * 0.03) * 8 * scale;
    ctx.lineTo(x, wy - 12 * scale);
  }
  ctx.lineTo(width, mistY + 34 * scale);
  ctx.closePath();
  ctx.fill();

  // 3. Flanking Mid-Ground Gorge Slopes (taper cleanly into the river banks above riverY)
  const drawGorgeSlope = (isLeft: boolean) => {
    const slopePts: Point[] = isLeft
      ? [
          { x: -4, y: deckY - 12 * scale },
          { x: width * 0.14, y: deckY + 8 * scale },
          { x: width * 0.28, y: riverY - 10 * scale },
          { x: width * 0.42, y: riverY + 2 },
        ]
      : [
          { x: width * 0.58, y: riverY + 2 },
          { x: width * 0.72, y: riverY - 10 * scale },
          { x: width * 0.86, y: deckY + 8 * scale },
          { x: width + 4, y: deckY - 12 * scale },
        ];

    ctx.fillStyle = palette.silhouetteHighlight;
    ctx.beginPath();
    ctx.moveTo(slopePts[0].x, riverY + 2);
    slopePts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(slopePts[slopePts.length - 1].x, riverY + 2);
    ctx.closePath();
    ctx.fill();

    if (snowAccumulation > 0.01) {
      drawSnowCapOnCurve(ctx, slopePts, 8.5 * scale, snowAccumulation, palette, 0.78);
    }
  };
  drawGorgeSlope(true);
  drawGorgeSlope(false);

  // 4. Full-Width Dark Gorge River below riverY (stays liquid & snow-free; matches weather.ts)
  const riverGrad = ctx.createLinearGradient(0, riverY, 0, height);
  riverGrad.addColorStop(0, palette.waterTint);
  riverGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = riverGrad;
  ctx.fillRect(0, riverY, width, riverH + 2);

  const sunBelowHorizon = Math.max(0, (sunY - horizonY) / Math.max(1, sunR));
  const reflectionStrength = Math.max(0.18, 1 - sunBelowHorizon * 0.75);
  for (let i = 0; i < 14; i++) {
    const t = i / 14;
    const ry = riverY + 4 + t * (riverH - 6);
    const rw = sunR * (0.45 + t * 1.45);
    const rx = sunX + Math.sin(time * 2.1 + i * 1.4) * 12 * scale - rw * 0.5;
    ctx.fillStyle = hexToRgba(palette.sunHalo, (1 - t * 0.55) * 0.36 * reflectionStrength);
    ctx.fillRect(rx, ry, rw, 1.8 * scale);
  }

  // 5. Sweeping Multi-Arch Stone Railway Viaduct spanning across the gorge
  const archCount = 8;
  const spanW = width / archCount;
  const pierTopW = Math.max(10 * scale, spanW * 0.17);
  const pierBotW = pierTopW * 1.38;
  const archRadius = (spanW - pierTopW) * 0.5;
  const springY = deckY + 14 * scale + archRadius;
  const pierBaseY = riverY + 4;

  // Build continuous solid viaduct silhouette with crisp semicircular open arch cutouts
  ctx.fillStyle = palette.silhouette;
  ctx.beginPath();
  ctx.moveTo(-4, deckY);
  ctx.lineTo(width + 4, deckY);
  ctx.lineTo(width + 4, pierBaseY);

  for (let i = archCount - 1; i >= 0; i--) {
    const archCenterX = (i + 0.5) * spanW;
    const rightPierInnerBot = archCenterX + archRadius - (pierBotW - pierTopW) * 0.25;
    const leftPierInnerBot = archCenterX - archRadius + (pierBotW - pierTopW) * 0.25;

    ctx.lineTo(rightPierInnerBot, pierBaseY);
    ctx.lineTo(archCenterX + archRadius, springY);
    ctx.arc(archCenterX, springY, archRadius, 0, Math.PI, true);
    ctx.lineTo(leftPierInnerBot, pierBaseY);
  }

  ctx.lineTo(-4, pierBaseY);
  ctx.closePath();
  ctx.fill();

  // Viaduct stone cornice & top parapet wall
  const parapetH = 5.5 * scale;
  ctx.fillRect(0, deckY - parapetH, width, parapetH + 2);
  ctx.fillStyle = hexToRgba(palette.sunHalo, 0.22);
  ctx.fillRect(0, deckY + 1, width, 1.4 * scale);

  // Clean snow strip accumulated along the viaduct parapet
  if (snowAccumulation > 0.01) {
    const snowH = 3.6 * scale * snowAccumulation;
    ctx.fillStyle = `rgba(255, 252, 250, ${0.9 * Math.min(1, snowAccumulation * 1.25)})`;
    ctx.fillRect(0, deckY - parapetH - snowH * 0.75, width, snowH);
  }

  // 6. Silhouetted Evening Train gliding steadily across the viaduct + rising backlit steam
  const trainCycle = ((time * 0.04 + 0.18) % 1.45) - 0.22;
  const locoX = trainCycle * width;
  const railY = deckY - parapetH;
  const locoW = 28 * scale;
  const locoH = 11 * scale;
  const coachW = 26 * scale;
  const coachH = 9.5 * scale;
  const gap = 3.5 * scale;

  // Soft warm headlamp cone projecting ahead of the locomotive
  const lampX = locoX + locoW;
  const lampY = railY - locoH * 0.55;
  const beamGrad = ctx.createLinearGradient(lampX, lampY, lampX + 46 * scale, lampY);
  beamGrad.addColorStop(0, hexToRgba(palette.sunCore, 0.55));
  beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(lampX, lampY - 1.5 * scale);
  ctx.lineTo(lampX + 46 * scale, lampY - 8 * scale);
  ctx.lineTo(lampX + 46 * scale, lampY + 5 * scale);
  ctx.lineTo(lampX, lampY + 1.5 * scale);
  ctx.closePath();
  ctx.fill();

  // Rising backlit steam puffs trailing smoothly behind the locomotive funnel
  const funnelX = locoX + locoW * 0.78;
  const funnelY = railY - locoH - 4 * scale;
  const steamCount = 11;
  for (let s = 0; s < steamCount; s++) {
    const age = (time * 0.42 + s / steamCount) % 1;
    const px =
      funnelX - age * 95 * scale + Math.sin(time * 1.4 + s * 2.3) * (1.5 + age * 4) * scale;
    const py = funnelY - Math.pow(age, 0.78) * 36 * scale;
    const pr = (3 + age * 11) * scale;
    const alpha = Math.sin(Math.min(1, age * 5) * (Math.PI / 2)) * (1 - age) * 0.34;

    if (alpha > 0.01) {
      ctx.fillStyle = hexToRgba(palette.horizon, alpha);
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Steam locomotive silhouette
  ctx.fillStyle = palette.silhouette;
  ctx.fillRect(locoX, railY - locoH, locoW, locoH);
  // Cab & smokestack funnel
  ctx.fillRect(locoX, railY - locoH - 3.2 * scale, locoW * 0.34, 4 * scale);
  ctx.fillRect(funnelX - 2 * scale, funnelY, 4 * scale, 5 * scale);

  // Warm glowing cab window
  ctx.fillStyle = hexToRgba(palette.sunCore, 0.85);
  ctx.fillRect(locoX + 2.5 * scale, railY - locoH - 1 * scale, 4.5 * scale, 3.5 * scale);

  // Passenger coaches with glowing warm windows
  const coachCount = 4;
  for (let c = 0; c < coachCount; c++) {
    const cx = locoX - (c + 1) * (coachW + gap);
    ctx.fillStyle = palette.silhouette;
    ctx.fillRect(cx, railY - coachH, coachW, coachH);
    // Coupler link
    ctx.fillRect(cx + coachW, railY - 3 * scale, gap, 1.8 * scale);

    // Row of glowing carriage windows
    ctx.fillStyle = hexToRgba(palette.sunCore, 0.82);
    const winCount = 4;
    const winW = 3.6 * scale;
    const winH = 3.4 * scale;
    for (let w = 0; w < winCount; w++) {
      ctx.fillRect(
        cx + 3 * scale + w * 5.4 * scale,
        railY - coachH + 2.4 * scale,
        winW,
        winH
      );
    }
  }

  // Foreground valley mist drifting softly right across the viaduct piers
  const lowMistY = riverY - 4 * scale;
  const lowMistGrad = ctx.createLinearGradient(0, lowMistY - 16 * scale, 0, lowMistY + 12 * scale);
  lowMistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  lowMistGrad.addColorStop(0.5, hexToRgba(palette.sunHalo, 0.16));
  lowMistGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lowMistGrad;
  ctx.fillRect(0, lowMistY - 16 * scale, width, 28 * scale);
}
