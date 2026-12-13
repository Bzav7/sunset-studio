import type React from 'react';
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { renderSunsetToCanvas } from '../renderer/renderSunset';
import type { ShootingStar, SunsetConfig } from '../types/sunset';

interface UseSunsetCanvasOptions {
  config: SunsetConfig;
  initialSnowAccumulation: number;
  onDragSun: (nx: number, ny: number) => void;
}

export function useSunsetCanvas({
  config,
  initialSnowAccumulation,
  onDragSun,
}: UseSunsetCanvasOptions) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const isDraggingSunRef = useRef<boolean>(false);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const hasDraggedRef = useRef<boolean>(false);
  const shootingStarsRef = useRef<ShootingStar[]>([]);
  const lastFrameTimeRef = useRef<number>(0);

  // Tracks accumulated snow depth (0.0 to 1.0). Builds up while snowing, melts gently when turned off.
  const snowAccumulationRef = useRef<number>(initialSnowAccumulation);

  // Keep latest config in a ref so the requestAnimationFrame loop never tears down
  // or resets the canvas buffer when sliders/sun position change.
  const configRef = useRef<SunsetConfig>(config);
  useLayoutEffect(() => {
    configRef.current = config;
  }, [config]);

  const setSnowAccumulation = useCallback((value: number) => {
    snowAccumulationRef.current = value;
  }, []);

  const triggerSingleShootingStar = useCallback(() => {
    const nowElapsed = (performance.now() - startTimeRef.current) / 1000;
    const goRight = Math.random() > 0.35;
    const startX = goRight ? 0.04 + Math.random() * 0.2 : 0.76 + Math.random() * 0.2;
    const startY = 0.05 + Math.random() * 0.16;
    const travelX = (0.48 + Math.random() * 0.24) * (goRight ? 1 : -1);
    const travelY = 0.22 + Math.random() * 0.18;

    shootingStarsRef.current.push({
      startTime: nowElapsed,
      duration: 3.4 + Math.random() * 1.2,
      startX,
      startY,
      endX: startX + travelX,
      endY: startY + travelY,
      size: 1.8 + Math.random() * 0.8,
    });
  }, []);

  const triggerMultiShootingStars = useCallback(() => {
    const nowElapsed = (performance.now() - startTimeRef.current) / 1000;
    const count = 4 + Math.floor(Math.random() * 3); // 4 to 6 shooting stars in a parallel shower
    const goRight = Math.random() > 0.35;
    const baseStartX = goRight ? 0.03 + Math.random() * 0.18 : 0.79 + Math.random() * 0.18;
    const baseStartY = 0.04 + Math.random() * 0.12;
    const baseTravelX = (0.48 + Math.random() * 0.22) * (goRight ? 1 : -1);
    const baseTravelY = 0.22 + Math.random() * 0.16;

    for (let i = 0; i < count; i++) {
      const delay = i * (0.28 + Math.random() * 0.35);
      const offsetX = (Math.random() - 0.5) * 0.14;
      const offsetY = (Math.random() - 0.5) * 0.1;
      const scaleVariance = 0.92 + Math.random() * 0.18;

      shootingStarsRef.current.push({
        startTime: nowElapsed + delay,
        duration: 3.4 + Math.random() * 1.2,
        startX: baseStartX + offsetX,
        startY: Math.max(0.02, baseStartY + offsetY),
        endX: baseStartX + offsetX + baseTravelX * scaleVariance,
        endY: Math.max(0.05, baseStartY + offsetY + baseTravelY * scaleVariance),
        size: 1.5 + Math.random() * 0.9,
      });
    }
  }, []);

  // Persistent Canvas Resizing & Animation Loop (runs once on mount so canvas never flashes black)
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mountTime = performance.now();
    startTimeRef.current = mountTime;
    lastFrameTimeRef.current = mountTime;

    let cachedWidth = 0;
    let cachedHeight = 0;

    const updateCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.floor(rect.width * dpr);
      const nextH = Math.floor(rect.height * dpr);

      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      cachedWidth = rect.width;
      cachedHeight = rect.height;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Immediately draw a frame after resize so changing canvas dimensions never leaves a blank frame
      const elapsed = (performance.now() - startTimeRef.current) / 1000;
      renderSunsetToCanvas(
        ctx,
        cachedWidth,
        cachedHeight,
        configRef.current,
        elapsed,
        shootingStarsRef.current,
        snowAccumulationRef.current
      );
    };

    updateCanvasSize();
    const resizeObserver = new ResizeObserver(updateCanvasSize);
    resizeObserver.observe(container);

    const renderLoop = (now: number) => {
      const elapsed = (now - startTimeRef.current) / 1000;
      const dt = Math.min(0.1, (now - lastFrameTimeRef.current) / 1000);
      lastFrameTimeRef.current = now;

      // Update landscape snow accumulation up to a natural max cap based on snowfall & rain
      const { snowIntensity, rainIntensity } = configRef.current.atmosphere;
      if (snowIntensity === 'snow') {
        // Builds up steadily to full snowpack (1.0) over ~22 seconds
        snowAccumulationRef.current = Math.min(1.0, snowAccumulationRef.current + dt * 0.045);
      } else if (snowIntensity === 'flurries') {
        // Light flurries cap out at a modest dusting (0.48)
        if (snowAccumulationRef.current < 0.48) {
          snowAccumulationRef.current = Math.min(0.48, snowAccumulationRef.current + dt * 0.02);
        } else {
          snowAccumulationRef.current = Math.max(0.48, snowAccumulationRef.current - dt * 0.015);
        }
      } else {
        // Gently melts when snowfall is off (faster if raining)
        const meltRate = rainIntensity !== 'none' ? 0.09 : 0.032;
        snowAccumulationRef.current = Math.max(0, snowAccumulationRef.current - dt * meltRate);
      }

      // Prune finished shooting stars
      if (shootingStarsRef.current.length > 0) {
        shootingStarsRef.current = shootingStarsRef.current.filter(
          (star) => elapsed - star.startTime <= star.duration
        );
      }

      // Independent memoryless random (Poisson) processes:
      // 1) Single shooting star: averages once in 10 minutes (rate = 1 / 600s)
      if (shootingStarsRef.current.length === 0 && Math.random() < dt / 300) {
        triggerSingleShootingStar();
      }
      // 2) Multi-star meteor shower: twice as rare, averages once in 20 minutes (rate = 1 / 1200s)
      if (shootingStarsRef.current.length === 0 && Math.random() < dt / 1200) {
        triggerMultiShootingStars();
      }

      if (cachedWidth > 0 && cachedHeight > 0) {
        renderSunsetToCanvas(
          ctx,
          cachedWidth,
          cachedHeight,
          configRef.current,
          elapsed,
          shootingStarsRef.current,
          snowAccumulationRef.current
        );
      }
      animationRef.current = requestAnimationFrame(renderLoop);
    };

    animationRef.current = requestAnimationFrame(renderLoop);

    return () => {
      resizeObserver.disconnect();
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [triggerSingleShootingStar, triggerMultiShootingStars]);

  // Render synchronously whenever config updates so slider & sun drags reflect with zero frame latency
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = container.getBoundingClientRect();
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    renderSunsetToCanvas(
      ctx,
      rect.width,
      rect.height,
      config,
      elapsed,
      shootingStarsRef.current,
      snowAccumulationRef.current
    );
  }, [config]);

  // Interactive Sun Dragging on Canvas
  const updateSunFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const nx = Math.max(0.08, Math.min(0.92, (clientX - rect.left) / rect.width));
      const ny = Math.max(0.15, Math.min(0.84, (clientY - rect.top) / rect.height));
      onDragSun(nx, ny);
    },
    [onDragSun]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const container = containerRef.current;
    if (!container) return;
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
    hasDraggedRef.current = false;

    const rect = container.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const sx = config.sun.x * rect.width;
    const sy = config.sun.y * rect.height;
    const hitRadius = Math.max(60, Math.min(rect.width, rect.height) * config.sun.radius * 1.8);

    const dist = Math.hypot(px - sx, py - sy);
    if (dist <= hitRadius) {
      isDraggingSunRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingSunRef.current) return;
    if (pointerDownPosRef.current) {
      const moved = Math.hypot(
        e.clientX - pointerDownPosRef.current.x,
        e.clientY - pointerDownPosRef.current.y
      );
      if (moved > 5) {
        hasDraggedRef.current = true;
      }
    }
    updateSunFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (onClick?: () => void) => {
    const wasClick = pointerDownPosRef.current !== null && !hasDraggedRef.current;
    isDraggingSunRef.current = false;
    pointerDownPosRef.current = null;
    hasDraggedRef.current = false;

    if (wasClick && onClick) {
      onClick();
    }
  };

  // High-Resolution 2K PNG Export
  const exportWallpaper = useCallback(() => {
    const offscreen = document.createElement('canvas');
    offscreen.width = 2560;
    offscreen.height = 1440;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return false;

    const currentConfig = configRef.current;
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    renderSunsetToCanvas(
      ctx,
      offscreen.width,
      offscreen.height,
      currentConfig,
      elapsed,
      [],
      snowAccumulationRef.current
    );

    const link = document.createElement('a');
    link.download = `${currentConfig.name.toLowerCase().replace(/\s+/g, '-')}-${currentConfig.seed}.png`;
    link.href = offscreen.toDataURL('image/png');
    link.click();
    return true;
  }, []);

  return {
    canvasRef,
    containerRef,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    setSnowAccumulation,
    exportWallpaper,
  };
}
