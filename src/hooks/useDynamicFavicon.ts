import { useEffect } from 'react';
import type { SunsetPalette } from '../types/sunset';

// Dynamically updates the browser tab favicon to match the current sunset palette
export function useDynamicFavicon(palette: SunsetPalette): void {
  useEffect(() => {
    const { zenith, lowerMid, horizon, sunCore, silhouette } = palette;
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${zenith}" />
            <stop offset="55%" stop-color="${lowerMid}" />
            <stop offset="100%" stop-color="${horizon}" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#sky)" />
        <circle cx="32" cy="40" r="14" fill="${sunCore}" />
        <rect x="0" y="44" width="64" height="20" rx="4" fill="${silhouette}" />
      </svg>
    `.trim();

    const encoded = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = encoded;
  }, [palette]);
}
