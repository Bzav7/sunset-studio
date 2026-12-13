import type React from 'react';
import {
  Bridge,
  Building2,
  Castle,
  CloudRain,
  Compass,
  Fan,
  FerrisWheel,
  Flame,
  FlameKindling,
  Flower2,
  Home,
  Landmark,
  Moon,
  Mountain,
  MountainSnow,
  Origami,
  Pyramid,
  RefreshCw,
  Snowflake,
  Sun,
  Telescope,
  TreeDeciduous,
  Trees,
  Waves,
  Wind,
} from 'lucide-react';
import { MOOD_OPTIONS, RAIN_OPTIONS, SNOW_OPTIONS } from '../constants/presets';
import type {
  ConcreteMoodPreset,
  HorizonType,
  MoodPreset,
  RainIntensity,
  SavedSunsetItem,
  SnowIntensity,
  SunsetConfig,
} from '../types/sunset';
import { RangeSlider } from './RangeSlider';
import { SavedSunsetsList } from './SavedSunsetsList';

interface StudioDrawerProps {
  config: SunsetConfig;
  preset: MoodPreset;
  savedSunsets: SavedSunsetItem[];
  onGenerate: () => void;
  onSelectMood: (mood: ConcreteMoodPreset) => void;
  onSelectHorizon: (horizon: HorizonType) => void;
  onChangeSunY: (ny: number) => void;
  onChangeSunX: (nx: number) => void;
  onChangeSunRadius: (radius: number) => void;
  onChangeCloudDensity: (density: number) => void;
  onChangeStarVisibility: (visibility: number) => void;
  onChangeRainIntensity: (intensity: RainIntensity) => void;
  onChangeSnowIntensity: (intensity: SnowIntensity) => void;
  onToggleSunBands: () => void;
  onLoadSavedSunset: (item: SavedSunsetItem) => void;
  onDeleteSavedSunset: (id: string) => void;
}

const HORIZON_OPTIONS: { id: HorizonType; label: string; icon: React.ReactNode }[] = [
  { id: 'ocean', label: 'Ocean', icon: <Waves className="w-3.5 h-3.5" /> },
  { id: 'mountains', label: 'Peaks', icon: <Mountain className="w-3.5 h-3.5" /> },
  { id: 'desert', label: 'Dunes', icon: <Sun className="w-3.5 h-3.5" /> },
  { id: 'forest', label: 'Pines', icon: <Trees className="w-3.5 h-3.5" /> },
  { id: 'city', label: 'Skyline', icon: <Building2 className="w-3.5 h-3.5" /> },
  { id: 'islands', label: 'Islands', icon: <Compass className="w-3.5 h-3.5" /> },
  { id: 'windmills', label: 'Mills', icon: <Fan className="w-3.5 h-3.5" /> },
  { id: 'lighthouse', label: 'Beacon', icon: <Flame className="w-3.5 h-3.5" /> },
  { id: 'meadow', label: 'Meadow', icon: <Flower2 className="w-3.5 h-3.5" /> },
  { id: 'village', label: 'Village', icon: <Home className="w-3.5 h-3.5" /> },
  { id: 'shrine', label: 'Shrine', icon: <Origami className="w-3.5 h-3.5" /> },
  { id: 'canyon', label: 'Canyon', icon: <Pyramid className="w-3.5 h-3.5" /> },
  { id: 'fjord', label: 'Fjord', icon: <MountainSnow className="w-3.5 h-3.5" /> },
  { id: 'savanna', label: 'Savanna', icon: <TreeDeciduous className="w-3.5 h-3.5" /> },
  { id: 'pier', label: 'Pier', icon: <FerrisWheel className="w-3.5 h-3.5" /> },
  { id: 'viaduct', label: 'Viaduct', icon: <Bridge className="w-3.5 h-3.5" /> },
  { id: 'observatory', label: 'Domes', icon: <Telescope className="w-3.5 h-3.5" /> },
  { id: 'volcano', label: 'Volcano', icon: <FlameKindling className="w-3.5 h-3.5" /> },
  { id: 'castle', label: 'Castle', icon: <Castle className="w-3.5 h-3.5" /> },
  { id: 'ruins', label: 'Ruins', icon: <Landmark className="w-3.5 h-3.5" /> },
];

export function StudioDrawer({
  config,
  preset,
  savedSunsets,
  onGenerate,
  onSelectMood,
  onSelectHorizon,
  onChangeSunY,
  onChangeSunX,
  onChangeSunRadius,
  onChangeCloudDensity,
  onChangeStarVisibility,
  onChangeRainIntensity,
  onChangeSnowIntensity,
  onToggleSunBands,
  onLoadSavedSunset,
  onDeleteSavedSunset,
}: StudioDrawerProps) {
  return (
    <aside className="absolute right-4 sm:right-6 top-24 sm:top-28 w-[calc(100vw-2rem)] sm:w-80 max-h-[calc(100vh-8.5rem)] overflow-y-auto rounded-2xl bg-slate-950/65 backdrop-blur-xl border border-white/15 shadow-2xl p-4 z-20 text-sm">
      <div className="space-y-4">
        {/* Primary Generate Button */}
        <button
          onClick={onGenerate}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 hover:brightness-110 text-slate-950 font-semibold text-xs tracking-wide shadow-lg shadow-orange-500/25 transition active:scale-95 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>New Sunset</span>
        </button>

        {/* Mood Preset Selector */}
        <div>
          <label className="block text-[11px] uppercase tracking-wider text-white/55 mb-2">
            Atmosphere Mood
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {MOOD_OPTIONS.map((m) => {
              const isSelected = preset === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => onSelectMood(m.id)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition ${
                    isSelected
                      ? 'bg-white/20 border-white/40 text-white'
                      : 'bg-white/5 border-white/10 text-white/65 hover:bg-white/10'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ background: m.dot }}
                  />
                  <span className="truncate">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Landscape Selector */}
        <div>
          <label className="block text-[11px] uppercase tracking-wider text-white/55 mb-2">
            Landscape Silhouette
          </label>
          <div className="grid grid-cols-5 gap-1.5">
            {HORIZON_OPTIONS.map((item) => {
              const active = config.horizonType === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectHorizon(item.id)}
                  className={`min-w-0 flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl border text-[10px] font-medium transition ${
                    active
                      ? 'bg-white/20 border-white/40 text-white'
                      : 'bg-white/5 border-white/10 text-white/65 hover:bg-white/10'
                  }`}
                >
                  {item.icon}
                  <span className="max-w-full truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sun Elevation Slider */}
        <RangeSlider
          label="Sun Elevation"
          icon={<Sun className="w-3.5 h-3.5 text-amber-300" />}
          valueLabel={`${Math.round((1 - config.sun.y) * 100)}%`}
          min={0.18}
          max={0.82}
          step={0.01}
          value={config.sun.y}
          onChange={onChangeSunY}
        />

        {/* Sun Horizontal Position Slider */}
        <RangeSlider
          label="Sun Horizontal Position"
          valueLabel={`${Math.round(config.sun.x * 100)}%`}
          min={0.08}
          max={0.92}
          step={0.01}
          value={config.sun.x}
          onChange={onChangeSunX}
        />

        {/* Sun Scale Slider */}
        <RangeSlider
          label="Solar Disc Size"
          valueLabel={`${Math.round(config.sun.radius * 1000)}`}
          min={0.035}
          max={0.14}
          step={0.002}
          value={config.sun.radius}
          onChange={onChangeSunRadius}
        />

        {/* Cloud Coverage */}
        <RangeSlider
          label="Cloud Drift Density"
          icon={<Wind className="w-3.5 h-3.5 text-sky-300" />}
          valueLabel={`${Math.round(config.atmosphere.cloudDensity * 100)}%`}
          min={0}
          max={1}
          step={0.02}
          value={config.atmosphere.cloudDensity}
          onChange={onChangeCloudDensity}
        />

        {/* Starlight Intensity */}
        <RangeSlider
          label="Twilight Stars"
          icon={<Moon className="w-3.5 h-3.5 text-indigo-300" />}
          valueLabel={`${Math.round(config.atmosphere.starVisibility * 100)}%`}
          min={0}
          max={1}
          step={0.02}
          value={config.atmosphere.starVisibility}
          onChange={onChangeStarVisibility}
        />

        {/* Precipitation Selector */}
        <div>
          <label className="text-xs text-white/75 flex items-center gap-1.5 mb-1.5">
            <CloudRain className="w-3.5 h-3.5 text-sky-300" /> Precipitation
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {RAIN_OPTIONS.map((opt) => {
              const active = config.atmosphere.rainIntensity === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onChangeRainIntensity(opt.id)}
                  className={`py-1.5 px-2 rounded-xl border text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-sky-400/25 border-sky-300/50 text-white'
                      : 'bg-white/5 border-white/10 text-white/65 hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Snowfall Selector */}
        <div>
          <label className="text-xs text-white/75 flex items-center gap-1.5 mb-1.5">
            <Snowflake className="w-3.5 h-3.5 text-cyan-200" /> Snowfall
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {SNOW_OPTIONS.map((opt) => {
              const active = config.atmosphere.snowIntensity === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onChangeSnowIntensity(opt.id)}
                  className={`py-1.5 px-2 rounded-xl border text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-cyan-300/25 border-cyan-200/50 text-white'
                      : 'bg-white/5 border-white/10 text-white/65 hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Retro Sun Bands Toggle */}
        <div className="pt-1 flex items-center justify-between">
          <span className="text-xs text-white/75">Atmospheric Sun Bands</span>
          <button
            onClick={onToggleSunBands}
            className={`w-10 h-5 rounded-full transition p-0.5 cursor-pointer ${
              config.sun.hasBands ? 'bg-amber-400' : 'bg-white/15'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-slate-950 transition-transform ${
                config.sun.hasBands ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Saved Sunsets Collection */}
        <SavedSunsetsList
          items={savedSunsets}
          onLoad={onLoadSavedSunset}
          onDelete={onDeleteSavedSunset}
        />
      </div>
    </aside>
  );
}
