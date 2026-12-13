import type { SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { drawOceanHorizon } from './ocean';

export function drawIslandsHorizon(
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
  // Surrounding ocean & wet beach stay snow-free; snow builds up ONLY on the islands & headland!
  drawOceanHorizon(ctx, width, height, horizonY, sunX, sunY, sunR, palette, time);

  const atollConfigs = [
    { x: width * 0.16, w: width * 0.18, h: height * 0.024, hasSpire: false },
    { x: width * 0.44, w: width * 0.11, h: height * 0.055, hasSpire: true },
    { x: width * 0.78, w: width * 0.22, h: height * 0.028, hasSpire: false },
  ];

  atollConfigs.forEach((isl, idx) => {
    const iy = horizonY + 1;
    const islandColor = idx === 1 ? palette.silhouetteHighlight : palette.silhouette;
    ctx.fillStyle = islandColor;

    const drawAtollPath = () => {
      ctx.beginPath();
      ctx.moveTo(isl.x - isl.w * 0.5, iy);
      if (isl.hasSpire) {
        ctx.lineTo(isl.x - isl.w * 0.22, iy - isl.h * 0.65);
        ctx.lineTo(isl.x - isl.w * 0.06, iy - isl.h * 0.35);
        ctx.lineTo(isl.x + isl.w * 0.12, iy - isl.h);
        ctx.lineTo(isl.x + isl.w * 0.32, iy - isl.h * 0.45);
      } else {
        ctx.quadraticCurveTo(isl.x, iy - isl.h, isl.x + isl.w * 0.5, iy);
      }
      ctx.lineTo(isl.x + isl.w * 0.5, iy);
      ctx.closePath();
    };

    drawAtollPath();
    ctx.fill();

    // Snow builds up strictly inside each distant island's landmass above the waterline
    if (snowAccumulation > 0.01) {
      ctx.save();
      drawAtollPath();
      ctx.clip();
      const capH = Math.max(3, isl.h * 0.48) * snowAccumulation;
      ctx.fillStyle = `rgba(255, 252, 250, ${0.88 * Math.min(1, snowAccumulation * 1.25)})`;
      ctx.fillRect(isl.x - isl.w * 0.5, iy - isl.h - 2, isl.w, isl.h * 0.42 + capH);
      ctx.restore();
    }

    const mistDrift = Math.sin(time * 0.5 + idx * 2) * 18;
    const mistGrad = ctx.createLinearGradient(
      isl.x - isl.w * 0.6 + mistDrift,
      iy,
      isl.x + isl.w * 0.6 + mistDrift,
      iy
    );
    mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
    mistGrad.addColorStop(0.5, hexToRgba(palette.horizon, 0.22));
    mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(isl.x - isl.w * 0.6 + mistDrift, iy - 6, isl.w * 1.2, 8);
  });

  const boatDir = sunX > width * 0.5 ? 1 : -1;
  const boatProgress = ((time * 0.014 + 0.32) % 1.2) - 0.1;
  const boatX = boatDir > 0 ? boatProgress * width : (1 - boatProgress) * width;
  const boatY = horizonY + (height - horizonY) * 0.26;
  const bobY = Math.sin(time * 2.4) * 2.2;
  const rockAngle = Math.sin(time * 1.9) * 0.045;

  ctx.save();
  ctx.translate(boatX, boatY + bobY);
  ctx.rotate(rockAngle);
  ctx.fillStyle = palette.silhouette;

  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(22, 0);
  ctx.lineTo(15, 7);
  ctx.lineTo(-16, 7);
  ctx.closePath();
  ctx.fill();

  ctx.fillRect(-1, -34, 2, 34);
  ctx.beginPath();
  ctx.moveTo(1, -32);
  ctx.quadraticCurveTo(14, -18, 17, -3);
  ctx.lineTo(1, -3);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-2, -27);
  ctx.quadraticCurveTo(-12, -15, -15, -3);
  ctx.lineTo(-2, -3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = palette.sunCore;
  ctx.beginPath();
  ctx.arc(4, -1.5, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = hexToRgba(palette.horizon, 0.28);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(boatX - 28, boatY + 8);
  ctx.lineTo(boatX + 28, boatY + 8);
  ctx.stroke();

  // Foreground island promontory
  const onLeft = sunX > width * 0.5;
  const landW = width * 0.25;
  const landH = height * 0.11;

  const drawHeadlandPath = () => {
    ctx.beginPath();
    if (onLeft) {
      ctx.moveTo(0, height);
      ctx.lineTo(0, height - landH);
      ctx.quadraticCurveTo(landW * 0.65, height - landH * 0.85, landW, height);
    } else {
      ctx.moveTo(width, height);
      ctx.lineTo(width, height - landH);
      ctx.quadraticCurveTo(width - landW * 0.65, height - landH * 0.85, width - landW, height);
    }
    ctx.closePath();
  };

  ctx.fillStyle = palette.silhouette;
  drawHeadlandPath();
  ctx.fill();

  // Snow accumulates along the foreground island mound (clipped strictly to the island contour)
  if (snowAccumulation > 0.01) {
    ctx.save();
    drawHeadlandPath();
    ctx.clip();

    const bankDepth = (8 + landH * 0.18) * snowAccumulation;
    ctx.beginPath();
    if (onLeft) {
      ctx.moveTo(0, height - landH - 4);
      ctx.quadraticCurveTo(landW * 0.65, height - landH * 0.85 - 4, landW, height - 4);
      ctx.lineTo(landW, height + 6);
      ctx.quadraticCurveTo(
        landW * 0.65,
        height - landH * 0.85 + bankDepth,
        0,
        height - landH + bankDepth
      );
    } else {
      ctx.moveTo(width, height - landH - 4);
      ctx.quadraticCurveTo(
        width - landW * 0.65,
        height - landH * 0.85 - 4,
        width - landW,
        height - 4
      );
      ctx.lineTo(width - landW, height + 6);
      ctx.quadraticCurveTo(
        width - landW * 0.65,
        height - landH * 0.85 + bankDepth,
        width,
        height - landH + bankDepth
      );
    }
    ctx.closePath();

    const islandSnowGrad = ctx.createLinearGradient(0, height - landH - 4, 0, height);
    islandSnowGrad.addColorStop(0, `rgba(255, 252, 250, ${0.9 * snowAccumulation})`);
    islandSnowGrad.addColorStop(1, hexToRgba(palette.sunCore, 0.55 * snowAccumulation));
    ctx.fillStyle = islandSnowGrad;
    ctx.fill();
    ctx.restore();
  }

  const palmPositions = onLeft
    ? [
        { x: landW * 0.32, y: height - landH * 0.78, h: height * 0.18, lean: 26 },
        { x: landW * 0.58, y: height - landH * 0.55, h: height * 0.14, lean: 34 },
      ]
    : [
        { x: width - landW * 0.32, y: height - landH * 0.78, h: height * 0.18, lean: -26 },
        { x: width - landW * 0.58, y: height - landH * 0.55, h: height * 0.14, lean: -34 },
      ];

  palmPositions.forEach((p) => {
    const sway = Math.sin(time * 1.6 + p.x) * 4.5;
    const topX = p.x + p.lean + sway;
    const topY = p.y - p.h;

    ctx.strokeStyle = palette.silhouette;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.quadraticCurveTo(p.x + p.lean * 0.35, p.y - p.h * 0.55, topX, topY);
    ctx.stroke();

    ctx.lineWidth = 2.2;
    for (let f = 0; f < 6; f++) {
      const angle = (f / 6) * Math.PI * 2 + 0.3 + sway * 0.015;
      const frondLen = p.h * 0.35;
      const fx = topX + Math.cos(angle) * frondLen;
      const fy = topY + Math.sin(angle) * frondLen * 0.55 + 10;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(
        topX + Math.cos(angle) * frondLen * 0.55,
        topY + Math.sin(angle) * frondLen * 0.25 - 6,
        fx,
        fy
      );
      ctx.stroke();

      // Light snow dusting along upper palm fronds
      if (snowAccumulation > 0.05) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 252, 250, ${0.72 * snowAccumulation})`;
        ctx.lineWidth = 1.4 * snowAccumulation;
        ctx.beginPath();
        ctx.moveTo(topX, topY - 1);
        ctx.quadraticCurveTo(
          topX + Math.cos(angle) * frondLen * 0.52,
          topY + Math.sin(angle) * frondLen * 0.25 - 7,
          topX + Math.cos(angle) * frondLen * 0.85,
          topY + Math.sin(angle) * frondLen * 0.45 + 7
        );
        ctx.stroke();
        ctx.restore();
      }
    }
  });
}
