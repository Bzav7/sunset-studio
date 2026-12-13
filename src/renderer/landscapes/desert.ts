import type { SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';

export function drawDesertHorizon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  palette: SunsetPalette,
  _rng: () => number,
  time: number,
  snowAccumulation: number
): void {
  const sandH = height - horizonY;

  const baseGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  baseGrad.addColorStop(0, palette.lowerMid);
  baseGrad.addColorStop(0.4, palette.silhouetteHighlight);
  baseGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, horizonY - 2, width, sandH + 2);

  const dunes = [
    {
      baseY: horizonY + sandH * 0.08,
      peakX: width * 0.26,
      peakY: horizonY - 12,
      rightEnd: width * 0.72,
      color: palette.silhouetteHighlight,
      rimAlpha: 0.45,
    },
    {
      baseY: horizonY + sandH * 0.28,
      peakX: width * 0.74,
      peakY: horizonY + sandH * 0.06,
      rightEnd: width * 1.15,
      color: palette.silhouetteHighlight,
      rimAlpha: 0.35,
    },
    {
      baseY: horizonY + sandH * 0.56,
      peakX: width * 0.38,
      peakY: horizonY + sandH * 0.24,
      rightEnd: width * 0.96,
      color: palette.silhouette,
      rimAlpha: 0.25,
    },
    {
      baseY: horizonY + sandH * 0.85,
      peakX: width * 0.82,
      peakY: horizonY + sandH * 0.48,
      rightEnd: width * 1.2,
      color: '#050308',
      rimAlpha: 0.18,
    },
  ];

  dunes.forEach((d, idx) => {
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.moveTo(-20, height);
    ctx.lineTo(-20, d.baseY);
    ctx.quadraticCurveTo(d.peakX * 0.55, d.baseY - (d.baseY - d.peakY) * 0.25, d.peakX, d.peakY);
    ctx.quadraticCurveTo(
      d.peakX + (d.rightEnd - d.peakX) * 0.45,
      d.peakY + (d.baseY - d.peakY) * 0.65,
      d.rightEnd,
      d.baseY + 24
    );
    ctx.lineTo(width + 20, d.baseY + 28);
    ctx.lineTo(width + 20, height);
    ctx.closePath();
    ctx.fill();

    // Rare desert snow dusting settles gently along the windward slopes & crests of dunes
    if (snowAccumulation > 0.01) {
      const snowDepth = (5 + idx * 1.5) * snowAccumulation;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-20, d.baseY - snowDepth * 0.35);
      ctx.quadraticCurveTo(
        d.peakX * 0.55,
        d.baseY - (d.baseY - d.peakY) * 0.25 - snowDepth * 0.6,
        d.peakX,
        d.peakY - snowDepth * 0.65
      );
      ctx.quadraticCurveTo(
        d.peakX + (d.rightEnd - d.peakX) * 0.45,
        d.peakY + (d.baseY - d.peakY) * 0.65 - snowDepth * 0.3,
        d.rightEnd,
        d.baseY + 24
      );
      ctx.quadraticCurveTo(
        d.peakX + (d.rightEnd - d.peakX) * 0.45,
        d.peakY + (d.baseY - d.peakY) * 0.65 + snowDepth * 0.4,
        d.peakX,
        d.peakY + snowDepth * 0.75
      );
      ctx.quadraticCurveTo(
        d.peakX * 0.55,
        d.baseY - (d.baseY - d.peakY) * 0.25 + snowDepth * 0.65,
        -20,
        d.baseY + snowDepth * 0.5
      );
      ctx.closePath();

      const duneSnowGrad = ctx.createLinearGradient(0, d.peakY - snowDepth, 0, d.baseY + 12);
      duneSnowGrad.addColorStop(0, `rgba(255, 252, 248, ${0.84 * snowAccumulation})`);
      duneSnowGrad.addColorStop(1, hexToRgba(palette.sunCore, 0.42 * snowAccumulation));
      ctx.fillStyle = duneSnowGrad;
      ctx.fill();
      ctx.restore();
    }

    const sunOnLeft = sunX < d.peakX;
    ctx.strokeStyle = hexToRgba(palette.sunCore, d.rimAlpha);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (sunOnLeft) {
      ctx.moveTo(-20, d.baseY);
      ctx.quadraticCurveTo(d.peakX * 0.55, d.baseY - (d.baseY - d.peakY) * 0.25, d.peakX, d.peakY);
    } else {
      ctx.moveTo(d.peakX, d.peakY);
      ctx.quadraticCurveTo(
        d.peakX + (d.rightEnd - d.peakX) * 0.45,
        d.peakY + (d.baseY - d.peakY) * 0.65,
        d.rightEnd,
        d.baseY + 24
      );
    }
    ctx.stroke();

    if (idx < 3) {
      const plumeLen = 55 + idx * 20;
      const gust = Math.sin(time * 2.3 + idx * 1.7) * 8;
      const plumeGrad = ctx.createLinearGradient(
        d.peakX,
        d.peakY,
        d.peakX + plumeLen,
        d.peakY - 6
      );
      plumeGrad.addColorStop(0, hexToRgba(palette.sunHalo, 0.32));
      plumeGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = plumeGrad;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(d.peakX, d.peakY);
      ctx.quadraticCurveTo(
        d.peakX + plumeLen * 0.5,
        d.peakY - 5 + gust * 0.4,
        d.peakX + plumeLen,
        d.peakY - 2 + gust
      );
      ctx.stroke();
    }
  });

  const caravanProgress = ((time * 0.011 + 0.2) % 1.3) - 0.15;
  const leadX = caravanProgress * width;
  const ridgeY = horizonY + sandH * 0.24;
  ctx.fillStyle = palette.silhouette;

  for (let c = 0; c < 4; c++) {
    const cx = leadX - c * 24;
    const cy = ridgeY + Math.sin(cx * 0.004) * 6 + c * 1.5;
    const stride = Math.sin(time * 3.2 + c * 1.3) * 2.2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.ellipse(0, -8, 6.5, 3.6, 0, 0, Math.PI * 2);
    ctx.arc(0, -11.5, 3.2, Math.PI, 0);
    ctx.fill();

    ctx.strokeStyle = palette.silhouette;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(5, -8.5);
    ctx.quadraticCurveTo(9, -8, 10, -14.5);
    ctx.lineTo(12.5, -14.5);
    ctx.stroke();

    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-3.5, -6);
    ctx.lineTo(-4.5 - stride, 0);
    ctx.moveTo(-2, -6);
    ctx.lineTo(-1 + stride, 0);
    ctx.moveTo(3, -6);
    ctx.lineTo(2 - stride, 0);
    ctx.moveTo(4.5, -6);
    ctx.lineTo(5.5 + stride, 0);
    ctx.stroke();
    ctx.restore();
  }
}
