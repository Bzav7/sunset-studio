import type { SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';

export function drawCityHorizon(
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
  const waterY = horizonY + (height - horizonY) * 0.34;
  const harborH = height - waterY;

  const bridgeSpanStart = width * 0.04;
  const bridgeSpanEnd = width * 0.96;
  const tower1X = width * 0.24;
  const tower2X = width * 0.76;
  const deckY = waterY - 14;
  const towerTopY = waterY - height * 0.16;

  ctx.strokeStyle = hexToRgba(palette.silhouetteHighlight, 0.72);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(bridgeSpanStart, deckY + 4);
  ctx.quadraticCurveTo(width * 0.5, deckY - 6, bridgeSpanEnd, deckY + 4);
  ctx.stroke();

  ctx.lineWidth = 3.5;
  [tower1X, tower2X].forEach((tx) => {
    ctx.beginPath();
    ctx.moveTo(tx - 3, waterY);
    ctx.lineTo(tx - 2, towerTopY);
    ctx.moveTo(tx + 3, waterY);
    ctx.lineTo(tx + 2, towerTopY);
    ctx.stroke();
  });

  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(bridgeSpanStart, deckY + 4);
  ctx.quadraticCurveTo(tower1X * 0.65, deckY - 4, tower1X, towerTopY);
  ctx.quadraticCurveTo(width * 0.5, deckY - 10, tower2X, towerTopY);
  ctx.quadraticCurveTo(
    tower2X + (bridgeSpanEnd - tower2X) * 0.35,
    deckY - 4,
    bridgeSpanEnd,
    deckY + 4
  );
  ctx.stroke();

  const towerCount = Math.max(14, Math.floor(width / 52));
  for (let i = 0; i < towerCount; i++) {
    const t = i / (towerCount - 1);
    const clusterEnvelope = Math.exp(-Math.pow((t - 0.52) / 0.34, 2));
    const bw = 24 + rng() * 34;
    const bh = (24 + rng() * height * 0.18) * (0.45 + clusterEnvelope * 0.85);
    const bx = t * (width - bw);
    const by = waterY - bh;

    ctx.fillStyle = palette.silhouette;
    ctx.fillRect(bx, by, bw, bh + 2);

    // Snow accumulates on flat skyscraper roofs & crown ledges
    if (snowAccumulation > 0.01) {
      const roofSnowH = 3.8 * snowAccumulation;
      ctx.fillStyle = `rgba(255, 252, 250, ${0.88 * Math.min(1, snowAccumulation * 1.25)})`;
      ctx.fillRect(bx - 0.5, by - roofSnowH * 0.7, bw + 1, roofSnowH);
    }

    if (bh > height * 0.12) {
      const crownW = bw * 0.62;
      const crownH = 12 + rng() * 10;
      const crownX = bx + (bw - crownW) * 0.5;
      const crownY = by - crownH;
      ctx.fillStyle = palette.silhouette;
      ctx.fillRect(crownX, crownY, crownW, crownH);

      if (snowAccumulation > 0.01) {
        const crownSnowH = 3.2 * snowAccumulation;
        ctx.fillStyle = `rgba(255, 252, 250, ${0.88 * Math.min(1, snowAccumulation * 1.25)})`;
        ctx.fillRect(crownX - 0.5, crownY - crownSnowH * 0.7, crownW + 1, crownSnowH);
      }

      if (rng() > 0.45) {
        const spireX = bx + bw * 0.5;
        const spireH = 14 + rng() * 16;
        ctx.fillStyle = palette.silhouette;
        ctx.fillRect(spireX - 1, by - crownH - spireH, 2, spireH);

        const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(time * 3.4 + i * 1.7));
        ctx.fillStyle = hexToRgba(palette.sunHalo, pulse);
        ctx.beginPath();
        ctx.arc(spireX, by - crownH - spireH - 1, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.silhouette;
      }
    }

    ctx.fillStyle = hexToRgba(palette.sunCore, 0.62);
    const cols = Math.floor((bw - 8) / 6);
    const rows = Math.floor((bh - 10) / 8);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (rng() > 0.64) {
          ctx.fillRect(bx + 5 + c * 6, by + 6 + r * 8, 2.5, 3.5);
        }
      }
    }
  }

  // Harbor water stays liquid and snow-free
  const harborGrad = ctx.createLinearGradient(0, waterY, 0, height);
  harborGrad.addColorStop(0, palette.waterTint);
  harborGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = harborGrad;
  ctx.fillRect(0, waterY, width, harborH);

  const sunBelowHorizon = Math.max(0, (sunY - horizonY) / sunR);
  const reflectionStrength = Math.max(0.18, 1 - sunBelowHorizon * 0.75);
  for (let i = 0; i < 24; i++) {
    const t = i / 24;
    const ry = waterY + t * harborH;
    const rw = sunR * (0.5 + t * 2.0);
    const rx = sunX + Math.sin(time * 2.3 + i * 1.3) * 14 - rw * 0.5;
    ctx.fillStyle = hexToRgba(palette.sunHalo, (1 - t * 0.6) * 0.42 * reflectionStrength);
    ctx.fillRect(rx, ry, rw, 2);
  }

  // Waterfront seawall promenade (accumulates thin snow strip along embankment)
  ctx.fillStyle = palette.silhouette;
  ctx.fillRect(0, waterY - 3, width, 5);
  if (snowAccumulation > 0.01) {
    ctx.fillStyle = `rgba(255, 252, 250, ${0.75 * snowAccumulation})`;
    ctx.fillRect(0, waterY - 4, width, 2 * snowAccumulation);
  }

  for (let car = 0; car < 9; car++) {
    const dir = car % 2 === 0 ? 1 : -1;
    const speed = 0.04 + (car % 3) * 0.015;
    const pos = (((car * 0.13 + time * speed * dir) % 1) + 1) % 1;
    const cx = pos * width;
    ctx.fillStyle = dir > 0 ? palette.sunCore : palette.sunHalo;
    ctx.fillRect(cx, waterY - 2, 4, 1.8);
  }

  const ferryX = (((time * 0.018 + 0.15) % 1.2) - 0.1) * width;
  const ferryY = waterY + harborH * 0.42 + Math.sin(time * 2.2) * 1.5;
  ctx.fillStyle = palette.silhouette;
  ctx.beginPath();
  ctx.moveTo(ferryX - 24, ferryY);
  ctx.lineTo(ferryX + 26, ferryY);
  ctx.lineTo(ferryX + 19, ferryY + 6);
  ctx.lineTo(ferryX - 19, ferryY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(ferryX - 13, ferryY - 5, 25, 5);

  ctx.fillStyle = palette.sunCore;
  for (let p = -10; p <= 8; p += 6) {
    ctx.fillRect(ferryX + p, ferryY - 3, 3, 2);
  }
}
