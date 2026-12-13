const ADJECTIVES = [
  'Amber',
  'Velvet',
  'Crimson',
  'Solstice',
  'Ephemeral',
  'Gilded',
  'Twilight',
  'Saffron',
  'Mirage',
  'Celestial',
  'Quiet',
  'Ochre',
  'Violet',
  'Hazy',
  'molten',
  'Halcyon',
  'Distant',
  'Coral',
  'Indigo',
  'Luminous',
];

const NOUNS = [
  'Horizon',
  'Dusk',
  'Reverie',
  'Tide',
  'Ember',
  'Vesper',
  'Afterglow',
  'Silence',
  'Drifting',
  'Mirage',
  'Solitude',
  'Echo',
  'Canyon',
  'Bay',
  'Zenith',
  'Lullaby',
  'Current',
  'Ridge',
  'Mist',
  'Fading',
];

export function generateSunsetName(rng: () => number): string {
  const adj = ADJECTIVES[Math.floor(rng() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(rng() * NOUNS.length)];
  return `${adj.charAt(0).toUpperCase() + adj.slice(1)} ${noun}`;
}
