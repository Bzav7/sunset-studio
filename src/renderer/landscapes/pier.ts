import type { SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { getSceneScale, isFeatureOnLeft, PIER_LAYOUT } from './layout';
import { drawOceanHorizon } from './ocean';

export function drawPierHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  sunY: number,
  sunR: number,
  palette: SunsetPalette,
  _rng: () => number,
  time: number,
  snowAccumulation: number
): void {
  // 1. Living Ocean, Surf & Wet Beach base (open sea stays snow-free)
  drawOceanHorizon(ctx, width, height, horizonY, sunX, sunY, sunR, palette, time);

  const scale = getSceneScale(width, height);
  const seaTotalH = height - horizonY;
  const onLeft = isFeatureOnLeft(sunX, width);

  const pierLen = width * PIER_LAYOUT.lengthRatio;
  const deckY = horizonY + seaTotalH * PIER_LAYOUT.deckRatio;
  const pierStartX = onLeft ? -4 : width + 4;
  const pierEndX = onLeft ? pierLen : width - pierLen;
  const dir = onLeft ? 1 : -1;

  // 2. Silhouetted Ferris Wheel rising from the seaward end of the pier
  const wheelX = onLeft ? pierLen * 0.76 : width - pierLen * 0.76;
  const wheelR = Math.min(width * 0.12, height * 0.185);
  const hubY = deckY - wheelR * 1.18;

  // Ferris wheel A-frame support legs anchored to the pier deck
  ctx.strokeStyle = palette.silhouette;
  ctx.lineCap = 'round';
  ctx.lineWidth = 4.2 * scale;
  ctx.beginPath();
  ctx.moveTo(wheelX - wheelR * 0.42, deckY + 2);
  ctx.lineTo(wheelX, hubY);
  ctx.lineTo(wheelX + wheelR * 0.42, deckY + 2);
  ctx.stroke();

  // Cross-brace on support A-frame
  ctx.lineWidth = 2.0 * scale;
  ctx.beginPath();
  ctx.moveTo(wheelX - wheelR * 0.25, deckY - wheelR * 0.46);
  ctx.lineTo(wheelX + wheelR * 0.25, deckY - wheelR * 0.46);
  ctx.stroke();

  // Rotating concentric rims & radial spokes
  const rotAngle = time * 0.17 * dir;
  const spokeCount = 12;

  ctx.strokeStyle = palette.silhouette;
  ctx.lineWidth = 2.8 * scale;
  ctx.beginPath();
  ctx.arc(wheelX, hubY, wheelR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.arc(wheelX, hubY, wheelR * 0.68, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle rim lights & upright hanging passenger gondolas
  for (let i = 0; i < spokeCount; i++) {
    const a = rotAngle + (i / spokeCount) * Math.PI * 2;
    const gx = wheelX + Math.cos(a) * wheelR;
    const gy = hubY + Math.sin(a) * wheelR;

    // Radial spoke
    ctx.strokeStyle = palette.silhouette;
    ctx.lineWidth = 1.25 * scale;
    ctx.beginPath();
    ctx.moveTo(wheelX, hubY);
    ctx.lineTo(gx, gy);
    ctx.stroke();

    // Upright gravity-aligned gondola cabin suspended from outer rim
    const cabW = 8.5 * scale;
    const cabH = 7.2 * scale;
    ctx.fillStyle = palette.silhouette;
    ctx.fillRect(gx - 0.8 * scale, gy, 1.6 * scale, 3 * scale);
    ctx.fillRect(gx - cabW * 0.5, gy + 2.5 * scale, cabW, cabH);

    // Warm subtle cabin window light
    ctx.fillStyle = hexToRgba(palette.sunCore, 0.72);
    ctx.fillRect(gx - cabW * 0.26, gy + 4.4 * scale, cabW * 0.52, 2.4 * scale);

    // Delicate snow dusting on each gondola's top roof
    if (snowAccumulation > 0.01) {
      ctx.fillStyle = `rgba(255, 252, 250, ${0.86 * snowAccumulation})`;
      ctx.fillRect(
        gx - cabW * 0.45,
        gy + 1.8 * scale,
        cabW * 0.9,
        1.8 * scale * snowAccumulation
      );
    }

    // Soft rim accent bulb
    const bulbPulse = 0.65 + 0.35 * Math.sin(time * 2.2 + i * 0.8);
    ctx.fillStyle = hexToRgba(palette.sunHalo, 0.75 * bulbPulse);
    ctx.beginPath();
    ctx.arc(gx, gy, 1.6 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous Ferris wheel center hub
  const hubGlow = ctx.createRadialGradient(wheelX, hubY, 1, wheelX, hubY, 18 * scale);
  hubGlow.addColorStop(0, hexToRgba(palette.sunCore, 0.65));
  hubGlow.addColorStop(0.5, hexToRgba(palette.sunHalo, 0.22));
  hubGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hubGlow;
  ctx.beginPath();
  ctx.arc(wheelX, hubY, 18 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.silhouette;
  ctx.beginPath();
  ctx.arc(wheelX, hubY, 5.2 * scale, 0, Math.PI * 2);
  ctx.fill();

  // 3. Wooden Boardwalk Pier Pilings, Cross-Bracing, Deck & Handrail
  const pilingCount = 7;
  const pilingBottomY = deckY + seaTotalH * 0.34;
  ctx.fillStyle = palette.silhouette;
  ctx.strokeStyle = palette.silhouette;

  for (let i = 0; i < pilingCount; i++) {
    const t = (i + 0.35) / pilingCount;
    const px = pierStartX + dir * t * (pierLen + 4);
    const pilingW = (4.8 - t * 1.1) * scale;
    const baseY = pilingBottomY - t * seaTotalH * 0.08;

    // Subtle dark vertical water reflection beneath each piling
    const refGrad = ctx.createLinearGradient(px, baseY, px, baseY + 26 * scale);
    refGrad.addColorStop(0, hexToRgba(palette.silhouette, 0.42));
    refGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = refGrad;
    ctx.fillRect(px - pilingW * 0.55, baseY, pilingW * 1.1, 26 * scale);

    // Solid timber piling
    ctx.fillStyle = palette.silhouette;
    ctx.fillRect(px - pilingW * 0.5, deckY, pilingW, baseY - deckY);

    // Diagonal cross-bracing between adjacent pilings
    if (i < pilingCount - 1) {
      const nextT = (i + 1.35) / pilingCount;
      const nextPx = pierStartX + dir * nextT * (pierLen + 4);
      const nextBaseY = pilingBottomY - nextT * seaTotalH * 0.08;
      ctx.lineWidth = 1.2 * scale;
      ctx.beginPath();
      ctx.moveTo(px, deckY + 6 * scale);
      ctx.lineTo(nextPx, (deckY + nextBaseY) * 0.55);
      ctx.moveTo(nextPx, deckY + 6 * scale);
      ctx.lineTo(px, (deckY + baseY) * 0.55);
      ctx.stroke();
    }
  }

  // Pier main wooden deck & side handrail
  const deckMinX = Math.min(pierStartX, pierEndX);
  const deckW = Math.abs(pierEndX - pierStartX);
  const deckH = 7 * scale;
  const railY = deckY - 9 * scale;

  ctx.fillStyle = palette.silhouette;
  ctx.fillRect(deckMinX, deckY, deckW, deckH);
  ctx.fillRect(deckMinX, railY, deckW, 2 * scale);

  const postCount = 16;
  for (let i = 0; i <= postCount; i++) {
    const px = deckMinX + (i / postCount) * deckW;
    ctx.fillRect(px - 0.9 * scale, railY, 1.8 * scale, deckY - railY);
  }

  // Snow accumulation along pier deck & top handrail (ocean below stays snow-free)
  if (snowAccumulation > 0.01) {
    ctx.fillStyle = `rgba(255, 252, 250, ${0.9 * Math.min(1, snowAccumulation * 1.25)})`;
    ctx.fillRect(deckMinX, deckY - 2.6 * scale * snowAccumulation, deckW, 3.2 * scale * snowAccumulation);
    ctx.fillRect(deckMinX, railY - 1.6 * scale * snowAccumulation, deckW, 1.8 * scale * snowAccumulation);
  }

  // 4. Pier Lamp Posts & Draped Warm Catenary String Lights
  const lampCount = 5;
  const lampTopY = deckY - 30 * scale;
  const lampXs: number[] = [];
  for (let i = 0; i < lampCount; i++) {
    const t = (i + 0.2) / lampCount;
    const lx = pierStartX + dir * t * (pierLen * 0.92);
    lampXs.push(lx);

    ctx.fillStyle = palette.silhouette;
    ctx.fillRect(lx - 1.3 * scale, lampTopY, 2.6 * scale, deckY - lampTopY);

    if (snowAccumulation > 0.01) {
      ctx.fillStyle = `rgba(255, 252, 250, ${0.88 * snowAccumulation})`;
      ctx.beginPath();
      ctx.arc(lx, lampTopY - 0.5 * scale, 2.2 * scale * snowAccumulation, Math.PI, 0);
      ctx.fill();
    }
  }

  // Festoon string light cables and softly twinkling warm bulbs
  for (let i = 0; i < lampXs.length - 1; i++) {
    const x1 = lampXs[i];
    const x2 = lampXs[i + 1];
    const midX = (x1 + x2) * 0.5;
    const sagY = lampTopY + 11 * scale;

    ctx.strokeStyle = hexToRgba(palette.silhouette, 0.8);
    ctx.lineWidth = 1.1 * scale;
    ctx.beginPath();
    ctx.moveTo(x1, lampTopY + 2 * scale);
    ctx.quadraticCurveTo(midX, sagY, x2, lampTopY + 2 * scale);
    ctx.stroke();

    const bulbsPerSpan = 4;
    for (let b = 1; b <= bulbsPerSpan; b++) {
      const u = b / (bulbsPerSpan + 1);
      const bx = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * midX + u * u * x2;
      const by =
        (1 - u) * (1 - u) * (lampTopY + 2 * scale) +
        2 * (1 - u) * u * sagY +
        u * u * (lampTopY + 2 * scale);
      const shimmer = 0.78 + 0.22 * Math.sin(time * 3.1 + i * 2.3 + b * 1.4);

      const bGlow = ctx.createRadialGradient(bx, by, 0.5, bx, by, 8.5 * scale);
      bGlow.addColorStop(0, hexToRgba(palette.sunCore, 0.85 * shimmer));
      bGlow.addColorStop(0.45, hexToRgba(palette.sunHalo, 0.32 * shimmer));
      bGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bGlow;
      ctx.beginPath();
      ctx.arc(bx, by, 8.5 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = hexToRgba(palette.sunCore, 0.95 * shimmer);
      ctx.beginPath();
      ctx.arc(bx, by, 1.5 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
