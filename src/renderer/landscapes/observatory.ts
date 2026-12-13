import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { drawSnowCapOnCurve } from '../snowCap';
import { getSceneScale, isFeatureOnLeft } from './layout';

export function drawObservatoryHorizon(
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
  const landH = height - horizonY;
  const onLeft = isFeatureOnLeft(sunX, width);

  // 1. Opaque Lower-Half Backdrop (horizonY..height)
  const baseGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  baseGrad.addColorStop(0, palette.lowerMid);
  baseGrad.addColorStop(0.45, palette.silhouetteHighlight);
  baseGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, horizonY - 2, width, landH + 4);

  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const segs = 48;

  // 2. Distant High-Altitude Mountain Range
  const farPts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = t * width;
    const y =
      horizonY -
      height * 0.055 +
      Math.sin(t * Math.PI * 3.8 + p1) * height * 0.048 +
      Math.cos(t * Math.PI * 7.2 + p2) * height * 0.018;
    farPts.push({ x, y });
  }

  ctx.fillStyle = hexToRgba(palette.lowerMid, 0.58);
  ctx.beginPath();
  ctx.moveTo(0, height);
  farPts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, farPts, 7.5 * scale, snowAccumulation, palette, 0.62);
  }

  // Soft twilight alpine mist between ranges
  const mistGrad = ctx.createLinearGradient(0, horizonY - 12 * scale, 0, horizonY + 32 * scale);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(0.5, hexToRgba(palette.horizon, 0.24));
  mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, horizonY - 12 * scale, width, 44 * scale);

  // 3. Mid-Ground Ridge carrying Secondary Radio Telescope Dishes
  const midBaseY = horizonY + landH * 0.14;
  const getMidY = (x: number) => {
    const t = x / width;
    return (
      midBaseY -
      height * 0.025 +
      Math.sin(t * Math.PI * 2.6 + p2) * height * 0.036 +
      Math.cos(t * Math.PI * 5.2 + p1) * height * 0.012
    );
  };

  const midPts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const x = (i / segs) * width;
    midPts.push({ x, y: getMidY(x) });
  }

  ctx.fillStyle = palette.silhouetteHighlight;
  ctx.beginPath();
  ctx.moveTo(0, height);
  midPts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, midPts, 9 * scale, snowAccumulation, palette, 0.74);
  }

  // Helper to draw an articulated slewing Radio Telescope Dish
  const drawRadioDish = (
    dx: number,
    baseY: number,
    dishScale: number,
    phase: number,
    baseTilt: number,
    color: string
  ) => {
    const ds = dishScale * scale;
    const pedH = 22 * ds;
    const pivotY = baseY - pedH;
    // Slow smooth sky-tracking slew oscillation
    const slewAngle = baseTilt + Math.sin(time * 0.22 + phase) * 0.24;

    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;

    // Tapered pedestal base
    ctx.beginPath();
    ctx.moveTo(dx - 7 * ds, baseY + 4);
    ctx.lineTo(dx - 3.2 * ds, pivotY);
    ctx.lineTo(dx + 3.2 * ds, pivotY);
    ctx.lineTo(dx + 7 * ds, baseY + 4);
    ctx.closePath();
    ctx.fill();

    // Articulated parabolic reflector & feed horn tripod
    ctx.translate(dx, pivotY);
    ctx.rotate(slewAngle);

    const dishHalf = 19 * ds;
    const dishDepth = 9.5 * ds;
    ctx.lineWidth = 3.2 * ds;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-dishHalf, -dishDepth);
    ctx.quadraticCurveTo(0, dishDepth * 0.55, dishHalf, -dishDepth);
    ctx.stroke();

    // Filled parabolic dish backing
    ctx.beginPath();
    ctx.moveTo(-dishHalf, -dishDepth);
    ctx.quadraticCurveTo(0, dishDepth * 0.55, dishHalf, -dishDepth);
    ctx.quadraticCurveTo(0, dishDepth * 0.1, -dishHalf, -dishDepth);
    ctx.closePath();
    ctx.fill();

    // Feed horn struts & receiver needle
    const hornY = -dishDepth - 11 * ds;
    ctx.lineWidth = 1.2 * ds;
    ctx.beginPath();
    ctx.moveTo(-dishHalf * 0.55, -dishDepth * 0.55);
    ctx.lineTo(0, hornY);
    ctx.lineTo(dishHalf * 0.55, -dishDepth * 0.55);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, hornY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, hornY, 1.8 * ds, 0, Math.PI * 2);
    ctx.fill();

    // Delicate snow lining inside the upward-facing parabolic dish rim
    if (snowAccumulation > 0.01) {
      ctx.strokeStyle = `rgba(255, 252, 250, ${0.82 * snowAccumulation})`;
      ctx.lineWidth = 2.0 * ds * snowAccumulation;
      ctx.beginPath();
      ctx.moveTo(-dishHalf * 0.85, -dishDepth - 0.8 * ds);
      ctx.quadraticCurveTo(0, dishDepth * 0.35 - 1 * ds, dishHalf * 0.85, -dishDepth - 0.8 * ds);
      ctx.stroke();
    }

    ctx.restore();
  };

  // Secondary radio dishes on the opposite mid-ground ridge
  const oppDish1X = onLeft ? width * 0.72 : width * 0.28;
  const oppDish2X = onLeft ? width * 0.84 : width * 0.16;
  drawRadioDish(
    oppDish1X,
    getMidY(oppDish1X) + 2,
    0.85,
    0.6,
    onLeft ? -0.35 : 0.35,
    palette.silhouetteHighlight
  );
  drawRadioDish(
    oppDish2X,
    getMidY(oppDish2X) + 2,
    0.7,
    2.4,
    onLeft ? -0.22 : 0.22,
    palette.silhouetteHighlight
  );

  // 4. Foreground Main Summit Ridge & Hero Observatory Complex
  const obsCenterX = onLeft ? width * 0.28 : width * 0.72;
  const fgBaseY = horizonY + landH * 0.36;
  const summitRise = height * 0.15;

  const getFgY = (x: number) => {
    const dist = Math.abs(x - obsCenterX) / (width * 0.26);
    // Broad flat summit plateau under the observatory domes
    const plateau = dist < 0.42 ? 1 : dist < 1.35 ? Math.cos(((dist - 0.42) / 0.93) * Math.PI * 0.5) : 0;
    const undulation = Math.sin((x / width) * Math.PI * 3.1 + p1) * 10 * scale;
    return fgBaseY - Math.pow(Math.max(0, plateau), 1.35) * summitRise + undulation * (1 - plateau * 0.75);
  };

  const fgPts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const x = (i / segs) * width;
    fgPts.push({ x, y: getFgY(x) });
  }

  ctx.fillStyle = palette.silhouette;
  ctx.beginPath();
  ctx.moveTo(0, height);
  fgPts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, fgPts, 12 * scale, snowAccumulation, palette, 0.88);
  }

  // Hero Astronomical Observatory Complex on the main summit plateau
  const plateauY = getFgY(obsCenterX) + 3 * scale;
  const mainDomeR = 32 * scale;
  const mainDrumH = 22 * scale;

  // Low control & instrument building linking main and auxiliary domes
  const bldgX = obsCenterX - mainDomeR * 1.7;
  const bldgW = mainDomeR * 3.35;
  const bldgH = 16 * scale;
  ctx.fillStyle = palette.silhouette;
  ctx.fillRect(bldgX, plateauY - bldgH, bldgW, bldgH + 10);

  if (snowAccumulation > 0.01) {
    ctx.fillStyle = `rgba(255, 252, 250, ${0.88 * snowAccumulation})`;
    ctx.fillRect(bldgX - 1, plateauY - bldgH - 2.6 * scale * snowAccumulation, bldgW + 2, 3 * scale * snowAccumulation);
  }

  // Main Hemispherical Observatory Dome
  const domeBaseY = plateauY - mainDrumH;
  ctx.fillStyle = palette.silhouette;
  ctx.fillRect(obsCenterX - mainDomeR, domeBaseY, mainDomeR * 2, mainDrumH + 8);
  ctx.beginPath();
  ctx.arc(obsCenterX, domeBaseY, mainDomeR, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Subtle rim edge + warm telescope viewing slit glow inside main dome
  const slitDir = onLeft ? 1 : -1;
  ctx.save();
  ctx.strokeStyle = hexToRgba(palette.sunCore, 0.65);
  ctx.lineWidth = 3.2 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(
    obsCenterX,
    domeBaseY,
    mainDomeR * 0.86,
    slitDir > 0 ? -Math.PI * 0.44 : -Math.PI * 0.84,
    slitDir > 0 ? -Math.PI * 0.16 : -Math.PI * 0.56
  );
  ctx.stroke();

  // Faint telescope barrel peeking slightly out of the dome slit
  const barrelAngle = slitDir > 0 ? -Math.PI * 0.3 : -Math.PI * 0.7;
  ctx.strokeStyle = palette.silhouette;
  ctx.lineWidth = 4.2 * scale;
  ctx.beginPath();
  ctx.moveTo(obsCenterX, domeBaseY - mainDomeR * 0.25);
  ctx.lineTo(
    obsCenterX + Math.cos(barrelAngle) * (mainDomeR * 1.14),
    domeBaseY + Math.sin(barrelAngle) * (mainDomeR * 1.14)
  );
  ctx.stroke();
  ctx.restore();

  // Auxiliary Secondary Dome beside the main dome
  const auxX = obsCenterX + (onLeft ? -1 : 1) * mainDomeR * 1.48;
  const auxR = 17 * scale;
  const auxDrumH = 15 * scale;
  const auxBaseY = plateauY - auxDrumH;
  ctx.fillStyle = palette.silhouette;
  ctx.fillRect(auxX - auxR, auxBaseY, auxR * 2, auxDrumH + 8);
  ctx.beginPath();
  ctx.arc(auxX, auxBaseY, auxR, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Snow caps resting cleanly over the curved observatory domes
  if (snowAccumulation > 0.01) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 252, 250, ${0.9 * Math.min(1, snowAccumulation * 1.25)})`;
    ctx.lineCap = 'round';

    ctx.lineWidth = 4.5 * scale * snowAccumulation;
    ctx.beginPath();
    ctx.arc(obsCenterX, domeBaseY, mainDomeR + 0.6 * scale, Math.PI + 0.32, -0.32);
    ctx.stroke();

    ctx.lineWidth = 3.2 * scale * snowAccumulation;
    ctx.beginPath();
    ctx.arc(auxX, auxBaseY, auxR + 0.5 * scale, Math.PI + 0.32, -0.32);
    ctx.stroke();
    ctx.restore();
  }

  // Foreground Hero Slewing Radio Telescope Dish on the outer flank of the summit
  const heroDishX = obsCenterX + (onLeft ? 1 : -1) * mainDomeR * 2.35;
  drawRadioDish(
    heroDishX,
    getFgY(heroDishX) + 4 * scale,
    1.18,
    1.4,
    onLeft ? 0.28 : -0.28,
    palette.silhouette
  );

  // Slender Telemetry Mast & Pulsing Aviation Beacon Lights
  const mastX = obsCenterX + (onLeft ? 1 : -1) * mainDomeR * 1.25;
  const mastH = 44 * scale;
  const mastTopY = plateauY - bldgH - mastH;
  ctx.strokeStyle = palette.silhouette;
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.moveTo(mastX, plateauY - bldgH);
  ctx.lineTo(mastX, mastTopY);
  ctx.stroke();

  const pulse1 = 0.3 + 0.7 * Math.max(0, Math.sin(time * 2.8));
  const pulse2 = 0.3 + 0.7 * Math.max(0, Math.sin(time * 2.8 + 2.1));

  // Mast top warning beacon with soft halo
  const beaconGlow = ctx.createRadialGradient(mastX, mastTopY, 0.5, mastX, mastTopY, 10 * scale);
  beaconGlow.addColorStop(0, hexToRgba(palette.sunHalo, 0.85 * pulse1));
  beaconGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = beaconGlow;
  ctx.beginPath();
  ctx.arc(mastX, mastTopY, 10 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hexToRgba(palette.sunCore, pulse1);
  ctx.beginPath();
  ctx.arc(mastX, mastTopY, 2.0 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Secondary telemetry indicator light on auxiliary dome
  ctx.fillStyle = hexToRgba(palette.sunHalo, pulse2);
  ctx.beginPath();
  ctx.arc(auxX, auxBaseY - auxR - 2 * scale, 1.7 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Warm console room windows along the control building
  ctx.fillStyle = hexToRgba(palette.sunCore, 0.78);
  for (let w = 0; w < 4; w++) {
    ctx.fillRect(
      bldgX + 12 * scale + w * 14 * scale,
      plateauY - bldgH + 5 * scale,
      5 * scale,
      3.8 * scale
    );
  }
}
