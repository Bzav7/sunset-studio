import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { getSceneScale, isFeatureOnLeft, VOLCANO_LAYOUT } from './layout';

export function drawVolcanoHorizon(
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
  const waterY = horizonY + totalH * VOLCANO_LAYOUT.waterRatio;
  const waterH = height - waterY;
  const onLeft = isFeatureOnLeft(sunX, width);

  // 1. Opaque Atmospheric & Far Volcanic Island Base across horizonY..waterY
  const landGrad = ctx.createLinearGradient(0, horizonY - 2, 0, waterY + 4);
  landGrad.addColorStop(0, palette.lowerMid);
  landGrad.addColorStop(1, palette.silhouetteHighlight);
  ctx.fillStyle = landGrad;
  ctx.fillRect(0, horizonY - 2, width, waterY - horizonY + 6);

  // Distant volcanic caldera rim ridges behind the main cone
  const p1 = rng() * 12;
  const ridgePts: Point[] = [];
  const segs = 36;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = t * width;
    const h =
      height * 0.045 +
      Math.sin(t * Math.PI * 3.4 + p1) * height * 0.025 +
      Math.cos(t * Math.PI * 6.5) * height * 0.012;
    ridgePts.push({ x, y: waterY - h });
  }

  const traceBackRidge = () => {
    ctx.beginPath();
    ctx.moveTo(0, waterY + 2);
    ridgePts.forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.lineTo(width, waterY + 2);
    ctx.closePath();
  };

  ctx.fillStyle = palette.silhouetteHighlight;
  traceBackRidge();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    ctx.save();
    traceBackRidge();
    ctx.clip();
    const depth = 7.5 * scale * snowAccumulation;
    ctx.beginPath();
    ridgePts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y - 2);
      else ctx.lineTo(p.x, p.y - 2);
    });
    for (let i = ridgePts.length - 1; i >= 0; i--) {
      ctx.lineTo(ridgePts[i].x, ridgePts[i].y + depth);
    }
    ctx.closePath();
    ctx.fillStyle = `rgba(255, 252, 250, ${0.72 * snowAccumulation})`;
    ctx.fill();
    ctx.restore();
  }

  // 2. Stratovolcano Cone & Volcanic Plume Geometry
  const peakX = onLeft ? width * 0.35 : width * 0.65;
  const peakY = horizonY - height * 0.22;
  const craterHalfW = Math.min(width * 0.042, 34 * scale);
  const coneHalfBase = Math.min(width * 0.38, height * 0.56);
  const windDir = onLeft ? 1 : -1;
  const craterPulse = 0.78 + 0.22 * Math.sin(time * 1.8);

  // Subtle molten crater glow blooming behind & above the notched summit rim
  const glowR = Math.max(craterHalfW * 3.4, 88 * scale);
  const craterGlow = ctx.createRadialGradient(
    peakX,
    peakY + 4 * scale,
    craterHalfW * 0.25,
    peakX,
    peakY - 6 * scale,
    glowR
  );
  craterGlow.addColorStop(0, hexToRgba(palette.sunCore, 0.72 * craterPulse));
  craterGlow.addColorStop(0.32, hexToRgba(palette.sunHalo, 0.36 * craterPulse));
  craterGlow.addColorStop(0.7, hexToRgba(palette.horizon, 0.14 * craterPulse));
  craterGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = craterGlow;
  ctx.beginPath();
  ctx.arc(peakX, peakY - 4 * scale, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Slow-Drifting Backlit Volcanic Plume rising & curving downwind from the caldera notch
  const puffCount = 14;
  for (let i = 0; i < puffCount; i++) {
    const t = (time * 0.055 + i / puffCount) % 1;
    const rise = Math.pow(t, 0.76) * height * 0.25;
    const drift = Math.pow(t, 1.35) * width * 0.22 * windDir;
    const wobble = Math.sin(time * 0.65 + i * 2.1 + t * 2.5) * (4 + t * 14) * scale;
    const px = peakX + drift + wobble;
    const py = peakY - rise;
    const pr = craterHalfW * 0.7 + t * 44 * scale;
    const alpha = Math.sin(t * Math.PI) * 0.34;

    if (alpha > 0.01) {
      // Base atmospheric ash/smoke puff (smooth across full lifetime)
      const pGrad = ctx.createRadialGradient(px, py + pr * 0.25, pr * 0.1, px, py, pr);
      pGrad.addColorStop(0, hexToRgba(palette.lowerMid, alpha * 0.92));
      pGrad.addColorStop(0.6, hexToRgba(palette.upperMid, alpha * 0.75));
      pGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();

      // Smoothly fading warm crater backlight near the summit (no abrupt color switch)
      const warmth = Math.pow(Math.max(0, 1 - t / 0.48), 1.5) * craterPulse;
      if (warmth > 0.02) {
        const warmGrad = ctx.createRadialGradient(px, py + pr * 0.3, pr * 0.08, px, py, pr * 0.9);
        warmGrad.addColorStop(0, hexToRgba(palette.sunHalo, alpha * 1.15 * warmth));
        warmGrad.addColorStop(0.55, hexToRgba(palette.horizon, alpha * 0.55 * warmth));
        warmGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = warmGrad;
        ctx.beginPath();
        ctx.arc(px, py, pr * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Occasional tiny luminous embers drifting upward out of the crater
  const emberCount = 10;
  for (let e = 0; e < emberCount; e++) {
    const cycle = (time * 0.18 + e * 0.37) % 1;
    const ex =
      peakX +
      (Math.sin(e * 4.3) * craterHalfW * 0.65) +
      cycle * width * 0.055 * windDir +
      Math.sin(time * 2.6 + e * 2.1) * 5 * scale;
    const ey = peakY - cycle * height * 0.14;
    const alpha = Math.sin(cycle * Math.PI) * 0.85;
    const r = (1.1 + (e % 3) * 0.45) * scale;

    ctx.fillStyle = hexToRgba(palette.sunCore, alpha);
    ctx.beginPath();
    ctx.arc(ex, ey, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Graceful Concave Stratovolcano Cone Silhouette with Notched Summit Crater
  const traceVolcano = () => {
    ctx.beginPath();
    ctx.moveTo(peakX - coneHalfBase, waterY + 3);
    ctx.quadraticCurveTo(
      peakX - coneHalfBase * 0.34,
      waterY - (waterY - peakY) * 0.26,
      peakX - craterHalfW,
      peakY
    );
    // Realistic indented caldera notch across the top
    ctx.quadraticCurveTo(
      peakX,
      peakY + 7 * scale,
      peakX + craterHalfW,
      peakY + 1.5 * scale
    );
    ctx.quadraticCurveTo(
      peakX + coneHalfBase * 0.36,
      waterY - (waterY - peakY) * 0.28,
      peakX + coneHalfBase,
      waterY + 3
    );
    ctx.closePath();
  };

  ctx.fillStyle = palette.silhouette;
  traceVolcano();
  ctx.fill();

  // Silhouette-clipped snow on lower & mid outer flanks ONLY (melts cleanly below the warm crater rim!)
  if (snowAccumulation > 0.01) {
    ctx.save();
    traceVolcano();
    ctx.clip();

    const coneH = waterY - peakY;
    // Keep top 28% near the hot molten summit crater free of snow
    const meltLineY = peakY + coneH * 0.28;
    const bandThickness = 24 * scale * snowAccumulation;

    const snowGrad = ctx.createLinearGradient(0, meltLineY, 0, waterY);
    snowGrad.addColorStop(0, 'rgba(255, 252, 250, 0)');
    snowGrad.addColorStop(0.18, `rgba(255, 252, 250, ${0.86 * snowAccumulation})`);
    snowGrad.addColorStop(0.75, hexToRgba(palette.sunCore, 0.52 * snowAccumulation));
    snowGrad.addColorStop(1, 'rgba(255, 252, 250, 0.1)');
    ctx.fillStyle = snowGrad;

    // Left outer flank snow blanket (below meltLineY)
    ctx.beginPath();
    ctx.moveTo(peakX - coneHalfBase, waterY + 2);
    ctx.quadraticCurveTo(
      peakX - coneHalfBase * 0.34,
      waterY - coneH * 0.26,
      peakX - craterHalfW,
      peakY
    );
    ctx.lineTo(peakX - craterHalfW + bandThickness * 1.4, peakY);
    ctx.quadraticCurveTo(
      peakX - coneHalfBase * 0.34 + bandThickness * 1.6,
      waterY - coneH * 0.26 + bandThickness,
      peakX - coneHalfBase + bandThickness * 2.2,
      waterY + 2
    );
    ctx.closePath();
    ctx.fill();

    // Right outer flank snow blanket (below meltLineY)
    ctx.beginPath();
    ctx.moveTo(peakX + coneHalfBase, waterY + 2);
    ctx.quadraticCurveTo(
      peakX + coneHalfBase * 0.36,
      waterY - coneH * 0.28,
      peakX + craterHalfW,
      peakY + 1.5 * scale
    );
    ctx.lineTo(peakX + craterHalfW - bandThickness * 1.4, peakY + 1.5 * scale);
    ctx.quadraticCurveTo(
      peakX + coneHalfBase * 0.36 - bandThickness * 1.6,
      waterY - coneH * 0.28 + bandThickness,
      peakX + coneHalfBase - bandThickness * 2.2,
      waterY + 2
    );
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // Subtle glowing magma rim highlight directly inside the crater notch
  ctx.strokeStyle = hexToRgba(palette.sunCore, 0.72 * craterPulse);
  ctx.lineWidth = 2.0 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(peakX - craterHalfW * 0.78, peakY + 1.2 * scale);
  ctx.quadraticCurveTo(peakX, peakY + 6.5 * scale, peakX + craterHalfW * 0.78, peakY + 2.2 * scale);
  ctx.stroke();

  // 3. Dark Caldera Bay Water (waterY..height, liquid & snow-free; matches weather.ts)
  const bayGrad = ctx.createLinearGradient(0, waterY, 0, height);
  bayGrad.addColorStop(0, palette.waterTint);
  bayGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = bayGrad;
  ctx.fillRect(0, waterY, width, waterH + 2);

  // Sun reflection path across the caldera bay
  const sunBelowHorizon = Math.max(0, (sunY - horizonY) / Math.max(1, sunR));
  const reflectionStrength = Math.max(0.18, 1 - sunBelowHorizon * 0.75);
  for (let i = 0; i < 24; i++) {
    const t = i / 24;
    const ry = waterY + Math.pow(t, 1.2) * waterH;
    const rw = sunR * (0.48 + t * 1.85);
    const rx = sunX + Math.sin(time * 2.1 + i * 1.3) * 12 * scale - rw * 0.5;
    ctx.fillStyle = hexToRgba(palette.sunHalo, (1 - t * 0.58) * 0.44 * reflectionStrength);
    ctx.fillRect(rx, ry, rw, Math.max(1.5, 2 * scale));
  }

  // Faint warm ember shimmer reflected in the dark bay water directly beneath the volcano summit
  for (let i = 0; i < 10; i++) {
    const t = i / 10;
    const ry = waterY + 6 + t * (waterH - 12);
    const rw = (18 + t * 34) * scale;
    const rx = peakX + Math.sin(time * 1.9 + i * 1.7) * 8 * scale - rw * 0.5;
    ctx.fillStyle = hexToRgba(palette.sunHalo, (1 - t * 0.6) * 0.22 * craterPulse);
    ctx.fillRect(rx, ry, rw, 1.5 * scale);
  }
}
