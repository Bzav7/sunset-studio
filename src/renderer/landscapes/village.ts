import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { drawSnowCapOnCurve } from '../snowCap';
import { getSceneScale } from './layout';

export function drawVillageHorizon(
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
  const totalH = height - horizonY;

  // Opaque lower backdrop so deep valleys never expose transparent pixels on 2K export
  const baseBg = ctx.createLinearGradient(0, horizonY - 2, 0, height);
  baseBg.addColorStop(0, palette.lowerMid);
  baseBg.addColorStop(0.5, palette.silhouetteHighlight);
  baseBg.addColorStop(1, palette.silhouette);
  ctx.fillStyle = baseBg;
  ctx.fillRect(0, horizonY - 2, width, totalH + 4);

  const pFar = rng() * Math.PI * 2;
  const pMid = rng() * Math.PI * 2;
  const pTown = rng() * Math.PI * 2;
  const segs = 56;

  // Helper for normalized rolling hillside curves (consistent across 1280px & 2K)
  const evalFarHillY = (x: number) => {
    const u = x / Math.max(1, width);
    return (
      horizonY -
      10 * scale +
      Math.sin(u * Math.PI * 3.1 + pFar) * 20 * scale +
      Math.cos(u * Math.PI * 6.2 + pMid) * 6 * scale
    );
  };

  const evalMidHillY = (x: number) => {
    const u = x / Math.max(1, width);
    return (
      horizonY +
      totalH * 0.16 +
      Math.sin(u * Math.PI * 2.7 + pMid) * 16 * scale +
      Math.cos(u * Math.PI * 5.4 + pFar) * 4 * scale
    );
  };

  const evalTownHillY = (x: number) => {
    const u = x / Math.max(1, width);
    return (
      horizonY +
      totalH * 0.37 +
      Math.sin(u * Math.PI * 3.2 + pTown) * 14 * scale +
      Math.cos(u * Math.PI * 6.0) * 3.5 * scale
    );
  };

  // Helper to draw cozy 2D village trees (pine or soft rounded broadleaf)
  const drawVillageTree = (
    tx: number,
    baseY: number,
    treeH: number,
    isPine: boolean,
    color: string,
    snowAlpha: number,
    phase: number
  ) => {
    const sway = Math.sin(time * 1.15 + phase) * 1.8 * scale;
    ctx.fillStyle = color;

    if (isPine) {
      const tw = treeH * 0.36;
      for (let tier = 0; tier < 2; tier++) {
        const topY = baseY - treeH + tier * treeH * 0.28;
        const botY = baseY - treeH * (0.34 - tier * 0.34) + 3 * scale;
        const halfW = tw * (0.68 + tier * 0.32);
        const topShift = sway * (1 - tier * 0.35);

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(tx + topShift, topY);
        ctx.lineTo(tx - halfW, botY);
        ctx.lineTo(tx + halfW, botY);
        ctx.closePath();
        ctx.fill();

        if (snowAccumulation > 0.01) {
          const capFrac = 0.28 + snowAccumulation * 0.22;
          const capY = topY + (botY - topY) * capFrac;
          const capW = halfW * capFrac;
          ctx.fillStyle = `rgba(255, 252, 250, ${snowAlpha * snowAccumulation})`;
          ctx.beginPath();
          ctx.moveTo(tx + topShift, topY - 0.5);
          ctx.lineTo(tx - capW + topShift * 0.5, capY);
          ctx.lineTo(tx + capW + topShift * 0.5, capY);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else {
      // Soft storybook rounded broadleaf village tree
      const trunkW = Math.max(1.8, treeH * 0.1);
      ctx.fillRect(tx - trunkW * 0.5, baseY - treeH * 0.45, trunkW, treeH * 0.48);

      const crownY = baseY - treeH * 0.64;
      const crownR = treeH * 0.34;
      ctx.beginPath();
      ctx.arc(tx + sway * 0.6, crownY, crownR, 0, Math.PI * 2);
      ctx.arc(tx - crownR * 0.62 + sway * 0.4, crownY + crownR * 0.25, crownR * 0.72, 0, Math.PI * 2);
      ctx.arc(tx + crownR * 0.62 + sway * 0.4, crownY + crownR * 0.25, crownR * 0.72, 0, Math.PI * 2);
      ctx.fill();

      if (snowAccumulation > 0.01) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 252, 250, ${snowAlpha * snowAccumulation})`;
        ctx.lineWidth = Math.max(1.6, 3.2 * scale * snowAccumulation);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(tx + sway * 0.6, crownY, crownR * 0.96, Math.PI + 0.42, -0.42);
        ctx.stroke();
        ctx.restore();
      }
    }
  };

  // 1. Layer 1 — Distant Rolling Hills
  const distantHillPts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const x = (i / segs) * width;
    distantHillPts.push({ x, y: evalFarHillY(x) });
  }

  ctx.fillStyle = hexToRgba(palette.lowerMid, 0.58);
  ctx.beginPath();
  ctx.moveTo(0, height);
  distantHillPts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, distantHillPts, 8 * scale, snowAccumulation, palette, 0.64);
  }

  // Soft Drifting Valley Mist between distant hills and mid-ground village terrace
  const mist1Y = horizonY + totalH * 0.08;
  const mist1Grad = ctx.createLinearGradient(0, mist1Y - 14 * scale, 0, mist1Y + 26 * scale);
  mist1Grad.addColorStop(0, 'rgba(0,0,0,0)');
  mist1Grad.addColorStop(0.5, hexToRgba(palette.horizon, 0.24));
  mist1Grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mist1Grad;
  ctx.beginPath();
  ctx.moveTo(0, mist1Y + 26 * scale);
  for (let i = 0; i <= 36; i++) {
    const u = i / 36;
    const wy = mist1Y + Math.sin(u * Math.PI * 4 + time * 0.2) * 6 * scale;
    ctx.lineTo(u * width, wy - 8 * scale);
  }
  ctx.lineTo(width, mist1Y + 26 * scale);
  ctx.closePath();
  ctx.fill();

  // 2. Layer 2 — Mid-Ground Hillside Terrace with Distant Cottages & Cozy Trees
  const midHillPts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const x = (i / segs) * width;
    midHillPts.push({ x, y: evalMidHillY(x) });
  }

  ctx.fillStyle = palette.silhouetteHighlight;
  ctx.beginPath();
  ctx.moveTo(0, height);
  midHillPts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, midHillPts, 10 * scale, snowAccumulation, palette, 0.74);
  }

  // Smaller distant storybook cottages & tree clusters perched along the mid-ground terrace
  const midSlots = 14;
  for (let i = 0; i < midSlots; i++) {
    const u = (i + 0.2 + rng() * 0.6) / midSlots;
    const mx = u * width;
    const my = evalMidHillY(mx);
    const kindRoll = rng();

    if (kindRoll < 0.52) {
      // Distant mid-ground cottage silhouette
      const mw = (18 + rng() * 14) * scale;
      const mh = (11 + rng() * 10) * scale;
      const mRoof = (8 + rng() * 7) * scale;
      const bx = mx - mw * 0.5;
      const by = my - mh + 5 * scale;

      ctx.fillStyle = palette.silhouetteHighlight;
      ctx.fillRect(bx, by, mw, mh + 10 * scale);
      ctx.beginPath();
      ctx.moveTo(bx - 2.5 * scale, by);
      ctx.lineTo(mx, by - mRoof);
      ctx.lineTo(bx + mw + 2.5 * scale, by);
      ctx.closePath();
      ctx.fill();

      if (snowAccumulation > 0.01) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 252, 250, ${0.78 * snowAccumulation})`;
        ctx.lineWidth = 3.0 * scale * snowAccumulation;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(bx - 2.2 * scale, by - 0.8 * scale);
        ctx.lineTo(mx, by - mRoof - 0.8 * scale);
        ctx.lineTo(bx + mw + 2.2 * scale, by - 0.8 * scale);
        ctx.stroke();
        ctx.restore();
      }

      // Soft distant warm window
      if (rng() > 0.25) {
        ctx.fillStyle = hexToRgba(palette.sunHalo, 0.55);
        ctx.fillRect(mx - 1.8 * scale, by + 3.5 * scale, 3.6 * scale, 4.2 * scale);
      }
    } else if (kindRoll < 0.86) {
      // Distant cozy tree silhouette
      drawVillageTree(
        mx,
        my + 3 * scale,
        (18 + rng() * 14) * scale,
        rng() > 0.45,
        palette.silhouetteHighlight,
        0.65,
        i * 1.3
      );
    }
  }

  // Soft warm dusk haze band separating mid-ground terrace from dark foreground village
  const mist2Y = horizonY + totalH * 0.27;
  const mist2Grad = ctx.createLinearGradient(0, mist2Y - 12 * scale, 0, mist2Y + 24 * scale);
  mist2Grad.addColorStop(0, 'rgba(0,0,0,0)');
  mist2Grad.addColorStop(0.5, hexToRgba(palette.sunHalo, 0.18));
  mist2Grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mist2Grad;
  ctx.fillRect(0, mist2Y - 12 * scale, width, 36 * scale);

  // 3. Layer 3 — Main Foreground Village Hillside (keeps dark foreground below 0.46 aligned with weather.ts)
  const townHillPts: Point[] = [];
  for (let i = 0; i <= segs; i++) {
    const x = (i / segs) * width;
    townHillPts.push({ x, y: evalTownHillY(x) });
  }

  ctx.fillStyle = palette.silhouette;
  ctx.beginPath();
  ctx.moveTo(0, height);
  townHillPts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Snow blanket covers the village hillside ground
  if (snowAccumulation > 0.01) {
    drawSnowCapOnCurve(ctx, townHillPts, 13 * scale, snowAccumulation, palette, 0.88);
  }

  // 4. Foreground Village Cottages, Church Steeple, Nestled Trees & Warm Lane Streetlamps
  const cottageSlots = 15;
  const steepleSlot = 4 + Math.floor(rng() * 6);
  const slotStep = (width - 36 * scale) / cottageSlots;
  let lampCounter = 0;

  for (let idx = 0; idx < cottageSlots; idx++) {
    const isSteeple = idx === steepleSlot;
    const baseCx = 18 * scale + (idx + 0.5) * slotStep + (rng() - 0.5) * slotStep * 0.22;
    const hillY = evalTownHillY(baseCx);

    if (isSteeple) {
      // Iconic 2D Village Church (side nave + tall bell tower + slender spire + cross + arched window)
      const towerW = 30 * scale;
      const towerH = 44 * scale;
      const spireH = 48 * scale;
      const naveW = 36 * scale;
      const naveH = 24 * scale;
      const naveRoofH = 16 * scale;
      const tx = baseCx - towerW * 0.5;
      const ty = hillY - towerH + 6 * scale;
      const naveLeft = baseCx + towerW * 0.35;
      const naveTop = hillY - naveH + 6 * scale;

      ctx.fillStyle = palette.silhouette;
      // Church side nave & pitched roof
      ctx.fillRect(naveLeft, naveTop, naveW, naveH + 12 * scale);
      ctx.beginPath();
      ctx.moveTo(naveLeft - 3 * scale, naveTop);
      ctx.lineTo(naveLeft + naveW * 0.5, naveTop - naveRoofH);
      ctx.lineTo(naveLeft + naveW + 3 * scale, naveTop);
      ctx.closePath();
      ctx.fill();

      // Main square bell tower shaft + cornice ledge + steep slender spire
      ctx.fillRect(tx, ty, towerW, towerH + 14 * scale);
      ctx.fillRect(tx - 2.5 * scale, ty - 2 * scale, towerW + 5 * scale, 3.5 * scale);
      ctx.beginPath();
      ctx.moveTo(tx - 3 * scale, ty - 1 * scale);
      ctx.lineTo(baseCx, ty - spireH);
      ctx.lineTo(tx + towerW + 3 * scale, ty - 1 * scale);
      ctx.closePath();
      ctx.fill();

      // Snow blankets both church spire slopes and nave roof
      if (snowAccumulation > 0.01) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 252, 250, ${0.92 * Math.min(1, snowAccumulation * 1.25)})`;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.lineWidth = 3.8 * scale * snowAccumulation;
        ctx.beginPath();
        ctx.moveTo(tx - 2.5 * scale, ty - 1.5 * scale);
        ctx.lineTo(baseCx, ty - spireH - 0.5 * scale);
        ctx.lineTo(tx + towerW + 2.5 * scale, ty - 1.5 * scale);
        ctx.stroke();

        ctx.lineWidth = 4.2 * scale * snowAccumulation;
        ctx.beginPath();
        ctx.moveTo(naveLeft - 2.5 * scale, naveTop - 1 * scale);
        ctx.lineTo(naveLeft + naveW * 0.5, naveTop - naveRoofH - 1 * scale);
        ctx.lineTo(naveLeft + naveW + 2.5 * scale, naveTop - 1 * scale);
        ctx.stroke();
        ctx.restore();
      }

      // Warm glowing arched church lancet window + tiny belfry glow + nave windows
      const winX = baseCx;
      const winY = ty + 16 * scale;
      const winW = 7 * scale;
      const winH = 12 * scale;
      const churchGlow = ctx.createRadialGradient(winX, winY + 4 * scale, 1, winX, winY + 4 * scale, 18 * scale);
      churchGlow.addColorStop(0, hexToRgba(palette.sunCore, 0.36));
      churchGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = churchGlow;
      ctx.beginPath();
      ctx.arc(winX, winY + 4 * scale, 18 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = hexToRgba(palette.sunCore, 0.88);
      ctx.beginPath();
      ctx.arc(winX, winY + winW * 0.5, winW * 0.5, Math.PI, 0);
      ctx.lineTo(winX + winW * 0.5, winY + winH);
      ctx.lineTo(winX - winW * 0.5, winY + winH);
      ctx.closePath();
      ctx.fill();

      // Tiny upper belfry warm slit
      ctx.fillStyle = hexToRgba(palette.sunHalo, 0.72);
      ctx.fillRect(baseCx - 2 * scale, ty + 4.5 * scale, 4 * scale, 5.5 * scale);

      // Pair of warm arched nave windows
      ctx.fillStyle = hexToRgba(palette.sunCore, 0.8);
      for (let nw = 0; nw < 2; nw++) {
        const nwx = naveLeft + (10 + nw * 13) * scale;
        const nwy = naveTop + 7 * scale;
        ctx.beginPath();
        ctx.arc(nwx, nwy, 2.3 * scale, Math.PI, 0);
        ctx.lineTo(nwx + 2.3 * scale, nwy + 6 * scale);
        ctx.lineTo(nwx - 2.3 * scale, nwy + 6 * scale);
        ctx.closePath();
        ctx.fill();
      }
      continue;
    }

    // Leave natural village rhythm: occasional cozy tree grove + streetlamp instead of packed wall-to-wall boxes
    const slotRoll = rng();
    if (slotRoll < 0.24) {
      drawVillageTree(
        baseCx - 7 * scale,
        hillY + 5 * scale,
        (24 + rng() * 16) * scale,
        rng() > 0.45,
        palette.silhouette,
        0.84,
        idx * 1.7
      );
      drawVillageTree(
        baseCx + 10 * scale,
        hillY + 6 * scale,
        (18 + rng() * 14) * scale,
        rng() > 0.5,
        palette.silhouette,
        0.84,
        idx * 2.3
      );
      continue;
    }

    // Nestled companion tree peeking slightly behind one side of some cottages
    if (rng() > 0.48) {
      const treeSide = rng() > 0.5 ? 1 : -1;
      drawVillageTree(
        baseCx + treeSide * (24 * scale),
        hillY + 5 * scale,
        (22 + rng() * 16) * scale,
        rng() > 0.4,
        palette.silhouette,
        0.82,
        idx * 1.9
      );
    }

    // Cozy 2D Village Cottage Silhouette (varied proportions, occasional side wing or dormer gable)
    const w = (28 + rng() * 28) * scale;
    const h = (18 + rng() * 20) * scale;
    const roofH = (12 + rng() * 12) * scale;
    const bx = baseCx - w * 0.5;
    const by = hillY - h + 6 * scale;
    const hasSideWing = rng() > 0.62;
    const hasDormer = !hasSideWing && w > 38 * scale && rng() > 0.55;

    ctx.fillStyle = palette.silhouette;
    ctx.fillRect(bx, by, w, h + 14 * scale);

    // Main pitched cottage roof
    ctx.beginPath();
    ctx.moveTo(bx - 3.8 * scale, by);
    ctx.lineTo(bx + w * 0.5, by - roofH);
    ctx.lineTo(bx + w + 3.8 * scale, by);
    ctx.closePath();
    ctx.fill();

    // Optional cozy L-shaped side wing gable
    let wingX = 0;
    let wingW = 0;
    let wingY = 0;
    let wingRoofH = 0;
    if (hasSideWing) {
      const wingOnRight = rng() > 0.5;
      wingW = (14 + rng() * 10) * scale;
      const wingH = h * (0.68 + rng() * 0.16);
      wingRoofH = (8 + rng() * 5) * scale;
      wingX = wingOnRight ? bx + w - 3 * scale : bx - wingW + 3 * scale;
      wingY = hillY - wingH + 6 * scale;

      ctx.fillRect(wingX, wingY, wingW, wingH + 12 * scale);
      ctx.beginPath();
      ctx.moveTo(wingX - 2.5 * scale, wingY);
      ctx.lineTo(wingX + wingW * 0.5, wingY - wingRoofH);
      ctx.lineTo(wingX + wingW + 2.5 * scale, wingY);
      ctx.closePath();
      ctx.fill();
    }

    // Optional tiny attic dormer peak
    if (hasDormer) {
      const dmX = bx + w * 0.34;
      const dmW = 9 * scale;
      const dmY = by - roofH * 0.36;
      ctx.fillRect(dmX - dmW * 0.5, dmY, dmW, 7 * scale);
      ctx.beginPath();
      ctx.moveTo(dmX - dmW * 0.68, dmY);
      ctx.lineTo(dmX, dmY - 5 * scale);
      ctx.lineTo(dmX + dmW * 0.68, dmY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = hexToRgba(palette.sunCore, 0.78);
      ctx.fillRect(dmX - 1.8 * scale, dmY + 1.2 * scale, 3.6 * scale, 3.8 * scale);
      ctx.fillStyle = palette.silhouette;
    }

    // Thick cozy snow blankets every pitched cottage roof & side wing
    if (snowAccumulation > 0.01) {
      const roofSnowThick = 4.6 * scale * snowAccumulation;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 252, 250, ${0.92 * Math.min(1, snowAccumulation * 1.25)})`;
      ctx.lineWidth = roofSnowThick;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(bx - 3.6 * scale, by - roofSnowThick * 0.32);
      ctx.lineTo(bx + w * 0.5, by - roofH - roofSnowThick * 0.32);
      ctx.lineTo(bx + w + 3.6 * scale, by - roofSnowThick * 0.32);
      ctx.stroke();

      if (hasSideWing) {
        ctx.lineWidth = 3.6 * scale * snowAccumulation;
        ctx.beginPath();
        ctx.moveTo(wingX - 2.2 * scale, wingY - roofSnowThick * 0.25);
        ctx.lineTo(wingX + wingW * 0.5, wingY - wingRoofH - roofSnowThick * 0.25);
        ctx.lineTo(wingX + wingW + 2.2 * scale, wingY - roofSnowThick * 0.25);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Cozy Chimney & Silky Smooth Drifting Hearth Smoke (fade-in + fade-out — no pop at mouth!)
    if (rng() > 0.42) {
      const chimX = bx + w * 0.72;
      const chimY = by - roofH * 0.62;
      ctx.fillStyle = palette.silhouette;
      ctx.fillRect(chimX, chimY - 8 * scale, 4.2 * scale, 10 * scale);
      // Tiny chimney cap rim
      ctx.fillRect(chimX - 0.8 * scale, chimY - 9 * scale, 5.8 * scale, 1.5 * scale);

      const puffCount = 5;
      for (let s = 0; s < puffCount; s++) {
        const puffT = (time * 0.24 + s / puffCount + idx * 0.19) % 1;
        const sx =
          chimX +
          2.1 * scale +
          Math.sin(time * 1.2 + s * 2.1 + idx) * (2.5 + puffT * 5) * scale +
          puffT * 14 * scale;
        const sy = chimY - 9.5 * scale - Math.pow(puffT, 0.85) * 30 * scale;
        const pr = (2.2 + puffT * 5.2) * scale;
        const fadeIn = Math.sin(Math.min(1, puffT * 4.5) * (Math.PI / 2));
        const alpha = fadeIn * (1 - puffT) * 0.24;

        if (alpha > 0.008) {
          ctx.fillStyle = hexToRgba(palette.horizon, alpha);
          ctx.beginPath();
          ctx.arc(sx, sy, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = palette.silhouette;
    }

    // Warm Glowing Cottage Windows (with soft subtle warm halo)
    const winCount = w > 38 * scale ? 2 : 1;
    for (let wc = 0; wc < winCount; wc++) {
      if (rng() > 0.22) {
        const wx = bx + (winCount === 2 ? 7 + wc * 15 : (w / scale - 5) * 0.5) * scale;
        const wy = by + 5.5 * scale;
        const ww = 5 * scale;
        const wh = 6 * scale;

        const wGlow = ctx.createRadialGradient(
          wx + ww * 0.5,
          wy + wh * 0.5,
          1,
          wx + ww * 0.5,
          wy + wh * 0.5,
          11 * scale
        );
        wGlow.addColorStop(0, hexToRgba(palette.sunHalo, 0.28));
        wGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = wGlow;
        ctx.beginPath();
        ctx.arc(wx + ww * 0.5, wy + wh * 0.5, 11 * scale, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = hexToRgba(palette.sunCore, 0.84);
        ctx.fillRect(wx, wy, ww, wh);
      }
    }

    if (hasSideWing && rng() > 0.35) {
      ctx.fillStyle = hexToRgba(palette.sunCore, 0.78);
      ctx.fillRect(wingX + wingW * 0.5 - 2 * scale, wingY + 4.5 * scale, 4 * scale, 5 * scale);
    }

    // Warm Glowing Village Lane Streetlamps spaced gently along the hillside
    if (idx % 3 === 1 && lampCounter < 5) {
      lampCounter++;
      const lx = bx + w + 5 * scale;
      const lBaseY = evalTownHillY(lx) + 6 * scale;
      const lTopY = lBaseY - 14 * scale;
      const shimmer = 0.86 + 0.14 * Math.sin(time * 2.8 + idx * 1.9);

      ctx.strokeStyle = palette.silhouette;
      ctx.lineWidth = 1.2 * scale;
      ctx.beginPath();
      ctx.moveTo(lx, lBaseY);
      ctx.lineTo(lx, lTopY);
      ctx.stroke();

      const lGlow = ctx.createRadialGradient(lx, lTopY, 0.5, lx, lTopY, 10.5 * scale);
      lGlow.addColorStop(0, hexToRgba(palette.sunCore, 0.72 * shimmer));
      lGlow.addColorStop(0.45, hexToRgba(palette.sunHalo, 0.26 * shimmer));
      lGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lGlow;
      ctx.beginPath();
      ctx.arc(lx, lTopY, 10.5 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = hexToRgba(palette.sunCore, 0.92 * shimmer);
      ctx.beginPath();
      ctx.arc(lx, lTopY, 1.45 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Warm Ambient Sunset Glow bathing the village hillside
  const villageGlowR = Math.min(width, height) * 0.34;
  const townCenterY = horizonY + totalH * 0.38;
  const villageGlow = ctx.createRadialGradient(
    sunX,
    townCenterY,
    10 * scale,
    sunX,
    townCenterY,
    villageGlowR
  );
  villageGlow.addColorStop(0, hexToRgba(palette.sunHalo, 0.18));
  villageGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = villageGlow;
  ctx.fillRect(0, horizonY, width, totalH);
}
