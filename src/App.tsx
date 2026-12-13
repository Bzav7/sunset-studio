import { useCallback, useEffect, useState } from 'react';
import { HiddenHudControls } from './components/HiddenHudControls';
import { StudioDrawer } from './components/StudioDrawer';
import { Toast } from './components/Toast';
import { TopHeader } from './components/TopHeader';
import { CONCRETE_MOOD_PRESETS } from './constants/presets';
import { useDynamicFavicon } from './hooks/useDynamicFavicon';
import { useIdleHide } from './hooks/useIdleHide';
import { useSavedSunsets } from './hooks/useSavedSunsets';
import { useSunsetCanvas } from './hooks/useSunsetCanvas';
import { useToast } from './hooks/useToast';
import { generateSunsetConfig, getInitialSnowAccumulation } from './sunset/generator';
import { generateMoodPalette } from './sunset/palettes';
import { encodeSunsetShareToken, loadInitialSunsetState } from './sunset/share';
import type {
  ConcreteMoodPreset,
  HorizonType,
  MoodPreset,
  RainIntensity,
  SavedSunsetItem,
  SnowIntensity,
  SunsetConfig,
} from './types/sunset';
import { copyTextToClipboard } from './utils/clipboard';
import { createRng } from './utils/prng';

export default function App() {
  const [initialState] = useState(loadInitialSunsetState);
  const [preset, setPreset] = useState<MoodPreset>(initialState.preset);
  const [config, setConfig] = useState<SunsetConfig>(initialState.config);
  const [hudHidden, setHudHidden] = useState<boolean>(true);

  const { toastMessage, showToast } = useToast();
  const { savedSunsets, saveSunset, deleteSavedSunset } = useSavedSunsets();
  const eyeIdleHidden = useIdleHide(hudHidden);

  useDynamicFavicon(config.palette);

  // Strip any query params (?seed= or ?s=) on mount so the browser URL stays completely clean
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (window.location.search) {
        const cleanUrl = `${window.location.origin}${window.location.pathname}`;
        window.history.replaceState({}, '', cleanUrl);
      }
    } catch {
      // Ignore history API restrictions in sandboxed iframes
    }
  }, []);

  const handleDragSun = useCallback((nx: number, ny: number) => {
    setConfig((prev) => {
      const sunDepth = Math.max(
        0,
        Math.min(1, (ny - (prev.atmosphere.horizonRatio - 0.22)) / 0.28)
      );
      return {
        ...prev,
        sun: { ...prev.sun, x: nx, y: ny },
        atmosphere: {
          ...prev.atmosphere,
          starVisibility: Math.min(1, Math.max(0.06, sunDepth * 0.9)),
        },
      };
    });
  }, []);

  const {
    canvasRef,
    containerRef,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    setSnowAccumulation,
    exportWallpaper,
  } = useSunsetCanvas({
    config,
    initialSnowAccumulation: getInitialSnowAccumulation(
      initialState.config.atmosphere.snowIntensity
    ),
    onDragSun: handleDragSun,
  });

  // Generate a fresh random sunset (picks any random mood and highlights it)
  const handleGenerate = useCallback(
    (nextPreset?: MoodPreset, forcedHorizon?: HorizonType) => {
      const targetPreset =
        nextPreset && nextPreset !== 'random'
          ? nextPreset
          : CONCRETE_MOOD_PRESETS[Math.floor(Math.random() * CONCRETE_MOOD_PRESETS.length)];
      const generated = generateSunsetConfig(undefined, targetPreset, forcedHorizon);
      setSnowAccumulation(getInitialSnowAccumulation(generated.atmosphere.snowIntensity));
      setPreset(targetPreset);
      setConfig(generated);
    },
    [setSnowAccumulation]
  );

  // Keyboard shortcut: Spacebar to generate new sunset
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'BUTTON'
      ) {
        e.preventDefault();
        handleGenerate();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleGenerate]);

  const handleSaveSunset = useCallback(() => {
    saveSunset(config, preset);
    showToast(`Saved "${config.name}"`);
  }, [config, preset, saveSunset, showToast]);

  const handleLoadSavedSunset = useCallback(
    (item: SavedSunsetItem) => {
      setPreset(item.preset);
      const cloned: SunsetConfig = JSON.parse(JSON.stringify(item.config));
      setSnowAccumulation(getInitialSnowAccumulation(cloned.atmosphere.snowIntensity));
      setConfig(cloned);
      showToast(`Loaded "${item.name}"`);
    },
    [setSnowAccumulation, showToast]
  );

  // Copy full-state share URL without mutating the visible browser URL bar
  const handleShareSunset = useCallback(() => {
    const token = encodeSunsetShareToken(config, preset);
    const shareUrl = `${window.location.origin}${window.location.pathname}?s=${token}`;

    copyTextToClipboard(
      shareUrl,
      () => showToast(`Copied share link for "${config.name}"`),
      () => showToast('Could not copy link')
    );
  }, [config, preset, showToast]);

  const handleDownload = useCallback(() => {
    if (exportWallpaper()) {
      showToast('Exported 2K Wallpaper (2560×1440)');
    }
  }, [exportWallpaper, showToast]);

  const handleSelectMood = useCallback((mood: ConcreteMoodPreset) => {
    setPreset(mood);
    setConfig((prev) => {
      const rng = createRng(Math.floor(Math.random() * 1_000_000_000));
      const { palette } = generateMoodPalette(rng, mood);
      return {
        ...prev,
        palette,
      };
    });
  }, []);

  const handleSelectHorizon = useCallback(
    (horizon: HorizonType) => {
      if (config.horizonType !== horizon) {
        setSnowAccumulation(0);
      }
      setConfig((prev) => ({ ...prev, horizonType: horizon }));
    },
    [config.horizonType, setSnowAccumulation]
  );

  const handleChangeSunY = useCallback((ny: number) => {
    setConfig((prev) => ({ ...prev, sun: { ...prev.sun, y: ny } }));
  }, []);

  const handleChangeSunX = useCallback((nx: number) => {
    setConfig((prev) => ({ ...prev, sun: { ...prev.sun, x: nx } }));
  }, []);

  const handleChangeSunRadius = useCallback((radius: number) => {
    setConfig((prev) => ({ ...prev, sun: { ...prev.sun, radius } }));
  }, []);

  const handleChangeCloudDensity = useCallback((cloudDensity: number) => {
    setConfig((prev) => ({
      ...prev,
      atmosphere: { ...prev.atmosphere, cloudDensity },
    }));
  }, []);

  const handleChangeStarVisibility = useCallback((starVisibility: number) => {
    setConfig((prev) => ({
      ...prev,
      atmosphere: { ...prev.atmosphere, starVisibility },
    }));
  }, []);

  const handleChangeRainIntensity = useCallback((rainIntensity: RainIntensity) => {
    setConfig((prev) => ({
      ...prev,
      atmosphere: { ...prev.atmosphere, rainIntensity },
    }));
  }, []);

  const handleChangeSnowIntensity = useCallback((snowIntensity: SnowIntensity) => {
    setConfig((prev) => ({
      ...prev,
      atmosphere: { ...prev.atmosphere, snowIntensity },
    }));
  }, []);

  const handleToggleSunBands = useCallback(() => {
    setConfig((prev) => ({
      ...prev,
      sun: { ...prev.sun, hasBands: !prev.sun.hasBands },
    }));
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative w-screen h-screen overflow-hidden bg-slate-950 select-none font-sans text-white ${
        eyeIdleHidden ? 'cursor-none' : ''
      }`}
    >
      {/* Full-Bleed Live Procedural Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => handlePointerUp(() => handleGenerate())}
        className={`block w-full h-full touch-none ${
          eyeIdleHidden ? 'cursor-none' : 'cursor-pointer active:cursor-grabbing'
        }`}
      />

      {/* Subtle Atmospheric Film Grain Overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20 mix-blend-overlay"
        style={{
          backgroundImage: `radial-gradient(rgba(255,255,255,0.12) 1px, transparent 0)`,
          backgroundSize: '3px 3px',
        }}
      />

      {/* Toast Notification */}
      {toastMessage && <Toast message={toastMessage} />}

      {/* Top Header Bar */}
      {!hudHidden && (
        <TopHeader
          name={config.name}
          horizonType={config.horizonType}
          onSave={handleSaveSunset}
          onShare={handleShareSunset}
          onDownload={handleDownload}
          onHideHud={() => setHudHidden(true)}
        />
      )}

      {/* Restore UI Button & Hint beside Eye Icon (shows and hides together with eye icon) */}
      {hudHidden && (
        <HiddenHudControls idleHidden={eyeIdleHidden} onShowHud={() => setHudHidden(false)} />
      )}

      {/* Floating Glassmorphic Studio Drawer */}
      {!hudHidden && (
        <StudioDrawer
          config={config}
          preset={preset}
          savedSunsets={savedSunsets}
          onGenerate={() => handleGenerate()}
          onSelectMood={handleSelectMood}
          onSelectHorizon={handleSelectHorizon}
          onChangeSunY={handleChangeSunY}
          onChangeSunX={handleChangeSunX}
          onChangeSunRadius={handleChangeSunRadius}
          onChangeCloudDensity={handleChangeCloudDensity}
          onChangeStarVisibility={handleChangeStarVisibility}
          onChangeRainIntensity={handleChangeRainIntensity}
          onChangeSnowIntensity={handleChangeSnowIntensity}
          onToggleSunBands={handleToggleSunBands}
          onLoadSavedSunset={handleLoadSavedSunset}
          onDeleteSavedSunset={deleteSavedSunset}
        />
      )}
    </div>
  );
}
