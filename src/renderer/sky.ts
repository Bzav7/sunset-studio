import type { ShootingStar, SunsetConfig } from '../types/sunset';
import { hexToRgba } from '../utils/color';

export function drawSkyAndAtmosphere(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  horizonY: number,
  sunX: number,
  sunY: number,
  sunR: number,
  config: SunsetConfig,
  timeSeconds: number,
  shootingStars: ShootingStar[]
): void {
  const { palette, sun, atmosphere } = config;

  // 1. Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, palette.zenith);
  skyGrad.addColorStop(0.38, palette.upperMid);
  skyGrad.addColorStop(0.75, palette.lowerMid);
  skyGrad.addColorStop(1, palette.horizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, horizonY + 2);

  // 2. Twinkling Stars in Upper Sky
  if (atmosphere.starVisibility > 0.05) {
    config.stars.forEach((star) => {
      const sx = star.x * width;
      const sy = star.y * horizonY;
      const heightFade = Math.max(0, 1 - star.y / 0.65);
      const twinkle = 0.55 + 0.45 * Math.sin(timeSeconds * star.twinkleSpeed + star.phase);
      const alpha = atmosphere.starVisibility * heightFade * twinkle * 0.85;

      if (alpha > 0.02) {
        ctx.fillStyle = `rgba(255, 252, 245, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  // 2b. Rare Shooting Stars & Meteor Showers
  if (shootingStars.length > 0) {
    shootingStars.forEach((shootingStar) => {
      const progress = (timeSeconds - shootingStar.startTime) / shootingStar.duration;
      if (progress >= 0 && progress <= 1) {
        // Smooth ease-out curve so it glides naturally and gently decelerates
        const eased = 1 - Math.pow(1 - progress, 1.5);
        const headX =
          (shootingStar.startX + (shootingStar.endX - shootingStar.startX) * eased) * width;
        const headY =
          (shootingStar.startY + (shootingStar.endY - shootingStar.startY) * eased) * horizonY;

        const tailLengthRatio = 0.28 * Math.sin(progress * Math.PI);
        const tailProgress = Math.max(0, eased - tailLengthRatio);
        const tailX =
          (shootingStar.startX + (shootingStar.endX - shootingStar.startX) * tailProgress) * width;
        const tailY =
          (shootingStar.startY + (shootingStar.endY - shootingStar.startY) * tailProgress) * horizonY;

        const fade = Math.sin(progress * Math.PI);

        ctx.save();
        const streakGrad = ctx.createLinearGradient(headX, headY, tailX, tailY);
        streakGrad.addColorStop(0, `rgba(255, 254, 245, ${0.95 * fade})`);
        streakGrad.addColorStop(0.25, hexToRgba(palette.sunCore, 0.65 * fade));
        streakGrad.addColorStop(0.65, hexToRgba(palette.sunHalo, 0.25 * fade));
        streakGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.strokeStyle = streakGrad;
        ctx.lineWidth = shootingStar.size * 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(headX, headY);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        // Luminous meteor head glow
        const headGlow = ctx.createRadialGradient(
          headX,
          headY,
          0,
          headX,
          headY,
          shootingStar.size * 5
        );
        headGlow.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fade})`);
        headGlow.addColorStop(0.4, hexToRgba(palette.sunCore, 0.5 * fade));
        headGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = headGlow;
        ctx.beginPath();
        ctx.arc(headX, headY, shootingStar.size * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });
  }

  // 3. Sun Atmospheric Glow (Large & Medium Halos)
  const outerGlowRadius = Math.max(width, height) * (0.45 + sun.glowIntensity * 0.35);
  const outerGlow = ctx.createRadialGradient(
    sunX,
    sunY,
    sunR * 0.5,
    sunX,
    sunY,
    outerGlowRadius
  );
  outerGlow.addColorStop(0, hexToRgba(palette.sunHalo, 0.48 * sun.glowIntensity));
  outerGlow.addColorStop(0.35, hexToRgba(palette.horizon, 0.24 * sun.glowIntensity));
  outerGlow.addColorStop(0.7, hexToRgba(palette.lowerMid, 0.08 * sun.glowIntensity));
  outerGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = outerGlow;
  ctx.fillRect(0, 0, width, horizonY + 2);

  // Inner Corona
  const innerGlow = ctx.createRadialGradient(sunX, sunY, sunR * 0.8, sunX, sunY, sunR * 2.6);
  innerGlow.addColorStop(0, hexToRgba(palette.sunCore, 0.65));
  innerGlow.addColorStop(0.5, hexToRgba(palette.sunHalo, 0.25));
  innerGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = innerGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 2.6, 0, Math.PI * 2);
  ctx.fill();

  // 4. Sun Disc (Clipped above horizon so setting sun disappears cleanly)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, horizonY);
  ctx.clip();

  if (sun.hasBands) {
    const bandCount = 6;
    const bands: { y: number; h: number }[] = [];
    for (let i = 0; i < bandCount; i++) {
      const progress = (i + 1) / (bandCount + 1);
      const bandY = sunY - sunR * 0.08 + progress * sunR * 1.08;
      const bandH = sunR * 0.032 * (0.7 + progress * 2.3);
      bands.push({ y: bandY, h: bandH });
    }

    ctx.beginPath();
    let currentY = sunY - sunR - 2;
    for (const band of bands) {
      if (band.y > currentY) {
        ctx.rect(sunX - sunR - 2, currentY, sunR * 2 + 4, band.y - currentY);
      }
      currentY = Math.max(currentY, band.y + band.h);
    }
    if (sunY + sunR + 2 > currentY) {
      ctx.rect(sunX - sunR - 2, currentY, sunR * 2 + 4, sunY + sunR + 2 - currentY);
    }
    ctx.clip();
  }

  const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
  sunGrad.addColorStop(0, palette.sunCore);
  sunGrad.addColorStop(0.65, palette.sunHalo);
  sunGrad.addColorStop(1, palette.horizon);

  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 5. Drifting Layered Clouds
  if (atmosphere.cloudDensity > 0.02) {
    config.clouds.forEach((cloud, idx) => {
      const baseY = horizonY * cloud.yRatio;
      const drift = timeSeconds * cloud.speed * width;
      const cloudAlpha = cloud.opacity * atmosphere.cloudDensity;

      ctx.save();
      const cloudGrad = ctx.createLinearGradient(
        0,
        baseY - cloud.thickness,
        0,
        baseY + cloud.thickness
      );
      cloudGrad.addColorStop(0, hexToRgba(palette.upperMid, cloudAlpha * 0.7));
      cloudGrad.addColorStop(0.6, hexToRgba(palette.lowerMid, cloudAlpha));
      cloudGrad.addColorStop(1, hexToRgba(palette.sunHalo, cloudAlpha * 1.15));

      ctx.fillStyle = cloudGrad;
      ctx.beginPath();
      ctx.moveTo(0, baseY + cloud.thickness);

      const step = Math.max(12, Math.floor(width / 60));
      for (let x = 0; x <= width + step; x += step) {
        const wave1 = Math.sin((x + drift) * cloud.frequency + cloud.phase) * cloud.amplitude;
        const wave2 =
          Math.cos((x + drift * 1.4) * cloud.frequency * 2.3 + idx) * (cloud.amplitude * 0.45);
        const topY = baseY - cloud.thickness * 0.5 + wave1 + wave2;
        ctx.lineTo(x, topY);
      }

      for (let x = width + step; x >= 0; x -= step) {
        const waveBottom =
          Math.sin((x + drift * 0.8) * cloud.frequency * 1.5 + cloud.phase) *
          (cloud.amplitude * 0.25);
        ctx.lineTo(x, baseY + cloud.thickness * 0.4 + waveBottom);
      }

      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  // 6. Horizon Atmospheric Haze
  if (atmosphere.haze > 0.02) {
    const hazeHeight = height * 0.18 * atmosphere.haze;
    const hazeGrad = ctx.createLinearGradient(0, horizonY - hazeHeight, 0, horizonY + 4);
    hazeGrad.addColorStop(0, 'rgba(0,0,0,0)');
    hazeGrad.addColorStop(0.7, hexToRgba(palette.horizon, 0.35 * atmosphere.haze));
    hazeGrad.addColorStop(1, hexToRgba(palette.sunHalo, 0.55 * atmosphere.haze));
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, horizonY - hazeHeight, width, hazeHeight + 4);
  }

  // 7. Distant Birds
  config.birds.forEach((bird) => {
    const bx = (((bird.x + timeSeconds * bird.speed) % 1.2) + 1.2) % 1.2 - 0.1;
    const px = bx * width;
    const py = bird.y * height + Math.sin(timeSeconds * 2 + bird.wingPhase) * 3;
    const wingFlap = Math.sin(timeSeconds * 7.5 + bird.wingPhase) * 4.5 * bird.scale;
    const span = 8 * bird.scale;

    ctx.strokeStyle = hexToRgba(palette.silhouette, 0.75);
    ctx.lineWidth = 1.4 * bird.scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px - span, py - wingFlap);
    ctx.quadraticCurveTo(px - span * 0.4, py - span * 0.45, px, py);
    ctx.quadraticCurveTo(px + span * 0.4, py - span * 0.45, px + span, py - wingFlap);
    ctx.stroke();
  });
}
