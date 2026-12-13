import type {
  ConcreteMoodPreset,
  HorizonType,
  MoodPreset,
  RainIntensity,
  SnowIntensity,
} from '../types/sunset';

export const STORAGE_KEY = 'solstice_saved_sunsets_v1';

// Order must remain fixed because seeded RNG indexes into these arrays.
export const CONCRETE_MOOD_PRESETS: readonly ConcreteMoodPreset[] = [
  'celestial',
  'golden',
  'vaporwave',
  'arctic',
  'volcanic',
  'pastel',
  'cyberpunk',
  'monsoon',
  'sahara',
  'aurora',
];

export const VALID_MOOD_PRESETS: readonly MoodPreset[] = ['random', ...CONCRETE_MOOD_PRESETS];

export const HORIZON_TYPES: readonly HorizonType[] = [
  'ocean',
  'mountains',
  'desert',
  'city',
  'forest',
  'islands',
  'windmills',
  'lighthouse',
  'meadow',
  'village',
  'shrine',
  'canyon',
  'fjord',
  'savanna',
  'pier',
  'viaduct',
  'observatory',
  'volcano',
  'castle',
  'ruins',
];

export const MOOD_OPTIONS: readonly { id: ConcreteMoodPreset; label: string; dot: string }[] = [
  { id: 'golden', label: 'Golden Hour', dot: '#ff9e44' },
  { id: 'arctic', label: 'Arctic Dusk', dot: '#72efdd' },
  { id: 'monsoon', label: 'Monsoon', dot: 'linear-gradient(135deg, #4a6fa5, #f4a261)' },
  { id: 'celestial', label: 'Celestial', dot: 'linear-gradient(135deg, #16214d, #5b3b8c, #f3c683)' },
  { id: 'vaporwave', label: 'Vaporwave', dot: '#ff4da6' },
  { id: 'pastel', label: 'Pastel Dream', dot: '#f7b2bd' },
  { id: 'volcanic', label: 'Volcanic', dot: '#e63946' },
  { id: 'cyberpunk', label: 'Cyberpunk', dot: 'linear-gradient(135deg, #00f5d4, #f72585)' },
  { id: 'sahara', label: 'Sahara', dot: 'linear-gradient(135deg, #e76f51, #f4a261)' },
  { id: 'aurora', label: 'Aurora', dot: 'linear-gradient(135deg, #2ec4b6, #7b2cbf)' },
];

export const RAIN_OPTIONS: readonly { id: RainIntensity; label: string }[] = [
  { id: 'none', label: 'Off' },
  { id: 'drizzle', label: 'Drizzle' },
  { id: 'rain', label: 'Rain' },
];

export const SNOW_OPTIONS: readonly { id: SnowIntensity; label: string }[] = [
  { id: 'none', label: 'Off' },
  { id: 'flurries', label: 'Flurries' },
  { id: 'snow', label: 'Snow' },
];
