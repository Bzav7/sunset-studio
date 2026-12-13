import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { drawSnowCapOnCurve } from '../snowCap';

export function drawForestHorizon(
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
  const ridgePts: Point[] = [];
  for (let x = 0; x <= width + 20; x += 20) {
    const y = horizonY - 8 + Math.sin(x * 0.004) * 18;
    ridgePts.push({ x, y });
  }

  ctx.fillStyle = palette.silhouetteHighlight;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ridgePts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, ridgePts, 8, snowAccumulation, palette, 0.65);
  }

  const drawPineRow = (
    baseY: number,
    minH: number,
    maxH: number,
    density: number,
    color: string,
    swayAmp: number,
    isForeground: boolean
  ) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, baseY, width, height - baseY);

    // Forest floor snow blanket builds up beneath the pines
    if (snowAccumulation > 0.01) {
      const floorSnowH = (isForeground ? 14 : 7) * snowAccumulation;
      const floorGrad = ctx.createLinearGradient(0, baseY - 4, 0, baseY + floorSnowH + 18);
      floorGrad.addColorStop(0, `rgba(255, 252, 250, ${0.84 * snowAccumulation})`);
      floorGrad.addColorStop(0.5, hexToRgba(palette.sunCore, 0.55 * snowAccumulation));
      floorGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, baseY - 2, width, floorSnowH + 18);
    }

    const count = Math.floor(width / density);
    for (let i = 0; i <= count; i++) {
      const tx = i * density + (rng() - 0.5) * density * 0.8;
      const th = minH + rng() * (maxH - minH);
      const tw = th * 0.42;
      const ty = baseY + Math.sin(tx * 0.005) * 12;
      const treePhase = rng() * Math.PI * 2;
      const gust = Math.sin(time * 1.1 + tx * 0.008 + treePhase * 0.25) * swayAmp;

      for (let tier = 0; tier < 3; tier++) {
        const tierRatio = (tier + 1) / 3;
        const tierTop = ty - th + tier * (th * 0.24);
        const tierBottom = ty - th * (0.48 - tier * 0.24);
        const tierW = tw * (0.55 + tier * 0.25);
        const topSway = gust * (1.15 - tierRatio * 0.35);
        const botSway = gust * (0.65 - tierRatio * 0.35);

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(tx + topSway, tierTop);
        ctx.lineTo(tx - tierW + botSway, tierBottom);
        ctx.lineTo(tx + tierW + botSway, tierBottom);
        ctx.closePath();
        ctx.fill();

        // Snow clings to the upper boughs of each evergreen tier
        if (snowAccumulation > 0.01) {
          const capFraction = 0.26 + snowAccumulation * 0.28;
          const capY = tierTop + (tierBottom - tierTop) * capFraction;
          const capHalfW = tierW * capFraction;
          const capMidSway = topSway + (botSway - topSway) * capFraction;

          ctx.fillStyle = `rgba(255, 252, 250, ${(isForeground ? 0.86 : 0.65) * snowAccumulation})`;
          ctx.beginPath();
          ctx.moveTo(tx + topSway, tierTop - 0.5);
          ctx.lineTo(tx - capHalfW + capMidSway, capY);
          ctx.quadraticCurveTo(
            tx + capMidSway,
            capY - 2.5 * snowAccumulation,
            tx + capHalfW + capMidSway,
            capY
          );
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  };

  drawPineRow(horizonY + 8, 28, 52, 14, palette.silhouetteHighlight, 0.22, false);

  const mistDrift = Math.sin(time * 0.35) * 14;
  const mistGrad = ctx.createLinearGradient(0, horizonY - 10, 0, horizonY + 38);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(0.5, hexToRgba(palette.horizon, 0.2));
  mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 38);
  for (let x = 0; x <= width + 24; x += 24) {
    const wy = horizonY + 8 + Math.sin((x + mistDrift) * 0.007 + time * 0.4) * 5;
    ctx.lineTo(x, wy);
  }
  ctx.lineTo(width, horizonY + 38);
  ctx.closePath();
  ctx.fill();

  drawPineRow(horizonY + 34, 42, 85, 18, palette.silhouette, 0.45, true);

  const beamPulse = 0.88 + 0.12 * Math.sin(time * 1.1);
  const beamGrad = ctx.createRadialGradient(
    sunX,
    horizonY,
    5,
    sunX,
    horizonY + 40,
    185 * beamPulse
  );
  beamGrad.addColorStop(0, hexToRgba(palette.sunHalo, 0.24));
  beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beamGrad;
  ctx.fillRect(0, horizonY - 40, width, 160);

  for (let f = 0; f < 16; f++) {
    const fx = (((f * 0.067 + Math.sin(time * 0.35 + f * 1.9) * 0.03) % 1) + 1) % 1;
    const fy =
      horizonY +
      16 +
      ((f * 23 + Math.cos(time * 0.6 + f * 2.3) * 14) % Math.max(30, height - horizonY - 24));
    const glow = 0.25 + 0.75 * Math.max(0, Math.sin(time * 2.6 + f * 1.7));

    ctx.fillStyle = hexToRgba(palette.sunCore, glow * 0.75);
    ctx.beginPath();
    ctx.arc(fx * width, fy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
