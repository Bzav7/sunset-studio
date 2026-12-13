import { useEffect, useState } from 'react';

// Hides the Show UI eye button and hint after 5 seconds of mouse inactivity on desktop
export function useIdleHide(enabled: boolean, timeoutMs = 5000): boolean {
  const [idleHidden, setIdleHidden] = useState(false);
  const [prevEnabled, setPrevEnabled] = useState(enabled);

  if (prevEnabled !== enabled) {
    setPrevEnabled(enabled);
    if (idleHidden) {
      setIdleHidden(false);
    }
  }

  useEffect(() => {
    if (!enabled) return;

    const isDesktop =
      typeof window !== 'undefined' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (!isDesktop) return;

    let idleTimer: ReturnType<typeof setTimeout>;

    const scheduleHide = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        setIdleHidden(true);
      }, timeoutMs);
    };

    const handleActivity = () => {
      setIdleHidden(false);
      scheduleHide();
    };

    scheduleHide();
    window.addEventListener('mousemove', handleActivity, { passive: true });
    window.addEventListener('mousedown', handleActivity, { passive: true });

    return () => {
      clearTimeout(idleTimer);
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('mousedown', handleActivity);
    };
  }, [enabled, timeoutMs]);

  return enabled && idleHidden;
}
