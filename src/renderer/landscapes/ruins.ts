import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { drawSnowCapOnCurve } from '../snowCap';
import { getSceneScale, isFeatureOnLeft } from './layout';

export function drawRuinsHorizon(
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

  // 1. Opaque Warm Mediterranean Base Backdrop (horizonY..height)
  const baseGrad = ctx.createLinearGradient(0, horizonY, 0, height);
  baseGrad.addColorStop(0, palette.lowerMid);
  baseGrad.addColorStop(0.45, palette.silhouetteHighlight);
  baseGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, horizonY - 2, width, landH + 4);

  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const segs = 44;

  // 2. Distant Sunlit Mediterranean Hills
  const farPts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = t * width;
    const y =
      horizonY -
      height * 0.032 +
      Math.sin(t * Math.PI * 3.1 + p1) * height * 0.03 +
      Math.cos(t * Math.PI * 5.6 + p2) * height * 0.012;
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
    drawSnowCapOnCurve(ctx, farPts, 6.5 * scale, snowAccumulation, palette, 0.62);
  }

  // Warm golden valley mist between distant hills and acropolis bluff
  const mistDrift = Math.sin(time * 0.35) * 18 * scale;
  const mistGrad = ctx.createLinearGradient(0, horizonY - 8 * scale, 0, horizonY + 34 * scale);
  mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
  mistGrad.addColorStop(0.5, hexToRgba(palette.horizon, 0.28));
  mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(mistDrift - 20 * scale, horizonY - 8 * scale, width + 40 * scale, 42 * scale);

  // 3. Mid-Ground Rolling Hillside
  const midY = horizonY + landH * 0.2;
  const midPts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = t * width;
    const y = midY + Math.sin(t * Math.PI * 2.5 + p2) * height * 0.032;
    midPts.push({ x, y });
  }

  ctx.fillStyle = palette.silhouetteHighlight;
  ctx.beginPath();
  ctx.moveTo(0, height);
  midPts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, midPts, 8.5 * scale, snowAccumulation, palette, 0.74);
  }

  // 4. Foreground Acropolis Hilltop Bluff (flat summit positioned right around horizonY so columns stand against open sky!)
  const ruinCenterX = onLeft ? width * 0.34 : width * 0.66;
  const fgBaseY = horizonY + landH * 0.44;
  const bluffTopY = horizonY + 4 * scale;

  const getAcropolisY = (x: number) => {
    const dist = Math.abs(x - ruinCenterX) / (width * 0.28);
    const crown =
      dist < 0.46
        ? 1
        : dist < 1.35
        ? Math.cos(((dist - 0.46) / 0.89) * Math.PI * 0.5)
        : 0;
    const gentleRoll = Math.sin((x / width) * Math.PI * 2.8 + p1) * 10 * scale;
    return fgBaseY - Math.pow(Math.max(0, crown), 1.35) * (fgBaseY - bluffTopY) + gentleRoll * (1 - crown * 0.85);
  };

  const fgPts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const x = (i / segs) * width;
    fgPts.push({ x, y: getAcropolisY(x) });
  }

  ctx.fillStyle = palette.silhouette;
  ctx.beginPath();
  ctx.moveTo(0, height);
  fgPts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, fgPts, 11 * scale, snowAccumulation, palette, 0.86);
  }

  // 5. Ancient Temple Ruins Colonnade & Crumbling Stone Archway (stands crisply above horizonY)
  const platBaseY = bluffTopY + 2 * scale;
  const templeW = 148 * scale;
  const platLeft = ruinCenterX - templeW * 0.5;
  const stepH = 4.2 * scale;

  // Three-tier stepped stone stylobate platform
  ctx.fillStyle = palette.silhouette;
  ctx.fillRect(platLeft - 8 * scale, platBaseY - stepH, templeW + 16 * scale, stepH + 10);
  ctx.fillRect(platLeft - 4 * scale, platBaseY - stepH * 2, templeW + 8 * scale, stepH + 2);
  ctx.fillRect(platLeft, platBaseY - stepH * 3, templeW, stepH + 2);

  const floorY = platBaseY - stepH * 3;
  const colFullH = 66 * scale;
  const colW = 9.2 * scale;
  const colCount = 6;
  const colSpan = templeW - 18 * scale;
  const intactCount = 4; // 4 intact columns carry the broken entablature & partial pediment; 2 are snapped

  // Mirror which side is crumbled so the tall intact pediment faces away from the edge naturally
  const intactOnLeft = onLeft;
  const colXs: number[] = [];
  for (let c = 0; c < colCount; c++) {
    colXs.push(platLeft + 9 * scale + (c / (colCount - 1)) * colSpan);
  }

  for (let c = 0; c < colCount; c++) {
    const cx = colXs[c];
    const isIntact = intactOnLeft ? c < intactCount : c >= colCount - intactCount;
    const breakIdx = intactOnLeft ? c - intactCount : colCount - intactCount - 1 - c;
    const h = isIntact ? colFullH : colFullH * (breakIdx === 0 ? 0.62 : 0.36);
    const topY = floorY - h;

    // Slightly tapered fluted Doric column shaft
    ctx.fillStyle = palette.silhouette;
    ctx.beginPath();
    ctx.moveTo(cx - colW * 0.54, floorY + 1);
    ctx.lineTo(cx - colW * 0.44, topY);
    if (!isIntact) {
      // Jagged weathered fracture across snapped column top
      ctx.lineTo(cx - colW * 0.1, topY - 3 * scale);
      ctx.lineTo(cx + colW * 0.22, topY + 2 * scale);
      ctx.lineTo(cx + colW * 0.44, topY - 1 * scale);
    } else {
      ctx.lineTo(cx + colW * 0.44, topY);
    }
    ctx.lineTo(cx + colW * 0.54, floorY + 1);
    ctx.closePath();
    ctx.fill();

    // Doric echinus & abacus capital on intact columns
    if (isIntact) {
      ctx.fillRect(cx - colW * 0.68, topY - 4.5 * scale, colW * 1.36, 5 * scale);
    } else if (snowAccumulation > 0.01) {
      // Snow cap resting directly on each broken column stub
      ctx.fillStyle = `rgba(255, 252, 250, ${0.9 * snowAccumulation})`;
      ctx.fillRect(cx - colW * 0.46, topY - 2.6 * scale * snowAccumulation, colW * 0.92, 3 * scale * snowAccumulation);
    }
  }

  // Fallen broken column drum resting beside the snapped pillars
  const drumX = intactOnLeft ? colXs[colCount - 1] - 12 * scale : colXs[0] + 12 * scale;
  ctx.fillStyle = palette.silhouette;
  ctx.fillRect(drumX - 7 * scale, floorY - 7 * scale, 14 * scale, 7.5 * scale);

  // Intact Entablature Beam & Partially Crumbled Triangular Pediment
  const beamLeft = intactOnLeft ? colXs[0] - colW * 0.95 : colXs[colCount - intactCount] - colW * 0.95;
  const beamRight = intactOnLeft
    ? colXs[intactCount - 1] + colW * 1.15
    : colXs[colCount - 1] + colW * 0.95;
  const beamY = floorY - colFullH - 4.5 * scale;
  const beamH = 10.5 * scale;
  const pedTopY = beamY - beamH - 18 * scale;

  ctx.fillStyle = palette.silhouette;
  // Horizontal architrave with weathered broken edge
  ctx.beginPath();
  ctx.moveTo(beamLeft, beamY);
  ctx.lineTo(beamRight, beamY);
  ctx.lineTo(beamRight + (intactOnLeft ? 4 : -4) * scale, beamY - beamH * 0.45);
  ctx.lineTo(beamRight - (intactOnLeft ? 5 : -5) * scale, beamY - beamH);
  ctx.lineTo(beamLeft, beamY - beamH);
  ctx.closePath();
  ctx.fill();

  // Partial broken triangular pediment rising above the intact end
  const pedPeakX = intactOnLeft ? beamLeft + (beamRight - beamLeft) * 0.62 : beamRight - (beamRight - beamLeft) * 0.62;
  ctx.beginPath();
  if (intactOnLeft) {
    ctx.moveTo(beamLeft - 3 * scale, beamY - beamH + 1);
    ctx.lineTo(pedPeakX, pedTopY);
    ctx.lineTo(beamRight - 8 * scale, beamY - beamH - 5 * scale);
    ctx.lineTo(beamRight - 4 * scale, beamY - beamH + 1);
  } else {
    ctx.moveTo(beamRight + 3 * scale, beamY - beamH + 1);
    ctx.lineTo(pedPeakX, pedTopY);
    ctx.lineTo(beamLeft + 8 * scale, beamY - beamH - 5 * scale);
    ctx.lineTo(beamLeft + 4 * scale, beamY - beamH + 1);
  }
  ctx.closePath();
  ctx.fill();

  // Snow blanket along the sloped pediment & entablature & platform steps
  if (snowAccumulation > 0.01) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 252, 250, ${0.92 * Math.min(1, snowAccumulation * 1.25)})`;
    ctx.lineWidth = 3.6 * scale * snowAccumulation;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (intactOnLeft) {
      ctx.moveTo(beamLeft - 2 * scale, beamY - beamH);
      ctx.lineTo(pedPeakX, pedTopY - 0.5 * scale);
      ctx.lineTo(beamRight - 8 * scale, beamY - beamH - 5 * scale);
    } else {
      ctx.moveTo(beamRight + 2 * scale, beamY - beamH);
      ctx.lineTo(pedPeakX, pedTopY - 0.5 * scale);
      ctx.lineTo(beamLeft + 8 * scale, beamY - beamH - 5 * scale);
    }
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 252, 250, ${0.8 * snowAccumulation})`;
    ctx.fillRect(platLeft, floorY - 2 * scale * snowAccumulation, templeW, 2.4 * scale * snowAccumulation);
    ctx.restore();
  }

  // Adjacent Weathered Stone Archway sitting slightly down-slope (opening stays above horizonY!)
  const archX = ruinCenterX + (onLeft ? 1 : -1) * (templeW * 0.72);
  const archBaseY = Math.min(horizonY + 2, getAcropolisY(archX) + 4 * scale);
  const archW = 34 * scale;
  const archH = 38 * scale;
  const archInnerR = 9.5 * scale;
  const archSpringY = archBaseY - archH * 0.5;

  ctx.fillStyle = palette.silhouette;
  ctx.beginPath();
  ctx.moveTo(archX - archW * 0.5, archBaseY + 12 * scale);
  ctx.lineTo(archX - archW * 0.5, archBaseY - archH * 0.88);
  ctx.lineTo(archX - archW * 0.2, archBaseY - archH);
  ctx.lineTo(archX + archW * 0.25, archBaseY - archH * 0.92);
  ctx.lineTo(archX + archW * 0.5, archBaseY - archH * 0.78);
  ctx.lineTo(archX + archW * 0.5, archBaseY + 12 * scale);
  ctx.lineTo(archX + archInnerR, archBaseY + 12 * scale);
  ctx.lineTo(archX + archInnerR, archSpringY);
  ctx.arc(archX, archSpringY, archInnerR, 0, Math.PI, true);
  ctx.lineTo(archX - archInnerR, archBaseY + 12 * scale);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 252, 250, ${0.88 * snowAccumulation})`;
    ctx.lineWidth = 3 * scale * snowAccumulation;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(archX - archW * 0.46, archBaseY - archH * 0.88);
    ctx.lineTo(archX - archW * 0.2, archBaseY - archH);
    ctx.lineTo(archX + archW * 0.46, archBaseY - archH * 0.79);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Swaying Slender Mediterranean Cypress Trees flanking the hillside
  const cypressSpecs = [
    { x: onLeft ? width * 0.07 : width * 0.93, h: 64 },
    { x: onLeft ? width * 0.12 : width * 0.88, h: 48 },
    { x: onLeft ? width * 0.17 : width * 0.83, h: 56 },
    { x: onLeft ? width * 0.62 : width * 0.38, h: 42 },
    { x: onLeft ? width * 0.82 : width * 0.18, h: 58 },
    { x: onLeft ? width * 0.87 : width * 0.13, h: 46 },
  ];

  cypressSpecs.forEach((cy, idx) => {
    const baseY = getAcropolisY(cy.x) + 8 * scale;
    const ch = cy.h * scale;
    const cw = ch * 0.17;
    const sway = Math.sin(time * 1.4 + idx * 1.3) * 2.6 * scale;

    ctx.fillStyle = palette.silhouette;
    ctx.beginPath();
    ctx.moveTo(cy.x - cw * 0.35, baseY);
    ctx.quadraticCurveTo(cy.x - cw, baseY - ch * 0.45, cy.x + sway, baseY - ch);
    ctx.quadraticCurveTo(cy.x + cw, baseY - ch * 0.45, cy.x + cw * 0.35, baseY);
    ctx.closePath();
    ctx.fill();

    if (snowAccumulation > 0.01) {
      ctx.fillStyle = `rgba(255, 252, 250, ${0.8 * snowAccumulation})`;
      ctx.beginPath();
      ctx.moveTo(cy.x + sway, baseY - ch - 0.5 * scale);
      ctx.lineTo(cy.x - cw * 0.42 + sway * 0.5, baseY - ch * 0.72);
      ctx.lineTo(cy.x + cw * 0.42 + sway * 0.5, baseY - ch * 0.72);
      ctx.closePath();
      ctx.fill();
    }
  });

  // 7. Small Silhouetted Swifts tracing looping arcs right above the ruins (distinct from sky birds)
  for (let sw = 0; sw < 4; sw++) {
    const phase = time * (0.75 + sw * 0.12) + sw * 1.6;
    const sx = ruinCenterX + Math.cos(phase) * (templeW * 0.68);
    const sy =
      pedTopY -
      (16 + (sw % 2) * 14) * scale +
      Math.sin(phase * 2) * 8 * scale;
    const flap = Math.sin(time * 9 + sw * 2.1) * 2.4 * scale;
    const span = 5.2 * scale;

    ctx.strokeStyle = hexToRgba(palette.silhouette, 0.8);
    ctx.lineWidth = 1.2 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - span, sy - flap);
    ctx.quadraticCurveTo(sx - span * 0.4, sy - span * 0.35, sx, sy);
    ctx.quadraticCurveTo(sx + span * 0.4, sy - span * 0.35, sx + span, sy - flap);
    ctx.stroke();
  }
}
