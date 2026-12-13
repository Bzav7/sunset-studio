import type { SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';

export function drawWindmillsHorizon(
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
  const canalY = horizonY + (height - horizonY) * 0.34;
  const waterH = height - canalY;

  // Distant polder fields
  ctx.fillStyle = hexToRgba(palette.lowerMid, 0.55);
  ctx.fillRect(0, horizonY - 4, width, canalY - horizonY + 6);

  // Snow blankets the distant polder pasture
  if (snowAccumulation > 0.01) {
    const fieldSnowH = (canalY - horizonY) * 0.65 * snowAccumulation;
    ctx.fillStyle = `rgba(255, 252, 250, ${0.52 * snowAccumulation})`;
    ctx.fillRect(0, horizonY - 2, width, fieldSnowH);
  }

  // Canal water remains open & snow-free
  const waterGrad = ctx.createLinearGradient(0, canalY, 0, height);
  waterGrad.addColorStop(0, palette.waterTint);
  waterGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, canalY, width, waterH);

  const sunBelowHorizon = Math.max(0, (sunY - horizonY) / sunR);
  const reflectionStrength = Math.max(0.18, 1 - sunBelowHorizon * 0.75);
  for (let i = 0; i < 26; i++) {
    const t = i / 26;
    const ry = canalY + Math.pow(t, 1.25) * waterH;
    const rw = sunR * (0.45 + t * 1.9);
    const rx = sunX + Math.sin(t * 20 - time * 2.2) * (5 + t * 12) - rw * 0.5;
    ctx.fillStyle = hexToRgba(palette.sunHalo, (1 - t * 0.6) * 0.45 * reflectionStrength);
    ctx.fillRect(rx, ry, rw, 2);
  }

  // Far canal embankment (accumulates snow along top edge)
  ctx.fillStyle = palette.silhouetteHighlight;
  ctx.fillRect(0, canalY - 6, width, 8);
  if (snowAccumulation > 0.01) {
    ctx.fillStyle = `rgba(255, 252, 250, ${0.84 * snowAccumulation})`;
    ctx.fillRect(0, canalY - 6 - 3 * snowAccumulation, width, 4 * snowAccumulation);
  }

  const drawWindmill = (
    mx: number,
    baseY: number,
    scale: number,
    rotSpeed: number,
    phaseOffset: number,
    bodyColor: string,
    hasLitWindow: boolean
  ) => {
    const towerH = 68 * scale;
    const baseW = 24 * scale;
    const topW = 12 * scale;
    const sailLen = 54 * scale;
    const hubY = baseY - towerH + 6 * scale;

    ctx.save();
    ctx.fillStyle = bodyColor;

    ctx.beginPath();
    ctx.moveTo(mx - baseW * 0.5, baseY);
    ctx.lineTo(mx - topW * 0.5, baseY - towerH);
    ctx.lineTo(mx + topW * 0.5, baseY - towerH);
    ctx.lineTo(mx + baseW * 0.5, baseY);
    ctx.closePath();
    ctx.fill();

    // Gallery stage & snow accumulation on stage & dome cap
    ctx.fillRect(mx - baseW * 0.68, baseY - towerH * 0.46, baseW * 1.36, 2.5 * scale);

    ctx.beginPath();
    ctx.arc(mx, baseY - towerH, topW * 0.55, Math.PI, 0);
    ctx.fill();

    if (snowAccumulation > 0.01) {
      ctx.fillStyle = `rgba(255, 252, 250, ${0.86 * snowAccumulation})`;
      ctx.fillRect(
        mx - baseW * 0.68,
        baseY - towerH * 0.46 - 2.2 * scale * snowAccumulation,
        baseW * 1.36,
        2.2 * scale * snowAccumulation
      );
      ctx.beginPath();
      ctx.arc(mx, baseY - towerH, topW * 0.58, Math.PI + 0.25, -0.25);
      ctx.lineWidth = 2.4 * scale * snowAccumulation;
      ctx.strokeStyle = `rgba(255, 252, 250, ${0.88 * snowAccumulation})`;
      ctx.stroke();
      ctx.fillStyle = bodyColor;
    }

    if (hasLitWindow) {
      ctx.fillStyle = hexToRgba(palette.sunCore, 0.8);
      ctx.fillRect(mx - 2 * scale, baseY - towerH * 0.32, 4 * scale, 5 * scale);
      ctx.fillStyle = bodyColor;
    }

    ctx.translate(mx, hubY);
    ctx.rotate(time * rotSpeed + phaseOffset);
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = Math.max(1.4, 2.2 * scale);

    for (let b = 0; b < 4; b++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -sailLen);
      ctx.stroke();

      ctx.lineWidth = Math.max(0.9, 1.2 * scale);
      ctx.strokeRect(1.5 * scale, -sailLen * 0.94, 7.5 * scale, sailLen * 0.72);
      for (let r = 1; r <= 5; r++) {
        const rungY = -sailLen * (0.22 + (r / 6) * 0.72);
        ctx.beginPath();
        ctx.moveTo(0, rungY);
        ctx.lineTo(9 * scale, rungY);
        ctx.stroke();
      }
      ctx.lineWidth = Math.max(1.4, 2.2 * scale);
    }

    ctx.beginPath();
    ctx.arc(0, 0, 3 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawWindmill(width * 0.22, canalY - 3, 0.62, 0.35, 0.4, palette.silhouetteHighlight, false);
  drawWindmill(width * 0.64, canalY - 3, 0.55, 0.31, 1.8, palette.silhouetteHighlight, false);

  const heroOnLeft = sunX > width * 0.48;
  const heroX = heroOnLeft ? width * 0.28 : width * 0.74;
  const bankY = canalY + waterH * 0.24;

  const drawNearBankPath = () => {
    ctx.beginPath();
    if (heroOnLeft) {
      ctx.moveTo(0, bankY + 14);
      ctx.lineTo(0, bankY - 12);
      ctx.quadraticCurveTo(width * 0.25, bankY - 10, width * 0.42, bankY + 14);
    } else {
      ctx.moveTo(width, bankY + 14);
      ctx.lineTo(width, bankY - 12);
      ctx.quadraticCurveTo(width * 0.75, bankY - 10, width * 0.58, bankY + 14);
    }
    ctx.closePath();
  };

  ctx.fillStyle = palette.silhouette;
  drawNearBankPath();
  ctx.fill();

  // Snow accumulates on the foreground canal bank peninsula only
  if (snowAccumulation > 0.01) {
    ctx.save();
    drawNearBankPath();
    ctx.clip();
    const bankSnowH = 8 * snowAccumulation;
    ctx.fillStyle = `rgba(255, 252, 250, ${0.88 * snowAccumulation})`;
    ctx.fillRect(0, bankY - 14, width, bankSnowH + 8);
    ctx.restore();
  }

  drawWindmill(heroX, bankY - 4, 1.25, 0.42, 0.9, palette.silhouette, true);

  ctx.strokeStyle = palette.silhouette;
  ctx.lineCap = 'round';
  const reedClusters = 28;
  for (let i = 0; i < reedClusters; i++) {
    const rx = (i / (reedClusters - 1)) * width + (rng() - 0.5) * 20;
    const clusterH = (18 + rng() * 26) * (i < 5 || i > reedClusters - 6 ? 1.4 : 0.75);
    const sway = Math.sin(time * 1.9 + i * 0.7) * 5;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(rx, height);
    ctx.quadraticCurveTo(rx + sway * 0.4, height - clusterH * 0.5, rx + sway, height - clusterH);
    ctx.stroke();
  }
}
