import type { SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { drawOceanHorizon } from './ocean';

export function drawLighthouseHorizon(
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
  // Open sea & surf stay snow-free; snow builds up on the rocky headland cliff, lighthouse cap & cottage roof!
  drawOceanHorizon(ctx, width, height, horizonY, sunX, sunY, sunR, palette, time);

  const onLeft = sunX > width * 0.45;
  const cliffW = width * 0.34;
  const cliffH = height * 0.16;
  const cliffTopY = horizonY + (height - horizonY) * 0.14 - cliffH;

  const drawCliffPath = () => {
    ctx.beginPath();
    if (onLeft) {
      ctx.moveTo(0, height);
      ctx.lineTo(0, cliffTopY);
      ctx.lineTo(cliffW * 0.55, cliffTopY + cliffH * 0.08);
      ctx.lineTo(cliffW * 0.78, cliffTopY + cliffH * 0.45);
      ctx.lineTo(cliffW, height);
    } else {
      ctx.moveTo(width, height);
      ctx.lineTo(width, cliffTopY);
      ctx.lineTo(width - cliffW * 0.55, cliffTopY + cliffH * 0.08);
      ctx.lineTo(width - cliffW * 0.78, cliffTopY + cliffH * 0.45);
      ctx.lineTo(width - cliffW, height);
    }
    ctx.closePath();
  };

  ctx.fillStyle = palette.silhouette;
  drawCliffPath();
  ctx.fill();

  // Snow pack accumulates on top plateau & upper ledges of the headland cliff
  if (snowAccumulation > 0.01) {
    ctx.save();
    drawCliffPath();
    ctx.clip();

    const plateauSnow = (8 + cliffH * 0.16) * snowAccumulation;
    ctx.beginPath();
    if (onLeft) {
      ctx.moveTo(0, cliffTopY - 2);
      ctx.lineTo(cliffW * 0.55, cliffTopY + cliffH * 0.08 - 2);
      ctx.lineTo(cliffW * 0.78, cliffTopY + cliffH * 0.45 - 2);
      ctx.lineTo(cliffW * 0.78, cliffTopY + cliffH * 0.45 + plateauSnow * 0.65);
      ctx.lineTo(cliffW * 0.55, cliffTopY + cliffH * 0.08 + plateauSnow);
      ctx.lineTo(0, cliffTopY + plateauSnow);
    } else {
      ctx.moveTo(width, cliffTopY - 2);
      ctx.lineTo(width - cliffW * 0.55, cliffTopY + cliffH * 0.08 - 2);
      ctx.lineTo(width - cliffW * 0.78, cliffTopY + cliffH * 0.45 - 2);
      ctx.lineTo(width - cliffW * 0.78, cliffTopY + cliffH * 0.45 + plateauSnow * 0.65);
      ctx.lineTo(width - cliffW * 0.55, cliffTopY + cliffH * 0.08 + plateauSnow);
      ctx.lineTo(width, cliffTopY + plateauSnow);
    }
    ctx.closePath();

    const cliffSnowGrad = ctx.createLinearGradient(0, cliffTopY, 0, cliffTopY + cliffH * 0.6);
    cliffSnowGrad.addColorStop(0, `rgba(255, 252, 250, ${0.9 * snowAccumulation})`);
    cliffSnowGrad.addColorStop(1, hexToRgba(palette.sunCore, 0.55 * snowAccumulation));
    ctx.fillStyle = cliffSnowGrad;
    ctx.fill();
    ctx.restore();
  }

  const sprayX = onLeft ? cliffW * 0.85 : width - cliffW * 0.85;
  const sprayY = horizonY + (height - horizonY) * 0.35;
  const sprayPulse = 0.65 + 0.35 * Math.sin(time * 2.5);
  const sprayGrad = ctx.createRadialGradient(sprayX, sprayY, 2, sprayX, sprayY, 36 * sprayPulse);
  sprayGrad.addColorStop(0, hexToRgba(palette.horizon, 0.35));
  sprayGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sprayGrad;
  ctx.beginPath();
  ctx.arc(sprayX, sprayY, 36 * sprayPulse, 0, Math.PI * 2);
  ctx.fill();

  const lhX = onLeft ? cliffW * 0.38 : width - cliffW * 0.38;
  const lhBaseY = cliffTopY + cliffH * 0.06;
  const towerH = height * 0.17;
  const lanternY = lhBaseY - towerH;

  const beamAngle = Math.sin(time * 0.85) * 0.42 + (onLeft ? 0.18 : Math.PI - 0.18);
  const beamLen = width * 0.85;
  const beamSpread = 0.085;

  ctx.save();
  const beamGrad = ctx.createRadialGradient(lhX, lanternY, 4, lhX, lanternY, beamLen);
  beamGrad.addColorStop(0, hexToRgba(palette.sunCore, 0.55));
  beamGrad.addColorStop(0.35, hexToRgba(palette.sunHalo, 0.18));
  beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beamGrad;

  ctx.beginPath();
  ctx.moveTo(lhX, lanternY);
  ctx.lineTo(
    lhX + Math.cos(beamAngle - beamSpread) * beamLen,
    lanternY + Math.sin(beamAngle - beamSpread) * beamLen
  );
  ctx.lineTo(
    lhX + Math.cos(beamAngle + beamSpread) * beamLen,
    lanternY + Math.sin(beamAngle + beamSpread) * beamLen
  );
  ctx.closePath();
  ctx.fill();

  const backAngle = beamAngle + Math.PI;
  ctx.beginPath();
  ctx.moveTo(lhX, lanternY);
  ctx.lineTo(
    lhX + Math.cos(backAngle - beamSpread) * beamLen * 0.75,
    lanternY + Math.sin(backAngle - beamSpread) * beamLen * 0.75
  );
  ctx.lineTo(
    lhX + Math.cos(backAngle + beamSpread) * beamLen * 0.75,
    lanternY + Math.sin(backAngle + beamSpread) * beamLen * 0.75
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = palette.silhouette;
  ctx.beginPath();
  ctx.moveTo(lhX - 11, lhBaseY + 6);
  ctx.lineTo(lhX - 6, lanternY + 8);
  ctx.lineTo(lhX + 6, lanternY + 8);
  ctx.lineTo(lhX + 11, lhBaseY + 6);
  ctx.closePath();
  ctx.fill();

  ctx.fillRect(lhX - 9, lanternY + 6, 18, 2.5);
  ctx.fillRect(lhX - 5, lanternY - 5, 10, 11);
  ctx.beginPath();
  ctx.arc(lhX, lanternY - 5, 5.5, Math.PI, 0);
  ctx.fill();

  const cotX = onLeft ? lhX - 30 : lhX + 10;
  ctx.fillRect(cotX, lhBaseY - 12, 20, 16);
  ctx.beginPath();
  ctx.moveTo(cotX - 2, lhBaseY - 12);
  ctx.lineTo(cotX + 10, lhBaseY - 21);
  ctx.lineTo(cotX + 22, lhBaseY - 12);
  ctx.closePath();
  ctx.fill();

  // Snow caps on lighthouse dome, lantern gallery & keeper's cottage roof
  if (snowAccumulation > 0.01) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 252, 250, ${0.9 * snowAccumulation})`;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.6 * snowAccumulation;

    // Lantern dome snow cap
    ctx.beginPath();
    ctx.arc(lhX, lanternY - 5, 5.8, Math.PI + 0.25, -0.25);
    ctx.stroke();

    // Cottage pitched roof snow cap
    ctx.lineWidth = 3 * snowAccumulation;
    ctx.beginPath();
    ctx.moveTo(cotX - 2, lhBaseY - 12.5);
    ctx.lineTo(cotX + 10, lhBaseY - 21.5);
    ctx.lineTo(cotX + 22, lhBaseY - 12.5);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = palette.sunCore;
  ctx.beginPath();
  ctx.arc(lhX, lanternY, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cotX + 7, lhBaseY - 7, 5, 5);
}
