import { useCallback, useState } from 'react';
import { loadSavedSunsets, persistSavedSunsets } from '../sunset/storage';
import type { MoodPreset, SavedSunsetItem, SunsetConfig } from '../types/sunset';

export function useSavedSunsets() {
  const [savedSunsets, setSavedSunsets] = useState<SavedSunsetItem[]>(loadSavedSunsets);

  const saveSunset = useCallback((config: SunsetConfig, preset: MoodPreset) => {
    const newEntry: SavedSunsetItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: config.name,
      savedAt: Date.now(),
      config: JSON.parse(JSON.stringify(config)),
      preset,
    };
    setSavedSunsets((prev) => {
      const next = [newEntry, ...prev].slice(0, 24);
      persistSavedSunsets(next);
      return next;
    });
  }, []);

  const deleteSavedSunset = useCallback((id: string) => {
    setSavedSunsets((prev) => {
      const next = prev.filter((item) => item.id !== id);
      persistSavedSunsets(next);
      return next;
    });
  }, []);

  return { savedSunsets, saveSunset, deleteSavedSunset };
}
