import { STORAGE_KEY } from '../constants/presets';
import type { SavedSunsetItem } from '../types/sunset';

export function loadSavedSunsets(): SavedSunsetItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedSunsetItem[]) : [];
  } catch {
    return [];
  }
}

export function persistSavedSunsets(items: SavedSunsetItem[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota or access errors
  }
}
