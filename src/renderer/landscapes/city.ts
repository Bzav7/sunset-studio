import type { SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { getSceneScale } from './layout';

interface TowerReflection {
  cx: number;
  w: number;
  h: number;
  brightness: number;
}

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
  const scale = getSceneScale(width, height);
  const totalH = height - horizonY;
  // Exact 0.34 waterline ratio preserved for landscape-aware rain ripples in weather.ts
  const waterY = horizonY + totalH * 0.34;
  const harborH = height - waterY;

  // 1. Opaque Warm Atmospheric Backdrop across horizonY..waterY (prevents transparent band on 2K export)
  const skyBridgeGrad = ctx.createLinearGradient(0, horizonY - 2, 0, waterY + 2);
  skyBridgeGrad.addColorStop(0, palette.horizon);
  skyBridgeGrad.addColorStop(0.65, palette.lowerMid);
  skyBridgeGrad.addColorStop(1, palette.silhouetteHighlight);
  ctx.fillStyle = skyBridgeGrad;
  ctx.fillRect(0, horizonY - 2, width, waterY - horizonY + 4);

  // 2. Crisp 2D Suspension Bridge (twin-leg portal towers, catenary cables, suspenders, necklace lights)
  const bridgeSpanStart = width * 0.02;
  const bridgeSpanEnd = width * 0.98;
  const tower1X = width * 0.22;
  const tower2X = width * 0.78;
  const deckBaseY = waterY - 16 * scale;
  const towerTopY = waterY - height * 0.2;

  const evalQuad = (t: number, p0: number, p1: number, p2: number) =>
    (1 - t) * (1 - t) * p0 + 2 * (1 - t) * t * p1 + t * t * p2;

  const evalDeckY = (x: number) => {
    const t = Math.max(0, Math.min(1, (x - bridgeSpanStart) / (bridgeSpanEnd - bridgeSpanStart)));
    return evalQuad(t, deckBaseY + 4 * scale, deckBaseY - 7 * scale, deckBaseY + 4 * scale);
  };

  const evalCableY = (x: number) => {
    if (x <= tower1X) {
      const t = Math.max(0, Math.min(1, (x - bridgeSpanStart) / (tower1X - bridgeSpanStart)));
      return evalQuad(t, deckBaseY + 4 * scale, deckBaseY - 3 * scale, towerTopY);
    }
    if (x <= tower2X) {
      const t = (x - tower1X) / (tower2X - tower1X);
      return evalQuad(t, towerTopY, deckBaseY - 12 * scale, towerTopY);
    }
    const t = Math.max(0, Math.min(1, (x - tower2X) / (bridgeSpanEnd - tower2X)));
    return evalQuad(t, towerTopY, deckBaseY - 3 * scale, deckBaseY + 4 * scale);
  };

  const bridgeColor = hexToRgba(palette.silhouetteHighlight, 0.8);
  ctx.strokeStyle = bridgeColor;
  ctx.fillStyle = bridgeColor;

  // Fine vertical suspender cables dropping from main catenary to the arched bridge deck
  const suspenderCount = 46;
  ctx.lineWidth = 0.85 * scale;
  ctx.beginPath();
  for (let i = 1; i < suspenderCount; i++) {
    const sx = bridgeSpanStart + (i / suspenderCount) * (bridgeSpanEnd - bridgeSpanStart);
    if (Math.abs(sx - tower1X) < 7 * scale || Math.abs(sx - tower2X) < 7 * scale) continue;
    ctx.moveTo(sx, evalCableY(sx));
    ctx.lineTo(sx, evalDeckY(sx));
  }
  ctx.stroke();

  // Arched bridge deck girder
  ctx.lineWidth = 2.6 * scale;
  ctx.beginPath();
  ctx.moveTo(bridgeSpanStart, deckBaseY + 4 * scale);
  ctx.quadraticCurveTo(width * 0.5, deckBaseY - 7 * scale, bridgeSpanEnd, deckBaseY + 4 * scale);
  ctx.stroke();

  // Twin-leg bridge towers with horizontal cross-bracing portals & top beacons
  [tower1X, tower2X].forEach((tx, idx) => {
    const legHalfBot = 4.6 * scale;
    const legHalfTop = 3.0 * scale;
    ctx.strokeStyle = bridgeColor;
    ctx.lineWidth = 3.2 * scale;
    ctx.beginPath();
    ctx.moveTo(tx - legHalfBot, waterY);
    ctx.lineTo(tx - legHalfTop, towerTopY);
    ctx.moveTo(tx + legHalfBot, waterY);
    ctx.lineTo(tx + legHalfTop, towerTopY);
    ctx.stroke();

    // Horizontal crossbars between tower legs
    ctx.lineWidth = 2.0 * scale;
    [0.14, 0.42, 0.7].forEach((frac) => {
      const cy = towerTopY + frac * (deckBaseY - towerTopY);
      const half = legHalfTop + frac * (legHalfBot - legHalfTop);
      ctx.beginPath();
      ctx.moveTo(tx - half, cy);
      ctx.lineTo(tx + half, cy);
      ctx.stroke();
    });

    // Subtle pulsing aviation warning beacon on each bridge tower peak
    const pulse = 0.4 + 0.6 * Math.max(0, Math.sin(time * 2.6 + idx * 2.1));
    ctx.fillStyle = hexToRgba(palette.sunHalo, pulse * 0.85);
    ctx.beginPath();
    ctx.arc(tx, towerTopY - 2.5 * scale, 2.0 * scale, 0, Math.PI * 2);
    ctx.fill();
  });

  // Main sweeping suspension cables
  ctx.strokeStyle = bridgeColor;
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.moveTo(bridgeSpanStart, deckBaseY + 4 * scale);
  ctx.quadraticCurveTo(
    (bridgeSpanStart + tower1X) * 0.5,
    deckBaseY - 3 * scale,
    tower1X,
    towerTopY
  );
  ctx.quadraticCurveTo(width * 0.5, deckBaseY - 12 * scale, tower2X, towerTopY);
  ctx.quadraticCurveTo(
    (tower2X + bridgeSpanEnd) * 0.5,
    deckBaseY - 3 * scale,
    bridgeSpanEnd,
    deckBaseY + 4 * scale
  );
  ctx.stroke();

  // Warm delicate necklace lights strung along the sweeping bridge cables
  const cableLightCount = 30;
  for (let i = 1; i < cableLightCount; i++) {
    const lx = bridgeSpanStart + (i / cableLightCount) * (bridgeSpanEnd - bridgeSpanStart);
    if (Math.abs(lx - tower1X) < 6 * scale || Math.abs(lx - tower2X) < 6 * scale) continue;
    const ly = evalCableY(lx);
    ctx.fillStyle = hexToRgba(palette.sunCore, 0.58);
    ctx.beginPath();
    ctx.arc(lx, ly, 1.15 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Layer 1 — Distant Hazy Mid-Tone 2D Skyline (dense slender towers for atmospheric depth)
  const backCount = 46;
  for (let i = 0; i < backCount; i++) {
    const t = i / (backCount - 1);
    const env =
      0.36 +
      0.74 * Math.exp(-Math.pow((t - 0.5) / 0.34, 2)) +
      0.26 * Math.exp(-Math.pow((t - 0.24) / 0.15, 2));
    const bw = (width / backCount) * (0.72 + rng() * 0.58);
    const bh = (24 * scale + rng() * height * 0.17) * env;
    const jitter = (rng() - 0.5) * (width / backCount) * 0.35;
    const bx = Math.max(-bw * 0.2, Math.min(width - bw * 0.8, t * (width - bw) + jitter));
    const by = waterY - bh;

    ctx.fillStyle = palette.silhouetteHighlight;
    ctx.fillRect(bx, by, bw, bh + 2);

    // Occasional distant setback crown
    if (rng() > 0.54) {
      const cw = bw * 0.58;
      const ch = (7 + rng() * 11) * scale;
      ctx.fillRect(bx + (bw - cw) * 0.5, by - ch, cw, ch + 1);
    }

    // Subtle snow line on distant roofs
    if (snowAccumulation > 0.01) {
      const sH = 2.4 * scale * snowAccumulation;
      ctx.fillStyle = `rgba(255, 252, 250, ${0.62 * snowAccumulation})`;
      ctx.fillRect(bx, by - sH * 0.6, bw, sH);
    }

    // Soft faint distant windows
    ctx.fillStyle = hexToRgba(palette.sunHalo, 0.24);
    const bCols = Math.max(1, Math.floor((bw - 5 * scale) / (5.5 * scale)));
    const bRows = Math.max(1, Math.floor((bh - 9 * scale) / (8 * scale)));
    for (let r = 0; r < bRows; r++) {
      for (let c = 0; c < bCols; c++) {
        if (rng() > 0.78) {
          ctx.fillRect(
            bx + 3 * scale + c * 5.5 * scale,
            by + 5 * scale + r * 8 * scale,
            1.7 * scale,
            2.3 * scale
          );
        }
      }
    }
  }

  // Soft warm dusk haze band separating distant skyline from crisp dark foreground skyline
  const cityHazeGrad = ctx.createLinearGradient(0, waterY - height * 0.14, 0, waterY + 4);
  cityHazeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  cityHazeGrad.addColorStop(0.65, hexToRgba(palette.horizon, 0.18));
  cityHazeGrad.addColorStop(1, hexToRgba(palette.sunHalo, 0.24));
  ctx.fillStyle = cityHazeGrad;
  ctx.fillRect(0, waterY - height * 0.14, width, height * 0.14 + 4);

  // 4. Layer 2 — Foreground Crisp 2D Architectural Skyline (dense slender Manhattan-style silhouettes)
  const fgCount = 40;
  const reflections: TowerReflection[] = [];

  for (let i = 0; i < fgCount; i++) {
    const t = i / (fgCount - 1);
    const clusterEnvelope =
      0.32 +
      0.94 * Math.exp(-Math.pow((t - 0.52) / 0.3, 2)) +
      0.28 * Math.exp(-Math.pow((t - 0.78) / 0.14, 2));
    const bw = (width / fgCount) * (0.62 + rng() * 0.56);
    const bh = (22 * scale + rng() * height * 0.19) * clusterEnvelope;
    const jitter = (rng() - 0.5) * (width / fgCount) * 0.3;
    const bx = Math.max(0, Math.min(width - bw, t * (width - bw) + jitter));
    const by = waterY - bh;

    const roofRoll = rng();
    const isTall = bh > height * 0.115;
    const isSlanted = isTall && roofRoll < 0.26;
    const slantRight = rng() > 0.5;
    const slantH = isSlanted ? Math.min(bw * 0.72, (10 + rng() * 12) * scale) : 0;

    ctx.fillStyle = palette.silhouette;
    if (isSlanted) {
      // Crisp 2D slanted modern skyscraper silhouette
      ctx.beginPath();
      ctx.moveTo(bx, waterY + 2);
      ctx.lineTo(bx, slantRight ? by : by + slantH);
      ctx.lineTo(bx + bw, slantRight ? by + slantH : by);
      ctx.lineTo(bx + bw, waterY + 2);
      ctx.closePath();
      ctx.fill();

      if (snowAccumulation > 0.01) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 252, 250, ${0.88 * Math.min(1, snowAccumulation * 1.25)})`;
        ctx.lineWidth = 3.2 * scale * snowAccumulation;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, slantRight ? by : by + slantH);
        ctx.lineTo(bx + bw, slantRight ? by + slantH : by);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Flat / stepped Art Deco / penthouse tower base
      ctx.fillRect(bx, by, bw, bh + 2);

      if (snowAccumulation > 0.01) {
        const roofSnowH = 3.4 * scale * snowAccumulation;
        ctx.fillStyle = `rgba(255, 252, 250, ${0.88 * Math.min(1, snowAccumulation * 1.25)})`;
        ctx.fillRect(bx - 0.5, by - roofSnowH * 0.7, bw + 1, roofSnowH);
        ctx.fillStyle = palette.silhouette;
      }

      if (isTall && roofRoll < 0.72) {
        // Stepped Art Deco setback tier (plus optional second narrow crown & needle spire)
        const tier1W = bw * 0.68;
        const tier1H = (10 + rng() * 10) * scale;
        const tier1X = bx + (bw - tier1W) * 0.5;
        const tier1Y = by - tier1H;
        ctx.fillRect(tier1X, tier1Y, tier1W, tier1H + 1);

        if (snowAccumulation > 0.01) {
          const sH = 2.8 * scale * snowAccumulation;
          ctx.fillStyle = `rgba(255, 252, 250, ${0.88 * Math.min(1, snowAccumulation * 1.25)})`;
          ctx.fillRect(tier1X - 0.5, tier1Y - sH * 0.7, tier1W + 1, sH);
          ctx.fillStyle = palette.silhouette;
        }

        let spireBaseY = tier1Y;
        if (bh > height * 0.16 && rng() > 0.35) {
          const tier2W = tier1W * 0.54;
          const tier2H = (8 + rng() * 8) * scale;
          const tier2X = bx + (bw - tier2W) * 0.5;
          spireBaseY = tier1Y - tier2H;
          ctx.fillRect(tier2X, spireBaseY, tier2W, tier2H + 1);

          if (snowAccumulation > 0.01) {
            const sH = 2.4 * scale * snowAccumulation;
            ctx.fillStyle = `rgba(255, 252, 250, ${0.88 * Math.min(1, snowAccumulation * 1.25)})`;
            ctx.fillRect(tier2X - 0.5, spireBaseY - sH * 0.7, tier2W + 1, sH);
            ctx.fillStyle = palette.silhouette;
          }
        }

        if (rng() > 0.38) {
          const spireX = bx + bw * 0.5;
          const spireH = (14 + rng() * 18) * scale;
          ctx.fillRect(spireX - 1 * scale, spireBaseY - spireH, 2 * scale, spireH);

          const pulse = 0.35 + 0.65 * Math.max(0, Math.sin(time * 3.2 + i * 1.7));
          ctx.fillStyle = hexToRgba(palette.sunHalo, pulse);
          ctx.beginPath();
          ctx.arc(spireX, spireBaseY - spireH - 1 * scale, 2.0 * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = palette.silhouette;
        }
      } else if (!isTall && roofRoll > 0.68 && bw > 15 * scale) {
        // Classic 2D rooftop water tower silhouette on mid-rise buildings
        const wtX = bx + bw * (0.3 + rng() * 0.4);
        const wtW = Math.min(bw * 0.34, 6.8 * scale);
        const wtH = 6.2 * scale;
        const legsH = 5 * scale;
        const tankY = by - legsH - wtH;

        ctx.strokeStyle = palette.silhouette;
        ctx.lineWidth = 1.1 * scale;
        ctx.beginPath();
        ctx.moveTo(wtX - wtW * 0.35, by);
        ctx.lineTo(wtX - wtW * 0.25, tankY + wtH);
        ctx.moveTo(wtX + wtW * 0.35, by);
        ctx.lineTo(wtX + wtW * 0.25, tankY + wtH);
        ctx.stroke();

        ctx.fillRect(wtX - wtW * 0.5, tankY, wtW, wtH);
        ctx.beginPath();
        ctx.moveTo(wtX - wtW * 0.58, tankY);
        ctx.lineTo(wtX, tankY - 4 * scale);
        ctx.lineTo(wtX + wtW * 0.58, tankY);
        ctx.closePath();
        ctx.fill();

        if (snowAccumulation > 0.01) {
          ctx.strokeStyle = `rgba(255, 252, 250, ${0.86 * snowAccumulation})`;
          ctx.lineWidth = 1.8 * scale * snowAccumulation;
          ctx.beginPath();
          ctx.moveTo(wtX - wtW * 0.52, tankY - 0.5 * scale);
          ctx.lineTo(wtX, tankY - 4.2 * scale);
          ctx.lineTo(wtX + wtW * 0.52, tankY - 0.5 * scale);
          ctx.stroke();
        }
      }
    }

    // Coherent architectural lit window patterns per building (office bands, grid, or vertical strips)
    const winStartY = by + (isSlanted ? slantH + 5 * scale : 6 * scale);
    const winAvailH = waterY - winStartY - 8 * scale;
    const patternRoll = rng();
    let litWindows = 0;

    if (winAvailH > 7 * scale && bw > 10 * scale) {
      if (patternRoll < 0.34) {
        // Horizontal lit office floor strips
        const rowStep = 6.8 * scale;
        const rows = Math.floor(winAvailH / rowStep);
        for (let r = 0; r < rows; r++) {
          if (rng() > 0.58) {
            const pad = 3 * scale;
            const stripW = Math.max(3.5 * scale, bw - pad * 2);
            const warmTint = rng() > 0.28 ? palette.sunCore : palette.sunHalo;
            ctx.fillStyle = hexToRgba(warmTint, 0.55);
            ctx.fillRect(bx + pad, winStartY + r * rowStep, stripW, 1.9 * scale);
            litWindows++;
          }
        }
      } else {
        // Classic architectural window grid
        const colStep = 5 * scale;
        const rowStep = 6.8 * scale;
        const cols = Math.floor((bw - 6 * scale) / colStep);
        const rows = Math.floor(winAvailH / rowStep);
        for (let r = 0; r < rows; r++) {
          const floorActive = rng() > 0.32;
          for (let c = 0; c < cols; c++) {
            if (floorActive && rng() > 0.52) {
              const warmTint = rng() > 0.22 ? palette.sunCore : palette.sunHalo;
              ctx.fillStyle = hexToRgba(warmTint, 0.66);
              ctx.fillRect(
                bx + 3.2 * scale + c * colStep,
                winStartY + r * rowStep,
                2.0 * scale,
                2.8 * scale
              );
              litWindows++;
            }
          }
        }
      }
    }

    reflections.push({
      cx: bx + bw * 0.5,
      w: bw,
      h: bh,
      brightness: Math.min(1, litWindows / 10),
    });
  }

  // 5. Harbor Water & Layered 2D Reflections (stays liquid & snow-free; matches weather.ts)
  const harborGrad = ctx.createLinearGradient(0, waterY, 0, height);
  harborGrad.addColorStop(0, palette.waterTint);
  harborGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = harborGrad;
  ctx.fillRect(0, waterY, width, harborH + 2);

  // Subtle inverted skyline silhouettes & shimmering city window-light reflections in the harbor
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, waterY, width, harborH);
  ctx.clip();

  reflections.forEach((ref, idx) => {
    const refH = Math.min(harborH * 0.78, ref.h * 0.48);
    // Soft dark inverted tower silhouette
    const silGrad = ctx.createLinearGradient(0, waterY, 0, waterY + refH);
    silGrad.addColorStop(0, hexToRgba(palette.silhouette, 0.44));
    silGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = silGrad;
    ctx.fillRect(ref.cx - ref.w * 0.48, waterY, ref.w * 0.96, refH);

    // Rippled golden city window-light shimmer column directly beneath lit towers
    if (ref.brightness > 0.15) {
      const lightRows = 7;
      for (let r = 0; r < lightRows; r++) {
        const rt = r / lightRows;
        const ry = waterY + 4 * scale + rt * refH * 0.9;
        const drift = Math.sin(time * 2.0 + idx * 1.4 + r * 1.3) * (3 + rt * 5) * scale;
        const rw = ref.w * (0.34 + (1 - rt) * 0.22);
        const alpha = (1 - rt) * 0.22 * ref.brightness;
        ctx.fillStyle = hexToRgba(palette.sunCore, alpha);
        ctx.fillRect(ref.cx + drift - rw * 0.5, ry, rw, 1.5 * scale);
      }
    }
  });

  // Smooth tapered sun reflection column across the harbor
  const sunBelowHorizon = Math.max(0, (sunY - horizonY) / Math.max(1, sunR));
  const reflectionStrength = Math.max(0.18, 1 - sunBelowHorizon * 0.75);
  const shimmerRows = 26;
  for (let i = 0; i < shimmerRows; i++) {
    const t = i / shimmerRows;
    const ry = waterY + Math.pow(t, 1.2) * harborH;
    const spread = sunR * (0.42 + t * 1.75);
    const wave = Math.sin(t * 20 - time * 2.2) * (4 + t * 10) * scale;
    const w = spread * (0.68 + 0.32 * Math.sin(t * 30 + time * 2.9));
    const alpha = (1 - t * 0.56) * 0.5 * reflectionStrength;

    const grad = ctx.createLinearGradient(sunX + wave - w, ry, sunX + wave + w, ry);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.32, hexToRgba(palette.sunHalo, alpha * 0.65));
    grad.addColorStop(0.5, hexToRgba(palette.sunCore, alpha));
    grad.addColorStop(0.68, hexToRgba(palette.sunHalo, alpha * 0.65));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sunX + wave - w, ry, w * 2, Math.max(1.5, (harborH / shimmerRows) * 0.8));
  }
  ctx.restore();

  // 6. Waterfront Seawall Promenade & Moving Evening Traffic
  ctx.fillStyle = palette.silhouette;
  ctx.fillRect(0, waterY - 3 * scale, width, 5 * scale);
  if (snowAccumulation > 0.01) {
    ctx.fillStyle = `rgba(255, 252, 250, ${0.78 * snowAccumulation})`;
    ctx.fillRect(0, waterY - 4 * scale, width, 2.2 * scale * snowAccumulation);
  }

  for (let car = 0; car < 9; car++) {
    const dir = car % 2 === 0 ? 1 : -1;
    const speed = 0.038 + (car % 3) * 0.014;
    const pos = (((car * 0.13 + time * speed * dir) % 1) + 1) % 1;
    const cx = pos * width;
    const cy = waterY - 1.8 * scale;
    const lightColor = dir > 0 ? palette.sunCore : palette.sunHalo;

    const carGlow = ctx.createRadialGradient(cx + 2 * scale, cy, 0.5, cx + 2 * scale, cy, 6 * scale);
    carGlow.addColorStop(0, hexToRgba(lightColor, 0.55));
    carGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = carGlow;
    ctx.beginPath();
    ctx.arc(cx + 2 * scale, cy, 6 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = lightColor;
    ctx.fillRect(cx, cy - 0.8 * scale, 4 * scale, 1.7 * scale);
  }

  // 7. Gliding Harbor Ferry & Soft Glowing Trailing Wake
  const ferryX = (((time * 0.018 + 0.15) % 1.24) - 0.12) * width;
  const ferryY = waterY + harborH * 0.44 + Math.sin(time * 2.2) * 1.5 * scale;
  const fs = scale;

  // Soft tapered glowing wake trailing behind the ferry
  const wakeLen = 74 * fs;
  const wakeGrad = ctx.createLinearGradient(ferryX - 18 * fs, ferryY + 6 * fs, ferryX - 18 * fs - wakeLen, ferryY + 6 * fs);
  wakeGrad.addColorStop(0, hexToRgba(palette.sunHalo, 0.34));
  wakeGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.strokeStyle = wakeGrad;
  ctx.lineWidth = 1.4 * fs;
  ctx.beginPath();
  ctx.moveTo(ferryX - 18 * fs, ferryY + 6.5 * fs);
  ctx.lineTo(ferryX - 18 * fs - wakeLen, ferryY + 4 * fs);
  ctx.moveTo(ferryX - 18 * fs, ferryY + 6.5 * fs);
  ctx.lineTo(ferryX - 18 * fs - wakeLen * 0.88, ferryY + 10.5 * fs);
  ctx.stroke();

  // Ferry hull, passenger deck, upper wheelhouse & mast light
  ctx.fillStyle = palette.silhouette;
  ctx.beginPath();
  ctx.moveTo(ferryX - 25 * fs, ferryY);
  ctx.lineTo(ferryX + 27 * fs, ferryY);
  ctx.lineTo(ferryX + 20 * fs, ferryY + 6.5 * fs);
  ctx.lineTo(ferryX - 20 * fs, ferryY + 6.5 * fs);
  ctx.closePath();
  ctx.fill();

  ctx.fillRect(ferryX - 15 * fs, ferryY - 5.5 * fs, 29 * fs, 5.5 * fs);
  ctx.fillRect(ferryX - 5 * fs, ferryY - 9.5 * fs, 12 * fs, 4.5 * fs);
  ctx.fillRect(ferryX + 2 * fs, ferryY - 14 * fs, 1.2 * fs, 5 * fs);

  // Warm cabin portholes & masthead light
  ctx.fillStyle = palette.sunCore;
  for (let p = -12; p <= 10; p += 5.5) {
    ctx.fillRect(ferryX + p * fs, ferryY - 3.6 * fs, 3.2 * fs, 2.1 * fs);
  }
  ctx.fillRect(ferryX - 2 * fs, ferryY - 8 * fs, 6 * fs, 2 * fs);
  ctx.beginPath();
  ctx.arc(ferryX + 2.6 * fs, ferryY - 14.5 * fs, 1.2 * fs, 0, Math.PI * 2);
  ctx.fill();
}
