import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { getSceneScale, isFeatureOnLeft } from './layout';

export function drawCanyonHorizon(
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
  const scale = getSceneScale(width, height);
  const canyonH = height - horizonY;
  const onLeft = isFeatureOnLeft(sunX, width);

  // Opaque warm canyon backdrop across horizonY..height (prevents any transparent holes on 2K export)
  const baseGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  baseGrad.addColorStop(0, palette.lowerMid);
  baseGrad.addColorStop(0.45, palette.silhouetteHighlight);
  baseGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, horizonY - 2, width, canyonH + 4);

  // Helper to draw a flat-topped stepped mesa/butte with silhouette-clipped snow cap
  const drawMesa = (
    cx: number,
    baseY: number,
    topW: number,
    baseW: number,
    mesaH: number,
    bodyColor: string,
    snowDepth: number,
    rimAlpha: number
  ) => {
    const topY = baseY - mesaH;
    const stepY = topY + mesaH * 0.42;
    const halfTop = topW * 0.5;
    const halfStep = (topW * 0.62 + baseW * 0.38) * 0.5;
    const halfBase = baseW * 0.5;

    const pts: Point[] = [
      { x: cx - halfBase, y: baseY + 6 },
      { x: cx - halfStep, y: stepY + 6 * scale },
      { x: cx - halfStep * 0.88, y: stepY },
      { x: cx - halfTop * 1.04, y: topY + 4 * scale },
      { x: cx - halfTop, y: topY },
      { x: cx + halfTop, y: topY },
      { x: cx + halfTop * 1.04, y: topY + 4 * scale },
      { x: cx + halfStep * 0.88, y: stepY },
      { x: cx + halfStep, y: stepY + 6 * scale },
      { x: cx + halfBase, y: baseY + 6 },
    ];

    const traceMesa = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, height);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(pts[pts.length - 1].x, height);
      ctx.closePath();
    };

    ctx.fillStyle = bodyColor;
    traceMesa();
    ctx.fill();

    // Silhouette-clipped snow on flat tabletop & horizontal step ledges
    if (snowAccumulation > 0.01 && snowDepth > 0) {
      ctx.save();
      traceMesa();
      ctx.clip();

      const capH = snowDepth * snowAccumulation;
      const snowGrad = ctx.createLinearGradient(0, topY, 0, topY + capH * 1.6);
      snowGrad.addColorStop(0, `rgba(255, 252, 250, ${0.9 * Math.min(1, snowAccumulation * 1.3)})`);
      snowGrad.addColorStop(1, hexToRgba(palette.sunCore, 0.55 * snowAccumulation));
      ctx.fillStyle = snowGrad;
      ctx.fillRect(cx - halfTop * 1.15, topY - 1, topW * 1.15, capH);

      // Secondary horizontal step shelf dusting
      ctx.fillStyle = `rgba(255, 252, 250, ${0.72 * snowAccumulation})`;
      ctx.fillRect(cx - halfStep, stepY - 1, halfStep - halfTop * 0.85, capH * 0.65);
      ctx.fillRect(cx + halfTop * 0.85, stepY - 1, halfStep - halfTop * 0.85, capH * 0.65);
      ctx.restore();
    }

    // Subtle sunlit top-edge rim highlight
    if (rimAlpha > 0) {
      ctx.strokeStyle = hexToRgba(palette.sunCore, rimAlpha);
      ctx.lineWidth = 1.4 * scale;
      ctx.beginPath();
      ctx.moveTo(cx - halfTop, topY + 0.5);
      ctx.lineTo(cx + halfTop, topY + 0.5);
      ctx.stroke();
    }
  };

  // 1. Distant Monument Mesas & Buttes
  const distantColor = hexToRgba(palette.lowerMid, 0.62);
  drawMesa(
    width * (0.14 + rng() * 0.05),
    horizonY + 8,
    width * 0.14,
    width * 0.24,
    height * (0.11 + rng() * 0.04),
    distantColor,
    6 * scale,
    0.32
  );
  drawMesa(
    width * (0.48 + (rng() - 0.5) * 0.08),
    horizonY + 10,
    width * 0.075,
    width * 0.14,
    height * (0.14 + rng() * 0.04),
    distantColor,
    6 * scale,
    0.38
  );
  drawMesa(
    width * (0.84 - rng() * 0.05),
    horizonY + 8,
    width * 0.16,
    width * 0.28,
    height * (0.12 + rng() * 0.04),
    distantColor,
    6 * scale,
    0.32
  );

  // Warm canyon haze band between distant mesas and mid-ground walls
  const hazeGrad = ctx.createLinearGradient(0, horizonY - 18 * scale, 0, horizonY + 32 * scale);
  hazeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  hazeGrad.addColorStop(0.5, hexToRgba(palette.horizon, 0.3));
  hazeGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hazeGrad;
  ctx.fillRect(0, horizonY - 18 * scale, width, 50 * scale);

  // 2. Mid-Ground Stepped Canyon Walls framing a central sunlit gorge
  const midY = horizonY + canyonH * 0.22;
  drawMesa(
    width * 0.08,
    midY + 24,
    width * 0.22,
    width * 0.34,
    height * 0.16,
    palette.silhouetteHighlight,
    8 * scale,
    0.25
  );
  drawMesa(
    width * 0.92,
    midY + 24,
    width * 0.24,
    width * 0.36,
    height * 0.15,
    palette.silhouetteHighlight,
    8 * scale,
    0.25
  );

  // Subtle horizontal dust wisps drifting off the mesa rims
  for (let d = 0; d < 3; d++) {
    const dx = width * (0.18 + d * 0.31);
    const dy = horizonY - height * (0.07 + (d % 2) * 0.04);
    const len = (60 + d * 18) * scale;
    const drift = Math.sin(time * 1.4 + d * 2.1) * 8 * scale;
    const wispGrad = ctx.createLinearGradient(dx, dy, dx + len, dy);
    wispGrad.addColorStop(0, hexToRgba(palette.sunHalo, 0.24));
    wispGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.strokeStyle = wispGrad;
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.quadraticCurveTo(dx + len * 0.5, dy - 4 * scale + drift * 0.4, dx + len, dy + drift * 0.6);
    ctx.stroke();
  }

  // 3. Soaring Thermal Hawks gliding near the mesa rims (distinct from upper-sky birds)
  for (let h = 0; h < 3; h++) {
    const orbitX = width * (0.36 + h * 0.16);
    const orbitY = horizonY - height * (0.1 + (h % 2) * 0.055);
    const angle = time * (0.28 + h * 0.06) + h * 2.1;
    const hx = orbitX + Math.cos(angle) * width * 0.085;
    const hy = orbitY + Math.sin(angle * 2) * height * 0.018;
    const bank = Math.sin(angle) * 0.18;
    const span = (10 + h * 1.5) * scale;

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(bank);
    ctx.strokeStyle = hexToRgba(palette.silhouette, 0.8);
    ctx.lineWidth = 1.6 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-span, -span * 0.12);
    ctx.quadraticCurveTo(-span * 0.45, -span * 0.32, 0, 0);
    ctx.quadraticCurveTo(span * 0.45, -span * 0.32, span, -span * 0.12);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Foreground Dark Canyon Floor & Hero Natural Stone Arch (cutout sits cleanly above horizonY!)
  const floorY = horizonY + canyonH * 0.46;
  const archCenterX = onLeft ? width * 0.32 : width * 0.68;
  const archSpan = Math.min(width * 0.24, height * 0.36);
  const archBaseY = horizonY + 4;
  const archTopY = horizonY - height * 0.21;
  const archInnerTopY = archTopY + height * 0.055;
  const archThick = archSpan * 0.24;

  // Trace the continuous stone arch + foreground rocky rim (outer edge + inner vaulted cutout above horizonY)
  const traceArchFormation = () => {
    ctx.beginPath();
    ctx.moveTo(-10, height + 4);
    ctx.lineTo(-10, floorY - height * 0.06);
    ctx.lineTo(width * 0.14, floorY - height * 0.02);

    if (onLeft) {
      ctx.lineTo(archCenterX - archSpan * 0.72, archBaseY + 18 * scale);
      ctx.lineTo(archCenterX - archSpan * 0.56, archTopY + height * 0.08);
      ctx.quadraticCurveTo(
        archCenterX - archSpan * 0.28,
        archTopY - height * 0.015,
        archCenterX,
        archTopY
      );
      ctx.quadraticCurveTo(
        archCenterX + archSpan * 0.34,
        archTopY + height * 0.01,
        archCenterX + archSpan * 0.58,
        archTopY + height * 0.09
      );
      ctx.lineTo(archCenterX + archSpan * 0.76, floorY);
      ctx.lineTo(width * 0.78, floorY + height * 0.04);
      ctx.lineTo(width + 10, floorY - height * 0.05);
    } else {
      ctx.lineTo(width * 0.22, floorY + height * 0.04);
      ctx.lineTo(archCenterX - archSpan * 0.76, floorY);
      ctx.lineTo(archCenterX - archSpan * 0.58, archTopY + height * 0.09);
      ctx.quadraticCurveTo(
        archCenterX - archSpan * 0.34,
        archTopY + height * 0.01,
        archCenterX,
        archTopY
      );
      ctx.quadraticCurveTo(
        archCenterX + archSpan * 0.28,
        archTopY - height * 0.015,
        archCenterX + archSpan * 0.56,
        archTopY + height * 0.08
      );
      ctx.lineTo(archCenterX + archSpan * 0.72, archBaseY + 18 * scale);
      ctx.lineTo(width + 10, floorY - height * 0.06);
    }

    ctx.lineTo(width + 10, height + 4);
    ctx.closePath();

    // Inner stone arch opening — stays strictly above horizonY so real sunset sky shines cleanly through!
    const innerHalf = archSpan * 0.5 - archThick * 0.55;
    const innerBottomY = horizonY - 2;
    ctx.moveTo(archCenterX - innerHalf, innerBottomY);
    ctx.quadraticCurveTo(
      archCenterX - innerHalf * 0.92,
      archInnerTopY,
      archCenterX,
      archInnerTopY
    );
    ctx.quadraticCurveTo(
      archCenterX + innerHalf * 0.92,
      archInnerTopY,
      archCenterX + innerHalf,
      innerBottomY
    );
    ctx.closePath();
  };

  ctx.fillStyle = palette.silhouette;
  traceArchFormation();
  ctx.fill('evenodd');

  // Sun-facing rim highlight along the stone arch bridge
  ctx.strokeStyle = hexToRgba(palette.sunCore, 0.34);
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.moveTo(archCenterX - archSpan * 0.5, archTopY + height * 0.06);
  ctx.quadraticCurveTo(archCenterX, archTopY - height * 0.008, archCenterX + archSpan * 0.5, archTopY + height * 0.06);
  ctx.stroke();

  // Silhouette-clipped snow accumulation across the natural stone arch dorsal ridge & canyon ledges
  if (snowAccumulation > 0.01) {
    ctx.save();
    traceArchFormation();
    ctx.clip('evenodd');

    const archSnowH = 11 * scale * snowAccumulation;
    const archSnowGrad = ctx.createLinearGradient(0, archTopY - 4, 0, archTopY + archSnowH * 2.2);
    archSnowGrad.addColorStop(0, `rgba(255, 252, 250, ${0.92 * Math.min(1, snowAccumulation * 1.25)})`);
    archSnowGrad.addColorStop(1, hexToRgba(palette.sunCore, 0.45 * snowAccumulation));
    ctx.fillStyle = archSnowGrad;

    ctx.beginPath();
    ctx.moveTo(archCenterX - archSpan * 0.65, archTopY + height * 0.09);
    ctx.quadraticCurveTo(archCenterX, archTopY - 4, archCenterX + archSpan * 0.65, archTopY + height * 0.09);
    ctx.lineTo(archCenterX + archSpan * 0.65, archTopY + height * 0.09 + archSnowH);
    ctx.quadraticCurveTo(
      archCenterX,
      archTopY + archSnowH * 1.25,
      archCenterX - archSpan * 0.65,
      archTopY + height * 0.09 + archSnowH
    );
    ctx.closePath();
    ctx.fill();

    // Foreground canyon rim dusting
    ctx.fillStyle = `rgba(255, 252, 250, ${0.78 * snowAccumulation})`;
    ctx.fillRect(0, floorY - height * 0.06, width, 10 * scale * snowAccumulation);
    ctx.restore();
  }
}
