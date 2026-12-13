import type { Point, SunsetPalette } from '../types/sunset';
import { hexToRgba } from '../utils/color';

// Renders a softly illuminated, contoured snow cap onto solid land/roof surfaces up to snowLevel (0 to 1).
export function drawSnowCapOnCurve(
  ctx: CanvasRenderingContext2D,
  pts: Point[],
  maxThickness: number,
  snowLevel: number,
  palette: SunsetPalette,
  alpha = 0.88
): void {
  if (snowLevel <= 0.01 || pts.length < 2 || maxThickness <= 0) return;

  const thickness = maxThickness * snowLevel;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y - thickness * 0.55);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y - thickness * 0.55);
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    ctx.lineTo(pts[i].x, pts[i].y + thickness * 0.45);
  }
  ctx.closePath();

  const minY = Math.min(...pts.map((p) => p.y)) - thickness;
  const maxY = Math.max(...pts.map((p) => p.y)) + thickness;
  const snowGrad = ctx.createLinearGradient(0, minY, 0, Math.max(minY + 4, maxY));
  snowGrad.addColorStop(0, `rgba(255, 252, 250, ${alpha})`);
  snowGrad.addColorStop(0.55, hexToRgba(palette.sunCore, alpha * 0.82));
  snowGrad.addColorStop(1, hexToRgba(palette.lowerMid, alpha * 0.55));

  ctx.fillStyle = snowGrad;
  ctx.fill();
  ctx.restore();
}
