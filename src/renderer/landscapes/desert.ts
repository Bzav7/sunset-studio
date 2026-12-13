import type { Point, SunsetPalette } from '../../types/sunset';
import { hexToRgba } from '../../utils/color';
import { getSceneScale } from './layout';

interface DunePeak {
  u: number; // normalized X center (0..1)
  height: number; // rise above baseY in px
  leftSpan: number; // normalized windward/left spread
  rightSpan: number; // normalized leeward/right spread
  sCurveDir: number; // direction of S-spine sweep (-1 or 1)
}

interface DuneLayer {
  baseY: number;
  peaks: DunePeak[];
  shadowTop: string;
  shadowBot: string;
  litAlpha: number;
  rimAlpha: number;
  snowDepth: number;
  hasSpindrift: boolean;
}

export function drawDesertHorizon(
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
  const sandH = height - horizonY;

  // 1. Opaque Warm Desert Backdrop across horizonY..height (100% palette-driven)
  const baseGrad = ctx.createLinearGradient(0, horizonY - 2, 0, height);
  baseGrad.addColorStop(0, palette.horizon);
  baseGrad.addColorStop(0.28, palette.lowerMid);
  baseGrad.addColorStop(0.68, palette.silhouetteHighlight);
  baseGrad.addColorStop(1, palette.silhouette);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, horizonY - 2, width, sandH + 4);

  // Subtle deterministic variation per seed so every desert composition feels alive and distinct
  const shift0 = (rng() - 0.5) * 0.1;
  const shift1 = (rng() - 0.5) * 0.08;
  const shift2 = (rng() - 0.5) * 0.1;
  const shift3 = (rng() - 0.5) * 0.08;

  // Evaluate a smooth, full-width asymmetric dune ridge height at any X (no flat horizontal tails)
  const evalDuneY = (layer: DuneLayer, x: number): number => {
    const u = x / Math.max(1, width);
    let rise = 0;
    for (const p of layer.peaks) {
      const du = u - p.u;
      const span = du < 0 ? p.leftSpan : p.rightSpan;
      const norm = Math.abs(du) / Math.max(0.05, span);
      // Smooth sculpted Saharan dune bell (crisper summit apex, sweeping graceful aprons)
      const val = p.height * Math.exp(-Math.pow(norm, 1.55) * 1.45);
      if (val > rise) rise = val;
    }
    return layer.baseY - rise;
  };

  // Four depth-separated S-curve sand dune ranges (zero hardcoded colors)
  const duneLayers: DuneLayer[] = [
    // Layer 0: Distant sunlit horizon erg
    {
      baseY: horizonY + sandH * 0.12,
      peaks: [
        { u: 0.22 + shift0, height: sandH * 0.26, leftSpan: 0.34, rightSpan: 0.26, sCurveDir: 1 },
        { u: 0.78 - shift0 * 0.7, height: sandH * 0.22, leftSpan: 0.28, rightSpan: 0.34, sCurveDir: -1 },
      ],
      shadowTop: hexToRgba(palette.lowerMid, 0.88),
      shadowBot: palette.silhouetteHighlight,
      litAlpha: 0.58,
      rimAlpha: 0.52,
      snowDepth: 5.5,
      hasSpindrift: true,
    },
    // Layer 1: Mid-far sweeping crest (the Camel Caravan walks directly along this exact ridgeline!)
    {
      baseY: horizonY + sandH * 0.36,
      peaks: [
        { u: 0.56 + shift1, height: sandH * 0.32, leftSpan: 0.42, rightSpan: 0.32, sCurveDir: -1 },
        { u: 0.06 + shift1 * 0.5, height: sandH * 0.18, leftSpan: 0.26, rightSpan: 0.28, sCurveDir: 1 },
      ],
      shadowTop: palette.silhouetteHighlight,
      shadowBot: palette.silhouette,
      litAlpha: 0.46,
      rimAlpha: 0.44,
      snowDepth: 7,
      hasSpindrift: true,
    },
    // Layer 2: Dramatic mid-foreground sculpted S-curve hero dune
    {
      baseY: horizonY + sandH * 0.66,
      peaks: [
        { u: 0.3 + shift2, height: sandH * 0.38, leftSpan: 0.34, rightSpan: 0.36, sCurveDir: 1 },
        { u: 0.92 + shift2 * 0.4, height: sandH * 0.24, leftSpan: 0.28, rightSpan: 0.28, sCurveDir: -1 },
      ],
      shadowTop: hexToRgba(palette.silhouetteHighlight, 0.92),
      shadowBot: palette.silhouette,
      litAlpha: 0.38,
      rimAlpha: 0.34,
      snowDepth: 9,
      hasSpindrift: true,
    },
    // Layer 3: Velvety dark foreground dune anchoring bottom frame
    {
      baseY: horizonY + sandH * 0.96,
      peaks: [
        { u: 0.78 + shift3, height: sandH * 0.42, leftSpan: 0.36, rightSpan: 0.34, sCurveDir: -1 },
        { u: 0.12 - shift3 * 0.5, height: sandH * 0.22, leftSpan: 0.28, rightSpan: 0.3, sCurveDir: 1 },
      ],
      shadowTop: palette.silhouette,
      shadowBot: palette.silhouette,
      litAlpha: 0.24,
      rimAlpha: 0.22,
      snowDepth: 10.5,
      hasSpindrift: false,
    },
  ];

  // Helper to render one full S-curve dune layer with windward light, dark slip-face, spindrift & snow
  const renderDuneLayer = (layer: DuneLayer, idx: number) => {
    const segs = 72;
    const pts: Point[] = [];
    for (let i = 0; i <= segs; i++) {
      const x = -16 + (i / segs) * (width + 32);
      pts.push({ x, y: evalDuneY(layer, x) });
    }

    const traceDune = () => {
      ctx.beginPath();
      ctx.moveTo(-16, height + 4);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(width + 16, height + 4);
      ctx.closePath();
    };

    const minY = Math.min(...pts.map((p) => p.y));

    // Base dune shadow body gradient
    const bodyGrad = ctx.createLinearGradient(0, minY, 0, height);
    bodyGrad.addColorStop(0, layer.shadowTop);
    bodyGrad.addColorStop(0.55, layer.shadowBot);
    bodyGrad.addColorStop(1, palette.silhouette);
    ctx.fillStyle = bodyGrad;
    traceDune();
    ctx.fill();

    // Sculpted S-Curve Windward Glow vs. Shadowed Slip-Face Split (clipped inside the dune)
    ctx.save();
    traceDune();
    ctx.clip();

    layer.peaks.forEach((pk) => {
      const peakX = pk.u * width;
      const peakY = evalDuneY(layer, peakX);
      const dropH = Math.max(sandH * 0.48, height - peakY);
      const sunIsLeft = sunX < peakX;
      const litSide = sunIsLeft ? -1 : 1;

      // Sinuous S-curved ridge spine descending gracefully from the dune crest
      const bendAmp = width * 0.095 * pk.sCurveDir;
      const cp1X = peakX + bendAmp * 0.9;
      const cp1Y = peakY + dropH * 0.34;
      const cp2X = peakX - bendAmp * 0.75;
      const cp2Y = peakY + dropH * 0.72;
      const botX = peakX + bendAmp * 0.25;
      const botY = peakY + dropH + 16;

      // Warm sun-lit windward slope (from the S-spine toward the sun-facing edge)
      const litEdgeX = litSide < 0 ? -24 : width + 24;
      const litGrad = ctx.createLinearGradient(
        peakX + litSide * width * 0.14,
        peakY,
        peakX - litSide * width * 0.05,
        botY
      );
      litGrad.addColorStop(0, hexToRgba(palette.horizon, layer.litAlpha));
      litGrad.addColorStop(0.32, hexToRgba(palette.lowerMid, layer.litAlpha * 0.85));
      litGrad.addColorStop(0.75, hexToRgba(palette.silhouetteHighlight, layer.litAlpha * 0.4));
      litGrad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = litGrad;
      ctx.beginPath();
      ctx.moveTo(peakX, peakY - 4);
      ctx.bezierCurveTo(cp1X, cp1Y, cp2X, cp2Y, botX, botY);
      ctx.lineTo(litEdgeX, botY);
      ctx.lineTo(litEdgeX, peakY - 20);
      ctx.closePath();
      ctx.fill();

      // Deep velvety slip-face shadow directly on the opposite side of the S-spine
      const shadEdgeX = -litSide < 0 ? -24 : width + 24;
      const shadGrad = ctx.createLinearGradient(
        peakX,
        peakY,
        peakX - litSide * width * 0.22,
        botY
      );
      shadGrad.addColorStop(0, hexToRgba(palette.silhouette, 0.38 + idx * 0.1));
      shadGrad.addColorStop(0.6, hexToRgba(palette.silhouette, 0.18 + idx * 0.08));
      shadGrad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = shadGrad;
      ctx.beginPath();
      ctx.moveTo(peakX, peakY - 4);
      ctx.bezierCurveTo(cp1X, cp1Y, cp2X, cp2Y, botX, botY);
      ctx.lineTo(shadEdgeX, botY);
      ctx.lineTo(shadEdgeX, peakY - 20);
      ctx.closePath();
      ctx.fill();

      // Subtle razor-sharp S-spine highlight catching the grazing sunset light
      ctx.strokeStyle = hexToRgba(palette.sunCore, layer.rimAlpha * 0.42);
      ctx.lineWidth = 1.2 * scale;
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.bezierCurveTo(cp1X, cp1Y, cp2X, cp2Y, botX, botY);
      ctx.stroke();
    });

    // Rare desert snow dusting settles cleanly along windward upper crests (silhouette-clipped)
    if (snowAccumulation > 0.01) {
      const snowH = layer.snowDepth * scale * snowAccumulation;
      const snowGrad = ctx.createLinearGradient(0, minY, 0, layer.baseY + 12 * scale);
      snowGrad.addColorStop(
        0,
        `rgba(255, 252, 248, ${0.86 * Math.min(1, snowAccumulation * 1.25)})`
      );
      snowGrad.addColorStop(0.55, hexToRgba(palette.sunCore, 0.55 * snowAccumulation));
      snowGrad.addColorStop(1, 'rgba(255, 252, 248, 0.08)');
      ctx.fillStyle = snowGrad;

      ctx.beginPath();
      pts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y - 2);
        else ctx.lineTo(p.x, p.y - 2);
      });
      for (let i = pts.length - 1; i >= 0; i--) {
        const elev = Math.max(0.25, (layer.baseY - pts[i].y) / Math.max(1, layer.baseY - minY));
        ctx.lineTo(pts[i].x, pts[i].y + snowH * (0.45 + elev * 0.9));
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();

    // Sun-facing luminous crest rim line
    ctx.strokeStyle = hexToRgba(palette.sunCore, layer.rimAlpha);
    ctx.lineWidth = 1.5 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    let drawing = false;
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const slope = p1.y - p0.y;
      const facesSun = (p0.x > sunX && slope < 0) || (p0.x < sunX && slope > 0);
      if (facesSun) {
        if (!drawing) {
          ctx.moveTo(p0.x, p0.y);
          drawing = true;
        }
        ctx.lineTo(p1.x, p1.y);
      } else {
        drawing = false;
      }
    }
    ctx.stroke();

    // Soft Backlit Blowing Sand Spindrift Veils drifting off the main crest
    if (layer.hasSpindrift) {
      const pk = layer.peaks[0];
      const crestX = pk.u * width;
      const crestY = evalDuneY(layer, crestX);
      const windDir = pk.sCurveDir;

      for (let w = 0; w < 3; w++) {
        const veilLen = (70 + w * 32 + idx * 14) * scale;
        const yOff = (w * 3.5 - 2) * scale;
        const wave = Math.sin(time * (1.4 + w * 0.35) + idx * 1.9 + w * 2.1) * (5 + w * 2.5) * scale;

        const vGrad = ctx.createLinearGradient(
          crestX,
          crestY,
          crestX + veilLen * windDir,
          crestY - 8 * scale
        );
        vGrad.addColorStop(0, hexToRgba(palette.sunHalo, (0.24 - w * 0.05)));
        vGrad.addColorStop(0.45, hexToRgba(palette.horizon, (0.14 - w * 0.03)));
        vGrad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.strokeStyle = vGrad;
        ctx.lineWidth = (3.4 + w * 2.2) * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(crestX - 8 * scale * windDir, crestY + yOff + 2 * scale);
        ctx.quadraticCurveTo(
          crestX + veilLen * 0.48 * windDir,
          crestY - 5 * scale + yOff + wave * 0.45,
          crestX + veilLen * windDir,
          crestY - 3 * scale + yOff + wave
        );
        ctx.stroke();
      }
    }
  };

  // Render Distant Dune 0
  renderDuneLayer(duneLayers[0], 0);

  // Soft warm atmospheric desert haze separating distant erg from the caravan ridge
  const hazeY = horizonY + sandH * 0.16;
  const hazeGrad = ctx.createLinearGradient(0, hazeY - 18 * scale, 0, hazeY + 34 * scale);
  hazeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  hazeGrad.addColorStop(0.5, hexToRgba(palette.horizon, 0.24));
  hazeGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hazeGrad;
  ctx.fillRect(0, hazeY - 18 * scale, width, 52 * scale);

  // Render Mid-Far Caravan Dune 1
  const caravanDune = duneLayers[1];
  renderDuneLayer(caravanDune, 1);

  // 2. Camel Caravan Walking Directly Along Dune 1's Exact Crest (silhouetted cleanly behind foreground dunes!)
  const caravanProgress = ((time * 0.01 + 0.22) % 1.28) - 0.14;
  const leadX = caravanProgress * width;
  const camelSpacing = 24 * scale;
  const caravanScale = 0.92 * scale;

  // Helper to get exact slope angle of Dune 1's ridge at X so travelers pitch uphill/downhill naturally
  const getRidgeSlope = (x: number) => {
    const dy = evalDuneY(caravanDune, x + 3) - evalDuneY(caravanDune, x - 3);
    return Math.atan2(dy, 6) * 0.72;
  };

  // Cloaked desert guide walking ahead of the lead camel
  const guideX = leadX + 16 * scale;
  const guideY = evalDuneY(caravanDune, guideX) + 1.2 * scale;
  const guideStride = Math.sin(time * 3.4) * 1.8 * caravanScale;

  ctx.save();
  ctx.translate(guideX, guideY);
  ctx.rotate(getRidgeSlope(guideX));
  ctx.fillStyle = palette.silhouette;
  ctx.strokeStyle = palette.silhouette;
  ctx.lineCap = 'round';
  // Cloaked body & head
  ctx.beginPath();
  ctx.moveTo(-2.5 * caravanScale, -1 * caravanScale);
  ctx.lineTo(-1.4 * caravanScale, -8.5 * caravanScale);
  ctx.lineTo(1.6 * caravanScale, -8.5 * caravanScale);
  ctx.lineTo(2.4 * caravanScale, -1 * caravanScale);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0.2 * caravanScale, -10.2 * caravanScale, 1.7 * caravanScale, 0, Math.PI * 2);
  ctx.fill();
  // Walking staff & stepping legs
  ctx.lineWidth = 1.0 * caravanScale;
  ctx.beginPath();
  ctx.moveTo(2.4 * caravanScale, -7.5 * caravanScale);
  ctx.lineTo(3.4 * caravanScale, 0);
  ctx.moveTo(-0.8 * caravanScale, -2 * caravanScale);
  ctx.lineTo(-1.2 * caravanScale - guideStride * 0.6, 0.5);
  ctx.moveTo(0.8 * caravanScale, -2 * caravanScale);
  ctx.lineTo(1.2 * caravanScale + guideStride * 0.6, 0.5);
  ctx.stroke();
  ctx.restore();

  // Four camels following the exact dune crest curve
  const camelCount = 4;
  for (let c = 0; c < camelCount; c++) {
    const cx = leadX - c * camelSpacing;
    const cy = evalDuneY(caravanDune, cx) + 1.4 * scale;
    const pitch = getRidgeSlope(cx);
    const stride = Math.sin(time * 3.0 + c * 1.4) * 2.1 * caravanScale;

    // Fine lead rope connecting previous figure/camel to this camel's head
    const prevX = c === 0 ? guideX - 1.5 * caravanScale : leadX - (c - 1) * camelSpacing - 5.5 * caravanScale;
    const prevY = evalDuneY(caravanDune, prevX) - (c === 0 ? 5.5 : 7.5) * caravanScale;
    const headAnchorX = cx + 10 * caravanScale;
    const headAnchorY = cy - 13.5 * caravanScale;
    ctx.strokeStyle = hexToRgba(palette.silhouette, 0.65);
    ctx.lineWidth = 0.7 * caravanScale;
    ctx.beginPath();
    ctx.moveTo(prevX, prevY);
    ctx.quadraticCurveTo((prevX + headAnchorX) * 0.5, (prevY + headAnchorY) * 0.5 + 2.5 * caravanScale, headAnchorX, headAnchorY);
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(pitch);
    ctx.fillStyle = palette.silhouette;
    ctx.strokeStyle = palette.silhouette;
    ctx.lineCap = 'round';

    // Camel torso & rounded hump
    ctx.beginPath();
    ctx.ellipse(0, -8.2 * caravanScale, 6.4 * caravanScale, 3.3 * caravanScale, 0, 0, Math.PI * 2);
    ctx.arc(-0.4 * caravanScale, -10.8 * caravanScale, 3.1 * caravanScale, Math.PI, 0);
    ctx.fill();

    // Small saddle pack on alternate camels
    if (c === 1 || c === 2) {
      ctx.fillRect(-3.6 * caravanScale, -13.6 * caravanScale, 5.2 * caravanScale, 2.8 * caravanScale);
    }

    // Graceful S-curved camel neck & lifted head
    ctx.lineWidth = 2.0 * caravanScale;
    ctx.beginPath();
    ctx.moveTo(4.8 * caravanScale, -8.4 * caravanScale);
    ctx.quadraticCurveTo(8.8 * caravanScale, -7.6 * caravanScale, 9.8 * caravanScale, -14.2 * caravanScale);
    ctx.lineTo(12.4 * caravanScale, -14.0 * caravanScale);
    ctx.stroke();

    // Articulated striding legs
    ctx.lineWidth = 1.3 * caravanScale;
    ctx.beginPath();
    ctx.moveTo(-3.8 * caravanScale, -6.2 * caravanScale);
    ctx.lineTo(-4.6 * caravanScale - stride, 0.5);
    ctx.moveTo(-2.1 * caravanScale, -6.2 * caravanScale);
    ctx.lineTo(-1.3 * caravanScale + stride, 0.5);
    ctx.moveTo(3.0 * caravanScale, -6.2 * caravanScale);
    ctx.lineTo(2.2 * caravanScale - stride, 0.5);
    ctx.moveTo(4.5 * caravanScale, -6.2 * caravanScale);
    ctx.lineTo(5.3 * caravanScale + stride, 0.5);
    ctx.stroke();

    // Tiny tail
    ctx.lineWidth = 0.85 * caravanScale;
    ctx.beginPath();
    ctx.moveTo(-6.2 * caravanScale, -8 * caravanScale);
    ctx.lineTo(-7.6 * caravanScale, -5 * caravanScale);
    ctx.stroke();

    ctx.restore();
  }

  // Render Mid-Foreground Hero Dune 2 & Close Foreground Velvet Dune 3 cleanly in front of the caravan
  renderDuneLayer(duneLayers[2], 2);
  renderDuneLayer(duneLayers[3], 3);
}
