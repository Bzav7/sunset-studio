import { CONCRETE_MOOD_PRESETS } from '../constants/presets';
import type { ConcreteMoodPreset, MoodPreset, SunsetPalette } from '../types/sunset';
import { hslToHex } from '../utils/color';

export function generateMoodPalette(
  rng: () => number,
  preset: MoodPreset
): {
  palette: SunsetPalette;
  effectivePreset: ConcreteMoodPreset;
} {
  const effectivePreset: ConcreteMoodPreset =
    preset === 'random' ? CONCRETE_MOOD_PRESETS[Math.floor(rng() * 10)] : preset;

  let zenith = '#141b41';
  let upperMid = '#4a2c6b';
  let lowerMid = '#c84b63';
  let horizon = '#ff9e44';
  let sunCore = '#fff8dc';
  let sunHalo = '#ffb74d';
  let silhouette = '#0d0914';
  let silhouetteHighlight = '#3b1d36';
  let waterTint = '#1d1430';

  if (effectivePreset === 'celestial') {
    const cobaltHue = 230 + rng() * 18;
    const plumHue = 272 + rng() * 20;
    zenith = hslToHex(cobaltHue, 74, 7);
    upperMid = hslToHex(cobaltHue + 18, 66, 18);
    lowerMid = hslToHex(plumHue, 58, 34);
    horizon = hslToHex(36 + rng() * 14, 72, 68);
    sunCore = hslToHex(46, 100, 96);
    sunHalo = hslToHex(40, 88, 74);
    silhouette = hslToHex(cobaltHue, 65, 5);
    silhouetteHighlight = hslToHex(plumHue, 52, 22);
    waterTint = hslToHex(cobaltHue + 8, 62, 11);
  } else if (effectivePreset === 'golden') {
    const baseHue = 22 + rng() * 22;
    const skyHue = 215 + rng() * 35;
    zenith = hslToHex(skyHue, 55 + rng() * 25, 12 + rng() * 10);
    upperMid = hslToHex(skyHue + 25, 45 + rng() * 25, 28 + rng() * 12);
    lowerMid = hslToHex(baseHue - 10, 75 + rng() * 20, 50 + rng() * 12);
    horizon = hslToHex(baseHue + 12, 90 + rng() * 10, 62 + rng() * 12);
    sunCore = hslToHex(48, 100, 92);
    sunHalo = hslToHex(baseHue + 8, 95, 65);
    silhouette = hslToHex(skyHue - 10, 45, 7);
    silhouetteHighlight = hslToHex(baseHue, 70, 22);
    waterTint = hslToHex(skyHue, 50, 14);
  } else if (effectivePreset === 'vaporwave') {
    const pinkHue = 315 + rng() * 25;
    const cyanHue = 185 + rng() * 30;
    zenith = hslToHex(255 + rng() * 25, 70, 14);
    upperMid = hslToHex(285 + rng() * 20, 68, 32);
    lowerMid = hslToHex(pinkHue, 85, 54);
    horizon = hslToHex(cyanHue, 80, 64);
    sunCore = hslToHex(52, 100, 86);
    sunHalo = hslToHex(pinkHue, 95, 62);
    silhouette = hslToHex(265, 65, 8);
    silhouetteHighlight = hslToHex(pinkHue, 85, 35);
    waterTint = hslToHex(265, 60, 14);
  } else if (effectivePreset === 'arctic') {
    const iceHue = 195 + rng() * 25;
    zenith = hslToHex(225, 58, 13);
    upperMid = hslToHex(iceHue, 55, 34);
    lowerMid = hslToHex(340 + rng() * 25, 55, 65);
    horizon = hslToHex(32 + rng() * 18, 82, 76);
    sunCore = hslToHex(45, 90, 95);
    sunHalo = hslToHex(36, 85, 75);
    silhouette = hslToHex(215, 45, 11);
    silhouetteHighlight = hslToHex(iceHue, 50, 38);
    waterTint = hslToHex(215, 50, 18);
  } else if (effectivePreset === 'volcanic') {
    const crimsonHue = 355 + rng() * 18;
    zenith = hslToHex(260 + rng() * 20, 40, 9);
    upperMid = hslToHex(340, 62, 22);
    lowerMid = hslToHex(crimsonHue, 88, 42);
    horizon = hslToHex(24 + rng() * 14, 96, 54);
    sunCore = hslToHex(42, 100, 88);
    sunHalo = hslToHex(16, 100, 56);
    silhouette = hslToHex(0, 35, 5);
    silhouetteHighlight = hslToHex(14, 90, 26);
    waterTint = hslToHex(350, 55, 10);
  } else if (effectivePreset === 'pastel') {
    const peachHue = 18 + rng() * 24;
    const lavenderHue = 265 + rng() * 35;
    zenith = hslToHex(215, 45, 28);
    upperMid = hslToHex(lavenderHue, 48, 56);
    lowerMid = hslToHex(345, 65, 72);
    horizon = hslToHex(peachHue, 82, 78);
    sunCore = hslToHex(48, 100, 96);
    sunHalo = hslToHex(peachHue, 90, 78);
    silhouette = hslToHex(245, 32, 15);
    silhouetteHighlight = hslToHex(peachHue, 65, 45);
    waterTint = hslToHex(240, 35, 22);
  } else if (effectivePreset === 'cyberpunk') {
    const acidHue = 165 + rng() * 25;
    const magentaHue = 310 + rng() * 20;
    zenith = hslToHex(245, 75, 8);
    upperMid = hslToHex(275, 78, 22);
    lowerMid = hslToHex(magentaHue, 92, 46);
    horizon = hslToHex(acidHue, 95, 56);
    sunCore = hslToHex(60, 100, 90);
    sunHalo = hslToHex(magentaHue, 100, 58);
    silhouette = hslToHex(250, 70, 5);
    silhouetteHighlight = hslToHex(acidHue, 85, 32);
    waterTint = hslToHex(255, 65, 11);
  } else if (effectivePreset === 'monsoon') {
    const slateHue = 205 + rng() * 20;
    const amberHue = 34 + rng() * 14;
    zenith = hslToHex(slateHue, 32, 14);
    upperMid = hslToHex(slateHue + 10, 28, 28);
    lowerMid = hslToHex(slateHue - 15, 35, 44);
    horizon = hslToHex(amberHue, 85, 62);
    sunCore = hslToHex(46, 100, 92);
    sunHalo = hslToHex(amberHue, 90, 64);
    silhouette = hslToHex(slateHue, 35, 8);
    silhouetteHighlight = hslToHex(amberHue, 55, 28);
    waterTint = hslToHex(slateHue, 34, 15);
  } else if (effectivePreset === 'sahara') {
    const terracottaHue = 14 + rng() * 16;
    zenith = hslToHex(28 + rng() * 14, 52, 18);
    upperMid = hslToHex(24 + rng() * 12, 68, 36);
    lowerMid = hslToHex(terracottaHue, 82, 52);
    horizon = hslToHex(38 + rng() * 12, 95, 70);
    sunCore = hslToHex(50, 100, 94);
    sunHalo = hslToHex(34, 96, 68);
    silhouette = hslToHex(16, 55, 9);
    silhouetteHighlight = hslToHex(22, 78, 30);
    waterTint = hslToHex(22, 50, 16);
  } else if (effectivePreset === 'aurora') {
    const emeraldHue = 145 + rng() * 25;
    const violetHue = 275 + rng() * 25;
    zenith = hslToHex(225, 68, 10);
    upperMid = hslToHex(violetHue, 62, 26);
    lowerMid = hslToHex(emeraldHue, 74, 42);
    horizon = hslToHex(25 + rng() * 18, 86, 64);
    sunCore = hslToHex(48, 100, 93);
    sunHalo = hslToHex(emeraldHue, 85, 58);
    silhouette = hslToHex(220, 52, 7);
    silhouetteHighlight = hslToHex(emeraldHue, 65, 28);
    waterTint = hslToHex(215, 55, 13);
  }

  return {
    effectivePreset,
    palette: {
      zenith,
      upperMid,
      lowerMid,
      horizon,
      sunCore,
      sunHalo,
      silhouette,
      silhouetteHighlight,
      waterTint,
    },
  };
}
