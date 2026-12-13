import type { SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';

export function drawOceanHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  sunY: number,
  sunR: number,
  palette: SunsetPalette,
  time: number
): void {
  const totalH = height - horizonY;
  const shorelineY = horizonY + totalH * 0.56;
  const seaH = shorelineY - horizonY;
  const beachH = height - shorelineY;

  const sunBelowHorizon = Math.max(0, (sunY - horizonY) / sunR);
  const reflectionStrength = Math.max(0.18, 1 - sunBelowHorizon * 0.75);

  const seaGrad = ctx.createLinearGradient(0, horizonY, 0, shorelineY);
  seaGrad.addColorStop(0, palette.lowerMid);
  seaGrad.addColorStop(0.35, palette.waterTint);
  seaGrad.addColorStop(1, palette.silhouetteHighlight);
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, horizonY, width, seaH + 2);

  const rippleRows = 30;
  for (let i = 0; i < rippleRows; i++) {
    const t = i / rippleRows;
    const y = horizonY + Math.pow(t, 1.3) * seaH;
    const rowSpread = sunR * (0.5 + t * 1.9);
    const waveOffset =
      Math.sin(t * 24 - time * 2.4) * (4 + t * 12) +
      Math.cos(t * 14 + time * 1.6) * (2 + t * 6);
    const shimmerW = rowSpread * (0.65 + 0.35 * Math.sin(t * 36 + time * 3.8));
    const alpha = (1 - t * 0.55) * 0.65 * reflectionStrength;

    const grad = ctx.createLinearGradient(
      sunX + waveOffset - shimmerW,
      y,
      sunX + waveOffset + shimmerW,
      y
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.3, hexToRgba(palette.sunHalo, alpha * 0.7));
    grad.addColorStop(0.5, hexToRgba(palette.sunCore, alpha));
    grad.addColorStop(0.7, hexToRgba(palette.sunHalo, alpha * 0.7));
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = grad;
    ctx.fillRect(sunX + waveOffset - shimmerW, y, shimmerW * 2, Math.max(1.5, seaH / rippleRows));
  }

  const beachGrad = ctx.createLinearGradient(0, shorelineY, 0, height);
  beachGrad.addColorStop(0, palette.silhouetteHighlight);
  beachGrad.addColorStop(0.32, palette.waterTint);
  beachGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = beachGrad;
  ctx.fillRect(0, shorelineY, width, beachH);

  const wetGlow = ctx.createRadialGradient(
    sunX,
    shorelineY + beachH * 0.25,
    sunR * 0.2,
    sunX,
    shorelineY + beachH * 0.45,
    sunR * 3.4
  );
  wetGlow.addColorStop(0, hexToRgba(palette.sunCore, 0.34 * reflectionStrength));
  wetGlow.addColorStop(0.45, hexToRgba(palette.sunHalo, 0.2 * reflectionStrength));
  wetGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wetGlow;
  ctx.fillRect(0, shorelineY, width, beachH);

  const waveLayers = 3;
  for (let w = 0; w < waveLayers; w++) {
    const cycle = (time * 0.22 + w / waveLayers) % 1;
    const waveBaseY =
      shorelineY - seaH * 0.14 + Math.pow(cycle, 1.15) * (beachH * 0.48 + seaH * 0.14);
    const foamAlpha = Math.sin(cycle * Math.PI) * 0.65;

    if (foamAlpha > 0.02) {
      ctx.fillStyle = hexToRgba(palette.silhouette, foamAlpha * 0.45);
      ctx.beginPath();
      ctx.moveTo(0, waveBaseY + 6);
      for (let x = 0; x <= width + 20; x += 20) {
        const curve =
          Math.sin(x * 0.0045 + w * 2.1) * 9 +
          Math.cos(x * 0.011 - time * 0.8 + w) * 3.5;
        ctx.lineTo(x, waveBaseY + curve);
      }
      ctx.lineTo(width, waveBaseY + 8);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = hexToRgba(palette.sunCore, foamAlpha * 0.85);
      ctx.lineWidth = 1.6 + cycle * 1.2;
      ctx.beginPath();
      for (let x = 0; x <= width + 20; x += 20) {
        const curve =
          Math.sin(x * 0.0045 + w * 2.1) * 9 +
          Math.cos(x * 0.011 - time * 0.8 + w) * 3.5;
        if (x === 0) ctx.moveTo(x, waveBaseY + curve);
        else ctx.lineTo(x, waveBaseY + curve);
      }
      ctx.stroke();

      ctx.strokeStyle = hexToRgba(palette.horizon, foamAlpha * 0.42);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= width + 20; x += 20) {
        const curve =
          Math.sin(x * 0.0045 + w * 2.1 + 0.4) * 8 +
          Math.cos(x * 0.011 - time * 0.8 + w) * 3;
        if (x === 0) ctx.moveTo(x, waveBaseY - 4 + curve);
        else ctx.lineTo(x, waveBaseY - 4 + curve);
      }
      ctx.stroke();
    }
  }

  const poolX = sunX + (sunX > width * 0.5 ? -width * 0.16 : width * 0.16);
  const poolY = shorelineY + beachH * 0.62;
  const poolGrad = ctx.createRadialGradient(poolX, poolY, 4, poolX, poolY, width * 0.14);
  poolGrad.addColorStop(0, hexToRgba(palette.sunHalo, 0.34 * reflectionStrength));
  poolGrad.addColorStop(0.6, hexToRgba(palette.lowerMid, 0.22));
  poolGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = poolGrad;
  ctx.beginPath();
  ctx.ellipse(poolX, poolY, width * 0.14, beachH * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let s = 0; s < 18; s++) {
    const t = (s * 0.19 + time * 0.035) % 1;
    const sy = horizonY + Math.pow(t, 1.3) * seaH;
    const spread = sunR * (0.35 + t * 1.5);
    const sx = sunX + Math.sin(s * 3.7 + time * 1.4) * spread;
    const twinkle = Math.max(0, Math.sin(time * 4.2 + s * 2.1));

    if (twinkle > 0.25) {
      ctx.fillStyle = hexToRgba(
        palette.sunCore,
        twinkle * (1 - t * 0.5) * 0.7 * reflectionStrength
      );
      ctx.fillRect(sx - 2, sy, 4 + t * 3, 1.2);
    }
  }
}
